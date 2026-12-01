// Price extraction behind fetchPrice: every path the nightly refresh relies on, driven through a fixture fetch
// adapter (no network). Run: npm test
import assert from 'node:assert/strict';
// @ts-ignore: plain .mjs module
import { fetchPrice as fetchPriceJs } from '../lib/extract.mjs';

// The .mjs module is untyped; results are loose records (ok + price fields, or ok: false + error).
const fetchPrice = fetchPriceJs as unknown as (url: string, deps: { fetch: unknown }) => Promise<Record<string, any>>;

type Route = { status?: number; body?: string; type?: string; throws?: Error };
// Each test uses its own origin (robots.txt answers are cached per origin for the run).
function site(routes: Record<string, Route>) {
  const calls: string[] = [];
  const fetch = async (url: string) => {
    calls.push(url);
    const r = routes[new URL(url).pathname] ?? { status: 404, body: 'not found' };
    if (r.throws) throw r.throws;
    return new Response(r.body ?? '', { status: r.status ?? 200, headers: { 'content-type': r.type ?? 'text/html' } });
  };
  return { fetch, calls };
}
const ld = (data: unknown) => `<script type="application/ld+json">${JSON.stringify(data)}</script>`;
const page = (head: string, body = '') => `<html><head>${head}</head><body>${body}</body></html>`;

// 1) JSON-LD Product: cheapest IN-STOCK offer wins (a cheaper sold-out color is ignored), highest in-stock price
// is priceHigh, the visible "Regular price" next to the current price is the list price.
{
  const s = site({
    '/robots.txt': { body: 'User-agent: *\nDisallow: /cart' },
    '/p/vista': { body: page(ld({ '@context': 'https://schema.org', '@type': 'Product', name: 'Vista V3', offers: [
      { '@type': 'Offer', price: '799.99', priceCurrency: 'USD', availability: 'https://schema.org/InStock' },
      { '@type': 'Offer', price: '999.99', priceCurrency: 'USD', availability: 'https://schema.org/InStock' },
      { '@type': 'Offer', price: '699.99', priceCurrency: 'USD', availability: 'https://schema.org/OutOfStock' },
    ] }), '<span>$799.99</span> <s>Regular price $999.99</s>') },
  });
  const r = await fetchPrice('https://uppa.test/p/vista', { fetch: s.fetch });
  assert.deepEqual([r.ok, r.price, r.priceHigh, r.listPrice, r.availability, r.method, r.name], [true, 799.99, 999.99, 999.99, 'InStock', 'json-ld', 'Vista V3']);
}

// Non-USD offers are skipped; a "Regular price" far from the current price (cross-sell block) is not a list price.
{
  const filler = 'x'.repeat(3000);
  const s = site({
    '/p/chair': { body: page(ld({ '@type': 'Product', offers: [{ '@type': 'Offer', price: '300', priceCurrency: 'CAD' }, { '@type': 'Offer', price: '349', priceCurrency: 'USD', availability: 'InStock' }] }), `<b>$349.00</b>${filler}<div>Regular price $499.00</div>`) },
  });
  const r = await fetchPrice('https://stokke.test/p/chair', { fetch: s.fetch });
  assert.deepEqual([r.price, r.listPrice, r.priceHigh], [349, null, null]);
}

// ProductGroup with hasVariant offers; a deactivated SFCC page is recorded as Discontinued, never in stock.
{
  const s = site({
    '/p/seat': { body: page(ld({ '@type': 'ProductGroup', hasVariant: [{ '@type': 'Product', offers: { '@type': 'Offer', price: 449.95, priceCurrency: 'USD', availability: 'InStock' } }] }), '<main data-deactivated-product="true"></main>') },
  });
  const r = await fetchPrice('https://cybex.test/p/seat', { fetch: s.fetch });
  assert.deepEqual([r.ok, r.price, r.availability], [true, 449.95, 'Discontinued']);
}

