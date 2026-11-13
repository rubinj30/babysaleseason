// Renders the batch-3 Pinterest pins (1000x1500 PNG) from HTML with headless Chrome.
// Every figure below comes from data/ (products.json, price-snapshots.jsonl, known-sale-prices.json,
// brands.json, sale-events.json) as published on the guide pages; see pins.md for sources per pin.
// Run from the repo root: node marketing/pinterest/batch-3/render.mjs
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
'01-black-friday-2026-announced': shell(`
<div class="kicker">Black Friday 2026</div>
<h1 style="font-size:84px">Baby Black Friday: <em>what’s already dated</em></h1>
<p class="sub">Black Friday Nov 27 · Cyber Monday Nov 30. Here’s what brands have put on the calendar so far.</p>
<div class="rows" style="gap:14px">
${row('Live now', 'SNOO 25% off', '$1,496.25 (was $1,995), through Nov 29')}
${row('Nov 19', 'Stokke sale starts', 'Tripp Trapp from 20% off, through Dec 8')}
${row('Nov 23?', 'UPPAbaby 20% off preview', 'Year not stated, so unconfirmed')}
${row('Nov 13', 'Thule Urban Glide 3 $639.96', '20% off $799.95 at three stores')}
</div>
<div class="tip"><b>Prices to beat:</b> our guide lists today’s price on all 79 products we track (checked Nov 13).</div>
`, 'Black Friday guide', C.roseSoft),

'02-thule-urban-glide-3-price-drop': shell(`
<div class="kicker">Price drop</div>
<h1 style="font-size:84px">Thule Urban Glide 3 just hit <em>$639.96</em></h1>
<p class="sub">The jogging stroller sat at $799.95 at every store we track until Nov 12.</p>
<div class="rows" style="gap:14px">
${row('Until Nov 12', '$799.95', 'Albee Baby, then Thule + MacroBaby too')}
${row('Nov 13', '$639.96 everywhere', 'Thule, Albee Baby and MacroBaby')}
${row('You save', '$159.99 · 20% off', 'Calculated from tracked prices')}
${row('Nov 27', 'Black Friday 2026', 'Cyber Monday Nov 30')}
</div>
<div class="tip"><b>Heads up:</b> lowest we’ve tracked since Oct 16. We haven’t verified a Thule sale pattern yet.</div>
`, 'Urban Glide 3 tracker', C.skySoft),

'03-snoo-black-friday-sale-live': shell(`
<div class="kicker">Sale is live</div>
<h1 style="font-size:84px">SNOO Black Friday 2026: <em>25% off, not 30%</em></h1>
<p class="sub">Happiest Baby’s sale runs Nov 9–29 (PST) on happiestbaby.com.</p>
<div class="rows" style="gap:14px">
${row('Now', 'New SNOO $1,496.25', 'Was $1,995 (checked Nov 13)')}
${row('Now', 'Pre-Loved SNOO $1,046.25', 'Was $1,395 (reviewed Nov 10)')}
${row('2024 + 2025', '30% off', 'About $1,695 → about $1,186 in 2025')}
${row('Ends', 'Nov 29, 11:59 PM PST', 'Select products, US delivery only')}
</div>
<div class="tip"><b>Why less?</b> The SNOO list price is now $1,995, up from about $1,695 last year.</div>
`, 'SNOO sale guide', C.honeySoft),

'04-first-holiday-birthday-gifts': shell(`
<div class="kicker">Gift guide</div>
<h1 style="font-size:84px">Baby’s first holiday & <em>first birthday</em> gifts</h1>
<p class="sub">Big Step2 gifts grandparents ask about, sorted by Step2’s own age ranges.</p>
<div class="rows" style="gap:14px">
${row('1 yr+', 'Sports-tastic Activity Center', '$69.99 · indoor table for early walkers')}
${row('18 mo+', 'Side-By-Side Push Around SUV', '$199.99 (was $209.99) · two-seat push car')}
${row('18 mo+', 'Panda Climber', '$169.99 · compact first climber')}
${row('2 yrs+', 'LifeStyle Dream Kitchen', '$259.99 · full-size play kitchen')}
</div>
<div class="tip"><b>15 picks</b> from $69.99 to $599.99. Prices from Step2.com, checked Nov 13.</div>
`, 'See the gift guide', C.sageSoft),

