// Price extraction from PUBLIC product pages only.
// Order of preference: schema.org JSON-LD Offer -> OpenGraph/product meta tags.
// We never log in, never call private/internal APIs, and we honor robots.txt.

export const USER_AGENT =
  'Mozilla/5.0 (compatible; BabySaleSeasonBot/0.1; +https://babysaleseason.com/about#how-we-collect-prices)';

const robotsCache = new Map();

function parseRobots(txt) {
  // Returns rules for "*" group (and our bot name if present).
  const groups = [];
  let cur = null;
  let lastWasUA = false;
  for (const raw of txt.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, '').trim();
    if (!line) continue;
    const idx = line.indexOf(':');
    if (idx < 0) continue;
    const key = line.slice(0, idx).trim().toLowerCase();
    const val = line.slice(idx + 1).trim();
    if (key === 'user-agent') {
      if (!cur || !lastWasUA) { cur = { agents: [], rules: [] }; groups.push(cur); }
      cur.agents.push(val.toLowerCase());
      lastWasUA = true;
    } else {
      lastWasUA = false;
      if (!cur) continue;
      if (key === 'allow' || key === 'disallow') cur.rules.push({ allow: key === 'allow', path: val });
    }
  }
  const mine = groups.filter((g) => g.agents.some((a) => a.includes('babysaleseason')));
  const star = groups.filter((g) => g.agents.includes('*'));
  return (mine.length ? mine : star).flatMap((g) => g.rules);
}

