// Run: npm test   (no Amazon Associates tag anywhere; Amazon links go through /go untagged; store wrapping still works)
import assert from 'node:assert/strict';
import { amazonSearch, amazonRegistry, targetSearch, amazonProductLink, amazonQuery, sourceHref, sourceRel, SOURCE_REL_SPONSORED, amazonPlain, amazonSourceId } from '../../src/lib/links';
import { AFFILIATES, BRANDS, isPlaceholder } from '../../src/config/affiliates';
assert.equal('tag' in AFFILIATES.amazon, false, 'no Amazon Associates tag configured');
const s = new URL(amazonSearch('UPPAbaby Vista V3'));
assert.equal(s.hostname, 'www.amazon.com'); assert.equal(s.searchParams.get('tag'), null); assert.equal(s.searchParams.get('k'), 'UPPAbaby Vista V3');
const r = new URL(amazonRegistry());
assert.equal(r.origin + r.pathname, 'https://www.amazon.com/baby-reg/homepage'); assert.equal(r.search, '');
assert.ok(isPlaceholder(AFFILIATES.target.impactPublisherId), 'Target stays a placeholder');
assert.ok(!targetSearch('x').includes('TODO'));
// Product buy link: Amazon product URL when we have one, else a tagged search on "<brand> <name>".
assert.equal(amazonQuery({ brand: 'UPPAbaby', name: 'UPPAbaby Vista V3' }), 'UPPAbaby Vista V3');
assert.equal(amazonQuery({ brand: 'Happiest Baby', name: 'SNOO' }), 'Happiest Baby SNOO');
const a = amazonProductLink({ brand: 'X', name: 'X Y', retailers: [{ retailer: 'macrobaby', url: 'https://www.macrobaby.com/p' }, { retailer: 'amazon', url: 'https://www.amazon.com/dp/B000TEST?tag=wrong-20' }] });
assert.equal(a.kind, 'product'); assert.equal(new URL(a.href).searchParams.get('tag'), null); assert.ok(a.href.startsWith('https://www.amazon.com/dp/B000TEST'));
const b = amazonProductLink({ brand: 'Doona', name: 'Doona+', retailers: [{ retailer: 'brand', url: 'https://www.doona.com/x' }] });
assert.equal(b.kind, 'search'); assert.equal(new URL(b.href).hostname, 'www.amazon.com'); assert.equal(new URL(b.href).searchParams.get('tag'), null);
// Source links: Amazon, Babylist, Target, and Walmart go through /go (Amazon still untagged). Other non-program sources stay direct.
const help = 'https://www.amazon.com/gp/help/customer/display.html?nodeId=1&tag=babysaleseaso-20';
const helpGo = new URL(sourceHref(help, { page: '/registry-completion-discounts' }), 'https://babysaleseason.com');
assert.equal(helpGo.pathname, '/go');
assert.equal(helpGo.searchParams.get('s'), 'amazon');
assert.equal(helpGo.searchParams.get('id'), 'help-1');
assert.equal(helpGo.searchParams.get('p'), '/registry-completion-discounts');
assert.equal(helpGo.searchParams.get('to'), 'https://www.amazon.com/gp/help/customer/display.html?nodeId=1');
assert.equal(amazonSourceId(help), 'help-1');
function assertSourceGo(href: string, store: string, id: string, page: string, to: string) {
  const u = new URL(href, 'https://babysaleseason.com');
  assert.equal(u.pathname, '/go');
  assert.equal(u.searchParams.get('s'), store);
  assert.equal(u.searchParams.get('id'), id);
  assert.equal(u.searchParams.get('p'), page);
  assert.equal(u.searchParams.get('to'), to);
}
const regPage = '/registry-completion-discounts';
assertSourceGo(sourceHref('https://www.babylist.com/registry-discount', { page: regPage }), 'babylist', 'registry-discount', regPage, 'https://www.babylist.com/registry-discount');
assertSourceGo(sourceHref('https://www.target.com/help/article/000062273', { page: regPage }), 'target', 'help-000062273', regPage, 'https://www.target.com/help/article/000062273');
assertSourceGo(sourceHref('https://www.walmart.com/cp/baby-registry/1229485', { page: regPage }), 'walmart', 'baby-registry', regPage, 'https://www.walmart.com/cp/baby-registry/1229485');
assertSourceGo(sourceHref('https://corporate.target.com/press/fact-sheet/2026/09/target-car-seat-trade-in-fall-2026', { page: '/sales-calendar' }), 'target', 'target-car-seat-trade-in-fall-2026', '/sales-calendar', 'https://corporate.target.com/press/fact-sheet/2026/09/target-car-seat-trade-in-fall-2026');
assertSourceGo(sourceHref('https://corporate.target.com/news-features/article/2026/04/target-car-seat-trade-in-10-years-baby-event', { page: '/plan' }), 'target', 'target-car-seat-trade-in-10-years-baby-event', '/plan', 'https://corporate.target.com/news-features/article/2026/04/target-car-seat-trade-in-10-years-baby-event');
assertSourceGo(sourceHref('https://help.target.com/help/TargetGuestHelpArticleDetail?articleId=ka9Kd000000L7UjIAK', { page: '/target-car-seat-trade-in' }), 'target', 'help-ka9kd000000l7ujiak', '/target-car-seat-trade-in', 'https://help.target.com/help/TargetGuestHelpArticleDetail?articleId=ka9Kd000000L7UjIAK');
assert.equal(sourceHref('https://www.aap.org/en'), 'https://www.aap.org/en');
assert.equal(sourceRel('https://www.aap.org/en'), 'noopener');
assert.equal(sourceRel('https://www.target.com/help/article/000062273'), 'noopener');
// Program-brand citations go through /go with the CJ/Awin wrap, s=<program>, a cite- id, and rel=sponsored.
{
  const stokkeSale = 'https://www.stokke.com/USA/en-us/category/sale';
  const go = new URL(sourceHref(stokkeSale, { page: '/brands/stokke' }), 'https://babysaleseason.com');
  const to = new URL(go.searchParams.get('to') || '');
  assert.equal(go.pathname, '/go');
  assert.equal(go.searchParams.get('s'), 'stokke');
  assert.equal(go.searchParams.get('id'), 'cite-sale');
  assert.equal(go.searchParams.get('p'), '/brands/stokke');
  assert.equal(to.origin + to.pathname, 'https://www.anrdoezrs.net/click-101912541-17380569');
  assert.equal(to.searchParams.get('url'), stokkeSale);
  assert.equal(to.searchParams.get('sid'), 'cite-sale.brands_stokke');
  assert.match(go.searchParams.get('to') || '', /sid=cite-sale%2Ebrands_stokke/);
  assert.equal(sourceRel(stokkeSale), SOURCE_REL_SPONSORED);
  // cite- prefix is not doubled if the caller already passed one; product link IDs are not used.
  assert.equal(new URL(sourceHref(stokkeSale, { id: 'cite-sale', page: '/brands/stokke' }), 'https://babysaleseason.com').searchParams.get('id'), 'cite-sale');
  const productCite = new URL(sourceHref('https://www.stokke.com/USA/en-us/high-chairs/tripp-trapp/stokke-tripp-trapp-highchair.html', { page: '/high-chairs/stokke-tripp-trapp', id: 'stokke-tripp-trapp' }), 'https://babysaleseason.com');
  const productTo = new URL(productCite.searchParams.get('to') || '');
  assert.equal(productCite.searchParams.get('id'), 'cite-stokke-tripp-trapp');
  assert.equal(productTo.origin + productTo.pathname, 'https://www.anrdoezrs.net/click-101912541-17380569', 'citations use the default Stokke link ID, not the product ID');
}
{
  const nanit = 'https://www.nanit.com/products/smart-baby-monitor';
  const go = new URL(sourceHref(nanit, { page: '/brands/nanit' }), 'https://babysaleseason.com');
  const to = new URL(go.searchParams.get('to') || '');
  assert.equal(go.searchParams.get('s'), 'nanit');
  assert.equal(go.searchParams.get('id'), 'cite-smart-baby-monitor');
  assert.equal(to.origin + to.pathname, 'https://www.anrdoezrs.net/click-101912541-17318628');
  assert.equal(to.searchParams.get('url'), nanit);
  assert.equal(to.searchParams.get('sid'), 'cite-smart-baby-monitor.brands_nanit');
  assert.match(go.searchParams.get('to') || '', /sid=cite-smart-baby-monitor%2Ebrands_nanit/);
  assert.equal(sourceRel(nanit), SOURCE_REL_SPONSORED);
}
{
  const step2 = 'https://www.step2.com/collections/black-friday-sale';
  const go = new URL(sourceHref(step2, { page: '/brands/step2' }), 'https://babysaleseason.com');
  const to = new URL(go.searchParams.get('to') || '');
  assert.equal(go.searchParams.get('s'), 'step2');
  assert.equal(go.searchParams.get('id'), 'cite-black-friday-sale');
  assert.equal(to.hostname, 'www.awin1.com');
  assert.equal(to.searchParams.get('awinmid'), '85105');
  assert.equal(to.searchParams.get('awinaffid'), '3135721');
  assert.equal(to.searchParams.get('ued'), step2);
  assert.equal(to.searchParams.get('clickref'), 'cite-black-friday-sale.brands_step2');
  assert.ok((to.searchParams.get('clickref') || '').length <= 50);
  assert.equal(sourceRel(step2), SOURCE_REL_SPONSORED);
}

