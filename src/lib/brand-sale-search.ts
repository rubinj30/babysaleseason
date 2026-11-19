// First-batch "When does [brand] go on sale?" search pages.
// Only brands we have enough sourced history for. Copy is limited to data/brands.json,
// data/sale-events.json, official announcements already in seo-copy, and our dated snapshots.
// Gaps are stated as unknown; nothing here invents a past sale date or percentage.
import { SRC, SNOO_SALE_PRICE, SNOO_SALE_COMPARE_AT, SNOO_SALE_VERIFIED, SNOO_SALE_START, SNOO_SALE_END } from '../config/seo-copy';
import { brandPages, brandPath, brandQuestionName, brandSlug } from './seo';
import { fmtDate, fmtMoney } from './data';

export type SearchFaq = { q: string; a: string };

export type BrandSaleSearchPage = {
  slug: string;
  brand: string;
  path: string;
  title: string;
  description: string;
  h1: string;
  faqs: SearchFaq[];
};

// UPPAbaby's official Black Friday page previews 20% off starting November 23 but does not state a year.
// Keep this wording aligned with the brand page: it is not a verified 2026 offer.
const UPPA_BF_PREVIEW =
  "UPPAbaby's official Black Friday page previews 20% off starting November 23, featuring Greyson products. The announcement does not state the year, so we have not verified it as a 2026 offer. Check UPPAbaby's announcement for current products and terms before planning a purchase. Announcement checked November 19, 2026.";

const snooChecked = fmtDate(SNOO_SALE_VERIFIED);

