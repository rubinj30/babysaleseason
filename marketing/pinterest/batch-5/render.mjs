// Renders the batch-5 Pinterest pins (1000x1500 PNG) from HTML with headless Chrome.
// Every figure below comes from data/ (products.json, price-snapshots.jsonl, known-sale-prices.json,
// brands.json, sale-events.json, notable-drops.jsonl) as published on the guide pages; see pins.md for sources per pin.
// Run from the repo root: node marketing/pinterest/batch-5/render.mjs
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
'01-cyber-monday-sale-end-dates': shell(`
<div class="kicker">Cyber Monday 2026</div>
<h1 style="font-size:80px">Baby sales: <em>when each one ends</em></h1>
<p class="sub">Cyber Monday is Nov 30. End dates from each brand or retailer (checked Nov 27).</p>
<div class="rows" style="gap:12px">
${row('Nov 29', 'SNOO 30% off, $1,396.50', 'Ends 11:59 PM PST (2:59 AM ET Nov 30)')}
${row('Nov 30', 'UPPAbaby 20% off Greyson', 'End date per Car and Driver')}
${row('Dec 1', 'Cybex, Owlet & Doona', 'Doona date per Albee Baby')}
${row('Dec 7–8', 'Nanit (Dec 7) · Stokke (Dec 8)', 'Nanit date per its CJ promo listing')}
</div>
<div class="tip"><b>Shop in that order:</b> SNOO first, Stokke can wait a week.</div>
`, 'Black Friday guide', C.roseSoft),

'02-snoo-30-off-ends-sunday': shell(`
<div class="kicker">Ends Sunday night</div>
<h1 style="font-size:84px">SNOO is <em>30% off</em> now: $1,396.50</h1>
<p class="sub">Happiest Baby deepened its Black Friday Sale on Nov 27.</p>
<div class="rows" style="gap:14px">
${row('List', '$1,995', 'New SNOO on happiestbaby.com')}
${row('Nov 10–26', '$1,496.25', '25% off earlier in the sale')}
${row('Nov 27', '$1,396.50 · 30% off', 'Lowest we’ve tracked · Good price')}
${row('Pre-Loved', '$976.50', 'Certified Pre-Loved, was $1,395')}
</div>
<div class="tip"><b>Ends</b> 11:59 PM PST Nov 29 (2:59 AM ET Nov 30), per Happiest Baby.</div>
`, 'SNOO price history', C.skySoft),

'03-car-seat-deals-cyber-weekend': shell(`
<div class="kicker">Car seat deals</div>
<h1 style="font-size:82px">Car seats <em>10%+ under list</em> right now</h1>
<p class="sub">Five seats below list price on Nov 27 (% off calculated).</p>
<div class="rows" style="gap:12px">
${row('20% off', 'UPPAbaby Aria V2 $319.99', 'Was $399.99 at UPPAbaby · Greyson only')}
${row('20% off', 'Mesa V3 $279.99 · Rove $399.99', 'Greyson · lists $349.99 · $499.99')}
${row('18% off', 'Doona+ $450', 'List $550 · Grey Hound & Ocean Blue')}
${row('15% off', 'Clek Foonf $549.99', 'List $649.99 · at Albee Baby')}
</div>
<div class="tip"><b>Missed it?</b> Target’s Car Seat Trade-In has run every April and September.</div>
`, 'Car seat sale guide', C.honeySoft),

'04-doona-black-friday-450': shell(`
<div class="kicker">Doona sale</div>
<h1 style="font-size:84px">Doona+ is <em>$450</em> in two colors</h1>
<p class="sub">Doona’s Black Friday prices on its US store (checked Nov 24; still $450 Nov 27).</p>
<div class="rows" style="gap:14px">
${row('Doona+', '$450 (was $550)', 'Grey Hound & Ocean Blue only')}
${row('Liki S3', '$230 (was $280)', 'Liki Trike S3 in Grey Hound')}
${row('Bundle', '$600 (was $649)', 'Doona+ and SensAlert')}
${row('BF 2025', '$550 (was $650)', 'At Albee Baby · now the regular price')}
</div>
<div class="tip"><b>Ends Dec 1</b> per Albee Baby. Doona’s own site just says limited time.</div>
`, 'Doona sale guide', C.roseSoft),

