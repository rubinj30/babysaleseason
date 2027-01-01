import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import productsJson from '../../data/products.json';
import retailersJson from '../../data/retailers.json';
import eventsJson from '../../data/sale-events.json';
import brandsJson from '../../data/brands.json';
import knownJson from '../../data/known-sale-prices.json';
import imagesJson from '../../data/product-images.json';
import { comparableKnownSale, computeVerdict, type Verdict } from './verdict';
import { findOutliers } from './outliers';
import { hasEnded, isLive, saleWindow } from './sale-window';

export type Source = { title: string; url: string };
export type Snapshot = {
  date: string; ts: string; product: string; retailer: string; price: number; priceHigh: number | null;
  listPrice: number | null; availability: string | null; method: string; url: string;
};
export type Product = {
  slug: string; name: string; brand: string; category: string; tagline: string;
  msrp: { amount: number; source: string; basis: string; verifiedOn: string } | null;
  note?: string;
  // Optional product facts, used on the Step2 gift guide. Only set when read from the brand's own page.
  ageLabel?: string; // exact wording from Step2's age badge, e.g. "1.5+ years old"
  assembled?: string; // exact "Assembled Dimensions" string from the Step2 product page
  setting?: 'indoor' | 'outdoor' | 'indoor/outdoor'; // only from Step2's Indoor Toys / Outdoor Toys tags
  brandPriceRange?: { low: number; high: number; source: string; verifiedOn: string; note: string };
  retailers: { retailer: string; url: string; listingGone?: boolean }[];
};
export type KnownSale = { price: number; event: string; date: string; source: Source; listPrice?: number; listSource?: Source };
export type Occurrence = { start: string; end: string; startsAt?: string; endsAt?: string; label: string; announced?: boolean | string; note?: string; redeemUntil?: string; sources: Source[] };
export type SaleEvent = {
  id: string; name: string; retailer: string; kind: string; summary: string; occurrences: Occurrence[];
  typicalMonth?: string; babyGear?: string[]; tips?: string; extraSources?: Source[];
  details?: { who: string; what: string; source: Source }[];
  // Store's own shop link, rendered first; destinations pass through /go. `brand` (a key of BRANDS in
  // src/config/affiliates.ts) wraps the link in that brand's affiliate program, like its product links.
  shopLinks?: { store: string; url: string; label: string; brand?: string }[];
  // Brand-run sale (kind 'brand-sale'): the brand (data/brands.json key) and the discounts it announced, item by item.
  // `product` is our product slug when we track it; untracked items are linked mentions with no price.
  brand?: string;
  announcedDeals?: { id: string; name: string; discount: string; url: string; product?: string; note?: string }[];
  // Optional secondary Amazon option (untagged search or registry), linked through /go.
  amazonLink?: { query?: string; registry?: boolean; label: string };
};

export const TODAY = process.env.TODAY || new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date());
export const products = productsJson as Product[];
export const retailers = retailersJson as Record<string, { name: string; note: string }>;
export const events = eventsJson as SaleEvent[];
export const brands = structuredClone(brandsJson) as Record<string, { pattern: string; windows: { when: string; detail: string; source: Source }[] }>;

export const hbHolidayOccurrence = events.find((e) => e.id === 'happiest-baby-holiday-sale-2026')!.occurrences[0];
export const hbHolidayEnded = hasEnded(hbHolidayOccurrence, TODAY);
export const hbHolidayLive = isLive(hbHolidayOccurrence, TODAY);

if (hbHolidayEnded) {
  const hb = brands['Happiest Baby'];
  hb.pattern = hb.pattern.replace("Happiest Baby's Holiday Sale is on now:", "Happiest Baby's Holiday Sale has ended:");
} else if (hbHolidayLive && TODAY > hbHolidayOccurrence.end) {
  const hb = brands['Happiest Baby'];
  hb.pattern = hb.pattern.replace("Happiest Baby's Holiday Sale is on now:", "Happiest Baby's Holiday Sale is still on until 2:59 a.m. ET on January 1, 2027:");
}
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
  listingGone: boolean; // retailer product URL now 404s and no same-variant replacement exists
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
  // Price the "% off" and the struck-through list price compare against: the MSRP, unless the best reading's own
  // page showed a LOWER regular price (a cheaper color/version, e.g. Stokke Nomi Black $369 vs walnut $429).
  compareAt: number | null;
  pctBelowMsrp: number | null; // (compareAt - best) / compareAt
  photo: ProductPhoto | null;
};

// Product photos (data/product-images.json, files made by scripts/product-images.mjs). Square WebP files.
// URLs carry ?v=<content hash> (same hash as scripts/make-embedded-worker.mjs), so the worker can cache them for a year.
export type ProductPhoto = { src: string; thumb: string; hero: string; size: number; thumbSize: number; heroSize: number; alt: string; credit: string };
const productImages = imagesJson as { sizes: { large: number; thumb: number; hero: number }; images: Record<string, { image: string; page: string; retailer?: string }> };
const pub = (f: string) => path.resolve(process.cwd(), 'public', f.slice(1));
const versioned = (f: string) => fs.existsSync(pub(f)) ? `${f}?v=${crypto.createHash('sha256').update(fs.readFileSync(pub(f))).digest('hex').slice(0, 10)}` : null;
function productPhoto(p: Product): ProductPhoto | null {
  const e = productImages.images[p.slug];
  if (!e) return null;
  const src = versioned(`/images/products/${p.slug}.webp`), thumb = versioned(`/images/products/${p.slug}-thumb.webp`);
  if (!src || !thumb) return null; // listed but not generated yet
  const hero = versioned(`/images/products/${p.slug}-${productImages.sizes.hero}.webp`);
  return { src, thumb, hero: hero ?? src, size: productImages.sizes.large, thumbSize: productImages.sizes.thumb, heroSize: hero ? productImages.sizes.hero : productImages.sizes.large, alt: p.name.startsWith(p.brand) ? p.name : `${p.brand} ${p.name}`, credit: e.retailer ? retailers[e.retailer]?.name ?? e.retailer : p.brand };
}

