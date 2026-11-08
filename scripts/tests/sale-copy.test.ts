// Locks the November 8, 2026 sale-announcement corrections. Run: npm test
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BRAND_COPY, PRODUCT_META, SRC, SNOO_PRICE_CHECKED, SNOO_PRICE_ON_CHECK } from '../../src/config/seo-copy';
import { fmtDate, fmtMoney, productViews, type ProductView } from '../../src/lib/data';
import { snooFacts, snooFaqs } from '../../src/lib/snoo';
import { faqLd } from '../../src/lib/seo';

const brands = JSON.parse(fs.readFileSync('data/brands.json', 'utf8'));
const events = JSON.parse(fs.readFileSync('data/sale-events.json', 'utf8'));
const nuna = brands.Nuna.pattern as string;
const hb = brands['Happiest Baby'].pattern as string;
const note = events.find((e: { id: string }) => e.id === 'black-friday-cyber-monday').occurrences.find((o: { start: string }) => o.start === '2026-11-27').note as string;
const src = fs.readFileSync('src/config/seo-copy.ts', 'utf8');
const bf = fs.readFileSync('src/pages/black-friday-baby-gear.astro', 'utf8');

assert.equal(nuna.includes("doesn't sell direct"), false);
assert.match(nuna, /Nuna Direct/);
assert.match(nuna, /all 50 states/);
assert.match(nuna, /have not verified a Nuna Direct sale price/);
assert.equal(BRAND_COPY.Nuna.answer.points[0].text.includes("doesn't sell direct"), false);
assert.ok(BRAND_COPY.Nuna.answer.points[0].sources?.some((s) => s.url === SRC.nunaShip.url));

assert.match(hb, /2024 and 2025/);
assert.match(hb, /\$1,995/);
assert.match(hb, /no marked discount/);
assert.equal(/only SNOO Black Friday we've verified/.test(BRAND_COPY['Happiest Baby'].answer.points.map((p) => p.text).join(' ')), false);
assert.match(BRAND_COPY['Happiest Baby'].answer.points[1].text, /12:00 a\.m\. PST on November 9, 2026/);
assert.match(BRAND_COPY['Happiest Baby'].answer.points[1].text, /11:59 p\.m\. PST on November 29, 2026/);
assert.match(BRAND_COPY['Happiest Baby'].answer.points[1].text, /\$1,995/);
assert.match(BRAND_COPY['Happiest Baby'].answer.points[1].text, /not itself a discount/);
assert.equal(note.includes("haven't been announced"), false);
assert.match(note, /We have not verified complete 2026 sale dates and terms/);
assert.match(note, /November 27, 2026/);
assert.equal(note.includes('Nov 26'), false);

// Merged UPPAbaby wording stays an unverified, undated preview.
assert.match(bf, /The announcement's year is unstated; applicability to 2026 remains unverified\. Checked November 6, 2026\./);
assert.equal(bf.includes('Retailer start dates for 2026'), false);
assert.match(src, /SALE_ANNOUNCEMENTS_REVIEWED = '2026-11-08'/);
assert.match(src, /SNOO_PRICE_CHECKED = '2026-11-08'/);
assert.match(src, /SNOO_PRICE_ON_CHECK = 1995/);
assert.equal(SNOO_PRICE_ON_CHECK, 1995);
assert.match(src, /checked: '2026-10-30'/);

// A later snapshot must not be described as the Nov 8 product-page reading, in the FAQ or its JSON-LD.
const snoo = productViews.find((p) => p.slug === 'happiest-baby-snoo');
assert.ok(snoo, 'happiest-baby-snoo product view');
const movedPrice = 1795;
const movedDate = '2026-11-15';
const changed: ProductView = {
  ...snoo,
  rows: snoo.rows.map((r) => (r.retailer === 'brand' && r.latest ? { ...r, latest: { ...r.latest, price: movedPrice, date: movedDate } } : r)),
};
const facts = snooFacts(changed);
const nov8 = fmtDate(SNOO_PRICE_CHECKED);
const listed = fmtMoney(SNOO_PRICE_ON_CHECK);
const moved = fmtMoney(movedPrice);
const movedLabel = fmtDate(movedDate);
assert.equal(facts.listedOnCheck, `On ${nov8}, Happiest Baby's product page listed SNOO at ${listed} with no compare-at price.`);
assert.equal(facts.snapshotPrice, `Our daily price check last recorded ${moved} on ${movedLabel}.`);
const faqs = snooFaqs(changed);
const cost = faqs.find((f) => f.q === 'How much does a SNOO cost?');
assert.ok(cost);
assert.equal(faqLd(faqs).mainEntity.find((q) => q.name === cost.q)?.acceptedAnswer.text, cost.a);
assert.ok(cost.a.includes(facts.listedOnCheck));
assert.ok(cost.a.includes(facts.snapshotPrice!));
assert.equal(cost.a.includes(`${moved} on ${nov8}`), false);
assert.equal(cost.a.includes(`listed SNOO at ${moved}`), false);
const aroundNov8 = cost.a.slice(cost.a.indexOf(nov8), cost.a.indexOf(nov8) + 80);
assert.ok(aroundNov8.includes(listed), aroundNov8);
assert.equal(aroundNov8.includes(moved), false);

const guide = fs.readFileSync('src/components/SnooGuide.astro', 'utf8');
assert.ok(guide.includes('{f.listedOnCheck}'));
assert.ok(guide.includes('{f.snapshotPrice}'));
assert.equal(guide.includes('SNOO_PRICE_CHECKED'), false);
assert.equal(/fmtMoney\(f\.buy\)\} on/.test(guide), false);

for (const desc of [BRAND_COPY.Nuna.description, BRAND_COPY['Happiest Baby'].description, PRODUCT_META['happiest-baby-snoo'].description(1995)]) {
  assert.ok(desc.length >= 70 && desc.length <= 170, `${desc.length}: ${desc}`);
}
console.log('sale-copy: ok');
