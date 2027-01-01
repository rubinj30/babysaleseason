// Seasonal SEO copy in one place. Product titles use an evergreen suffix (SEASONAL_TITLE_SUFFIX).
// Product meta descriptions are built separately and are not rewritten by this suffix.
import { TODAY, fmtMoney, productViews, hbHolidayEnded, type Source, type ProductView } from '../lib/data';
import { stokkeHolidaySaleCurrent } from '../lib/brand-sale-status';

export const SEASONAL_TITLE_SUFFIX = 'next sale';
export const SEASONAL_DESC_PHRASE = 'Black Friday 2026';

// "[Product] sale: price history & next sale". People search "<product> sale", so it leads.
// Trimmed gracefully for long names (~60 chars preferred, 65 max).
export function productTitle(name: string, max = 65) {
  const options = [
    `${name} sale: price history & ${SEASONAL_TITLE_SUFFIX}`,
    `${name} sale: price history`,
    `${name} sale & price history`,
  ];
  return options.find((t) => t.length <= 60) ?? options.find((t) => t.length <= max) ?? options[options.length - 1];
}

// Date shown as "Last updated" on hand-written editorial sections below. Bump it when you edit the copy.
export const EDITORIAL_UPDATED = '2026-10-23';

// Date for the sale-timing guides and the SNOO / RAVA next / registry sections added Oct 30, 2026.
// Do not bump this when only a sale-announcement sentence changes. Price-check dates stay on the claim they date.
export const GUIDES_UPDATED = '2026-10-30';

// America/New_York calendar date of this sale-announcement review. Not a price-check date.
// Happiest Baby's own clocks are quoted in PST, as written on its pages. We also give the ET
// equivalent: in mid-November, PST is UTC-8 and ET is EST (UTC-5), so add 3 hours. The published
// 11:59 p.m. PST end on November 29 is 2:59 a.m. ET on November 30.
export const SALE_ANNOUNCEMENTS_REVIEWED = '2026-11-28';
export const HB_BF_WINDOW =
  'from 12:00 a.m. PST on November 9, 2026 (3:00 a.m. ET) through 11:59 p.m. PST on November 29, 2026 (2:59 a.m. ET on November 30)';
export const HB_VIP_WINDOW =
  'from 12:00 a.m. PST on November 6, 2026 (3:00 a.m. ET) through 11:59 p.m. PST on November 8, 2026 (2:59 a.m. ET on November 9)';
