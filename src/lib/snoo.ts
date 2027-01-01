// SNOO "Black Friday" and "cost / rent vs buy" content for /sleep/happiest-baby-snoo.
// Rental terms are constants read on happiestbaby.com (see SNOO_RENTAL); the buy price comes from our daily snapshots.
// The Nov 8 product-page reading is SNOO_PRICE_ON_CHECK and is not replaced by that snapshot.
// Every derived number below is plain arithmetic on those, and the page labels it as our math.
import { fmtMoney, fmtDate, blackFriday, hbHolidayEnded, type ProductView } from './data';
import { SNOO_RENTAL as R, SNOO_PRICE_CHECKED, SNOO_PRICE_ON_CHECK, SNOO_SALE_VERIFIED, SNOO_SALE_PRICE, SNOO_SALE_COMPARE_AT } from '../config/seo-copy';

export function snooFacts(p: ProductView) {
  const brandRow = p.rows.find((r) => r.retailer === 'brand');
  const buy = brandRow?.latest?.price ?? null;
  const fees = R.reconditioning + R.returnShipping;
  const basic6 = 6 * R.basicMonthly + fees;
  const special6 = R.specialNow + fees;
  const special6List = R.specialList + fees;
  const pctOff = (n: number) => Math.round(n * (1 - R.bf2025Pct / 100) * 100) / 100;
  // 30% off the regular list price, not off a sale price that is already marked down.
  const repeatBase = buy != null ? Math.max(buy, SNOO_SALE_COMPARE_AT) : null;
  const ifRepeat = repeatBase ? pctOff(repeatBase) : null;
  const bf2025 = p.knownSales.find((k) => /black friday 2025/i.test(k.event)) ?? null;
  // Months of Basic rental that cost the same as buying (ignores resale, tax and the free app months).
  const breakEven = (price: number) => (price - fees) / R.basicMonthly;
  const others = p.rows.filter((r) => r.retailer !== 'brand' && r.latest);
  const bf = blackFriday();
  const buyChecked = brandRow?.latest?.date ?? null;
  // Fixed Nov 8 observation, then the snapshot with its own date. Shared by the guide and the FAQ JSON-LD.
  const listedOnCheck = `On ${fmtDate(SNOO_PRICE_CHECKED)}, Happiest Baby's product page listed SNOO at ${fmtMoney(SNOO_PRICE_ON_CHECK)} with no compare-at price.`;
  const snapshotPrice = buy != null
    ? `Our daily price check last recorded ${fmtMoney(buy)} on ${buyChecked ? fmtDate(buyChecked) : 'the latest snapshot'}.`
    : null;
  return { buy, buyChecked, repeatBase, fees, basic6, special6, special6List, ifRepeat, bf2025, breakEven, others, bf, listedOnCheck, snapshotPrice };
}

export function snooFaqs(p: ProductView) {
  const f = snooFacts(p);
  const buy = f.buy ? fmtMoney(f.buy) : null;
  const bfDate = f.bf.status.state === 'upcoming' && f.bf.status.occurrence ? fmtDate(f.bf.status.occurrence.start) : null;
  return [
    { q: 'Does SNOO go on sale for Black Friday?', a: `The bassinet did, in 2024 and 2025. Happiest Baby took 30% off SNOO, new and pre-owned; Forbes saw the 2025 sale live by November 18 and running through December 1, and says it matched 2024. For 2026, Happiest Baby's Black Friday Sale page stated an offer from 12:00 a.m. PST on November 9, 2026 (3:00 a.m. ET) through 11:59 p.m. PST on November 29, 2026 (2:59 a.m. ET on November 30), only on happiestbaby.com for US delivery, on select products as marked. Sale page reviewed ${fmtDate(SNOO_SALE_VERIFIED)}: the new SNOO showed ${fmtMoney(SNOO_SALE_COMPARE_AT)} struck through and ${fmtMoney(SNOO_SALE_PRICE)}, which is 30% off and matches 2024 and 2025. When we checked November 10 through November 26, it was 25% off ($1,496.25). On December 7, 2026, Happiest Baby's SNOO product page was back to $1,995 with no compare-at price, so the 30% off has ended. Happiest Baby's Holiday Sale, valid from 12:00 a.m. PST on December 15, 2026 to 11:59 p.m. PST on December 31, 2026 per its Holiday Sale page, ${hbHolidayEnded ? 'had' : 'has'} the new SNOO at $1,396.50 again (30% off $1,995), checked December 16, 2026.${hbHolidayEnded ? ' That Holiday Sale ended at 2:59 a.m. ET on January 1, 2027.' : ''}${bfDate ? ` Black Friday itself is ${bfDate}.` : ''}` },
    { q: 'How much does a SNOO cost?', a: `${f.snapshotPrice ? `${buy} new from Happiest Baby. ${f.snapshotPrice} ` : 'Check Happiest Baby for the current price. '}${f.listedOnCheck} The Black Friday 2025 sale price was about $1,186.50, 30% off the $1,695 price at the time. Happiest Baby says purchases come with 9 months of the SNOO Premium app. Rental fees on this page were checked ${fmtDate(R.checked)}, a different date from the product-page price check and from the sale-page review.` },
    { q: 'How much does it cost to rent a SNOO?', a: `From $${R.basicMonthly} a month, plus a ${fmtMoney(R.reconditioning)} reconditioning fee and $${R.returnShipping} return shipping (contiguous US), with a 1-month minimum. Happiest Baby also lists a 6-Month Special at $${R.specialList}${R.specialNow < R.specialList ? `, shown as $${R.specialNow} as a limited-time offer on ${fmtDate(R.checked)}` : ` up front (checked ${fmtDate(R.checked)}; it was $399 as a limited-time offer when we checked November 12, 2026)`}; monthly fees start after month 6.` },
    { q: 'Is it cheaper to rent or buy a SNOO?', a: `For six months, renting costs less on paper: by our math ${fmtMoney(f.basic6)} on the monthly plan or ${fmtMoney(f.special6)} on the 6-Month Special at $${R.specialNow} (both including the fees), versus ${buy ?? 'the full price'} to buy. Buying makes more sense if you'd use it much longer, plan to resell, or catch a Black Friday price. Our math ignores tax and resale value.` },
  ];
}
