# Pinterest batch 7 (not uploaded; post once the Pinterest 429 cooldown clears)

Seven 1000x1500 pins, one a day at ~12 PM ET (Day 1–7), numbered in posting order. Rendered by `render.mjs` (same style as batches 1–6; run from the repo root with `node marketing/pinterest/batch-7/render.mjs`, then `python3 contact-sheet.py` and `python3 check-pins.py` in this folder). Every price, discount and date comes from the site's own data (`data/products.json`, `price-snapshots.jsonl`, `sale-events.json`) and the live pages as published after the Dec 11, 2026 daily price refresh (refresh-log: 128/128 retailer prices, no changes vs Dec 10; pages checked Dec 11, ~10–11 AM ET). Numbers marked "calculated" are derived from list vs sale price, a 15% registry discount, or the gap between two stores' prices. No Amazon prices except the dated Prime Big Deal Days prices the site cites. Every pin links to a different page. All 7 destination URLs returned HTTP 200 on Dec 11, 2026.

Mix: seasonal (01 last-minute gifts, 02 Stokke holiday price, 05 New Year registry), evergreen guides (03 Prime Day vs Black Friday, 05, 06 compare stores), price history (02, 04, 07). No Black Friday deal is pitched as live.

Timing notes (re-check before uploading):
- Pin 01 is a holiday-gift pin: post it before ~Dec 20 or drop it / reword as "gifts for new parents" (no holiday wording in the pin itself except the "Last-minute gifts" kicker). Re-check prices on upload day.
- Pin 02: Stokke announced its sale through Dec 8 but kept showing sale prices through Dec 18. The Sleepi Mini was back to $798 on Dec 19, so on Dec 19 this pin (text + image) was reworded to past tense.
- Pins 04, 06, 07 quote Dec 11 prices; re-check the product pages on upload day.

UTM: `?utm_source=pinterest&utm_medium=social&utm_campaign=batch7`