// Nov 28, 2026 (ET, ~1:00 AM) re-review: no changes. Happiest Baby BF collection still shows SNOO $1,396.50 (was $1,995) and Certified Pre-Loved $976.50 (was $1,395), same terms (12:00am PST 11/9/26 to 11:59pm PST 11/29/26); SNOO product-page JSON not re-read (SNOO_SALE_VERIFIED stays Nov 27). Rental unchanged (Basic $159, 6-Month Special $599, $99.50 reconditioning, $79 return shipping). UPPAbaby homepage still 'Save 20% off Greyson' (BF page returned 503). Stokke still 'Black Friday is live' (up to 30% off; up to $150 off Tripp Trapp/YOYO3 + free gift). Cybex BF page still live ('For a Limited Time only | While Stock lasts'). Babyletto banner unchanged. Nanit homepage still up to 30% off (cart not re-tested). Owlet homepage 'up to $150 in total savings'; cart.js still applies $100/$110/$30 off. Nuna homepage HTML shows no sale. Doona US BF collection unchanged (Doona+ Grey Hound/Ocean Blue $450, Liki S3 $230, SensAlert $60). Target not re-checked.
// Nov 27, 2026 (ET, ~1:00 AM) re-review: Happiest Baby deepened its sale to 30% off: BF collection and SNOO product page (Storefront JSON) show new SNOO $1,396.50 vs compare-at $1,995 and Certified Pre-Loved $976.50 vs $1,395; same window (12:00am PST 11/9/26 to 11:59pm PST 11/29/26). SNOO_SALE_* updated. Rental unchanged (Basic $159, 6-Month Special $599; $399 is the hidden Pfizer variant). UPPAbaby still 'Save 20% off Greyson' (no end date). Stokke still 'Black Friday is live' (up to 30% off; Tripp Trapp $265 from $349; up to $150 off Tripp Trapp + free gift). Cybex BF page still live (up to 30% off Gazelle S; dates not restated on the HTML we read, Nov 9-Dec 1 kept from its FAQ). Babyletto banner unchanged (spend $1,500 get 15%, $2,000 get 20%). Nanit homepage unchanged (up to 30% off; monitor from $199.99, Best Sellers Bundle $276.75, Sound + Light $63.99; cart not re-tested). Owlet homepage 'up to $150 in total savings' + free swaddle; cart.js still applies $100/$110/$30 off. Nuna homepage HTML shows no sale. Doona BF collection still the same 4 items. Target not re-checked.
// Nov 26, 2026 (ET, ~1:00 AM) re-review: SNOO rental 6-Month Special is now $599 (no discount; was $399 limited-time offer through at least Nov 12), so SNOO_RENTAL updated (see below); the $399 JSON-LD offer is a hidden "Pfizer" variant. SNOO still $1,496.25 (Pre-Loved $1,046.25, was $1,395) through 11:59pm PST 11/29/26 per the BF sale banner. UPPAbaby homepage still "Save 20% off Greyson" (no end date; nav "Holiday Sale" links to the BF page). Babyletto terms unchanged (11/20/26-12/1/26 PT). Cybex still Nov 9-Dec 1, 2026. Stokke still "Black Friday is live" (up to 30% off; up to $150 off Tripp Trapp + free gift). Nanit homepage still up to 30% off (Smart Baby Monitor from $199.99, Best Sellers Bundle $276.75, Sound + Light $63.99; cart not re-tested, so Nanit copy keeps Nov 25). Owlet BFCM 2026 terms unchanged (Nov 15-Dec 1, 2026) and cart.js still applies $100/$110/$30 off. Nuna homepage HTML shows no sale. Doona BF collection still the same 4 items (Doona+ Grey Hound/Ocean Blue $450, Liki S3 Grey Hound $230, SensAlert $60); other colors not re-checked, so Doona copy keeps Nov 24. Target not re-checked.
// Nov 25, 2026 (ET, ~12:45 AM) re-review: no changes. SNOO still $1,496.25 (Pre-Loved $1,046.25) through Nov 29 PST per the BF collection banner (rental card now shows only $159 - $599 with no struck-through range, but the rental page's JSON-LD still lists a $399 offer, so rental copy is unchanged), UPPAbaby homepage/BF page still "Save 20% Off Greyson" (no end date; Vista V3 brand low $799.99), Babyletto terms unchanged (Nov 20-Dec 1 PT), Cybex FAQ still Nov 9-Dec 1, 2026, Stokke still "Black Friday is live" (up to 30% off; Tripp Trapp $265 from $349; up to $150 off Tripp Trapp/YOYO3 + free gift), Nanit up to 30% off (cart.js Wall Mount camera-only $199.99, "$90 off"; Best Sellers Bundle $276.75, Sound + Light $63.99), Owlet BFCM 2026 terms unchanged and cart.js still applies $100/$110/$30 off, Nuna homepage HTML shows no sale. Doona: refresh JSON-LD still Doona+ $450 (was $550) and Liki S3 $230, but colors/SensAlert not re-checked, so Doona copy keeps Nov 24. Target not re-checked.
// Nov 24, 2026 (ET, afternoon): Doona US store sale is live (us.doona.com/collections/black-friday): Doona+ Grey Hound and Ocean Blue $450 (was $550), Liki S3 Grey Hound $230 (was $280), SensAlert $60 (was $99); other Doona+ colors still $550; bundle $600 (was $649). Doona states no end date; Albee Baby says Dec 1, 2026. Target not re-checked.
// Nov 24, 2026 (ET, ~1:00 AM) re-review: Nanit Smart Baby Monitor now from $199.99 (was $202.99; homepage "UP TO $90 OFF", cart.js shows Wall Mount camera-only $289.99 -> $199.99 with "$90 off"); Best Sellers Bundle $276.75 and Sound + Light $63.99 unchanged. SNOO still $1,496.25 (Pre-Loved $1,046.25, rental $159-$399) through Nov 29 PST, UPPAbaby homepage/BF page still "Save 20% Off Greyson" (no end date), Babyletto terms unchanged (Nov 20-Dec 1 PT), Cybex Nov 9-Dec 1, 2026 unchanged (Callisto product prices not re-checked), Stokke still "Black Friday is live" (up to 30% off, up to $150 off Tripp Trapp + free gift), Owlet BFCM 2026 terms unchanged and cart.js still applies $100/$110/$30 off, Nuna homepage HTML shows no sale. Doona (JS-rendered prices) and Target not re-checked.
// Nov 23, 2026 (ET, ~12:45 AM) re-review: UPPAbaby Greyson 20% sale is now LIVE (homepage "Save 20% Off Greyson", "limited time, limited inventory"; Vista V3 Charcoal Mélange/Greyson $799.99 vs $999.99, Cruz V3 low $719.99, Minu V3 $399.99, Mesa V3 $279.99, Aria V2 $319.99, Rove $399.99 in JSON-LD; still no end date on UPPAbaby's pages). SNOO still $1,496.25 (Pre-Loved $1,046.25, rental $159-$399) through Nov 29 PST, Babyletto terms unchanged (Nov 20-Dec 1 PT), Cybex Nov 9-Dec 1, 2026 unchanged, Stokke still "Black Friday is live" (up to 30% off; Tripp Trapp $265 from $349; new banner "Up to $150 off Tripp Trapp + free gift" on bundles, e.g. with Newborn Set $379 from $499), Nanit unchanged (up to 30% off; $202.99 / $276.75 / $63.99), Owlet BFCM 2026 terms unchanged and cart.js still applies $100/$110/$30 off, Nuna homepage shows no sale. Doona and Target not re-checked (Doona page needs JS rendering; copy keeps its Nov 22 date).
// Nov 22, 2026 (ET, ~1:00 AM) re-review: SNOO still $1,496.25 (Pre-Loved $1,046.25, rental $159-$399) through Nov 29 PST, UPPAbaby page still "Coming Soon: 20% Off, Black Friday Sale Starts November 23" (Greyson only, no year/end date), Babyletto terms unchanged (Nov 20-Dec 1 PT), Cybex Nov 9-Dec 1, 2026 unchanged, Stokke sale page still "Black Friday is live" (up to 30% off, Tripp Trapp $265 from $349), Nanit still up to 30% off (Smart Baby Monitor $202.99, Best Sellers Bundle $276.75, Sound + Light $63.99), Owlet BFCM 2026 terms unchanged and cart.js still applies $100/$110/$30 off, Nuna homepage shows no sale. Target release not re-checked (FAQ keeps its Nov 21 date).
// Nov 21, 2026 (ET, ~12:50 AM) re-review: SNOO still $1,496.25 (Pre-Loved $1,046.25, rental $159-$399) through Nov 29 PST, UPPAbaby page now visibly says 20% off Greyson, starts Nov 23 (still no year/end date; Car and Driver gives Nov 23-30, 2026), Babyletto terms unchanged (Nov 20-Dec 1 PT), Cybex Nov 9-Dec 1, 2026 offers unchanged, Stokke sale page still "Black Friday is live" (up to 30% off), Nanit still up to 30% off (Smart Baby Monitor $202.99), Owlet BFCM 2026 promo terms found (Nov 15-Dec 1, 2026; $100 Dream Sock / $110 Dream Duo 3 / $30 Dream Sight, automatic in cart, verified via cart.js), Nuna homepage shows no sale.
// Nov 20, 2026 (ET, ~12:50 AM) re-review: SNOO still $1,496.25 (Pre-Loved $1,046.25, rental $159-$399) through Nov 29 PST, UPPAbaby Greyson preview still undated (Nov 23), Babyletto terms unchanged (Nov 20-Dec 1 PT), Stokke sale page now says "Black Friday is live" (up to 30% off; Nomi now 20% off, $295.20), Nanit now up to 30% off (Smart Baby Monitor from $202.99), Owlet homepage Dream Sock $199.99 (product-page data still $299.99), Nuna homepage shows no sale.
// Nov 19, 2026 (ET, ~12:45 AM) re-review: SNOO still $1,496.25 (Pre-Loved $1,046.25, rental $159-$399) through Nov 29 PST, UPPAbaby Greyson preview still undated (Nov 23), Babyletto terms unchanged (Nov 20-Dec 1 PT), Cybex Nov 9-Dec 1 unchanged, Stokke sale page still shows a BF Early Access sign-up gate, but by ~1:10 AM ET product pages showed sale prices (Tripp Trapp $265 from $349, Clikk $119.20 from $149, Sleepi Mini bundle $712.10 from $798; Nomi not marked down). Nanit and Owlet sites returned 403 (dates kept at Nov 18 / Nov 17).
// Nov 18, 2026 (ET) re-review: SNOO still $1,496.25 (Pre-Loved $1,046.25, rental $159-$399) through Nov 29 PST, UPPAbaby Greyson preview still undated, Babyletto terms unchanged, Cybex Nov 9-Dec 1 unchanged, Stokke shows BF Early Access sign-up ahead of Nov 19.
// Nov 12, 2026 (ET) re-review: SNOO still $1,496.25 through Nov 29, UPPAbaby's Greyson preview still undated,
// Nuna still has no verified sale, and Stokke's Nov 19–Dec 8 window is unchanged.
// Nov 10, 2026 (ET) re-review: Happiest Baby's Black Friday Sale page and SNOO product page now mark SNOO down.
// SNOO_SALE_* is the latest observation; it is editorial and separate from the daily snapshot date.
// Nov 10-26, 2026: $1,496.25 (25% off; Pre-Loved $1,046.25). Nov 27, 2026: deepened to $1,396.50 (30% off; Pre-Loved $976.50).
export const SNOO_SALE_VERIFIED = '2026-11-27';
export const SNOO_SALE_PRICE = 1396.5;
export const SNOO_PRELOVED_SALE_PRICE = 976.5;
export const SNOO_PRELOVED_COMPARE_AT = 1395;
export const SNOO_SALE_COMPARE_AT = 1995;
// Published window on Happiest Baby's Black Friday Sale page (clocks in PST). End is inclusive
// on the America/New_York calendar date used at build time (see blackFridayMetaDescription).
export const SNOO_SALE_START = '2026-11-09';
export const SNOO_SALE_END = '2026-11-29';

