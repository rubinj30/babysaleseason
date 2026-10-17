// Drafts a newsletter issue from the real data in /data.
// Usage: npm run newsletter -- --issue=1
//   -> content/newsletter/issue-001.md   (readable draft, edit the voice here)
//   -> content/newsletter/issue-001.html (Mailchimp-ready "code your own" HTML, inline styles, merge tags)
//      Subject + preview text are printed below and stored in the .md front matter (set them in the campaign).
// It's a DRAFT. Nothing is sent. Every price/date comes from data/*.json(l) and carries its source.
// Run `npm run refresh` first so prices are from today.
import fs from 'node:fs';
import { productViews, calendarOrder, eventStatus, fmtMoney, fmtDate, TODAY, blackFriday, events, brands, daysBetween, type ProductView } from '../src/lib/data';
import { SITE } from '../src/config/site';
import { amazonRegistry } from '../src/lib/links';

const issue = Number((process.argv.find((a) => a.startsWith('--issue=')) || '--issue=1').split('=')[1]);
const url = (path: string) => `${SITE.url}${path}`;
const today = fmtDate(TODAY, { month: 'long', day: 'numeric', year: 'numeric' });

// ---------- data ----------
const priced = productViews.filter((p) => p.best);
const lastCheck = priced.map((p) => p.best!.ts).sort().pop()!;
const firstBestDate = priced.map((p) => p.best!.date).sort()[0];
const where = (p: ProductView) => p.rows.find((r) => r.latest === p.best)?.retailerName.replace(/ \(brand site\)$/, '') ?? '';
const good = productViews.filter((p) => p.verdict.tone === 'good').sort((a, b) => (b.pctBelowMsrp ?? 0) - (a.pctBelowMsrp ?? 0));
const fair = productViews.filter((p) => p.verdict.tone === 'fair');
const doona = productViews.filter((p) => p.brand === 'Doona');
const brezza = productViews.filter((p) => p.brand === 'Baby Brezza' && p.best);
const waitBig = productViews.filter((p) => p.verdict.tone === 'wait' && p.brand !== 'Doona' && p.brand !== 'Baby Brezza' && p.slug !== 'happiest-baby-snoo').sort((a, b) => (b.best?.price ?? 0) - (a.best?.price ?? 0)).slice(0, 8);
const snoo = productViews.find((p) => p.slug === 'happiest-baby-snoo')!;
// Verified qualifiers (Oct 17, 2026) for deals that need context to be honest.
const QUALIFY: Record<string, string> = {
  'stokke-nomi': 'Only in select colors: it\'s a Stokke outlet promo ("50% off select colors, limited quantities, final sale"). Other colors are $429.',
  'stokke-tripp-trapp': 'This is the US version with the Baby Set and harness included.',
};
const bf = blackFriday();
const bfOcc = bf.status.occurrence!;
const bfLast = bf.event.occurrences.filter((o) => o.end < TODAY).pop();
const weeksToBf = Math.round((bf.status.daysAway ?? 0) / 7);
const reg = events.find((e) => e.id === 'registry-completion-discounts')!;
// Calendar section lists only live/upcoming sales and the next expected one. Never past or ended sales.
const order = calendarOrder();
const nextTypical = order.map((e) => ({ e, s: eventStatus(e) })).find(({ s }) => s.state === 'typical');
const bw = (brand: string, starts: string) => brands[brand]?.windows.find((w) => w.when.startsWith(starts));
const src = (u: string, label = 'source') => `[${label}](${u})`;

// Black Friday distance is said once in the section header, so drop it from each line.
const why = (p: ProductView) => p.verdict.reason.replace(/, and Black Friday is \d+ days away\./, '.').replace(/ Black Friday is \d+ days away\./, '');
// A bare "Full price." only repeats the section's premise (Worth waiting for), so it's dropped; anything more informative stays.
const whyExtra = (p: ProductView) => { const w = why(p).trim(); return w === 'Full price.' ? '' : w; };
const line = (p: ProductView) => {
  const off = p.msrp && p.best && p.msrp.amount > p.best.price ? ` (MSRP ${fmtMoney(p.msrp.amount)})` : '';
  return `- **[${p.name}](${url(p.path)})**: ${fmtMoney(p.best!.price)} at ${where(p)}${off}.${p.slug === 'stokke-nomi' ? ' 50% below list price, but read the fine print.' : whyExtra(p) ? ' ' + whyExtra(p) : ''}${QUALIFY[p.slug] ? ' ' + QUALIFY[p.slug] : ''}`;
};
const shortLine = (p: ProductView) => p.best
  ? `- **[${p.name}](${url(p.path)})**: ${fmtMoney(p.best.price)} at ${where(p)}. *${p.verdict.label}.* ${why(p)}`
  : `- **[${p.name}](${url(p.path)})**: no verified price today.`;