assert.equal(amazonPlain('https://www.amazon.com/dp/B1?tag=x-20&linkCode=ll1&ascsubtag=a&th=1'), 'https://www.amazon.com/dp/B1?th=1');
assert.equal(amazonPlain('https://www.macrobaby.com/p?tag=keep'), 'https://www.macrobaby.com/p?tag=keep');
console.log('links: all tests passed');

// --- Store links + per-retailer affiliate wrapping ---
import { retailerLink, applyWrap, goLink, trackedRetailerLink, brandSiteLink, trackedAmazon, subIdFor, pagePath } from '../../src/lib/links';
import { planData } from '../../src/lib/plan-data';
import fs from 'node:fs';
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
assert.equal(t.hostname, 'classic.avantlink.com'); assert.equal(t.searchParams.get('url'), PURL); assert.equal(t.searchParams.get('ctc'), 'uppababy-vista-v3.strollers');
// Impact goto-style template and Awin
const imp = new URL(applyWrap(PURL, { param: null, template: 'https://brand.sjv.io/c/1/2/3?subId1={subid}&u={url}', subId: 'product' }, meta));
assert.equal(imp.searchParams.get('u'), PURL); assert.equal(imp.searchParams.get('subId1'), 'uppababy-vista-v3');
const aw = new URL(applyWrap(PURL, { param: null, template: 'https://www.awin1.com/cread.php?awinmid=9&awinaffid=8&clickref={subid}&ued={url}', subId: 'page' }, meta));
assert.equal(aw.searchParams.get('ued'), PURL); assert.equal(aw.searchParams.get('clickref'), 'strollers_uppababy-vista-v3');
assert.equal(subIdFor({ subId: 'page' }, { page: '/' }), 'home');
// Template wins over param when both are set
assert.equal(new URL(applyWrap(PURL, { ...W, param: 'ref=x' }, meta)).hostname, 'classic.avantlink.com');
// Amazon links go through /go, with an untagged destination (no Associates params).
const direct = goLink(amazonSearch('Nuna PIPA'), { store: 'amazon', id: 'nuna-pipa', page: '/car-seats/nuna-pipa' });
const directGo = new URL(direct, 'https://babysaleseason.com');
assert.equal(directGo.pathname, '/go');
assert.equal(directGo.searchParams.get('s'), 'amazon');
assert.equal(directGo.searchParams.get('id'), 'nuna-pipa');
assert.equal(directGo.searchParams.get('p'), '/car-seats/nuna-pipa');
const directTo = new URL(directGo.searchParams.get('to')!);
assert.equal(directTo.hostname, 'www.amazon.com');
assert.equal(directTo.searchParams.get('tag'), null);
assert.equal(directTo.searchParams.get('k'), 'Nuna PIPA');
assert.equal(directTo.searchParams.get('linkCode'), null);
assert.equal(directTo.searchParams.get('ascsubtag'), null);
const registryGo = new URL(trackedAmazon(amazonRegistry(), { id: 'registry', page: '/' }), 'https://babysaleseason.com');
assert.equal(registryGo.pathname, '/go');
assert.equal(registryGo.searchParams.get('s'), 'amazon');
assert.equal(registryGo.searchParams.get('id'), 'registry');
assert.equal(registryGo.searchParams.get('p'), '/');
assert.equal(registryGo.searchParams.get('to'), amazonRegistry());
const product = trackedRetailerLink('amazon', 'https://www.amazon.com/dp/B000TEST?tag=wrong-20', meta);
const productGo = new URL(product, 'https://babysaleseason.com');
assert.equal(productGo.pathname, '/go');
assert.equal(productGo.searchParams.get('s'), 'amazon');
assert.equal(new URL(productGo.searchParams.get('to')!).pathname, '/dp/B000TEST');
assert.equal(new URL(productGo.searchParams.get('to')!).searchParams.get('tag'), null);
assert.equal(retailerLink('amazon', 'https://www.amazon.com/dp/B000TEST').href, 'https://www.amazon.com/dp/B000TEST');
const tagged = new URL(goLink('https://www.amazon.com/s?k=baby&tag=babysaleseaso-20&linkCode=ll1&ascsubtag=x', { store: 'other' }), 'https://babysaleseason.com');
assert.equal(tagged.pathname, '/go');
assert.equal(tagged.searchParams.get('s'), 'amazon', 'Amazon destinations are always s=amazon');
assert.equal(tagged.searchParams.get('to'), 'https://www.amazon.com/s?k=baby');
// Non-HTTPS Amazon links still go through /go (the worker allowlist will reject them).
assert.ok(goLink('http://www.amazon.com/s', { store: 'amazon' }).startsWith('/go?'));
// Other retailers still pass through /go for anonymous counting.
const tr = new URL(trackedRetailerLink('macrobaby', PURL, meta), 'https://x.test');
assert.equal(tr.pathname, '/go'); assert.equal(tr.searchParams.get('to'), PURL); assert.equal(tr.searchParams.get('s'), 'macrobaby');
const step2Url = 'https://www.step2.com/products/sports-tastic-activity-center';
const step2 = new URL(trackedRetailerLink('brand', step2Url, { ...meta, brand: 'Step2', store: 'brand' }), 'https://x.test');
assert.equal(step2.pathname, '/go');
assert.equal(step2.searchParams.get('s'), 'step2', 'Step2 brand-site links use s=step2, like Amazon uses s=amazon');
assert.match(step2.searchParams.get('to') || '', /awinmid=85105/);
assert.match(step2.searchParams.get('to') || '', /awinaffid=3135721/);
const longSlug = 'step2-up-down-roller-coaster-platinum';
const giftGo = new URL(trackedRetailerLink('brand', 'https://www.step2.com/products/up-and-down-roller-coaster', { page: '/first-holiday-birthday-gifts', id: longSlug, brand: 'Step2' }), 'https://x.test');
const giftTo = new URL(giftGo.searchParams.get('to') || '');
const clickref = giftTo.searchParams.get('clickref') || '';
assert.equal(clickref, longSlug + '.gifts');
assert.ok(clickref.length < 50, 'Awin clickref stays well under 64 characters, got ' + clickref.length);
const regGo = new URL(trackedRetailerLink('brand', 'https://www.step2.com/products/up-and-down-roller-coaster', { page: '/registry-completion-discounts', id: 'step2-roadster-toddler-to-twin-bed', brand: 'Step2' }), 'https://x.test');
assert.equal(new URL(regGo.searchParams.get('to') || '').searchParams.get('clickref'), 'step2-roadster-toddler-to-twin-bed.registry');
assert.equal(pagePath('/strollers/uppababy-vista-v3.html'), '/strollers/uppababy-vista-v3'); assert.equal(pagePath('/'), '/'); assert.equal(pagePath('/brands/nuna/'), '/brands/nuna');