// SNOO product page read on Nov 8, 2026 (SNOO_PRICE_CHECKED): price 1995.00 USD, compareAtPrice null.
// SNOO_PRICE_ON_CHECK is that historical observation. It stays $1,995 even when the daily snapshot moves.
// Distinct from SNOO_RENTAL.checked (rental fees, re-checked Nov 12) and from the daily snapshot date.
export const SNOO_PRICE_CHECKED = '2026-11-08';
export const SNOO_PRICE_ON_CHECK = 1995;

export type Editorial = { heading: string; points: { text: string; sources?: Source[] }[] };

export const SRC = {
  parentsUppa: { title: 'Parents: UPPAbaby\'s rare Black Friday sale (2025)', url: 'https://www.parents.com/uppababy-black-friday-cyber-monday-sale-2025-11845707' },
  uppaJake: { title: 'UPPAbaby Canada: Jake Sale (20% off select Jake products)', url: 'https://uppababy.ca/jake-sale/' },
  uppaPriceCut: { title: 'UPPAbaby: Our same premium baby gear, now at lower prices (Sept 12, 2025)', url: 'https://uppababy.com/blog/our-same-premium-baby-gear-now-at-lower-prices/' },
  // Official Black Friday page. The visible copy says 20% off starting November 23 and features Greyson; it does not state a sale year. Do not treat the copyright line or a media filename as the sale year.
  uppaBf: { title: 'UPPAbaby: Black Friday', url: 'https://uppababy.com/black-friday-cyber-monday/' },
  // Homepage banner read Nov 22, 2026: "Save 20% on the Greyson collection, beginning November 23rd." (no end date).
  // Nov 23, 2026: banner now "Save 20% Off Greyson" / "Limited time, limited inventory" (sale live, still no end date).
  uppaHome: { title: 'UPPAbaby homepage: Black Friday Event (checked Nov 30, 2026)', url: 'https://uppababy.com/' },
  // Car and Driver, published Nov 19, 2026: 20% off the Greyson colorway "starting November 23 and running through November 30".
  cdUppa: { title: 'Car and Driver: UPPAbaby Black Friday 2026, 20% off Greyson (Nov 19, 2026)', url: 'https://www.caranddriver.com/car-accessories/a74443388/uppababy-car-seats-and-strollers-black-friday/' },
  // Doona US Black Friday collection, checked Nov 24, 2026: Grey Hound and Ocean Blue Doona+ $450 (was $550),
  // Liki Trike S3 Grey Hound $230 (was $280), SensAlert $60 (was $99). No end date on Doona's own pages
  // (doona.com says "limited time only, while stock lasts"). The old /en-us/black-friday URL now redirects to the homepage.
  doonaBf: { title: 'Doona US: Black Friday collection (checked Nov 24, 2026)', url: 'https://www.us.doona.com/collections/black-friday' },
  doonaAlbee2025: { title: 'Smarter Savings: Doona+ $550 at Albee Baby (Nov 29, 2025)', url: 'https://smartersavings.net/2025/11/doona-infant-car-seat-stroller-for-only-550-shipped-was-650.html' },
  doonaAlbeeBf2026: { title: 'Albee Baby: Doona+ Grey Hound (promo ends Dec 1, 2026)', url: 'https://www.albeebaby.com/products/doona-infant-car-seat-stroller-grey-hound' },
  stokkeSale: { title: 'Stokke US: Sale', url: 'https://www.stokke.com/USA/en-us/category/sale' },
  bumpCyber: { title: 'The Bump: Cyber Week baby deals 2025', url: 'https://www.thebump.com/a/best-black-friday-cyber-monday-baby-deals' },
  // Live The Bump URL no longer shows the 2025 Stokke claim (the article was updated for 2026).
  // Wayback Dec 13, 2025: "up to 30% off sitewide ... now live until Dec. 8"
  bumpCyberStokke2025: { title: 'The Bump (archived Dec 13, 2025): Stokke up to 30% off sitewide through Dec. 8', url: 'https://web.archive.org/web/20251213004425/https://www.thebump.com/a/best-black-friday-cyber-monday-baby-deals' },
  nordAnniv: { title: 'Nordstrom via PR Newswire: Anniversary Sale July 18 – Aug 9, 2026', url: 'https://www.prnewswire.com/news-releases/youre-invited-to-the-party-of-the-year-the-nordstrom-anniversary-sale-302818511.html' },
  sheknowsSnoo: { title: 'SheKnows: SNOO Black Friday 2025', url: 'https://www.sheknows.com/parenting/articles/2895257/snoo-sale/' },
  shompCybex: { title: 'Shomp: Cybex Black Friday sale history (2025)', url: 'https://shomp.com/cybex/sales-history/black-friday' },
  cybexBf: { title: 'Cybex US: Black Friday deals', url: 'https://www.cybex-online.com/en/us/black-friday-deals-sales.html' },
  cybexCallistoSelect: { title: 'Cybex US: Callisto G 360 Select', url: 'https://www.cybex-online.com/en/us/p/cs-go-callisto-g-360-select.html' },
  cybexHoliday: { title: 'Cybex US: Holiday Offers', url: 'https://www.cybex-online.com/en/us/holiday-offers/' },
  forbesSnoo: { title: 'Forbes: SNOO Black Friday sale, 30% off (Nov 18, 2025)', url: 'https://www.forbes.com/sites/forbes-personal-shopper/2025/11/18/snoo-black-friday-sale/' },
  hbSnoo: { title: 'Happiest Baby: SNOO Smart Sleeper (price and FAQ)', url: 'https://www.happiestbaby.com/products/snoo-smart-bassinet' },
  hbRental: { title: 'Happiest Baby: SNOO rental plans and fees', url: 'https://www.happiestbaby.com/products/snoo-rental' },
  hbBf: { title: 'Happiest Baby: Black Friday Sale', url: 'https://www.happiestbaby.com/collections/black-friday-sale' },
  hbHoliday: { title: 'Happiest Baby: Holiday Sale', url: 'https://www.happiestbaby.com/collections/holiday-sale' },
  hbEarly: { title: 'Happiest Baby: Black Friday Early Access VIP Sale', url: 'https://www.happiestbaby.com/collections/black-friday-early-access-sale' },
  nunaShop: { title: 'Nuna US shop', url: 'https://nunababy.com/usa/' },
  nunaShip: { title: 'Nuna: Shipping & Tax (Nuna Direct)', url: 'https://usasupport.nunababy.com/hc/en-us/articles/12836143482127-Shipping-Tax' },
  ravaLaunch: { title: 'PR Newswire: Nuna launches the RAVA next (Jan 7, 2026)', url: 'https://www.prnewswire.com/news-releases/nuna-expands-its-premium-car-seat-portfolio-with-the-launch-of-the-rava-next-convertible-car-seat-302655408.html' },
  babylistReg: { title: 'Babylist: Registry Completion Discount (brand exclusions)', url: 'https://www.babylist.com/registry-discount' },
  aapCar: { title: 'AAP (HealthyChildren.org): Car seats, information for families', url: 'https://www.healthychildren.org/English/safety-prevention/on-the-go/Pages/Car-Safety-Seats-Information-for-Families.aspx' },
} satisfies Record<string, Source>;

