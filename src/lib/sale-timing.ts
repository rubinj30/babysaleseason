// Shared data for the "When do car seats / strollers go on sale?" guides.
// Dates come from data/sale-events.json, brand history from data/brands.json, prices from our daily snapshots.
// Anything hand-written here carries its own source; lines that describe a gap in our data say so.
import { events, brands, byCategory, fmtDate, TODAY, blackFriday, type Occurrence, type Source, type ProductView } from './data';
import { SRC } from '../config/seo-copy';
import { isSpring, saleWindow } from './sale-window';

export type GuideCat = 'car-seats' | 'strollers';
export type TimelineRow = { when: string; title: string; dates?: string; text: string; sources: Source[]; href?: { url: string; label: string } };

export const TRADE_IN_SRC = {
  usat: { title: 'USA Today: spring 2025 trade-in rules and exclusions', url: 'https://www.usatoday.com/story/shopping/2025/04/18/target-car-seat-trade-in-event-april-2025/83105282007/' },
  mom411: { title: 'Mom411: fall 2026 exclusions', url: 'https://www.mom411.org/post/target-car-seat-trade-in' },
};

const ev = (id: string) => events.find((e) => e.id === id)!;
const latest = (id: string, filter?: (o: Occurrence) => boolean) => saleWindow(ev(id).occurrences, TODAY, filter).latest;
const src = (o: Occurrence | null) => o?.sources ?? [];

