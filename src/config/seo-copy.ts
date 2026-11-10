// Seasonal SEO copy in one place. After Cyber Monday (Nov 30, 2026), switch SEASONAL_TITLE_SUFFIX to
// 'next sale date' and SEASONAL_DESC_PHRASE to 'the next sale'. Every product title and description follows.
import type { Source } from '../lib/data';

export const SEASONAL_TITLE_SUFFIX = 'Black Friday 2026';
export const SEASONAL_DESC_PHRASE = 'Black Friday 2026';

// "[Product] sale: price history & Black Friday 2026". People search "<product> sale", so it leads.
// Trimmed gracefully for long names (~60 chars preferred, 65 max).
export function productTitle(name: string, max = 65) {
  const options = [
    `${name} sale: price history & ${SEASONAL_TITLE_SUFFIX}`,
    `${name} sale: ${SEASONAL_TITLE_SUFFIX} & price history`,
    `${name} sale & ${SEASONAL_TITLE_SUFFIX} price`,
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
// Happiest Baby's own clocks are quoted in PST, as written on its pages, and are not converted.
export const SALE_ANNOUNCEMENTS_REVIEWED = '2026-11-10';
// Nov 10, 2026 (ET) re-review: Happiest Baby's Black Friday Sale page and SNOO product page now mark SNOO down.
// SNOO_SALE_* is that observation; it is editorial and separate from the daily snapshot date.
export const SNOO_SALE_VERIFIED = '2026-11-10';
export const SNOO_SALE_PRICE = 1496.25;
export const SNOO_SALE_COMPARE_AT = 1995;

// SNOO product page read on Nov 8, 2026 (SNOO_PRICE_CHECKED): price 1995.00 USD, compareAtPrice null.
// SNOO_PRICE_ON_CHECK is that historical observation. It stays $1,995 even when the daily snapshot moves.
// Distinct from SNOO_RENTAL.checked (rental fees, Oct 30) and from the daily snapshot date.
export const SNOO_PRICE_CHECKED = '2026-11-08';
export const SNOO_PRICE_ON_CHECK = 1995;

export type Editorial = { heading: string; points: { text: string; sources?: Source[] }[] };

export const SRC = {
  parentsUppa: { title: 'Parents: UPPAbaby\'s rare Black Friday sale (2025)', url: 'https://www.parents.com/uppababy-black-friday-cyber-monday-sale-2025-11845707' },
  uppaJake: { title: 'UPPAbaby Canada: Jake Sale (20% off select Jake products)', url: 'https://uppababy.ca/jake-sale/' },
  uppaPriceCut: { title: 'UPPAbaby: Our same premium baby gear, now at lower prices (Sept 12, 2025)', url: 'https://uppababy.com/blog/our-same-premium-baby-gear-now-at-lower-prices/' },
  // Official Black Friday page. The visible copy says 20% off starting November 23 and features Greyson; it does not state a sale year. Do not treat the copyright line or a media filename as the sale year.
  uppaBf: { title: 'UPPAbaby: Black Friday', url: 'https://uppababy.com/black-friday-cyber-monday/' },
  bumpCyber: { title: 'The Bump: Cyber Week baby deals 2025', url: 'https://www.thebump.com/a/best-black-friday-cyber-monday-baby-deals' },
  nordAnniv: { title: 'Nordstrom via PR Newswire: Anniversary Sale July 18 – Aug 9, 2026', url: 'https://www.prnewswire.com/news-releases/youre-invited-to-the-party-of-the-year-the-nordstrom-anniversary-sale-302818511.html' },
  sheknowsSnoo: { title: 'SheKnows: SNOO Black Friday 2025', url: 'https://www.sheknows.com/parenting/articles/2895257/snoo-sale/' },
  shompCybex: { title: 'Shomp: Cybex Black Friday sale history (2025)', url: 'https://shomp.com/cybex/sales-history/black-friday' },
  cybexBf: { title: 'Cybex US: Black Friday deals', url: 'https://www.cybex-online.com/en/us/black-friday-deals-sales.html' },
  forbesSnoo: { title: 'Forbes: SNOO Black Friday sale, 30% off (Nov 18, 2025)', url: 'https://www.forbes.com/sites/forbes-personal-shopper/2025/11/18/snoo-black-friday-sale/' },
  hbSnoo: { title: 'Happiest Baby: SNOO Smart Sleeper (price and FAQ)', url: 'https://www.happiestbaby.com/products/snoo-smart-bassinet' },
  hbRental: { title: 'Happiest Baby: SNOO rental plans and fees', url: 'https://www.happiestbaby.com/products/snoo-rental' },
  hbBf: { title: 'Happiest Baby: Black Friday Sale', url: 'https://www.happiestbaby.com/collections/black-friday-sale' },
  hbEarly: { title: 'Happiest Baby: Black Friday Early Access VIP Sale', url: 'https://www.happiestbaby.com/collections/black-friday-early-access-sale' },
  nunaShop: { title: 'Nuna US shop', url: 'https://nunababy.com/usa/' },
  nunaShip: { title: 'Nuna: Shipping & Tax (Nuna Direct)', url: 'https://usasupport.nunababy.com/hc/en-us/articles/12836143482127-Shipping-Tax' },
  ravaLaunch: { title: 'PR Newswire: Nuna launches the RAVA next (Jan 7, 2026)', url: 'https://www.prnewswire.com/news-releases/nuna-expands-its-premium-car-seat-portfolio-with-the-launch-of-the-rava-next-convertible-car-seat-302655408.html' },
  babylistReg: { title: 'Babylist: Registry Completion Discount (brand exclusions)', url: 'https://www.babylist.com/registry-discount' },
  aapCar: { title: 'AAP (HealthyChildren.org): Car seats, information for families', url: 'https://www.healthychildren.org/English/safety-prevention/on-the-go/Pages/Car-Safety-Seats-Information-for-Families.aspx' },
} satisfies Record<string, Source>;

// Brand-page overrides (keyed by brand name in data/brands.json). Everything here is sourced or comes
// from our own price data at build time (the brand page appends the live "what we see now" facts).
export const BRAND_COPY: Record<string, { title: string; h1: string; description: string; answer: Editorial }> = {
  UPPAbaby: {
    title: 'UPPAbaby Black Friday 2026: dates, past deals & when it goes on sale',
    h1: 'UPPAbaby Black Friday 2026: dates, past deals & when it goes on sale',
    description: 'UPPAbaby rarely discounts. Past deals: about 20% off Vista V3 and Cruz V3 at Black Friday 2025, 20% off retired Jake colors in May 2026. Prices and dates.',
    answer: {
      heading: 'How UPPAbaby sales have gone',
      points: [
        { text: 'Black Friday is the main one. In 2025, retailers took about 20% off the Vista V3 and select Cruz V3 colors. Parents called it a "rare" sale.', sources: [SRC.parentsUppa] },
        { text: 'Retired colors get marked down. On May 13, 2026, UPPAbaby retired its Jake color and took 20% off select Jake products (Vista V3, Cruz V3, Minu V3, Minu Duo, Mesa V3, Aria V2, RumbleSeat V3, Bassinet V3) while supplies lasted. We verified this on UPPAbaby\'s Canadian site.', sources: [SRC.uppaJake] },
        { text: 'List prices came down in Sept 2025: Vista V3 $1,199.99 to $999.99, Cruz V3 $999.99 to $899.99, Minu V3 $549.99 to $499.99, Aria V2 $499.99 to $449.99, Rove $549.99 to $499.99.', sources: [SRC.uppaPriceCut] },
      ],
    },
  },
  Nuna: {
    title: 'Does Nuna go on sale? Black Friday 2026, Nordstrom & sale history',
    h1: 'Does Nuna go on sale? Black Friday 2026, Nordstrom & sale history',
    description: 'Nuna sells direct in the US and through authorized retailers. Cyber Week 2025: 30% off the PIPA urbn + MIXX next at Nordstrom. Today\'s prices and dates.',
    answer: {
      heading: 'Does Nuna go on sale?',
      points: [
        { text: 'Yes, but not often. Nuna sells in the US two ways: direct, and through authorized retailers. Its US shop links to a Shipping & Tax page that describes orders on Nuna Direct. That page says standard shipping is free except Alaska and Hawaii, where it is a flat $80, and that Nuna ships to all 50 states. It also says Nuna will not ship to US territories, international addresses, P.O. boxes, or APO/AE addresses. The shop has a separate authorized-dealer finder. We have not verified a Nuna Direct discount, current stock, or that a direct price is the lowest.', sources: [SRC.nunaShip, SRC.nunaShop] },
        { text: 'The biggest discount we\'ve verified was at a retailer, not on Nuna Direct: 30% off the PIPA urbn + MIXX next travel system at Nordstrom during Cyber Week 2025.', sources: [SRC.bumpCyber] },
        { text: 'Nordstrom carries Nuna, so its Anniversary Sale (July 18 – Aug 9 in 2026) is worth a look. We haven\'t verified which Nuna items were in it.', sources: [SRC.nordAnniv] },
      ],
    },
  },
  'Happiest Baby': {
    title: 'SNOO Black Friday 2026: will it be 30% off again? Price history',
    h1: 'SNOO Black Friday 2026: will it be 30% off again?',
    description: 'SNOO was 30% off for Black Friday 2024 and 2025. On November 10, 2026 Happiest Baby marked it $1,496.25, down from $1,995, in its Nov 9–29 (PST) sale.',
    answer: {
      heading: 'Will SNOO be 30% off again?',
      points: [
        { text: 'It was in 2024 and 2025. For Black Friday 2025, Happiest Baby took 30% off SNOO, new and pre-owned, from about $1,695 to about $1,186, and the same discount showed up on Amazon. Forbes saw that sale live by November 18, 2025, running through December 1, and says it matched the 2024 Black Friday offer. Both years are history. They are not a 2026 price.', sources: [SRC.sheknowsSnoo, SRC.forbesSnoo] },
        { text: 'For 2026, SNOO is marked down in Happiest Baby\'s Black Friday Sale. The sale page says the offer runs from 12:00 a.m. PST on November 9, 2026 through 11:59 p.m. PST on November 29, 2026, only on happiestbaby.com for delivery in the US, on select products as marked, while supplies last, and subject to change; it can\'t be combined with other promotions. Sale page reviewed November 10, 2026: the new SNOO Smart Sleeper Bassinet showed $1,995 struck through and $1,496.25 (25% off), Certified Pre-Loved SNOO $1,395 struck through and $1,046.25, and SNOO rental $159–$599 struck through and $159–$399. The SNOO product page the same day listed $1,496.25 with a $1,995 compare-at price. On November 8, before the sale started, SNOO was $1,995 with no struck-through price. That is less off than the 30% of 2024 and 2025.', sources: [SRC.hbBf] },
        { text: 'A separate Early Access VIP page says its offer, with code VIP, runs from 12:00 a.m. PST on November 6, 2026 through 11:59 p.m. PST on November 8, 2026, on the same site and delivery limits. On November 8 the new SNOO was $1,995 there too, with no struck-through price. No product card on that page showed a struck-through price. We did not test code VIP, so we are not calling any VIP-page item a verified discount.', sources: [SRC.hbEarly] },
      ],
    },
  },
  Cybex: {
    title: 'When does Cybex go on sale? Black Friday 2026 & sale history',
    h1: 'When does Cybex go on sale? Black Friday 2026 & sale history',
    description: 'Cybex runs a Black Friday sale on its own site (up to 40% off select car seats in 2025). Today\'s prices on the Cybex Callisto G 360, Cloud T, Aton G and Eos.',
    answer: {
      heading: 'When Cybex goes on sale',
      points: [
        { text: 'Black Friday. In 2025, Cybex\'s US site advertised up to 40% off select car seats, plus stroller discounts and gifts. The sale was seen from Nov 7 to Dec 1, 2025.', sources: [SRC.shompCybex] },
        { text: 'Cybex\'s own Black Friday page says the 2025 sale is over and points ahead to Black Friday 2026. No 2026 details yet.', sources: [SRC.cybexBf] },
      ],
    },
  },
  Step2: {
    title: 'When does Step2 go on sale? Black Friday history & 2026 dates',
    h1: 'When does Step2 go on sale?',
    description: "Step2 marks down select toys on step2.com during the year, and bigger cuts often show up at retailers around Black Friday. 2026 dates and today's prices.",
    answer: {
      heading: 'When Step2 goes on sale',
      points: [
        { text: "Step2's own Black Friday collection is titled Merry Moments Toy Sale. When we checked on November 10, 2026, that collection listed no products, so we have not verified a live 2026 Black Friday offer on step2.com.", sources: [{ title: 'Step2: Merry Moments Toy Sale', url: 'https://www.step2.com/collections/black-friday-sale' }] },
        { text: "In 2025, NJ.com reported that Amazon had the Step2 Up & Down Roller Coaster at $99, down from $139, for Black Friday, and that Step2's own Black Friday Sneak Peek price for it was $128, down from $160.", sources: [{ title: 'NJ.com: Step2 Up & Down Roller Coaster Black Friday 2025', url: 'https://www.nj.com/shopping-deals/2025/11/amazons-bestselling-kids-roller-coaster-is-under-100-for-the-first-time-ever.html' }] },
        { text: "Among the Step2 products we track, the Side-By-Side Push Around SUV was $199.99, with a $209.99 compare-at price, on step2.com on November 10, 2026. Other tracked items were at their regular listed prices that day.", sources: [{ title: 'Step2: Side-By-Side Push Around SUV', url: 'https://www.step2.com/products/side-by-side-push-around-suv' }] },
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
      { text: 'Our take: around $800 (20% off) is a good price, and it\'s where the last two real sales landed. Near $999.99 is full price. If you can wait, Black Friday is the likeliest time for 20% off again (not guaranteed), or use a 15% registry completion discount.' },
    ],
  },
  'nuna-rava-next': {
    heading: 'When does the Nuna RAVA next go on sale?',
    points: [
      { text: 'It\'s new: Nuna launched the RAVA next on Jan 7, 2026, replacing the RAVA, so there\'s no Black Friday history for this model yet.', sources: [SRC.ravaLaunch] },
      { text: 'Nuna also sells direct in the US. Discounts we\'ve verified came through retailers around Black Friday and Cyber Week. The biggest: 30% off the PIPA urbn + MIXX next travel system at Nordstrom in Cyber Week 2025. We haven\'t verified a RAVA next discount on Nuna Direct or at a retailer.', sources: [SRC.bumpCyber, SRC.nunaShip] },
      { text: 'Registry heads-up: Babylist\'s 15% completion discount excludes Nuna (checked Oct 30, 2026). Amazon and Target apply their own eligibility rules, so check the RAVA next qualifies before you count on 15% there.', sources: [SRC.babylistReg] },
      { text: 'Our take: a convertible seat is usually the second seat, needed around 9 to 12 months or when your baby nears the infant seat\'s limits (the AAP says to switch at those limits). If that\'s you, you have time to wait for Black Friday or a registry discount. If you plan to use it from birth, buy it in time to install before your due date.', sources: [SRC.aapCar] },
    ],
  },
};

// Product-page title/description overrides, keyed by product slug. Descriptions get today's best price at build time.
export const PRODUCT_META: Record<string, { title: string; description: (best: number | null) => string }> = {
  'happiest-baby-snoo': {
    title: 'SNOO Black Friday 2026 sale & cost: buy vs rent, price history',
    description: (best) => `SNOO costs ${best ? `$${best.toLocaleString('en-US')}` : '$1,995'} new at Happiest Baby or $159/month to rent (plus fees). 30% off in 2024 and 2025; 25% off in its Nov 9–29, 2026 sale.`,
  },
};

// SNOO buy-vs-rent terms, read on happiestbaby.com on Oct 30, 2026 (rental page and SNOO product FAQ).
export const SNOO_RENTAL = {
  checked: '2026-10-30',
  basicMonthly: 159,
  specialList: 599,
  specialNow: 399, // shown as a "Limited Time Offer" on Oct 30, 2026
  reconditioning: 99.5,
  returnShipping: 79, // contiguous 48 states
  bf2025Pct: 30,
};

