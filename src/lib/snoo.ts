// SNOO "Black Friday" and "cost / rent vs buy" content for /sleep/happiest-baby-snoo.
// Rental terms are constants read on happiestbaby.com (see SNOO_RENTAL); the buy price comes from our daily snapshots.
// Every derived number below is plain arithmetic on those, and the page labels it as our math.
import { fmtMoney, fmtDate, blackFriday, type ProductView } from './data';
import { SNOO_RENTAL as R } from '../config/seo-copy';

export function snooFacts(p: ProductView) {
  const brandRow = p.rows.find((r) => r.retailer === 'brand');
  const buy = brandRow?.latest?.price ?? null;
  const fees = R.reconditioning + R.returnShipping;
  const basic6 = 6 * R.basicMonthly + fees;
  const special6 = R.specialNow + fees;
  const special6List = R.specialList + fees;
  const pctOff = (n: number) => Math.round(n * (1 - R.bf2025Pct / 100) * 100) / 100;
  const ifRepeat = buy ? pctOff(buy) : null;
  const bf2025 = p.knownSales.find((k) => /black friday 2025/i.test(k.event)) ?? null;
  // Months of Basic rental that cost the same as buying (ignores resale, tax and the free app months).
  const breakEven = (price: number) => (price - fees) / R.basicMonthly;
  const others = p.rows.filter((r) => r.retailer !== 'brand' && r.latest);
  const bf = blackFriday();
  return { buy, fees, basic6, special6, special6List, ifRepeat, bf2025, breakEven, others, bf };
}

export function snooFaqs(p: ProductView) {
  const f = snooFacts(p);
  const buy = f.buy ? fmtMoney(f.buy) : null;
  const bfDate = f.bf.status.state === 'upcoming' && f.bf.status.occurrence ? fmtDate(f.bf.status.occurrence.start) : null;
  return [
    { q: 'Does SNOO go on sale for Black Friday?', a: `It has two years running. Happiest Baby took 30% off SNOO, new and pre-owned, for Black Friday 2024 and 2025; the 2025 sale was live by Nov 18 and ran through Dec 1. Nothing has been announced for 2026${bfDate ? ` (Black Friday is ${bfDate})` : ''}. Happiest Baby's Black Friday Early Access page${buy ? ` still lists SNOO at ${buy}` : ''} as of ${fmtDate(R.checked)}.` },
    { q: 'How much does a SNOO cost?', a: `${buy ? `${buy} new from Happiest Baby (checked ${fmtDate(R.checked)}).` : 'Check Happiest Baby for the current price.'} The Black Friday 2025 sale price was about $1,186.50, 30% off the $1,695 price at the time. Happiest Baby says purchases come with 9 months of the SNOO Premium app.` },
    { q: 'How much does it cost to rent a SNOO?', a: `From $${R.basicMonthly} a month, plus a ${fmtMoney(R.reconditioning)} reconditioning fee and $${R.returnShipping} return shipping (contiguous US), with a 1-month minimum. Happiest Baby also lists a 6-Month Special at $${R.specialList}, shown as $${R.specialNow} as a limited-time offer on ${fmtDate(R.checked)}; monthly fees start after month 6.` },
    { q: 'Is it cheaper to rent or buy a SNOO?', a: `For six months, renting costs less on paper: by our math ${fmtMoney(f.basic6)} on the monthly plan or ${fmtMoney(f.special6)} on the 6-Month Special at $${R.specialNow} (both including the fees), versus ${buy ?? 'the full price'} to buy. Buying makes more sense if you'd use it much longer, plan to resell, or catch a Black Friday price. Our math ignores tax and resale value.` },
  ];
}
