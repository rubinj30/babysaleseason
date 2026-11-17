// Preferred-affiliate tie-break: Stokke first, then Nanit, then everyone else. Run: npm test
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  PREFERRED_AFFILIATE_BRANDS,
  brandSiteTiedOrBest,
  compareDealDiscount,
  comparePreferredAffiliate,
  isPreferredAffiliateBrand,
  isPreferredBrandSiteUrl,
  preferredAffiliateRank,
} from '../../src/lib/preferred-affiliates';

assert.deepEqual([...PREFERRED_AFFILIATE_BRANDS], ['Stokke', 'Nanit']);
assert.ok(preferredAffiliateRank('Stokke') > preferredAffiliateRank('Nanit'));
assert.ok(preferredAffiliateRank('Nanit') > preferredAffiliateRank('Happiest Baby'));
assert.equal(preferredAffiliateRank('Happiest Baby'), 0);
assert.equal(preferredAffiliateRank('UPPAbaby'), 0);
assert.equal(isPreferredAffiliateBrand('Stokke'), true);
assert.equal(isPreferredAffiliateBrand('Nanit'), true);
assert.equal(isPreferredAffiliateBrand('Step2'), false);

assert.ok(comparePreferredAffiliate('Stokke', 'Nanit') < 0, 'Stokke sorts before Nanit');
assert.ok(comparePreferredAffiliate('Nanit', 'Happiest Baby') < 0, 'Nanit sorts before other brands');
assert.equal(comparePreferredAffiliate('UPPAbaby', 'Happiest Baby'), 0);

assert.equal(isPreferredBrandSiteUrl('Stokke', 'https://www.stokke.com/USA/en-us/highchairs/tripp-trapp'), true);
assert.equal(isPreferredBrandSiteUrl('Stokke', 'https://www.albeebaby.com/products/stokke-clikk'), false);
assert.equal(isPreferredBrandSiteUrl('Nanit', 'https://www.nanit.com/products/smart-baby-monitor'), true);
assert.equal(isPreferredBrandSiteUrl('Nanit', 'https://www.amazon.com/dp/example'), false);
assert.equal(isPreferredBrandSiteUrl('UPPAbaby', 'https://uppababy.com/vista'), false);

// Same Stokke rule: feature the brand only when its site ties or beats other stores.
assert.equal(brandSiteTiedOrBest({ brand: 'Stokke', brandSitePrice: 299, otherPrices: [299, 320] }), true);
assert.equal(brandSiteTiedOrBest({ brand: 'Stokke', brandSitePrice: 298, otherPrices: [299] }), true);
assert.equal(brandSiteTiedOrBest({ brand: 'Stokke', brandSitePrice: 310, otherPrices: [299] }), false);
assert.equal(brandSiteTiedOrBest({ brand: 'Stokke', brandSitePrice: null, otherPrices: [299] }), false);
assert.equal(brandSiteTiedOrBest({ brand: 'Stokke', brandSitePrice: 299, otherPrices: [] }), true);
assert.equal(brandSiteTiedOrBest({ brand: 'Nanit', brandSitePrice: 217.49, otherPrices: [217.49] }), true);
assert.equal(brandSiteTiedOrBest({ brand: 'Nanit', brandSitePrice: 289.99, otherPrices: [217.49] }), false);
// Non-preferred brands are unchanged: they can appear even with no brand-site price.
assert.equal(brandSiteTiedOrBest({ brand: 'Happiest Baby', brandSitePrice: null, otherPrices: [199] }), true);

// Homepage-style sort: same discount, Stokke then Nanit, then others in their original order.
const deals = [
  { brand: 'Happiest Baby', pctBelowMsrp: 0.25, name: 'SNOO' },
  { brand: 'Nanit', pctBelowMsrp: 0.25, name: 'Nanit Pro' },
  { brand: 'Stokke', pctBelowMsrp: 0.25, name: 'YOYO³' },
  { brand: 'Owlet', pctBelowMsrp: 0.30, name: 'Dream Sock' },
  { brand: 'UPPAbaby', pctBelowMsrp: 0.25, name: 'Cruz' },
].sort(compareDealDiscount);
assert.deepEqual(deals.map((d) => d.name), ['Dream Sock', 'YOYO³', 'Nanit Pro', 'SNOO', 'Cruz']);

// A higher discount still beats a preferred brand at a lower discount.
const mixed = [
  { brand: 'Stokke', pctBelowMsrp: 0.20 },
  { brand: 'Happiest Baby', pctBelowMsrp: 0.25 },
].sort(compareDealDiscount);
assert.deepEqual(mixed.map((d) => d.brand), ['Happiest Baby', 'Stokke']);

// Newsletter rank formula: (good?1000:0) + offPct*10 + preferredAffiliateRank(brand).
// On a 25% tie, Stokke still ranks ahead of Nanit, and both ahead of SNOO.
const newsRank = (brand: string, offPct: number, good = true) =>
  (good ? 1 : 0) * 1000 + offPct * 10 + preferredAffiliateRank(brand);
assert.ok(newsRank('Stokke', 25) > newsRank('Nanit', 25));
assert.ok(newsRank('Nanit', 25) > newsRank('Happiest Baby', 25));
assert.ok(newsRank('Happiest Baby', 30) > newsRank('Stokke', 25), 'a bigger discount still wins');

assert.match(fs.readFileSync('src/pages/index.astro', 'utf8'), /compareDealDiscount/);
const newsletter = fs.readFileSync('scripts/draft-newsletter.ts', 'utf8');
assert.match(newsletter, /preferredAffiliateRank/);
assert.match(newsletter, /preferredTiedOrBest/);
assert.equal(newsletter.includes("p.brand === 'Stokke' ? 1"), false);
assert.equal(newsletter.includes('stokkeTiedOrBest'), false);