// Stokke title/meta: live copy while the Nov 19–Dec 8 window is open, or after that date if the
// daily refresh still shows brand-site sale prices; past-deal copy once the end has passed and
// those prices are back to list. See stokkeHolidaySaleCurrent().
export const STOKKE_COPY_LIVE = {
  title: 'Stokke Black Friday 2026: Nov 19 – Dec 8 sale & price history',
  h1: 'When does Stokke go on sale? Black Friday 2026 and sale history',
  description: 'Stokke says its 2026 Black Friday and holiday sale runs Nov 19 – Dec 8: Tripp Trapp from 20% off, YOYO³ up to 25% off. Sale history and prices.',
  answer: {
    heading: 'When Stokke goes on sale',
    points: [
      { text: 'Black Friday and Cyber Week. Stokke says its 2026 Black Friday and holiday sale runs Thursday, Nov 19 through Tuesday, Dec 8, with the Tripp Trapp starting at 20% off and the YOYO³ stroller up to 25% off (accessories up to 35%), per Stokke. The full item list is in the holiday sale section below.', sources: [SRC.stokkeSale] },
      { text: 'In 2025, Stokke had up to 30% off sitewide through Dec 8, 2025.', sources: [SRC.bumpCyberStokke2025] },
      { text: 'Stokke also runs shorter sales on its own site during the year, like the "up to 20% off" sale that ended Oct 23, 2026. Each dated sale, with its source, is under Stokke sale history below.' },
    ],
  },
};

