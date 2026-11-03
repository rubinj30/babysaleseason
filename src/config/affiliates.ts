// Central affiliate configuration. Every outbound retailer link goes through src/lib/links.ts,
// so swapping placeholder tags for real ones is a one-file change.
//
// No Amazon affiliate links (owner decision Nov 3, 2026, Associates Operating Agreement §6(y): no price tracking or
// alerts on Associates sites). Amazon has no tag here on purpose; see src/lib/links.ts. Everything else is still a PLACEHOLDER;
// placeholders are deliberately not real-looking IDs so no commission can route to a stranger.
//
// Per-retailer wrapping (albee, macrobaby, brand sites). Set ONE of:
//   param:    'key=value' appended to the product URL, e.g. 'utm_source=babysaleseason' or 'ref=XYZ'
//   template: a network deep link. Placeholders: {url} = encoded product URL, {subid} = encoded sub-ID.
//     AvantLink:          'https://classic.avantlink.com/click.php?tt=cl&mi=<MERCHANT_ID>&pw=<WEBSITE_ID>&ctc={subid}&url={url}'
//     ShareASale:         'https://shareasale.com/r.cfm?b=<BANNER>&u=<USER_ID>&m=<MERCHANT_ID>&afftrack={subid}&urllink={url}'
//     Awin:               'https://www.awin1.com/cread.php?awinmid=<MID>&awinaffid=<AFFID>&clickref={subid}&ued={url}'
//     Impact (goto-style): 'https://<brand>.sjv.io/c/<PUB_ID>/<AD_ID>/<CAMPAIGN_ID>?subId1={subid}&u={url}'
//     CJ:                 'https://www.anrdoezrs.net/click-<PID>-<AID>?sid={subid}&url={url}'
//     Rakuten:            'https://click.linksynergy.com/deeplink?id=<ID>&mid=<MID>&u1={subid}&murl={url}'
// Anything null or starting with 'TODO' is a placeholder and is ignored (the plain product URL is used).
// subId: what to send as {subid}: 'product' (product slug), 'page' (source page path) or 'product-page'.
// If the network host isn't in src/config/outbound.ts NETWORK_HOSTS, /go will refuse to redirect to it: add it there.

export type Wrap = { param: string | null; template: string | null; subId?: 'product' | 'page' | 'product-page' };

// Plain Amazon URLs, used only where Amazon is the one store involved. No Associates tag: don't add one back
// (scripts/check-no-amazon-affiliate.mjs and scripts/tests/links.test.ts fail if a tag appears).
export const AMAZON = {
  registryUrl: 'https://www.amazon.com/baby-reg/homepage',
  searchUrl: 'https://www.amazon.com/s',
} as const;

export const AFFILIATES = {
  target: {
    // TODO(owner): Target Partners (via Impact). Real links look like https://goto.target.com/c/<pub>/<ad>/2092?u=<encoded url>
    // Not approved: no Target search/buy links are rendered. Only the Target sale-event cards link to target.com.
    impactPublisherId: 'TODO_TARGET_IMPACT_PUBLISHER_ID',
    searchUrl: 'https://www.target.com/s',
  },
  babylist: {
    // TODO(owner): Babylist affiliate/partner program (later).
    enabled: false,
    registryUrl: 'https://www.babylist.com/',
  },
  albee: {
    // TODO(owner): Albee Baby affiliate program (see docs/affiliate-signups.md).
    param: null, template: null, subId: 'product-page',
  } as Wrap,
  macrobaby: {
    // TODO(owner): MacroBaby affiliate program (see docs/affiliate-signups.md).
    param: null, template: null, subId: 'product-page',
  } as Wrap,
  brand: {
    // Default for brand sites with no entry in BRANDS below. Not joined.
    param: null, template: null, subId: 'product-page',
  } as Wrap,
};

// Brand-site programs, keyed by the brand name as written in data/products.json ("UPPAbaby", "Baby Brezza", ...).
// Example once approved: 'Nanit': { param: null, template: 'https://nanit.sjv.io/c/<PUB>/<AD>/<CAMP>?subId1={subid}&u={url}', subId: 'product-page' }
export const BRANDS: Record<string, Wrap> = {};

export const isPlaceholder = (v: string | null | undefined) => !v || v.startsWith('TODO') || /<[A-Z_]+>/.test(v);
