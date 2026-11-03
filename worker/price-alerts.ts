// Price-drop email alerts (docs/price-alerts.md). Stored in D1 (binding CLICKS_DB, table price_alerts,
// migrations/0003_price_alerts.sql), the same database as the /go click counts.
//   POST /api/alerts              create or update an alert {email, product, target?, newsletter?, website(honeypot)}
//   GET|POST /api/alerts/confirm  ?t=<token>  double opt-in (GET shows a button, POST confirms)
//   GET|POST /api/alerts/stop     ?t=<token>  delete this one alert
//   GET|POST /api/alerts/unsubscribe ?t=<token>  delete every alert for that email. POST is RFC 8058 one-click
//                                 (List-Unsubscribe-Post), so mail apps' "Unsubscribe" button works without a page.
//   POST /api/alerts/run          check prices and send due emails now (idempotent; also runs on its own, see maybeRunAlerts)
// GET pages only show a button: link scanners in mail apps open GET links, and must not confirm or unsubscribe anyone.
// Stored per alert: email, product slug, target price (or none), the price at signup, created time, confirmed flag +
// time, when the confirm email went out, a random token, and the last price we emailed about. No IP, no name, no cookie.
// Stopping or unsubscribing DELETES the rows.
import {
  validateSignup, successMessage, dropDecision, confirmEmail, dropEmail, newToken, TOKEN_RE, MESSAGES,
  MAX_ALERTS_PER_EMAIL, UNCONFIRMED_TTL_DAYS, type AlertPrices, type AlertRow, type AlertErrorCode,
} from '../src/lib/price-alerts-core';
import { subscribe } from '../src/lib/subscribe-core';
import { getEmailSender, type EmailEnv, type EmailSender } from './email';
import type { ClicksEnv } from './go';

export interface AlertsEnv extends ClicksEnv, EmailEnv {
  ASSETS?: Fetcher; MAILCHIMP_API_KEY?: string; MAILCHIMP_LIST_ID?: string; MAILCHIMP_TAG?: string;
}
type Ctx = { waitUntil(p: Promise<unknown>): void };

export const PRICES_PATH = '/api/alert-prices.json';
const H = { 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer' };
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: H });
const fail = (code: AlertErrorCode, status: number) => json({ ok: false, code, error: MESSAGES[code] }, status);

// ---------- current prices (static JSON built with the site) ----------
let cache: { at: number; data: AlertPrices } | null = null;
export async function loadPrices(env: AlertsEnv, origin: string): Promise<AlertPrices | null> {
  if (cache && Date.now() - cache.at < 5 * 60_000) return cache.data;
  if (!env.ASSETS) return null;
  try {
    const r = await env.ASSETS.fetch(new Request(origin + PRICES_PATH));
    if (!r.ok) return null;
    const data = (await r.json()) as AlertPrices;
    cache = { at: Date.now(), data };
    return data;
  } catch { return null; }
}
export const _resetPriceCache = () => { cache = null; };

// ---------- abuse limits (memory only; the IP is never stored) ----------
const hits = new Map<string, { n: number; t: number }>();
export function limited(key: string, max: number, windowMs: number, now = Date.now()): boolean {
  const h = hits.get(key);
  if (!h || now - h.t > windowMs) { if (hits.size > 5000) hits.clear(); hits.set(key, { n: 1, t: now }); return false; }
  return ++h.n > max;
}
export const _resetLimits = () => hits.clear();
const ip = (r: Request) => r.headers.get('cf-connecting-ip') || 'local';
const crossSite = (r: Request) => { const o = r.headers.get('origin'); return !!o && o !== new URL(r.url).origin; };

async function readFields(request: Request): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  if ((request.headers.get('content-type') || '').includes('application/json')) {
    const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    if (b && typeof b === 'object') for (const [k, v] of Object.entries(b)) if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') out[k] = String(v);
  } else {
    const f = await request.formData().catch(() => new FormData());
    for (const [k, v] of f.entries()) if (typeof v === 'string') out[k] = v;
  }
  return out;
}