export const BRAND_SALE_SEARCH_PAGES: BrandSaleSearchPage[] = [
  {
    slug: 'stokke',
    brand: 'Stokke',
    path: '/when-does-stokke-go-on-sale',
    title: 'When Does Stokke Go on Sale? 2026 Dates & Verified Deals',
    description:
      'When does Stokke go on sale? The 2026 holiday sale is Nov 19–Dec 8, per Stokke. Verified past sales (up to 30% in 2025), announced discounts, and prices we track.',
    h1: 'When does Stokke go on sale?',
    faqs: [
      {
        q: 'When does Stokke go on sale?',
        a: 'Stokke runs sales on its own site during the year, plus a sitewide Cyber Week / holiday sale. For 2026, Stokke says its Black Friday and holiday sale runs November 19 to December 8. In 2025, Stokke had up to 30% off sitewide through December 8, 2025. A shorter "up to 20% off" sale on Stokke\'s US site ended October 23, 2026.',
      },
      {
        q: 'Does Stokke have a Black Friday sale in 2026?',
        a: 'Yes, per Stokke. It says the 2026 Black Friday and holiday sale runs Thursday, November 19 through Tuesday, December 8, with the Tripp Trapp starting at 20% off, the YOYO³ stroller up to 25% off (accessories up to 35%), Clikk and Nomi up to 20% off, and Sleepi Mini up to 10% off. Those percentages are Stokke\'s announcement, not prices from our daily tracker.',
      },
      {
        q: 'How much does Stokke go on sale for?',
        a: 'The discounts we have verified: up to 30% off sitewide in Cyber Week 2025 (through December 8, 2025), and up to 20% off in the October 2026 site sale that ended October 23 (Tripp Trapp was $295.90, list $349, when we checked October 17, 2026). For the 2026 holiday sale, Stokke has announced starting-at and up-to percentages. Treat those as the brand\'s announcement, and check the live price on each product page.',
      },
    ],
  },
  {
    slug: 'snoo',
    brand: 'Happiest Baby',
    path: '/when-does-snoo-go-on-sale',
    title: 'When Does the SNOO Go on Sale? 2026 Dates & Past Discounts',
    description:
      'When does the SNOO go on sale? It was 30% off for Black Friday 2024 and 2025. In 2026, Happiest Baby marked it 25% off ($1,496.25) in a Nov 9–29 sale.',
    h1: 'When does the SNOO go on sale?',
    faqs: [
      {
        q: 'When does the SNOO go on sale?',
        a: `The verified window is Black Friday / Cyber Week. SNOO was 30% off for Black Friday in 2024 and 2025. In 2026, Happiest Baby's Black Friday Sale page says the offer runs from 12:00 a.m. PST on November 9 through 11:59 p.m. PST on November 29, only on happiestbaby.com for US delivery, on select products as marked. Reviewed ${snooChecked}: the new SNOO was ${fmtMoney(SNOO_SALE_PRICE)}, down from ${fmtMoney(SNOO_SALE_COMPARE_AT)} (25% off).`,
      },
      {
        q: 'Is the SNOO on sale in 2026?',
        a: `Yes. Happiest Baby marked the new SNOO down to ${fmtMoney(SNOO_SALE_PRICE)} from ${fmtMoney(SNOO_SALE_COMPARE_AT)} (25% off) in its November 9–29, 2026 (PST) Black Friday Sale, when we checked on November 10, 2026. Certified Pre-Loved SNOO was $1,046.25, down from $1,395. That is less off than the 30% of 2024 and 2025. On November 8, before the sale started, the new SNOO was $1,995 with no marked discount.`,
      },
      {
        q: 'How much was the SNOO off for Black Friday in past years?',
        a: 'In 2024 and 2025, SNOO was 30% off, new and pre-owned. For Black Friday 2025, that brought it from about $1,695 to about $1,186, and the same discount showed up on Amazon. Forbes saw that sale live by November 18, 2025, running through December 1, and says it matched the 2024 Black Friday offer. Those years are history and are not a 2026 price.',
      },
    ],
  },
  {
    slug: 'uppababy',
    brand: 'UPPAbaby',
    path: '/when-does-uppababy-go-on-sale',
    title: 'When Does UPPAbaby Go on Sale? Rare Sales & 2026 Timing',
    description:
      'When does UPPAbaby go on sale? Rarely. Verified windows include about 20% off at Black Friday 2025 and 20% off retired Jake colors in May 2026.',
    h1: 'When does UPPAbaby go on sale?',
    faqs: [
      {
        q: 'When does UPPAbaby go on sale?',
        a: 'Rarely. Prices are usually the same everywhere. The verified windows are Black Friday (about 20% off the Vista V3 and select Cruz V3 colors at retailers in 2025, called a "rare" sale) and clearance of retired colors or the outgoing model after a new version launches (20% off select Jake products in May 2026). A 15% registry completion discount is often the most dependable way to get money off UPPAbaby.',
      },
      {
        q: 'Does UPPAbaby have a Black Friday sale?',
        a: `It has in the past: about 20% off the Vista V3 and select Cruz V3 colors at retailers in 2025. ${UPPA_BF_PREVIEW}`,
      },
      {
        q: 'How much does UPPAbaby go on sale for?',
        a: 'The discounts we have verified have been about 20%: retailers at Black Friday 2025, and Jake-color products when UPPAbaby retired Jake on May 13, 2026. UPPAbaby also cut list prices on September 12, 2025 (for example the Vista V3 went from $1,199.99 to $999.99), so older "deals" quoted against the old list prices overstate the savings. 20% off the current $999.99 Vista V3 list is about $800.',
      },
    ],
  },
];

export const brandSaleSearchPage = (brand: string) => BRAND_SALE_SEARCH_PAGES.find((p) => p.brand === brand) ?? null;
export const brandSaleSearchPath = (brand: string) => brandSaleSearchPage(brand)?.path ?? null;

export function brandSaleSearchProps(slug: string) {
  const page = BRAND_SALE_SEARCH_PAGES.find((p) => p.slug === slug);
  if (!page) return null;
  const hub = brandPages.find((b) => b.brand === page.brand);
  if (!hub) throw new Error(`No brand page data for ${page.brand}`);
  return { page, hub, questionName: brandQuestionName(page.brand), brandHref: brandPath(page.brand)!, brandSlug: brandSlug(page.brand) };
}

export { SRC, SNOO_SALE_START, SNOO_SALE_END, SNOO_SALE_VERIFIED, SNOO_SALE_PRICE, SNOO_SALE_COMPARE_AT };
