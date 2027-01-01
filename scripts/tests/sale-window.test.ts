// Sale window rules: live / upcoming / ended for dated sale occurrences, through one interface. Run: npm test
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { saleWindow, hasEnded, isLive, isSpring } from '../../src/lib/sale-window';
import { currentStokkeSale, blackFridayMetaDescription, saleNotEnded } from '../../src/lib/bf-meta';
import { eventStatus, type SaleEvent } from '../../src/lib/data';

const o = (start: string, end: string, label = `${start}..${end}`) => ({ start, end, label, sources: [] });
// Listed out of order on purpose: callers must not depend on file order.
const bf2026 = o('2026-11-27', '2026-11-30', 'BF 2026');
const bf2025 = o('2025-11-28', '2025-12-01', 'BF 2025');
const bf2027 = o('2027-11-26', '2027-11-29', 'BF 2027');
const occ = [bf2026, bf2027, bf2025];

// Before this year's sale: next is 2026, last is 2025, nothing live.
let w = saleWindow(occ, '2026-11-26');
assert.deepEqual(w.sorted.map((x) => x.label), ['BF 2025', 'BF 2026', 'BF 2027']);
assert.equal(w.live, null);
assert.equal(w.next, bf2026);
assert.equal(w.last, bf2025);
assert.equal(w.current, bf2026);
assert.equal(w.latest, bf2026);

// First and last day are both live (inclusive end date: "ends Nov 30" is still on all of Nov 30, ET).
for (const day of ['2026-11-27', '2026-11-30']) {
  w = saleWindow(occ, day);
  assert.equal(w.live, bf2026, day);
  assert.equal(w.current, bf2026, day);
  assert.equal(w.last, bf2025, day);
  assert.equal(w.next, bf2027, day);
}

// The day after the end date it has ended: never shown as live or current again.
w = saleWindow(occ, '2026-12-01');
assert.equal(w.live, null);
assert.equal(w.last, bf2026);
assert.equal(w.current, bf2027);
assert.equal(hasEnded(bf2026, '2026-12-01'), true);
assert.equal(hasEnded(bf2026, '2026-11-30'), false);

// Nothing upcoming: latest falls back to the most recent ended occurrence; current is null.
w = saleWindow([bf2025, bf2026], '2026-12-01');
assert.equal(w.current, null);
assert.equal(w.latest, bf2026);
assert.deepEqual(saleWindow([], '2026-12-01'), { sorted: [], live: null, next: null, last: null, current: null, latest: null });

// Filter (spring vs fall trade-in rounds) applies before every rule.
const spring = o('2026-04-12', '2026-04-25', 'spring');
const fall = o('2026-09-07', '2026-09-20', 'fall');
assert.equal(isSpring(spring), true);
assert.equal(isSpring(fall), false);
assert.equal(saleWindow([fall, spring], '2026-05-01', isSpring).latest, spring);
assert.equal(saleWindow([fall, spring], '2026-05-01', (x) => !isSpring(x)).latest, fall);

// eventStatus is built on the same window.
const ev = (occurrences: ReturnType<typeof o>[], extra: Partial<SaleEvent> = {}) => ({ id: 'x', name: 'X', retailer: 'r', kind: 'sale', summary: '', occurrences, ...extra }) as SaleEvent;
assert.deepEqual(eventStatus(ev(occ), '2026-11-29'), { state: 'live', occurrence: bf2026, last: bf2026, daysAway: 0, label: 'Happening now' });
assert.deepEqual(eventStatus(ev(occ), '2026-11-20'), { state: 'upcoming', occurrence: bf2026, last: bf2025, daysAway: 7, label: 'Announced' });
assert.equal(eventStatus(ev([bf2025, bf2026]), '2026-12-01').state, 'ended');
assert.equal(eventStatus(ev([bf2025, bf2026], { typicalMonth: 'November' }), '2026-12-01').label, 'Typically November');
assert.equal(eventStatus(ev([], { kind: 'always-on' }), '2026-12-01').state, 'always');

