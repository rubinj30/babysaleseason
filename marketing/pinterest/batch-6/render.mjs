// Renders the batch-6 Pinterest pins (1000x1500 PNG) from HTML with headless Chrome.
// Every figure below comes from data/ (products.json, price-snapshots.jsonl, known-sale-prices.json,
// brands.json, sale-events.json, notable-drops.jsonl) as published on the guide pages; see pins.md for sources per pin.
// Run from the repo root: node marketing/pinterest/batch-6/render.mjs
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
'01-when-each-baby-brand-goes-on-sale': shell(`
<div class="kicker">Brand cheat sheet</div>
<h1 style="font-size:78px">When each baby brand <em>goes on sale</em></h1>
<p class="sub">Some discount every few weeks. Some almost never. What we’ve verified:</p>
<div class="rows" style="gap:11px">
${row('Rarely', 'UPPAbaby', 'Black Friday + outgoing-model clearance')}
${row('Rarely', 'Nuna', 'No verified sale yet · plan on 15% registry')}
${row('Black Friday', 'SNOO 30% off', 'In 2024, 2025 and 2026')}
${row('Often', 'Stokke', 'October sale + Nov 19–Dec 8, 2026')}
${row('Weekly', 'Baby Brezza', 'Rotating sale on its own site + Prime')}
</div>
<div class="tip"><b>Cybex & Owlet:</b> Black Friday on their own sites, plus Prime events.</div>
`, 'Brand guide', C.honeySoft),

'02-stokke-nomi-price-history': shell(`
<div class="kicker">Price history</div>
<h1 style="font-size:82px">Stokke Nomi: <em>$295.20</em> now, $184.50 low</h1>
<p class="sub">Stokke Nomi on Stokke.com since we started tracking Oct 16, 2026:</p>
<div class="rows" style="gap:12px">
${row('List', '$369', 'White, Grey, Black · walnut $429')}
${row('Late Oct–<br>Nov 12', '$184.50', 'Outlet promo, 50% off select colors, final sale')}
${row('Nov 13', '$369', 'Back to list')}
${row('Since Nov 20', '$295.20 · 20% off', 'Still the price on Dec 4')}
</div>
<div class="tip"><b>Per Stokke,</b> its Black Friday & Holiday sale runs through Tuesday, Dec 8.</div>
`, 'Nomi prices', C.roseSoft),

'03-baby-sales-january-to-june': shell(`
<div class="kicker">Due summer 2027?</div>
<h1 style="font-size:80px">Baby gear sales, <em>January to June</em></h1>
<p class="sub">2027 dates aren’t out yet. Here’s when they landed in 2026:</p>
<div class="rows" style="gap:11px">
${row('January', 'New models', 'Nuna launched the RAVA next Jan 7')}
${row('Mar 25–31', 'Amazon Big Spring Sale', 'Open to everyone, not just Prime')}
${row('Apr 19–<br>May 2', 'Target Car Seat Trade-In', '20% Target Circle bonus for any old seat')}
${row('May', 'UPPAbaby Jake colors 20% off', 'One-off retired-color sale (UPPAbaby Canada)')}
${row('June 23–26', 'Prime Day', 'Walmart Deals ran June 22–28')}
</div>
<div class="tip"><b>Then:</b> 15% registry completion discount in your last ~2 months.</div>
`, 'Sale calendar', C.sageSoft),

'04-indoor-first-christmas-gifts': shell(`
<div class="kicker">Baby’s first Christmas</div>
<h1 style="font-size:80px">Indoor gifts for <em>winter babies</em></h1>
<p class="sub">Step2 picks that work inside. Step2.com prices, checked Dec 4, 2026:</p>
<div class="rows" style="gap:12px">
${row('1 yr+', 'Sports-tastic Activity Center', '$69.99 · indoor activity table')}
${row('18 mo+', 'Play Ball Fun Climber', '$149.99 · indoor or outdoor')}
${row('18 mo+', 'Lookout Treehouse', '$199.99 · indoor or outdoor')}
${row('2 yr+', 'Play kitchens', '$139.99 · $179.99 · $259.99')}
</div>
<div class="tip"><b>Ages are Step2’s own.</b> Regular prices, not sale prices. 15 picks in the guide.</div>
`, 'Gift guide', C.roseSoft),

