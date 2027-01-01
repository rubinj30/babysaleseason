// Dec 16, 2026: a Holiday Sale point was added as points[0] on the Happiest Baby brand page, so the Black Friday 2026 point moved from [1] to [2] and the Early Access VIP point from [2] to [3].
// Locks the November 8, 2026 sale-announcement corrections and the November 10, 2026 live-SNOO-sale update. Run: npm test
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BRAND_COPY, PRODUCT_COPY, PRODUCT_META, SRC, SNOO_PRICE_CHECKED, SNOO_PRICE_ON_CHECK, SNOO_SALE_END, UPPA_BF_2026, productTitle, SEASONAL_TITLE_SUFFIX, STOKKE_COPY_LIVE, STOKKE_COPY_PAST, STOKKE_COPY_LATE, stokkeBrandCopy } from '../../src/config/seo-copy';
import { fmtDate, fmtMoney, productViews, hbHolidayEnded, type ProductView } from '../../src/lib/data';
import { BF_META_2026, BF_META_HISTORY, BF_META_RECAP, blackFridayMetaDescription, snooSalePercent } from '../../src/lib/bf-meta';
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
assert.match(nuna, /have not verified a Nuna sale price on Nuna Direct/);
assert.equal(BRAND_COPY.Nuna.answer.points[0].text.includes("doesn't sell direct"), false);
assert.ok(BRAND_COPY.Nuna.answer.points[0].sources?.some((s) => s.url === SRC.nunaShip.url));