const IN_STOCK = (s: Snapshot) => !s.availability || /InStock|LowStock|LimitedAvailability|PreOrder|BackOrder|OnlineOnly/i.test(s.availability);

export function productView(p: Product): ProductView {
  // Only readings from retailer listings we still track, and only from that listing's current source URL.
  // A dropped listing was dropped because it was a different product (e.g. Albee's chair-only Tripp Trapp at
  // $199.20, dropped Oct 17, 2026; see the product note). The same applies when we correct a listing's URL to a
  // different product page (e.g. stokke-sleepi-mini, which until Nov 12, 2026 pointed at Stokke's Sleepi 3-in-1
  // complete bundle). Older rows stay in data/price-snapshots.jsonl but do not count toward current, lowest-ever,
  // or verdict figures.
  const listed = new Set(p.retailers.map((r) => r.retailer));
  const currentUrls = new Set(p.retailers.map((r) => r.url));
  const all = snapshots.filter((s) => s.product === p.slug && listed.has(s.retailer) && currentUrls.has(s.url)).sort((a, b) => a.ts.localeCompare(b.ts));
  // Obvious mis-reads (e.g. Nov 2, 2026: $105 Tripp Trapp Baby Set price read for the $349 Tripp Trapp) never
  // count toward current, lowest or historical prices or the verdict. The snapshot file itself is untouched.
  const outliers = findOutliers(all);
  const history = all.filter((s) => !outliers.has(s));
  const ignored = all.filter((s) => outliers.has(s));
  const rows: RetailerRow[] = p.retailers.map((r) => {
    const latest = [...history].reverse().find((s) => s.retailer === r.retailer) ?? null;
    return { retailer: r.retailer, retailerName: r.retailer === 'brand' ? `${p.brand} (brand site)` : retailers[r.retailer]?.name ?? r.retailer, url: r.url, latest, collectable: true, stale: !!latest && isStale(latest), listingGone: !!r.listingGone };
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
  const compareAt = p.msrp ? (best?.listPrice && best.listPrice > best.price && best.listPrice < p.msrp.amount ? best.listPrice : p.msrp.amount) : null;
  const pctBelowMsrp = best && compareAt ? (compareAt - best.price) / compareAt : null;
  const msrp = p.msrp?.amount ?? null;
  const knownRefs = knownSales.map((k) => comparableKnownSale(k.price, k.listPrice, msrp));
  const knownSale = knownRefs.length ? Math.min(...knownRefs.map((r) => r.ref)) : null;
  const knownSaleAdjusted = knownRefs.some((r) => r.adjusted && r.ref === knownSale);
  const verdict = computeVerdict({ best: best?.price ?? null, lowestSeen: lowestSeen?.price ?? null, knownSale, knownSaleAdjusted, msrp, daysTracked, nextBigSale: nextBigSaleDays(), brandRange: p.brandPriceRange ? [p.brandPriceRange.low, p.brandPriceRange.high] : null });
  return { ...p, path: `/${p.category}/${p.slug}`, rows, history, ignored, best, staleBest, lowestSeen, trackingSince, daysTracked, knownSales, verdict, compareAt, pctBelowMsrp, photo: productPhoto(p) };
}

export const productViews = products.map(productView);
// Site-wide totals include every tracked product, including the first-gifts guide.
export const TOTAL_PRODUCT_COUNT = productViews.length;
export const VERIFIED_PRODUCT_COUNT = productViews.filter((p) => p.best).length;
// Every reading the outlier filter ignores, across all products (printed by scripts/list-outliers.ts).
export const ignoredReadings = productViews.flatMap((p) => p.ignored);
export const byCategory = (cat: string) => productViews.filter((p) => p.category === cat);

// ---------- Sale calendar ----------
export type EventStatus = { state: 'live' | 'upcoming' | 'typical' | 'ended' | 'always'; occurrence: Occurrence | null; last: Occurrence | null; daysAway: number | null; label: string };

export function eventStatus(e: SaleEvent, today = TODAY): EventStatus {
  if (e.kind === 'always-on') return { state: 'always', occurrence: null, last: null, daysAway: null, label: 'Always on' };
  const { live, next, last } = saleWindow(e.occurrences, today);
  if (live) return { state: 'live', occurrence: live, last: live, daysAway: 0, label: 'Happening now' };
  if (next) return { state: 'upcoming', occurrence: next, last, daysAway: daysBetween(today, next.start), label: next.announced === 'calendar' ? 'Date fixed by calendar' : 'Announced' };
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
