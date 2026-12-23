#!/usr/bin/env node
// Conservative MSRP derivation from brand-site snapshots only. Never overwrites an MSRP that is already set.
//  - Brand page shows an "original/regular" price  -> MSRP = that price.
//  - Brand page shows one price, no sale marker    -> MSRP = that price (brand's everyday price).
//  - Brand page shows a range across colors/versions and no sale marker -> MSRP left empty, range noted.
import fs from 'node:fs';
const P = JSON.parse(fs.readFileSync('data/products.json', 'utf8'));
const snaps = fs.readFileSync('data/price-snapshots.jsonl', 'utf8').trim().split('\n').filter(Boolean).map(JSON.parse);
let n = 0;
for (const p of P) {
  if (p.msrp || p.msrpLocked) continue;
  const s = snaps.filter((x) => x.product === p.slug && x.retailer === 'brand').sort((a, b) => b.ts.localeCompare(a.ts))[0]; // latest check
  if (!s) continue;
  if (s.listPrice) p.msrp = { amount: s.listPrice, source: s.url, basis: "Brand site's listed original price", verifiedOn: s.date };
  // A product whose brand price varied by color/version keeps that range: a later single price can be a
  // temporary sale on every color (e.g. UPPAbaby Vista V3 "Final Sale" $799.99 on Dec 23, 2026), not a new MSRP.
  else if (!s.priceHigh && p.brandPriceRange) { /* keep the recorded range */ }
  else if (!s.priceHigh) p.msrp = { amount: s.price, source: s.url, basis: "Brand site's everyday price (no sale marked)", verifiedOn: s.date };
  else p.brandPriceRange = { low: s.price, high: s.priceHigh, source: s.url, verifiedOn: s.date, note: 'Brand-site price varies by color/version' };
  n++;
}
fs.writeFileSync('data/products.json', JSON.stringify(P, null, 2));
console.log(`MSRP/brand range set for ${n} products`);