export function timeline(cat: GuideCat): TimelineRow[] {
  const car = cat === 'car-seats';
  const spring = latest('target-car-seat-trade-in', isSpring);
  const fall = latest('target-car-seat-trade-in', (o) => !isSpring(o));
  const bss = latest('amazon-big-spring-sale');
  const pd = latest('amazon-prime-day');
  const wmSummer = latest('walmart-deals', isSpring);
  const wmFall = latest('walmart-deals', (o) => !isSpring(o));
  const nord = latest('nordstrom-anniversary-sale');
  const pbdd = latest('prime-big-deal-days');
  const circle = latest('target-circle-deal-days');
  const bf = blackFriday();
  const bfOcc = bf.status.occurrence ?? latest('black-friday-cyber-monday');
  // The "In <year>:" label introduces last year's Black Friday history, so it must be the occurrence
  // before the one the "For 2026" sentence describes (once the 2026 event ended, `.last` was 2026 itself).
  const bfSorted = [...ev('black-friday-cyber-monday').occurrences].sort((x, y) => x.start.localeCompare(y.start));
  const bfShown = bfOcc;
  const bfPrev = bfShown ? bfSorted.filter((o) => o.start < bfShown.start).pop() ?? null : null;
  const tradeIn = { url: '/target-car-seat-trade-in', label: 'Target Car Seat Trade-In: dates and rules' };
  const rows: (TimelineRow | null)[] = [
    car ? { when: 'January', title: 'New models (some years)', text: 'Nuna launched the RAVA next convertible on Jan 7, 2026, replacing the RAVA. After a launch, look for the outgoing model. That\'s our advice, not a guaranteed sale.', sources: [SRC.ravaLaunch] } : null,
    bss && { when: 'Late March', title: 'Amazon Big Spring Sale', dates: bss.label, text: `Open to all shoppers, not just Prime. We haven't verified premium ${car ? 'car seat' : 'stroller'} deals in it.`, sources: src(bss) },
    spring && { when: 'Mid/late April', title: 'Target Car Seat Trade-In (spring)', dates: spring.label, text: 'Drop off any old car seat and get a 20% Target Circle bonus on new car seats, bases, travel systems, strollers and select gear. Some brands are excluded: Doona and Wonderfold in spring 2025, UPPAbaby in fall 2026.', sources: [...src(spring), TRADE_IN_SRC.usat, TRADE_IN_SRC.mom411], href: tradeIn },
    { when: 'May (2026 only)', title: 'UPPAbaby retired-color sale', text: `UPPAbaby retired its Jake color on May 13, 2026 and took 20% off select Jake products while supplies lasted, including ${car ? 'the Mesa V3 and Aria V2 car seats' : 'the Vista V3, Cruz V3 and Minu V3'}. Verified on UPPAbaby's Canadian site. A one-off, not a yearly sale.`, sources: [SRC.uppaJake] },
    pd && { when: 'June', title: 'Prime Day and Walmart Deals', dates: `Prime Day: ${pd.label}${wmSummer ? `. Walmart: ${wmSummer.label.replace(/^Summer: /, '')}` : ''}`, text: `${car ? 'We haven\'t verified premium car seat deals in either.' : 'We haven\'t verified premium stroller deals in either.'} Nanit ran a Prime Day sale on its own site.`, sources: [...src(pd), ...src(wmSummer)] },
    nord && { when: 'Mid-July to early August', title: 'Nordstrom Anniversary Sale', dates: nord.label, text: 'Nordstrom carries Nuna, UPPAbaby and Stokke. We haven\'t verified which baby products were in the 2026 sale.', sources: src(nord) },
    !car ? { when: 'August (some years)', title: 'New UPPAbaby models', text: 'UPPAbaby launched the Cruz V3 on Aug 5, 2025 and previews new gear at the ABC Kids Expo. After a launch, look for the outgoing model. That\'s our advice, not a guaranteed sale.', sources: ev('model-year-changeovers').details!.filter((d) => /Cruz V3|upcoming/.test(d.who)).map((d) => d.source) } : null,
    fall && { when: 'Late September', title: 'Target Car Seat Trade-In (fall)', dates: fall.label, text: 'Same deal as spring: a 20% Target Circle bonus on new car seats, strollers and travel systems for an old seat. UPPAbaby was excluded in fall 2026.', sources: [...src(fall), TRADE_IN_SRC.mom411], href: tradeIn },
    pbdd && { when: 'Early October', title: 'Prime Big Deal Days, Target Circle Week, Walmart Deal Days', dates: `Amazon: ${pbdd.label}${circle ? `. Target: ${circle.label}` : ''}${wmFall ? `. Walmart: ${wmFall.label.replace(/^Fall Deal Days: /, '')}` : ''}`, text: car ? 'The baby deals we verified in October 2026 were monitors, carriers and strollers, not car seats.' : 'October 2026 on Amazon: Stokke YOYO³ $399.20 (was $499.99) and Bugaboo Donkey 6 $1,359.20.', sources: [...src(pbdd), ...(car ? [] : [{ title: 'The Bump: October Prime Day 2026 baby deals (updated Oct 6, 2026)', url: 'https://www.thebump.com/a/amazon-prime-day-deals' }])] },
    bfOcc && {
      when: 'Late November', title: 'Black Friday and Cyber Week (the big one)', dates: bfOcc.label,
      text: car
        ? `For 2026, Cybex's US Black Friday sale ran November 9 through December 1, including 25% off the Callisto G 360 Select and 20% off the Cloud G Pro, Aton G Swivel and Solution G2. ${bfPrev ? `In ${bfPrev.start.slice(0, 4)}: ` : ''}Cybex's US site had up to 40% off select car seats (seen Nov 7 – Dec 1, 2025), and the Doona+ was $550 (was $650) at Albee Baby.`
        : `For 2026, Cybex's US Black Friday sale ran November 9 through December 1, including up to 30% off the Gazelle S stroller. ${bfPrev ? `In ${bfPrev.start.slice(0, 4)}: ` : ''}about 20% off UPPAbaby Vista V3 and select Cruz V3 colors at retailers, up to 30% off Stokke sitewide, and stroller discounts on Cybex's US site. Bugaboo runs a Black Friday page too.`,
      sources: car ? [SRC.cybexBf, SRC.shompCybex, brands.Doona.windows[0].source] : [SRC.cybexBf, SRC.parentsUppa, SRC.bumpCyberStokke2025, SRC.shompCybex, brands.Bugaboo.windows[0].source],
      href: { url: '/black-friday-baby-gear', label: 'Black Friday baby deals guide' },
    },
    !car ? { when: 'December', title: 'Holiday sales that run long', text: 'In 2025, Stokke\'s sitewide sale ran through Dec 8, and Ergobaby had up to 40% off select carriers, strollers and swaddles through Dec 31.', sources: [SRC.bumpCyberStokke2025, SRC.bumpCyber] } : null,
    { when: 'Any month, near your due date', title: 'Registry completion discount', text: '15% off what\'s left on your registry: Amazon and Babylist from 60 days before your arrival date, Target from 8 weeks before. Caps, eligibility and exclusions apply (Babylist excludes Nuna).', sources: ev('registry-completion-discounts').details!.map((d) => d.source), href: { url: '/registry-completion-discounts', label: 'Compare completion discounts' } },
  ];
  return rows.filter((r): r is TimelineRow => !!r);
}

export function productRows(cat: GuideCat) {
  const order = { good: 0, fair: 1, wait: 2, neutral: 3 } as const;
  return byCategory(cat)
    .map((p) => ({ p, k: p.knownSales.length ? p.knownSales.reduce((m, k) => (k.price < m.price ? k : m)) : null }))
    .sort((a, b) => order[a.p.verdict.tone] - order[b.p.verdict.tone] || a.p.name.localeCompare(b.p.name));
}

// Products whose best in-stock price today is at least 10% under (pctBelowMsrp is a fraction) the verified MSRP.
export function belowMsrp(cat: GuideCat) {
  return byCategory(cat).filter((p) => p.best && p.msrp && p.pctBelowMsrp != null && p.pctBelowMsrp >= 0.1).sort((a, b) => b.pctBelowMsrp! - a.pctBelowMsrp!);
}

export function brandRows(cat: GuideCat) {
  const ps = byCategory(cat);
  return [...new Set(ps.map((p) => p.brand))].map((brand) => ({ brand, info: brands[brand] ?? null, products: ps.filter((p) => p.brand === brand) as ProductView[] }));
}

export const shortDate = (d: string) => fmtDate(d, { month: 'short', day: 'numeric' });
export function addDays(iso: string, n: number) { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