'05-cyber-monday-stroller-prices': shell(`
<div class="kicker">Cyber Monday</div>
<h1 style="font-size:82px">Stroller prices <em>on Cyber Monday</em></h1>
<p class="sub">What premium strollers cost when we checked Nov 27, 2026:</p>
<div class="rows" style="gap:12px">
${row('UPPAbaby', 'Vista V3 $799.99', 'Greyson only · most colors $999.99')}
${row('UPPAbaby', 'Cruz V3 $719.99 · Minu V3 $399.99', 'Greyson · 20% under list (calculated)')}
${row('Bugaboo', 'Fox 5 Renew $1,274.15', '15% under its $1,499 list')}
${row('Stokke', 'YOYO³ $299', 'Amazon’s Oct Prime deal was $399.20')}
</div>
<div class="tip"><b>Greyson sale:</b> Car and Driver reports it runs through Nov 30. Stokke’s runs to Dec 8.</div>
`, 'Stroller sale guide', C.sageSoft),

'06-full-price-use-registry-15': shell(`
<div class="kicker">Not on sale?</div>
<h1 style="font-size:80px">No deal on it? <em>Take 15% off</em> anyway</h1>
<p class="sub">Nuna and the UPPAbaby Kona weren’t marked down on Nov 27. A registry completion discount still works:</p>
<div class="rows" style="gap:12px">
${row('$1,000', 'Nuna SWIV', '15% = $150 off (calculated)')}
${row('$900', 'Nuna MIXX next', '15% = $135 off')}
${row('$720', 'Nuna EXEC next', '15% = $108 off')}
${row('$649.99', 'UPPAbaby Kona', '15% = $97 off')}
</div>
<div class="tip"><b>Heads up:</b> Babylist’s discount excludes Nuna. Amazon caps at $300 off.</div>
`, 'Compare registries', C.honeySoft),

'07-big-first-christmas-gifts': shell(`
<div class="kicker">Gift guide</div>
<h1 style="font-size:82px">The <em>big gift</em> for baby’s first Christmas</h1>
<p class="sub">Step2 playhouses and climbers grandparents go in on together (Step2.com, Nov 28).</p>
<div class="rows" style="gap:12px">
${row('18 mo+', 'Lookout Treehouse $199.99', 'Indoor or outdoor climber')}
${row('18 mo+', 'Neat & Tidy Cottage $269.99', 'A first outdoor playhouse')}
${row('2 yrs+', 'Woodland Climber II $349.99', 'Backyard climber · on sale (was $399.99)')}
${row('2 yrs+', 'Charming Cottage $599.99', 'Large outdoor playhouse')}
</div>
<div class="tip"><b>Splitting it 4 ways?</b> The Charming Cottage is $150 each (calculated).</div>
`, 'See all 15 gifts', C.sageSoft),

'08-when-does-baby-brezza-go-on-sale': shell(`
<div class="kicker">Sale timing</div>
<h1 style="font-size:84px">When does <em>Baby Brezza</em> go on sale?</h1>
<p class="sub">Wishlisting a bottle washer or formula maker? The deals we’ve verified:</p>
<div class="rows" style="gap:12px">
${row('June 2026', 'Prime Day: 25% off', 'Bottle Washer Pro ($75 off) on Amazon')}
${row('Oct 6–7', 'Bottle Washer Pro $239.99', 'Prime Big Deal Days on Amazon')}
${row('Weekly', 'Rotating sale', 'On babybrezza.com, items change')}
${row('Nov 27', 'Washer Pro $299.99', 'Full price on Baby Brezza.com · Wait')}
</div>
<div class="tip"><b>Pattern:</b> Prime events, not Black Friday, brought the Brezza deals we verified.</div>
`, 'Baby Brezza deals', C.skySoft),

'09-registry-discount-dates-2027': shell(`
<div class="kicker">Due in 2027?</div>
<h1 style="font-size:80px">When your <em>15% registry discount</em> opens</h1>
<p class="sub">Amazon & Babylist: 60 days before arrival. Target: 8 weeks before. Dates calculated:</p>
<div class="rows" style="gap:12px">
${row('Due Feb 1', 'Dec 3 · Target Dec 7', 'Amazon & Babylist · Target')}
${row('Due Mar 1', 'Dec 31 · Target Jan 4', 'Amazon & Babylist · Target')}
${row('Due Apr 1', 'Jan 31 · Target Feb 4', 'Amazon & Babylist · Target')}
${row('Due May 1', 'Mar 2 · Target Mar 6', 'Amazon & Babylist · Target')}
</div>
<div class="tip"><b>Start early:</b> registries must be active 14 days (Amazon, Target) or 30 days (Babylist).</div>
`, 'Registry rules', C.honeySoft),

