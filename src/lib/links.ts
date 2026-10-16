import { AFFILIATES, isPlaceholder } from '../config/affiliates';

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
  u.searchParams.set('tag', AFFILIATES.amazon.tag); // TODO(owner): placeholder until Associates approval
  return u.toString();
}

export function amazonRegistry() {
  const u = new URL(AFFILIATES.amazon.registryUrl);
  u.searchParams.set('tag', AFFILIATES.amazon.tag); // TODO(owner): placeholder tag, replace with real Associates ID
  return u.toString();
}

export function targetSearch(query: string) {
  const u = new URL(AFFILIATES.target.searchUrl);
  u.searchParams.set('searchTerm', query);
  // TODO(owner): wrap in Target Partners (Impact) deep link once approved:
  // https://goto.target.com/c/<publisherId>/<adId>/2092?u=<encodeURIComponent(u)>
  return u.toString();
}
