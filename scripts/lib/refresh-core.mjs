// Pure core of the nightly price refresh (scripts/refresh-prices.mjs does the network and file I/O around it).
// No fetching, no fs, no clock: callers pass products, results, past snapshots and `now`, so it's testable
// with in-memory data (scripts/tests/refresh-core.test.ts).
import { medianPrice, isSuspiciouslyLow, OUTLIER_RULE } from '../../src/lib/outliers.ts';

// amazon/target: no legitimate public structured price without API access
export const COLLECTABLE = new Set(['brand', 'albee', 'macrobaby']);

// One job per collectable retailer listing, optionally limited to some product slugs / retailers.
/** @param {{ slug: string, retailers: { retailer: string, url: string }[] }[]} products
 *  @param {{ only?: Set<string> | null, onlyRetailer?: Set<string> | null }} [opts] */
export function planJobs(products, { only = null, onlyRetailer = null } = {}) {
  const jobs = [];
  for (const p of products) {
    if (only && !only.has(p.slug)) continue;
    for (const r of p.retailers) if (COLLECTABLE.has(r.retailer) && (!onlyRetailer || onlyRetailer.has(r.retailer))) jobs.push({ product: p.slug, retailer: r.retailer, url: r.url });
  }
  return jobs;
}

// Transient failures (5xx, timeout) get one retry; blocks (403), 404s and parse failures don't.
export const shouldRetry = (res) => !res.ok && /http-5\d\d|timeout/.test(res.error || '');

// Successful reads -> snapshot rows, in the exact shape appended to data/price-snapshots.jsonl.
export function toSnapshots(results, now) {
  const date = now.toISOString().slice(0, 10);
  return results.filter((r) => r.res.ok).map((r) => ({
    date,
    ts: now.toISOString(),
    product: r.product,
    retailer: r.retailer,
    price: r.res.price,
    priceHigh: r.res.priceHigh ?? null, // highest in-stock variant (colors can be priced differently)
    listPrice: r.res.listPrice ?? null, // retailer's own "original/regular" price label, if shown (informational)
    availability: r.res.availability ?? null,
    method: r.res.method,
    url: r.url,
  }));
}

// Suspicious new readings: far below the product's median so far (same rule the site uses to ignore one-off
// mis-reads, see src/lib/outliers.ts). Keyed "product|retailer".
export function findSuspects(snaps, past, products) {
  const suspects = new Map();
  for (const s of snaps) {
    const listed = new Set(products.find((p) => p.slug === s.product)?.retailers.map((r) => r.retailer) ?? []);
    const prior = past.filter((x) => x.product === s.product && listed.has(x.retailer));
    const median = prior.length >= OUTLIER_RULE.minReadings ? medianPrice(prior) : null;
    if (isSuspiciouslyLow(s.price, median)) suspects.set(`${s.product}|${s.retailer}`, { price: s.price, median });
  }
  return suspects;
}

// data/refresh-status.json after this run: last attempt/result per listing, lastSuccess carried over on failure.
// Returns a new object; listings not attempted this run are kept as they were.
export function mergeStatus(status, results, suspects, now) {
  const out = { ...status };
  for (const r of results) {
    const key = `${r.product}|${r.retailer}`;
    out[key] = { lastAttempt: now.toISOString(), ok: r.res.ok, error: r.res.ok ? null : r.res.error, lastSuccess: r.res.ok ? now.toISOString() : status[key]?.lastSuccess ?? null, ...(suspects.has(key) ? { suspectLow: suspects.get(key) } : {}) };
  }
  return out;
}
