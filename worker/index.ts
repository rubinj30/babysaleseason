// Cloudflare Worker (Workers + static assets).
// - Every page is a static file in ./dist, served by the ASSETS binding.
// - POST /api/subscribe: newsletter signup -> Mailchimp.
// - GET /go: outbound click counter + redirect (worker/go.ts, docs/click-tracking.md).
// Env: MAILCHIMP_API_KEY (secret) + MAILCHIMP_LIST_ID (variable). Without both, signups fail gracefully
// with a "signups open soon" message. Optional MAILCHIMP_TAG (default "website").
import { subscribe, MESSAGES } from '../src/lib/subscribe-core';
import { handleGo, type ClicksEnv } from './go';
export { handleGo };

export interface Env extends ClicksEnv { ASSETS: Fetcher; MAILCHIMP_API_KEY?: string; MAILCHIMP_LIST_ID?: string; MAILCHIMP_TAG?: string }

export async function handleSubscribe(request: Request, env: Env): Promise<Response> {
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

  const res = await subscribe(email, {
    apiKey: env.MAILCHIMP_API_KEY,
    listId: env.MAILCHIMP_LIST_ID,
    tag: env.MAILCHIMP_TAG,
    source: source.replace(/[^a-z0-9-]/gi, '').slice(0, 40),
    ip: request.headers.get('cf-connecting-ip') || undefined,
    baby,
  });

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
    if (url.pathname === '/api/subscribe') return handleSubscribe(request, env);
    if (url.pathname === '/go') return handleGo(request, env, ctx);
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
