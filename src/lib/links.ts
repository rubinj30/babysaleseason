import { AFFILIATES, BRANDS, isPlaceholder, type Wrap } from '../config/affiliates';
import { AMAZON_TRACKING_PARAMS } from '../config/outbound';
export { AMAZON_TRACKING_PARAMS };

// All outbound commerce links go through here.
//   retailerLink()  the store's own URL, with that store's affiliate param or deep-link template applied
//                   (only when it's configured, i.e. not a placeholder).
//   goLink()        same-origin /go click counter (worker/go.ts). Amazon destinations are untagged;
//                   /go also strips leftover Associates params on the redirect.
// Citation/source links use sourceHref(): Amazon, Babylist, Target, and Walmart go through /go so those
// clicks are counted (destinations stay untagged; no affiliate wrap until a program is approved). Other
// sources stay direct. Templates keep rel="noopener" on these citation /go links (not sponsored).

export type LinkMeta = { page?: string; id?: string; store?: string };

function wrapFor(retailer: string, brand?: string): Wrap | undefined {
  if (retailer === 'brand' && brand && BRANDS[brand]) return BRANDS[brand];
  const c = (AFFILIATES as Record<string, unknown>)[retailer] as Wrap | undefined;
  return c && 'param' in c ? c : undefined;
}

