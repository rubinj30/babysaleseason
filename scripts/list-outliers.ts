// Prints every price reading the outlier filter (src/lib/outliers.ts) ignores, with that product's median,
// so a human can sanity-check the list. Usage: npx tsx scripts/list-outliers.ts
import { productViews, fmtMoney } from '../src/lib/data';
import { medianPrice, OUTLIER_RULE } from '../src/lib/outliers';

let n = 0;
for (const p of productViews) {
  if (!p.ignored.length) continue;
  const med = medianPrice([...p.history, ...p.ignored])!;
  for (const s of p.ignored) {
    n++;
    console.log(`${p.slug.padEnd(36)} ${s.retailer.padEnd(10)} ${s.ts}  ${fmtMoney(s.price).padStart(10)}  median ${fmtMoney(med)} (${Math.round((s.price / med) * 100)}%)  lowest kept ${fmtMoney(p.lowestSeen?.price)}`);
  }
}
console.log(`\n${n} reading(s) ignored (rule: below ${OUTLIER_RULE.belowMedian * 100}% of the product's median and not seen again within ${OUTLIER_RULE.confirmWithin * 100}% on another refresh run).`);
