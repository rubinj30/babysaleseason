// Run: npm test   (price alerts: core rules + the Worker handlers against a real SQLite (sql.js) standing in for D1)
import assert from 'node:assert/strict';
import fs from 'node:fs';
// @ts-expect-error sql.js ships no types; only used here as a D1 stand-in
import initSqlJs from 'sql.js';
import { dropDecision, validateSignup, parseTarget, suggestedTarget, dropEmail, confirmEmail, type AlertPrices } from '../../src/lib/price-alerts-core';
import { handleAlerts, runAlerts, _resetLimits, _resetPriceCache, type AlertsEnv } from '../../worker/price-alerts';

// ---------- core rules ----------
assert.equal(parseTarget(''), null); assert.equal(parseTarget('$1,299.50'), 1299.5); assert.equal(parseTarget('abc'), 'invalid'); assert.equal(parseTarget('-5'), 'invalid');
assert.equal(suggestedTarget(399.99), 359); assert.equal(suggestedTarget(null), null);
const D = 864e5, now = Date.parse('2026-11-10T12:00:00Z');
const base = { target_price: 300, price_at_signup: 350, last_notified_price: null, last_notified_at: null };
assert.equal(dropDecision(base, 320, now), 'none');
assert.equal(dropDecision(base, 300, now), 'notify');                                         // at target
assert.equal(dropDecision({ ...base, last_notified_price: 300, last_notified_at: new Date(now - D).toISOString() }, 299, now), 'none');   // same drop: no repeat
assert.equal(dropDecision({ ...base, last_notified_price: 300, last_notified_at: new Date(now - D).toISOString() }, 280, now), 'notify'); // another 5%+
assert.equal(dropDecision({ ...base, last_notified_price: 300, last_notified_at: new Date(now - D).toISOString() }, 320, now), 'reset');  // back above
assert.equal(dropDecision({ ...base, last_notified_at: new Date(now - D).toISOString() }, 299, now), 'none');    // re-dropped within cooldown
assert.equal(dropDecision({ ...base, last_notified_at: new Date(now - 8 * D).toISOString() }, 299, now), 'notify');
const noTarget = { ...base, target_price: null };
assert.equal(dropDecision(noTarget, 340, now), 'none'); assert.equal(dropDecision(noTarget, 332.5, now), 'notify'); // 5% of 350

const prices: AlertPrices = { version: '2026-11-10T05:00:00Z', products: {
  'stokke-yoyo3': { slug: 'stokke-yoyo3', name: 'Stokke YOYO3', path: '/strollers/stokke-yoyo3', price: 299, store: 'Stokke', date: '2026-11-10', lowest: 299, buy: 'https://babysaleseason.com/go?to=https%3A%2F%2Fwww.stokke.com%2Fx&s=brand&id=stokke-yoyo3&p=%2Femail%2Fprice-alert' },
  'no-price': { slug: 'no-price', name: 'Mystery Crib', path: '/sleep/no-price', price: null, store: null, date: null, lowest: null, buy: null },
} };
assert.deepEqual(validateSignup({ email: 'A@Example.com ', product: 'stokke-yoyo3', target: '250' }, prices), { ok: true, email: 'a@example.com', product: prices.products['stokke-yoyo3'], target: 250 });
assert.equal((validateSignup({ email: 'x', product: 'stokke-yoyo3' }, prices) as any).code, 'invalid_email');
assert.equal((validateSignup({ email: 'a@example.com', product: 'nope' }, prices) as any).code, 'invalid_product');
assert.equal((validateSignup({ email: 'a@example.com', product: 'stokke-yoyo3', target: '299' }, prices) as any).code, 'target_too_high');
assert.equal((validateSignup({ email: 'a@example.com', product: 'no-price' }, prices) as any).code, 'target_required');

