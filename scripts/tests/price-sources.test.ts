// Run: npm test   (backup price source for Shopify stores behind a bot challenge, and the staleness guard)
import assert from 'node:assert/strict';
// @ts-ignore: plain .mjs module
import { shopifyJsonUrl, extractShopifyJson } from '../lib/extract.mjs';
import { isStale, daysBetween, STALE_AFTER_DAYS } from '../../src/lib/data';

// Product URL -> Shopify Ajax Product API URL (also with a locale prefix); anything else -> null
assert.equal(shopifyJsonUrl('https://www.albeebaby.com/products/stokke-clikk-high-chair-cloud-grey'), 'https://www.albeebaby.com/products/stokke-clikk-high-chair-cloud-grey.js');
assert.equal(shopifyJsonUrl('https://ergobaby.com/en-us/products/omni-classic-baby-carrier?variant=1'), 'https://ergobaby.com/en-us/products/omni-classic-baby-carrier.js');
assert.equal(shopifyJsonUrl('https://www.stokke.com/USA/en-us/high-chairs/clikk-highchairs/5521.html'), null);

// Cents -> dollars; cheapest in-stock variant; compare_at as list price; sold-out when nothing is available
const one = extractShopifyJson({ title: 'Stokke Clikk', variants: [{ price: 15120, compare_at_price: 18900, available: true }] })!;
assert.deepEqual([one.price, one.priceHigh, one.listPrice, one.availability, one.method], [151.2, null, 189, 'InStock', 'shopify-ajax']);
const multi = extractShopifyJson({ variants: [{ price: 17900, available: false }, { price: 18900, available: true }, { price: 19900, available: true }] })!;
assert.deepEqual([multi.price, multi.priceHigh, multi.availability], [189, 199, 'InStock']);
assert.equal(extractShopifyJson({ variants: [{ price: 9900, available: false }] })!.availability, 'OutOfStock');
assert.equal(extractShopifyJson({ variants: [] }), null);
assert.equal(extractShopifyJson(null), null);

// Staleness: a reading older than STALE_AFTER_DAYS is never a current price
assert.equal(STALE_AFTER_DAYS, 3);
assert.equal(isStale({ date: '2026-10-29' }, '2026-11-01'), false);
assert.equal(isStale({ date: '2026-10-28' }, '2026-11-01'), true);
assert.equal(isStale({ date: '2026-10-24' }, '2026-11-01'), true);
assert.equal(daysBetween('2026-10-24', '2026-11-01'), 8);
console.log('price-sources: all tests passed');
