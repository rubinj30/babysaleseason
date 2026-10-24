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
import { amazonRegistry, amazonProductLink, sourceHref } from '../src/lib/links';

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
const waitAll = productViews.filter((p) => p.verdict.tone === 'wait' && p.brand !== 'Doona' && p.brand !== 'Baby Brezza' && p.slug !== 'happiest-baby-snoo').sort((a, b) => (b.best?.price ?? 0) - (a.best?.price ?? 0));
const waitBig = waitAll.slice(0, 5);
const snoo = productViews.find((p) => p.slug === 'happiest-baby-snoo')!;
// Verified qualifiers (Oct 17, 2026) for deals that need context to be honest.
// Shown as the compact note on the deal row.
const DEAL_NOTE: Record<string, string> = {
  'stokke-nomi': 'select colors only · final sale',
  'stokke-tripp-trapp': 'includes Baby Set + harness',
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
// Citations only (never a buy link); Amazon URLs get our tag. Buy links in the email go to Amazon via amazonProductLink.
const src = (u: string, label = 'source') => `[${label}](${sourceHref(u)})`;

// Black Friday distance is said once in the section header, so drop it from each line.
const why = (p: ProductView) => p.verdict.reason.replace(/, and Black Friday is \d+ days away\./, '.').replace(/ Black Friday is \d+ days away\./, '');
// A bare "Full price." only repeats the section's premise (Worth waiting for), so it's dropped; anything more informative stays.
const whyExtra = (p: ProductView) => { const w = why(p).trim(); return w === 'Full price.' ? '' : w; };

// ---------- deals ----------
// Top deals: "Good price" first (biggest % below MSRP), then "Fair". Max 5; the button sends readers to the rest.
const dealPool = [...good, ...fair.sort((a, b) => (b.pctBelowMsrp ?? 0) - (a.pctBelowMsrp ?? 0))];
const topDeals = dealPool.slice(0, 5);
const dealNote = (p: ProductView) => {
  if (DEAL_NOTE[p.slug]) return `${Math.round((p.pctBelowMsrp ?? 0) * 100)}% off ${fmtMoney(p.msrp!.amount)} MSRP · ${DEAL_NOTE[p.slug]}`;
  if (p.pctBelowMsrp && p.pctBelowMsrp > 0.005) return `${Math.round(p.pctBelowMsrp * 100)}% off ${fmtMoney(p.msrp!.amount)} MSRP`;
  if (p.verdict.basis === 'history') return 'as low as its best verified sale price';
  return why(p).replace(/\.$/, '');
};
const DEALS_URL = url('/#good-deals'); // home page "Good prices right now" section lists every product rated Good price today

// Brand one-liners: list good/fair individually; otherwise one sentence.
const brandLine = (brand: string, items: ProductView[], catPath: string, extra: string) => {
  const deals = items.filter((p) => p.verdict.tone === 'good' || p.verdict.tone === 'fair');
  const waits = items.filter((p) => p.verdict.tone === 'wait');
  const rest = items.length - deals.length - waits.length;
  const full = waits.every((p) => p.verdict.reason.startsWith('Full price')) ? 'full price' : 'at or near full price';
  if (deals.length) return `**${brand}:** ${deals.map((p) => `[${p.name}](${url(p.path)}) ${fmtMoney(p.best!.price)} at ${where(p)}`).join(', ')}; the rest is ${full}. ${extra}`;
  return `**[${brand}](${url(catPath)}):** no deals. ${waits.length} of ${items.length} items are ${full}${rest ? `, ${rest} too new to call` : ''}. ${extra}`;
};

const goodBrands = [...new Set(good.map((p) => p.brand))];
const subject = `Black Friday is ${weeksToBf} weeks out: what to buy now, what to wait for`;
const preview = topDeals.length
  ? `This week's best: ${topDeals.slice(0, 2).map((p) => `${p.name.replace(/^Stokke /, 'Stokke ')} ${fmtMoney(p.best!.price)}`).join(', ')}. Plus what to hold off on until Black Friday.`
  : `Nothing clears our bar this week. Here's what to wait for.`;

const doonaPlus = doona.find((p) => p.slug === 'doona-plus')!;
const snooBrand = snoo.rows.find((r) => r.retailer === 'brand')!;
const yard = [
  ['SNOO', `30% off, $1,186 ${src(brands['Happiest Baby'].windows[0].source.url)}. List price at Happiest Baby is now ${fmtMoney(snooBrand.latest!.price)}. [Check SNOO on Amazon](${amazonProductLink(snoo).href})`],
  ['UPPAbaby', `about 20% off Vista V3 and select Cruz V3 colors ${src(bw('UPPAbaby', 'Black Friday')!.source.url)}`],
  ['Nuna', `30% off PIPA urbn + MIXX next at Nordstrom ${src(bw('Nuna', 'Cyber Week')!.source.url)}`],
  ['Owlet', `$100 off Dream Sock, $110 off Dream Duo 3 ${src(bw('Owlet', 'Black Friday 2025')!.source.url)}`],
  ['Stokke', `up to 30% off sitewide ${src(bw('Stokke', 'Cyber Week 2025')!.source.url)}`],
];

// ---------- blocks (each renders to markdown and to email HTML) ----------
type Block =
  | { t: 'h2'; text: string } | { t: 'p'; text: string; small?: boolean } | { t: 'ul'; items: string[] }
  | { t: 'deals'; items: ProductView[] } | { t: 'button'; text: string; href: string } | { t: 'hr' } | { t: 'raw'; md: string; html: string };
const B: Block[] = [];
// Intro: the longer personal intro for the first two issues, then the short 2-sentence version.
if (issue <= 2) {
  B.push({ t: 'p', text: `Hi, I'm Jonathan. I have two little kids (our youngest arrived this July), and every time we needed a big piece of gear I asked the same question: buy it now, or wait for a sale? So I built the thing I wanted: a site that checks prices on premium baby gear and tells you plainly whether to **buy now or wait**.` });
  B.push({ t: 'p', text: issue === 1
    ? `That's [BabySaleSeason](${url('/')}), and this is the first email. Once a week or so I'll send what's actually on sale, what's coming up, and what to hold off on. Short, honest, no fake "deals."`
    : `That's [BabySaleSeason](${url('/')}), and this is the second email. Thanks for sticking around! Once a week or so I'll send what's actually on sale, what's coming up, and what to hold off on. Short, honest, no fake "deals."` });
} else {
  B.push({ t: 'p', text: `Hi, I'm Jonathan, a dad of two (our youngest arrived in July). I built [BabySaleSeason](${url('/')}) to answer one question about premium baby gear: buy now, or wait for a sale? Here's this week's answer.` });
}

B.push({ t: 'h2', text: '🔥 Best deals this week' });
if (topDeals.length) B.push({ t: 'deals', items: topDeals });
else B.push({ t: 'p', text: 'Nothing clears our bar this week. That happens, and it\'s useful to know.' });
const stokkeNow = bw('Stokke', 'Right now');
const stokkeEnds = stokkeNow?.detail.match(/ends (\d{1,2})\/(\d{1,2})/);
const stokkeEndIso = stokkeEnds ? `${TODAY.slice(0, 4)}-${stokkeEnds[1].padStart(2, '0')}-${stokkeEnds[2].padStart(2, '0')}` : null;
if (topDeals.some((p) => p.brand === 'Stokke') && stokkeEndIso && TODAY <= stokkeEndIso) B.push({ t: 'p', small: true, text: `Stokke's "up to 20% off" sale ends **${fmtDate(stokkeEndIso, { month: 'short', day: 'numeric' })}** ${src(stokkeNow!.source.url)}. Prices checked ${fmtDate(lastCheck.slice(0, 10))}; they change, so check the link before you buy.` });
else B.push({ t: 'p', small: true, text: `Prices checked ${fmtDate(lastCheck.slice(0, 10))}; they change, so check the link before you buy.` });
B.push({ t: 'button', text: 'See all deals on BabySaleSeason →', href: DEALS_URL });

B.push({ t: 'h2', text: '📅 Coming up' });
B.push({ t: 'p', text: `**Black Friday ${fmtDate(bfOcc.start, { month: 'short', day: 'numeric' })} · Cyber Monday ${fmtDate(bfOcc.end, { month: 'short', day: 'numeric' })}.** Last year, brand sales started about a week early (around ${fmtDate(bfLast!.start, { month: 'short', day: 'numeric' })}) ${src(bfLast!.sources.find((x) => x.url.includes('owletcare'))?.url ?? bfLast!.sources[0].url)}. [Full sale calendar →](${url('/sales-calendar')})` });

B.push({ t: 'h2', text: '⏳ Worth waiting for' });
B.push({ t: 'p', text: `Full price today, with Black Friday ${weeksToBf} weeks away:` });
B.push({ t: 'ul', items: [
  ...waitBig.map((p) => `[${p.name}](${url(p.path)}) **${fmtMoney(p.best!.price)}** at ${where(p)}${whyExtra(p) ? `. ${whyExtra(p)}` : ''}`),
  brandLine('Doona', doona, '/car-seats', `Doona+ at ${fmtMoney(doonaPlus.best!.price)} is now its everyday price (that was its Black Friday 2025 sale price ${src(bw('Doona', 'Black Friday 2025')!.source.url)}).`),
  brandLine('Baby Brezza', brezza, '/feeding', `Its site runs a rotating weekly sale ${src(bw('Baby Brezza', 'Weekly')!.source.url)}.`),
] });
if (waitAll.length > waitBig.length) B.push({ t: 'p', small: true, text: `[${waitAll.length - waitBig.length} more worth waiting for on the site →](${url('/')})` });

B.push({ t: 'h2', text: '📏 What "good" looked like last Black Friday' });
B.push({ t: 'ul', items: yard.map(([k, v]) => `**${k}:** ${v}`) });

B.push({ t: 'h2', text: '🗓️ Due soon? Plan it' });
B.push({ t: 'p', text: `Enter your due date (or baby's birthday) at **[babysaleseason.com/plan](${url('/plan')})** and get a 6-step timeline: what to buy when, and which sales land in each window. No account needed.` });

B.push({ t: 'h2', text: '💡 Registry completion discounts' });
B.push({ t: 'p', text: 'Often the best deal on brands that rarely discount (hi, UPPAbaby):' });
B.push({ t: 'ul', items: reg.details!.map((d) => `**${d.who}:** ${d.what.split(/(?<=\.) /)[0]} ${src(d.source.url)}`) });
B.push({ t: 'p', text: `[Start an Amazon baby registry →](${amazonRegistry()})` });

B.push({ t: 'hr' });
B.push({ t: 'p', text: 'Got a question about a specific stroller, car seat or bottle gadget? Just hit reply. It comes straight to me, and I read every one. And if this was useful, forward it to a friend who\'s expecting.' });
B.push({ t: 'p', text: 'Jonathan · BabySaleSeason' });
B.push({ t: 'hr' });
B.push({ t: 'p', small: true, text: `As an Amazon Associate I earn from qualifying purchases. Some links in this email (including the Amazon registry link) are affiliate links, so I may earn a commission at no extra cost to you. It never changes a verdict. [How our verdicts work](${url('/about#verdicts')}) · [Disclosure](${url('/disclosure')})` });
B.push({ t: 'raw', md: `*You're getting this because you signed up at babysaleseason.com. [Unsubscribe](*|UNSUB|*) · [Update your preferences](*|UPDATE_PROFILE|*)*\n*|LIST:ADDRESSLINE|*`, html: '' });

// ---------- markdown ----------
const dealMd = (p: ProductView) => `- **[${p.name}](${url(p.path)})** · **${fmtMoney(p.best!.price)}** at ${where(p)} · ${dealNote(p)}`;
const mdBody = B.map((b) => {
  switch (b.t) {
    case 'h2': return `## ${b.text}`;
    case 'p': return b.small ? `*${b.text}*` : b.text;
    case 'ul': return b.items.map((i) => `- ${i}`).join('\n');
    case 'deals': return b.items.map(dealMd).join('\n');
    case 'button': return `**[${b.text}](${b.href})**`;
    case 'hr': return '---';
    case 'raw': return b.md;
  }
}).join('\n\n');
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

${mdBody}
`;

// ---------- HTML (Mailchimp "code your own"; inline styles, Gmail/dark-mode friendly) ----------
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const C = { ink: '#1f2a37', muted: '#5b6675', accent: '#2f6f5e', bg: '#f6f3ee', card: '#ffffff', line: '#e6e0d6', deal: '#f3f8f6', price: '#1d5a4a' };
const FONT = 'font-family:Helvetica,Arial,sans-serif;';
function inline(s: string, linkColor = C.accent) {
  const links: string[] = [];
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, h) => { links.push(`<a class="lnk" href="${h}" style="color:${linkColor};text-decoration:underline;">${t}</a>`); return `\u0000${links.length - 1}\u0000`; });
  s = esc(s).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => links[Number(i)].replace(/>([^<]*)</, (m, t) => '>' + t.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>') + '<'));
}
const pH = (t: string, small = false) => `<p class="${small ? 'muted' : 'ink'}" style="margin:0 0 14px;${FONT}font-size:${small ? 13 : 16}px;line-height:1.55;color:${small ? C.muted : C.ink};">${inline(t)}</p>`;
const dealRow = (p: ProductView) => `<tr><td class="deal" style="padding:12px 14px;background:${C.deal};border:1px solid ${C.line};border-radius:8px;" bgcolor="${C.deal}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
<td valign="top" style="${FONT}font-size:15px;line-height:1.35;"><a class="lnk" href="${url(p.path)}" style="color:${C.ink};text-decoration:none;font-weight:bold;">${esc(p.name)}</a><br><span class="muted" style="font-size:13px;color:${C.muted};">${esc(where(p))} · ${esc(dealNote(p))}</span></td>
<td valign="top" align="right" class="price" style="${FONT}font-size:18px;font-weight:bold;color:${C.price};white-space:nowrap;padding-left:10px;">${fmtMoney(p.best!.price)}</td>
</tr></table></td></tr><tr><td height="8" style="font-size:0;line-height:0;">&nbsp;</td></tr>`;
const html = B.map((b) => {
  switch (b.t) {
    case 'h2': return `<h2 class="ink" style="margin:28px 0 12px;${FONT}font-size:19px;line-height:1.3;color:${C.ink};">${inline(b.text)}</h2>`;
    case 'p': return pH(b.text, b.small);
    case 'ul': return `<ul style="margin:0 0 14px;padding-left:20px;">${b.items.map((i) => `<li class="ink" style="margin:0 0 8px;${FONT}font-size:15px;line-height:1.5;color:${C.ink};">${inline(i)}</li>`).join('')}</ul>`;
    case 'deals': return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 8px;">${b.items.map(dealRow).join('\n')}</table>`;
    case 'button': return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 8px;"><tr><td class="btn" bgcolor="${C.accent}" style="background:${C.accent};border-radius:999px;"><a href="${b.href}" style="display:inline-block;padding:12px 22px;${FONT}font-size:15px;font-weight:bold;color:#ffffff;text-decoration:none;border-radius:999px;">${esc(b.text)}</a></td></tr></table>`;
    case 'hr': return `<hr style="border:0;border-top:1px solid ${C.line};margin:24px 0;">`;
    case 'raw': return `<p class="muted" style="margin:0 0 6px;${FONT}font-size:12px;line-height:1.5;color:${C.muted};">You're getting this because you signed up at babysaleseason.com. <a class="lnk" href="*|UNSUB|*" style="color:${C.muted};">Unsubscribe</a> · <a class="lnk" href="*|UPDATE_PROFILE|*" style="color:${C.muted};">Update your preferences</a></p><p class="muted" style="margin:0;${FONT}font-size:12px;line-height:1.5;color:${C.muted};">*|HTML:LIST_ADDRESS_HTML|*</p>`;
  }
}).join('\n');

