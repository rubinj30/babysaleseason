// Renders the batch-7 Pinterest pins (1000x1500 PNG) from HTML with headless Chrome (same style as batches 1–6).
// Every figure below comes from data/ (products.json, price-snapshots.jsonl, sale-events.json) and the live
// product/guide pages as published after the Dec 11, 2026 daily price refresh; see pins.md for sources per pin.
// Run from the repo root: node marketing/pinterest/batch-7/render.mjs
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
'01-gifts-for-new-parents-under-150': shell(`
<div class="kicker">Last-minute gifts</div>
<h1 style="font-size:80px">Gifts new parents <em>actually use</em>, under $150</h1>
<p class="sub">Prices we tracked on Dec 11, 2026, at the stores listed:</p>
<div class="rows" style="gap:11px">
${row('$69.99', 'Baby Brezza Bottle Warmer', 'Bottle & breastmilk warmer · Baby Brezza')}
${row('$99', 'Ergobaby Embrace', 'Newborn carrier · was $74 on Nov 20')}
${row('$100', 'Miku Pro monitor', 'List $130 · 23% off since Nov 2')}
${row('$119.99', 'BabyBjörn Carrier Mini', 'Same price at BabyBjörn + Albee Baby')}
${row('$149.99', 'Baby Brezza Sterilizer Dryer', 'Advanced model · Baby Brezza + MacroBaby')}
</div>
<div class="tip"><b>Prices change daily.</b> Check today’s price before you order.</div>
`, 'Today’s prices', C.roseSoft),

'02-stokke-sleepi-mini-price-history': shell(`
<div class="kicker">Price history</div>
<h1 style="font-size:80px">Stokke Sleepi Mini: <em>$712.10</em> sale, now $798</h1>
<p class="sub">Sleepi Mini bundle (bed, mattress, drape rod, sheet) on Stokke.com:</p>
<div class="rows" style="gap:12px">
${row('Nov 12', '$798', 'Bundle price when we started tracking it')}
${row('Nov 19', '$712.10', 'Stokke Black Friday & Holiday sale price')}
${row('Dec 9', 'Briefly $798', 'The day after the announced Dec 8 end')}
${row('Dec 10–18', '$712.10 again', 'No new end date posted')}
${row('Dec 19', '$798', 'Back to the regular bundle price')}
</div>
<div class="tip"><b>Sale price ended.</b> $712.10 was $85.90 off, about 11% (calculated). Check today’s price.</div>
`, 'Sleepi Mini prices', C.skySoft),

'03-prime-day-vs-black-friday-2026': shell(`
<div class="kicker">Which sale wins?</div>
<h1 style="font-size:78px">Prime Day vs <em>Black Friday</em>, 2026</h1>
<p class="sub">Amazon Prime Big Deal Days (Oct 6–7) vs the brand’s own Black Friday price:</p>
<div class="rows" style="gap:11px">
${row('Owlet Sock', '$219.99 → $199.99', 'Amazon Oct vs Owlet.com Black Friday')}
${row('Owlet Duo 3', '$299.99 → $269.99', 'Amazon Oct vs Owlet.com Black Friday')}
${row('Nanit', '$217.49 → $199.99', 'Amazon Oct vs Nanit.com Nov 24')}
${row('Stokke YOYO³', '$399.20 → $299', 'Amazon Oct vs Stokke.com since Nov 3')}
</div>
<div class="tip"><b>Black Friday won all four in 2026.</b> Prime still beat full price on each.</div>
`, 'Sale calendar', C.honeySoft),

'04-uppababy-cruz-v3-price-history': shell(`
<div class="kicker">Price history</div>
<h1 style="font-size:82px">Cruz V3: <em>$719.99</em> was the sale</h1>
<p class="sub">UPPAbaby Cruz V3 on UPPAbaby.com, for the color we track:</p>
<div class="rows" style="gap:12px">
${row('Oct 16', '$899.99', 'List price when we started tracking')}
${row('Nov 23', '$719.99 · 20% off', 'UPPAbaby’s rare Black Friday sale (calculated %)')}
${row('Dec 2', 'Back to $899.99', 'Still $899.99 on Dec 11')}
${row('No sale?', '15% registry = $135', 'On $899.99 (calculated)')}
</div>
<div class="tip"><b>Launched Aug 5, 2025.</b> UPPAbaby rarely discounts outside Black Friday.</div>
`, 'Cruz V3 prices', C.sageSoft),

'05-registry-gear-that-never-drops': shell(`
<div class="kicker">New Year registry</div>
<h1 style="font-size:78px">Gear that <em>didn’t drop</em>, even on Black Friday</h1>
<p class="sub">Same price every day we checked, Oct 16 to Dec 11, 2026:</p>
<div class="rows" style="gap:11px">
${row('$900', 'Nuna MIXX next', 'Albee Baby + MacroBaby')}
${row('$850', 'Doona X', 'Doona + MacroBaby')}
${row('$650', 'Nuna PIPA aire rx', 'Albee Baby + MacroBaby')}
${row('$649.95', 'Cybex Cloud T SensorSafe', 'Cybex + MacroBaby')}
${row('$249.99', 'BabyBjörn Harmony', 'BabyBjörn + MacroBaby')}
</div>
<div class="tip"><b>Register for these.</b> 15% completion = $135 on $900 (calculated).</div>
`, 'Registry guide', C.sageSoft),

'06-same-gear-different-price': shell(`
<div class="kicker">Before you buy</div>
<h1 style="font-size:80px">Same gear, <em>different price</em></h1>
<p class="sub">In-stock prices for the color we track, checked Dec 19, 2026:</p>
<div class="rows" style="gap:12px">
${row('Cybex Aton G Swivel', '$299.97 vs $499.95', 'Albee Baby vs MacroBaby · $199.98 gap')}
${row('Stokke Clikk', '$149 vs $179.99', 'Stokke + Albee vs MacroBaby · $30.99 gap')}
${row('Brezza Formula Pro', '$229.99 vs $264.99', 'Advanced · Baby Brezza vs MacroBaby · $35 gap')}
</div>
<div class="tip"><b>Gaps are calculated.</b> Colors and versions can price differently, so match the exact one.</div>
`, 'Compare prices', C.honeySoft),

'07-uppababy-mesa-v3-price-history': shell(`
<div class="kicker">Due spring 2027?</div>
<h1 style="font-size:80px">Mesa V3 infant seat: <em>$279.99</em> was the low</h1>
<p class="sub">UPPAbaby Mesa V3 on UPPAbaby.com, for the color we track:</p>
<div class="rows" style="gap:12px">
${row('Oct 16', '$349.99', 'List price when we started tracking')}
${row('Nov 23', '$279.99 · 20% off', 'UPPAbaby Black Friday (calculated %)')}
${row('Dec 2', 'Back to $349.99', 'Still $349.99 on Dec 11')}
${row('No sale?', '15% registry = $52.50', 'Pay about $297.49 (calculated)')}
</div>
<div class="tip"><b>Clicks into Vista, Cruz and Minu.</b> Install it about a month before your due date.</div>
`, 'Mesa V3 prices', C.roseSoft),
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
