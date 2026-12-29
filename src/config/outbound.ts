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
  'babyletto.com', 'babybjorn.com', 'halosleep.com', '4moms.com', 'mikucare.com', 'step2.com',
];

// Affiliate network click/redirect hosts, used once a program in src/config/affiliates.ts has a template.
export const NETWORK_HOSTS = [
  'classic.avantlink.com', 'www.avantlink.com',            // AvantLink
  'shareasale.com', 'www.shareasale.com',                  // ShareASale (now part of Awin)
  'www.awin1.com', 'awin1.com',                            // Awin
  'sjv.io', 'goto.target.com',                             // Impact (brand.sjv.io/c/..., goto.<brand>.com)
  'www.anrdoezrs.net', 'www.dpbolvw.net', 'www.jdoqocy.com', 'www.kqzyfj.com', 'www.tkqlhce.com', // CJ
  'sovrn.co',                                               // Sovrn Commerce (manual links)
  'click.linksynergy.com',                                 // Rakuten
  'prf.hn',                                                // Partnerize
];

export const ALLOWED_DOMAINS = [...RETAILER_DOMAINS, ...BRAND_DOMAINS, ...NETWORK_HOSTS];

export function isAllowedHost(host: string, domains: readonly string[] = ALLOWED_DOMAINS) {
  const h = host.toLowerCase().replace(/\.$/, '');
  return domains.some((d) => h === d || h.endsWith('.' + d));
}

// Returns the parsed URL when it's a safe /go destination, otherwise null.
export function safeDestination(raw: string | null | undefined): URL | null {
  if (!raw || raw.length > 4096) return null;
  let u: URL;
  try { u = new URL(raw); } catch { return null; }
  if (u.protocol !== 'https:' || u.username || u.password || (u.port && u.port !== '443')) return null;
  return isAllowedHost(u.hostname) ? u : null;
}

// Amazon Associates / tracking query params. We're not an Associates site, so links and /go redirects strip these.
export const AMAZON_TRACKING_PARAMS = ['tag', 'ascsubtag', 'linkCode', 'linkId', 'creative', 'creativeASIN', 'camp', 'ref_'];