'05-how-big-stroller-sales-get': shell(`
<div class="kicker">Stroller sales</div>
<h1 style="font-size:80px">How big stroller sales <em>really get</em></h1>
<p class="sub">Real, sourced discounts. “Up to” means the best item, not every item.</p>
<div class="rows" style="gap:11px">
${row('Up to 40%', 'Ergobaby, holiday 2025', 'Select carriers, strollers, swaddles to Dec 31')}
${row('Up to 30%', 'Stokke, Cyber Week 2025', 'Sitewide on stokke.com')}
${row('About 20%', 'UPPAbaby, Black Friday 2025', 'Vista V3 + select Cruz V3 at retailers')}
${row('20%', 'Stokke YOYO³ $399.20', 'Amazon, Oct 6–7, 2026 · Target trade-in')}
${row('15%', 'Registry completion', 'Most dependable fallback')}
</div>
`, 'Stroller guide', C.honeySoft),

'06-uppababy-vista-v3-price-history': shell(`
<div class="kicker">Price history</div>
<h1 style="font-size:80px">Vista V3: <em>$799.99</em> was the sale</h1>
<p class="sub">UPPAbaby Vista V3 on UPPAbaby.com (color ranges $899.99–$999.99):</p>
<div class="rows" style="gap:12px">
${row('Sept 2025', 'List cut to $999.99', 'From $1,199.99, so old “deals” overstate it')}
${row('Nov 23–30', '$799.99 · 20% off', 'Greyson only (James on Cyber Monday)')}
${row('Dec 2', 'Back to $899.99', 'Still $899.99 on Dec 4')}
${row('No sale?', '15% registry = $135', 'On $899.99 (calculated)')}
</div>
<div class="tip"><b>Rule of thumb:</b> near $800 is a real sale. Near $999.99 is full price.</div>
`, 'Vista V3 prices', C.sageSoft),

'07-registry-discount-fine-print': shell(`
<div class="kicker">Registry tips</div>
<h1 style="font-size:78px">The 15% registry discount <em>fine print</em></h1>
<p class="sub">From each store’s help page, checked Nov 30, 2026:</p>
<div class="rows" style="gap:12px">
${row('Amazon', 'Max $300 off · owner only', 'Active 14 days · no Lightning Deals · 8-month wait after')}
${row('Target', 'Usable twice', 'Active 14 days · expires in 6 months · 1 per year')}
${row('Babylist', 'Up to $600 off', 'Active 30 days · Babylist Shop only')}
${row('Excluded', 'Nuna & Cradlewise', 'At Babylist (plus a few others)')}
</div>
<div class="tip"><b>Amazon heads-up:</b> the discount isn’t refunded if you return the item.</div>
`, 'Compare registries', C.honeySoft),

'08-when-do-baby-monitors-go-on-sale': shell(`
<div class="kicker">Monitor sales</div>
<h1 style="font-size:78px">When baby monitors <em>go on sale</em></h1>
<p class="sub">Prime events and Black Friday. Owlet and Nanit in 2026:</p>
<div class="rows" style="gap:12px">
${row('Oct 6–7', 'Amazon Prime Big Deal Days', 'Dream Sock $219.99 · Nanit $217.49')}
${row('Nov 15–<br>Dec 1', 'Owlet.com Black Friday', 'Sock $199.99 · Duo 3 $269.99 · Sight $69.99')}
${row('Dec 4', 'Owlet back to list', '$299.99 · $379.99 · $99.99')}
${row('Dec 4', 'Nanit $199.99', 'Reg. $289.99 · promo listing says to Dec 7')}
</div>
<div class="tip"><b>Miku Pro</b> has held at $100 (list $130) since Nov 2.</div>
`, 'Monitor prices', C.skySoft),

'09-baby-gear-you-can-buy-later': shell(`
<div class="kicker">Plan by due date</div>
<h1 style="font-size:80px">Baby gear you can <em>buy later</em></h1>
<p class="sub">You don’t need it all before baby. When each thing is usually needed:</p>
<div class="rows" style="gap:12px">
${row('~1 mo before', 'Car seat + stroller', 'Car seat installed before your due date')}
${row('Around birth', 'Carrier + feeding gear', 'Few weeks before to first 1–2 months')}
${row('4–6 months', 'High chair', 'Due June 15, 2027? ≈ Oct 13–Dec 12 (calc.)')}
${row('9–12 months', 'Convertible car seat', 'Or when baby nears the infant seat’s limits')}
</div>
<div class="tip"><b>Due next summer?</b> That high chair window covers next Black Friday.</div>
`, 'Plan my gear', C.sageSoft),