// Stokke (CJ, PID 101912541): one link ID per product, sale-page ID for the four products whose email IDs were duplicates.
{
  const products = JSON.parse(fs.readFileSync('data/products.json', 'utf8'));
  const events = JSON.parse(fs.readFileSync('data/sale-events.json', 'utf8'));
  const stokkeUrl = (slug: string) => products.find((p: any) => p.slug === slug).retailers.find((r: any) => r.retailer === 'brand').url;
  const cj = (slug: string, page: string, retailer = 'brand', url = stokkeUrl(slug)) => {
    const go = new URL(trackedRetailerLink(retailer, url, { page, id: slug, brand: 'Stokke' }), 'https://x.test');
    return { go, to: new URL(go.searchParams.get('to') || '') };
  };
  const expected: Record<string, string> = {
    'stokke-tripp-trapp': '17384114', 'stokke-clikk': '17384331', 'stokke-nomi': '17384332',
    'stokke-yoyo3': '17380569', 'stokke-sleepi-mini': '17380569',
  };
  const tracked = products.filter((p: any) => p.brand === 'Stokke').map((p: any) => p.slug);
  assert.deepEqual([...tracked].sort(), Object.keys(expected).sort(), 'every tracked Stokke product has an expected CJ link ID');
  for (const [slug, lid] of Object.entries(expected)) {
    const { go, to } = cj(slug, `/x/${slug}`);
    assert.equal(go.pathname, '/go');
    assert.equal(go.searchParams.get('s'), 'stokke', 'Stokke brand-site clicks log as s=stokke');
    assert.equal(go.searchParams.get('id'), slug);
    assert.equal(to.origin + to.pathname, `https://www.anrdoezrs.net/click-101912541-${lid}`, slug);
    assert.equal(to.searchParams.get('url'), stokkeUrl(slug), 'url= is the Stokke product page');
    assert.equal(to.searchParams.get('sid'), `${slug}.x`, 'a product page does not repeat its slug in the sid');
    assert.match(go.searchParams.get('to') || '', new RegExp(`sid=${slug}%2Ex&`), 'CJ sid has the period URL-encoded');
    assert.ok((to.searchParams.get('sid') || '').length <= 64);
  }
  assert.equal(cj('stokke-tripp-trapp', '/black-friday-baby-gear').to.searchParams.get('sid'), 'stokke-tripp-trapp.bf');
  // Untracked sale items and the sale page.
  const ids: Record<string, string> = { 'stokke-snoozi': '17384327', 'stokke-jetkids': '17384328', 'stokke-limas': '17384335', 'stokke-yoga': '17384337', 'stokke-steps': '17380569', 'stokke-flexi-bath': '17380569', 'stokke-holiday-sale': '17380569' };
  const sale = events.find((e: any) => e.id === 'stokke-holiday-sale');
  assert.equal(sale.occurrences[0].start, '2026-11-19'); assert.equal(sale.occurrences[0].end, '2026-12-08');
  for (const d of sale.announcedDeals.filter((x: any) => !x.product)) {
    assert.ok(d.id in ids, d.id);
    const go = new URL(brandSiteLink('Stokke', d.url, { id: d.id, page: '/black-friday-baby-gear' }), 'https://x.test');
    const to = new URL(go.searchParams.get('to') || '');
    assert.equal(go.searchParams.get('s'), 'stokke');
    assert.equal(to.pathname, `/click-101912541-${ids[d.id]}`, d.id);
    assert.equal(to.searchParams.get('url'), d.url);
    assert.ok(new URL(d.url).hostname === 'www.stokke.com', d.url);
  }
  for (const d of sale.announcedDeals.filter((x: any) => x.product)) assert.equal(d.url, stokkeUrl(d.product), `${d.id} links the tracked product URL`);
  // Clikk at a retailer stays a plain retailer /go link.
  const albee = cj('stokke-clikk', '/high-chairs/stokke-clikk', 'albee', 'https://www.albeebaby.com/products/stokke-clikk-high-chair-cloud-grey');
  assert.equal(albee.go.searchParams.get('s'), 'albee'); assert.equal(albee.to.hostname, 'www.albeebaby.com');
  // Step2 still logs s=step2 with Awin.
  assert.equal(new URL(trackedRetailerLink('brand', 'https://www.step2.com/products/x', { page: '/p', id: 'step2-x', brand: 'Step2' }), 'https://x.test').searchParams.get('s'), 'step2');
}
// Nanit (CJ, PID 101912541): evergreen homepage link ID 17318628, url= deep link to the product page.
{
  assert.equal(BRANDS.Nanit.defaultLinkId, '17318628');
  const products = JSON.parse(fs.readFileSync('data/products.json', 'utf8'));
  const nanit = products.find((p: any) => p.slug === 'nanit-pro');
  const url = nanit.retailers.find((r: any) => r.retailer === 'brand').url;
  assert.equal(new URL(url).hostname, 'www.nanit.com');
  const go = new URL(trackedRetailerLink('brand', url, { page: '/monitors/nanit-pro', id: 'nanit-pro', brand: 'Nanit' }), 'https://x.test');
  const to = new URL(go.searchParams.get('to') || '');
  assert.equal(go.pathname, '/go');
  assert.equal(go.searchParams.get('s'), 'nanit', 'Nanit brand-site clicks log as s=nanit');
  assert.equal(go.searchParams.get('id'), 'nanit-pro');
  assert.equal(to.origin + to.pathname, 'https://www.anrdoezrs.net/click-101912541-17318628');
  assert.equal(to.searchParams.get('url'), url, 'url= is the Nanit product page');
  assert.equal(to.searchParams.get('sid'), 'nanit-pro.monitors');
  assert.match(go.searchParams.get('to') || '', /sid=nanit-pro%2Emonitors&/);
  // A Nanit Amazon/retailer row would stay unwrapped; we only track a brand-site row today.
}
// Disclosure: nothing on the site says we don't earn from links.
for (const f of ['src/layouts/Base.astro', 'src/pages/disclosure.astro', 'src/pages/about.astro', 'src/components/RegistryCTA.astro', 'src/pages/black-friday-baby-gear.astro', 'src/pages/brands/[brand].astro', 'src/pages/[category]/[slug].astro', 'src/pages/first-holiday-birthday-gifts.astro', 'src/pages/registry-completion-discounts.astro', 'src/pages/privacy.astro']) {
  const t = fs.readFileSync(f, 'utf8');
  assert.equal(/don't (currently )?earn|do not earn|Amazon Associates/i.test(t), false, f);
}
assert.match(fs.readFileSync('src/layouts/Base.astro', 'utf8'), /Some links are affiliate links, and we may earn a small commission at no cost to you\. It never affects our picks\./);

// Plan-page JSON: registry and sale sources for Amazon/Babylist/Target/Walmart are already /go links.
{
  const plan = planData();
  const byWho = Object.fromEntries(plan.registry.map((r) => [r.who, new URL(r.source.url, 'https://babysaleseason.com')]));
  assert.equal(byWho.Amazon.pathname, '/go'); assert.equal(byWho.Amazon.searchParams.get('s'), 'amazon'); assert.equal(byWho.Amazon.searchParams.get('p'), '/plan');
  assert.equal(byWho.Target.pathname, '/go'); assert.equal(byWho.Target.searchParams.get('s'), 'target'); assert.equal(byWho.Target.searchParams.get('to'), 'https://www.target.com/help/article/000062273');
  assert.equal(byWho.Babylist.pathname, '/go'); assert.equal(byWho.Babylist.searchParams.get('s'), 'babylist'); assert.equal(byWho.Babylist.searchParams.get('to'), 'https://www.babylist.com/registry-discount');
  assert.ok(plan.sales.some((s) => {
    if (!s.source?.url.startsWith('/go?')) return false;
    const u = new URL(s.source.url, 'https://babysaleseason.com');
    return u.searchParams.get('s') === 'target' || u.searchParams.get('s') === 'walmart';
  }), 'plan sales include a tracked Target or Walmart source');
  const stokkeSale = plan.sales.find((s) => s.source && new URL(s.source.url, 'https://babysaleseason.com').searchParams.get('s') === 'stokke');
  if (stokkeSale?.source) {
    const u = new URL(stokkeSale.source.url, 'https://babysaleseason.com');
    assert.equal(stokkeSale.source.sponsored, true);
    assert.match(u.searchParams.get('id') || '', /^cite-/);
    assert.match(u.searchParams.get('to') || '', /anrdoezrs\.net\/click-101912541-/);
  }

  console.log('links (plan sources): all tests passed');
}
console.log('links (store links + wrapping): all tests passed');
