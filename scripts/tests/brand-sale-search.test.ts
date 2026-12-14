// The "When does [brand] go on sale?" pages were merged into the brand pages (Nov 22, 2026) and 301'd there.
// Locks the carried-over FAQs, the redirects, and the UPPAbaby 2026 wording (start per UPPAbaby, end per Car and Driver).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BRAND_COPY, UPPA_BF_2026 } from '../../src/config/seo-copy';
import { BRAND_EXTRA_FAQS } from '../../src/lib/brand-sale-search';
import { brandPages } from '../../src/lib/seo';
import { RETIRED_PATHS, isNoindexPath } from '../../src/config/indexing.mjs';

for (const [brand, faqs] of Object.entries(BRAND_EXTRA_FAQS)) {
  assert.ok(brandPages.some((b) => b.brand === brand), `${brand} must have a brand page`);
  for (const f of faqs) assert.equal(/guaranteed|usually \d+%|typically \d+% off every/i.test(f.q + f.a), false, `${brand} FAQ sounds invented`);
}
assert.match(BRAND_EXTRA_FAQS.Stokke.map((f) => f.a).join(' '), /up to 30% off sitewide/);
assert.match(BRAND_EXTRA_FAQS['Happiest Baby'].map((f) => f.a).join(' '), /\$1,396\.50/);
assert.match(BRAND_EXTRA_FAQS.UPPAbaby.map((f) => f.a).join(' '), /about 20%/);

// 301s: every retired path redirects to an existing brand page.
const redirects = Object.fromEntries(fs.readFileSync('public/_redirects', 'utf8').split('\n').filter((l) => l.trim() && !l.startsWith('#')).map((l) => { const [from, to, code] = l.trim().split(/\s+/); return [from, { to, code }]; }));
const expected: Record<string, string> = { '/when-does-uppababy-go-on-sale': '/brands/uppababy', '/when-does-stokke-go-on-sale': '/brands/stokke', '/when-does-snoo-go-on-sale': '/brands/happiest-baby' };
for (const p of RETIRED_PATHS) {
  assert.equal(redirects[p]?.to, expected[p], `${p} must 301 to ${expected[p]}`);
  assert.equal(redirects[p]?.code, '301');
  assert.ok(brandPages.some((b) => b.path === expected[p]));
}

// UPPAbaby 2026: the end date is attributed to Car and Driver, the start quoted from UPPAbaby.
assert.match(UPPA_BF_2026, /beginning November 23rd/);
assert.match(UPPA_BF_2026, /Car and Driver \(November 19, 2026\) reports the sale runs November 23 through November 30/);
assert.match(UPPA_BF_2026, /Greyson colorway only/);
const uppa = BRAND_COPY.UPPAbaby;
assert.ok((uppa.metaTitle ?? uppa.title).length <= 60, 'UPPAbaby title too long');
for (const b of ['UPPAbaby', 'Nuna', 'Doona']) {
  const c = BRAND_COPY[b];
  assert.ok(c, `${b} copy`);
  assert.ok(c.description.length <= 160, `${b} description is ${c.description.length} chars`);
  assert.ok(c.answerBox && c.answerBox.sources.length > 0, `${b} answer box needs sources`);
}
assert.equal(BRAND_COPY.Nuna.metaTitle, 'Does Nuna Go on Sale? Nuna Price History & Sale Timing');
assert.match(BRAND_COPY.Stokke.answer.points.map((pt) => pt.sources?.map((s) => s.url).join(' ') ?? '').join(' '), /web\.archive\.org\/web\/20251213004425/);
assert.equal(BRAND_COPY.Doona.metaTitle, 'When does Doona go on sale? Past Deals & Prices');
assert.match(BRAND_COPY.Doona.answerBox!.text, /Yes, on select colors, and that sale has ended/);
assert.match(BRAND_COPY.Doona.answerBox!.text, /\$450 \(was \$550\)/);
assert.match(BRAND_COPY.Doona.answerBox!.text, /Grey Hound and Ocean Blue/);
assert.match(BRAND_COPY.Doona.answerBox!.text, /Doona did not state an end date/);
assert.match(BRAND_COPY.Doona.answerBox!.text, /Albee Baby said the promo ended December 1, 2026/);
assert.match(BRAND_COPY.Doona.answerBox!.text, /December 7, 2026/);
assert.match(BRAND_COPY.Doona.answerBox!.text, /back to \$550/);
assert.equal(BRAND_COPY.Doona.answerBox!.checked, '2026-12-07');

// Step2 pages stay up but are noindexed.
assert.ok(isNoindexPath('/brands/step2'));
assert.ok(isNoindexPath('/first-gifts/step2-charming-cottage'));
assert.ok(!isNoindexPath('/first-holiday-birthday-gifts'));
assert.ok(!isNoindexPath('/brands/stokke'));

console.log(`brand-sale-search: ${Object.keys(BRAND_EXTRA_FAQS).length} brands, ${RETIRED_PATHS.length} redirects ok`);