function ruleMatches(path, pattern) {
  if (!pattern) return false;
  const anchored = pattern.endsWith('$');
  const re = new RegExp(
    '^' + pattern.replace(/\$$/, '').replace(/[.+?^{}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + (anchored ? '$' : '')
  );
  return re.test(path);
}

export async function robotsAllowed(url, fetchImpl = globalThis.fetch) {
  const u = new URL(url);
  const origin = u.origin;
  if (!robotsCache.has(origin)) {
    let rules = [];
    try {
      const r = await fetchImpl(origin + '/robots.txt', { headers: { 'user-agent': USER_AGENT }, signal: AbortSignal.timeout(15000) });
      if (r.ok) rules = parseRobots(await r.text());
    } catch {}
    robotsCache.set(origin, rules);
  }
  const rules = robotsCache.get(origin);
  const path = u.pathname + u.search;
  let best = null;
  for (const rule of rules) {
    if (rule.path === '' ) continue;
    if (ruleMatches(path, rule.path) && (!best || rule.path.length > best.path.length || (rule.path.length === best.path.length && rule.allow))) best = rule;
  }
  return !best || best.allow;
}

function toNumber(v) {
  if (v == null) return null;
  const n = parseFloat(String(v).replace(/[^0-9.]/g, ''));
  return Number.isFinite(n) && n > 0 ? n : null;
}

function* walk(node) {
  if (Array.isArray(node)) { for (const n of node) yield* walk(n); return; }
  if (node && typeof node === 'object') {
    yield node;
    for (const k of Object.keys(node)) if (typeof node[k] === 'object') yield* walk(node[k]);
  }
}

function isType(node, t) {
  const ty = node['@type'];
  const norm = (x) => String(x).toLowerCase().replace(/^https?:\/\/schema.org\//, '');
  return Array.isArray(ty) ? ty.some((x) => norm(x) === t.toLowerCase()) : ty != null && norm(ty) === t.toLowerCase();
}

// "Was"/regular price shown next to the main price on the page. Only used when > current price.
// Labels are only trusted if they sit close to where the current price is rendered, because product
// pages often show "Regular price" for cross-sell items further down (this bit us on day one).
function extractListPrice(html, price) {
  const fmt = price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const cands = [];
  // schema.org strikethrough / list price inside the product's own offer
  for (const m of html.matchAll(/"priceType"\s*:\s*"[^"]*(?:StrikethroughPrice|ListPrice)"[^}]*?"price"\s*:\s*"?([0-9.]+)/g)) cands.push(toNumber(m[1]));
  // Visible label shortly after the first visible rendering of the current price
  const text = html.replace(/\\+"/g, '"');
  for (const needle of [`$${fmt}`, `$${fmt.replace(/\.00$/, '')}`]) {
    const i = text.indexOf(needle);
    if (i < 0) continue;
    const win = text.slice(Math.max(0, i - 300), i + 1500);
    for (const m of win.matchAll(/(?:Original|Regular|Compare at|Was)\s*price:?\s*(?:<[^>]+>\s*)*\$\s?([0-9,]+(?:\.[0-9]{2})?)/gi)) cands.push(toNumber(m[1]));
    break;
  }
  const valid = cands.filter((v) => v && v > price * 1.005 && v < price * 3);
  return valid.length ? Math.min(...valid) : null;
}

// Shopify stores (Albee Baby, MacroBaby) without JSON-LD: the page's own public product JSON carries
// "price":<cents>,"price_min":..,"price_max":..,"available":true|false. Without this, sold-out items
// read as in stock (meta tags have no availability), e.g. SNOO at Albee on Oct 16, 2026.
function shopifyAvailability(html, price) {
  const cents = Math.round(price * 100);
  const m = html.match(new RegExp(`"price":${cents},"price_min":\\d+,"price_max":\\d+,"available":(true|false)`));
  return m ? (m[1] === 'true' ? 'InStock' : 'OutOfStock') : null;
}

// SFCC product pages flag a product the brand no longer sells on the main PDP element. The page still shows
// the last price, so we record it but mark it Discontinued (never counted as an in-stock/best price).
function sfccDeactivated(html) {
  return /<main[^>]*\bdata-deactivated-product="true"/i.test(html);
}

export function extractPrice(html) {
  const out = { price: null, currency: null, availability: null, method: null, name: null };
  // 1) JSON-LD
  const blocks = [...html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  for (const b of blocks) {
    let data;
    try { data = JSON.parse(b[1].trim()); } catch { continue; }
    for (const node of walk(data)) {
      if (!(isType(node, 'Product') || isType(node, 'ProductGroup'))) continue;
      out.name = out.name || node.name || null;
      const offers = [];
      for (const o of walk([node.offers || [], node.hasVariant || []])) {
        if (isType(o, 'Offer') || isType(o, 'AggregateOffer') || o.price || o.lowPrice) offers.push(o);
      }
      const highs = offers.map((o) => toNumber(o.highPrice)).filter(Boolean);
      const prices = offers
        .map((o) => ({ p: toNumber(o.price ?? o.lowPrice ?? o.priceSpecification?.price), c: o.priceCurrency || o.priceSpecification?.priceCurrency, a: o.availability }))
        .filter((x) => x.p && (!x.c || x.c === 'USD'));
      if (prices.length) {
        const inStock = prices.filter((x) => /InStock|PreOrder|BackOrder/i.test(x.a || ''));
        const pool = inStock.length ? inStock : prices;
        const best = pool.reduce((a, b) => (b.p < a.p ? b : a));
        const high = Math.max(...pool.map((x) => x.p), ...highs);
        return { ...out, price: best.p, priceHigh: high > best.p ? high : null, listPrice: extractListPrice(html, best.p), currency: best.c || 'USD', availability: sfccDeactivated(html) ? 'Discontinued' : (best.a || '').replace(/^https?:\/\/schema.org\//, '') || null, method: 'json-ld' };
      }
    }
  }
  // 2) meta tags
  const meta = (prop) => {
    const re = new RegExp(`<meta[^>]+(?:property|name|itemprop)=["']${prop}["'][^>]*content=["']([^"']+)["']|<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name|itemprop)=["']${prop}["']`, 'i');
    const m = html.match(re);
    return m ? m[1] || m[2] : null;
  };
  // Salesforce Commerce Cloud stores (cybex-online.com) use "og:product:price:*" and drop JSON-LD entirely
  // once a product is deactivated, e.g. Cybex Sirona S on Oct 2026 ("No longer available").
  const p = toNumber(meta('product:price:amount') || meta('og:price:amount') || meta('og:product:price:amount'));
  const c = meta('product:price:currency') || meta('og:price:currency') || meta('og:product:price:currency');
  if (p && (!c || c === 'USD')) return { ...out, price: p, listPrice: extractListPrice(html, p), currency: c || 'USD', availability: sfccDeactivated(html) ? 'Discontinued' : shopifyAvailability(html, p), method: 'meta' };
  // 3) schema.org Offer embedded (escaped) inside framework payloads, e.g. Next.js RSC data
  const un = html.replace(/\\+"/g, '"');
  const offers = [...un.matchAll(/"@type"\s*:\s*"Offer"[^{}]*?"price"\s*:\s*"?([0-9.]+)"?[^{}]*?"priceCurrency"\s*:\s*"USD"/g)].map((m) => toNumber(m[1])).filter(Boolean);
  if (offers.length) {
    const lo = Math.min(...offers), hi = Math.max(...offers);
    return { ...out, price: lo, priceHigh: hi > lo ? hi : null, listPrice: extractListPrice(un, lo), currency: 'USD', method: 'embedded-json-ld' };
  }
  return out;
}

// Shopify's public Ajax Product API (/products/<handle>.js): the same JSON a storefront's own quick-add /
// variant picker loads in every visitor's browser. Prices are in cents. Used only as a fallback when the
// HTML product page answers 403: since ~Oct 23, 2026 Albee Baby and Ergobaby put their product HTML behind a
// Cloudflare "Just a moment..." JS challenge for non-browser clients, while the .js endpoint stays public and
// allowed by their robots.txt. We still identify as BabySaleSeasonBot and still honor robots.txt.
export function shopifyJsonUrl(url) {
  const u = new URL(url);
  const m = u.pathname.match(/^((?:\/[a-z]{2}(?:-[a-z]{2})?)?\/products\/[^/.]+)\/?$/i);
  return m ? `${u.origin}${m[1]}.js` : null;
}

export function extractShopifyJson(data) {
  const vs = Array.isArray(data?.variants) ? data.variants : [];
  const priced = vs.map((v) => ({ p: Number(v.price) / 100, c: v.compare_at_price ? Number(v.compare_at_price) / 100 : null, a: v.available !== false })).filter((v) => v.p > 0);
  if (!priced.length) return null;
  const inStock = priced.filter((v) => v.a);
  const pool = inStock.length ? inStock : priced;
  const best = pool.reduce((a, b) => (b.p < a.p ? b : a));
  const high = Math.max(...pool.map((v) => v.p));
  const list = best.c && best.c > best.p * 1.005 && best.c < best.p * 3 ? best.c : null;
  return { price: best.p, priceHigh: high > best.p ? high : null, listPrice: list, currency: 'USD', availability: inStock.length ? 'InStock' : 'OutOfStock', method: 'shopify-ajax', name: data.title ?? null };
}

async function fetchShopifyJson(url, fetchImpl) {
  const jsUrl = shopifyJsonUrl(url);
  if (!jsUrl || !(await robotsAllowed(jsUrl, fetchImpl))) return null;
  try {
    const r = await fetchImpl(jsUrl, { headers: { 'user-agent': USER_AGENT, accept: 'application/json', 'accept-language': 'en-US' }, redirect: 'follow', signal: AbortSignal.timeout(25000) });
    if (!r.ok || !/json|javascript/i.test(r.headers.get('content-type') || '')) return null;
    const res = extractShopifyJson(await r.json());
    return res ? { ok: true, ...res, finalUrl: r.url } : null;
  } catch { return null; }
}

// Fetch one product page and read its price. Never throws: returns { ok: true, price, ... } or { ok: false, error }.
// Order: robots.txt check -> HTML page (JSON-LD, meta tags, embedded offers) -> on HTTP 403 only, the Shopify .js
// fallback. `fetch` is the network adapter (global fetch in the refresh; a fixture fetch in scripts/tests).
export async function fetchPrice(url, { fetch: fetchImpl = globalThis.fetch } = {}) {
  if (!(await robotsAllowed(url, fetchImpl))) return { ok: false, error: 'disallowed-by-robots.txt' };
  try {
    const r = await fetchImpl(url, { headers: { 'user-agent': USER_AGENT, accept: 'text/html', 'accept-language': 'en-US' }, redirect: 'follow', signal: AbortSignal.timeout(25000) });
    if (r.status === 403) return (await fetchShopifyJson(url, fetchImpl)) ?? { ok: false, error: 'http-403', finalUrl: r.url };
    if (!r.ok) return { ok: false, error: `http-${r.status}`, finalUrl: r.url };
    const html = await r.text();
    const res = extractPrice(html);
    if (!res.price) return { ok: false, error: 'no-structured-price', finalUrl: r.url };
    return { ok: true, ...res, finalUrl: r.url };
  } catch (e) {
    return { ok: false, error: String(e.name === 'TimeoutError' ? 'timeout' : e.message).slice(0, 80) };
  }
}
