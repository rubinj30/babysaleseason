// Build-time: turns our catalog + verified sale calendar into the small static JSON the /plan page uses.
import { PLAN_STEPS } from '../config/plan';
import { CATEGORIES } from '../config/site';
import { productViews, events, fmtMoney, TODAY, type Occurrence } from './data';
import { hasEnded, saleWindow } from './sale-window';
import { sourceHref, sourceSponsored } from './links';
import type { PlanData, PlanSale } from './plan-core';

// Route citation links through /go (and CJ/Awin for live program brands) so plan-page clicks are counted.
function trackSrc<T extends { title: string; url: string } | null | undefined>(source: T): T {
  if (!source) return source;
  return { ...source, url: sourceHref(source.url, { page: '/plan' }), sponsored: sourceSponsored(source.url) };
}

const bySlug = new Map(productViews.map((p) => [p.slug, p]));

// Day after the 4th Thursday of November (Black Friday) for a given year.
function blackFridayOf(year: number) {
  const nov1 = new Date(Date.UTC(year, 10, 1)).getUTCDay(); // 0=Sun
  const firstThu = 1 + ((4 - nov1 + 7) % 7);
  return `${year}-11-${String(firstThu + 21 + 1).padStart(2, '0')}`;
}
const shiftYear = (iso: string, n: number) => `${+iso.slice(0, 4) + n}${iso.slice(4)}`;

/**
 * Verified occurrences that haven't ended, plus "expected" repeats of past ones (same dates a year or two later,
 * clearly labelled as not announced). Black Friday uses the real calendar date.
 */
function planSales(): PlanSale[] {
  const out: PlanSale[] = [];
  for (const e of events) {
    if (!e.occurrences.length || e.kind === 'always-on') continue;
    const occ = saleWindow(e.occurrences, TODAY).sorted;
    for (const o of occ) if (!hasEnded(o, TODAY)) out.push({ id: e.id, name: e.name, start: o.start, end: o.end, ...(o.endsAt ? { endsAt: o.endsAt } : {}), label: o.label, expected: false, source: trackSrc(o.sources[0] ?? null) });
    // A single brand's announced sale isn't projected into future years.
    if (e.kind === 'brand-sale') continue;
    const latest: Occurrence = occ[occ.length - 1];
    // Repeat each occurrence from the most recent year, 1 and 2 years on
    const lastYear = latest.start.slice(0, 4);
    const base = occ.filter((o) => o.start.slice(0, 4) === lastYear);
    for (const n of [1, 2]) for (const o of base) {
      let start = shiftYear(o.start, n), end = shiftYear(o.end, n);
      if (e.id === 'black-friday-cyber-monday') { start = blackFridayOf(+lastYear + n); end = addDaysIso(start, 3); }
      if (out.some((x) => x.id === e.id && Math.abs(Date.parse(x.start) - Date.parse(start)) < 40 * 86400000)) continue;
      const when = e.id === 'black-friday-cyber-monday' ? `Black Friday falls on ${fmtShort(start)} (calendar date; retailer dates not announced yet)` : `Expected around ${monthName(start)}, based on ${fmtShort(o.start)}–${fmtShort(o.end)} (not announced yet)`;
      out.push({ id: e.id, name: e.name, start, end, label: when, expected: true, source: trackSrc(o.sources[0] ?? null) });
    }
  }
  return out.filter((s) => !hasEnded(s, TODAY)).sort((a, b) => a.start.localeCompare(b.start));
}
function addDaysIso(iso: string, n: number) { return new Date(Date.parse(iso + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10); }
function fmtShort(iso: string) { return new Date(iso + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }); }
function monthName(iso: string) { return new Date(iso + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }); }

const REGISTRY_DAYS: Record<string, number> = { Amazon: 60, Target: 56, Babylist: 60 };

export function planData(): PlanData {
  const reg = events.find((e) => e.id === 'registry-completion-discounts');
  return {
    pricesCheckedOn: TODAY,
    sales: planSales(),
    registry: (reg?.details ?? []).filter((d) => REGISTRY_DAYS[d.who] != null).map((d) => ({ who: d.who, daysBefore: REGISTRY_DAYS[d.who], what: d.what, source: trackSrc(d.source) })),
    steps: PLAN_STEPS.map((s) => ({
      id: s.id, title: s.title, why: s.why, window: s.window, windowLabel: s.windowLabel, safety: s.safety ? { ...s.safety, sources: s.safety.sources.map((x) => trackSrc(x)) } : s.safety, category: s.category,
      categoryName: CATEGORIES.find((c) => c.slug === s.category)?.name ?? s.category,
      groups: s.products.map((g) => ({
        take: g.take,
        products: g.slugs.map((slug) => bySlug.get(slug)).filter((p): p is NonNullable<typeof p> => !!p).map((p) => ({
          slug: p.slug, name: p.name, brand: p.brand, path: p.path, price: p.best?.price ?? null, priceText: p.best ? fmtMoney(p.best.price) : '',
          verdict: p.verdict.label, tone: p.verdict.tone,
        })),
      })),
    })),
  };
}
