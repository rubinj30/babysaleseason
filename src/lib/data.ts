import fs from 'node:fs';
import path from 'node:path';
import productsJson from '../../data/products.json';
import retailersJson from '../../data/retailers.json';
import eventsJson from '../../data/sale-events.json';
import brandsJson from '../../data/brands.json';
import knownJson from '../../data/known-sale-prices.json';
import { computeVerdict, type Verdict } from './verdict';
import { findOutliers } from './outliers';

export type Source = { title: string; url: string };
export type Snapshot = {
  date: string; ts: string; product: string; retailer: string; price: number; priceHigh: number | null;
  listPrice: number | null; availability: string | null; method: string; url: string;
};
export type Product = {
  slug: string; name: string; brand: string; category: string; tagline: string;
  msrp: { amount: number; source: string; basis: string; verifiedOn: string } | null;
  note?: string;
  brandPriceRange?: { low: number; high: number; source: string; verifiedOn: string; note: string };
  retailers: { retailer: string; url: string }[];
};
export type KnownSale = { price: number; event: string; date: string; source: Source };
export type Occurrence = { start: string; end: string; label: string; announced?: boolean | string; note?: string; redeemUntil?: string; sources: Source[] };
export type SaleEvent = {
  id: string; name: string; retailer: string; kind: string; summary: string; occurrences: Occurrence[];
  typicalMonth?: string; babyGear?: string[]; tips?: string; extraSources?: Source[];
  details?: { who: string; what: string; source: Source }[];
  // Store's own shop link, rendered first; non-Amazon destinations pass through /go.
  shopLinks?: { store: string; url: string; label: string }[];
  // Optional secondary Amazon option (tagged search or registry), linked directly to Amazon.
  amazonLink?: { query?: string; registry?: boolean; label: string };
};

export const TODAY = process.env.TODAY || new Date().toISOString().slice(0, 10);
export const products = productsJson as Product[];
export const retailers = retailersJson as Record<string, { name: string; note: string }>;
export const events = eventsJson as SaleEvent[];
export const brands = brandsJson as Record<string, { pattern: string; windows: { when: string; detail: string; source: Source }[] }>;
const known = knownJson as Record<string, KnownSale[]>;

function loadSnapshots(): Snapshot[] {
  const f = path.resolve(process.cwd(), 'data/price-snapshots.jsonl');
  if (!fs.existsSync(f)) return [];
  return fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
}
export const snapshots = loadSnapshots();

export const firstTrackedDate = snapshots.reduce((m, s) => (s.date < m ? s.date : m), TODAY);

export function fmtMoney(n: number | null | undefined, opts: { cents?: boolean } = {}) {
  if (n == null) return '—';
  const cents = opts.cents ?? !Number.isInteger(n);
  return n.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 });
}
export function fmtDate(iso: string, opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' }) {
  return new Date(iso + 'T12:00:00Z').toLocaleDateString('en-US', { ...opts, timeZone: 'UTC' });
}
export function daysBetween(a: string, b: string) {
  return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000);
}

// A retailer's latest reading older than this is "stale": still listed (with its date) but never used as the
// current/best price, the price in the Product structured data, or a deal. Added after Albee Baby and Ergobaby
// blocked the refresher (Oct 23-Nov 1, 2026) and Oct 24 prices kept showing as "best price".
export const STALE_AFTER_DAYS = 3;
export const isStale = (s: Pick<Snapshot, 'date'>, today = TODAY) => daysBetween(s.date, today) > STALE_AFTER_DAYS;

export type RetailerRow = {
  retailer: string; retailerName: string; url: string; latest: Snapshot | null; collectable: boolean;
  stale: boolean; // latest reading is older than STALE_AFTER_DAYS
};

