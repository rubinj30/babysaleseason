// Run: npm test   (no Amazon Associates tag anywhere; Amazon links go through /go untagged; store wrapping still works)
import assert from 'node:assert/strict';
import { amazonSearch, amazonRegistry, targetSearch, amazonProductLink, amazonQuery, sourceHref, amazonPlain, amazonSourceId } from '../../src/lib/links';
import { AFFILIATES, isPlaceholder } from '../../src/config/affiliates';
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
// Source links: Amazon ones lose any tracking params, others pass through untouched.
const help = 'https://www.amazon.com/gp/help/customer/display.html?nodeId=1&tag=babysaleseaso-20';
const helpGo = new URL(sourceHref(help, { page: '/registry-completion-discounts' }), 'https://babysaleseason.com');
assert.equal(helpGo.pathname, '/go');
assert.equal(helpGo.searchParams.get('s'), 'amazon');
assert.equal(helpGo.searchParams.get('id'), 'help-1');
assert.equal(helpGo.searchParams.get('p'), '/registry-completion-discounts');
assert.equal(helpGo.searchParams.get('to'), 'https://www.amazon.com/gp/help/customer/display.html?nodeId=1');
assert.equal(amazonSourceId(help), 'help-1');
assert.equal(sourceHref('https://corporate.target.com/x'), 'https://corporate.target.com/x');
assert.equal(amazonPlain('https://www.amazon.com/dp/B1?tag=x-20&linkCode=ll1&ascsubtag=a&th=1'), 'https://www.amazon.com/dp/B1?th=1');
assert.equal(amazonPlain('https://www.macrobaby.com/p?tag=keep'), 'https://www.macrobaby.com/p?tag=keep');
console.log('links: all tests passed');

// --- Store links + per-retailer affiliate wrapping ---
import { retailerLink, applyWrap, goLink, trackedRetailerLink, trackedAmazon, subIdFor, pagePath } from '../../src/lib/links';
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
console.log('links (store links + wrapping): all tests passed');
