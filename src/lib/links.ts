import { AFFILIATES, BRANDS, isPlaceholder, type Wrap } from '../config/affiliates';
import { AMAZON_TRACKING_PARAMS } from '../config/outbound';
export { AMAZON_TRACKING_PARAMS };

// All outbound commerce links go through here.
//   retailerLink()  the store's own URL, with that store's affiliate param or deep-link template applied
//                   (only when it's configured, i.e. not a placeholder).
//   goLink()        goes directly to Amazon as a plain, untagged link; other stores use /go for anonymous click counting.
// Citation/source links use sourceHref() and stay direct (no /go, no rel=sponsored).

export type LinkMeta = { page?: string; id?: string; store?: string };

function wrapFor(retailer: string, brand?: string): Wrap | undefined {
  if (retailer === 'brand' && brand && BRANDS[brand]) return BRANDS[brand];
  const c = (AFFILIATES as Record<string, unknown>)[retailer] as Wrap | undefined;
  return c && 'param' in c ? c : undefined;
}

export function subIdFor(w: Pick<Wrap, 'subId'>, meta: LinkMeta = {}) {
  const page = (meta.page || '').replace(/^\/+/, '').replace(/[^a-z0-9/-]/gi, '').replace(/\//g, '_') || 'home';
  const id = (meta.id || '').replace(/[^a-z0-9-]/gi, '');
  const v = w.subId === 'page' ? page : w.subId === 'product' ? id || page : [id, page].filter(Boolean).join('.');
  return v.slice(0, 64);
}

// Apply a per-retailer wrap (param or deep-link template) to a URL. Placeholders leave the URL untouched.
export function applyWrap(url: string, w: Wrap | undefined, meta: LinkMeta = {}) {
  if (!w) return url;
  if (w.template && !isPlaceholder(w.template)) {
    return w.template.replace(/\{url\}/g, encodeURIComponent(url)).replace(/\{subid\}/g, encodeURIComponent(subIdFor(w, meta)));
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

// Direct Amazon links avoid obscuring the referral site with an intermediary redirect.
// Other shops use our same-origin /go click counter (worker/go.ts).
export function goLink(to: string, meta: LinkMeta & { store: string }) {
  if (isAmazonUrl(to)) {
    const u = new URL(to);
    if (u.protocol === 'https:' && !u.username && !u.password && (!u.port || u.port === '443'))
      return amazonPlain(to);
  }
  const q = new URLSearchParams({ to });
  if (meta.store) q.set('s', meta.store);
  if (meta.id) q.set('id', meta.id);
  if (meta.page) q.set('p', meta.page);
  return '/go?' + q.toString();
}

// Retailer row / best-store CTA: plain and direct for Amazon, /go for other stores.
export function trackedRetailerLink(retailer: string, url: string, meta: LinkMeta & { brand?: string } = {}) {
  return goLink(retailerLink(retailer, url, meta).href, { ...meta, store: meta.store ?? retailer });
}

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

// For citation/source links: strips Amazon tracking params, leaves everything else alone (no sponsored rel, not a buy link, not /go).
export function sourceHref(url: string) {
  return isAmazonUrl(url) ? amazonPlain(url) : url;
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

// Existing helper for Amazon CTAs, now returns a direct, untagged Amazon URL (never /go).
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
