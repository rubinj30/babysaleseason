// Run: npm test   (affiliate links carry the right tags; buy links go to Amazon)
import assert from 'node:assert/strict';
import { amazonSearch, amazonRegistry, targetSearch, amazonProductLink, amazonQuery, sourceHref, amazonTagged } from '../../src/lib/links';
import { AFFILIATES, isPlaceholder } from '../../src/config/affiliates';
assert.equal(AFFILIATES.amazon.tag, 'babysaleseaso-20');
const s = new URL(amazonSearch('UPPAbaby Vista V3'));
assert.equal(s.hostname, 'www.amazon.com'); assert.equal(s.searchParams.get('tag'), 'babysaleseaso-20'); assert.equal(s.searchParams.get('k'), 'UPPAbaby Vista V3');
const r = new URL(amazonRegistry());
assert.equal(r.origin + r.pathname, 'https://www.amazon.com/baby-reg/homepage'); assert.equal(r.searchParams.get('tag'), 'babysaleseaso-20');
assert.ok(isPlaceholder(AFFILIATES.target.impactPublisherId), 'Target stays a placeholder');
assert.ok(!targetSearch('x').includes('TODO'));
// Product buy link: Amazon product URL when we have one, else a tagged search on "<brand> <name>".
assert.equal(amazonQuery({ brand: 'UPPAbaby', name: 'UPPAbaby Vista V3' }), 'UPPAbaby Vista V3');
assert.equal(amazonQuery({ brand: 'Happiest Baby', name: 'SNOO' }), 'Happiest Baby SNOO');
const a = amazonProductLink({ brand: 'X', name: 'X Y', retailers: [{ retailer: 'macrobaby', url: 'https://www.macrobaby.com/p' }, { retailer: 'amazon', url: 'https://www.amazon.com/dp/B000TEST?tag=wrong-20' }] });
assert.equal(a.kind, 'product'); assert.equal(new URL(a.href).searchParams.get('tag'), 'babysaleseaso-20'); assert.ok(a.href.startsWith('https://www.amazon.com/dp/B000TEST'));
const b = amazonProductLink({ brand: 'Doona', name: 'Doona+', retailers: [{ retailer: 'brand', url: 'https://www.doona.com/x' }] });
assert.equal(b.kind, 'search'); assert.equal(new URL(b.href).hostname, 'www.amazon.com'); assert.equal(new URL(b.href).searchParams.get('tag'), 'babysaleseaso-20');
// Source links: Amazon ones get tagged, others pass through untouched.
assert.equal(new URL(sourceHref('https://www.amazon.com/gp/help/customer/display.html?nodeId=1')).searchParams.get('tag'), 'babysaleseaso-20');
assert.equal(sourceHref('https://corporate.target.com/x'), 'https://corporate.target.com/x');
assert.equal(new URL(amazonTagged('https://www.amazon.com/dp/B1')).searchParams.get('tag'), 'babysaleseaso-20');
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
// /go links: same-origin, destination round-trips exactly, Amazon tag untouched
const g = new URL(goLink(amazonSearch('Nuna PIPA'), { store: 'amazon', id: 'nuna-pipa', page: '/car-seats/nuna-pipa' }), 'https://babysaleseason.com');
assert.equal(g.pathname, '/go'); assert.equal(g.searchParams.get('s'), 'amazon'); assert.equal(g.searchParams.get('id'), 'nuna-pipa'); assert.equal(g.searchParams.get('p'), '/car-seats/nuna-pipa');
assert.equal(new URL(g.searchParams.get('to')!).searchParams.get('tag'), 'babysaleseaso-20');
const tr = new URL(trackedRetailerLink('macrobaby', PURL, meta), 'https://x.test');
assert.equal(tr.searchParams.get('to'), PURL); assert.equal(tr.searchParams.get('s'), 'macrobaby');
assert.equal(new URL(new URL(trackedAmazon(amazonRegistry()), 'https://x.test').searchParams.get('to')!).searchParams.get('tag'), 'babysaleseaso-20');
assert.equal(pagePath('/strollers/uppababy-vista-v3.html'), '/strollers/uppababy-vista-v3'); assert.equal(pagePath('/'), '/'); assert.equal(pagePath('/brands/nuna/'), '/brands/nuna');
console.log('links (store links + wrapping): all tests passed');
