// Run: npm test  (mocks Mailchimp; makes no network calls)
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { subscribe, mailchimpDatacenter, subscriberHash, normalizeBaby, MESSAGES } from '../../src/lib/subscribe-core';
import { md5 } from '../../src/lib/md5';

// md5 matches Node's for ASCII, unicode and block-boundary lengths
for (const s of ['', 'a', 'Jane@Example.com', 'ünïcødé@exämple.com', 'x'.repeat(55), 'x'.repeat(56), 'x'.repeat(64), 'x'.repeat(200)])
  assert.equal(md5(s), createHash('md5').update(s).digest('hex'), `md5(${s.length})`);
assert.equal(subscriberHash('  A@Example.COM '), createHash('md5').update('a@example.com').digest('hex'));
assert.equal(mailchimpDatacenter('0123456789abcdef-us20'), 'us20');
assert.equal(mailchimpDatacenter('nodatacenter'), null);

type Call = { url: string; method: string; body: any; auth: string };
function mock(responses: Array<[number, any]>) {
  const calls: Call[] = [];
  const f = (async (url: string, init: any) => {
    calls.push({ url, method: init.method, body: JSON.parse(init.body), auth: init.headers.Authorization });
    const [status, body] = responses[Math.min(calls.length - 1, responses.length - 1)];
    return new Response(status === 204 ? null : JSON.stringify(body), { status });
  }) as unknown as typeof fetch;
  return { f, calls };
}
const cfg = { apiKey: 'fakekey123-us20', listId: 'LIST1' };
const hash = createHash('md5').update('a@example.com').digest('hex');

// validation + fallback
assert.deepEqual(await subscribe('nope', cfg), { ok: false, code: 'invalid', error: MESSAGES.invalid });
assert.equal((await subscribe('a@example.com', {}) as any).code, 'unavailable');
assert.equal((await subscribe('a@example.com', { apiKey: 'k-us20' }) as any).code, 'unavailable');
assert.equal((await subscribe('a@example.com', { apiKey: 'no-dc', listId: 'L' }) as any).code, 'unavailable');

// new member -> pending, then tagged
{ const m = mock([[200, { status: 'pending' }], [204, {}]]);
  assert.deepEqual(await subscribe(' A@Example.com', { ...cfg, source: 'home', ip: '1.2.3.4', fetchImpl: m.f }), { ok: true, status: 'pending' });
  assert.equal(m.calls[0].url, `https://us20.api.mailchimp.com/3.0/lists/LIST1/members/${hash}`);
  assert.equal(m.calls[0].method, 'PUT');
  assert.deepEqual(m.calls[0].body, { email_address: 'a@example.com', status_if_new: 'pending', ip_signup: '1.2.3.4' });
  assert.equal(m.calls[0].auth, 'Basic ' + Buffer.from('bss:fakekey123-us20').toString('base64'));
  assert.equal(m.calls[1].url, `https://us20.api.mailchimp.com/3.0/lists/LIST1/members/${hash}/tags`);
  assert.deepEqual(m.calls[1].body, { tags: [{ name: 'website', status: 'active' }, { name: 'src-home', status: 'active' }] }); }

// already subscribed
{ const m = mock([[200, { status: 'subscribed' }], [204, {}]]);
  assert.deepEqual(await subscribe('a@example.com', { ...cfg, fetchImpl: m.f }), { ok: true, status: 'already' }); }

// previously unsubscribed -> PATCH to pending (fresh confirmation email)
{ const m = mock([[200, { status: 'unsubscribed' }], [200, { status: 'pending' }], [204, {}]]);
  assert.deepEqual(await subscribe('a@example.com', { ...cfg, fetchImpl: m.f }), { ok: true, status: 'pending' });
  assert.equal(m.calls[1].method, 'PATCH'); assert.deepEqual(m.calls[1].body, { status: 'pending' }); }

