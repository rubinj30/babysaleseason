// Build-time Black Friday hub meta description.
// During the 2026 Black Friday/Cyber Monday window, the current-sale clause is assembled from
// SNOO_SALE_* (seo-copy) and the live/upcoming Stokke brand-sale occurrence in sale-events.json.
// After that window (from December 1, 2026), the description uses recap framing and does not
// lead with Stokke's Nov 19–Dec 8 dates. TODAY is the America/New_York calendar date
// (overridable with the TODAY env var), which is what the nightly rebuild uses.
//
// Inclusive end dates: a sale stays in the during-window clause while TODAY <= end. SNOO's
// published end is 11:59 p.m. PST on SNOO_SALE_END, which is early the next morning in ET.
import { events, fmtDate, TODAY, type Occurrence, type SaleEvent } from './data';
import { hasEnded, saleWindow } from './sale-window';
import { SNOO_SALE_COMPARE_AT, SNOO_SALE_END, SNOO_SALE_PRICE } from '../config/seo-copy';

const shortDate = (iso: string) => fmtDate(iso, { month: 'short', day: 'numeric' });

export const BF_META_HISTORY = (n: number) =>
  `What SNOO, UPPAbaby, Cybex and Stokke discounted in Black Friday and Cyber Week 2025, with sources, plus today's prices on the ${n} products we track.`;

// After Black Friday/Cyber Monday 2026 has ended: recap, without leading on a still-live sale's dates.
export const BF_META_RECAP = (n: number) =>
  `What actually went on sale for Black Friday 2026, with sources, plus the deals that are still live and today's prices on the ${n} products we track.`;

// After the dated leftover sales (Stokke through Dec 8) have ended.
export const BF_META_2026 = (n: number) =>
  `What actually went on sale for Black Friday 2026, including SNOO, Stokke, Nanit and Doona, with sources, plus today's prices on the ${n} products we track.`;

const BF_2026_WINDOW_END = '2026-11-30';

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
  if (!saleNotEnded(BF_2026_WINDOW_END, today)) {
    return currentStokkeSale(today, evts) ? BF_META_RECAP(productCount) : BF_META_2026(productCount);
  }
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
