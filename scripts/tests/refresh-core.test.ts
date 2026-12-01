// Nightly refresh core: which listings get fetched, what gets appended, what gets flagged, what the status file
// records. In-memory only (no network, no files). Run: npm test
import assert from 'node:assert/strict';
// @ts-ignore: plain .mjs module
import { planJobs, shouldRetry, toSnapshots, findSuspects, mergeStatus } from '../lib/refresh-core.mjs';

const products = [
  { slug: 'stokke-tripp-trapp', retailers: [
    { retailer: 'brand', url: 'https://stokke.test/tt' }, { retailer: 'amazon', url: 'https://amazon.test/tt' }, { retailer: 'albee', url: 'https://albee.test/tt' },
  ] },
  { slug: 'nanit-pro', retailers: [{ retailer: 'brand', url: 'https://nanit.test/pro' }, { retailer: 'target', url: 'https://target.test/pro' }] },
];

// Only brand / Albee / MacroBaby listings are fetched (no Amazon or Target scraping); --only and --retailer narrow it.
assert.deepEqual(planJobs(products), [
  { product: 'stokke-tripp-trapp', retailer: 'brand', url: 'https://stokke.test/tt' },
  { product: 'stokke-tripp-trapp', retailer: 'albee', url: 'https://albee.test/tt' },
  { product: 'nanit-pro', retailer: 'brand', url: 'https://nanit.test/pro' },
]);
assert.deepEqual(planJobs(products, { only: new Set(['nanit-pro']) }).map((j: { product: string }) => j.product), ['nanit-pro']);
assert.deepEqual(planJobs(products, { onlyRetailer: new Set(['albee']) }).map((j: { retailer: string }) => j.retailer), ['albee']);

// One retry for transient failures only.
assert.equal(shouldRetry({ ok: false, error: 'http-503' }), true);
assert.equal(shouldRetry({ ok: false, error: 'timeout' }), true);
assert.equal(shouldRetry({ ok: false, error: 'http-403' }), false);
assert.equal(shouldRetry({ ok: false, error: 'no-structured-price' }), false);
assert.equal(shouldRetry({ ok: true, price: 1 }), false);

// Snapshot rows: exact shape and field order of data/price-snapshots.jsonl; failures are not appended.
const now = new Date('2026-12-01T06:05:00.000Z');
const results = [
  { product: 'stokke-tripp-trapp', retailer: 'brand', url: 'https://stokke.test/tt', res: { ok: true, price: 279.2, listPrice: 349, availability: 'InStock', method: 'json-ld' } },
  { product: 'stokke-tripp-trapp', retailer: 'albee', url: 'https://albee.test/tt', res: { ok: true, price: 105, priceHigh: 129, method: 'shopify-ajax' } },
  { product: 'nanit-pro', retailer: 'brand', url: 'https://nanit.test/pro', res: { ok: false, error: 'http-403' } },
];
const snaps = toSnapshots(results, now);
assert.equal(JSON.stringify(snaps[0]), JSON.stringify({ date: '2026-12-01', ts: '2026-12-01T06:05:00.000Z', product: 'stokke-tripp-trapp', retailer: 'brand', price: 279.2, priceHigh: null, listPrice: 349, availability: 'InStock', method: 'json-ld', url: 'https://stokke.test/tt' }));
assert.deepEqual([snaps[1].priceHigh, snaps[1].listPrice, snaps[1].availability], [129, null, null]);
assert.equal(snaps.length, 2);

// Suspiciously low: under 50% of the product's median from listings we still track (3+ readings needed).
const past = [349, 349, 339, 349].map((price, i) => ({ product: 'stokke-tripp-trapp', retailer: 'brand', price, ts: `2026-11-2${i}` }))
  .concat([{ product: 'stokke-tripp-trapp', retailer: 'dropped-store', price: 10, ts: '2026-11-01' }]);
const suspects = findSuspects(snaps, past, products);
assert.deepEqual([...suspects.entries()], [['stokke-tripp-trapp|albee', { price: 105, median: 349 }]]);
assert.equal(findSuspects(snaps, past.slice(0, 2), products).size, 0); // too little history: never flagged

// Status: per-listing last attempt; lastSuccess survives a failure; untouched listings stay; input not mutated.
const before = {
  'nanit-pro|brand': { lastAttempt: '2026-11-30T06:00:00.000Z', ok: true, error: null, lastSuccess: '2026-11-30T06:00:00.000Z' },
  'other|macrobaby': { lastAttempt: 'x', ok: true, error: null, lastSuccess: 'x' },
};
const snapshotOfBefore = JSON.stringify(before);
const after = mergeStatus(before, results, suspects, now);
assert.equal(JSON.stringify(before), snapshotOfBefore);
assert.deepEqual(Object.keys(after), ['nanit-pro|brand', 'other|macrobaby', 'stokke-tripp-trapp|brand', 'stokke-tripp-trapp|albee']);
assert.deepEqual(after['nanit-pro|brand'], { lastAttempt: now.toISOString(), ok: false, error: 'http-403', lastSuccess: '2026-11-30T06:00:00.000Z' });
assert.deepEqual(after['stokke-tripp-trapp|albee'], { lastAttempt: now.toISOString(), ok: true, error: null, lastSuccess: now.toISOString(), suspectLow: { price: 105, median: 349 } });
assert.equal(after['other|macrobaby'], before['other|macrobaby']);
console.log('refresh-core: all tests passed');