export const STOKKE_COPY_PAST = {
  title: 'When does Stokke go on sale? Sale history & past deals',
  h1: 'When does Stokke go on sale? Sale history and past deals',
  description: 'Stokke\'s 2026 Black Friday and holiday sale ran Nov 19 – Dec 8: Tripp Trapp from 20% off, YOYO³ up to 25% off. Sale history and today\'s prices.',
  answer: {
    heading: 'When Stokke goes on sale',
    points: [
      { text: 'Black Friday and Cyber Week. Stokke\'s 2026 Black Friday and holiday sale ran Thursday, Nov 19 through Tuesday, Dec 8, with the Tripp Trapp starting at 20% off and the YOYO³ stroller up to 25% off (accessories up to 35%), per Stokke. The full item list is in the holiday sale section below.', sources: [SRC.stokkeSale] },
      { text: 'In 2025, Stokke had up to 30% off sitewide through Dec 8, 2025.', sources: [SRC.bumpCyberStokke2025] },
      { text: 'Stokke also runs shorter sales on its own site during the year, like the "up to 20% off" sale that ended Oct 23, 2026. Each dated sale, with its source, is under Stokke sale history below.' },
    ],
  },
};

// After the announced Dec 8 end, if brand-site prices are still marked down, don't say the sale
// "runs through Dec 8": say it was scheduled to end then but Stokke's site still shows sale prices.
export const STOKKE_COPY_LATE = {
  ...STOKKE_COPY_LIVE,
  title: 'Stokke Holiday Sale still showing: sale history & price history',
  description: 'Stokke\'s holiday sale was announced through Dec 8, but its site still shows sale prices with no new end date. Sale history and prices.',
  answer: {
    ...STOKKE_COPY_LIVE.answer,
    points: [
      { text: 'Black Friday and Cyber Week. Stokke announced its 2026 Black Friday and holiday sale for Thursday, Nov 19 through Tuesday, Dec 8, with the Tripp Trapp starting at 20% off and the YOYO³ stroller up to 25% off (accessories up to 35%), per Stokke. Its site still shows Holiday Sale prices after Dec 8 with no new end date, so check the price before you buy. The full item list is in the holiday sale section below.', sources: [SRC.stokkeSale] },
      ...STOKKE_COPY_LIVE.answer.points.slice(1),
    ],
  },
};

export function stokkeBrandCopy(today: string = TODAY, views: ProductView[] = productViews) {
  if (!stokkeHolidaySaleCurrent(today, views)) return STOKKE_COPY_PAST;
  return today > '2026-12-08' ? STOKKE_COPY_LATE : STOKKE_COPY_LIVE;
}

// Brand-page overrides (keyed by brand name in data/brands.json). Everything here is sourced or comes
// from our own price data at build time (the brand page appends the live "what we see now" facts).
// `title` is also the visible link text on the Black Friday page. `metaTitle`, when set, is the document title only.
// Dec 1, 2026 (ET, ~9 AM): UPPAbaby rollover. Homepage has no sale banner (holiday "Kona" hero); Vista V3 JSON-LD lists Charcoal Mélange (Greyson) and Black (James, SKU 0303-VSO-NA-JMS) at $999.99, so the Greyson/James sale is over; BRAND_COPY.UPPAbaby retitled undated.
// UPPAbaby Black Friday 2026, verified live Nov 23, 2026. UPPAbaby's pages give the start (Nov 23) but no end date;
// the end date (Nov 30) is Car and Driver's (published Nov 19, 2026), so it's attributed to them.
export const UPPA_BF_2026 =
  'UPPAbaby\'s Greyson sale started November 23 and, per UPPAbaby\'s homepage, ended the night of November 30. It is over: by the morning of December 1, 2026 the homepage no longer showed a sale banner, and UPPAbaby\'s Vista V3 page listed every color at full price again, including the Greyson (Charcoal Mélange) and James (Black) versions at $999.99. Before it started, UPPAbaby\'s homepage said "Save 20% on the Greyson collection, beginning November 23rd"; on November 23, 2026 it says "Save 20% Off Greyson" ("limited time, limited inventory"), and its Black Friday page lists Greyson strollers, car seats and accessories (Vista V3, Cruz V3, Minu V3, Mesa V3, Aria V2, Rove, Alta V2 and more). That day UPPAbaby\'s Vista V3 page listed the Greyson (Charcoal Mélange) version at $799.99, against $999.99 for most other colors. UPPAbaby doesn\'t give an end date; Car and Driver (November 19, 2026) reports the sale runs November 23 through November 30, 2026. The 20% applies to the Greyson colorway only. On Cyber Monday, November 30, 2026, UPPAbaby\'s homepage said the Greyson sale "ends tonight" and added a Cyber Monday surprise: 20% off the James colorway, "today only" on its Black Friday Cyber Monday page (Vista V3 James $799.99, was $999.99; Cruz V3 $719.99, was $899.99; Minu V3 $399.99, was $499.99; Aria V2 $319.99, was $399.99). Checked December 1, 2026.';