// ---------- POST /api/alerts ----------
export async function handleAlertCreate(request: Request, env: AlertsEnv, ctx?: Ctx): Promise<Response> {
  if (request.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: H });
  if (crossSite(request)) return new Response('Forbidden', { status: 403, headers: H });
  if (Number(request.headers.get('content-length') || 0) > 4096) return new Response('Too large', { status: 413, headers: H });
  const origin = new URL(request.url).origin;
  const wantsJson = (request.headers.get('accept') || '').includes('application/json');
  const f = await readFields(request);
  const reply = (status: number, body: { ok: boolean; message?: string; error?: string; code?: string }) =>
    wantsJson ? json(body, status) : htmlPage(body.ok ? "You're set" : 'Price alert', body.ok ? body.message! : body.error!, status, f.return_to);

  if (f.website) return reply(200, { ok: true, message: "You're set." }); // honeypot: bots get a fake success, nothing stored
  if (limited('create:' + ip(request), 8, 10 * 60_000)) return reply(429, { ok: false, code: 'rate_limited', error: MESSAGES.rate_limited });
  const prices = await loadPrices(env, origin);
  if (!prices || !env.CLICKS_DB) return reply(503, { ok: false, code: 'unavailable', error: MESSAGES.unavailable });
  const v = validateSignup({ email: f.email, product: f.product, target: f.target }, prices);
  if (!v.ok) return reply(400, { ok: false, code: v.code, error: MESSAGES[v.code] });
  const db = env.CLICKS_DB;
  const now = new Date().toISOString();
  try {
    // Global brake against a flood of fake signups (normal traffic is far below this).
    const recent = await db.prepare('SELECT COUNT(*) AS n FROM price_alerts WHERE created_at > ?').bind(new Date(Date.now() - 3600_000).toISOString()).first<{ n: number }>();
    if ((recent?.n ?? 0) > 500) return reply(503, { ok: false, code: 'rate_limited', error: MESSAGES.rate_limited });
    const mine = await db.prepare('SELECT COUNT(*) AS n, SUM(product = ?) AS same FROM price_alerts WHERE email = ?').bind(v.product.slug, v.email).first<{ n: number; same: number | null }>();
    if ((mine?.n ?? 0) >= MAX_ALERTS_PER_EMAIL && !mine?.same) return reply(429, { ok: false, code: 'too_many', error: MESSAGES.too_many });
    // One alert per email + product: signing up again updates the target (and re-arms it).
    const row = await db.prepare(
      `INSERT INTO price_alerts (email, product, target_price, price_at_signup, created_at, confirmed, token)
       VALUES (?, ?, ?, ?, ?, 0, ?)
       ON CONFLICT(email, product) DO UPDATE SET target_price = excluded.target_price, price_at_signup = excluded.price_at_signup, last_notified_price = NULL
       RETURNING id, email, product, target_price, price_at_signup, created_at, confirmed, confirmed_at, confirm_sent_at, token, last_notified_price, last_notified_at`,
    ).bind(v.email, v.product.slug, v.target, v.product.price, now, newToken()).first<AlertRow>();
    if (!row) throw new Error('no row');
    // Confirm email, only once sending is set up; at most one a day per alert (someone re-submitting can't spam an inbox).
    const sender = getEmailSender(env);
    if (sender && !row.confirmed && (!row.confirm_sent_at || Date.now() - Date.parse(row.confirm_sent_at) > 864e5)) {
      const p = sendConfirm(db, sender, row, prices, origin, row.confirm_sent_at);
      if (ctx) ctx.waitUntil(p); else await p;
    }
    let newsletter: string | undefined;
    if (/^(1|on|true|yes)$/i.test(f.newsletter || '')) {
      const r = await subscribe(v.email, { apiKey: env.MAILCHIMP_API_KEY, listId: env.MAILCHIMP_LIST_ID, tag: env.MAILCHIMP_TAG, source: 'price-alert', ip: request.headers.get('cf-connecting-ip') || undefined });
      newsletter = r.ok ? r.status : r.code;
    }
    let message = successMessage(v.product.name, v.target, v.product.price);
    if (sender && !row.confirmed) message += ' Check your inbox to confirm it first.';
    if (newsletter === 'pending') message += ' For the newsletter, look for a separate confirmation email.';
    return wantsJson ? json({ ok: true, message, target: v.target, newsletter }) : htmlPage("You're set", message, 200, f.return_to);
  } catch (e) {
    console.error('price alert create failed', String(e).slice(0, 200));
    return reply(500, { ok: false, code: 'error', error: MESSAGES.error });
  }
}

