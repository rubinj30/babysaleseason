// Outlier filter for price readings. Plain TypeScript with erasable types only and no imports, so both the
// site's data layer (src/lib/data.ts) and the plain-Node price checker (scripts/refresh-prices.mjs) can use it.
//
// Why: on Nov 2, 2026 the checker read $105 for the Stokke Tripp Trapp ($349) because it picked up the
// Tripp Trapp Baby Set's price from the same Stokke page. History is never rewritten, so instead of deleting
// that line we ignore readings like it when computing the current, lowest and historical prices and verdicts.
//
// Rule: a reading is ignored when BOTH
//   1. it is below OUTLIER_RULE.belowMedian (50%) of the median of all of that product's readings, AND
//   2. no other refresh run (different timestamp, any retailer) saw the same price (within 2%) WITHOUT the same
//      retailer reporting a normal (not suspiciously low) price in between. A sale holds its price on consecutive
//      runs; a mis-read that flips back and forth does not confirm itself (Nov 4, 2026: the $105 Baby Set price
//      came back on the Tripp Trapp page after normal $349 readings on Nov 2 and Nov 3).
// A real sale shows up again on the next refresh; a mis-read is a one-off. Products with fewer than 3
// readings are never filtered (too little history to know what's normal).
// Real deep sales still count: Stokke Nomi $184.50 (50% off its $369 list) is ~86% of its median, Miku Pro
// $100 is ~77%, Cybex Aton G Swivel $299.97 at Albee is ~60% and was seen on 14 runs.

export const OUTLIER_RULE = { belowMedian: 0.5, confirmWithin: 0.02, minReadings: 3 };

export type PriceReading = { ts: string; retailer: string; price: number };

export function medianPrice(xs: { price: number }[]): number | null {
  if (!xs.length) return null;
  const b = xs.map((x) => x.price).sort((a, c) => a - c);
  const n = b.length;
  return n % 2 ? b[(n - 1) / 2] : (b[n / 2 - 1] + b[n / 2]) / 2;
}

// Far below the product's median? (Used alone by the price checker to warn about a new reading.)
export function isSuspiciouslyLow(price: number, median: number | null): boolean {
  return median != null && price < median * OUTLIER_RULE.belowMedian;
}

// Readings of ONE product that should be ignored. Returns the same objects that were passed in.
export function findOutliers<T extends PriceReading>(readings: T[]): Set<T> {
  const out = new Set<T>();
  if (readings.length < OUTLIER_RULE.minReadings) return out;
  const median = medianPrice(readings);
  for (const r of readings) {
    if (!isSuspiciouslyLow(r.price, median)) continue;
    const confirmed = readings.some((o) => {
      if (o === r || o.ts === r.ts || Math.abs(o.price - r.price) > r.price * OUTLIER_RULE.confirmWithin) return false;
      const [lo, hi] = o.ts < r.ts ? [o.ts, r.ts] : [r.ts, o.ts];
      return !readings.some((m) => m.retailer === r.retailer && m.ts > lo && m.ts < hi && !isSuspiciouslyLow(m.price, median));
    });
    if (!confirmed) out.add(r);
  }
  return out;
}
