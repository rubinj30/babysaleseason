// Run: npm test   (no Amazon affiliate links: Amazon's Operating Agreement §6(y) bars price tracking/alerts on Associates
// sites, so since Nov 3, 2026 every Amazon link is plain and buy buttons go to the best non-Amazon store.)
import assert from 'node:assert/strict';
import fs from 'node:fs'; import path from 'node:path';
import { amazonSearch, amazonRegistry, targetSearch, sourceHref, amazonPlain, isAmazonUrl } from '../../src/lib/links';
import { AFFILIATES, isPlaceholder } from '../../src/config/affiliates';
import { findAmazonAffiliate } from '../check-no-amazon-affiliate.mjs';
const OLD_TAG = 'babysaleseaso' + '-20';
const noTag = (href: string) => { const u = new URL(href, 'https://babysaleseason.com'); const inner = u.searchParams.get('to'); for (const x of [u, ...(inner ? [new URL(inner)] : [])]) for (const k of ['tag', 'ascsubtag', 'linkCode', 'linkId']) assert.equal(x.searchParams.get(k), null, `${k} in ${href}`); assert.ok(!href.includes(OLD_TAG), href); };
assert.ok(!('amazon' in AFFILIATES), 'no Amazon affiliate config');
const s = new URL(amazonSearch('UPPAbaby Vista V3'));
assert.equal(s.hostname, 'www.amazon.com'); assert.equal(s.searchParams.get('k'), 'UPPAbaby Vista V3'); noTag(s.toString());
assert.equal(amazonRegistry(), 'https://www.amazon.com/baby-reg/homepage');
assert.ok(isPlaceholder(AFFILIATES.target.impactPublisherId), 'Target stays a placeholder');
assert.ok(!targetSearch('x').includes('TODO'));
// Amazon URLs lose tag / affiliate params and /ref= paths; other params stay.
assert.equal(amazonPlain('https://www.amazon.com/dp/B000TEST/ref=as_li_ss_tl?tag=' + OLD_TAG + '&linkCode=ll1&th=1'), 'https://www.amazon.com/dp/B000TEST?th=1');
assert.equal(new URL(sourceHref('https://www.amazon.com/gp/help/customer/display.html?nodeId=1&tag=x-20')).searchParams.get('nodeId'), '1');
noTag(sourceHref('https://www.amazon.com/gp/help/customer/display.html?nodeId=1&tag=x-20'));
assert.equal(sourceHref('https://corporate.target.com/x'), 'https://corporate.target.com/x');
assert.ok(isAmazonUrl('https://smile.amazon.com/x') && isAmazonUrl('https://amzn.to/abc') && !isAmazonUrl('https://evilamazon.com/'));
console.log('links: all tests passed');

