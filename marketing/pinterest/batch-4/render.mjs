// Renders the batch-4 Pinterest pins (1000x1500 PNG) from HTML with headless Chrome.
// Every figure below comes from data/ (products.json, price-snapshots.jsonl, known-sale-prices.json,
// brands.json, sale-events.json, notable-drops.jsonl) as published on the guide pages; see pins.md for sources per pin.
// Run from the repo root: node marketing/pinterest/batch-4/render.mjs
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
'01-black-friday-sales-live-now': shell(`
<div class="kicker">Black Friday 2026</div>
<h1 style="font-size:80px">Baby Black Friday sales <em>already live</em></h1>
<p class="sub">Black Friday is Nov 27, but these brand sales started early (checked Nov 20).</p>
<div class="rows" style="gap:12px">
${row('Stokke', 'Nov 19 – Dec 8', 'Tripp Trapp $265 (was $349)')}
${row('Nanit', 'Up to 30% off', 'Smart Baby Monitor from $202.99 (reg. $289.99)')}
${row('Cybex', 'Nov 9 – Dec 1', 'Up to 30% off Gazelle S, 25% off Callisto Select')}
${row('SNOO', '25% off, $1,496.25', 'Was $1,995 · ends Nov 29 (PST)')}
</div>
<div class="tip"><b>Next up:</b> UPPAbaby’s page previews 20% off Greyson products from Nov 23 (announced, not live yet).</div>
`, 'Black Friday guide', C.roseSoft),

'02-stokke-tripp-trapp-265': shell(`
<div class="kicker">Stokke sale is live</div>
<h1 style="font-size:84px">Stokke Tripp Trapp: <em>$265</em> right now</h1>
<p class="sub">The grow-with-me high chair in Stokke’s Black Friday & Holiday sale.</p>
<div class="rows" style="gap:14px">
${row('List', '$349', 'Stokke.com, with Baby Set + harness')}
${row('Oct 2026', '$295.90', 'Stokke’s up-to-20%-off sale (ended Oct 23)')}
${row('Nov 20', '$265 at Stokke', 'Lowest we’ve tracked · Good price')}
${row('You save', '$84 · 24% off', 'Calculated from list vs sale price')}
</div>
<div class="tip"><b>No rush:</b> Stokke says the sale runs through Dec 8, 2026.</div>
`, 'Tripp Trapp tracker', C.honeySoft),

'03-nanit-black-friday-live': shell(`
<div class="kicker">Sale is live</div>
<h1 style="font-size:84px">Nanit Black Friday: <em>up to 30% off</em></h1>
<p class="sub">On Nanit.com, monitors and accessories. Prices we saw on Nov 20:</p>
<div class="rows" style="gap:14px">
${row('Monitor', 'From $202.99', 'Smart Baby Monitor, regular $289.99')}
${row('Bundle', 'From $276.75', 'Best Sellers Bundle, regular $369')}
${row('Add-on', '$63.99', 'Sound + Light Machine, regular $99.99')}
${row('Runs', 'Nov 20 – Dec 7', 'Per Nanit’s CJ promo listing')}
</div>
<div class="tip"><b>$202.99</b> is the lowest Nanit price we’ve tracked since Oct 16, $87 under regular (calculated).</div>
`, 'Nanit price history', C.skySoft),

'04-step2-first-gifts-under-150': shell(`
<div class="kicker">Gift guide</div>
<h1 style="font-size:84px">First birthday gifts <em>under $150</em></h1>
<p class="sub">Step2 picks grandparents love, with Step2’s own age ranges.</p>
<div class="rows" style="gap:14px">
${row('1 yr+', 'Sports-tastic Activity Center', '$69.99 · indoor table for early walkers')}
${row('18 mo+', 'Rain Showers Splash Pond', '$89.99 · outdoor water table')}
${row('18 mo+', 'Whisper Ride Cruiser', '$99.99 · classic push car')}
${row('2 yrs+', 'Up & Down Roller Coaster', '$139.99 · Platinum Edition ride-on')}
</div>
<div class="tip"><b>Prices from Step2.com,</b> checked Nov 20. Full guide has 15 picks by age.</div>
`, 'See all 15 gifts', C.sageSoft),

