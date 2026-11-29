// The verdict rule, in one place. It's shown on every product page (see VERDICT_RULES) so readers can check our work.
export type Verdict = { label: 'Good price' | 'Fair' | 'Wait' | 'Too early to call'; tone: 'good' | 'fair' | 'wait' | 'neutral'; reason: string; basis: 'history' | 'msrp' | 'none' };

export const RULE = {
  minDaysForHistory: 30, // below this, our own history is too short to be the yardstick
  goodWithinPct: 0.03, // within 3% of the lowest price we know of -> Good price
  fairWithinPct: 0.12, // within 12% -> Fair, otherwise Wait
  msrpGoodPct: 0.15, // early days: 15%+ below MSRP -> Good price
  msrpFairPct: 0.05, // 5–15% below MSRP -> Fair
  bigSaleWindowDays: 60, // full price with Black Friday this close -> Wait
};

export const VERDICT_RULES = [
  `Once we have ${RULE.minDaysForHistory}+ days of history, or a verified past sale price: within ${RULE.goodWithinPct * 100}% of the lowest price we know of = Good price. Within ${RULE.fairWithinPct * 100}% = Fair. More than that = Wait.`,
  `If a verified past sale was against a different list price, we apply that sale's discount to today's list instead of using the old dollar price.`,
  `Before that, we compare to MSRP: ${RULE.msrpGoodPct * 100}%+ off = Good price. ${RULE.msrpFairPct * 100}–${RULE.msrpGoodPct * 100}% off = Fair. Less than ${RULE.msrpFairPct * 100}% off = Wait if Black Friday is within ${RULE.bigSaleWindowDays} days, otherwise Fair.`,
  `No verified MSRP and no history yet = Too early to call. We never guess.`,
];

const pct = (x: number) => `${Math.round(x * 100)}%`;

// When a past sale was against a documented list price that differs from today's MSRP,
// compare against that sale's discount applied to today's list. 30% off a $1,695 SNOO
// in 2025 is $1,186.50; the comparable floor on today's $1,995 list is $1,396.50.
export function comparableKnownSale(price: number, listPrice: number | null | undefined, msrp: number | null): { ref: number; adjusted: boolean } {
  if (listPrice != null && listPrice > 0 && msrp != null && Math.abs(msrp - listPrice) / listPrice > 0.005) {
    return { ref: price * (msrp / listPrice), adjusted: true };
  }
  return { ref: price, adjusted: false };
}

// 0 days means Black Friday week is live right now, so never print "0 days away".
function bfWhen(n: number): string { return n <= 0 ? 'Black Friday sales are on now' : `Black Friday is ${n} day${n === 1 ? '' : 's'} away`; }

export function computeVerdict(i: { best: number | null; lowestSeen: number | null; knownSale: number | null; knownSaleAdjusted?: boolean; msrp: number | null; daysTracked: number; nextBigSale: number | null; brandRange?: [number, number] | null }): Verdict {
  const { best, msrp } = i;
  if (best == null) return { label: 'Too early to call', tone: 'neutral', reason: 'We could not verify a current price yet.', basis: 'none' };
  // A past "sale" price that is now the brand's everyday price (within 3% of MSRP) is no longer a sale, so ignore it.
  const knownSale = i.knownSale != null && msrp != null && i.knownSale >= msrp * 0.97 ? null : i.knownSale;
  const refs = [knownSale, i.daysTracked >= RULE.minDaysForHistory ? i.lowestSeen : null].filter((x): x is number => x != null);
  if (refs.length) {
    const ref = Math.min(...refs);
    const over = (best - ref) / ref;
    const usedKnown = knownSale != null && ref === knownSale;
    const what = usedKnown
      ? (i.knownSaleAdjusted ? 'the best verified past sale, adjusted for the list-price change since then' : 'the best verified past sale price')
      : 'the lowest price we have seen';
    if (over <= RULE.goodWithinPct) return { label: 'Good price', tone: 'good', reason: `Today's best price is ${over <= 0 ? 'at or below' : 'within ' + pct(over) + ' of'} ${what}.`, basis: 'history' };
    if (over <= RULE.fairWithinPct) return { label: 'Fair', tone: 'fair', reason: `Today's best price is ${pct(over)} above ${what}.`, basis: 'history' };
    return { label: 'Wait', tone: 'wait', reason: `Today's best price is ${pct(over)} above ${what}.${i.nextBigSale != null && i.nextBigSale <= RULE.bigSaleWindowDays ? ` ${bfWhen(i.nextBigSale)}.` : ''}`, basis: 'history' };
  }
  if (msrp != null) {
    const off = (msrp - best) / msrp;
    if (off >= RULE.msrpGoodPct) return { label: 'Good price', tone: 'good', reason: `${pct(off)} below MSRP.`, basis: 'msrp' };
    if (off >= RULE.msrpFairPct) return { label: 'Fair', tone: 'fair', reason: `${pct(off)} below MSRP. Decent, but not a standout.`, basis: 'msrp' };
    if (i.nextBigSale != null && i.nextBigSale <= RULE.bigSaleWindowDays && i.nextBigSale >= 0)
      return { label: 'Wait', tone: 'wait', reason: `${off > 0.005 ? 'Only ' + pct(off) + ' below MSRP' : 'Full price'}, and ${bfWhen(i.nextBigSale)}.`, basis: 'msrp' };
    return { label: 'Fair', tone: 'fair', reason: `${off > 0.005 ? pct(off) + ' below MSRP' : 'Full price'}. No big sale is coming up soon.`, basis: 'msrp' };
  }
  if (i.brandRange) return { label: 'Too early to call', tone: 'neutral', reason: `The brand's own price varies by color or version ($${i.brandRange[0].toLocaleString('en-US')}–$${i.brandRange[1].toLocaleString('en-US')}), so there's no single MSRP to compare to. We'll call it once we have ${RULE.minDaysForHistory} days of history.`, basis: 'none' };
  return { label: 'Too early to call', tone: 'neutral', reason: `We have no verified MSRP and not enough price history yet. Check back after ${RULE.minDaysForHistory} days of tracking.`, basis: 'none' };
}