async function sendConfirm(db: D1Database, sender: EmailSender, row: AlertRow, prices: AlertPrices, origin: string, prevSentAt: string | null): Promise<boolean> {
  const p = prices.products[row.product];
  if (!p) return false;
  // Claim first so two runs can't both send it.
  const now = new Date().toISOString();
  const claim = await db.prepare('UPDATE price_alerts SET confirm_sent_at = ? WHERE id = ? AND confirm_sent_at IS ? AND confirmed = 0').bind(now, row.id, prevSentAt).run();
  if (!claim.meta.changes) return false;
  try {
    const m = confirmEmail(row, p, origin);
    await sender.send({ to: row.email, ...m });
    return true;
  } catch (e) {
    console.error('confirm email failed', String(e).slice(0, 200));
    await db.prepare('UPDATE price_alerts SET confirm_sent_at = ? WHERE id = ?').bind(prevSentAt, row.id).run().catch(() => {});
    return false;
  }
}

// ---------- confirm / stop / unsubscribe ----------
type TokenAction = 'confirm' | 'stop' | 'unsubscribe';
const COPY: Record<TokenAction, { title: string; ask: string; button: string; done: string; gone: string }> = {
  confirm: { title: 'Confirm your price alert', ask: 'Tap the button to turn on this price alert.', button: 'Confirm my alert', done: "Confirmed. We'll email you when it drops.", gone: "We couldn't find this alert. It may have been stopped or expired; you can set a new one on any product page." },
  stop: { title: 'Stop this price alert', ask: "Stop this alert? We'll delete it and won't email you about this product again.", button: 'Stop this alert', done: "Done. This alert is stopped and deleted. You won't hear about this product again.", gone: 'This alert is already stopped.' },
  unsubscribe: { title: 'Unsubscribe from price alerts', ask: "Unsubscribe from all BabySaleSeason price alerts? We'll delete every alert for your email.", button: 'Unsubscribe', done: "You're unsubscribed. We deleted every price alert for your email. (The weekly newsletter, if you get it, has its own unsubscribe link.)", gone: "You're already unsubscribed. There are no price alerts for this email." },
};