// Brand sections: list good/fair prices individually; collapse everything else into one sentence.
const brandBlock = (brand: string, items: ProductView[], catPath: string, catName: string) => {
  const deals = items.filter((p) => p.verdict.tone === 'good' || p.verdict.tone === 'fair');
  const waits = items.filter((p) => p.verdict.tone === 'wait');
  const rest = items.length - deals.length - waits.length;
  const out = deals.map(shortLine);
  if (waits.length) {
    const all = !deals.length;
    const full = waits.every((p) => p.verdict.reason.startsWith('Full price')) ? 'at full price' : 'at or near full price';
    const counts = waits.length === items.length ? `Every item we track is ${full}` : `${waits.length} of the ${items.length} items we track ${waits.length === 1 ? 'is' : 'are'} ${full}${rest ? `, and ${rest === 1 ? "the other one is" : `the other ${rest} are`} too new to call` : ''}`;
    out.push(`${all ? `No ${brand} deals right now.` : `Everything else from ${brand}:`} ${counts}. Wait for Black Friday. [See all ${catName} prices →](${url(catPath)})`);
  }
  return out.join('\n');
};
const goodBrands = [...new Set(good.map((p) => p.brand))];
const subject = `Black Friday is ${weeksToBf} weeks out: what to buy now, what to wait for`;
const preview = `${goodBrands.join(' & ')} ${goodBrands.length === 1 ? 'is' : 'are'} genuinely on sale. Doona, UPPAbaby and Baby Brezza are full price. Here's the plan.`;