// Short page codes keep network sub-IDs (e.g. Awin clickref) well under 64 characters.
const PAGE_CODES: Record<string, string> = {
  'first-holiday-birthday-gifts': 'gifts',
  'registry-completion-discounts': 'registry',
  'black-friday-baby-gear': 'bf',
  'sales-calendar': 'calendar',
  'when-does-stokke-go-on-sale': 'stokke-q',
  'when-does-snoo-go-on-sale': 'snoo-q',
  'when-does-uppababy-go-on-sale': 'uppa-q',
};
export function subIdFor(w: Pick<Wrap, 'subId' | 'maxSubId'>, meta: LinkMeta = {}) {
  const raw = (meta.page || '').replace(/^\/+/, '').replace(/[^a-z0-9/-]/gi, '');
  const id = (meta.id || '').replace(/[^a-z0-9-]/gi, '');
  let page = PAGE_CODES[raw] ?? (raw.replace(/\//g, '_') || 'home');
  // A product's own page ("high-chairs_stokke-clikk") repeats the product slug already in the sub-ID: keep just the category.
  if (w.subId === 'page' || w.subId === 'product') { /* only one part is used */ }
  else if (id && page === id) page = 'home';
  else if (id && page.endsWith('_' + id)) page = page.slice(0, -(id.length + 1));
  const v = w.subId === 'page' ? page : w.subId === 'product' ? id || page : [id, page].filter(Boolean).join('.');
  return v.slice(0, w.maxSubId ?? 64);
}

// CJ wants periods in the sid URL-encoded (%2E); encodeURIComponent leaves them alone.
const encodeSubId = (v: string, w: Pick<Wrap, 'encodeDots'>) => { const e = encodeURIComponent(v); return w.encodeDots ? e.replace(/\./g, '%2E') : e; };

// Apply a per-retailer wrap (param or deep-link template) to a URL. Placeholders leave the URL untouched.
export function applyWrap(url: string, w: Wrap | undefined, meta: LinkMeta = {}) {
  if (!w) return url;
  if (w.template && !isPlaceholder(w.template)) {
    const lid = (meta.id && w.linkIds?.[meta.id]) || w.defaultLinkId || '';
    return w.template.replace(/\{lid\}/g, encodeURIComponent(lid)).replace(/\{url\}/g, encodeURIComponent(url)).replace(/\{subid\}/g, () => encodeSubId(subIdFor(w, meta), w));
  }
  if (w.param && !isPlaceholder(w.param)) {
    const u = new URL(url);
    const i = w.param.indexOf('=');
    u.searchParams.set(i < 0 ? w.param : w.param.slice(0, i), i < 0 ? '' : w.param.slice(i + 1));
    return u.toString();
  }
  return url;
}

// The store's own product URL, affiliate-wrapped if configured. Returns { href, sponsored } so templates add rel="sponsored".
export function retailerLink(retailer: string, url: string, meta: LinkMeta & { brand?: string } = {}) {
  new URL(url); // throws on a malformed URL at build time
  return { href: isAmazonUrl(url) ? amazonPlain(url) : applyWrap(url, wrapFor(retailer, meta.brand), meta), sponsored: true };
}

// Same-origin /go click counter (worker/go.ts) for every store, including Amazon.
// Amazon `to` values are untagged; the worker also strips leftover Associates params.
export function goLink(to: string, meta: LinkMeta & { store: string }) {
  const amazon = isAmazonUrl(to);
  const dest = amazon ? amazonPlain(to) : to;
  const store = amazon ? 'amazon' : meta.store;
  const q = new URLSearchParams({ to: dest });
  if (store) q.set('s', store);
  if (meta.id) q.set('id', meta.id);
  if (meta.page) q.set('p', meta.page);
  return '/go?' + q.toString();
}

// Retailer row / best-store CTA: /go for every store, including Amazon (untagged destination).
export function trackedRetailerLink(retailer: string, url: string, meta: LinkMeta & { brand?: string } = {}) {
  // Live brand programs (Step2 on Awin, Stokke and Nanit on CJ) tag their brand-site clicks with their own s=
  // (s=step2, s=stokke, s=nanit), not s=brand, so they are not mixed with other brand-site visits once the
  // destination host is the network's. A Stokke product's Albee/MacroBaby rows keep s=albee / s=macrobaby.
  // (Step2 keeps s=step2 on every row, as before.)
  const program = meta.brand ? BRANDS[meta.brand]?.store : undefined;
  const store = program && (retailer === 'brand' || meta.brand === 'Step2') ? program : (meta.store ?? retailer);
  return goLink(retailerLink(retailer, url, meta).href, { ...meta, store });
}

// A tracked /go link to a live brand program's own site (e.g. Stokke's sale page or an untracked product in a brand sale).
export const brandSiteLink = (brand: string, url: string, meta: LinkMeta = {}) => trackedRetailerLink('brand', url, { ...meta, brand });

export function amazonSearch(query: string) {
  const u = new URL(AFFILIATES.amazon.searchUrl);
  u.searchParams.set('k', query);
  u.searchParams.set('i', 'baby-products');
  return u.toString();
}

export function amazonRegistry() {
  return new URL(AFFILIATES.amazon.registryUrl).toString();
}

// We are not in Amazon Associates (application declined Nov 9, 2026). Amazon links are plain product/search URLs:
// amazonPlain() strips any Associates tag or tracking params that may be stored in data. Non-Amazon URLs are untouched.
export function isAmazonUrl(url: string) {
  try { return /(^|\.)amazon\.com$/i.test(new URL(url).hostname); } catch { return false; }
}
export function amazonPlain(url: string) {
  const u = new URL(url);
  if (!isAmazonUrl(url)) return url;
  for (const k of AMAZON_TRACKING_PARAMS) u.searchParams.delete(k);
  return u.toString();
}

// Store slug for citation/source URLs we count through /go. Subdomains (help.target.com, corporate.walmart.com) count.
export function trackedSourceStore(url: string): 'amazon' | 'babylist' | 'target' | 'walmart' | null {
  try {
    const h = new URL(url).hostname.toLowerCase().replace(/\.$/, '');
    if (/(^|\.)amazon\.com$/i.test(h)) return 'amazon';
    if (/(^|\.)babylist\.com$/i.test(h)) return 'babylist';
    if (/(^|\.)target\.com$/i.test(h)) return 'target';
    if (/(^|\.)walmart\.com$/i.test(h)) return 'walmart';
    return null;
  } catch { return null; }
}

// Slug for a citation/help/registry URL, used as /go id= when no product id is provided.
export function sourceId(url: string) {
  try {
    const u = new URL(url);
    if (trackedSourceStore(url) === 'amazon') {
      const node = u.searchParams.get('nodeId');
      if (node) return ('help-' + node).replace(/[^a-z0-9-]/gi, '').slice(0, 80).toLowerCase();
      const dp = u.pathname.match(/\/(?:dp|gp\/product)\/([A-Z0-9]{8,})/i);
      if (dp) return dp[1].toLowerCase().slice(0, 80);
    }
    const articleId = u.searchParams.get('articleId') || u.searchParams.get('nodeId');
    if (articleId) return ('help-' + articleId).replace(/[^a-z0-9-]/gi, '').slice(0, 80).toLowerCase();
    const parts = u.pathname.split('/').filter(Boolean);
    const articleIdx = parts.findIndex((p) => /^article$/i.test(p));
    const after = articleIdx >= 0 ? parts[articleIdx + 1] : undefined;
    // Target help is /help/article/000062273. Skip date folders like /article/2026/04/...
    if (after && !/^\d{4}$/.test(after)) {
      return ('help-' + after).replace(/[^a-z0-9-]/gi, '').slice(0, 80).toLowerCase();
    }
    const meaningful = [...parts].reverse().find((p) => /[a-z]/i.test(p) && !/^N-/i.test(p) && p.length > 1);
    const last = meaningful || parts[parts.length - 1] || 'source';
    return last.replace(/[^a-z0-9-]/gi, '-').replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 80).toLowerCase() || 'source';
  } catch {
    return 'source';
  }
}

// Kept as an alias so existing Amazon tests and callers stay valid.
export const amazonSourceId = sourceId;

// For citation/source links: Amazon, Babylist, Target, and Walmart go through /go untagged so clicks are counted.
// Other sources stay direct (no /go, no rel=sponsored).
export function sourceHref(url: string, meta: LinkMeta = {}) {
  const store = trackedSourceStore(url);
  if (!store) return url;
  return goLink(url, { store, id: meta.id || sourceId(url), page: meta.page });
}

// Secondary Amazon option for a product: its Amazon product page if products.json has one, otherwise a plain
// Amazon search for "<brand> <product name>".
export function amazonQuery(p: { brand: string; name: string }) {
  return p.name.toLowerCase().startsWith(p.brand.toLowerCase()) ? p.name : `${p.brand} ${p.name}`;
}
export function amazonProductLink(p: { brand: string; name: string; retailers?: { retailer: string; url: string }[] }) {
  const az = p.retailers?.find((r) => r.retailer === 'amazon' && isAmazonUrl(r.url));
  return az ? { href: amazonPlain(az.url), kind: 'product' as const } : { href: amazonSearch(amazonQuery(p)), kind: 'search' as const };
}

// Amazon CTAs: /go with s=amazon and an untagged destination.
export const trackedAmazon = (href: string, meta: LinkMeta = {}) => goLink(href, { ...meta, store: 'amazon' });

// Not used for any rendered link: Target isn't an approved program. Kept for a possible future Target Partners setup.
export function targetSearch(query: string) {
  const u = new URL(AFFILIATES.target.searchUrl);
  u.searchParams.set('searchTerm', query);
  // TODO(owner): wrap in Target Partners (Impact) deep link once approved:
  // https://goto.target.com/c/<publisherId>/<adId>/2092?u=<encodeURIComponent(u)>
  return u.toString();
}

// Normalised source-page path for /go's p= (Astro.url.pathname can carry .html or a trailing slash in builds).
export const pagePath = (pathname: string) => pathname.replace(/\.html$/, '').replace(/\/index$/, '/').replace(/(.)\/$/, '$1') || '/';
