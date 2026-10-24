// Run: npm test   (signup funnel events: POST /e beacon + success/error logging in /api/subscribe, D1 mocked)
import assert from 'node:assert/strict';
import { handleSubscribe, handleBeacon, type Env } from '../../worker/index';
import { _resetRateLimit, cleanFormId, cleanPage } from '../../worker/signup-events';

type Row = unknown[];
const rows: Row[] = [];
let failWrites = false;
const db = { prepare: (sql: string) => { assert.match(sql, /^INSERT INTO signup_events \(ts, day, event, error_code, page, form_id, referrer_host, device, country\)/); return { bind: (...a: unknown[]) => ({ run: async () => { if (failWrites) throw new Error('d1 down'); rows.push(a); } }) }; } };
const env = { CLICKS_DB: db } as unknown as Env;
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148';
const beacon = (body: string, h: Record<string, string> = {}) => handleBeacon(new Request('https://babysaleseason.com/e', { method: 'POST', body, headers: { 'content-type': 'text/plain;charset=UTF-8', 'user-agent': UA, referer: 'https://www.google.com/search?q=x', ...h } }), env);

// valid view / focus / submit
for (const e of ['view', 'focus', 'submit']) assert.equal((await beacon(JSON.stringify({ e, p: '/sales-calendar', f: 'calendar' }))).status, 204);
assert.equal(rows.length, 3);
const [ts, day, ev, code, page, form, ref, device, country] = rows[0] as string[];
assert.match(ts, /^\d{4}-\d{2}-\d{2}T.*Z$/); assert.equal(day, ts.slice(0, 10));
assert.deepEqual([ev, code, page, form, ref, device, country], ['view', '', '/sales-calendar', 'calendar', 'www.google.com', 'mobile', '']);
assert.ok(!JSON.stringify(rows).includes('iPhone'), 'full UA never stored');

// rejects: unknown/server-only events, bad page, junk, oversize, GET, cross-site
rows.length = 0;
for (const b of [JSON.stringify({ e: 'success', p: '/x' }), JSON.stringify({ e: 'error', p: '/x' }), JSON.stringify({ e: 'click', p: '/x' }), JSON.stringify({ e: 'view', p: 'https://evil.test/' }), JSON.stringify({ e: 'view' }), 'not json', '[]', JSON.stringify({ e: 'view', p: '/x', pad: 'a'.repeat(600) })]) {
  assert.equal((await beacon(b)).status >= 400, true, b.slice(0, 40));
}
assert.equal((await handleBeacon(new Request('https://babysaleseason.com/e'), env)).status, 405);
assert.equal((await beacon(JSON.stringify({ e: 'view', p: '/x' }), { origin: 'https://evil.test' })).status, 403);
assert.equal(rows.length, 0);

// rate limit per client
_resetRateLimit();
let last = 0;
for (let i = 0; i < 25; i++) last = (await beacon(JSON.stringify({ e: 'view', p: '/x' }), { 'cf-connecting-ip': '203.0.113.9' })).status;
assert.equal(last, 429); assert.equal(rows.length, 20);
assert.ok(!JSON.stringify(rows).includes('203.0.113.9'), 'IP never stored');
_resetRateLimit();

// a failing D1 write never breaks the beacon
failWrites = true; assert.equal((await beacon(JSON.stringify({ e: 'focus', p: '/x' }))).status, 204); failWrites = false;

// sanitizers
assert.equal(cleanPage('/car-seats/nuna-pipa'), '/car-seats/nuna-pipa'); assert.equal(cleanPage('//evil'), ''); assert.equal(cleanPage('/a?b=c'), '');
assert.equal(cleanFormId('product:uppababy-vista'), 'product-uppababy-vista');

// /api/subscribe logs success / error server-side, after the Mailchimp result
rows.length = 0;
globalThis.fetch = (async () => new Response(JSON.stringify({ status: 'pending' }), { status: 200 })) as any;
const mc = { ...env, MAILCHIMP_API_KEY: 'fake-us20', MAILCHIMP_LIST_ID: 'L1' } as unknown as Env;
const sub = (body: Record<string, string>, e: Env = mc) => handleSubscribe(new Request('https://babysaleseason.com/api/subscribe', { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json', accept: 'application/json', 'user-agent': UA } }), e);
let r = await sub({ email: 'ok@example.com', source: 'calendar', page: '/sales-calendar', form_id: 'calendar' });
assert.equal(r.status, 200);
r = await sub({ email: 'not-an-email', source: 'calendar', page: '/sales-calendar', form_id: 'calendar' });
assert.equal(r.status, 400);
assert.deepEqual(rows.map((x) => [x[2], x[3], x[4], x[5]]), [['success', '', '/sales-calendar', 'calendar'], ['error', 'invalid', '/sales-calendar', 'calendar']]);
assert.ok(!JSON.stringify(rows).includes('example.com') && !JSON.stringify(rows).includes('not-an-email'), 'email never stored');

// form_id falls back to source; page falls back to the referer path
rows.length = 0;
await handleSubscribe(new Request('https://babysaleseason.com/api/subscribe', { method: 'POST', body: new URLSearchParams({ email: 'bad', source: 'product:nuna-pipa' }), headers: { referer: 'https://babysaleseason.com/car-seats/nuna-pipa' } }), mc);
assert.deepEqual([rows[0][2], rows[0][4], rows[0][5]], ['error', '/car-seats/nuna-pipa', 'product-nuna-pipa']);

// logging failure never breaks the signup
failWrites = true;
r = await sub({ email: 'ok2@example.com', page: '/plan', form_id: 'plan' });
assert.equal(r.status, 200); assert.equal((await r.json()).ok, true);
failWrites = false;

console.log('signup-events: all tests passed');
