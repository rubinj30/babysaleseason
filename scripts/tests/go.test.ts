// Run: npm test   (/go click redirect: allowlist, no open redirect, privacy of the logged data point)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { handleGo, deviceClass, refHost } from '../../worker/go';
import { safeDestination, isAllowedHost } from '../../src/config/outbound';
import { goLink, amazonSearch } from '../../src/lib/links';

const points: any[] = [];
const env = { CLICKS: { writeDataPoint: (p: any) => points.push(p) } } as any;
const UA_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148';
const req = (path: string, init: RequestInit & { headers?: Record<string, string> } = {}) => {
  const r = new Request('https://babysaleseason.com' + path, init);
  Object.defineProperty(r, 'cf', { value: { country: 'US' } });
  return r;
};

// /go handles Amazon redirects (new links and legacy pages/newsletters).
// Legacy links may carry the closed Associates tag; /go strips it.
const dest = amazonSearch('UPPAbaby Vista V3');
const legacyAmazonLink = '/go?to=' + encodeURIComponent(dest + '&tag=babysaleseaso-20') + '&s=amazon&id=uppababy-vista-v3&p=/strollers/uppababy-vista-v3';
let r = handleGo(req(legacyAmazonLink, { headers: { 'user-agent': UA_IPHONE, referer: 'https://babysaleseason.com/strollers/uppababy-vista-v3?utm=x', cookie: 'a=b', 'cf-connecting-ip': '203.0.113.9' } }), env);
assert.equal(r.status, 302); assert.equal(r.headers.get('location'), dest);
assert.equal(new URL(r.headers.get('location')!).searchParams.get('tag'), null);
assert.match(r.headers.get('x-robots-tag')!, /noindex/); assert.equal(r.headers.get('cache-control'), 'no-store');
assert.equal(points.length, 1);
assert.deepEqual(points[0].blobs, ['amazon', 'uppababy-vista-v3', '/strollers/uppababy-vista-v3', 'www.amazon.com', 'US', 'babysaleseason.com', 'mobile']);
assert.deepEqual(points[0].doubles, [1]); assert.deepEqual(points[0].indexes, ['amazon']);
const flat = JSON.stringify(points[0]);
assert.ok(!flat.includes('203.0.113.9') && !flat.includes('iPhone OS') && !flat.includes('a=b') && !flat.includes('utm'), 'no IP, UA, cookie or full referrer stored');

// Store and brand sites, subdomains
for (const u of ['https://www.macrobaby.com/products/x', 'https://www.albeebaby.com/products/y', 'https://uppababy.com/a/', 'https://www.stokke.com/USA/en-us/x.html', 'https://classic.avantlink.com/click.php?url=x', 'https://nanit.sjv.io/c/1/2/3'])
  assert.ok(safeDestination(u), u);

// Rejected: not allowlisted, look-alike hosts, other schemes, credentials, relative/protocol-relative, javascript:
points.length = 0;
for (const bad of ['https://evil.example/', 'https://amazon.com.evil.example/', 'https://evilamazon.com/', 'http://www.amazon.com/s', 'javascript:alert(1)', '//evil.example', '/strollers', 'https://user:pass@www.amazon.com/', 'https://www.amazon.com:8443/', 'data:text/html,hi', '']) {
  assert.equal(safeDestination(bad), null, bad);
  const rr = handleGo(req('/go?to=' + encodeURIComponent(bad) + '&s=amazon'), env);
  assert.equal(rr.status, 400, bad); assert.equal(rr.headers.get('location'), null);
}
assert.equal(handleGo(req('/go?s=amazon'), env).status, 400);
assert.equal(points.length, 0, 'rejected links are not logged');

// No binding: still redirects. A throwing binding: still redirects.
assert.equal(handleGo(req(goLink('https://www.albeebaby.com/p', { store: 'albee' })), {}).status, 302);
assert.equal(handleGo(req(goLink('https://www.albeebaby.com/p', { store: 'albee' })), { CLICKS: { writeDataPoint() { throw new Error('x'); } } } as any).status, 302);
// HEAD redirects but isn't counted; POST is refused.
assert.equal(handleGo(req(goLink('https://www.albeebaby.com/p', { store: 'albee' }), { method: 'HEAD' }), env).status, 302);
assert.equal(points.length, 0);
assert.equal(handleGo(req('/go?to=x', { method: 'POST' }), env).status, 405);
// Junk in s/id/p is stripped before logging.
handleGo(req('/go?to=' + encodeURIComponent('https://www.albeebaby.com/p') + '&s=AL<>BEE&id=x"y&p=/a?b=c'), env);
assert.deepEqual(points[0].blobs.slice(0, 3), ['albee', 'xy', '/abc']);