export async function handleAlertToken(request: Request, env: AlertsEnv, action: TokenAction): Promise<Response> {
  const url = new URL(request.url);
  const token = url.searchParams.get('t') || '';
  const c = COPY[action];
  if (!TOKEN_RE.test(token)) return htmlPage(c.title, 'This link looks incomplete. Try copying the whole link from the email.', 400);
  if (request.method === 'GET' || request.method === 'HEAD') {
    return htmlPage(c.title, c.ask, 200, undefined, { action: `${url.pathname}?t=${token}`, button: c.button });
  }
  if (request.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: H });
  if (crossSite(request) && action === 'confirm') return new Response('Forbidden', { status: 403, headers: H }); // one-click unsubscribe POSTs come from mail servers
  if (limited('token:' + ip(request), 30, 60_000)) return htmlPage(c.title, MESSAGES.rate_limited, 429);
  if (!env.CLICKS_DB) return htmlPage(c.title, MESSAGES.unavailable, 503);
  const db = env.CLICKS_DB;
  let changes = 0;
  if (action === 'confirm') {
    const r = await db.prepare('UPDATE price_alerts SET confirmed = 1, confirmed_at = COALESCE(confirmed_at, ?) WHERE token = ?').bind(new Date().toISOString(), token).run();
    changes = r.meta.changes;
  } else if (action === 'stop') {
    changes = (await db.prepare('DELETE FROM price_alerts WHERE token = ?').bind(token).run()).meta.changes;
  } else {
    changes = (await db.prepare('DELETE FROM price_alerts WHERE email = (SELECT email FROM price_alerts WHERE token = ?)').bind(token).run()).meta.changes;
  }
  return htmlPage(c.title, changes ? c.done : c.gone, 200);
}

// ---------- drop detection + sending ----------
export type RunResult = { ok: true; sending: boolean; version?: string; confirmsSent: number; alertsSent: number; reset: number; purged: number; errors: number; more: boolean };
const MAX_SENDS_PER_RUN = 40; // stays well under the per-invocation subrequest limit; the rest go out on the next run

/**
 * Compares every confirmed alert with the current prices and emails the ones that are due. Safe to run any number of
 * times: each email is claimed with a conditional UPDATE first, so the same drop is never emailed twice.
 * Without an email provider configured it does nothing at all.
 */
export async function runAlerts(env: AlertsEnv, origin: string, now = Date.now()): Promise<RunResult> {
  const res: RunResult = { ok: true, sending: false, confirmsSent: 0, alertsSent: 0, reset: 0, purged: 0, errors: 0, more: false };
  const sender = getEmailSender(env);
  const db = env.CLICKS_DB;
  const prices = await loadPrices(env, origin);
  if (!sender || !db || !prices) return res;
  res.sending = true; res.version = prices.version;
  let budget = MAX_SENDS_PER_RUN;

  // 1. Delete unconfirmed alerts whose confirm email went out more than UNCONFIRMED_TTL_DAYS ago.
  res.purged = (await db.prepare('DELETE FROM price_alerts WHERE confirmed = 0 AND confirm_sent_at IS NOT NULL AND confirm_sent_at < ?').bind(new Date(now - UNCONFIRMED_TTL_DAYS * 864e5).toISOString()).run()).meta.changes;

  // 2. Confirm emails for signups made before sending was live.
  const pending = (await db.prepare('SELECT * FROM price_alerts WHERE confirmed = 0 AND confirm_sent_at IS NULL ORDER BY id LIMIT ?').bind(budget + 1).all<AlertRow>()).results;
  for (const row of pending) {
    if (budget <= 0) { res.more = true; break; }
    budget--;
    if (await sendConfirm(db, sender, row, prices, origin, null)) res.confirmsSent++; else res.errors++;
  }

  // 3. Drop alerts.
  const alerts = (await db.prepare('SELECT * FROM price_alerts WHERE confirmed = 1 ORDER BY id').all<AlertRow>()).results;
  for (const a of alerts) {
    const p = prices.products[a.product];
    if (!p) continue;
    const d = dropDecision(a, p.price, now);
    if (d === 'reset') {
      await db.prepare('UPDATE price_alerts SET last_notified_price = NULL WHERE id = ?').bind(a.id).run();
      res.reset++;
    } else if (d === 'notify') {
      if (budget <= 0) { res.more = true; break; }
      budget--;
      const ts = new Date(now).toISOString();
      const claim = await db.prepare('UPDATE price_alerts SET last_notified_price = ?, last_notified_at = ? WHERE id = ? AND last_notified_price IS ? AND last_notified_at IS ?')
        .bind(p.price, ts, a.id, a.last_notified_price, a.last_notified_at).run();
      if (!claim.meta.changes) continue; // another run got it
      try {
        await sender.send({ to: a.email, ...dropEmail(a, p, origin) });
        res.alertsSent++;
      } catch (e) {
        console.error('alert email failed', String(e).slice(0, 200));
        res.errors++;
        await db.prepare('UPDATE price_alerts SET last_notified_price = ?, last_notified_at = ? WHERE id = ?').bind(a.last_notified_price, a.last_notified_at, a.id).run().catch(() => {});
      }
    }
  }
  return res;
}

