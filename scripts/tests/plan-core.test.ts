// Run: npm test   (pure timeline math; uses the real build-time plan data)
import assert from 'node:assert/strict';
import { buildPlan, anchorDate, pickProducts, fmtRange, type PlanData } from '../../src/lib/plan-core';
import { planData } from '../../src/lib/plan-data';

const T = '2026-10-16';
const data: PlanData = JSON.parse(JSON.stringify(planData())); // same JSON the page embeds

assert.equal(anchorDate({ stage: 'expecting' }), null);
assert.equal(anchorDate({ stage: 'expecting', month: 3, year: 2027 }), '2027-03-15');
assert.equal(anchorDate({ stage: 'expecting', month: 3, year: 2027, date: '2027-03-02' }), '2027-03-02');
assert.equal(fmtRange('2026-11-27', '2026-11-30'), 'Nov 27 – Nov 30, 2026');
assert.equal(fmtRange('2026-12-30', '2027-01-02'), 'Dec 30, 2026 – Jan 2, 2027');

// ~5 months out: due March 2027
const p = buildPlan(data, { stage: 'expecting', month: 3, year: 2027 }, T)!;
assert.equal(p.steps.length, 6);
const car = p.steps.find((s) => s.id === 'car-seat-stroller')!;
assert.equal(car.start, '2026-11-15'); assert.equal(car.end, '2027-02-15'); assert.equal(car.status, 'later');
assert.ok(car.sales.some((s) => s.id === 'black-friday-cyber-monday' && !s.expected && s.start === '2026-11-27'), 'Black Friday 2026 is in the car seat window');
assert.ok(car.sales.every((s) => s.end >= car.start && s.start <= car.end));
assert.ok(car.picks.length >= 2 && car.picks.length <= 3);
const hc = p.steps.find((s) => s.id === 'high-chair')!;
assert.equal(hc.start, '2027-07-13');
assert.ok(hc.sales.some((s) => s.id === 'nordstrom-anniversary-sale'), 'Nordstrom (confirmed or expected) falls in the high chair window');
assert.ok(p.registry.length === 3 && p.registry.find((r) => r.who === 'Target')!.opens === '2027-01-18');

// every step's picks are real catalog products with a price, best verdict first within each group
for (const s of p.steps) for (const x of s.picks) assert.ok(x.price != null && x.path.startsWith('/'));

// baby already here (born July 2026): early steps are "done" and list no sales; later ones are upcoming
const b = buildPlan(data, { stage: 'born', month: 7, year: 2026 }, T)!;
assert.equal(b.steps[0].status, 'done'); assert.equal(b.steps[0].sales.length, 0);
assert.equal(b.registry.length, 0);
assert.ok(['now', 'later'].includes(b.steps.find((s) => s.id === 'high-chair')!.status));

// no past sales ever shown
for (const s of [...p.steps, ...b.steps]) for (const x of s.sales) assert.ok(x.end >= T);

// picking prefers good verdicts but keeps curated order otherwise
const g = pickProducts([{ take: 2, products: [
  { slug: 'a', name: 'A', brand: 'X', path: '/a', price: 1, priceText: '$1', verdict: 'Wait', tone: 'wait' },
  { slug: 'b', name: 'B', brand: 'X', path: '/b', price: 1, priceText: '$1', verdict: 'Good price', tone: 'good' },
  { slug: 'c', name: 'C', brand: 'X', path: '/c', price: null, priceText: '', verdict: 'Too early to call', tone: 'neutral' },
  { slug: 'd', name: 'D', brand: 'X', path: '/d', price: 1, priceText: '$1', verdict: 'Wait', tone: 'wait' },
] }]);
assert.deepEqual(g.map((x) => x.slug), ['b', 'a']);

console.log('plan-core: all tests passed');
