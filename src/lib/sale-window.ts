// Sale window: where "today" falls among a sale's dated occurrences. The one place that decides whether a
// sale is live, upcoming or ended, so pages and the meta/copy helpers can't drift apart (stale "ends tonight"
// and ended-sale-shown-as-live bugs came from re-implementing this rule per page).
//
// Rules (all dates are ISO yyyy-mm-dd strings; `today` is the America/New_York calendar date, see TODAY in data.ts):
// - End dates are inclusive: an occurrence is live while start <= today <= end, and ended once end < today.
// - Occurrences are considered in start-date order, whatever order the data file lists them in.
// Pure: no data loading, no clock. Callers pass `today`.

export type Dated = { start: string; end: string };

export type SaleWindow<O extends Dated> = {
  sorted: O[]; // every (filtered) occurrence, by start date
  live: O | null; // first occurrence running today
  next: O | null; // first occurrence starting after today
  last: O | null; // most recent occurrence (by start) that has ended
  current: O | null; // first occurrence that hasn't ended: live ?? next
  latest: O | null; // current, else the last occurrence on record (ended)
};

export const hasEnded = (o: Pick<Dated, 'end'>, today: string) => o.end < today;
export const isLive = (o: Dated, today: string) => o.start <= today && !hasEnded(o, today);
// Spring (Jan-Jun) vs fall occurrences of twice-a-year sales (Target trade-in, Walmart deals).
export const isSpring = (o: Pick<Dated, 'start'>) => o.start.slice(5, 7) <= '06';

export function saleWindow<O extends Dated>(occurrences: readonly O[], today: string, filter: (o: O) => boolean = () => true): SaleWindow<O> {
  const sorted = [...occurrences].sort((a, b) => a.start.localeCompare(b.start)).filter(filter);
  const live = sorted.find((o) => isLive(o, today)) ?? null;
  const next = sorted.find((o) => o.start > today) ?? null;
  const last = sorted.filter((o) => hasEnded(o, today)).pop() ?? null;
  const current = live ?? next;
  return { sorted, live, next, last, current, latest: current ?? sorted.at(-1) ?? null };
}
