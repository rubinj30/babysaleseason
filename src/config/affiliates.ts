// Central affiliate configuration. Every outbound retailer link goes through src/lib/links.ts,
// so swapping placeholder tags for real ones is a one-file change.
//
// Step2 (US) on Awin is live: advertiser id 85105, publisher id 3135721 (Gizmo Signal). Both were confirmed
// in Step2's October 28, 2026 welcome email, which also gave the default cread.php tracking link.
// Stokke US on CJ is live: advertiser CID 5389032, property PID 101912541, approved Nov 10, 2026. All Stokke links
// use evergreen link ID 15735383, with url= deep-linking to the destination (see BRANDS.Stokke below).
// Nanit on CJ is live: advertiser CID 7812250, property PID 101912541, approved Nov 16, 2026 (offer accepted
// in the CJ dashboard the same day). Same publisher 8107809 / property PID as Stokke. Default wrap is evergreen
// homepage link ID 17318628, with url= deep-linking to the product page. Promo link IDs are recorded on BRANDS.Nanit
// but are not used: they expire, and Stokke does not swap in sale-period IDs either.
// Amazon Associates declined the application on Nov 9, 2026 (store ID closed), so Amazon
// links are plain and untagged. Everything else is still a PLACEHOLDER;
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

// linkIds / defaultLinkId: for networks with one link ID per product (CJ), {lid} in the template is replaced by
//   linkIds[<product slug>] when there is one, otherwise defaultLinkId.
// store: the /go s= value for this program's brand-site clicks (e.g. 'step2', 'stokke'), so they're counted apart from s=brand.
export type Wrap = {
  param: string | null; template: string | null; subId?: 'product' | 'page' | 'product-page';
  linkIds?: Record<string, string>; defaultLinkId?: string; store?: string;
  // maxSubId: network limit for {subid} (Awin clickref 50, CJ sid 64; default 64). encodeDots: CJ needs '.' in the sid sent as %2E.
  maxSubId?: number; encodeDots?: boolean;
};

export const AFFILIATES = {
  amazon: {
    // Not an Associates site: no tag. Amazon links are plain URLs (src/lib/links.ts amazonPlain).
    registryUrl: 'https://www.amazon.com/baby-reg/homepage', // Amazon's baby registry landing page
    searchUrl: 'https://www.amazon.com/s',
  },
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
// Stokke and Nanit also share preferred-affiliate list priority in src/lib/preferred-affiliates.ts
// (Stokke first on a discount tie).
export const BRANDS: Record<string, Wrap> = {
  // Confirmed Oct 28, 2026 welcome email: http://www.awin1.com/cread.php?awinmid=85105&awinaffid=3135721
  // Deep links add clickref (sub-id) and ued (encoded Step2 product URL). HTTPS matches the rest of our templates.
  Step2: {
    param: null,
    template: 'https://www.awin1.com/cread.php?awinmid=85105&awinaffid=3135721&clickref={subid}&ued={url}',
    subId: 'product-page',
    maxSubId: 50, // Awin's Click References report only shows the first 50 characters
    store: 'step2',
  },
  // CJ deep link: https://www.anrdoezrs.net/click-<PID>-<LINK ID>?sid=<slug>.<placement>&url=<encoded stokke.com URL>
  // 15735383 is CJ's "Evergreen Link for Stokke", used by CJ's Deep Link Generator. The Nov 10, 2026 email's
  // link IDs had deep linking disabled and all redirected to Stokke's US homepage (checked Dec 28, 2026).
  Stokke: {
    param: null,
    template: 'https://www.anrdoezrs.net/click-101912541-15735383?sid={subid}&url={url}',
    subId: 'product-page',
    encodeDots: true,
    store: 'stokke',
  },
  // CJ deep link, same PID and template as Stokke. Link IDs from the CJ dashboard Nov 16, 2026.
  // Evergreen homepage link 17318628 is the default (also available: general homepage text link 17316959, unused).
  // Deep links use url= to the nanit.com product or page URL. Offer: 5% / 30-day cookie, US only.
  // No branded search ads. Email and paid social promos need Nanit's approval; newsletter store links still
  // go through trackedRetailerLink() the same way Stokke's do (CJ wrap inside /go).
  // Time-limited promo IDs, all pointing at https://www.nanit.com/products/smart-baby-monitor — recorded, not used:
  //   17382710 20% off system, code EARLY20, Nov 13–20, 2026
  //   17382711 30% off Pro Cam + Wall Mount, Nov 20–Dec 7, 2026
  //   17382712 25% off Pro Cam + Floor Stand, Nov 20–Dec 7, 2026
  //   17382713 30% off Pro Cam + Flex Stand, Nov 20–Dec 7, 2026
  //   17382714 25% off Bundles, Nov 20–Dec 7, 2026
  //   17382715 20% off Systems, Nov 20–Dec 7, 2026
  Nanit: {
    param: null,
    template: 'https://www.anrdoezrs.net/click-101912541-{lid}?sid={subid}&url={url}',
    subId: 'product-page',
    encodeDots: true,
    store: 'nanit',
    defaultLinkId: '17318628', // evergreen homepage; url= carries the destination
  },
};

// Fixed, manually created affiliate links for a single product's own brand-site store link.
// Citation links and other retailers are not affected. Sovrn Commerce: manual links only, no site-wide JavaScript.
export const PRODUCT_LINK_OVERRIDES: Record<string, { brand: string; url: string; href: string; store: string }> = {
  'cybex-callisto-g-360': {
    brand: 'Cybex',
    url: 'https://www.cybex-online.com/en/us/p/cs-go-callisto-g-360-sensorsafe-3.html',
    href: 'https://sovrn.co/dx63qu3',
    store: 'sovrn',
  },
};

export const isPlaceholder = (v: string | null | undefined) => !v || v.startsWith('TODO') || /<[A-Z_]+>/.test(v);