assert.equal(deviceClass('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130'), 'desktop');
assert.equal(deviceClass('Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)'), 'tablet');
assert.equal(deviceClass('Googlebot/2.1'), 'bot'); assert.equal(deviceClass('curl/8.5.0'), 'bot'); assert.equal(deviceClass(null), 'unknown');
assert.equal(refHost('https://www.google.com/search?q=secret'), 'www.google.com'); assert.equal(refHost('garbage'), '');
assert.ok(!isAllowedHost('target.com.evil.io'));

// Every store URL we render is allowed by /go.
const products = JSON.parse(fs.readFileSync('data/products.json', 'utf8'));
for (const p of (Array.isArray(products) ? products : products.products)) for (const x of p.retailers) assert.ok(safeDestination(x.url), `${p.slug} ${x.url}`);
for (const e of JSON.parse(fs.readFileSync('data/sale-events.json', 'utf8'))) for (const l of e.shopLinks ?? []) assert.ok(safeDestination(l.url), `${e.id} ${l.url}`);
for (const e of JSON.parse(fs.readFileSync('data/sale-events.json', 'utf8'))) for (const d of e.announcedDeals ?? []) assert.ok(safeDestination(d.url), `${e.id} ${d.url}`);
// Stokke and Nanit CJ deep links (anrdoezrs.net) are allowed; current links redirect as-is.
// Legacy Stokke links from old pages and sent newsletters are upgraded, keeping sid and url.
{
  const tail = '?sid=stokke-tripp-trapp%2Ebf&url=' + encodeURIComponent('https://www.stokke.com/USA/en-us/high-chairs/tripp-trapp/stokke-tripp-trapp-highchair.html');
  const cjUrl = 'https://www.anrdoezrs.net/click-101912541-15735383' + tail;
  const rr = handleGo(req(goLink(cjUrl, { store: 'stokke', id: 'stokke-tripp-trapp', page: '/black-friday-baby-gear' })), {});
  assert.equal(rr.status, 302); assert.equal(rr.headers.get('location'), cjUrl);
  for (const old of ['17380569', '17384325', '17384114', '17384331', '17384332', '17384327', '17384328', '17384335', '17384337', '17384121']) {
    const legacy = handleGo(req(goLink('https://www.anrdoezrs.net/click-101912541-' + old + tail, { store: 'stokke', id: 'stokke-tripp-trapp' })), {});
    assert.equal(legacy.status, 302); assert.equal(legacy.headers.get('location'), cjUrl, old);
  }
  const nanitUrl = 'https://www.anrdoezrs.net/click-101912541-17318628?sid=nanit-pro.monitors_nanit-pro&url=' + encodeURIComponent('https://www.nanit.com/products/smart-baby-monitor');
  const nr = handleGo(req(goLink(nanitUrl, { store: 'nanit', id: 'nanit-pro', page: '/monitors/nanit-pro' })), {});
  assert.equal(nr.status, 302); assert.equal(nr.headers.get('location'), nanitUrl);
}
// D1 row written via waitUntil, same fields, no IP/UA.
const rows: any[][] = []; const waits: Promise<unknown>[] = [];
const db = { prepare: (sql: string) => ({ bind: (...a: any[]) => ({ run: async () => { rows.push([sql, ...a]); } }) }) };
assert.equal(handleGo(req(goLink('https://www.macrobaby.com/p', { store: 'macrobaby', id: 'nuna-pipa', page: '/x' }), { headers: { 'user-agent': UA_IPHONE } }), { CLICKS_DB: db } as any, { waitUntil: (p) => waits.push(p) }).status, 302);
await Promise.all(waits);
assert.equal(rows.length, 1); assert.match(rows[0][0], /^INSERT INTO clicks/); assert.deepEqual(rows[0].slice(3), ['macrobaby', 'nuna-pipa', '/x', 'www.macrobaby.com', 'US', '', 'mobile']);
assert.equal(handleGo(req(goLink('https://www.macrobaby.com/p', { store: 'macrobaby' })), { CLICKS_DB: { prepare() { throw new Error('down'); } } } as any).status, 302);
// New Amazon /go links (from goLink) redirect untagged and are logged.
points.length = 0;
const amazonGo = goLink(amazonSearch('Nuna PIPA'), { store: 'amazon', id: 'nuna-pipa', page: '/car-seats/nuna-pipa' });
const amazonRes = handleGo(req(amazonGo, { headers: { 'user-agent': UA_IPHONE } }), env);
assert.equal(amazonRes.status, 302);
const amazonLoc = new URL(amazonRes.headers.get('location')!);
assert.equal(amazonLoc.hostname, 'www.amazon.com');
assert.equal(amazonLoc.searchParams.get('tag'), null);
assert.equal(amazonLoc.searchParams.get('linkCode'), null);
assert.equal(amazonLoc.searchParams.get('ascsubtag'), null);
assert.equal(amazonLoc.searchParams.get('k'), 'Nuna PIPA');
assert.deepEqual(points[0].blobs.slice(0, 4), ['amazon', 'nuna-pipa', '/car-seats/nuna-pipa', 'www.amazon.com']);
console.log('go: all tests passed');