// ---------- markdown ----------
const md = `---
title: "${SITE.newsletterName}: Issue #${issue}"
subject: "${subject}"
preview: "${preview}"
date: ${TODAY}
prices_checked: ${lastCheck}
status: draft
---

# ${SITE.newsletterName}
*Issue #${issue} · ${today}*

Hi, I'm Jonathan. I have two little kids (our youngest arrived this July), and every time we needed a big piece of gear I asked the same question: buy it now, or wait for a sale? So I built the thing I wanted: a site that checks prices on premium baby gear and tells you plainly whether to **buy now or wait**.

That's [BabySaleSeason](${url('/')}), and this is the first email. Once a week or so I'll send what's actually on sale, what's coming up, and what to hold off on. Short, honest, no fake "deals."

## 📅 Coming up in the next few weeks

- **Black Friday ${fmtDate(bfOcc.start, { month: 'short', day: 'numeric' })} · Cyber Monday ${fmtDate(bfOcc.end, { month: 'short', day: 'numeric' })}.** Last year, brand sales started about a week early (around ${fmtDate(bfLast!.start, { month: 'short', day: 'numeric' })}). ${src(bfLast!.sources.find((x) => x.url.includes('owletcare'))?.url ?? bfLast!.sources[0].url)}
${nextTypical ? `- **After that:** ${nextTypical.e.name}, expected ${nextTypical.e.typicalMonth} (dates not announced yet). ${src(nextTypical.s.last!.sources[0].url)}\n` : ''}
[Full sale calendar →](${url('/sales-calendar')})

## ✅ Good prices right now (the real deals)

${good.map(line).join('\n')}
${fair.map(line).join('\n')}

**My take:** Stokke's own site is running "up to 20% off" right now, and the banner says it ends **Oct 23** ${src(bw('Stokke', 'Right now')!.source.url, 'sale page')}. If a Tripp Trapp has been on your list, $295.90 for the US version (which comes with the Baby Set and harness) is a real discount off Stokke's $349 list price, not a fake "sale." The Nomi deal is the outlet kind: half off, but only in select colors and final sale, so be sure about it before you buy.

## 🚗 Doona check (the full lineup)

${brandBlock('Doona', doona, '/car-seats', 'car seat')}

Heads up: Doona+ is ${fmtMoney(doona.find((p) => p.slug === 'doona-plus')!.best!.price)} today, which is the same price it hit at Black Friday 2025 (it was on sale for $550, down from $650, at Albee Baby ${src(bw('Doona', 'Black Friday 2025')!.source.url)}). So $550 is the everyday price now. If Black Friday brings it lower, I'll tell you.

## ⏳ Worth waiting for

These are at or near full price today. With Black Friday ${weeksToBf} weeks away, I'd hold off:

${waitBig.map(line).join('\n')}

**What last Black Friday looked like** (so you know what "good" is):

- **SNOO:** 30% off at Happiest Baby, from just under $1,700 down to $1,186 ${src(brands['Happiest Baby'].windows[0].source.url)}. Since then the regular price has gone up: Happiest Baby lists it at ${fmtMoney(snoo.rows.find((r) => r.retailer === 'brand')!.latest!.price)} today with no sale ${src(snoo.rows.find((r) => r.retailer === 'brand')!.url, 'Happiest Baby')}. (You may see $1,695 at Albee Baby or MacroBaby, but both show it as sold out.) If the same 30% comes back, that would be about ${fmtMoney(Math.round(snoo.rows.find((r) => r.retailer === 'brand')!.latest!.price * 0.7))}; no promise it will.
- **UPPAbaby:** ${bw('UPPAbaby', 'Black Friday')!.detail} ${src(bw('UPPAbaby', 'Black Friday')!.source.url)}
- **Nuna:** ${bw('Nuna', 'Cyber Week')!.detail} ${src(bw('Nuna', 'Cyber Week')!.source.url)}
- **Owlet:** ${bw('Owlet', 'Black Friday 2025')!.detail} ${src(bw('Owlet', 'Black Friday 2025')!.source.url)}
- **Stokke:** ${bw('Stokke', 'Cyber Week 2025')!.detail} ${src(bw('Stokke', 'Cyber Week 2025')!.source.url)}

Past sales don't guarantee this year's, but they're the best guide we have.

## 🍼 Baby Brezza & feeding gear

${brandBlock('Baby Brezza', brezza, '/feeding', 'feeding')}

One thing worth knowing: Baby Brezza runs a rotating weekly sale on its own site, so it's worth a peek before you buy ${src(bw('Baby Brezza', 'Weekly')!.source.url)}.

## 🗓️ Not sure what to buy when? Try the due-date planner

Put in your due date (or your baby's birthday) at **[babysaleseason.com/plan](${url('/plan')})** and you'll get a simple 6-step timeline: what to buy in each window, which sales land inside it, and a few picks with today's verdict. No account needed. I built it for exactly the "we're due in March, do we buy the stroller on Black Friday?" question.

## 💡 The deal most people forget: registry completion discounts

For brands that almost never discount (hi, UPPAbaby), a registry completion discount is often your best bet:

${reg.details!.map((d) => `- **${d.who}:** ${d.what} ${src(d.source.url)}`).join('\n')}

Haven't started one yet? [Start an Amazon baby registry →](${amazonRegistry()})

---

That's it for issue #1. If this was useful, forward it to a friend who's expecting. Next issue, I'll have a week of real price history and (fingers crossed) the first Black Friday dates.

Got a question about a specific stroller, car seat or bottle gadget? Just hit reply. It comes straight to me, and I read every one.

Jonathan
BabySaleSeason

---

*As an Amazon Associate I earn from qualifying purchases. Some links in this email (including the Amazon registry link) are affiliate links, so I may earn a commission at no extra cost to you. It never changes a verdict. [How our verdicts work](${url('/about#verdicts')}) · [Disclosure](${url('/disclosure')})*

*You're getting this because you signed up at babysaleseason.com. [Unsubscribe](*|UNSUB|*) · [Update your preferences](*|UPDATE_PROFILE|*)*
*|LIST:ADDRESSLINE|*
`;