'05-uppababy-greyson-black-friday': shell(`
<div class="kicker">Rare sale</div>
<h1 style="font-size:84px">UPPAbaby Black Friday: <em>20% off Greyson now</em></h1>
<p class="sub">UPPAbaby barely discounts. Its Greyson sale went live Nov 23.</p>
<div class="rows" style="gap:14px">
${row('Live', '20% off Greyson', 'Greyson colorway only, per UPPAbaby')}
${row('BF 2025', 'About 20% off', 'Vista V3 + select Cruz V3 colors, at retailers')}
${row('Nov 23', 'Greyson Vista V3 $799.99', 'Most other colors $999.99 · Greyson Cruz V3 $719.99')}
${row('Fallback', '15% registry discount', 'About $150 off a $999.99 Vista V3 (calculated)')}
</div>
<div class="tip"><b>Not your color?</b> A registry completion discount is often the surest money off UPPAbaby.</div>
`, 'UPPAbaby sale guide', C.honeySoft),

'06-ergobaby-carriers-new-lows': shell(`
<div class="kicker">New lows</div>
<h1 style="font-size:84px">Ergobaby carriers: <em>lowest prices yet</em></h1>
<p class="sub">All four Ergobaby carriers we track hit new lows on Ergobaby.com on Nov 20.</p>
<div class="rows" style="gap:12px">
${row('Embrace', '$74 (was $99)', 'Newborn carrier · 2 of 6 colors')}
${row('Omni Deluxe', '$131', 'One color · two others $164')}
${row('Omni Classic', '$134 (was $179)', '6 of 9 cotton colors')}
${row('Aerloom', '$149', 'All 5 colors')}
</div>
<div class="tip"><b>Last year</b> Ergobaby ran up to 40% off select carriers through Dec 31, 2025.</div>
`, 'Ergobaby prices', C.sageSoft),

'07-cybex-black-friday-2026-live': shell(`
<div class="kicker">Sale is live</div>
<h1 style="font-size:84px">Cybex Black Friday 2026: <em>Nov 9 – Dec 1</em></h1>
<p class="sub">On Cybex’s US online shop, per its Black Friday page (reviewed Nov 16).</p>
<div class="rows" style="gap:14px">
${row('Strollers', 'Up to 30% off', 'Gazelle S stroller and Seat Unit')}
${row('Car seats', '25% off', 'Callisto Select')}
${row('BF 2025', 'Up to 40% off', 'Select car seats, Nov 7 – Dec 1, 2025')}
${row('Nov 20', 'Aton G Swivel $299.97', 'At Albee Baby (vs $499.95 at MacroBaby)')}
</div>
<div class="tip"><b>Heads up:</b> we haven’t checked Cybex.com sale prices on the seats we track.</div>
`, 'Cybex sale guide', C.roseSoft),

'08-high-chair-black-friday-deals': shell(`
<div class="kicker">High chair deals</div>
<h1 style="font-size:84px">High chairs on sale <em>before Black Friday</em></h1>
<p class="sub">Four premium chairs marked down on Nov 20, with the % off calculated from list vs sale price.</p>
<div class="rows" style="gap:14px">
${row('24% off', 'Stokke Tripp Trapp $265', 'List $349 · Stokke sale through Dec 8')}
${row('20% off', 'Stokke Clikk $119.20', 'List $149 · Stokke + Albee Baby')}
${row('20% off', 'Stokke Nomi $295.20', 'List $369 · we saw $184.50 in Oct (outlet colors)')}
${row('20% off', 'Bugaboo Giraffe $335.20', 'List $419 · Bugaboo + Albee Baby')}
</div>
<div class="tip"><b>Our call:</b> Tripp Trapp, Clikk and Giraffe are Good price. Nomi is Wait.</div>
`, 'High chair prices', C.honeySoft),

'09-baby-sales-past-cyber-monday': shell(`
<div class="kicker">Don’t rush</div>
<h1 style="font-size:80px">Baby sales that <em>outlast Cyber Monday</em></h1>
<p class="sub">Cyber Monday is Nov 30. These 2026 sales are dated to run longer, and one ends sooner.</p>
<div class="rows" style="gap:12px">
${row('Dec 8', 'Stokke', 'Black Friday & Holiday sale, from Nov 19')}
${row('Dec 7', 'Nanit', 'Up to 30% off, per Nanit’s CJ promo listing')}
${row('Dec 1', 'Cybex', 'From Nov 9, or while stocks last')}
${row('Nov 29', 'SNOO ends first', '25% off, until 11:59 PM PST')}
</div>
<div class="tip"><b>So:</b> grab SNOO by Sunday. Stokke and Nanit can wait until after the holiday weekend.</div>
`, 'Black Friday guide', C.skySoft),