export type ProductView = Product & {
  path: string;
  rows: RetailerRow[];
  history: Snapshot[]; // every reading EXCEPT outliers (see src/lib/outliers.ts); all prices below are computed from this
  ignored: Snapshot[]; // readings dropped by the outlier filter (kept in data/price-snapshots.jsonl, just not used)
  best: Snapshot | null; // lowest in-stock current price across retailers (latest non-stale snapshot per retailer)
  staleBest: Snapshot | null; // only when best is null: lowest in-stock price among stale readings (shown as "last verified", never as current)
  lowestSeen: Snapshot | null;
  trackingSince: string | null;
  daysTracked: number;
  knownSales: KnownSale[];
  verdict: Verdict;
  pctBelowMsrp: number | null;
};

const IN_STOCK = (s: Snapshot) => !s.availability || /InStock|LowStock|LimitedAvailability|PreOrder|BackOrder|OnlineOnly/i.test(s.availability);

export function productView(p: Product): ProductView {
  // Only readings from retailer listings we still track: a dropped listing was dropped because it was a different
  // product (e.g. Albee's chair-only Tripp Trapp at $199.20, dropped Oct 17, 2026; see the product note).
  const listed = new Set(p.retailers.map((r) => r.retailer));
  const all = snapshots.filter((s) => s.product === p.slug && listed.has(s.retailer)).sort((a, b) => a.ts.localeCompare(b.ts));
  // Obvious mis-reads (e.g. Nov 2, 2026: $105 Tripp Trapp Baby Set price read for the $349 Tripp Trapp) never
  // count toward current, lowest or historical prices or the verdict. The snapshot file itself is untouched.
  const outliers = findOutliers(all);
  const history = all.filter((s) => !outliers.has(s));
  const ignored = all.filter((s) => outliers.has(s));
  const rows: RetailerRow[] = p.retailers.map((r) => {
    const latest = [...history].reverse().find((s) => s.retailer === r.retailer) ?? null;
    return { retailer: r.retailer, retailerName: r.retailer === 'brand' ? `${p.brand} (brand site)` : retailers[r.retailer]?.name ?? r.retailer, url: r.url, latest, collectable: true, stale: !!latest && isStale(latest) };
  });
  // Latest snapshot per retailer; only fresh readings (checked in the last STALE_AFTER_DAYS) count as current prices
  const minPrice = (xs: Snapshot[]) => xs.reduce<Snapshot | null>((m, s) => (!m || s.price < m.price ? s : m), null);
  const inStockLatest = rows.filter((r) => r.latest && IN_STOCK(r.latest));
  const best = minPrice(inStockLatest.filter((r) => !r.stale).map((r) => r.latest!));
  const staleBest = best ? null : minPrice(inStockLatest.map((r) => r.latest!));
  const lowestSeen = history.filter(IN_STOCK).reduce<Snapshot | null>((m, s) => (!m || s.price < m.price ? s : m), null); // in-stock prices only
  const trackingSince = history[0]?.date ?? null;
  const daysTracked = trackingSince ? daysBetween(trackingSince, TODAY) + 1 : 0;
  const knownSales = known[p.slug] ?? [];
  const pctBelowMsrp = best && p.msrp ? (p.msrp.amount - best.price) / p.msrp.amount : null;
  const verdict = computeVerdict({ best: best?.price ?? null, lowestSeen: lowestSeen?.price ?? null, knownSale: knownSales.length ? Math.min(...knownSales.map((k) => k.price)) : null, msrp: p.msrp?.amount ?? null, daysTracked, nextBigSale: nextBigSaleDays(), brandRange: p.brandPriceRange ? [p.brandPriceRange.low, p.brandPriceRange.high] : null });
  return { ...p, path: `/${p.category}/${p.slug}`, rows, history, ignored, best, staleBest, lowestSeen, trackingSince, daysTracked, knownSales, verdict, pctBelowMsrp };
}

export const productViews = products.map(productView);

