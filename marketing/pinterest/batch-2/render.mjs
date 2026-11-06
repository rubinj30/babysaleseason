// Renders the batch-2 Pinterest pins (1000x1500 PNG) from HTML with headless Chrome.
// Every figure below comes from data/ (products.json, price-snapshots.jsonl, known-sale-prices.json,
// brands.json, sale-events.json) as published on the guide pages; see pins.md for sources per pin.
// Run from the repo root: node marketing/pinterest/batch-2/render.mjs
import fs from 'node:fs'; import path from 'node:path'; import { chromium } from 'playwright';
const OUT = path.dirname(new URL(import.meta.url).pathname);
const C = { cream:'#fbf7f1', paper:'#fffdf9', ink:'#2d2a32', muted:'#6b6470', line:'#ebe3d8', clay:'#c2754f', clayDark:'#9e5a3a', sage:'#4f7a5f', sageSoft:'#e6efe7', honey:'#b8862b', honeySoft:'#f8eed8', rose:'#b5524f', roseSoft:'#f7e3e0', skySoft:'#e8eef5' };
const logo = `<svg width="44" height="44" viewBox="0 0 32 32"><circle cx="16" cy="16" r="15" fill="${C.clay}"/><path d="M9 18c2 3 4.5 4.5 7 4.5S21 21 23 18" stroke="${C.paper}" stroke-width="2.4" fill="none" stroke-linecap="round"/><circle cx="11.5" cy="12.5" r="1.8" fill="${C.paper}"/><circle cx="20.5" cy="12.5" r="1.8" fill="${C.paper}"/></svg>`;
const css = `
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:1000px;height:1500px}
body{background:${C.cream};color:${C.ink};font-family:'Inter',sans-serif;-webkit-font-smoothing:antialiased;display:flex;flex-direction:column;padding:60px 72px 50px;position:relative;overflow:hidden}
.serif{font-family:'Source Serif Pro','Iowan Old Style',Georgia,serif}
.top{display:flex;align-items:center;gap:14px;font-family:'Source Serif Pro',serif;font-weight:600;font-size:32px}
.kicker{margin-top:44px;display:inline-block;align-self:flex-start;background:${C.clay};color:${C.paper};font-weight:700;font-size:26px;letter-spacing:.08em;text-transform:uppercase;padding:10px 20px;border-radius:999px}
h1{font-family:'Source Serif Pro',serif;font-weight:700;font-size:96px;line-height:1.02;letter-spacing:-.02em;margin-top:26px}
h1 em{font-style:normal;color:${C.clayDark}}
.sub{font-size:33px;line-height:1.35;color:${C.muted};margin-top:22px}
.rows{margin-top:36px;display:flex;flex-direction:column;gap:18px}
.row{background:${C.paper};border:2px solid ${C.line};border-radius:26px;padding:20px 28px;display:flex;gap:24px;align-items:center}
.when{flex:0 0 190px;font-weight:800;font-size:27px;line-height:1.15;text-transform:uppercase;letter-spacing:.03em;color:${C.clayDark}}
.what b{display:block;font-size:34px;font-weight:700;line-height:1.15}
.what span{display:block;font-size:27px;color:${C.muted};line-height:1.3;margin-top:5px}
.big{font-family:'Source Serif Pro',serif;font-weight:700}
.tip{margin-top:auto;background:${C.sageSoft};color:${C.ink};border-radius:22px;padding:22px 28px;font-size:27px;line-height:1.35}
.tip b{color:${C.sage}}
.foot{display:flex;justify-content:space-between;align-items:center;margin-top:26px;padding-top:22px;border-top:2px solid ${C.line}}
.url{font-weight:700;font-size:30px;color:${C.ink}}
.cta{font-weight:700;font-size:27px;color:${C.paper};background:${C.ink};padding:14px 26px;border-radius:999px}
.blob{position:absolute;border-radius:50%;z-index:-1}
`;
const shell = (body, cta, accent = C.honeySoft) => `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>
<div class="blob" style="width:620px;height:620px;right:-260px;top:-240px;background:${accent}"></div>
<div class="top">${logo}BabySaleSeason</div>
${body}
<div class="foot"><span class="url">babysaleseason.com</span><span class="cta">${cta} →</span></div>
</body></html>`;
const row = (when, what, detail) => `<div class="row"><div class="when">${when}</div><div class="what"><b>${what}</b>${detail ? `<span>${detail}</span>` : ''}</div></div>`;

