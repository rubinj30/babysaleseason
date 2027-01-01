// FAQs carried over from the retired "When does [brand] go on sale?" pages (/when-does-stokke-go-on-sale,
// /when-does-snoo-go-on-sale, /when-does-uppababy-go-on-sale). On Nov 22, 2026 those pages were merged into
// their brand pages and 301'd there (public/_redirects). These are the answers the brand pages didn't already give.
// Copy is limited to data/brands.json, data/sale-events.json, official announcements in seo-copy, and our dated
// snapshots. Gaps are stated as unknown; nothing here invents a past sale date or percentage.
import { SNOO_SALE_PRICE, SNOO_SALE_COMPARE_AT, SNOO_SALE_VERIFIED } from '../config/seo-copy';
import { fmtDate, fmtMoney, hbHolidayEnded } from './data';

export type SearchFaq = { q: string; a: string };

const snooChecked = fmtDate(SNOO_SALE_VERIFIED);

export const BRAND_EXTRA_FAQS: Record<string, SearchFaq[]> = {
  Stokke: [
    {
      q: 'How much does Stokke go on sale for?',
      a: 'The discounts we have verified: up to 30% off sitewide in Cyber Week 2025 (through December 8, 2025), and up to 20% off in the October 2026 site sale that ended October 23 (Tripp Trapp was $295.90, list $349, when we checked October 17, 2026). For the 2026 Black Friday and holiday sale (announced for November 19 through December 8; sale prices stayed up through December 18), Stokke announced starting-at and up-to percentages. That sale has ended, so check the live price on each product page.',
    },
  ],
  'Happiest Baby': [
    {
      q: 'Did the SNOO go on sale in 2026?',
      a: `Yes. ${hbHolidayEnded ? 'That Holiday Sale ended at 2:59 a.m. ET on January 1, 2027. ' : ''}Happiest Baby's Holiday Sale (December 15 to December 31, 2026, PST, per its Holiday Sale page) ${hbHolidayEnded ? 'had' : 'has'} the new SNOO at $1,396.50, down from $1,995 (30% off), and Certified Pre-Loved SNOO at $837, down from $1,395 (40% off), when we checked on December 16, 2026. Earlier, Happiest Baby marked the new SNOO down to ${fmtMoney(SNOO_SALE_PRICE)} from ${fmtMoney(SNOO_SALE_COMPARE_AT)} (30% off) in its November 9–29, 2026 (PST) Black Friday Sale, when we checked on ${snooChecked}. Certified Pre-Loved SNOO was $976.50, down from $1,395. That matches the 30% of 2024 and 2025. Earlier in the sale (our checks November 10–26) it was 25% off: $1,496.25 new, $1,046.25 Pre-Loved. On November 8, before the sale started, the new SNOO was $1,995 with no marked discount.`,
    },
  ],
  UPPAbaby: [
    {
      q: 'How much does UPPAbaby go on sale for?',
      a: 'The discounts we have verified have been about 20%: retailers at Black Friday 2025, Jake-color products when UPPAbaby retired Jake on May 13, 2026, and the Greyson collection for Black Friday 2026 (from November 23; Car and Driver reports through November 30). UPPAbaby also cut list prices on September 12, 2025 (for example the Vista V3 went from $1,199.99 to $999.99), so older "deals" quoted against the old list prices overstate the savings. 20% off the current $999.99 Vista V3 list is about $800.',
    },
  ],
};

export const brandExtraFaqs = (brand: string) => BRAND_EXTRA_FAQS[brand] ?? [];