const doc = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>*|MC:SUBJECT|*</title>
<style>
  :root { color-scheme: light dark; supported-color-schemes: light dark; }
  @media (prefers-color-scheme: dark) {
    .bg { background:#14181c !important; }
    .card { background:#1e242a !important; border-color:#333b44 !important; }
    .deal { background:#1a2b27 !important; border-color:#2f4a43 !important; }
    .ink, .ink a, .deal a { color:#ece9e4 !important; }
    .muted, .muted a { color:#a7b0ba !important; }
    .price { color:#8fd3bd !important; }
    a.lnk { color:#8fd3bd !important; }
  }
  [data-ogsc] .ink { color:#ece9e4 !important; } [data-ogsc] .price { color:#8fd3bd !important; }
  @media only screen and (max-width:480px) { .card { padding:20px 16px 14px !important; } }
</style>
</head>
<body class="bg" style="margin:0;padding:0;background:${C.bg};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(preview)}&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<table role="presentation" class="bg" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.bg}" style="background:${C.bg};">
<tr><td align="center" style="padding:20px 10px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;">
<tr><td style="padding:0 8px 12px;${FONT}font-size:14px;font-weight:bold;"><a href="${url('/')}" style="color:${C.accent};text-decoration:none;">BabySaleSeason</a></td>
<td align="right" style="padding:0 8px 12px;${FONT}font-size:12px;"><a class="lnk" href="*|ARCHIVE|*" style="color:${C.muted};">View in browser</a></td></tr>
<tr><td colspan="2" class="card" bgcolor="${C.card}" style="background:${C.card};border:1px solid ${C.line};border-radius:10px;padding:26px 26px 18px;">
<h1 class="ink" style="margin:0 0 4px;${FONT}font-size:24px;line-height:1.25;color:${C.ink};">${esc(SITE.newsletterName)}</h1>
<p class="muted" style="margin:0 0 18px;${FONT}font-size:13px;color:${C.muted};">Issue #${issue} · ${today}</p>
${html}
</td></tr>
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
