// Run: npm test   (the /api/subscribe handler end to end, with Mailchimp mocked via a stubbed fetch)
import assert from 'node:assert/strict';
import { handleSubscribe, type Env } from '../../worker/index';

const calls: { url: string; body: any }[] = [];
globalThis.fetch = (async (url: string, init: any) => { calls.push({ url, body: JSON.parse(init.body) }); return new Response(JSON.stringify({ status: 'pending' }), { status: 200 }); }) as any;
const env = { MAILCHIMP_API_KEY: 'fake-us20', MAILCHIMP_LIST_ID: 'L1' } as unknown as Env;
const post = (body: BodyInit, headers: Record<string, string> = {}) => handleSubscribe(new Request('https://x.test/api/subscribe', { method: 'POST', body, headers }), env);

// plain form post, no baby fields (the old behaviour): no merge_fields, redirect to thanks
let r = await post(new URLSearchParams({ email: 'a@example.com', source: 'home', baby_stage: 'expecting', due_month: '', due_year: '', due_date: '' }));
assert.equal(r.status, 303); assert.match(r.headers.get('location')!, /\/newsletter\/thanks$/);
assert.equal('merge_fields' in calls[0].body, false);

// form post with month + year
calls.length = 0;
const nextYear = new Date().getUTCFullYear() + (new Date().getUTCMonth() >= 6 ? 1 : 0);
r = await post(new URLSearchParams({ email: 'b@example.com', baby_stage: 'expecting', due_month: '3', due_year: String(nextYear), due_date: '' }));
assert.equal(r.status, 303);
assert.deepEqual(calls[0].body.merge_fields, { DUEDATE: `${nextYear}-03-01`, BABYSTAGE: 'expecting' });

// JSON (progressive-JS form) with an exact birthday in the past
calls.length = 0;
const d = new Date(Date.now() - 60 * 86400000).toISOString().slice(0, 10);
r = await post(JSON.stringify({ email: 'c@example.com', baby_stage: 'born', due_date: d }), { 'content-type': 'application/json', accept: 'application/json' });
assert.equal(r.status, 200); assert.equal((await r.json()).ok, true);
assert.deepEqual(calls[0].body.merge_fields, { DUEDATE: d, BABYSTAGE: 'born' });

// without Mailchimp config: graceful fallback, no network
calls.length = 0;
r = await handleSubscribe(new Request('https://x.test/api/subscribe', { method: 'POST', body: JSON.stringify({ email: 'd@example.com' }), headers: { 'content-type': 'application/json', accept: 'application/json' } }), {} as Env);
assert.equal(r.status, 503); assert.equal(calls.length, 0);

console.log('worker: all tests passed');
