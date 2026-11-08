// Cloudflare Worker (Workers + static assets).
// - Every page is a static file in ./dist, served by the ASSETS binding.
// - POST /api/subscribe: newsletter signup -> Mailchimp.
// - GET /go: outbound click counter + redirect (worker/go.ts, docs/click-tracking.md).
// - POST /e: newsletter form view/focus/submit beacon (worker/signup-events.ts). /api/subscribe logs success/error.
// Env: MAILCHIMP_API_KEY (secret) + MAILCHIMP_LIST_ID (variable). Without both, signups fail gracefully
// with a "signups open soon" message. Optional MAILCHIMP_TAG (default "website").
import { subscribe, MESSAGES } from '../src/lib/subscribe-core';
import { previewAssetHeaders } from '../src/lib/nav-preview';
import { handleGo, type ClicksEnv } from './go';
import { handleBeacon, logSignupEvent, cleanPage } from './signup-events';
export { handleGo, handleBeacon };

export interface Env extends ClicksEnv { ASSETS: Fetcher; MAILCHIMP_API_KEY?: string; MAILCHIMP_LIST_ID?: string; MAILCHIMP_TAG?: string }

type Ctx = { waitUntil(p: Promise<unknown>): void };

export async function handleSubscribe(request: Request, env: Env, ctx?: Ctx): Promise<Response> {
  const origin = new URL(request.url).origin;
  const go = (path: string) => Response.redirect(origin + path, 303);
  if (request.method !== 'POST') return go('/newsletter');

  const ct = request.headers.get('content-type') || '';
  let fields: Record<string, string> = {};
  if (ct.includes('application/json')) {
    const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    for (const [k, v] of Object.entries(b)) if (typeof v === 'string' || typeof v === 'number') fields[k] = String(v);
  } else {
    const f = await request.formData().catch(() => new FormData());
    for (const [k, v] of f.entries()) if (typeof v === 'string') fields[k] = v;
  }
  const email = fields.email ?? '', source = fields.source ?? '', honeypot = fields.website ?? '';
  // Optional due date / birthday. Ignored unless valid (see normalizeBaby).
  const baby = { stage: fields.baby_stage, month: fields.due_month, year: fields.due_year, date: fields.due_date };
  const wantsJson = (request.headers.get('accept') || '').includes('application/json');
  if (honeypot) return wantsJson ? Response.json({ ok: true, status: 'pending', message: MESSAGES.pending }) : go('/newsletter/thanks'); // bot: pretend success

  // Page + form placement for the signup funnel (signup_events). Falls back to the referring path.
  let page = cleanPage(fields.page);
  if (!page) { try { page = cleanPage(new URL(request.headers.get('referer') || '').pathname); } catch { /* none */ } }
  const formId = fields.form_id || source;

  const res = await subscribe(email, {
    apiKey: env.MAILCHIMP_API_KEY,
    listId: env.MAILCHIMP_LIST_ID,
    tag: env.MAILCHIMP_TAG,
    source: source.replace(/[^a-z0-9-]/gi, '').slice(0, 40),
    ip: request.headers.get('cf-connecting-ip') || undefined,
    baby,
  });

  // Logged after the Mailchimp result so the counts are reliable. Never blocks or breaks the signup.
  try {
    const logged = logSignupEvent(env, request, res.ok ? { event: 'success', page, form_id: formId } : { event: 'error', error_code: res.code, page, form_id: formId }, ctx);
    if (!ctx) await logged;
  } catch { /* ignore */ }

  if (wantsJson) {
    const status = res.ok ? 200 : res.code === 'invalid' || res.code === 'blocked' ? 400 : res.code === 'unavailable' ? 503 : 502;
    const body = res.ok ? { ok: true, status: res.status, message: MESSAGES[res.status] } : { ok: false, code: res.code, error: res.error };
    return Response.json(body, { status, headers: { 'cache-control': 'no-store' } });
  }
  if (res.ok) return go(`/newsletter/thanks${res.status === 'already' ? '?already=1' : ''}`);
  return go(`/newsletter?error=${res.code}`);
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === '/api/subscribe') return handleSubscribe(request, env, ctx);
    if (url.pathname === '/go') return handleGo(request, env, ctx);
    if (url.pathname === '/e') return handleBeacon(request, env, ctx);
    // Static HTML is normally served by Pages (_routes.json does not include it). This branch runs when the
    // worker does serve the asset (embedded-style fallback, or a future route). Preview URLs are not cached.
    const response = await env.ASSETS.fetch(request);
    const extra = previewAssetHeaders(url, response.headers.get('content-type') || '');
    if (!extra['cache-control'] && !extra['x-robots-tag']) return response;
    const headers = new Headers(response.headers);
    if (extra['cache-control']) headers.set('cache-control', extra['cache-control']);
    if (extra['x-robots-tag']) headers.set('x-robots-tag', extra['x-robots-tag']);
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
  },
} satisfies ExportedHandler<Env>;
