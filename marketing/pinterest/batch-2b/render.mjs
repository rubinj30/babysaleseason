// Renders the batch-2b Pinterest pins (1000x1500 PNG) from HTML with headless Chrome.
// Every figure below comes from data/ (products.json, price-snapshots.jsonl, known-sale-prices.json,
// brands.json, sale-events.json) as published on the guide pages; see pins.md for sources per pin.
// Run from the repo root: node marketing/pinterest/batch-2b/render.mjs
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
'01-uppababy-vista-v3-black-friday': shell(`
<div class="kicker">Rare sale alert</div>
<h1 style="font-size:84px">UPPAbaby Vista V3: <em>Black Friday is the window</em></h1>
<p class="sub">UPPAbaby almost never discounts. Black Friday 2025 was the exception.</p>
<div class="rows" style="gap:14px">
${row('Today', 'Brand site $899.99–$999.99', 'Varies by color · MacroBaby $999.99 (Nov 6, 2026)')}
${row('BF 2025', 'About 20% off', 'Vista V3 + select Cruz V3 colors at retailers')}
${row('Nov 27', 'Black Friday 2026', 'Cyber Monday Nov 30')}
${row('Plan B', 'Registry completion', 'About 15% off what’s left on your registry')}
</div>
<div class="tip"><b>Price to beat:</b> $899.99 on uppababy.com. Anything at that or above isn’t a deal.</div>
`, 'Vista V3 tracker', C.honeySoft),

'02-stokke-yoyo3-price-drop': shell(`
<div class="kicker">Price drop</div>
<h1 style="font-size:88px">Stokke YOYO³ just hit <em>$299</em></h1>
<p class="sub">Lower than Amazon’s Prime Big Deal Days price.</p>
<div class="rows" style="gap:14px">
${row('Oct 16–Nov 2', '$399 on stokke.com', 'Tracked daily')}
${row('Oct 6–7', 'Amazon $399.20', 'Prime Big Deal Days (was $499.99)')}
${row('Nov 3–6', '$299 on stokke.com', 'Lowest we’ve seen')}
${row('Cyber Week ’25', 'Stokke up to 30% off', 'Sitewide, through Dec 8, 2025')}
</div>
<div class="tip"><b>Takeaway:</b> you don’t always have to wait for Black Friday. Stokke runs site sales often.</div>
`, 'YOYO³ price history', C.skySoft),

'03-cybex-black-friday': shell(`
<div class="kicker">Car seat timing</div>
<h1 style="font-size:88px">Cybex Black Friday <em>starts early</em></h1>
<p class="sub">In 2025 the Cybex US sale was seen from Nov 7 to Dec 1.</p>
<div class="rows" style="gap:14px">
${row('BF 2025', 'Up to 40% off', 'Select car seats on cybex-online.com')}
${row('Also', 'Stroller discounts + gifts', 'Same 2025 sale')}
${row('Right now', 'Aton G Swivel $299.97', 'Albee Baby vs $499.95 at MacroBaby (Nov 6)')}
${row('Nov 27', 'Black Friday 2026', 'No 2026 Cybex details yet')}
</div>
<div class="tip"><b>Tip:</b> retailers discount some seats and colors outside Black Friday too. Compare before you buy.</div>
`, 'Cybex sale guide', C.roseSoft),

'04-owlet-dream-duo-3-price-history': shell(`
<div class="kicker">Price history</div>
<h1 style="font-size:84px">Owlet Dream Duo 3: <em>prices to beat</em></h1>
<p class="sub">Sock + camera bundle. Brand list $379.99.</p>
<div class="rows" style="gap:14px">
${row('Today', 'owletcare.com $379.99', 'Snapshot Nov 6, 2026')}
${row('Oct 6–7', 'Amazon $299.99', 'Prime Big Deal Days (was $379.99)')}
${row('BF 2025', '$110 off on Owlet’s site', 'Nov 20–Dec 2, 2025')}
${row('Nov 27', 'Black Friday 2026', 'Cyber Monday Nov 30')}
</div>
<div class="tip"><b>Bar to beat:</b> October already hit $299.99. Don’t pay $379.99 in November.</div>
`, 'Dream Duo tracker', C.sageSoft),

'05-nuna-black-friday': shell(`
<div class="kicker">Brand timing</div>
<h1 style="font-size:88px">When does <em>Nuna</em> go on sale?</h1>
<p class="sub">Nuna doesn’t sell direct in the US. Deals come from retailers.</p>
<div class="rows" style="gap:14px">
${row('Cyber Week', 'The main window', 'Mostly Black Friday + Cyber Week')}
${row('2025', '30% off at Nordstrom', 'PIPA urbn + MIXX next travel system')}
${row('Today', 'MIXX next $900', 'Albee Baby + MacroBaby (Nov 6, 2026)')}
${row('Heads up', 'Babylist excludes Nuna', 'From its registry completion discount')}
</div>
<div class="tip"><b>Plan:</b> shortlist your Nuna pieces now and watch retailers from about Nov 20.</div>
`, 'Nuna sale guide', C.honeySoft),

'06-early-black-friday-baby-deals': shell(`
<div class="kicker">Don’t wait for Friday</div>
<h1 style="font-size:84px">Baby Black Friday <em>starts a week early</em></h1>
<p class="sub">When 2025 baby gear sales actually went live:</p>
<div class="rows" style="gap:14px">
${row('Nov 7', 'Cybex', 'Up to 40% off select car seats')}
${row('By Nov 18', 'SNOO', '30% off at Happiest Baby')}
${row('Nov 20', 'Owlet', '$100 off Dream Sock')}
${row('Into Dec', 'Stokke + Ergobaby', 'Through Dec 8 and Dec 31')}
</div>
<div class="tip"><b>2026:</b> Black Friday Nov 27 · Cyber Monday Nov 30. Start dates aren’t announced yet.</div>
`, 'Sales calendar', C.roseSoft),

'07-stokke-tripp-trapp-when-to-buy': shell(`
<div class="kicker">When to buy</div>
<h1 style="font-size:84px">Stokke Tripp Trapp: <em>never pay $349</em></h1>
<p class="sub">The high chair goes on sale on Stokke’s own site more than you’d think.</p>
<div class="rows" style="gap:14px">
${row('List', '$349', 'stokke.com (Nov 6, 2026)')}
${row('Oct 2026', '$295.90', 'Stokke site sale, up to 20% off')}
${row('Cyber Week ’25', 'Up to 30% off', 'Sitewide, through Dec 8, 2025')}
${row('Nov 30', 'Cyber Monday 2026', 'Black Friday Nov 27')}
</div>
<div class="tip"><b>Tip:</b> Stokke runs site sales fairly often. October hit $295.90.</div>
`, 'Tripp Trapp tracker', C.sageSoft),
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