'10-bugaboo-fox-5-renew-price-history': shell(`
<div class="kicker">Price history</div>
<h1 style="font-size:82px">Bugaboo Fox 5 Renew: <em>$1,274.15</em></h1>
<p class="sub">What the full-size stroller has cost since we started tracking Oct 16:</p>
<div class="rows" style="gap:12px">
${row('List', '$1,499', 'Bugaboo.com everyday price')}
${row('Nov 7', '$1,274.15 at MacroBaby', 'A short dip, then back to $1,499')}
${row('Nov 19', '$1,274.15 again', 'At Bugaboo, Albee Baby and MacroBaby')}
${row('Nov 27', 'Still $1,274.15', 'At all three stores we track')}
</div>
<div class="tip"><b>Price to beat:</b> $1,274.15 is 15% ($224.85) under list (calculated) and our lowest.</div>
`, 'Fox 5 price history', C.skySoft),

'11-when-do-baby-carriers-go-on-sale': shell(`
<div class="kicker">Sale timing</div>
<h1 style="font-size:84px">When do <em>baby carriers</em> go on sale?</h1>
<p class="sub">Ergobaby is the one that discounts. The windows we’ve verified:</p>
<div class="rows" style="gap:12px">
${row('Oct 6–7', 'Omni Classic $128.24', 'Prime Big Deal Days on Amazon')}
${row('Holiday ’25', 'Up to 40% off', 'Ergobaby.com, through Dec 31, 2025')}
${row('Nov 2026', 'Embrace $74 · Aerloom $149', 'Lowest we’ve tracked, Ergobaby.com')}
${row('Nov 28', 'Omni Classic $125', 'Ergobaby.com · our lowest (list $179)')}
</div>
<div class="tip"><b>BabyBjörn?</b> Harmony $249.99 and Mini $119.99 haven’t moved since Oct 16.</div>
`, 'Carrier prices', C.sageSoft),

'12-when-do-smart-bassinets-go-on-sale': shell(`
<div class="kicker">Sale timing</div>
<h1 style="font-size:80px">When do <em>smart bassinets</em> go on sale?</h1>
<p class="sub">Black Friday is the window. What we’ve verified:</p>
<div class="rows" style="gap:12px">
${row('SNOO', '30% off in 2024 & 2025', 'And 2026: $1,396.50 by Nov 27')}
${row('Cradlewise', 'From $1,299 (was $1,499)', 'Black Friday price, seen Nov 13–27')}
${row('Sleepi Mini', '$712.10 (was $798)', 'Stokke’s sale, through Dec 8')}
${row('Fallback', '15% registry discount', 'Babylist’s excludes Cradlewise')}
</div>
<div class="tip"><b>SNOO’s 2026 sale</b> was set to end Nov 29. Check today’s price before you buy.</div>
`, 'Bassinet prices', C.skySoft),

'13-baby-sale-dates-2027': shell(`
<div class="kicker">Plan for 2027</div>
<h1 style="font-size:80px">Due in 2027? <em>Baby sales to plan around</em></h1>
<p class="sub">2027 dates aren’t out yet. Here’s when they landed in 2026:</p>
<div class="rows" style="gap:10px">
${row('Mar 25–31', 'Amazon Big Spring Sale', 'Open to everyone')}
${row('Apr & Sep', 'Target Car Seat Trade-In', '20% bonus on seats & strollers')}
${row('Jun 23–26', 'Amazon Prime Day', 'Nanit ran its own sale too')}
${row('Oct 6–7', 'Prime Big Deal Days', 'Monitors, carriers, Stokke YOYO³')}
${row('Late Nov', 'Black Friday', 'SNOO, UPPAbaby, Cybex, Stokke')}
</div>
<div class="tip"><b>Any month:</b> 15% registry completion discount in your last ~2 months.</div>
`, 'Sale calendar', C.honeySoft),

'14-stokke-gifts-sale-to-dec-8': shell(`
<div class="kicker">Gifts that last</div>
<h1 style="font-size:82px">Stokke gifts <em>on sale through Dec 8</em></h1>
<p class="sub">Stokke.com prices when we checked Nov 27, 2026:</p>
<div class="rows" style="gap:12px">
${row('High chair', 'Tripp Trapp $265', 'Was $349 · grows with your kid')}
${row('High chair', 'Clikk $119.20', 'Was $149 · light and simple')}
${row('Stroller', 'YOYO³ $299', 'Compact travel stroller')}
${row('Sleep', 'Sleepi Mini bundle $712.10', 'Was $798')}
</div>
<div class="tip"><b>Per Stokke,</b> its Black Friday & Holiday sale runs through Tuesday, Dec 8.</div>
`, 'Stokke sale', C.roseSoft),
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