// 2) Meta tags (no JSON-LD): Shopify's product JSON on the page decides availability.
{
  const s = site({
    '/products/snoo': { body: page('<meta property="og:price:amount" content="1,695.00"><meta property="og:price:currency" content="USD">', '<script>{"price":169500,"price_min":169500,"price_max":169500,"available":false}</script>') },
  });
  const r = await fetchPrice('https://albee.test/products/snoo', { fetch: s.fetch });
  assert.deepEqual([r.ok, r.price, r.availability, r.method], [true, 1695, 'OutOfStock', 'meta']);
}

// 3) Escaped schema.org Offer inside a framework payload (e.g. Next.js RSC).
{
  const s = site({
    '/p/nanit': { body: page('', '<script>self.__next_f.push("{\\"@type\\":\\"Offer\\",\\"price\\":\\"299\\",\\"priceCurrency\\":\\"USD\\"} {\\"@type\\":\\"Offer\\",\\"price\\":\\"379\\",\\"priceCurrency\\":\\"USD\\"}")</script>') },
  });
  const r = await fetchPrice('https://nanit.test/p/nanit', { fetch: s.fetch });
  assert.deepEqual([r.ok, r.price, r.priceHigh, r.method], [true, 299, 379, 'embedded-json-ld']);
}

// A page with no structured price is a failure, not a $0 or guessed reading.
{
  const s = site({ '/p/none': { body: page('<title>Sold out</title>', '<p>$199</p>') } });
  assert.deepEqual(await fetchPrice('https://none.test/p/none', { fetch: s.fetch }), { ok: false, error: 'no-structured-price', finalUrl: '' });
}

// 403 on a Shopify product page: falls back to the public /products/<handle>.js JSON (prices in cents).
{
  const s = site({
    '/products/clikk': { status: 403, body: 'Just a moment...' },
    '/products/clikk.js': { type: 'application/json', body: JSON.stringify({ title: 'Clikk', variants: [{ price: 17999, compare_at_price: 18900, available: true }] }) },
  });
  const r = await fetchPrice('https://macro.test/products/clikk', { fetch: s.fetch });
  assert.deepEqual([r.ok, r.price, r.listPrice, r.availability, r.method], [true, 179.99, 189, 'InStock', 'shopify-ajax']);
  assert.ok(s.calls.includes('https://macro.test/products/clikk.js'));
}

// 403 on a non-Shopify URL, or when the .js fallback fails too: reported as http-403.
{
  const s = site({ '/USA/p/5521.html': { status: 403 } });
  assert.equal((await fetchPrice('https://brand403.test/USA/p/5521.html', { fetch: s.fetch })).error, 'http-403');
  const t = site({ '/products/x': { status: 403 }, '/products/x.js': { status: 500 } });
  assert.equal((await fetchPrice('https://shop403.test/products/x', { fetch: t.fetch })).error, 'http-403');
}

// robots.txt: a Disallow for our bot (or for everyone) means we never fetch the page.
{
  const s = site({ '/robots.txt': { body: 'User-agent: BabySaleSeasonBot\nDisallow: /p/\n\nUser-agent: *\nAllow: /' }, '/p/a': { body: 'never' } });
  assert.deepEqual(await fetchPrice('https://robots.test/p/a', { fetch: s.fetch }), { ok: false, error: 'disallowed-by-robots.txt' });
  assert.deepEqual(s.calls, ['https://robots.test/robots.txt']);
  // A more specific Allow beats a broader Disallow.
  const t = site({ '/robots.txt': { body: 'User-agent: *\nDisallow: /p/\nAllow: /p/ok' }, '/p/ok': { body: page('<meta property="product:price:amount" content="10">') } });
  assert.equal((await fetchPrice('https://robots2.test/p/ok', { fetch: t.fetch })).price, 10);
}

// HTTP errors and network errors never throw.
{
  const s = site({ '/p/e': { status: 502 } });
  assert.equal((await fetchPrice('https://err.test/p/e', { fetch: s.fetch })).error, 'http-502');
  const timeout = Object.assign(new Error('aborted'), { name: 'TimeoutError' });
  const t = site({ '/p/t': { throws: timeout } });
  assert.deepEqual(await fetchPrice('https://slow.test/p/t', { fetch: t.fetch }), { ok: false, error: 'timeout' });
}
console.log('price-extract: all tests passed');