// `answerBox`, when set, is a short dated answer shown right under the page header (the question searchers ask, answered first).
export type AnswerBox = { heading: string; text: string; checked: string; sources: Source[] };
export const BRAND_COPY: Record<string, { title: string; metaTitle?: string; h1: string; description: string; answerBox?: AnswerBox; answer: Editorial }> = {
  UPPAbaby: {
    title: 'UPPAbaby Sales: Past Deals & When UPPAbaby Goes on Sale',
    h1: 'UPPAbaby sales: past deals & when UPPAbaby goes on sale',
    description: 'UPPAbaby\'s Black Friday 2026 sale is over: 20% off Greyson ran Nov 23–30 and James was 20% off on Cyber Monday. Past UPPAbaby deals and today\'s prices.',
    answerBox: {
      heading: 'Past deal: UPPAbaby Black Friday 2026 (ended Nov 30)',
      text: UPPA_BF_2026.replace(/ Checked [^.]*\.$/, ''),
      checked: '2026-12-01',
      sources: [SRC.uppaHome, SRC.uppaBf, SRC.cdUppa],
    },
    answer: {
      heading: 'How UPPAbaby sales have gone',
      points: [
        { text: 'Black Friday 2026 (past deal): 20% off the Greyson colorway from November 23 through November 30, 2026 (start date from UPPAbaby; end date per Car and Driver and UPPAbaby\'s "ends tonight" banner on November 30), e.g. Vista V3 Greyson $799.99 (was $999.99). On Cyber Monday, November 30 only, the James colorway was also 20% off (Vista V3 $799.99, Cruz V3 $719.99, Minu V3 $399.99, Aria V2 $319.99). Both were back to full price ($999.99 for the Vista V3) on December 1, 2026.', sources: [SRC.uppaBf, SRC.cdUppa] },
        { text: 'Black Friday is the main one. In 2025, retailers took about 20% off the Vista V3 and select Cruz V3 colors. Parents called it a "rare" sale.', sources: [SRC.parentsUppa] },
        { text: 'Retired colors get marked down. On May 13, 2026, UPPAbaby retired its Jake color and took 20% off select Jake products (Vista V3, Cruz V3, Minu V3, Minu Duo, Mesa V3, Aria V2, RumbleSeat V3, Bassinet V3) while supplies lasted. We verified this on UPPAbaby\'s Canadian site.', sources: [SRC.uppaJake] },
        { text: 'List prices came down in Sept 2025: Vista V3 $1,199.99 to $999.99, Cruz V3 $999.99 to $899.99, Minu V3 $549.99 to $499.99, Aria V2 $499.99 to $449.99, Rove $549.99 to $499.99.', sources: [SRC.uppaPriceCut] },
      ],
    },
  },
  Nuna: {
    title: 'Does Nuna go on sale? Nuna price history & sale timing',
    metaTitle: 'Does Nuna Go on Sale? Nuna Price History & Sale Timing',
    h1: 'Does Nuna go on sale? Nuna price history & sale timing',
    description: 'Rarely. Nuna seldom discounts, and we haven\'t verified a Nuna sale on Nuna Direct or at a retailer. Nuna price history, sale timing and today\'s Nuna prices.',
    answerBox: {
      heading: 'Short answer: rarely',
      text: 'Nuna rarely discounts. We have not verified a sale on Nuna Direct, and Nuna\'s US site showed no sale when we checked on November 22, 2026. We have not seen a Nuna Black Friday 2026 discount announced.',
      checked: '2026-11-22',
      sources: [SRC.nunaShop],
    },
    answer: {
      heading: 'Does Nuna go on sale?',
      points: [
        { text: 'Not often. Nuna sells in the US two ways: direct, and through authorized retailers. Its US shop links to a Shipping & Tax page that describes orders on Nuna Direct. That page says standard shipping is free except Alaska and Hawaii, where it is a flat $80, and that Nuna ships to all 50 states. It also says Nuna will not ship to US territories, international addresses, P.O. boxes, or APO/AE addresses. The shop has a separate authorized-dealer finder. We have not verified a Nuna Direct discount, current stock, or that a direct price is the lowest.', sources: [SRC.nunaShip, SRC.nunaShop] },
        { text: 'Nordstrom carries Nuna, so its Anniversary Sale (July 18 – Aug 9 in 2026) is worth a look. We haven\'t verified which Nuna items were in it.', sources: [SRC.nordAnniv] },
      ],
    },
  },
  'Happiest Baby': {
    title: 'Does SNOO Go on Sale? SNOO Price History & Sale Timing',
    h1: 'When does SNOO go on sale?',
    description: 'SNOO is $1,396.50 at Happiest Baby (30% off $1,995) in its Holiday Sale, Dec 15–31, 2026. It was also 30% off in the Nov 2026 Black Friday sale.',
    answer: {
      heading: 'Is SNOO 30% off again?',
      points: [
        { text: 'Yes, right now. Happiest Baby\'s Holiday Sale page says the offer is valid from 12:00 a.m. PST on December 15, 2026 (3:00 a.m. ET) to 11:59 p.m. PST on December 31, 2026 (2:59 a.m. ET on January 1, 2027), or while supplies last, only on happiestbaby.com for delivery in the US, on select products as marked. Checked December 16, 2026: the new SNOO showed $1,995 struck through and $1,396.50 (30% off), and Certified Pre-Loved SNOO $1,395 struck through and $837 (40% off). Our daily price check recorded the new SNOO at $1,995 on December 15, 2026 (12:36 a.m. ET, before the sale started at 3:00 a.m. ET) and $1,396.50 on December 16, 2026.', sources: [SRC.hbHoliday] },
        { text: 'It was in 2024 and 2025. For Black Friday 2025, Happiest Baby took 30% off SNOO, new and pre-owned, from about $1,695 to about $1,186, and the same discount showed up on Amazon. Forbes saw that sale live by November 18, 2025, running through December 1, and says it matched the 2024 Black Friday offer. Both years are history. They are not a 2026 price.', sources: [SRC.sheknowsSnoo, SRC.forbesSnoo] },
        { text: 'For 2026, SNOO was marked down in Happiest Baby\'s Black Friday Sale. The sale page says the offer runs from 12:00 a.m. PST on November 9, 2026 (3:00 a.m. ET) through 11:59 p.m. PST on November 29, 2026 (2:59 a.m. ET on November 30), only on happiestbaby.com for delivery in the US, on select products as marked, while supplies last, and subject to change; it can\'t be combined with other promotions. The published end passed on November 29, and the sale ran past it: on December 7, 2026 (morning ET) the SNOO product page was back to $1,995 with no compare-at price, so the 30% off has ended. Happiest Baby\'s homepage banner still mentioned a Cyber Week sale that morning, but the product price no longer reflected it. Sale page reviewed November 27, 2026: the new SNOO Smart Sleeper Bassinet showed $1,995 struck through and $1,396.50 (30% off), and Certified Pre-Loved SNOO $1,395 struck through and $976.50 (30% off); the SNOO product page the same day listed $1,396.50 with a $1,995 compare-at price. That matches the 30% of 2024 and 2025. Earlier in the sale it was 25% off: from our November 10 review through November 26, the new SNOO was $1,496.25 and Pre-Loved $1,046.25. On November 8, before the sale started, SNOO was $1,995 with no struck-through price.', sources: [SRC.hbBf] },
        { text: 'A separate Early Access VIP page says its offer, with code VIP, runs from 12:00 a.m. PST on November 6, 2026 (3:00 a.m. ET) through 11:59 p.m. PST on November 8, 2026 (2:59 a.m. ET on November 9), on the same site and delivery limits. On November 8 the new SNOO was $1,995 there too, with no struck-through price. No product card on that page showed a struck-through price. We did not test code VIP, so we are not calling any VIP-page item a verified discount.', sources: [SRC.hbEarly] },
      ],
    },
  },
  Cybex: {
    title: 'When does Cybex go on sale? Sale history & past deals',
    h1: 'When does Cybex go on sale? Sale history & past deals',
    description: 'Cybex\'s US Black Friday 2026 sale ran Nov 9–Dec 1. On Dec 28, its Holiday Offers still had Callisto Select at $487.46 (was $649.95).',
    answer: {
      heading: 'When Cybex goes on sale',
      points: [
        { text: 'Black Friday. In 2025, Cybex\'s US site advertised up to 40% off select car seats, plus stroller discounts and gifts. The sale was seen from Nov 7 to Dec 1, 2025.', sources: [SRC.shompCybex] },
        { text: 'Cybex\'s US Black Friday page said its 2026 offers ran November 9 through December 1, 2026 (Club members got Early Access from November 6), or while stocks last: up to 30% off the Gazelle S stroller and Seat Unit (up to 25% off the e-Gazelle S and Gazelle S Select), 25% off the Callisto G 360 Select, and 20% off the Cloud G Pro, Aton G Swivel and Solution G2. Reviewed November 22, 2026: the Callisto G 360 Select product page showed $487.46, was $649.95. The Callisto G 360 SensorSafe we track was still $699.95 with no markdown on Cybex\'s product page that day. On December 2, 2026 Cybex\'s Black Friday page said "Black Friday 2026 is over." As of December 7, 2026, Cybex had a Holiday Offers page with no end date stated, and the Callisto G 360 Select product page still showed $487.46, was $649.95. On December 28, 2026, the Holiday Offers page still listed the Callisto G 360 Select at $487.46, was $649.95 (marked "Holiday Offer - 25%"), and its product page showed the same price, still with no end date stated.', sources: [SRC.cybexBf, SRC.cybexCallistoSelect, SRC.cybexHoliday] },
      ],
    },
  },
  // Stokke's Nov 10, 2026 announcement of its Black Friday / holiday sale. Percentages are Stokke's, not our prices.
  // Title/meta roll off automatically after Dec 8 once the refresh shows sale prices are gone.
  Stokke: stokkeBrandCopy(),
  Doona: {
    title: 'When does Doona go on sale? Past deals & prices',
    metaTitle: 'When does Doona go on sale? Past Deals & Prices',
    h1: 'When does Doona go on sale? Past deals & prices',
    description: 'Doona\'s US-store $450 Doona+ sale (Grey Hound and Ocean Blue, was $550) ended; those colors were back to $550 on Dec 7, 2026. Past deals and today\'s prices.',
    answerBox: {
      heading: 'Did Doona go on sale for Black Friday 2026?',
      text: 'Yes, on select colors, and that sale has ended. On November 24, 2026, Doona\'s US store listed Black Friday prices of $450 (was $550) on the Doona+ in Grey Hound and Ocean Blue, $230 (was $280) on the Liki Trike S3 in Grey Hound, and $60 (was $99) on SensAlert. Other Doona+ colors, including Sahara Sand and Deep Blue, were still $550, and Doona X was still $850. The Doona+ and SensAlert bundle was $600 (was $649). Doona did not state an end date; doona.com said "limited time only, while stock lasts." Retailers including Albee Baby said the promo ended December 1, 2026. On December 7, 2026, Doona\'s US product page for Doona+ Grey Hound was back to $550 with no compare-at price, and the Black Friday collection URL returned 404. Last year: on November 29, 2025, Smarter Savings reported the Doona+ at $550 shipped (was $650) at Albee Baby. That $550 is now the regular price.',
      checked: '2026-12-07',
      sources: [SRC.doonaBf, SRC.doonaAlbeeBf2026, SRC.doonaAlbee2025],
    },
    answer: {
      heading: 'When Doona goes on sale',
      points: [
        { text: 'For 2026, Doona\'s US store had a Black Friday sale on select colors: Doona+ in Grey Hound and Ocean Blue at $450 (was $550), Liki Trike S3 in Grey Hound at $230 (was $280), and SensAlert at $60 (was $99). Other Doona+ colors stayed $550. Doona did not state an end date; Albee Baby said the promo ended December 1, 2026. On December 7, 2026, Doona\'s US product page for Doona+ Grey Hound was back to $550 with no compare-at price. Each dated price, with its source, is under Doona sale history below.', sources: [SRC.doonaBf, SRC.doonaAlbeeBf2026] },
        { text: 'In 2025, Albee Baby had the Doona+ for $550 (was $650) on November 29, per Smarter Savings. That $550 is now the regular price.', sources: [SRC.doonaAlbee2025] },
      ],
    },
  },
  Step2: {
    title: 'When does Step2 go on sale? Black Friday history & past sales',
    h1: 'When does Step2 go on sale?',
    description: "Step2 marks down select toys on step2.com during the year, and bigger cuts often show up at retailers around Black Friday. Past sales and today's prices.",
    answer: {
      heading: 'When Step2 goes on sale',
      points: [
        { text: "In short: small markdowns on step2.com through the year, and the deepest cuts we have sourced came around Black Friday. Each dated sale, with its source, is under Step2 sale history below." },
      ],
    },
  },
};