// --- Store links + per-retailer affiliate wrapping ---
import { retailerLink, applyWrap, goLink, trackedRetailerLink, subIdFor, pagePath } from '../../src/lib/links';
import type { Wrap } from '../../src/config/affiliates';
const PURL = 'https://www.macrobaby.com/products/uppababy-vista-v3?variant=1';
// Placeholders (null / TODO / <ANGLE_IDS>) leave the store URL exactly as is.
assert.equal(retailerLink('macrobaby', PURL).href, PURL);
assert.equal(retailerLink('albee', 'https://www.albeebaby.com/products/x').href, 'https://www.albeebaby.com/products/x');
assert.equal(retailerLink('brand', 'https://uppababy.com/strollers/full-size/vista-v3/', { brand: 'UPPAbaby' }).href, 'https://uppababy.com/strollers/full-size/vista-v3/');
assert.equal(applyWrap(PURL, { param: 'TODO_ref=1', template: null }), PURL);
assert.equal(applyWrap(PURL, { param: null, template: 'https://classic.avantlink.com/click.php?tt=cl&mi=<MERCHANT_ID>&pw=<WEBSITE_ID>&url={url}' }), PURL);
// Query param mode
const pw = new URL(applyWrap(PURL, { param: 'ref=bss123', template: null }));
assert.equal(pw.searchParams.get('ref'), 'bss123'); assert.equal(pw.searchParams.get('variant'), '1'); assert.equal(pw.hostname, 'www.macrobaby.com');
// Deep-link template mode (AvantLink-style) with a sub-ID
const meta = { page: '/strollers/uppababy-vista-v3', id: 'uppababy-vista-v3' };
const W: Wrap = { param: null, template: 'https://classic.avantlink.com/click.php?tt=cl&mi=111&pw=222&ctc={subid}&url={url}', subId: 'product-page' };
const t = new URL(applyWrap(PURL, W, meta));
assert.equal(t.hostname, 'classic.avantlink.com'); assert.equal(t.searchParams.get('url'), PURL); assert.equal(t.searchParams.get('ctc'), 'uppababy-vista-v3.strollers_uppababy-vista-v3');
// Impact goto-style template and Awin
const imp = new URL(applyWrap(PURL, { param: null, template: 'https://brand.sjv.io/c/1/2/3?subId1={subid}&u={url}', subId: 'product' }, meta));
assert.equal(imp.searchParams.get('u'), PURL); assert.equal(imp.searchParams.get('subId1'), 'uppababy-vista-v3');
const aw = new URL(applyWrap(PURL, { param: null, template: 'https://www.awin1.com/cread.php?awinmid=9&awinaffid=8&clickref={subid}&ued={url}', subId: 'page' }, meta));
assert.equal(aw.searchParams.get('ued'), PURL); assert.equal(aw.searchParams.get('clickref'), 'strollers_uppababy-vista-v3');
assert.equal(subIdFor({ subId: 'page' }, { page: '/' }), 'home');
// Template wins over param when both are set
assert.equal(new URL(applyWrap(PURL, { ...W, param: 'ref=x' }, meta)).hostname, 'classic.avantlink.com');
// Amazon links go directly to Amazon, plain: no tag, not sponsored, not through /go.
const direct = goLink(amazonSearch('Nuna PIPA') + '&tag=' + OLD_TAG, { store: 'amazon', id: 'nuna-pipa', page: '/car-seats/nuna-pipa' });
assert.equal(new URL(direct).hostname, 'www.amazon.com'); assert.equal(new URL(direct).searchParams.get('k'), 'Nuna PIPA'); noTag(direct);
assert.ok(!direct.includes('/go?'), 'Amazon links should not go through the redirect');
const product = trackedRetailerLink('amazon', 'https://www.amazon.com/dp/B000TEST?tag=wrong-20', meta);
assert.equal(product, 'https://www.amazon.com/dp/B000TEST'); noTag(product);
const rl = retailerLink('amazon', 'https://www.amazon.com/dp/B000TEST?tag=wrong-20&ascsubtag=a');
assert.equal(rl.sponsored, false); noTag(rl.href);
noTag(goLink('https://www.amazon.com/s?k=baby&tag=wrong-20', { store: 'other' }));
// Non-HTTPS Amazon links remain subject to the /go redirect allowlist, minus the tag.
const httpAmz = goLink('http://www.amazon.com/s?tag=wrong-20', { store: 'amazon' }); assert.ok(httpAmz.startsWith('/go?')); noTag(httpAmz);
// Other retailers still pass through /go for anonymous counting.
const tr = new URL(trackedRetailerLink('macrobaby', PURL, meta), 'https://x.test');
assert.equal(tr.pathname, '/go'); assert.equal(tr.searchParams.get('to'), PURL); assert.equal(tr.searchParams.get('s'), 'macrobaby');
assert.equal(pagePath('/strollers/uppababy-vista-v3.html'), '/strollers/uppababy-vista-v3'); assert.equal(pagePath('/'), '/'); assert.equal(pagePath('/brands/nuna/'), '/brands/nuna');
console.log('links (store links + wrapping): all tests passed');

// --- Buy button never picks Amazon when we track another store ---
import { buyChoice, productViews } from '../../src/lib/data';
for (const p of productViews) {
  const c = buyChoice(p);
  const hasOther = p.rows.some((r) => !isAmazonUrl(r.url) && r.retailer !== 'amazon');
  if (hasOther) assert.ok(c && c.kind !== 'amazon-only' && !isAmazonUrl(c.row.url), `${p.slug} buy button goes to Amazon`);
  if (c) noTag(trackedRetailerLink(c.row.retailer, c.row.url, { id: p.slug, page: '/x' }));
}
// --- Guard: the build check catches tagged Amazon links in any form; no source/data file has the old tag ---
assert.equal(findAmazonAffiliate('<a href="https://www.amazon.com/s?k=x&amp;tag=foo-20">').length, 1);
assert.equal(findAmazonAffiliate('<a href="/go?to=https%3A%2F%2Fwww.amazon.com%2Fdp%2FB1%3Ftag%3Dfoo-20&s=amazon">').length, 1);
assert.equal(findAmazonAffiliate('{"u":"https:\\/\\/www.amazon.com\\/dp\\/B1?tag=foo-20"}').length, 1);
assert.equal(findAmazonAffiliate('see https://amzn.to/3xYz').length, 1);
assert.equal(findAmazonAffiliate('x ' + OLD_TAG).length, 1);
assert.equal(findAmazonAffiliate('<a href="https://www.amazon.com/s?k=x&amp;i=baby-products">https://www.amazon.com/baby-reg/homepage</a>').length, 0);
const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? (e.name === 'node_modules' ? [] : walk(path.join(d, e.name))) : [path.join(d, e.name)]);
for (const f of [...walk('src'), ...walk('worker'), ...walk('scripts').filter((f) => !f.startsWith(path.join('scripts', 'tests'))), 'data/products.json', 'data/sale-events.json', ...walk('content/newsletter')])
  assert.equal(findAmazonAffiliate(fs.readFileSync(f, 'utf8')).length, 0, `Amazon affiliate link in ${f}`);
console.log('links (no Amazon affiliate links): all tests passed');
