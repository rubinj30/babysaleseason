// Sale window: where "today" falls among a sale's dated occurrences. The one place that decides whether a
// sale is live, upcoming or ended, so pages and the meta/copy helpers can't drift apart (stale "ends tonight"
// and ended-sale-shown-as-live bugs came from re-implementing this rule per page).
//
// Rules (all dates are ISO yyyy-mm-dd strings; `today` is the America/New_York calendar date, see TODAY in data.ts):
// - End dates are inclusive: an occurrence is live while start <= today <= end, and ended once end < today.
// - Occurrences are considered in start-date order, whatever order the data file lists them in.
// Pure: no data loading, no clock. Callers pass `today`.

export type Dated = { start: string; end: string; startsAt?: string; endsAt?: string };

export type SaleWindow<O extends Dated> = {
  sorted: O[]; // every (filtered) occurrence, by start date
  live: O | null; // first occurrence running today
  next: O | null; // first occurrence starting after today
  last: O | null; // most recent occurrence (by start) that has ended
  current: O | null; // first occurrence that hasn't ended: live ?? next
  latest: O | null; // current, else the last occurrence on record (ended)
};

// One clock per build, so every page describes the same moment.
const BUILD_TIME = Date.now();
const etDate = (ms: number) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date(ms));
// Occurrences with an exact end time (exclusive) use it; others end at the end of their ET end date.
// When a caller asks about a different calendar day, only the dates are compared.
export function hasEnded(o: Pick<Dated, 'end'> & { endsAt?: string }, today: string, now = BUILD_TIME): boolean {
  if (!o.endsAt) return o.end < today;
  const endMs = Date.parse(o.endsAt);
  const endDay = etDate(endMs);
  if (today !== etDate(now)) return today > endDay ? true : today < endDay ? false : o.end < today;
  return now >= endMs;
}
export function isLive(o: Dated, today: string, now = BUILD_TIME): boolean {
  if (hasEnded(o, today, now)) return false;
  if (o.startsAt && today === etDate(now)) return now >= Date.parse(o.startsAt);
  return o.start <= today;
}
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