'10-ergobaby-embrace-price-history': shell(`
<div class="kicker">Price history</div>
<h1 style="font-size:76px">Ergobaby Embrace: <em>$74 is over</em></h1>
<p class="sub">Newborn carrier, list $99. Prices since we started tracking Oct 16:</p>
<div class="rows" style="gap:14px">
${row('Oct 16–<br>Nov 19', '$99', 'Ergobaby.com and Albee Baby')}
${row('Nov 20', '$74 · $25 off', 'Ergobaby.com · 25% off (calculated)')}
${row('Dec 6', '$99 again', 'Ergobaby.com and Albee Baby · list price')}
${row('Holiday 2025', 'Up to 40% off', 'Select carriers through Dec 31, 2025')}
</div>
<div class="tip"><b>Price checked Dec 6.</b> Another sale is possible, but none announced. Check before you buy.</div>
`, 'Embrace prices', C.honeySoft),

'11-infant-car-seat-due-spring-2027': shell(`
<div class="kicker">Due spring 2027?</div>
<h1 style="font-size:78px">When to buy the <em>infant car seat</em></h1>
<p class="sub">We suggest having it installed about a month before your due date (dates calculated):</p>
<div class="rows" style="gap:12px">
${row('Due<br>mid-Mar', 'Install by mid-Feb', 'Trade-in too late if dates repeat')}
${row('Due<br>mid-Apr', 'Install by mid-Mar', 'Trade-in too late if dates repeat')}
${row('Due<br>mid-May', 'Install by mid-Apr', 'Trade-in a maybe: Apr 19 in 2026')}
${row('Any', '15% registry discount', 'The dependable one after Black Friday')}
</div>
<div class="tip"><b>Target’s spring trade-in</b> started Apr 27, 2025 and Apr 19, 2026. 2027: not announced.</div>
`, 'Car seat guide', C.honeySoft),

'12-when-do-high-chairs-go-on-sale': shell(`
<div class="kicker">High chair sales</div>
<h1 style="font-size:80px">When high chairs <em>go on sale</em></h1>
<p class="sub">Needed around 4–6 months, so there’s time to wait. What we tracked in fall 2026:</p>
<div class="rows" style="gap:12px">
${row('October', 'Stokke sale', 'Tripp Trapp $295.90 · ended Oct 23')}
${row('Nov 19–<br>Dec 8', 'Stokke holiday sale', 'Tripp Trapp $265 · Clikk $119.20 · Nomi $295.20')}
${row('Nov 19', 'Bugaboo Giraffe $335.20', 'List $419 · back to $419 Dec 3')}
${row('No change', 'Nuna ZAAZ $380 · BRYN $450', 'Same price since Oct 16')}
</div>
<div class="tip"><b>No sale on yours?</b> A 15% registry completion discount still works.</div>
`, 'High chair prices', C.roseSoft),

'13-target-trade-in-what-it-covers': shell(`
<div class="kicker">Target trade-in</div>
<h1 style="font-size:78px">What your <em>20% trade-in bonus</em> covers</h1>
<p class="sub">Drop off any old car seat, even expired or damaged, at a Target store.</p>
<div class="rows" style="gap:12px">
${row('Covers', 'Car seats, bases, strollers', 'Plus travel systems')}
${row('Also', 'High chairs, playards, swings', 'Rockers, bouncers, walkers, jumpers')}
${row('Rules', 'One bonus, usable twice', 'About 2 weeks to spend it')}
${row('Watch out', 'Brand exclusions change', 'Doona spring 2025 · UPPAbaby fall 2026')}
</div>
<div class="tip"><b>Next one:</b> not announced. Started Apr 27, 2025 and Apr 19, 2026.</div>
`, 'Trade-in guide', C.sageSoft),

'14-january-new-models-nuna-rava-next': shell(`
<div class="kicker">January</div>
<h1 style="font-size:80px">January brings <em>new models</em>, not big sales</h1>
<p class="sub">Nuna launched the RAVA next convertible on Jan 7, 2026, replacing the RAVA.</p>
<div class="rows" style="gap:12px">
${row('Today', 'RAVA next $580', 'Albee Baby + MacroBaby, checked Dec 4')}
${row('Since Oct 16', 'No change', 'We haven’t verified any Nuna sale')}
${row('Registry', 'Babylist excludes Nuna', 'Check Amazon and Target eligibility')}
${row('Timing', 'Often needed at 9–12 mo', 'So you may have time to wait')}
</div>
<div class="tip"><b>After a launch,</b> look for the outgoing model. Our advice, not a promise.</div>
`, 'RAVA next prices', C.skySoft),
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
