// Allowlist for the /go click redirect (worker/go.ts). /go only redirects to https URLs on these domains
// (exact host or any subdomain), so it can't be used as an open redirect.
// scripts/tests/go.test.ts checks every retailer URL in data/products.json and data/sale-events.json is covered.

// Retailers and marketplaces we link to as stores.
export const RETAILER_DOMAINS = [
  'amazon.com', 'albeebaby.com', 'macrobaby.com',
  'target.com', 'walmart.com', 'nordstrom.com', 'bedbathandbeyond.com', 'babylist.com',
];

// Brand sites (manufacturers' own US stores).
export const BRAND_DOMAINS = [
  'uppababy.com', 'nunababy.com', 'stokke.com', 'cybex-online.com', 'doona.com', 'babybrezza.com', 'bugaboo.com',
  'nanit.com', 'owletcare.com', 'ergobaby.com', 'happiestbaby.com', 'clekinc.com', 'thule.com', 'cradlewise.com',
  'babybjorn.com', 'halosleep.com', '4moms.com', 'mikucare.com',
];

// Affiliate network click/redirect hosts, used once a program in src/config/affiliates.ts has a template.
export const NETWORK_HOSTS = [
  'classic.avantlink.com', 'www.avantlink.com',            // AvantLink
  'shareasale.com', 'www.shareasale.com',                  // ShareASale (now part of Awin)
  'www.awin1.com', 'awin1.com',                            // Awin
  'sjv.io', 'goto.target.com',                             // Impact (brand.sjv.io/c/..., goto.<brand>.com)
  'www.anrdoezrs.net', 'www.dpbolvw.net', 'www.jdoqocy.com', 'www.kqzyfj.com', 'www.tkqlhce.com', // CJ
  'click.linksynergy.com',                                 // Rakuten
  'prf.hn',                                                // Partnerize
];

export const ALLOWED_DOMAINS = [...RETAILER_DOMAINS, ...BRAND_DOMAINS, ...NETWORK_HOSTS];

export function isAllowedHost(host: string, domains: readonly string[] = ALLOWED_DOMAINS) {
  const h = host.toLowerCase().replace(/\.$/, '');
  return domains.some((d) => h === d || h.endsWith('.' + d));
}

// Returns the parsed URL when it's a safe /go destination, otherwise null.
// No Amazon affiliate traffic (owner decision Nov 3, 2026; see src/lib/links.ts). Amazon tag / affiliate tracking
// params are removed from any Amazon URL we link or redirect to, including old /go links already out in the world.
export const AMAZON_AFFILIATE_PARAMS = ['tag', 'ascsubtag', 'linkcode', 'linkid', 'creative', 'creativeasin', 'camp', 'ref_', 'asc_campaign', 'asc_source', 'asc_refurl'];
export const isAmazonHost = (host: string) => /(^|\.)(amazon\.com|amzn\.to|amzn\.com)$/i.test(host);
export function stripAmazonAffiliate(u: URL): URL {
  if (!isAmazonHost(u.hostname)) return u;
  const out = new URL(u.toString());
  for (const k of [...out.searchParams.keys()]) if (AMAZON_AFFILIATE_PARAMS.includes(k.toLowerCase())) out.searchParams.delete(k);
  out.pathname = out.pathname.replace(/\/ref=[^/]*$/, '');
  return out;
}

export function safeDestination(raw: string | null | undefined): URL | null {
  if (!raw || raw.length > 4096) return null;
  let u: URL;
  try { u = new URL(raw); } catch { return null; }
  if (u.protocol !== 'https:' || u.username || u.password || (u.port && u.port !== '443')) return null;
  return isAllowedHost(u.hostname) ? stripAmazonAffiliate(u) : null;
}