// Product-page editorial ("Is it worth buying on sale?"). Keyed by product slug.
export const PRODUCT_COPY: Record<string, Editorial> = {
  'uppababy-vista-v3': {
    heading: 'Is the Vista V3 worth buying on sale?',
    points: [
      { text: 'List price is $999.99. UPPAbaby cut it from $1,199.99 on Sept 12, 2025, so older "deals" quoted against $1,199.99 overstate the savings.', sources: [SRC.uppaPriceCut] },
      { text: 'Real sales have been about 20% off: retailers at Black Friday 2025, and Jake-color Vista V3s when UPPAbaby retired Jake in May 2026. 20% off $999.99 is about $800.', sources: [SRC.parentsUppa, SRC.uppaJake] },
      { text: 'Our take: around $800 (20% off) is a good price, and it\'s where the last two real sales landed. Near $999.99 is full price. For Black Friday 2026, UPPAbaby\'s 20% off the Greyson collection started November 23 (Car and Driver reports it runs through November 30); on November 23, UPPAbaby listed the Greyson Vista V3 at $799.99. That covers the Greyson Vista V3 only; other colors aren\'t included. On Cyber Monday, November 30, UPPAbaby also took 20% off the James colorway for that day only (Vista V3 James $799.99). Otherwise, use a 15% registry completion discount.', sources: [SRC.uppaHome, SRC.cdUppa] },
    ],
  },
  'nuna-rava-next': {
    heading: 'When does the Nuna RAVA next go on sale?',
    points: [
      { text: 'It\'s new: Nuna launched the RAVA next on Jan 7, 2026, replacing the RAVA, so there\'s no Black Friday history for this model yet.', sources: [SRC.ravaLaunch] },
      { text: 'Nuna also sells direct in the US, and it rarely discounts. We haven\'t verified a Nuna sale price, including a RAVA next discount, on Nuna Direct or at a retailer.', sources: [SRC.nunaShip] },
      { text: 'Registry heads-up: Babylist\'s 15% completion discount excludes Nuna (checked Oct 30, 2026). Amazon and Target apply their own eligibility rules, so check the RAVA next qualifies before you count on 15% there.', sources: [SRC.babylistReg] },
      { text: 'Our take: a convertible seat is usually the second seat, needed around 9 to 12 months or when your baby nears the infant seat\'s limits (the AAP says to switch at those limits). If that\'s you, you have time to wait for Black Friday or a registry discount. If you plan to use it from birth, buy it in time to install before your due date.', sources: [SRC.aapCar] },
    ],
  },
  'cybex-callisto-g-360': {
    heading: 'Was the Callisto G 360 on sale for Black Friday 2026?',
    points: [
      { text: 'Cybex\'s US Black Friday sale, November 9 through December 1, 2026, included 25% off the Callisto G 360 Select. On November 22, 2026, Cybex\'s Select product page showed $487.46, was $649.95, and a Black Friday offer of 25% off.', sources: [SRC.cybexBf, SRC.cybexCallistoSelect] },
      { text: 'The Callisto G 360 SensorSafe we track is a different model. On November 22, 2026, its Cybex product page still listed $699.95 with no markdown. The price table and Good price / Wait rating on this page are for the SensorSafe model, not the Select.', sources: [SRC.cybexBf] },
    ],
  },
};

