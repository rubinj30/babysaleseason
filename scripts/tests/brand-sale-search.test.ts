// Locks facts and uniqueness for the "When does [brand] go on sale?" search pages.
import assert from 'node:assert/strict';
import { BRAND_COPY } from '../../src/config/seo-copy';
import { BRAND_SALE_SEARCH_PAGES, brandSaleSearchPath, brandSaleSearchProps } from '../../src/lib/brand-sale-search';
import { brandPages } from '../../src/lib/seo';

const titles = BRAND_SALE_SEARCH_PAGES.map((p) => p.title);
assert.equal(new Set(titles).size, titles.length, 'search page titles must be unique');
for (const p of BRAND_SALE_SEARCH_PAGES) {
  assert.ok(p.title.length <= 75, `${p.slug} title is ${p.title.length} chars`);
  assert.ok(p.description.length >= 70 && p.description.length <= 170, `${p.slug} description is ${p.description.length} chars`);
  assert.equal(p.path, `/when-does-${p.slug}-go-on-sale`);
  assert.ok(brandPages.some((b) => b.brand === p.brand), `${p.brand} must have a brand hub page`);
  assert.ok(brandSaleSearchProps(p.slug), `props missing for ${p.slug}`);
  assert.equal(brandSaleSearchPath(p.brand), p.path);
  const hubTitle = BRAND_COPY[p.brand]?.metaTitle ?? BRAND_COPY[p.brand]?.title;
  if (hubTitle) assert.notEqual(p.title, hubTitle, `${p.slug} title duplicates the brand page`);
  const text = [p.title, p.description, p.h1, ...p.faqs.map((f) => f.q + ' ' + f.a)].join('\n');
  assert.equal(/guaranteed|usually \d+%|typically \d+% off every/i.test(text), false, `${p.slug} sounds invented`);
}

const stokke = BRAND_SALE_SEARCH_PAGES.find((p) => p.slug === 'stokke')!;
assert.match(stokke.faqs.map((f) => f.a).join(' '), /November 19 to December 8/);
assert.match(stokke.faqs.map((f) => f.a).join(' '), /up to 30% off sitewide/);
assert.match(stokke.faqs.map((f) => f.a).join(' '), /announcement/);

const snoo = BRAND_SALE_SEARCH_PAGES.find((p) => p.slug === 'snoo')!;
assert.equal(snoo.brand, 'Happiest Baby');
assert.match(snoo.faqs.map((f) => f.a).join(' '), /25% off/);
assert.match(snoo.faqs.map((f) => f.a).join(' '), /\$1,496\.25/);
assert.match(snoo.faqs.map((f) => f.a).join(' '), /November 9/);
assert.match(snoo.faqs.map((f) => f.a).join(' '), /November 29/);
assert.match(snoo.faqs.map((f) => f.a).join(' '), /30% off/);

const uppa = BRAND_SALE_SEARCH_PAGES.find((p) => p.slug === 'uppababy')!;
const uppaText = uppa.faqs.map((f) => f.a).join(' ');
assert.match(uppaText, /does not state the year/);
assert.match(uppaText, /have not verified it as a 2026 offer/);
assert.equal(/UPPAbaby's 2026 Black Friday sale (is|starts|runs)/i.test(uppaText), false);
assert.match(uppaText, /about 20%/);

console.log(`brand-sale-search: ${BRAND_SALE_SEARCH_PAGES.length} pages ok`);
