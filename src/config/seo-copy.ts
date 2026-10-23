// Seasonal SEO copy in one place. After Cyber Monday (Nov 30, 2026), switch SEASONAL_TITLE_SUFFIX to
// 'sale price' and SEASONAL_DESC_PHRASE to 'the next sale'. Every product title and description follows.
import type { Source } from '../lib/data';

export const SEASONAL_TITLE_SUFFIX = 'Black Friday 2026 price';
export const SEASONAL_DESC_PHRASE = 'Black Friday 2026';

// "[Product] price history & Black Friday 2026 price", trimmed gracefully for long names (~65 chars max).
export function productTitle(name: string, max = 65) {
  const options = [
    `${name} price history & ${SEASONAL_TITLE_SUFFIX}`,
    `${name} ${SEASONAL_TITLE_SUFFIX} & history`,
    `${name} ${SEASONAL_TITLE_SUFFIX}`,
  ];
  return options.find((t) => t.length <= max) ?? options[options.length - 1];
}

// Date shown as "Last updated" on hand-written editorial sections below. Bump it when you edit the copy.
export const EDITORIAL_UPDATED = '2026-10-23';

export type Editorial = { heading: string; points: { text: string; sources?: Source[] }[] };

const SRC = {
  parentsUppa: { title: 'Parents: UPPAbaby\'s rare Black Friday sale (2025)', url: 'https://www.parents.com/uppababy-black-friday-cyber-monday-sale-2025-11845707' },
  uppaJake: { title: 'UPPAbaby Canada: Jake Sale (20% off select Jake products)', url: 'https://uppababy.ca/jake-sale/' },
  uppaPriceCut: { title: 'UPPAbaby: Our same premium baby gear, now at lower prices (Sept 12, 2025)', url: 'https://uppababy.com/blog/our-same-premium-baby-gear-now-at-lower-prices/' },
  bumpCyber: { title: 'The Bump: Cyber Week baby deals 2025', url: 'https://www.thebump.com/a/best-black-friday-cyber-monday-baby-deals' },
  nordAnniv: { title: 'Nordstrom via PR Newswire: Anniversary Sale July 18 – Aug 9, 2026', url: 'https://www.prnewswire.com/news-releases/youre-invited-to-the-party-of-the-year-the-nordstrom-anniversary-sale-302818511.html' },
  sheknowsSnoo: { title: 'SheKnows: SNOO Black Friday 2025', url: 'https://www.sheknows.com/parenting/articles/2895257/snoo-sale/' },
  shompCybex: { title: 'Shomp: Cybex Black Friday sale history (2025)', url: 'https://shomp.com/cybex/sales-history/black-friday' },
  cybexBf: { title: 'Cybex US: Black Friday deals', url: 'https://www.cybex-online.com/en/us/black-friday-deals-sales.html' },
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
    description: 'Yes, but through retailers, not Nuna. Cyber Week 2025 had 30% off the PIPA urbn + MIXX next at Nordstrom. Today\'s Nuna prices and Black Friday 2026 dates.',
    answer: {
      heading: 'Does Nuna go on sale?',
      points: [
        { text: 'Yes, but not often, and not from Nuna. Nuna doesn\'t sell direct in the US, so any discount comes from a retailer.' },
        { text: 'The biggest one we\'ve verified: 30% off the PIPA urbn + MIXX next travel system at Nordstrom during Cyber Week 2025.', sources: [SRC.bumpCyber] },
        { text: 'Nordstrom carries Nuna, so its Anniversary Sale (July 18 – Aug 9 in 2026) is worth a look. We haven\'t verified which Nuna items were in it.', sources: [SRC.nordAnniv] },
      ],
    },
  },
  'Happiest Baby': {
    title: 'SNOO Black Friday 2026: will it be 30% off again? Price history',
    h1: 'SNOO Black Friday 2026: will it be 30% off again?',
    description: 'SNOO was 30% off for Black Friday 2025, about $1,186. Happiest Baby now lists it at $1,995. What that means for Black Friday 2026, with price history.',
    answer: {
      heading: 'Will SNOO be 30% off again?',
      points: [
        { text: 'Last year it was. For Black Friday 2025, Happiest Baby took 30% off SNOO, from about $1,695 to about $1,186, and the same discount showed up on Amazon.', sources: [SRC.sheknowsSnoo] },
        { text: 'Nobody has announced a 2026 deal yet. 2025 is the only SNOO Black Friday we\'ve verified, so treat 30% as the price to beat, not a promise.' },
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
};