const pins = {
'01-target-car-seat-trade-in': shell(`
<div class="kicker">Twice a year</div>
<h1 style="font-size:84px">Target Car Seat Trade-In <em>2026 dates</em></h1>
<p class="sub">Drop off any old car seat → get a 20% Target Circle bonus on new baby gear.</p>
<div class="rows" style="gap:14px">
${row('Apr 19–May 2', 'Spring 2026 window', 'Announced by Target')}
${row('Sept 20–Oct 3', 'Fall 2026 window', 'Bonus usable through Oct 17')}
${row('What it covers', 'Car seats &amp; strollers', 'Plus travel systems, bases, select baby home gear')}
${row('The catch', 'One bonus per Circle account', 'Usable twice · some brands excluded')}
</div>
<div class="tip"><b>Stack it:</b> the 20% bonus stacks with other Target offers. Check exclusions (UPPAbaby was out in fall 2026).</div>
`, 'Full trade-in guide', C.skySoft),

'02-doona-plus-price-history': shell(`
<div class="kicker">Price history</div>
<h1 style="font-size:84px">Doona+ Black Friday: <em>what’s a real deal?</em></h1>
<p class="sub">$550 used to be the sale price. Now it’s everyday.</p>
<div style="margin-top:40px;display:flex;flex-direction:column;gap:26px">
${[['BF 2025 · Albee Baby (was $650)', 550, '$550', C.sage], ['Today · doona.com / MacroBaby / Albee', 550, '$550', C.clay]]
  .map(([l, v, t, c]) => `<div><div style="display:flex;justify-content:space-between;font-size:28px;font-weight:600;margin-bottom:10px"><span>${l}</span><span class="big" style="font-size:40px;color:${c}">${t}</span></div><div style="height:34px;border-radius:17px;background:${C.line}"><div style="height:34px;border-radius:17px;width:${(v / 650 * 100).toFixed(1)}%;background:${c}"></div></div></div>`).join('')}
</div>
<div class="row" style="margin-top:28px;background:${C.honeySoft};border-color:${C.honeySoft}"><div class="what"><b>A real 2026 deal needs to beat $550</b><span>doona.com now lists $550 as everyday (checked Nov 6, 2026). A “sale” to $550 isn’t special anymore.</span></div></div>
<div class="tip">Black Friday is Nov 27, 2026. Watch for prices under today’s $550 everyday.</div>
`, 'Doona+ tracker', C.honeySoft),

'03-owlet-dream-sock-price-history': shell(`
<div class="kicker">Price history</div>
<h1 style="font-size:84px">Owlet Dream Sock: <em>prices to beat</em></h1>
<p class="sub">Brand list $299.99. Here’s what recent sales actually hit.</p>
<div class="rows" style="gap:14px">
${row('Today', 'Brand / MacroBaby $299.99', 'Snapshot Nov 6, 2026')}
${row('Oct 6–7', 'Prime Big Deal Days', 'Amazon $219.99 (was $299.99)')}
${row('Nov 20–Dec 2', 'Black Friday 2025', '$100 off Dream Sock on owletcare.com')}
${row('Same window', 'Dream Duo 3', '$110 off on Owlet’s site')}
</div>
<div class="tip" style="background:${C.roseSoft}"><b style="color:${C.rose}">For BF 2026:</b> a real deal needs to beat $299.99 — last year was $100 off, and October already hit $219.99.</div>
`, 'Owlet price tracker', C.roseSoft),

'04-nanit-pro-sale-windows': shell(`
<div class="kicker">Monitor timing</div>
<h1 style="font-size:84px">When Nanit <em>actually</em> goes on sale</h1>
<p class="sub">Brand list $289.99 today. Monitors move most in October and late November.</p>
<div class="rows" style="gap:14px">
${row('Today', 'Brand site $289.99', 'Snapshot Nov 6, 2026')}
${row('Oct 6–7', 'Prime Big Deal Days 2026', 'Amazon $217.49 (was $289.99)')}
${row('Cyber Week', 'Amazon, 2025', 'Up to 40% off Nanit monitors')}
${row('Also watch', 'Prime Day (June)', 'Nanit runs its own site sale too')}
</div>
<div class="tip"><b>Next big window:</b> Black Friday Nov 27 / Cyber Monday Nov 30, 2026. Shortlist now so you know what beats $289.99.</div>
`, 'Nanit sale guide', C.sageSoft),

'05-ergobaby-black-friday': shell(`
<div class="kicker">Carriers · Black Friday</div>
<h1 style="font-size:84px">Ergobaby Omni Classic: <em>deal history</em></h1>
<p class="sub">Brand list ~$179. Carriers get deep cuts around the holidays.</p>
<div class="rows" style="gap:14px">
${row('List', 'Omni Classic ~$179', 'Brand site · Nov 6, 2026')}
${row('Oct 6–7', 'Prime Big Deal Days', 'Amazon $128.24 (was $179)')}
${row('Holiday ’25', 'Up to 40% off select', 'Ergobaby carriers through Dec 31, 2025')}
${row('Math check', '40% of $179 ≈ $107', 'Our math · not an announced 2026 price')}
</div>
<div class="tip"><b>Watch for:</b> a holiday site sale like 2025’s, or an Amazon cut under $128. MacroBaby’s $180 listing is OOS — use the brand $179.</div>
`, 'Ergobaby deals', C.honeySoft),

'06-baby-brezza-bottle-washer-pro': shell(`
<div class="kicker">Price history</div>
<h1 style="font-size:80px">Baby Brezza Bottle Washer Pro: <em>what sales hit</em></h1>
<p class="sub">Brand / MacroBaby list $299.99 today (Nov 6, 2026).</p>
<div class="rows" style="gap:14px">
${row('Today', 'Brand &amp; MacroBaby', '$299.99 in stock')}
${row('Oct 6–7', 'Prime Big Deal Days', 'Amazon $239.99 (was $299.99)')}
${row('June 2026', 'Prime Day', 'About 25% off ($75 off) on Amazon')}
${row('Ongoing', 'Brand weekly sale', 'Rotating picks on babybrezza.com')}
</div>
<div class="tip"><b>Price to beat for BF:</b> $299.99 everyday. October already hit $239.99 — that’s the bar for a real deal.</div>
`, 'Bottle Washer tracker', C.skySoft),

'07-black-friday-shortlist-2026': shell(`
<div class="kicker">Checklist · before Nov 27</div>
<h1 style="font-size:72px">Black Friday baby gear: <em>lock your shortlist</em></h1>
<p class="sub">Know today’s prices to beat. Don’t invent 2026 deal prices.</p>
<div class="rows" style="gap:10px;margin-top:24px">
${[
  ['SNOO', 'Today $1,995 · BF ’25 was $1,186.50'],
  ['Owlet Sock', 'Today $299.99 · BF ’25 was $100 off'],
  ['Vista V3', 'Brand today $899.99'],
  ['Doona+', 'Everyday $550 (was the BF ’25 “sale”)'],
  ['Stokke', 'Up to 30% sitewide in 2025'],
].map(([a,b]) => `<div class="row" style="padding:14px 24px"><div class="when" style="flex-basis:170px;font-size:24px">${a}</div><div class="what"><b style="font-size:28px">${b}</b></div></div>`).join('')}
</div>
<div class="tip" style="background:${C.roseSoft};margin-top:18px"><b style="color:${C.rose}">Do this now:</b> shortlist → note today’s prices → watch ~Nov 20 early starts (2025 pattern). BF Nov 27 · CM Nov 30, 2026.</div>
`, 'BF shortlist', C.roseSoft),
};

const exe = ['/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
const browser = await chromium.launch(exe ? { executablePath: exe } : {});
const page = await browser.newPage({ viewport: { width: 1000, height: 1500 }, deviceScaleFactor: 1 });
for (const [name, html] of Object.entries(pins)) {
  await page.setContent(html, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  const overflow = await page.evaluate(() => document.body.scrollHeight > 1500);
  await page.screenshot({ path: path.join(OUT, name + '.png'), clip: { x: 0, y: 0, width: 1000, height: 1500 } });
  console.log(name, overflow ? 'OVERFLOW' : 'ok');
}
await browser.close();