Boards: Baby Gear Sales Calendar, Stroller & Car Seat Buying Tips, plus one proposed new board, **Gifts for New Parents** (pin 01 is gifts for the parents, not baby, so it doesn't fit "Baby's First Holiday & Birthday Gifts"; use that existing board instead if you'd rather not add one).

## 01. Day 1, 12 PM ET
- **Image:** `01-gifts-for-new-parents-under-150.png`
- **Title:** Last-Minute Gifts for New Parents Under $150: Bottle Warmer, Carriers, Monitor
- **Description:** Need a gift for new or expecting parents? Stuff they'll actually use, at prices we tracked Dec 11: Baby Brezza Bottle & Breastmilk Warmer $69.99, Ergobaby Embrace newborn carrier $99 (it hit $74 on Nov 20), Miku Pro breathing monitor $100 (list $130, since Nov 2), BabyBjörn Carrier Mini $119.99, Baby Brezza Sterilizer Dryer Advanced $149.99. Prices change daily, so check before you order. See what's a good price today.
- **URL:** https://babysaleseason.com/?utm_source=pinterest&utm_medium=social&utm_campaign=batch7
- **Board:** Gifts for New Parents (new; or Baby's First Holiday & Birthday Gifts)

## 02. Day 2, 12 PM ET
- **Image:** `02-stokke-sleepi-mini-price-history.png`
- **Title:** Stokke Sleepi Mini Price History: $712.10 Holiday Sale Price, Back to $798 (Dec 19)
- **Description:** Stokke Sleepi Mini bundle (mini bed, mattress, drape rod, sheet) on Stokke.com: $798 when we started tracking Nov 12, $712.10 from Nov 19 in Stokke's Black Friday & Holiday sale. Stokke announced the sale through Dec 8; it read $798 on Dec 9, then $712.10 again from Dec 10 with no new end date posted, through Dec 18. On Dec 19 it was back to $798. The $712.10 price was $85.90 off, about 11% (calculated). Check the current price before you buy. An oval mini crib that fits small rooms.
- **URL:** https://babysaleseason.com/sleep/stokke-sleepi-mini?utm_source=pinterest&utm_medium=social&utm_campaign=batch7
- **Board:** Baby Gear Sales Calendar

## 03. Day 3, 12 PM ET
- **Image:** `03-prime-day-vs-black-friday-2026.png`
- **Title:** Prime Day vs Black Friday for Baby Gear: Which Was Cheaper in 2026?
- **Description:** Should you buy at Prime Day or wait for Black Friday? In 2026 Black Friday won on all four we can compare. Owlet Dream Sock: $219.99 on Amazon at Prime Big Deal Days (Oct 6–7) vs $199.99 at Owlet.com Black Friday. Dream Duo 3: $299.99 vs $269.99. Nanit: $217.49 vs $199.99 at Nanit.com (Nov 24). Stokke YOYO3: $399.20 vs $299 at Stokke.com since Nov 3. Prime still beat full price on each. Plan around the sale calendar.
- **URL:** https://babysaleseason.com/sales-calendar?utm_source=pinterest&utm_medium=social&utm_campaign=batch7
- **Board:** Baby Gear Sales Calendar

## 04. Day 4, 12 PM ET
- **Image:** `04-uppababy-cruz-v3-price-history.png`
- **Title:** UPPAbaby Cruz V3 Price History: $719.99 Was the Black Friday Sale, $899.99 Now
- **Description:** UPPAbaby Cruz V3 on UPPAbaby.com, for the color we track: $899.99 since Oct 16, then $719.99 (20% off, calculated) from Nov 23 in UPPAbaby's rare Black Friday sale, back to $899.99 on Dec 2 and still $899.99 on Dec 11. UPPAbaby rarely discounts outside Black Friday, so if you're buying before next November, your 15% registry completion discount saves $135 on $899.99 (calculated). The Cruz V3 launched Aug 5, 2025.
- **URL:** https://babysaleseason.com/strollers/uppababy-cruz-v3?utm_source=pinterest&utm_medium=social&utm_campaign=batch7
- **Board:** Stroller & Car Seat Buying Tips

## 05. Day 5, 12 PM ET
- **Image:** `05-registry-gear-that-never-drops.png`
- **Title:** New Year Registry Tip: Baby Gear That Didn't Drop Even on Black Friday 2026
- **Description:** Building your baby registry in the new year? Put the gear that never goes on sale on it and let the 15% completion discount do the work. Same price every day we checked, Oct 16 to Dec 11, 2026, Black Friday included: Nuna MIXX next $900, Doona X $850, Nuna PIPA aire rx $650, Cybex Cloud T SensorSafe $649.95, BabyBjörn Harmony $249.99. 15% off $900 = $135 (calculated). Heads up: Babylist's discount excludes Nuna.
- **URL:** https://babysaleseason.com/registry-completion-discounts?utm_source=pinterest&utm_medium=social&utm_campaign=batch7
- **Board:** Baby Gear Sales Calendar

## 06. Day 6, 12 PM ET
- **Image:** `06-same-gear-different-price.png`
- **Title:** Same Baby Gear, Different Price: Why You Should Check Every Store ($199.98 Gap)
- **Description:** The same car seat can cost very different amounts depending on the store. In-stock prices for the color we track, Dec 19: Cybex Aton G Swivel $299.97 at Albee Baby vs $499.95 at MacroBaby, a $199.98 gap. Stokke Clikk high chair $149 at Stokke and Albee vs $179.99 at MacroBaby ($30.99). Baby Brezza Formula Pro Advanced $229.99 at Baby Brezza vs $264.99 at MacroBaby ($35). Gaps are calculated; match the exact color and version.
- **URL:** https://babysaleseason.com/car-seats/cybex-aton-g-swivel?utm_source=pinterest&utm_medium=social&utm_campaign=batch7
- **Board:** Stroller & Car Seat Buying Tips

## 07. Day 7, 12 PM ET
- **Image:** `07-uppababy-mesa-v3-price-history.png`
- **Title:** UPPAbaby Mesa V3 Price History: $279.99 Low, $349.99 Now (Due Spring 2027?)
- **Description:** Due in spring 2027 and eyeing the UPPAbaby Mesa V3 infant car seat? On UPPAbaby.com, for the color we track: $349.99 since Oct 16, $279.99 (20% off, calculated) from Nov 23 for Black Friday, back to $349.99 on Dec 2 and still $349.99 on Dec 11. No sale before your due date? A 15% registry completion discount takes $52.50 off, about $297.49 (calculated). It clicks into the Vista, Cruz and Minu. Install it about a month before baby.
- **URL:** https://babysaleseason.com/car-seats/uppababy-mesa-v3?utm_source=pinterest&utm_medium=social&utm_campaign=batch7
- **Board:** Stroller & Car Seat Buying Tips