'05-cradlewise-smart-crib-new-low': shell(`
<div class="kicker">New low</div>
<h1 style="font-size:84px">Cradlewise Smart Crib now from <em>$1,299</em></h1>
<p class="sub">The bassinet-to-crib with auto-bounce dropped $200 on Cradlewise’s site.</p>
<div class="rows" style="gap:14px">
${row('Oct 16', 'From $1,499', 'Brand site: $1,499–$1,799 by version')}
${row('Nov 13', 'From $1,299', 'Lowest version · others up to $1,599')}
${row('You save', '$200 · about 13%', 'Calculated from tracked prices')}
${row('Nov 27', 'Black Friday 2026', 'Cyber Monday Nov 30')}
</div>
<div class="tip"><b>Compare:</b> SNOO is $1,496.25 in Happiest Baby’s Black Friday sale (Nov 13).</div>
`, 'Cradlewise tracker', C.skySoft),

'06-car-seat-prices-to-beat': shell(`
<div class="kicker">Prices to beat</div>
<h1 style="font-size:88px">Car seat deals <em>before Black Friday</em></h1>
<p class="sub">What 4 popular seats cost on Nov 13, and the number to beat.</p>
<div class="rows" style="gap:14px">
${row('Aria V2', '$399.99 at UPPAbaby', 'Down from $449.99 on Oct 21 (11% off)')}
${row('Aton G Swivel', '$299.97 at Albee Baby', 'Cybex BF 2025: up to 40% off select seats')}
${row('Clek Foonf', '$649.99 today', 'We saw $559.99 at Albee Baby in October')}
${row('Doona+', '$550 everyday', 'Same as its Black Friday 2025 sale price')}
</div>
<div class="tip"><b>Need it before baby arrives?</b> Don’t wait on a sale that might skip your seat.</div>
`, 'Car seat prices', C.roseSoft),

'07-bugaboo-black-friday': shell(`
<div class="kicker">Brand timing</div>
<h1 style="font-size:88px">Bugaboo Black Friday: <em>prices to beat</em></h1>
<p class="sub">Bugaboo runs a Black Friday event on bugaboo.com, plus a year-round outlet.</p>
<div class="rows" style="gap:14px">
${row('Fox 5 Renew', '$1,499 today', 'We saw $1,274.15 at MacroBaby Nov 7')}
${row('Dragonfly', '$769.30 at Albee Baby', 'Down from $879.20 in October')}
${row('Giraffe', '$419 high chair', 'Unchanged since Oct 16')}
${row('Nov 27', 'Black Friday 2026', 'Cyber Monday Nov 30')}
</div>
<div class="tip"><b>Bar to beat:</b> the Fox 5 Renew already hit $1,274.15 this month. Don’t pay $1,499.</div>
`, 'Bugaboo sale guide', C.honeySoft),

'08-miku-pro-good-price': shell(`
<div class="kicker">Good price</div>
<h1 style="font-size:84px">Miku Pro monitor: <em>$100</em>, 23% below list</h1>
<p class="sub">Contact-free breathing monitor. List price $130 on Miku’s site.</p>
<div class="rows" style="gap:14px">
${row('Until Nov 1', '$130', 'Miku’s site, everyday price')}
${row('Since Nov 2', '$100', 'Lowest we’ve tracked (still $100 Nov 13)')}
${row('Compare', 'Nanit Pro $289.99', 'Owlet Dream Sock $299.99 (Nov 13)')}
${row('Nov 27', 'Black Friday 2026', 'No verified Miku sale pattern yet')}
</div>
<div class="tip"><b>Our call:</b> Good price. It’s at the lowest price we’ve seen.</div>
`, 'Miku Pro tracker', C.sageSoft),

'09-stokke-clikk-before-sale': shell(`
<div class="kicker">Stokke sale starts Nov 19</div>
<h1 style="font-size:88px">Stokke Clikk: <em>already $149</em></h1>
<p class="sub">The light, tool-free high chair is 21% below its $189 list today.</p>
<div class="rows" style="gap:14px">
${row('List', '$189', 'Stokke’s original price')}
${row('Nov 13', '$149 at Stokke', 'Albee Baby $149 too')}
${row('Lowest', '$143.45', 'Albee Baby, Oct 16')}
${row('Nov 19', 'Stokke sale: up to 20% off', 'Clikk is included, through Dec 8')}
</div>
<div class="tip"><b>Tip:</b> compare any sale price with $149 before you wait. “Up to” isn’t every color.</div>
`, 'Clikk tracker', C.honeySoft),