// Runs the check on its own after a deploy (new prices): the first requests after the daily refresh deploy trigger it,
// in the background, at most every 10 minutes per Worker instance. No-op (no database call) until sending is set up.
let lastAuto = 0;
export function maybeRunAlerts(env: AlertsEnv, origin: string, ctx?: Ctx) {
  if (!ctx || !env.CLICKS_DB || !getEmailSender(env)) return;
  if (Date.now() - lastAuto < 10 * 60_000) return;
  lastAuto = Date.now();
  ctx.waitUntil(runAlerts(env, origin).catch((e) => console.error('price alerts run failed', String(e).slice(0, 200))));
}

export async function handleAlertRun(request: Request, env: AlertsEnv): Promise<Response> {
  if (request.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: H });
  if (limited('run:' + ip(request), 3, 60_000)) return fail('rate_limited', 429);
  const r = await runAlerts(env, new URL(request.url).origin);
  return json(r);
}

export function handleAlerts(request: Request, env: AlertsEnv, ctx?: Ctx): Promise<Response> | Response | null {
  const p = new URL(request.url).pathname;
  if (p === '/api/alerts') return handleAlertCreate(request, env, ctx);
  if (p === '/api/alerts/confirm') return handleAlertToken(request, env, 'confirm');
  if (p === '/api/alerts/stop') return handleAlertToken(request, env, 'stop');
  if (p === '/api/alerts/unsubscribe') return handleAlertToken(request, env, 'unsubscribe');
  if (p === '/api/alerts/run') return handleAlertRun(request, env);
  return null;
}

// ---------- tiny HTML pages for links from emails and the no-JS form ----------
const escH = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
function htmlPage(title: string, message: string, status: number, returnTo?: string, form?: { action: string; button: string }) {
  const back = returnTo && /^\/[a-z0-9/-]{0,120}$/i.test(returnTo) && !returnTo.startsWith('//') ? returnTo : '/';
  const body = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow"><title>${escH(title)} · BabySaleSeason</title>
<style>body{margin:0;background:#fbf7f1;color:#2d2a32;font-family:ui-sans-serif,system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif}main{max-width:32rem;margin:10vh auto;padding:0 1.25rem}.card{background:#fffdf9;border:1px solid #ebe3d8;border-radius:1rem;padding:1.5rem}h1{font-family:'Iowan Old Style','Palatino Linotype',Palatino,Georgia,serif;font-size:1.6rem;margin:0 0 .5rem}p{line-height:1.6}button{border:0;border-radius:9999px;background:#c2754f;color:#fff;font:inherit;font-weight:600;padding:.65rem 1.4rem;cursor:pointer}button:hover{background:#9e5a3a}a{color:#9e5a3a}.logo{font-weight:700;color:#c2754f;text-decoration:none;display:inline-block;margin-bottom:1rem}</style></head>
<body><main><a class="logo" href="/">BabySaleSeason</a><div class="card"><h1>${escH(title)}</h1><p>${escH(message)}</p>${form ? `<form method="post" action="${escH(form.action)}"><button type="submit">${escH(form.button)}</button></form>` : `<p><a href="${escH(back)}">${back === '/' ? 'Back to BabySaleSeason' : 'Back to the product'} &rarr;</a></p>`}</div></main></body></html>`;
  return new Response(body, { status, headers: { ...H, 'content-type': 'text/html; charset=utf-8' } });
}