// Where a product's buy button goes. Never Amazon while another store is tracked (no Amazon affiliate traffic, see
// src/lib/links.ts): the non-Amazon store with the lowest current verified in-stock price; else the lowest in-stock
// price among stale readings; else the lowest price any non-Amazon store listed (e.g. all out of stock); else the first
// non-Amazon store we track. Amazon only when it is the one store we have (kind 'amazon-only', a plain untagged link).
export type BuyChoice = { row: RetailerRow; kind: 'best' | 'stale' | 'listed' | 'store' | 'amazon-only' };
const isAmazonRow = (r: Pick<RetailerRow, 'retailer' | 'url'>) => r.retailer === 'amazon' || /(^|\.)amazon\.com$/i.test(new URL(r.url).hostname);
export function buyChoice(p: Pick<ProductView, 'rows'>): BuyChoice | null {
  const rows = p.rows.filter((r) => !isAmazonRow(r));
  const low = (xs: RetailerRow[]) => xs.reduce<RetailerRow | null>((m, r) => (!m || r.latest!.price < m.latest!.price ? r : m), null);
  const priced = rows.filter((r) => r.latest);
  const inStock = priced.filter((r) => IN_STOCK(r.latest!));
  const fresh = low(inStock.filter((r) => !r.stale));
  if (fresh) return { row: fresh, kind: 'best' };
  const stale = low(inStock);
  if (stale) return { row: stale, kind: 'stale' };
  const listed = low(priced);
  if (listed) return { row: listed, kind: 'listed' };
  if (rows[0]) return { row: rows[0], kind: 'store' };
  const az = p.rows.find(isAmazonRow);
  return az ? { row: az, kind: 'amazon-only' } : null;
}
// Every reading the outlier filter ignores, across all products (printed by scripts/list-outliers.ts).
export const ignoredReadings = productViews.flatMap((p) => p.ignored);
export const byCategory = (cat: string) => productViews.filter((p) => p.category === cat);

// ---------- Sale calendar ----------
export type EventStatus = { state: 'live' | 'upcoming' | 'typical' | 'ended' | 'always'; occurrence: Occurrence | null; last: Occurrence | null; daysAway: number | null; label: string };

export function eventStatus(e: SaleEvent): EventStatus {
  if (e.kind === 'always-on') return { state: 'always', occurrence: null, last: null, daysAway: null, label: 'Always on' };
  const occ = [...e.occurrences].sort((a, b) => a.start.localeCompare(b.start));
  const live = occ.find((o) => o.start <= TODAY && o.end >= TODAY);
  if (live) return { state: 'live', occurrence: live, last: live, daysAway: 0, label: 'Happening now' };
  const next = occ.find((o) => o.start > TODAY);
  if (next) return { state: 'upcoming', occurrence: next, last: occ.filter((o) => o.end < TODAY).pop() ?? null, daysAway: daysBetween(TODAY, next.start), label: next.announced === 'calendar' ? 'Date fixed by calendar' : 'Announced' };
  const last = occ.filter((o) => o.end < TODAY).pop() ?? null;
  if (last && e.typicalMonth) return { state: 'typical', occurrence: null, last, daysAway: null, label: `Typically ${e.typicalMonth}` };
  return { state: 'ended', occurrence: null, last, daysAway: null, label: last ? 'Ended' : 'Info' };
}

// Order for the calendar: live, upcoming (soonest first), then "typically" events by month-of-year of their last occurrence, rolling from today.
export function calendarOrder() {
  const md = (iso: string) => iso.slice(5);
  const todayMd = md(TODAY);
  const rank = (e: SaleEvent) => {
    const s = eventStatus(e);
    if (s.state === 'live') return '0';
    if (s.state === 'upcoming') return '1' + String(s.daysAway).padStart(4, '0');
    if (s.state === 'typical' && s.last) { const m = md(s.last.start); return '2' + (m >= todayMd ? '0' : '1') + m; }
    return '9';
  };
  return events.filter((e) => e.occurrences.length).sort((a, b) => rank(a).localeCompare(rank(b)));
}

export function nextBigSaleDays(): number | null {
  const bf = events.find((e) => e.id === 'black-friday-cyber-monday');
  if (!bf) return null;
  const s = eventStatus(bf);
  return s.daysAway;
}
export function blackFriday() { const e = events.find((x) => x.id === 'black-friday-cyber-monday')!; return { event: e, status: eventStatus(e) }; }