// Black Friday meta: after the 2026 window, recap framing is used; it does not lead with Stokke's dates.
// The Stokke occurrence itself stays current through its end date and drops the day after.
const stokke = ev([o('2026-11-19', '2026-12-08')], { id: 'stokke-holiday-sale', kind: 'brand-sale', brand: 'Stokke' });
assert.equal(currentStokkeSale('2026-12-08', [stokke])?.end, '2026-12-08');
assert.equal(currentStokkeSale('2026-12-09', [stokke]), null);
assert.match(blackFridayMetaDescription(80, '2026-12-08', [stokke]), /What actually went on sale for Black Friday 2026/);
assert.doesNotMatch(blackFridayMetaDescription(80, '2026-12-08', [stokke]), /Stokke's sale runs/);
assert.doesNotMatch(blackFridayMetaDescription(80, '2026-12-09', [stokke]), /Stokke's sale runs/);
assert.match(blackFridayMetaDescription(80, '2026-12-09', [stokke]), /including SNOO, Stokke, Nanit and Doona/);
assert.equal(saleNotEnded('2026-11-30', '2026-11-30'), true);
assert.equal(saleNotEnded('2026-11-30', '2026-12-01'), false);

// Data guard: every occurrence in the sale calendar is a real ISO range (a typo'd end date would make a sale
// look ended, or live forever).
const events = JSON.parse(fs.readFileSync('data/sale-events.json', 'utf8')) as SaleEvent[];
const iso = /^\d{4}-\d{2}-\d{2}$/;
for (const e of events) for (const x of e.occurrences) {
  assert.match(x.start, iso, `${e.id} start ${x.start}`);
  assert.match(x.end, iso, `${e.id} end ${x.end}`);
  assert.ok(!Number.isNaN(Date.parse(x.start)) && !Number.isNaN(Date.parse(x.end)), `${e.id} ${x.start}..${x.end} parses`);
  assert.ok(x.start <= x.end, `${e.id}: start ${x.start} is after end ${x.end}`);
  if (x.redeemUntil) assert.ok(x.redeemUntil >= x.end, `${e.id}: redeemUntil before end`);
}
// Happiest Baby's Holiday Sale ended at 11:59 p.m. PST Dec 31, 2026 = 2:59 a.m. ET Jan 1, 2027.
const timed = { ...o('2026-12-15', '2026-12-31'), startsAt: '2026-12-15T00:00:00-08:00', endsAt: '2027-01-01T00:00:00-08:00' };
assert.equal(hasEnded(timed, '2026-12-31', Date.parse('2026-12-31T23:00:00-05:00')), false);
assert.equal(isLive(timed, '2026-12-15', Date.parse('2026-12-15T02:59:00-05:00')), false);
assert.equal(isLive(timed, '2026-12-15', Date.parse('2026-12-15T03:00:00-05:00')), true);
assert.equal(isLive(timed, '2027-01-01', Date.parse('2027-01-01T00:40:00-05:00')), true);
assert.equal(isLive(timed, '2027-01-01', Date.parse('2027-01-01T02:59:59-05:00')), true);
assert.equal(hasEnded(timed, '2027-01-01', Date.parse('2027-01-01T03:00:00-05:00')), true);
assert.equal(hasEnded(timed, '2027-01-02', Date.parse('2027-01-01T00:40:00-05:00')), true);
assert.equal(hasEnded(timed, '2026-12-31', Date.parse('2027-01-02T00:40:00-05:00')), false);
const hbEvent = (JSON.parse(fs.readFileSync('data/sale-events.json', 'utf8')) as SaleEvent[]).find((e) => e.id === 'happiest-baby-holiday-sale-2026')!;
assert.equal(hbEvent.occurrences[0].endsAt, timed.endsAt);

console.log('sale-window: all tests passed');