assert.match(hb, /2024 and 2025/);
assert.match(hb, /\$1,995/);
assert.match(hb, /\$1,396\.50/);
assert.match(hb, /30% off/);
assert.match(hb, /November 27, 2026/);
assert.match(hb, /\$1,496\.25/); // earlier 25% phase kept as history
assert.match(hb, /November 10/);
assert.equal(/only SNOO Black Friday we've verified/.test(BRAND_COPY['Happiest Baby'].answer.points.map((p) => p.text).join(' ')), false);
assert.match(BRAND_COPY['Happiest Baby'].answer.points[2].text, /12:00 a\.m\. PST on November 9, 2026/);
assert.match(BRAND_COPY['Happiest Baby'].answer.points[2].text, /11:59 p\.m\. PST on November 29, 2026/);
assert.match(BRAND_COPY['Happiest Baby'].answer.points[2].text, /\$1,995 struck through and \$1,396\.50 \(30% off\)/);
assert.match(BRAND_COPY['Happiest Baby'].answer.points[2].text, /reviewed November 27, 2026/);
// No surface may still say the 2026 SNOO sale is unverified.
for (const t of [JSON.stringify(brands['Happiest Baby']), BRAND_COPY['Happiest Baby'].answer.points.map((p) => p.text).join(' '), bf, fs.readFileSync('src/components/SnooGuide.astro', 'utf8'), fs.readFileSync('src/lib/snoo.ts', 'utf8')]) {
  assert.equal(/not a verified SNOO discount|not calling SNOO discounted|No verified 2026 SNOO discount|not verified a 2026 discount on the new SNOO/.test(t), false);
}
assert.equal(note.includes("haven't been announced"), false);
assert.match(note, /We have not verified complete 2026 sale dates and terms/);
assert.match(note, /November 27, 2026/);
assert.equal(note.includes('Nov 26'), false);

// UPPAbaby: Greyson 20% off live from Nov 23, 2026 (verified Nov 23) (UPPAbaby); through Nov 30 per Car and Driver.
// The shared wording lives in seo-copy (UPPA_BF_2026) and the BF guide uses it.
assert.match(bf, /Ended: UPPAbaby/); // Greyson sale ended Nov 30 (homepage banner gone Dec 1)
assert.match(bf, /UPPA_BF_2026/);
assert.match(src, /November 23 through November 30, 2026/);
assert.equal(bf.includes('Retailer start dates for 2026'), false);
// Dec 7, 2026 recap: SNOO (Happiest Baby) and Doona ended Dec 7. Nanit's sale ended by Dec 15, 2026 (back to $289.99); only Stokke still live.
for (const b of ['UPPAbaby', 'Cybex', 'Babyletto', 'Owlet', 'Happiest Baby', 'Doona', 'Nanit']) assert.match(bf, new RegExp(`  '?${b}'?: \\{ ended: true,`));
assert.match(bf, /id="ended-2026"/);
assert.match(bf, /id="still-on-sale"/);
assert.match(bf, /What Actually Went on Sale/);
assert.match(bf, /const BF_REVIEWED = '2026-12-07'/);
assert.equal(/Cybex: \{[^\n]*Live now/.test(bf) || /Owlet: \{[^\n]*Live now/.test(bf), false);
assert.ok(UPPA_BF_2026.includes('said the Greyson sale "ends tonight" and added a Cyber Monday surprise: 20% off the James colorway, "today only" on its Black Friday Cyber Monday page'), 'BF page past-tense rewrite of UPPA_BF_2026 still matches');
assert.match(src, /SALE_ANNOUNCEMENTS_REVIEWED = '2026-11-28'/);
assert.match(src, /SNOO_SALE_VERIFIED = '2026-11-27'/);
assert.match(src, /SNOO_SALE_PRICE = 1396\.5/);
assert.match(src, /SNOO_PRICE_CHECKED = '2026-11-08'/);
assert.match(src, /SNOO_PRICE_ON_CHECK = 1995/);
assert.equal(SNOO_PRICE_ON_CHECK, 1995);
assert.match(src, /checked: '2026-11-28'/);
assert.match(src, /specialNow: 599,/); // Nov 26, 2026: 6-Month Special back to $599 (no limited-time offer)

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

// The visible FAQ text and its FAQPage JSON-LD say the same thing about the live 2026 sale.
const live = snooFaqs(snoo);
const onSale = live.find((f) => f.q === 'Does SNOO go on sale for Black Friday?');
assert.ok(onSale);
assert.match(onSale.a, /\$1,995 struck through and \$1,396\.50/);
assert.equal(faqLd(live).mainEntity.find((q) => q.name === onSale.q)?.acceptedAnswer.text, onSale.a);
// 30% off is computed on the $1,995 list price, never on an already-discounted price.
assert.equal(snooFacts(snoo).repeatBase, 1995);
assert.equal(snooFacts(snoo).ifRepeat, 1396.5);

const guide = fs.readFileSync('src/components/SnooGuide.astro', 'utf8');
assert.ok(guide.includes('{f.listedOnCheck}'));
assert.ok(guide.includes('{f.snapshotPrice}'));
assert.equal(guide.includes('SNOO_PRICE_CHECKED'), false);
assert.equal(/fmtMoney\(f\.buy\)\} on/.test(guide), false);

for (const desc of [BRAND_COPY.Nuna.description, BRAND_COPY['Happiest Baby'].description, PRODUCT_META['happiest-baby-snoo'].description(1995)]) {
  assert.ok(desc.length >= 70 && desc.length <= 170, `${desc.length}: ${desc}`);
}

// Dec 1, 2026 rollover: Greyson/James back to full price on uppababy.com, so the title and description are undated.
assert.equal(BRAND_COPY.UPPAbaby.title, 'UPPAbaby Sales: Past Deals & When UPPAbaby Goes on Sale');
assert.equal(BRAND_COPY.UPPAbaby.description, "UPPAbaby's Black Friday 2026 sale is over: 20% off Greyson ran Nov 23–30 and James was 20% off on Cyber Monday. Past UPPAbaby deals and today's prices.");
assert.ok(BRAND_COPY.UPPAbaby.description.length <= 160, `UPPAbaby desc ${BRAND_COPY.UPPAbaby.description.length}`);

assert.equal(snooSalePercent(), 30);
const n = productViews.length;
const both = blackFridayMetaDescription(n, '2026-11-12');
assert.equal(both, `SNOO is 30% off through Nov 29 and Stokke's sale runs Nov 19–Dec 8. See what UPPAbaby and Cybex cut last Black Friday, plus prices on the ${n} products we track.`);
const snooOnly = blackFridayMetaDescription(n, '2026-11-30'); // day after SNOO_SALE_END, still inside the BF window
assert.equal(snooOnly, `Stokke's sale runs Nov 19–Dec 8. See what UPPAbaby and Cybex cut last Black Friday, plus prices on the ${n} products we track.`);
assert.equal(blackFridayMetaDescription(n, SNOO_SALE_END).startsWith('SNOO is 30% off'), true); // end date inclusive
const recap = blackFridayMetaDescription(n, '2026-12-03');
assert.equal(recap, BF_META_RECAP(n));
assert.equal(recap.startsWith("Stokke's sale runs"), false);
const after = blackFridayMetaDescription(n, '2026-12-09');
assert.equal(after, BF_META_2026(n));
assert.equal(blackFridayMetaDescription(n, '2026-12-08'), BF_META_RECAP(n)); // Stokke still live; recap, not a Stokke-led clause
for (const [label, desc] of [['both', both], ['snoo-ended', snooOnly], ['recap', recap], ['fallback', after], ['history', BF_META_HISTORY(n)]] as const) {
  assert.ok(desc.length >= 120 && desc.length <= 160, `${label} ${desc.length}: ${desc}`);
}


// Cybex Black Friday 2026 is live; no surface may still say details aren't out.
const cybex2026 = (brands.Cybex.windows as { when: string; detail: string }[]).find((w) => /Black Friday 2026/.test(w.when));
assert.ok(cybex2026, 'Cybex has a Black Friday 2026 window');
assert.equal(/No 2026 details yet|points ahead to Black Friday 2026/.test(JSON.stringify(brands.Cybex)), false);
assert.match(cybex2026.detail, /November 9 through December 1, 2026/);
assert.match(cybex2026.detail, /Callisto G 360 Select/);
assert.match(cybex2026.detail, /\$487\.46/);
assert.match(cybex2026.detail, /\$649\.95/);
assert.match(cybex2026.detail, /SensorSafe/);
assert.match(cybex2026.detail, /\$699\.95/);
assert.equal(/No 2026 details yet/.test(BRAND_COPY.Cybex.answer.points.map((p) => p.text).join(' ')), false);
assert.match(BRAND_COPY.Cybex.answer.points[1].text, /December 1, 2026/);
assert.match(BRAND_COPY.Cybex.answer.points[1].text, /\$487\.46/);
assert.ok(PRODUCT_COPY['cybex-callisto-g-360']);
assert.match(PRODUCT_COPY['cybex-callisto-g-360'].points.map((p) => p.text).join(' '), /SensorSafe we track is a different model/);
const cybexEvent = events.find((e: { id: string }) => e.id === 'cybex-black-friday-2026');
assert.ok(cybexEvent);
assert.equal(cybexEvent.occurrences[0].start, '2026-11-09');
assert.equal(cybexEvent.occurrences[0].end, '2026-12-01');

// Happiest Baby official clocks stay in PST, with ET equivalents added.
assert.match(BRAND_COPY['Happiest Baby'].answer.points[2].text, /3:00 a\.m\. ET/);
assert.match(BRAND_COPY['Happiest Baby'].answer.points[2].text, /2:59 a\.m\. ET on November 30/);
assert.match(BRAND_COPY['Happiest Baby'].answer.points[3].text, /2:59 a\.m\. ET on November 9/);


assert.equal(BRAND_COPY['Happiest Baby'].title.includes('will it be 30% off again'), false);
assert.match(BRAND_COPY['Happiest Baby'].title, /Does SNOO Go on Sale\?/);
assert.match(BRAND_COPY['Happiest Baby'].h1, /When does SNOO go on sale/);
// Dec 16, 2026: Happiest Baby's Holiday Sale (Dec 15-31, 2026 PST) has the new SNOO at $1,396.50 (30% off $1,995).
if (hbHolidayEnded) {
  assert.doesNotMatch(BRAND_COPY['Happiest Baby'].description, /in its Holiday Sale/);
  assert.match(BRAND_COPY['Happiest Baby'].description, /Holiday Sale ended/);
  assert.doesNotMatch(BRAND_COPY['Happiest Baby'].answer.points[0].text, /Yes, right now/);
} else {
  assert.match(BRAND_COPY['Happiest Baby'].description, /SNOO is \$1,396\.50 at Happiest Baby \(30% off \$1,995\) in its Holiday Sale/);
  assert.equal(/sale has ended/.test(BRAND_COPY['Happiest Baby'].description), false);
}
assert.match(BRAND_COPY['Happiest Baby'].answer.heading, /Is SNOO 30% off again/);

const liveSnoo = productViews.find((p) => p.slug === 'happiest-baby-snoo')!;
if (hbHolidayEnded) {
  assert.equal(liveSnoo.verdict.label, 'Wait'); // After the Holiday Sale ended, SNOO is back at $1,995 at Happiest Baby.
} else {
  assert.equal(liveSnoo.verdict.label, 'Good price'); // Dec 16, 2026: Holiday Sale, brand $1,396.50 (30% off $1,995). Dec 7-15 it was $1,995, 'Wait'.
  assert.match(liveSnoo.verdict.reason, /at or below the best verified past sale, adjusted for the list-price change since then/);
}
assert.equal(liveSnoo.knownSales[0].price, 1186.5); // displayed 2025 dollar price is unchanged
assert.equal(liveSnoo.knownSales[0].listPrice, 1695);

// Evergreen product title template: one suffix, product name first, no dated Black Friday 2026.
assert.equal(SEASONAL_TITLE_SUFFIX, 'next sale');
assert.equal(productTitle('UPPAbaby Kona'), 'UPPAbaby Kona sale: price history & next sale');
assert.equal(productTitle('Nuna RAVA next'), 'Nuna RAVA next sale: price history & next sale');
assert.equal(productTitle('Cybex Callisto G 360 SensorSafe').includes('Black Friday'), false);
assert.match(productTitle('Cybex Callisto G 360 SensorSafe'), /^Cybex Callisto G 360 SensorSafe sale:/);
assert.ok(productTitle('Cybex Callisto G 360 SensorSafe').length <= 65);

// Stokke title/meta: live through the announced end (Dec 8) while brand prices were marked down.
assert.equal(stokkeBrandCopy('2026-12-07'), STOKKE_COPY_LIVE);
assert.equal(stokkeBrandCopy('2026-12-08'), STOKKE_COPY_LIVE);
// Dec 9, 2026 refresh (second read, ~12:45 AM ET): tracked Stokke brand prices back at list, so past-deal copy today.
// Dec 10, 2026: Stokke's site again shows Holiday Sale prices (flip-flops); late copy, not 'runs through Dec 8'.
assert.equal(BRAND_COPY.Stokke, stokkeBrandCopy());
assert.equal(/runs/.test(STOKKE_COPY_LATE.answer.points[0].text), false);
// Once the refresh shows brand prices back at list, use past-deal copy.
const stokkeAtList = productViews.map((p) => {
  if (!['stokke-tripp-trapp', 'stokke-clikk', 'stokke-nomi'].includes(p.slug)) return p;
  const list = p.msrp?.amount ?? 0;
  return {
    ...p,
    rows: p.rows.map((r) => r.retailer === 'brand' && r.latest
      ? { ...r, latest: { ...r.latest, price: list, listPrice: list } }
      : r),
  };
});
assert.equal(stokkeBrandCopy('2026-12-09', stokkeAtList), STOKKE_COPY_PAST);
assert.equal(STOKKE_COPY_PAST.title, 'When does Stokke go on sale? Sale history & past deals');
assert.match(STOKKE_COPY_PAST.description, /sale ran Nov 19 – Dec 8/);
assert.ok(STOKKE_COPY_PAST.description.length <= 160, `Stokke past desc ${STOKKE_COPY_PAST.description.length}`);
assert.ok(BRAND_COPY.Cybex.description.length <= 160, `Cybex desc ${BRAND_COPY.Cybex.description.length}`);
assert.equal(BRAND_COPY.Cybex.title, 'When does Cybex go on sale? Sale history & past deals');
assert.match(BRAND_COPY.Cybex.description, /sale ran Nov 9–Dec 1/);
assert.match(BRAND_COPY.Cybex.description, /Holiday Offers still had Callisto Select at \$487\.46/);
assert.match(BRAND_COPY.Cybex.description, /On Dec 28/); // dated check, so the meta doesn't read as an undated 'still'
assert.equal(/sale runs Nov 9/.test(BRAND_COPY.Cybex.description), false);

console.log('sale-copy: ok');