'10-plan-baby-gear-by-due-date': shell(`
<div class="kicker">Expecting?</div>
<h1 style="font-size:88px">Plan baby gear <em>by due date</em></h1>
<p class="sub">Enter your due date. See what to buy when, and which real sales land before you need it.</p>
<div class="rows" style="gap:14px">
${row('Nov 19', 'Stokke Black Friday sale', 'Through Dec 8, per Stokke')}
${row('Nov 27–30', 'Black Friday + Cyber Monday', '2026 calendar dates')}
${row('Spring + fall', 'Target car seat trade-in', 'Apr 19–May 2 + Sept 20–Oct 3, 2026')}
${row('Always on', 'Registry completion', 'About 15% off what’s left on your registry')}
</div>
<div class="tip"><b>Free, no sign-up.</b> Your plan is saved only in your browser.</div>
`, 'Plan my gear', C.skySoft),

'11-stokke-black-friday-sale-starts': shell(`
<div class="kicker">Starts today</div>
<h1 style="font-size:84px">Stokke Black Friday sale: <em>Nov 19–Dec 8</em></h1>
<p class="sub">Stokke’s announced discounts on its own US site:</p>
<div class="rows" style="gap:14px">
${row('Tripp Trapp', 'Starting at 20% off', '$349 on stokke.com (Nov 13)')}
${row('YOYO³', 'Up to 25% off', 'Accessories up to 35% · $299 on Nov 13')}
${row('Snoozi', 'Up to 35% off', 'Bassinet')}
${row('Limas', 'Up to 30% off', 'Baby carrier')}
</div>
<div class="tip"><b>Per Stokke,</b> announced Nov 10. “Up to” means not every color or bundle gets the top discount.</div>
`, 'Stokke sale guide', C.roseSoft),

'12-step2-when-on-sale': shell(`
<div class="kicker">Toy gift timing</div>
<h1 style="font-size:88px">When does <em>Step2</em> go on sale?</h1>
<p class="sub">Small markdowns on step2.com all year. The deepest cuts we’ve sourced came around Black Friday.</p>
<div class="rows" style="gap:14px">
${row('BF 2025', 'Roller Coaster $128', 'Step2’s Sneak Peek price, down from $160')}
${row('Now', 'Push Around SUV $199.99', 'Was $209.99 on step2.com')}
${row('Tracked', '17 Step2 toys', 'Kitchens, climbers, playhouses, wagons')}
${row('Nov 27', 'Black Friday 2026', 'Step2’s collection: “Merry Moments Toy Sale”')}
</div>
<div class="tip"><b>Heads up:</b> on Nov 10, Step2’s Black Friday collection listed no products yet.</div>
`, 'Step2 sale guide', C.sageSoft),

'13-stroller-prices-to-beat': shell(`
<div class="kicker">Prices to beat</div>
<h1 style="font-size:84px">Stroller deals: <em>what’s actually low</em></h1>
<p class="sub">Black Friday is next week. Here’s where 4 strollers stood on Nov 13.</p>
<div class="rows" style="gap:14px">
${row('YOYO³', '$299 at Stokke', 'Good price · Stokke sale from Nov 19')}
${row('Urban Glide 3', '$639.96', '20% off $799.95 at Thule, Albee + MacroBaby')}
${row('Vista V3', '$899.99 at UPPAbaby', '2025 BF: about 20% off at retailers')}
${row('Kona', '$649.99 at UPPAbaby', 'Full price · rated Wait')}
</div>
<div class="tip"><b>On Nov 13,</b> only 1 of the 15 strollers we track was rated Good price.</div>
`, 'Stroller prices', C.honeySoft),

'14-owlet-black-friday': shell(`
<div class="kicker">Monitor timing</div>
<h1 style="font-size:84px">Owlet Black Friday: <em>what last year looked like</em></h1>
<p class="sub">Owlet runs promos on its own site around Black Friday.</p>
<div class="rows" style="gap:14px">
${row('BF 2025', '$100 off Dream Sock', 'owletcare.com, Nov 20–Dec 2, 2025')}
${row('BF 2025', '$110 off Dream Duo 3', 'Sock + camera bundle')}
${row('BF 2025', '$30 off Dream Sight', 'HD video camera')}
${row('Nov 13', 'Sock $299.99 · Sight $99.99', 'Dream Duo 3 $379.99 on owletcare.com')}
</div>
<div class="tip"><b>All three are rated Wait:</b> full price, with Black Friday days away.</div>
`, 'Owlet sale guide', C.skySoft),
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
