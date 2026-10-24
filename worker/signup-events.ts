// Newsletter signup funnel events -> D1 table `signup_events` (binding CLICKS_DB). See docs/click-tracking.md.
//   view / focus / submit: client beacon, POST /e  (src/components/NewsletterForm.astro, navigator.sendBeacon)
//   success / error:      server-side in /api/subscribe after the Mailchimp result (worker/index.ts)
// Stored: UTC time, event, error code, page path, form placement, referrer host, device class, country.
// Never stored: email, name, IP address, full user agent, cookies, full referrer URL.
// Logging never blocks or breaks anything: no binding or a failed write is silently ignored.
import { deviceClass, refHost, type ClicksEnv } from './go';

type Ctx = { waitUntil(p: Promise<unknown>): void };

export const CLIENT_EVENTS = ['view', 'focus', 'submit'] as const;
export const SERVER_EVENTS = ['success', 'error'] as const;
export type SignupEvent = (typeof CLIENT_EVENTS)[number] | (typeof SERVER_EVENTS)[number];

const PAGE_RE = /^\/[a-z0-9/_-]{0,119}$/i;
const FORM_RE = /^[a-z0-9-]{1,60}$/i;

export const cleanPage = (v: unknown) => { const s = typeof v === 'string' ? v.trim() : ''; return PAGE_RE.test(s) && !s.includes('//') ? s.toLowerCase() : ''; };
export const cleanFormId = (v: unknown) => { const s = (typeof v === 'string' ? v : '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase().slice(0, 60); return FORM_RE.test(s) ? s : ''; };
const cleanCode = (v: unknown) => (typeof v === 'string' ? v : '').replace(/[^a-z0-9_-]/gi, '').slice(0, 24).toLowerCase();

export interface SignupRow { event: SignupEvent; error_code?: string; page?: string; form_id?: string }

/** Builds the row (exported for tests). Only whitelisted, length-capped values. */
export function signupRow(request: Request, e: SignupRow, now = new Date()) {
  const ts = now.toISOString();
  return {
    ts, day: ts.slice(0, 10), event: e.event,
    error_code: e.event === 'error' ? cleanCode(e.error_code) || 'error' : '',
    page: cleanPage(e.page), form_id: cleanFormId(e.form_id),
    referrer_host: refHost(request.headers.get('referer')),
    device: deviceClass(request.headers.get('user-agent')),
    country: String(((request as any).cf?.country) || request.headers.get('cf-ipcountry') || '').slice(0, 2),
  };
}

/** Fire-and-forget insert. Never throws. */
export function logSignupEvent(env: ClicksEnv, request: Request, e: SignupRow, ctx?: Ctx): Promise<void> {
  if (!env.CLICKS_DB) return Promise.resolve();
  try {
    const r = signupRow(request, e);
    const p = env.CLICKS_DB.prepare('INSERT INTO signup_events (ts, day, event, error_code, page, form_id, referrer_host, device, country) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(r.ts, r.day, r.event, r.error_code, r.page, r.form_id, r.referrer_host, r.device, r.country).run().then(() => {}, () => {});
    if (ctx) ctx.waitUntil(p);
    return p;
  } catch { return Promise.resolve(); }
}

// Per-isolate rate limit (in memory only, never stored): max events per client per minute.
// Keyed by the connecting IP in memory just long enough to count; the key is never written anywhere.
const RL_MAX = 20, RL_WINDOW = 60_000, RL_KEYS = 5000;
const hits = new Map<string, { n: number; t: number }>();
export function rateLimited(key: string, now = Date.now()): boolean {
  const h = hits.get(key);
  if (!h || now - h.t > RL_WINDOW) {
    if (hits.size >= RL_KEYS) hits.clear();
    hits.set(key, { n: 1, t: now });
    return false;
  }
  return ++h.n > RL_MAX;
}
export const _resetRateLimit = () => hits.clear();

const H = { 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow', 'x-content-type-options': 'nosniff' };
const reply = (status: number, msg?: string) => new Response(msg ?? null, { status, headers: msg ? { ...H, 'content-type': 'text/plain; charset=utf-8' } : H });

/** POST /e  body (JSON, sent as text/plain by sendBeacon): {"e":"view"|"focus"|"submit","p":"/path","f":"form-id"} */
export async function handleBeacon(request: Request, env: ClicksEnv, ctx?: Ctx): Promise<Response> {
  if (request.method !== 'POST') return reply(405, 'Method not allowed');
  // Cross-site posts are refused (browsers send Origin on POST; curl/tests without Origin are allowed).
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) return reply(403, 'Forbidden');
  const len = Number(request.headers.get('content-length') || 0);
  if (len > 512) return reply(413, 'Too large');
  let text = '';
  try { text = await request.text(); } catch { return reply(400, 'Bad request'); }
  if (!text || text.length > 512) return reply(400, 'Bad request');
  let b: Record<string, unknown>;
  try { b = JSON.parse(text); } catch { return reply(400, 'Bad request'); }
  if (!b || typeof b !== 'object' || Array.isArray(b)) return reply(400, 'Bad request');
  const event = b.e;
  if (typeof event !== 'string' || !(CLIENT_EVENTS as readonly string[]).includes(event)) return reply(400, 'Unknown event');
  const page = cleanPage(b.p);
  if (!page) return reply(400, 'Bad page');
  const ip = request.headers.get('cf-connecting-ip') || 'local';
  if (rateLimited(ip)) return reply(429, 'Too many');
  await logSignupEvent(env, request, { event: event as SignupEvent, page, form_id: typeof b.f === 'string' ? b.f : '' }, ctx);
  return reply(204);
}
