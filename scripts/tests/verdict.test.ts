// Locks list-price-adjusted past-sale comparisons in the verdict rule. Run: npm test
import assert from 'node:assert/strict';
import { comparableKnownSale, computeVerdict, RULE } from '../../src/lib/verdict';

const snooNow = 1496.25;
const snoo2025Sale = 1186.5;
const snoo2025List = 1695;
const snooListNow = 1995;

const raw = comparableKnownSale(snoo2025Sale, undefined, snooListNow);
assert.equal(raw.adjusted, false);
assert.equal(raw.ref, snoo2025Sale);

const sameList = comparableKnownSale(snoo2025Sale, snoo2025List, snoo2025List);
assert.equal(sameList.adjusted, false);
assert.equal(sameList.ref, snoo2025Sale);

const adjusted = comparableKnownSale(snoo2025Sale, snoo2025List, snooListNow);
assert.equal(adjusted.adjusted, true);
assert.equal(adjusted.ref, 1396.5);

// Unadjusted (the old bug): $1,496.25 vs $1,186.50 is 26% above, Wait.
const wait = computeVerdict({
  best: snooNow, lowestSeen: snooNow, knownSale: snoo2025Sale, msrp: snooListNow,
  daysTracked: 37, nextBigSale: 5,
});
assert.equal(wait.label, 'Wait');
assert.match(wait.reason, /26% above the best verified past sale price/);

// Adjusted: 30% off today's $1,995 list is $1,396.50; $1,496.25 is 7% above, Fair.
const fair = computeVerdict({
  best: snooNow, lowestSeen: snooNow, knownSale: adjusted.ref, knownSaleAdjusted: true,
  msrp: snooListNow, daysTracked: 37, nextBigSale: 5,
});
assert.equal(fair.label, 'Fair');
assert.equal(fair.tone, 'fair');
assert.match(fair.reason, /7% above the best verified past sale, adjusted for the list-price change since then/);
assert.equal(fair.reason.includes('Black Friday is'), false); // Fair band, no "wait for BF" clause

// A past sale that is now the everyday price is still ignored (Doona-style).
const ignored = computeVerdict({
  best: 550, lowestSeen: 550, knownSale: 550, msrp: 550, daysTracked: 10, nextBigSale: 5,
});
assert.equal(ignored.label, 'Wait');
assert.match(ignored.reason, /Full price/);
assert.equal(ignored.basis, 'msrp');

// Within 3% of the adjusted floor stays Good price.
const good = computeVerdict({
  best: 1396.5, lowestSeen: 1396.5, knownSale: 1396.5, knownSaleAdjusted: true,
  msrp: snooListNow, daysTracked: 37, nextBigSale: 5,
});
assert.equal(good.label, 'Good price');
assert.match(good.reason, /at or below the best verified past sale, adjusted for the list-price change since then/);

assert.ok(RULE.fairWithinPct === 0.12 && RULE.goodWithinPct === 0.03);
console.log('verdict: ok');
