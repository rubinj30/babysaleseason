// Build-time Black Friday hub meta description. The current-sale clause is assembled from
// SNOO_SALE_* (seo-copy) and the live/upcoming Stokke brand-sale occurrence in sale-events.json,
// then dropped automatically after each sale's end date. TODAY is the America/New_York calendar
// date (overridable with the TODAY env var), which is what the nightly rebuild uses.
//
// Inclusive end dates: a sale stays in the clause while TODAY <= end. SNOO's published end is
// 11:59 p.m. PST on SNOO_SALE_END, which is early the next morning in ET; a nightly rebuild on
// that next ET morning drops it a few hours after the sale ended, which is acceptable.
import { events, fmtDate, TODAY, type Occurrence, type SaleEvent } from './data';
import { hasEnded, saleWindow } from './sale-window';
import { SNOO_SALE_COMPARE_AT, SNOO_SALE_END, SNOO_SALE_PRICE } from '../config/seo-copy';

const shortDate = (iso: string) => fmtDate(iso, { month: 'short', day: 'numeric' });

export const BF_META_HISTORY = (n: number) =>
  `What SNOO, UPPAbaby, Cybex and Stokke discounted in Black Friday and Cyber Week 2025, with sources, plus today's prices on the ${n} products we track.`;

export function snooSalePercent(price = SNOO_SALE_PRICE, compareAt = SNOO_SALE_COMPARE_AT) {
  return Math.round((1 - price / compareAt) * 100);
}

export function saleNotEnded(end: string, today = TODAY) {
  return !hasEnded({ end }, today);
}

export function currentStokkeSale(today = TODAY, evts: SaleEvent[] = events): Occurrence | null {
  const sale = evts.find((e) => e.id === 'stokke-holiday-sale') ?? evts.find((e) => e.brand === 'Stokke' && e.kind === 'brand-sale');
  if (!sale) return null;
  return saleWindow(sale.occurrences, today).current;
}

export function blackFridayMetaDescription(productCount: number, today = TODAY, evts: SaleEvent[] = events) {
  const clauses: string[] = [];
  if (saleNotEnded(SNOO_SALE_END, today)) {
    clauses.push(`SNOO is ${snooSalePercent()}% off through ${shortDate(SNOO_SALE_END)}`);
  }
  const stokke = currentStokkeSale(today, evts);
  if (stokke) {
    clauses.push(`Stokke's sale runs ${shortDate(stokke.start)}–${shortDate(stokke.end)}`);
  }
  return clauses.length
    ? `${clauses.join(' and ')}. See what UPPAbaby and Cybex cut last Black Friday, plus prices on the ${productCount} products we track.`
    : BF_META_HISTORY(productCount);
}
