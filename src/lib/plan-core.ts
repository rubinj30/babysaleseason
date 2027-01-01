// Pure timeline math for /plan. Runs in the browser (and in unit tests). No storage, no network.
export type PlanProduct = { slug: string; name: string; brand: string; path: string; price: number | null; priceText: string; verdict: string; tone: string };
export type PlanSource = { title: string; url: string; sponsored?: boolean };
export type PlanSale = { id: string; name: string; start: string; end: string; endsAt?: string; label: string; expected: boolean; source: PlanSource | null };
export type PlanStepData = {
  id: string; title: string; why: string; window: [number, number]; windowLabel: string;
  safety?: { text: string; sources: { title: string; url: string }[] };
  groups: { products: PlanProduct[]; take: number }[]; category: string; categoryName: string;
};
export type RegistryPerk = { who: string; daysBefore: number; what: string; source: PlanSource };
export type PlanData = { steps: PlanStepData[]; sales: PlanSale[]; registry: RegistryPerk[]; pricesCheckedOn: string };

export type PlanInput = { stage: 'expecting' | 'born'; month?: number; year?: number; date?: string };
export type StepStatus = 'later' | 'now' | 'done';
export type PlanStep = PlanStepData & {
  start: string; end: string; status: StepStatus; statusText: string; sales: PlanSale[]; picks: PlanProduct[];
};

const DAY = 86400000;
export const toISO = (t: number) => new Date(t).toISOString().slice(0, 10);
export const parseISO = (s: string) => Date.parse(s + 'T00:00:00Z');
export const addDays = (iso: string, n: number) => toISO(parseISO(iso) + n * DAY);
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const fmtDay = (iso: string, withYear = true) => `${MON[+iso.slice(5, 7) - 1]} ${+iso.slice(8, 10)}${withYear ? ', ' + iso.slice(0, 4) : ''}`;
export const fmtMonth = (iso: string) => `${MONTH[+iso.slice(5, 7) - 1]} ${iso.slice(0, 4)}`;
export function fmtRange(a: string, b: string) {
  if (a === b) return fmtDay(a);
  return a.slice(0, 4) === b.slice(0, 4) ? `${fmtDay(a, false)} – ${fmtDay(b)}` : `${fmtDay(a)} – ${fmtDay(b)}`;
}

/** The anchor date: the exact date if given, otherwise the 15th of the chosen month (middle of the month). */
export function anchorDate(input: PlanInput): string | null {
  if (input.date && /^\d{4}-\d{2}-\d{2}$/.test(input.date) && !Number.isNaN(parseISO(input.date))) return input.date;
  if (input.month && input.year && input.month >= 1 && input.month <= 12) return `${input.year}-${String(input.month).padStart(2, '0')}-15`;
  return null;
}

const VERDICT_RANK: Record<string, number> = { good: 0, fair: 1, neutral: 2, wait: 3 };
export function pickProducts(groups: PlanStepData['groups']): PlanProduct[] {
  return groups.flatMap((g) =>
    g.products
      .map((p, i) => ({ p, i }))
      .filter(({ p }) => p.price != null)
      .sort((a, b) => (VERDICT_RANK[a.p.tone] ?? 9) - (VERDICT_RANK[b.p.tone] ?? 9) || a.i - b.i) // best verdict first, then our curated order
      .slice(0, g.take)
      .map(({ p }) => p),
  );
}

export function buildPlan(data: PlanData, input: PlanInput, today: string): { anchor: string; steps: PlanStep[]; registry: { who: string; opens: string; what: string; source: RegistryPerk['source'] }[] } | null {
  const anchor = anchorDate(input);
  if (!anchor) return null;
  const steps = data.steps.map((s) => {
    const start = addDays(anchor, s.window[0]);
    const end = addDays(anchor, s.window[1]);
    const status: StepStatus = today > end ? 'done' : today >= start ? 'now' : 'later';
    const statusText =
      status === 'later' ? `You've got time. Start looking around ${fmtMonth(start)}.`
      : status === 'now' ? 'A good time to start shopping.'
      : "Usually sorted by now. If not, no stress; it's still easy to get.";
    // Sales that overlap the part of the window that hasn't happened yet
    const from = today > start ? today : start;
    const sales = status === 'done' ? [] : data.sales.filter((x) => (x.endsAt ? new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date(Date.parse(x.endsAt) - 1)) : x.end) >= from && x.start <= end).sort((a, b) => a.start.localeCompare(b.start));
    return { ...s, start, end, status, statusText, sales, picks: pickProducts(s.groups) };
  });
  const registry = input.stage === 'expecting'
    ? data.registry.map((r) => ({ who: r.who, opens: addDays(anchor, -r.daysBefore), what: r.what, source: r.source })).filter((r) => addDays(anchor, 60) >= today)
    : [];
  return { anchor, steps, registry };
}
