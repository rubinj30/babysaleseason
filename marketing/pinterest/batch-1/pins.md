# Pinterest batch 1 (DRAFT, not posted)

Six vertical pins, 1000x1500 PNG, rendered by `render.mjs` (headless Chrome; brand colors from `src/styles/global.css`; Source Serif Pro + Inter stand in for the site's Iowan Old Style / system sans). `contact-sheet.png` shows all six. Every figure comes from the repo data (`data/products.json`, `data/price-snapshots.jsonl`, `data/known-sale-prices.json`, `data/brands.json`, `data/sale-events.json`) as published on the linked page, which carries the sources. Figures checked Nov 1, 2026.

UTM on every link: `?utm_source=pinterest&utm_medium=social&utm_campaign=batch1`. All six destination URLs returned HTTP 200 on Nov 1, 2026.

---

## 1. When do car seats go on sale?
- **Image:** `01-when-car-seats-go-on-sale.png`
- **Title:** When Do Car Seats Go on Sale? The 2026 Timing Guide for New Parents
- **Description:** Wondering when car seats go on sale? Premium seats from Nuna, UPPAbaby, Cybex and Doona rarely get discounted, but there are real windows: Black Friday (Cybex had up to 40% off select car seats in 2025), Target's Car Seat Trade-In every April and September (a 20% bonus for any old seat) and your 15% registry completion discount. Plan it around your due date and get the infant seat installed about a month early.
- **URL:** https://babysaleseason.com/when-do-car-seats-go-on-sale?utm_source=pinterest&utm_medium=social&utm_campaign=batch1
- **Board:** Stroller & Car Seat Buying Tips
- **Data:** Cybex up to 40% (BF 2025, brands.json/Shomp); Target trade-in 20% (sale-events.json); Nuna 30% at Nordstrom Cyber Week 2025 (brands.json/The Bump); registry 15% (registry page); install ~1 month early (site advice, citing the AAP).

## 2. When do strollers go on sale?
- **Image:** `02-when-strollers-go-on-sale.png`
- **Title:** When Do Strollers Go on Sale? Real Stroller Discounts, Month by Month
- **Description:** Shopping for a stroller? Here's when stroller sales actually happen. Black Friday stroller deals are the big one: about 20% off UPPAbaby Vista V3 and select Cruz V3 colors in 2025, plus up to 30% off Stokke. October Prime Big Deal Days had the Stokke YOYO3 at $399.20. Tip: UPPAbaby cut its list prices in Sept 2025, so a "deal" quoted against the old price isn't the deal it looks like.
- **URL:** https://babysaleseason.com/when-do-strollers-go-on-sale?utm_source=pinterest&utm_medium=social&utm_campaign=batch1
- **Board:** Stroller & Car Seat Buying Tips
- **Data:** UPPAbaby ~20% (BF 2025, Parents); Stokke up to 30% sitewide through Dec 8, 2025 (The Bump); YOYO³ $399.20, was $499.99 (known-sale-prices.json, Oct 6–7, 2026); Vista V3 list $1,199.99 → $999.99 on Sept 12, 2025 (brands.json).

## 3. Black Friday baby gear 2026: what to watch
- **Image:** `03-black-friday-baby-gear-2026.png`
- **Title:** Black Friday Baby Gear 2026: What Went on Sale Last Year and What to Watch
- **Description:** Black Friday 2026 is Nov 27 and Cyber Monday is Nov 30. Here's what went on sale last year so you can spot real Black Friday baby deals: SNOO 30% off, up to 40% off select Cybex car seats, up to 30% off Stokke, about 20% off UPPAbaby Vista V3, and Owlet Dream Sock $100 off. Many 2025 deals started around Nov 20, so get your shortlist and today's prices ready now.
- **URL:** https://babysaleseason.com/black-friday-baby-gear?utm_source=pinterest&utm_medium=social&utm_campaign=batch1
- **Board:** Black Friday Baby Deals
- **Data:** all from the black-friday-cyber-monday event in sale-events.json and brands.json (SNOO 30% BF 2024 + 2025; Cybex up to 40% select car seats; Stokke up to 30% through Dec 8, 2025; UPPAbaby ~20%; Owlet $100 Dream Sock / $110 Dream Duo 3, Nov 20 – Dec 2, 2025).

## 4. Baby gear sales calendar by month
- **Image:** `04-baby-gear-sales-calendar.png`
- **Title:** Baby Gear Sale Calendar: The Best Time to Buy Baby Stuff, Month by Month
- **Description:** Save this baby gear sales calendar for your registry planning. When to buy baby stuff on sale: Target's Car Seat Trade-In in April and September, Prime Big Deal Days in October for baby monitors and carriers, Black Friday for strollers, car seats and SNOO, and a 15% registry completion discount in your last two months. Every date on the full calendar links to its source.
- **URL:** https://babysaleseason.com/sales-calendar?utm_source=pinterest&utm_medium=social&utm_campaign=batch1
- **Board:** Baby Gear Sales Calendar
- **Data:** months from sale-events.json (Big Spring Sale Mar 25–31, 2026; trade-in Apr 19 – May 2 and Sept 20 – Oct 3, 2026; Prime Day "typically June–July", June 23–26 in 2026; Nordstrom Jul 18 – Aug 9, 2026; Prime Big Deal Days Oct 6–7, 2026; Black Friday Nov 27, 2026).

## 5. Registry completion discounts explained
- **Image:** `05-registry-completion-discounts.png`
- **Title:** Registry Completion Discounts Explained: Amazon vs Target vs Babylist
- **Description:** The baby registry completion discount is often the best deal on brands like UPPAbaby that rarely go on sale. Amazon, Target and Babylist all give 15% off, but the rules differ: Amazon caps it at $300, Babylist at $600 (and excludes Nuna), and Target's opens 8 weeks before your due date and can be used twice. On a $899.99 UPPAbaby Vista V3, 15% is about $135 off.
- **URL:** https://babysaleseason.com/registry-completion-discounts?utm_source=pinterest&utm_medium=social&utm_campaign=batch1
- **Board:** Baby Gear Sales Calendar
- **Data:** rules from each store's help page as published on /registry-completion-discounts (checked Oct 30, 2026); Vista V3 $899.99 is the UPPAbaby brand-site price in price-snapshots.jsonl (Nov 1, 2026); $135 is 15% of that, rounded.

## 6. SNOO price history
- **Image:** `06-snoo-price-history.png`
- **Title:** Will SNOO Be 30% Off for Black Friday 2026? SNOO Price History
- **Description:** Thinking about a SNOO? Happiest Baby took 30% off for Black Friday in 2024 and 2025, about $1,186.50 last year. But the SNOO now lists at $1,995, up from about $1,695. If 30% off comes back, that's $1,396.50 (our math, not an announced price). See the SNOO price history, Black Friday SNOO sale timing, and the buy vs rent math before you decide.
- **URL:** https://babysaleseason.com/sleep/happiest-baby-snoo?utm_source=pinterest&utm_medium=social&utm_campaign=batch1
- **Board:** Black Friday Baby Deals
- **Data:** $1,995 = Happiest Baby brand-site price in price-snapshots.jsonl (daily since Oct 16, 2026, latest Nov 1); $1,186.50 = known-sale-prices.json (BF 2025, SheKnows); ~$1,695 prior regular price and 2024 30% off = brands.json (Forbes/SheKnows); $1,396.50 = 70% of $1,995 (our arithmetic, labeled as such on the pin).