// Mailchimp says the address looks fake/invalid
{ const m = mock([[400, { title: 'Invalid Resource', detail: 'a@example.com looks fake or invalid, please enter a real email address.' }]]);
  assert.equal((await subscribe('a@example.com', { ...cfg, fetchImpl: m.f }) as any).code, 'invalid'); }

// compliance state (e.g. unsubscribed via abuse/forgotten)
{ const m = mock([[400, { title: 'Member In Compliance State', detail: 'a@example.com is in a compliance state due to unsubscribe, bounce, or compliance review and cannot be subscribed.' }]]);
  assert.equal((await subscribe('a@example.com', { ...cfg, fetchImpl: m.f }) as any).code, 'blocked'); }

// server error / bad key
{ const m = mock([[401, { title: 'API Key Invalid' }]]);
  assert.equal((await subscribe('a@example.com', { ...cfg, fetchImpl: m.f }) as any).code, 'error'); }

// tag failure doesn't fail signup
{ const m = mock([[200, { status: 'pending' }], [500, {}]]);
  assert.deepEqual(await subscribe('a@example.com', { ...cfg, fetchImpl: m.f }), { ok: true, status: 'pending' }); }

// ---- optional due date / birthday ----
const T = '2026-10-16';
assert.equal(normalizeBaby(undefined, T), null);
assert.equal(normalizeBaby({}, T), null);
assert.equal(normalizeBaby({ stage: 'expecting' }, T), null); // toggle alone (no month) = nothing
assert.deepEqual(normalizeBaby({ stage: 'expecting', month: '3', year: '2027' }, T), { DUEDATE: '2027-03-01', BABYSTAGE: 'expecting' });
assert.deepEqual(normalizeBaby({ stage: 'expecting', month: '3', year: '2027', date: '2027-03-09' }, T), { DUEDATE: '2027-03-09', BABYSTAGE: 'expecting' }); // exact date wins
assert.deepEqual(normalizeBaby({ stage: 'born', month: 7, year: 2026 }, T), { DUEDATE: '2026-07-01', BABYSTAGE: 'born' });
assert.deepEqual(normalizeBaby({ month: 1, year: 2027 }, T), { DUEDATE: '2027-01-01', BABYSTAGE: 'expecting' }); // stage inferred
assert.equal(normalizeBaby({ stage: 'born', date: '2027-01-01' }, T), null); // born in the future
assert.equal(normalizeBaby({ stage: 'expecting', date: '2028-06-01' }, T), null); // too far out
assert.equal(normalizeBaby({ stage: 'born', date: '2020-01-01' }, T), null); // older than 3 years
assert.equal(normalizeBaby({ date: '2027-02-30' }, T), null); // not a real date
assert.equal(normalizeBaby({ month: 13, year: 2027 }, T), null);

// merge fields are sent only when given
{ const m = mock([[200, { status: 'pending' }], [204, {}]]);
  await subscribe('a@example.com', { ...cfg, fetchImpl: m.f, today: T, baby: { stage: 'expecting', month: '3', year: '2027' } });
  assert.deepEqual(m.calls[0].body.merge_fields, { DUEDATE: '2027-03-01', BABYSTAGE: 'expecting' }); }
{ const m = mock([[200, { status: 'pending' }], [204, {}]]);
  await subscribe('a@example.com', { ...cfg, fetchImpl: m.f, today: T, baby: { stage: 'expecting' } });
  assert.equal('merge_fields' in m.calls[0].body, false); }
// if Mailchimp rejects the merge fields, the signup still goes through without them
{ const m = mock([[400, { title: 'Invalid Resource', detail: 'Your merge fields were invalid.' }], [200, { status: 'pending' }], [204, {}]]);
  assert.deepEqual(await subscribe('a@example.com', { ...cfg, fetchImpl: m.f, today: T, baby: { month: 3, year: 2027 } }), { ok: true, status: 'pending' });
  assert.equal(m.calls.length, 3); assert.equal('merge_fields' in m.calls[1].body, false); }

console.log('subscribe-core: all tests passed');