// Product-page title/description overrides, keyed by product slug. Descriptions get today's best price at build time.
export const PRODUCT_META: Record<string, { title: string; description: (best: number | null) => string }> = {
  'happiest-baby-snoo': {
    title: 'SNOO cost: buy vs rent, price history & next sale',
    description: () => {
      const brand = productViews.find((p) => p.slug === 'happiest-baby-snoo')?.rows.find((r) => r.retailer === 'brand');
      const price = brand?.latest && !brand.stale ? brand.latest.price : null;
      return `SNOO costs ${price != null ? fmtMoney(price) : '$1,995'} new at Happiest Baby or $159/month to rent (plus fees). 30% off in 2024 and 2025, and in its Nov 9–29, 2026 sale (25% earlier).`;
    },
  },
};

// SNOO buy-vs-rent terms, read on happiestbaby.com (rental page). Fees last changed as of our Oct 30, 2026 read;
// re-checked Nov 12, 2026: Basic $159, 6-Month Special $399 (list $599), reconditioning $99.50, return shipping $79.
// Nov 26, 2026 (ET, ~1 AM): 6-Month Special is back to $599 (variant price $599, no compare-at; page text "$159 for Basic,
// $599 for 6-Month Special"; no "Limited Time Offer" label). The $399 offer still in the page JSON-LD is a hidden "Pfizer" variant, not public.
// Nov 28, 2026 (ET, ~1 AM): re-read, unchanged: Basic $159, 6-Month Special $599, $99.50 reconditioning, $79 return shipping.
// Nov 27, 2026 (ET, ~1 AM): re-read, unchanged: Basic $159, 6-Month Special $599 (no compare-at), $99.50 reconditioning, $79 return shipping.
export const SNOO_RENTAL = {
  checked: '2026-11-28',
  basicMonthly: 159,
  specialList: 599,
  specialNow: 599, // $399 limited-time offer through at least Nov 12, 2026; back to $599 on Nov 26, 2026
  reconditioning: 99.5,
  returnShipping: 79, // contiguous 48 states
  bf2025Pct: 30,
};

// Keep the Happiest Baby brand summary and its FAQ/structured data consistent when the Holiday Sale ends.
if (hbHolidayEnded) {
  const hb = BRAND_COPY['Happiest Baby'];
  const current = productViews.find((p) => p.slug === 'happiest-baby-snoo')?.rows.find((r) => r.retailer === 'brand');
  const price = current?.latest && !current.stale ? current.latest.price : null;
  hb.description = price != null
    ? "SNOO is " + fmtMoney(price) + " at Happiest Baby. Its Dec 15–31, 2026 (PST) Holiday Sale ended at 2:59 a.m. ET on Jan 1, 2027."
    : "SNOO price history and sale timing. Happiest Baby's Dec 15–31, 2026 (PST) Holiday Sale ended at 2:59 a.m. ET on Jan 1, 2027.";
  const point = hb.answer.points[0];
  point.text = point.text.replace('Yes, right now.', 'That Holiday Sale has ended (at 2:59 a.m. ET on January 1, 2027).');
  point.text = point.text.replace('Holiday Sale page says the offer is valid', 'Holiday Sale page said the offer was valid');
}