'10-clek-foonf-liing-new-lows': shell(`
<div class="kicker">New lows</div>
<h1 style="font-size:84px">Clek car seats: <em>new lows</em></h1>
<p class="sub">Two Clek seats hit the lowest prices we’ve tracked, checked Nov 21.</p>
<div class="rows" style="gap:14px">
${row('Foonf', '$549.99 at Albee Baby', 'Clek.com $599.99 · list $649.99')}
${row('You save', '$100 · 15% off', 'Calculated from list vs sale price')}
${row('Liing', '$499.99 at Albee Baby', 'Clek.com $549.99 · list $599.99')}
${row('You save', '$100 · 17% off', 'Calculated from list vs sale price')}
</div>
<div class="tip"><b>Good to know:</b> we haven’t verified a Clek sale pattern, so we track it daily.</div>
`, 'Clek Foonf tracker', C.roseSoft),

'11-baby-monitor-deals-black-friday': shell(`
<div class="kicker">Monitor deals</div>
<h1 style="font-size:84px">Baby monitor deals <em>to beat</em></h1>
<p class="sub">What 4 popular monitors cost on Nov 21, and our call on each.</p>
<div class="rows" style="gap:14px">
${row('Good price', 'Nanit from $202.99', 'Nanit.com Black Friday sale, reg. $289.99')}
${row('Good price', 'Miku Pro $100', 'List $130 · lowest we’ve tracked, since Nov 2')}
${row('Good price', 'Owlet Dream Sight $69.99', 'Was $99.99 · automatic cart discount')}
${row('Good price', 'Owlet Dream Sock $199.99', 'Was $299.99 · confirmed in cart, no code')}
</div>
<div class="tip"><b>Owlet:</b> Black Friday sale Nov 15 to Dec 1. Dream Duo 3 is $269.99 (was $379.99), also a new low.</div>
`, 'Monitor prices', C.skySoft),

'12-registry-grows-with-baby': shell(`
<div class="kicker">Registry ideas</div>
<h1 style="font-size:84px">Registry gifts that <em>grow with baby</em></h1>
<p class="sub">After the crib and stroller: next-stage Step2 pieces, with Step2’s age ranges.</p>
<div class="rows" style="gap:14px">
${row('18 mo+', 'Push Around Buggy GT', '$89.99 · a first push buggy')}
${row('18 mo+', 'Panda Climber', '$169.99 · a compact first climber')}
${row('3 yrs+', 'Roadster Toddler-To-Twin Bed', '$349.99 · converts to a twin')}
${row('Plus', '15% completion discount', 'Amazon, Target, Babylist (caps vary)')}
</div>
<div class="tip"><b>Prices from Step2.com,</b> checked Nov 20. Compare registry discount rules first.</div>
`, 'Registry guide', C.sageSoft),

'13-black-friday-biggest-markdowns': shell(`
<div class="kicker">Black Friday is here</div>
<h1 style="font-size:80px">Baby gear’s <em>biggest markdowns</em> right now</h1>
<p class="sub">Some of the deepest cuts we track (Nov 20, % calculated from list vs sale price).</p>
<div class="rows" style="gap:12px">
${row('30% off', 'Nanit Smart Baby Monitor', 'From $202.99 (regular $289.99)')}
${row('24% off', 'Stokke Tripp Trapp', '$265 (list $349)')}
${row('20% off', 'Stokke Clikk', '$119.20 (list $149)')}
${row('20% off', 'Thule Urban Glide 3', '$639.96 (list $799.95)')}
</div>
<div class="tip"><b>On Nov 20,</b> 49 of the 79 products we track were rated Good price and 8 were Wait.</div>
`, 'Prices to beat', C.roseSoft),

'14-when-does-stokke-go-on-sale': shell(`
<div class="kicker">Sale timing</div>
<h1 style="font-size:88px">When does <em>Stokke</em> go on sale?</h1>
<p class="sub">Stokke runs sales on its own US site fairly often. The windows we’ve verified:</p>
<div class="rows" style="gap:14px">
${row('Cyber Week 2025', 'Up to 30% off', 'Sitewide, through Dec 8, 2025')}
${row('Oct 2026', 'Up to 20% off', 'Ended Oct 23 · Tripp Trapp $295.90')}
${row('Nov 19 – Dec 8', 'Black Friday & Holiday', 'Tripp Trapp from 20%, YOYO³ up to 25%')}
${row('Nov 20', 'YOYO³ $299 at Stokke', 'Clikk $119.20 · Nomi $295.20')}
</div>
<div class="tip"><b>Pattern:</b> big Stokke sales have run through early December two years running.</div>
`, 'Stokke sale timing', C.honeySoft),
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