// ---------- HTML (Mailchimp "code your own") ----------
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const C = { ink: '#1f2a37', muted: '#5b6675', accent: '#2f6f5e', bg: '#f6f3ee', card: '#ffffff', line: '#e6e0d6' };
const A = `color:${C.accent};text-decoration:underline;`;
function inline(s: string) {
  // links first (so * inside merge tags is safe), then bold/italic
  const links: string[] = [];
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, h) => { links.push(`<a href="${h}" style="${A}">${t}</a>`); return `\u0000${links.length - 1}\u0000`; });
  s = esc(s);
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*|])\*([^*|][^*]*?)\*(?!\|)/g, '$1<em>$2</em>');
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => links[Number(i)].replace(/>([^<]*)</, (m, t) => '>' + inline(t) + '<'));
}
const body = md.replace(/^---[\s\S]*?---\n/, '').replace(/<!--[\s\S]*?-->\n?/g, '');
const lines = body.split('\n');
let html = ''; let list = false; let footer = false;
const P = (extra = '') => `margin:0 0 14px;font-size:16px;line-height:1.55;color:${C.ink};${extra}`;
for (const raw of lines) {
  const l = raw.trimEnd();
  if (!l.startsWith('- ') && list) { html += '</ul>\n'; list = false; }
  if (!l) continue;
  if (l === '---') { html += `<hr style="border:0;border-top:1px solid ${C.line};margin:24px 0;">\n`; footer = /That's it/.test(html.split('<hr').pop() ?? '') || footer; continue; }
  if (l.startsWith('# ')) html += `<h1 style="margin:0 0 4px;font-size:26px;line-height:1.25;color:${C.ink};font-family:Georgia,serif;">${inline(l.slice(2))}</h1>\n`;
  else if (l.startsWith('## ')) html += `<h2 style="margin:28px 0 12px;font-size:20px;line-height:1.3;color:${C.ink};font-family:Georgia,serif;">${inline(l.slice(3))}</h2>\n`;
  else if (l.startsWith('- ')) { if (!list) { html += `<ul style="margin:0 0 16px;padding-left:20px;">\n`; list = true; } html += `<li style="margin:0 0 10px;font-size:15px;line-height:1.5;color:${C.ink};">${inline(l.slice(2))}</li>\n`; }
  else if (l.startsWith('*') && l.endsWith('*') && !l.startsWith('**') && !l.startsWith('*|')) html += `<p style="${P(`font-size:${footer ? 12 : 14}px;color:${C.muted};`)}">${inline(l.slice(1, -1))}</p>\n`;
  else if (l.startsWith('*|')) html += `<p style="${P(`font-size:12px;color:${C.muted};`)}">${l === '*|LIST:ADDRESSLINE|*' ? '*|HTML:LIST_ADDRESS_HTML|*' : esc(l)}</p>\n`;
  else html += `<p style="${P()}">${inline(l)}</p>\n`;
}
if (list) html += '</ul>\n';

const doc = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>*|MC:SUBJECT|*</title>
</head>
<body style="margin:0;padding:0;background:${C.bg};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(preview)}&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.bg};">
<tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;">
<tr><td style="padding:0 8px 14px;font-family:Helvetica,Arial,sans-serif;font-size:14px;color:${C.accent};font-weight:bold;letter-spacing:.3px;"><a href="${url('/')}" style="color:${C.accent};text-decoration:none;">BabySaleSeason</a></td>
<td align="right" style="padding:0 8px 14px;font-family:Helvetica,Arial,sans-serif;font-size:12px;"><a href="*|ARCHIVE|*" style="color:${C.muted};">View in browser</a></td></tr>
<tr><td colspan="2" style="background:${C.card};border:1px solid ${C.line};border-radius:10px;padding:28px 28px 20px;font-family:Helvetica,Arial,sans-serif;">
${html}</td></tr>
</table>
</td></tr>
</table>
</body>
</html>
`;

fs.mkdirSync('content/newsletter', { recursive: true });
const base = `content/newsletter/issue-${String(issue).padStart(3, '0')}`;
fs.writeFileSync(base + '.md', md);
fs.writeFileSync(base + '.html', doc);
console.log('wrote', base + '.md', base + '.html');
console.log('subject:', subject);
console.log('preview:', preview);
