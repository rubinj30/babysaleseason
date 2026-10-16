// Drafts a newsletter issue (markdown) from the real data in /data.
// Usage: npm run newsletter -- --issue=1   -> content/newsletter/issue-001.md
// It's a DRAFT: read it, edit the voice, then paste it into your email tool.
import fs from 'node:fs';
import { productViews, calendarOrder, eventStatus, fmtMoney, fmtDate, TODAY, blackFriday, events, brands } from '../src/lib/data';
import { SITE } from '../src/config/site';

const issue = Number((process.argv.find((a) => a.startsWith('--issue=')) || '--issue=1').split('=')[1]);
const url = (path: string) => `${SITE.url}${path}`;
const good = productViews.filter((p) => p.verdict.tone === 'good').sort((a, b) => (b.pctBelowMsrp ?? 0) - (a.pctBelowMsrp ?? 0));
const wait = productViews.filter((p) => p.verdict.tone === 'wait').sort((a, b) => (b.best?.price ?? 0) - (a.best?.price ?? 0));
const bf = blackFriday();
const upcoming = calendarOrder().slice(0, 5);
const reg = events.find((e) => e.id === 'registry-completion-discounts')!;
const tradeIn = events.find((e) => e.id === 'target-car-seat-trade-in')!.occurrences.find((o) => o.redeemUntil && o.redeemUntil >= TODAY && o.end < TODAY);
const verified = productViews.filter((p) => p.best).length;

const line = (p: (typeof productViews)[number]) => {
  const where = p.best ? p.rows.find((r) => r.latest === p.best)?.retailerName : '';
  const off = p.msrp && p.best && p.msrp.amount > p.best.price ? ` (MSRP ${fmtMoney(p.msrp.amount)})` : '';
  return `- **[${p.name}](${url(p.path)})**: ${fmtMoney(p.best!.price)} at ${where}${off}. ${p.verdict.reason}`;
};

const md = `---
title: "${SITE.newsletterName}: Issue #${issue}"
date: ${TODAY}
status: draft
---

# ${SITE.newsletterName}
*Issue #${issue} · ${fmtDate(TODAY, { month: 'long', day: 'numeric', year: 'numeric' })}*

Hi! This is the first issue of BabySaleSeason's weekly email. Every week, I check prices on ${productViews.length} premium baby products (strollers, car seats, bassinets, monitors, high chairs, carriers and feeding gear) and tell you plainly: **buy now, it's fine, or wait.**

Quick note on honesty: every price below was read from a public retailer page on ${fmtDate(TODAY)}, and we started tracking this week. So for now, our verdicts compare to MSRP and to past sale prices we can source. Real price history builds from here. (${verified} of ${productViews.length} products have a verified price today.)

## ✅ Good prices right now

${good.slice(0, 8).map(line).join('\n')}

<!-- EDIT: personal take for this week -->
**My take:** Stokke is running a sale on its own site right now (Tripp Trapp, Clikk, Nomi, Sleepi Mini). If a Tripp Trapp is on your list, this is a real discount, not a fake "sale." Note that the cheapest Tripp Trapp listing we found (Albee Baby) is one specific color.

## ⏳ Worth waiting for

Black Friday is **${bf.status.daysAway} days away** (${bf.status.occurrence?.label}). These are at full price today with Black Friday close. Where we could source a past sale for the brand, it's on the product page:

${wait.slice(0, 10).map(line).join('\n')}

- **SNOO context:** Last Black Friday it was 30% off at Happiest Baby (about $1,186). ([source](${brands['Happiest Baby'].windows[0].source.url}))
- **Owlet & Nanit:** Both were discounted during Prime Big Deal Days last week: Dream Sock $219.99, Dream Duo 3 $299.99, Nanit $217.49 on Amazon ([source](https://www.thebump.com/a/amazon-prime-day-deals)). If you missed it, Owlet's Black Friday 2025 promo was $100 off the Dream Sock ([source](${brands['Owlet'].windows.find((w) => w.when.startsWith('Black Friday'))!.source.url})).

## 🍼 Feeding gear check (Baby Brezza & co.)

${productViews.filter((p) => p.category === 'feeding' && p.best).map((p) => `- **[${p.name}](${url(p.path)})**: ${fmtMoney(p.best!.price)}, *${p.verdict.label}*. ${p.verdict.reason}`).join('\n')}

Baby Brezza discounts its own site weekly and joined Prime Big Deal Days (Bottle Washer Pro was $239.99 on Amazon Oct 6–7). ([source](https://www.thebump.com/a/amazon-prime-day-deals))

## 📅 Sales on the calendar

${upcoming.map((e) => { const s = eventStatus(e); const when = s.occurrence ? s.occurrence.label : `Typically ${e.typicalMonth} (last: ${fmtDate(s.last!.start)}–${fmtDate(s.last!.end)})`; return `- **${e.name}**: ${when}. [Source](${(s.occurrence ?? s.last)!.sources[0].url})`; }).join('\n')}
${tradeIn ? `\n**Ending soon:** If you traded in a car seat at Target this fall, your 20% Target Circle bonus works through **${fmtDate(tradeIn.redeemUntil!)}**. You can use it twice. ([source](${tradeIn.sources[tradeIn.sources.length - 1].url}))\n` : ''}
## 💡 The deal most people forget: registry completion discounts

For brands that almost never discount (hi, UPPAbaby), a registry completion discount is often your best bet:

${reg.details!.map((d) => `- **${d.who}:** ${d.what} ([source](${d.source.url}))`).join('\n')}

[See the full sale calendar →](${url('/sales-calendar')})

---

*Some links are affiliate links; we may earn a commission at no cost to you. It never changes a verdict. [How our verdicts work](${url('/about#verdicts')}).*

<!-- TODO(owner): add unsubscribe link + physical mailing address (CAN-SPAM) via your email provider's template. -->
`;

fs.mkdirSync('content/newsletter', { recursive: true });
const out = `content/newsletter/issue-${String(issue).padStart(3, '0')}.md`;
fs.writeFileSync(out, md);
console.log('wrote', out);
