// Renders the batch-1 Pinterest pins (1000x1500 PNG) from HTML with headless Chrome.
// Every figure below comes from data/ (products.json, price-snapshots.jsonl, known-sale-prices.json,
// brands.json, sale-events.json) as published on the guide pages; see pins.md for sources per pin.
// Run from the repo root: node marketing/pinterest/batch-1/render.mjs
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
'01-when-car-seats-go-on-sale': shell(`
<div class="kicker">Car seat timing</div>
<h1>When do car seats <em>go on sale?</em></h1>
<p class="sub">Premium seats rarely discount. These are the windows that actually happened.</p>
<div class="rows">
${row('Late Nov', 'Black Friday &amp; Cyber Week', 'Up to 40% off select Cybex car seats in 2025')}
${row('April &amp; Sept', 'Target Car Seat Trade-In', '20% Target Circle bonus for any old seat')}
${row('Cyber Week', 'Nuna at Nordstrom, 2025', '30% off the PIPA urbn + MIXX next travel system')}
${row('Last 2 months', 'Registry completion discount', '15% off what’s left at Amazon, Target, Babylist')}
</div>
<div class="tip"><b>Don’t wait too long:</b> have the infant seat installed about a month before your due date, sale or not.</div>
`, 'Month-by-month guide'),

'02-when-strollers-go-on-sale': shell(`
<div class="kicker">Stroller timing</div>
<h1>When do strollers <em>go on sale?</em></h1>
<p class="sub">Real, sourced stroller discounts and when they landed.</p>
<div class="rows">
${row('Late Nov', 'Black Friday 2025', '~20% off UPPAbaby Vista V3 &amp; select Cruz V3 · up to 30% off Stokke sitewide')}
${row('Early Oct', 'Prime Big Deal Days 2026', 'Stokke YOYO³ $399.20 on Amazon (was $499.99)')}
${row('April &amp; Sept', 'Target Car Seat Trade-In', 'The 20% bonus covers strollers too')}
${row('Last 2 months', 'Registry completion', '15% off what’s left on your registry')}
</div>
<div class="tip"><b>Watch the “was” price:</b> UPPAbaby cut list prices in Sept 2025 (Vista V3 $1,199.99 → $999.99), so deals quoted against old prices overstate savings.</div>
`, 'See the full guide', C.skySoft),

'03-black-friday-baby-gear-2026': shell(`
<div class="kicker">Nov 27 · Cyber Monday Nov 30</div>
<h1 style="font-size:84px">Black Friday baby gear 2026: <em>what to watch</em></h1>
<p class="sub">What went on sale last year (verified):</p>
<div class="rows" style="gap:14px">
${row('SNOO', '30% off at Happiest Baby', 'Black Friday 2024 and 2025')}
${row('Cybex', 'Up to 40% off', 'Select car seats on its US site')}
${row('Stokke', 'Up to 30% off sitewide', 'Ran through Dec 8, 2025')}
${row('UPPAbaby', 'About 20% off', 'Vista V3 &amp; select Cruz V3 colors at retailers')}
${row('Owlet', '$100 off Dream Sock', '$110 off Dream Duo 3')}
</div>
<div class="tip" style="background:${C.roseSoft}"><b style="color:${C.rose}">Shortlist early:</b> many 2025 deals started around Nov 20. A repeat isn’t guaranteed.</div>
`, 'Prices to beat', C.roseSoft),

'04-baby-gear-sales-calendar': shell(`
<div class="kicker">Save for later</div>
<h1 style="font-size:84px">Baby gear sale calendar <em>by month</em></h1>
<div class="rows" style="gap:10px;margin-top:30px">
${['Late March|Amazon Big Spring Sale', 'April|Target Car Seat Trade-In (20%)', 'June–July|Amazon Prime Day', 'July–Aug|Nordstrom Anniversary Sale', 'September|Target Car Seat Trade-In (20%)', 'October|Prime Big Deal Days: monitors, carriers', 'Late Nov|Black Friday: strollers, car seats, SNOO', 'Your last 2 months|Registry completion: 15% off']
  .map((s, i) => { const [m, e] = s.split('|'); const hot = i === 6; return `<div class="row" style="padding:14px 26px;${hot ? `background:${C.clay};border-color:${C.clay};color:${C.paper}` : ''}"><div class="when" style="flex-basis:250px;font-size:25px;${hot ? `color:${C.paper}` : ''}">${m}</div><div class="what"><b style="font-size:31px">${e}</b></div></div>`; }).join('')}
</div>
<div class="tip" style="margin-top:auto">Based on 2025–2026 dates. Next year’s dates aren’t announced yet.</div>
`, 'Full calendar', C.sageSoft),

'05-registry-completion-discounts': shell(`
<div class="kicker">Registry hack</div>
<h1>The 15% registry discount, <em>explained</em></h1>
<p class="sub">Often the best deal on brands that rarely go on sale.</p>
<div class="rows" style="gap:14px">
${row('Amazon', '15% off · up to $300', 'Opens 60 days before your arrival date')}
${row('Target', '15% off storewide', 'Circle offer from 8 weeks before · usable twice')}
${row('Babylist', '15% off · up to $600', 'Opens 60 days before · excludes Nuna')}
</div>
<div class="row" style="margin-top:40px;background:${C.honeySoft};border-color:${C.honeySoft}"><div class="what"><span style="margin:0;color:${C.ink}">Example: 15% of a $899.99 UPPAbaby Vista V3</span><b class="big" style="font-size:64px;margin-top:4px">≈ $135 off</b></div></div>
<div class="tip">Caps and exclusions apply. Rules checked Oct 30, 2026.</div>
`, 'Compare the rules'),

'06-snoo-price-history': shell(`
<div class="kicker">Price history</div>
<h1>Will SNOO be <em style="white-space:nowrap">30% off</em> again?</h1>
<p class="sub">Happiest Baby took 30% off SNOO for Black Friday 2024 and 2025.</p>
<div style="margin-top:56px;display:flex;flex-direction:column;gap:30px">
${[['Black Friday 2025', 1186.5, '$1,186.50', C.sage], ['Regular price, 2025', 1695, 'about $1,695', C.muted], ['Today (Nov 1, 2026)', 1995, '$1,995', C.clay]]
  .map(([l, v, t, c]) => `<div><div style="display:flex;justify-content:space-between;font-size:29px;font-weight:600;margin-bottom:10px"><span>${l}</span><span class="big" style="font-size:40px;color:${c}">${t}</span></div><div style="height:34px;border-radius:17px;background:${C.line}"><div style="height:34px;border-radius:17px;width:${(v / 1995 * 100).toFixed(1)}%;background:${c}"></div></div></div>`).join('')}
</div>
<div class="row" style="margin-top:34px"><div class="what"><b>If 30% off comes back on $1,995: $1,396.50</b><span>Our math, not an announced price. No 2026 SNOO deal yet.</span></div></div>
<div class="tip">Black Friday is Nov 27, 2026. Last year’s SNOO deal started more than a week early.</div>
`, 'SNOO price tracker', C.sageSoft),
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
