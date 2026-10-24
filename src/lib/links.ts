import { AFFILIATES, isPlaceholder } from '../config/affiliates';

// Not used for rendered links any more (buy links go to Amazon; other retailers' prices show as plain text).
// All outbound commerce links go through here. Returns { href, sponsored } so templates can add rel="sponsored".
export function retailerLink(retailer: string, url: string) {
  const u = new URL(url);
  const conf = (AFFILIATES as any)[retailer];
  if (conf?.param && !isPlaceholder(conf.param)) {
    const [k, v] = String(conf.param).split('=');
    u.searchParams.set(k, v);
  }
  return { href: u.toString(), sponsored: true };
}

export function amazonSearch(query: string) {
  const u = new URL(AFFILIATES.amazon.searchUrl);
  u.searchParams.set('k', query);
  u.searchParams.set('i', 'baby-products');
  u.searchParams.set('tag', AFFILIATES.amazon.tag);
  return u.toString();
}

export function amazonRegistry() {
  const u = new URL(AFFILIATES.amazon.registryUrl);
  u.searchParams.set('tag', AFFILIATES.amazon.tag);
  return u.toString();
}

// Tag any amazon.com URL (product pages, help articles) with our Associates ID. Non-Amazon URLs pass through unchanged.
export function isAmazonUrl(url: string) {
  try { return /(^|\.)amazon\.com$/i.test(new URL(url).hostname); } catch { return false; }
}
export function amazonTagged(url: string) {
  const u = new URL(url);
  u.searchParams.set('tag', AFFILIATES.amazon.tag);
  return u.toString();
}

// For citation/source links: tags Amazon URLs, leaves everything else alone (no sponsored rel, not a buy link).
export function sourceHref(url: string) {
  return isAmazonUrl(url) ? amazonTagged(url) : url;
}

// The one buy link for a product: its Amazon product page if we have one, otherwise a tagged Amazon search
// for "<brand> <product name>". All buy/shop buttons on the site go to Amazon.
export function amazonQuery(p: { brand: string; name: string }) {
  return p.name.toLowerCase().startsWith(p.brand.toLowerCase()) ? p.name : `${p.brand} ${p.name}`;
}
export function amazonProductLink(p: { brand: string; name: string; retailers?: { retailer: string; url: string }[] }) {
  const az = p.retailers?.find((r) => r.retailer === 'amazon' && isAmazonUrl(r.url));
  return az ? { href: amazonTagged(az.url), kind: 'product' as const } : { href: amazonSearch(amazonQuery(p)), kind: 'search' as const };
}

// Not used for any rendered link: buy links go to Amazon only. Kept for a possible future Target Partners setup.
export function targetSearch(query: string) {
  const u = new URL(AFFILIATES.target.searchUrl);
  u.searchParams.set('searchTerm', query);
  // TODO(owner): wrap in Target Partners (Impact) deep link once approved:
  // https://goto.target.com/c/<publisherId>/<adId>/2092?u=<encodeURIComponent(u)>
  return u.toString();
}