const de = dropEmail({ token: 'T'.repeat(32), target_price: 320, price_at_signup: 399, last_notified_price: null }, prices.products['stokke-yoyo3'], 'https://babysaleseason.com');
assert.match(de.subject, /Stokke YOYO3 is now \$299 at Stokke/);
assert.match(de.html, /\$399/); assert.match(de.html, /lowest price we've tracked/); assert.match(de.html, /babysaleseason\.com\/go\?to=/);
assert.match(de.html, /\/api\/alerts\/unsubscribe\?t=/); assert.equal(de.headers['List-Unsubscribe-Post'], 'List-Unsubscribe=One-Click');
assert.doesNotMatch(de.html, /amazon\./i);
const notLowest = dropEmail({ token: 'T'.repeat(32), target_price: 320, price_at_signup: 399, last_notified_price: null }, { ...prices.products['stokke-yoyo3'], lowest: 250 }, 'https://babysaleseason.com');
assert.doesNotMatch(notLowest.html, /lowest price we've tracked/);
assert.match(confirmEmail({ token: 'T'.repeat(32), target_price: 250, price_at_signup: 299 }, prices.products['stokke-yoyo3'], 'https://x.test').html, /api\/alerts\/confirm\?t=/);

// ---------- D1 stand-in on SQLite (sql.js) ----------
const SQL = await initSqlJs();
function fakeD1(): any {
  const db = new SQL.Database();
  db.exec(fs.readFileSync('migrations/0003_price_alerts.sql', 'utf8'));
  const rowsOf = (sql: string, args: unknown[]) => {
    const st = db.prepare(sql); st.bind(args as any[]); const out: any[] = [];
    while (st.step()) out.push(st.getAsObject()); st.free(); return out;
  };
  const stmt = (sql: string, args: unknown[] = []) => ({
    bind: (...a: unknown[]) => stmt(sql, a),
    first: async () => rowsOf(sql, args)[0] ?? null,
    all: async () => ({ results: rowsOf(sql, args) }),
    run: async () => { rowsOf(sql, args); return { meta: { changes: db.getRowsModified() } }; },
  });
  return { prepare: (sql: string) => stmt(sql) } as any;
}
const assets = { fetch: async () => new Response(JSON.stringify(prices)) } as any;
const sent: { to: string; subject: string }[] = [];
const mcCalls: string[] = [];
globalThis.fetch = (async (url: string, init: any) => {
  if (String(url).includes('api.resend.com')) { sent.push({ to: JSON.parse(init.body).to[0], subject: JSON.parse(init.body).subject }); return Response.json({ id: 'r1' }); }
  if (String(url).includes('mailchimp')) { mcCalls.push(String(url)); return Response.json({ status: 'pending' }); }
  throw new Error('unexpected fetch ' + url);
}) as any;
const O = 'https://babysaleseason.com';
const call = (env: AlertsEnv, path: string, init: RequestInit = {}) => handleAlerts(new Request(O + path, init), env) as Promise<Response>;
const postJson = (env: AlertsEnv, body: unknown) => call(env, '/api/alerts', { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json', accept: 'application/json' } });

// No provider configured (today): signups are stored, nothing is sent, runs are no-ops.
_resetLimits(); _resetPriceCache();
const db = fakeD1();
const env: AlertsEnv = { CLICKS_DB: db, ASSETS: assets };
let r = await postJson(env, { email: 'Test@Example.com', product: 'stokke-yoyo3', target: '250', website: '' });
let j: any = await r.json();
assert.equal(r.status, 200, JSON.stringify(j)); assert.equal(j.ok, true);
assert.equal(j.message, "You're set. We'll email you if the Stokke YOYO3 drops below $250.");
let row: any = await db.prepare('SELECT * FROM price_alerts').first();
assert.equal(row.email, 'test@example.com'); assert.equal(row.target_price, 250); assert.equal(row.price_at_signup, 299); assert.equal(row.confirmed, 0); assert.equal(row.confirm_sent_at, null);
assert.equal(sent.length, 0); assert.equal(mcCalls.length, 0);
assert.equal((await runAlerts(env, O)).sending, false);
// same email + product again updates the target, keeps one row and the token
r = await postJson(env, { email: 'test@example.com', product: 'stokke-yoyo3', target: '' });
assert.equal(((await r.json()) as any).message, "You're set. We'll email you if the Stokke YOYO3 drops 5% or more from $299.");
const rows = (await db.prepare('SELECT * FROM price_alerts').all()).results as any[];
assert.equal(rows.length, 1); assert.equal(rows[0].target_price, null); assert.equal(rows[0].token, row.token);
// honeypot: fake success, nothing stored
r = await postJson(env, { email: 'bot@example.com', product: 'stokke-yoyo3', website: 'http://spam' });
assert.equal(((await r.json()) as any).ok, true);
assert.equal(((await db.prepare("SELECT COUNT(*) AS n FROM price_alerts WHERE email='bot@example.com'").first()) as any).n, 0);
// validation + cross-site
assert.equal((await postJson(env, { email: 'nope', product: 'stokke-yoyo3' })).status, 400);
assert.equal((await call(env, '/api/alerts', { method: 'POST', body: '{}', headers: { origin: 'https://evil.test', 'content-type': 'application/json' } })).status, 403);
// newsletter box ticked -> Mailchimp pending signup
r = await postJson({ ...env, MAILCHIMP_API_KEY: 'k-us20', MAILCHIMP_LIST_ID: '1d93ecc0ac' }, { email: 'n@example.com', product: 'stokke-yoyo3', newsletter: '1' });
assert.equal(((await r.json()) as any).newsletter, 'pending'); assert.ok(mcCalls.some((u) => u.includes('us20.api.mailchimp.com/3.0/lists/1d93ecc0ac/members/')));
// rate limit
_resetLimits();
for (let i = 0; i < 8; i++) await postJson(env, { email: `r${i}@example.com`, product: 'stokke-yoyo3' });
assert.equal((await postJson(env, { email: 'r9@example.com', product: 'stokke-yoyo3' })).status, 429);
_resetLimits();

// Token pages: GET only shows a button; POST acts.
const t = row.token;
r = await call(env, `/api/alerts/confirm?t=${t}`);
assert.equal(r.status, 200); assert.match(await r.text(), /<form method="post"/);
assert.equal(((await db.prepare('SELECT confirmed FROM price_alerts WHERE token = ?').bind(t).first()) as any).confirmed, 0);
r = await call(env, `/api/alerts/confirm?t=${t}`, { method: 'POST' });
assert.match(await r.text(), /Confirmed/);
assert.equal(((await db.prepare('SELECT confirmed FROM price_alerts WHERE token = ?').bind(t).first()) as any).confirmed, 1);

// Provider configured: drop detection sends once, never repeats the same drop.
const live: AlertsEnv = { ...env, EMAIL_PROVIDER: 'resend', EMAIL_API_KEY: 'test-key' };
await db.prepare('UPDATE price_alerts SET target_price = 300, price_at_signup = 399 WHERE token = ?').bind(t).run();
let run = await runAlerts(live, O);
assert.equal(run.sending, true);
assert.equal(run.alertsSent, 1); assert.ok(run.confirmsSent >= 1); // backlog confirm emails for the unconfirmed signups
assert.ok(sent.some((s) => s.to === 'test@example.com' && /Price drop/.test(s.subject)));
const before = sent.length;
run = await runAlerts(live, O);
assert.equal(run.alertsSent, 0); assert.equal(run.confirmsSent, 0); assert.equal(sent.length, before);

// Unsubscribe (one-click POST, as a mail app sends it) deletes every alert for that email; stop deletes one.
await postJson(env, { email: 'test@example.com', product: 'no-price', target: '100' });
r = await call(env, `/api/alerts/unsubscribe?t=${t}`, { method: 'POST', body: 'List-Unsubscribe=One-Click', headers: { 'content-type': 'application/x-www-form-urlencoded', origin: 'https://mail.example' } });
assert.match(await r.text(), /unsubscribed/);
assert.equal(((await db.prepare("SELECT COUNT(*) AS n FROM price_alerts WHERE email='test@example.com'").first()) as any).n, 0);
const other: any = await db.prepare("SELECT token FROM price_alerts WHERE email='n@example.com'").first();
await call(env, `/api/alerts/stop?t=${other.token}`, { method: 'POST' });
assert.equal(((await db.prepare("SELECT COUNT(*) AS n FROM price_alerts WHERE email='n@example.com'").first()) as any).n, 0);
assert.equal((await call(env, '/api/alerts/stop?t=short')).status, 400);

console.log('price alerts: all tests passed');
