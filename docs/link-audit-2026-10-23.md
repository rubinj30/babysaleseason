# Outbound link audit, 2026-10-23

Crawl of every `<a href>` in the built site (`dist/`, 93 pages) that leaves babysaleseason.com. The Mailchimp signup is a `<form>` (no `<a>`), and the site has no social links.

## Summary

- **Before:** 525 external links; 448 not on amazon.com. **165 non-Amazon commerce links** (rel="sponsored"): 62 Target commerce, 58 Other-retailer commerce, 45 Brand-site commerce. Amazon: 77 links, 12 without the tag (all the Amazon registry help article).
- **After:** 495 external links; 200 commerce links, **0 non-Amazon**. 212 amazon.com links, **0 untagged**. Every remaining non-Amazon link is a citation (sources, MSRP checks, official event/help pages, press), shown as a small underlined source link, never a button.

## What changed

- Product pages: retailer rows (brand site, MacroBaby, Albee Baby) keep their price, status and date as plain text with no link. The Target row ("Price not collected yet" + Target search) is removed. The Amazon row and a new button under the verdict say "Check price on Amazon →" (tagged search for the product name, or the Amazon product URL if products.json ever gets an `amazon` retailer).
- Brand pages: new "Search <Brand> on Amazon →" button and a "Check on Amazon →" per product row.
- Sale-event cards (sales calendar, Black Friday page): every card gets an Amazon link; cards for Target, Walmart, Nordstrom sales say so in the label, e.g. "Compare baby gear on Amazon (not a Target link)". Registry card links to the Amazon registry.
- Target trade-in page: "Compare car seat prices on Amazon →" (labelled as not part of Target's trade-in). Target's own pages stay as source links.
- Amazon help-article citations now carry tag=babysaleseaso-20 (sourceHref in src/lib/links.ts).
- Newsletter script: the SNOO "Happiest Baby" product link is now "Check SNOO on Amazon"; Stokke's "sale page" link is labelled "source"; Amazon citations get the tag.
- products.json and the price refresher are untouched (non-Amazon URLs are still used to collect prices, just not rendered as links).

## Before (production as of 2026-10-23)

525 external links (links to babysaleseason.com, mailto: and in-page anchors excluded).

| Category | Links |
|---|---|
| Amazon commerce (tagged) | 65 |
| Amazon informational (help article, untagged) | 12 |
| Brand-site commerce (price-table button) | 45 |
| Informational: Amazon press (aboutamazon.com) | 3 |
| Informational: MSRP / price-range citation (brand product page) | 44 |
| Informational: Target official / help / press page | 15 |
| Informational: brand/retailer sale page or fact page cited as a source | 59 |
| Informational: press / news / editorial citation | 160 |
| Informational: privacy-policy reference | 2 |
| Other-retailer commerce (price-table button) | 58 |
| Target commerce (search button) | 62 |

### Amazon commerce (tagged)

| Host | Link text | Count | Pages | Example URL |
|---|---|---|---|---|
| www.amazon.com | Check → | 62 | /car-seats/clek-foonf, /car-seats/clek-liing, /car-seats/cybex-aton-g-swivel … (+59 more) | https://www.amazon.com/s?k=Clek+Foonf&i=baby-products&tag=babysaleseaso-20 (+61 more) |
| www.amazon.com | Start an Amazon registry → | 3 | /black-friday-baby-gear, /, /registry-completion-discounts | https://www.amazon.com/baby-reg/homepage?tag=babysaleseaso-20 |

### Amazon informational (help article, untagged)

| Host | Link text | Count | Pages | Example URL |
|---|---|---|---|---|
| www.amazon.com | Source | 9 | /car-seats/uppababy-aria-v2, /car-seats/uppababy-mesa-v3, /car-seats/uppababy-rove … (+6 more) | https://www.amazon.com/gp/help/customer/display.html?nodeId=GV4FFW94JAGFL4RH |
| www.amazon.com | Amazon Help: Baby Registry Completion Discount | 2 | /registry-completion-discounts, /sales-calendar | https://www.amazon.com/gp/help/customer/display.html?nodeId=GV4FFW94JAGFL4RH |
| www.amazon.com | Amazon Help: completion discount | 1 | /brands/uppababy | https://www.amazon.com/gp/help/customer/display.html?nodeId=GV4FFW94JAGFL4RH |

### Brand-site commerce (price-table button)

| Host | Link text | Count | Pages | Example URL |
|---|---|---|---|---|
| uppababy.com | View → | 9 | /car-seats/uppababy-aria-v2, /car-seats/uppababy-mesa-v3, /car-seats/uppababy-rove … (+6 more) | https://uppababy.com/car-seats/infant/aria-v2/ (+8 more) |
| babybrezza.com | View → | 6 | /feeding/baby-brezza-bottle-breastmilk-warmer, /feeding/baby-brezza-bottle-washer-pro, /feeding/baby-brezza-food-maker-deluxe … (+3 more) | https://babybrezza.com/products/bottle-breastmilk-warmer (+5 more) |
| www.stokke.com | View → | 5 | /high-chairs/stokke-clikk, /high-chairs/stokke-nomi, /high-chairs/stokke-tripp-trapp … (+2 more) | https://www.stokke.com/USA/en-us/high-chairs/clikk-highchairs/5521.html (+4 more) |
| ergobaby.com | View → | 4 | /carriers/ergobaby-aerloom, /carriers/ergobaby-embrace, /carriers/ergobaby-omni-classic, /carriers/ergobaby-omni-deluxe | https://ergobaby.com/products/aerloom-baby-carrier (+3 more) |
| www.doona.com | View → | 4 | /car-seats/doona-latch-base, /car-seats/doona-plus, /car-seats/doona-x-latch-base, /car-seats/doona-x | https://www.doona.com/en-us/car-seat-stroller/accessories/latch-base (+3 more) |
| owletcare.com | View → | 3 | /monitors/owlet-dream-duo-3, /monitors/owlet-dream-sight, /monitors/owlet-dream-sock | https://owletcare.com/products/dream-duo-3 (+2 more) |
| www.cybex-online.com | View → | 3 | /car-seats/cybex-callisto-g-360, /car-seats/cybex-cloud-t, /strollers/cybex-eos | https://www.cybex-online.com/en/us/p/cs-go-callisto-g-360-sensorsafe-3.html (+2 more) |
| clekinc.com | View → | 2 | /car-seats/clek-foonf, /car-seats/clek-liing | https://clekinc.com/products/foonf (+1 more) |
| www.babybjorn.com | View → | 2 | /carriers/babybjorn-harmony, /carriers/babybjorn-mini | https://www.babybjorn.com/products/baby-carriers/baby-carrier-harmony/ (+1 more) |
| www.bugaboo.com | View → | 2 | /high-chairs/bugaboo-giraffe, /strollers/bugaboo-fox-5-renew | https://www.bugaboo.com/us-en/high-chair/bugaboo-giraffe/bugaboo-giraffe-PM008226.html (+1 more) |
| cradlewise.com | View → | 1 | /sleep/cradlewise-smart-crib | https://cradlewise.com/en-US/product/smart-crib |
| mikucare.com | View → | 1 | /monitors/miku-pro | https://mikucare.com/products/miku-pro-smart-baby-monitor |
| www.halosleep.com | View → | 1 | /sleep/halo-bassinest-swivel-3 | https://www.halosleep.com/products/bassinest-swivel-sleeper-3-0-4792 |
| www.happiestbaby.com | View → | 1 | /sleep/happiest-baby-snoo | https://www.happiestbaby.com/products/snoo-smart-bassinet |
| www.nanit.com | View → | 1 | /monitors/nanit-pro | https://www.nanit.com/products/smart-baby-monitor |

### Informational: Amazon press (aboutamazon.com)

| Host | Link text | Count | Pages | Example URL |
|---|---|---|---|---|
| www.aboutamazon.com | About Amazon: Big Spring Sale 2026, March 25–31 | 1 | /sales-calendar | https://www.aboutamazon.com/news/retail/amazon-big-spring-sale-faq |
| www.aboutamazon.com | About Amazon: Prime Day 2026 runs June 23–26 | 1 | /sales-calendar | https://www.aboutamazon.com/news/retail/amazon-prime-day-june-2026 |
| www.aboutamazon.com | About Amazon: Prime Big Deal Days 2026 is Oct 6–7 | 1 | /sales-calendar | https://www.aboutamazon.com/news/retail/amazon-prime-big-deals-day-2026-when-october-6-7 |

### Informational: MSRP / price-range citation (brand product page)

| Host | Link text | Count | Pages | Example URL |
|---|---|---|---|---|
| uppababy.com | checked <date> | 7 | /car-seats/uppababy-aria-v2, /car-seats/uppababy-mesa-v3, /car-seats/uppababy-rove … (+4 more) | https://uppababy.com/car-seats/infant/aria-v2/ (+6 more) |
| babybrezza.com | checked <date> | 6 | /feeding/baby-brezza-bottle-breastmilk-warmer, /feeding/baby-brezza-bottle-washer-pro, /feeding/baby-brezza-food-maker-deluxe … (+3 more) | https://babybrezza.com/products/bottle-breastmilk-warmer (+5 more) |
| www.doona.com | checked <date> | 4 | /car-seats/doona-latch-base, /car-seats/doona-plus, /car-seats/doona-x-latch-base, /car-seats/doona-x | https://www.doona.com/en-us/car-seat-stroller/accessories/latch-base (+3 more) |
| www.stokke.com | checked <date> | 4 | /high-chairs/stokke-clikk, /high-chairs/stokke-nomi, /high-chairs/stokke-tripp-trapp, /sleep/stokke-sleepi-mini | https://www.stokke.com/USA/en-us/high-chairs/clikk-highchairs/5521.html (+3 more) |
| ergobaby.com | checked <date> | 3 | /carriers/ergobaby-aerloom, /carriers/ergobaby-embrace, /carriers/ergobaby-omni-classic | https://ergobaby.com/products/aerloom-baby-carrier (+2 more) |
| owletcare.com | checked <date> | 3 | /monitors/owlet-dream-duo-3, /monitors/owlet-dream-sight, /monitors/owlet-dream-sock | https://owletcare.com/products/dream-duo-3 (+2 more) |
| www.cybex-online.com | checked <date> | 3 | /car-seats/cybex-callisto-g-360, /car-seats/cybex-cloud-t, /strollers/cybex-eos | https://www.cybex-online.com/en/us/p/cs-go-callisto-g-360-sensorsafe-3.html (+2 more) |
| clekinc.com | checked <date> | 2 | /car-seats/clek-foonf, /car-seats/clek-liing | https://clekinc.com/products/foonf (+1 more) |
| uppababy.com | brand site, <date> | 2 | /sleep/uppababy-remi, /strollers/uppababy-vista-v3 | https://uppababy.com/at-home/playard/remi/ (+1 more) |
| www.babybjorn.com | checked <date> | 2 | /carriers/babybjorn-harmony, /carriers/babybjorn-mini | https://www.babybjorn.com/products/baby-carriers/baby-carrier-harmony/ (+1 more) |
| www.bugaboo.com | checked <date> | 2 | /high-chairs/bugaboo-giraffe, /strollers/bugaboo-fox-5-renew | https://www.bugaboo.com/us-en/high-chair/bugaboo-giraffe/bugaboo-giraffe-PM008226.html (+1 more) |
| cradlewise.com | brand site, <date> | 1 | /sleep/cradlewise-smart-crib | https://cradlewise.com/en-US/product/smart-crib |
| ergobaby.com | brand site, <date> | 1 | /carriers/ergobaby-omni-deluxe | https://ergobaby.com/products/omni-deluxe-baby-carrier |
| mikucare.com | checked <date> | 1 | /monitors/miku-pro | https://mikucare.com/products/miku-pro-smart-baby-monitor |
| www.halosleep.com | checked <date> | 1 | /sleep/halo-bassinest-swivel-3 | https://www.halosleep.com/products/bassinest-swivel-sleeper-3-0-4792 |
| www.happiestbaby.com | checked <date> | 1 | /sleep/happiest-baby-snoo | https://www.happiestbaby.com/products/snoo-smart-bassinet |
| www.nanit.com | brand site, <date> | 1 | /monitors/nanit-pro | https://www.nanit.com/products/smart-baby-monitor |

### Informational: Target official / help / press page

| Host | Link text | Count | Pages | Example URL |
|---|---|---|---|---|
| corporate.target.com | Target: Car Seat Trade-In returns Sept 20 – Oct 3, 2026 | 3 | /sales-calendar, /target-car-seat-trade-in | https://corporate.target.com/press/fact-sheet/2026/09/target-car-seat-trade-in-fall-2026 |
| corporate.target.com | Target: Car Seat Trade-In, April 19 – May 2, 2026 | 2 | /sales-calendar, /target-car-seat-trade-in | https://corporate.target.com/news-features/article/2026/04/target-car-seat-trade-in-10-years-baby-event |
| www.target.com | Target Help: registry completion offer | 2 | /registry-completion-discounts, /sales-calendar | https://www.target.com/help/article/000062273 |
| www.target.com | Target: Car Seat Trade-In Event (official page) | 2 | /sales-calendar, /target-car-seat-trade-in | https://www.target.com/c/car-seat-trade-in-event/-/N-v41nu |
| corporate.target.com | Target: Circle Deal Days returns (press release) | 1 | /sales-calendar | https://corporate.target.com/press/release/2026/09/target-circle-deal-days-returns-with-major-savings-on-st… |
| corporate.target.com | Target | 1 | /target-car-seat-trade-in | https://corporate.target.com/press/fact-sheet/2026/09/target-car-seat-trade-in-fall-2026 |
| help.target.com | Target Help: Car Seat Trade-In offer in your account | 1 | /target-car-seat-trade-in | https://help.target.com/help/TargetGuestHelpArticleDetail?articleId=ka9Kd000000L7UjIAK&articleTitle=Why+don… |
| help.target.com | Target Help | 1 | /target-car-seat-trade-in | https://help.target.com/help/TargetGuestHelpArticleDetail?articleId=ka9Kd000000L7UjIAK&articleTitle=Why+don… |
| www.target.com | Target's event page | 1 | /target-car-seat-trade-in | https://www.target.com/c/car-seat-trade-in-event/-/N-v41nu |
| www.target.com | Target | 1 | /target-car-seat-trade-in | https://www.target.com/c/car-seat-trade-in-event/-/N-v41nu |

### Informational: brand/retailer sale page or fact page cited as a source

| Host | Link text | Count | Pages | Example URL |
|---|---|---|---|---|
| babybrezza.com | Source | 8 | /feeding/baby-brezza-bottle-breastmilk-warmer, /feeding/baby-brezza-bottle-washer-pro, /feeding/baby-brezza-food-maker-deluxe … (+5 more) | https://babybrezza.com/collections/sale-all-products |
| www.doona.com | Source | 6 | /car-seats/doona-latch-base, /car-seats/doona-plus, /car-seats/doona-x-latch-base … (+3 more) | https://www.doona.com/en-us/car-seat-stroller/collections/doona-nitro-black |
| www.bugaboo.com | Source | 5 | /black-friday-baby-gear, /high-chairs/bugaboo-giraffe, /strollers/bugaboo-butterfly-2 … (+2 more) | https://www.bugaboo.com/us-en/black-friday/ |
| www.cybex-online.com | Source | 5 | /black-friday-baby-gear, /car-seats/cybex-aton-g-swivel, /car-seats/cybex-callisto-g-360 … (+2 more) | https://www.cybex-online.com/en/us/black-friday-deals-sales.html |
| www.stokke.com | Source | 5 | /high-chairs/stokke-clikk, /high-chairs/stokke-nomi, /high-chairs/stokke-tripp-trapp … (+2 more) | https://www.stokke.com/USA/en-us/category/sale |
| owletcare.com | Source | 4 | /black-friday-baby-gear, /monitors/owlet-dream-duo-3, /monitors/owlet-dream-sight, /monitors/owlet-dream-sock | https://owletcare.com/pages/black-friday-2025-promo-terms |
| www.albeebaby.com | Source | 4 | /car-seats/cybex-aton-g-swivel, /car-seats/cybex-callisto-g-360, /car-seats/cybex-cloud-t, /strollers/cybex-eos | https://www.albeebaby.com/products/cybex-aton-g-swivel-sensorsafe-infant-car-seat-beach-blue-1 |
| owletcare.com | Owlet: Black Friday 2025 promo terms (Nov 20 to Dec 2, 2025) | 2 | /black-friday-baby-gear, /sales-calendar | https://owletcare.com/pages/black-friday-2025-promo-terms |
| uppababy.ca | UPPAbaby Canada: Jake Sale (20% off select Jake products) | 2 | /brands/uppababy, /strollers/uppababy-vista-v3 | https://uppababy.ca/jake-sale/ |
| uppababy.com | UPPAbaby: Our same premium baby gear, now at lower prices (Sept 12, 2025) | 2 | /brands/uppababy, /strollers/uppababy-vista-v3 | https://uppababy.com/blog/our-same-premium-baby-gear-now-at-lower-prices/ |
| www.babylist.com | Babylist: Registry Completion Discount | 2 | /registry-completion-discounts, /sales-calendar | https://www.babylist.com/registry-discount |
| www.cybex-online.com | Cybex US: Black Friday deals | 2 | /brands/cybex | https://www.cybex-online.com/en/us/black-friday-deals-sales.html |
| babybrezza.com | Baby Brezza: Sale | 1 | /brands/baby-brezza | https://babybrezza.com/collections/sale-all-products |
| buybuybaby.bedbathandbeyond.com | buybuy BABY website | 1 | /sales-calendar | https://buybuybaby.bedbathandbeyond.com/ |
| corporate.walmart.com | Walmart: Walmart Deals returns June 22–28, 2026 | 1 | /sales-calendar | https://corporate.walmart.com/news/2026/06/09/walmart-deals-returns-june-22-through-28-2026 |
| owletcare.com | Owlet: Black Friday 2025 promo terms | 1 | /brands/owlet | https://owletcare.com/pages/black-friday-2025-promo-terms |
| uppababy.com | UPPAbaby blog: ABC Kids Expo 2025 preview | 1 | /sales-calendar | https://uppababy.com/blog/abc-kids-expo-2025-uppababy-preview/ |
| www.albeebaby.com | Albee Baby: Cybex Aton G Swivel | 1 | /brands/cybex | https://www.albeebaby.com/products/cybex-aton-g-swivel-sensorsafe-infant-car-seat-beach-blue-1 |
| www.bugaboo.com | Bugaboo US: Black Friday | 1 | /brands/bugaboo | https://www.bugaboo.com/us-en/black-friday/ |
| www.doona.com | Doona US: Doona+ Nitro Black | 1 | /brands/doona | https://www.doona.com/en-us/car-seat-stroller/collections/doona-nitro-black |
| www.nanit.com | Nanit: Prime Day sale | 1 | /brands/nanit | https://www.nanit.com/pages/prime-day-sale |
| www.nanit.com | Source | 1 | /monitors/nanit-pro | https://www.nanit.com/pages/prime-day-sale |
| www.nanit.com | Nanit: Prime Day sale page | 1 | /sales-calendar | https://www.nanit.com/pages/prime-day-sale |
| www.stokke.com | Stokke US: Sale | 1 | /brands/stokke | https://www.stokke.com/USA/en-us/category/sale |

### Informational: press / news / editorial citation

| Host | Link text | Count | Pages | Example URL |
|---|---|---|---|---|
| www.thebump.com | Source | 42 | /black-friday-baby-gear, /car-seats/nuna-exec-next, /car-seats/nuna-pipa-aire-rx … (+27 more) | https://www.thebump.com/a/best-black-friday-cyber-monday-baby-deals (+1 more) |
| www.prnewswire.com | Source | 17 | /car-seats/nuna-exec-next, /car-seats/nuna-pipa-aire-rx, /car-seats/nuna-rava-next … (+14 more) | https://www.prnewswire.com/news-releases/nuna-expands-its-premium-car-seat-portfolio-with-the-launch-of-the… (+1 more) |
| www.thebump.com | source | 12 | /black-friday-baby-gear, /carriers/ergobaby-omni-classic, /feeding/baby-brezza-bottle-washer-pro … (+4 more) | https://www.thebump.com/a/amazon-prime-day-deals |
| www.thebump.com | The Bump: October Prime Day 2026 baby deals (updated Oct 6, 2026) | 12 | /brands/baby-brezza, /brands/ergobaby, /brands/nanit … (+3 more) | https://www.thebump.com/a/amazon-prime-day-deals |
| www.parents.com | Source | 10 | /black-friday-baby-gear, /car-seats/uppababy-aria-v2, /car-seats/uppababy-mesa-v3 … (+7 more) | https://www.parents.com/uppababy-black-friday-cyber-monday-sale-2025-11845707 |
| www.forbes.com | Source | 8 | /feeding/baby-brezza-bottle-breastmilk-warmer, /feeding/baby-brezza-bottle-washer-pro, /feeding/baby-brezza-food-maker-deluxe … (+5 more) | https://www.forbes.com/sites/forbes-personal-shopper/2026/06/25/amazon-prime-day-baby-deals/ |
| smartersavings.net | Source | 7 | /black-friday-baby-gear, /car-seats/doona-latch-base, /car-seats/doona-plus … (+4 more) | https://smartersavings.net/2025/11/doona-infant-car-seat-stroller-for-only-550-shipped-was-650.html |
| shomp.com | Source | 5 | /black-friday-baby-gear, /car-seats/cybex-aton-g-swivel, /car-seats/cybex-callisto-g-360 … (+2 more) | https://shomp.com/cybex/sales-history/black-friday |
| www.thebump.com | The Bump: Cyber Week baby deals 2025 | 5 | /brands/ergobaby, /brands/nanit, /brands/nuna, /brands/stokke | https://www.thebump.com/a/best-black-friday-cyber-monday-baby-deals |
| www.parents.com | Parents: UPPAbaby&#39;s rare Black Friday sale (2025) | 3 | /brands/uppababy, /strollers/uppababy-vista-v3 | https://www.parents.com/uppababy-black-friday-cyber-monday-sale-2025-11845707 |
| www.sheknows.com | SheKnows: SNOO Black Friday 2025 | 3 | /brands/happiest-baby | https://www.sheknows.com/parenting/articles/2895257/snoo-sale/ |
| shomp.com | Shomp: Cybex Black Friday sale history (2025) | 2 | /brands/cybex | https://shomp.com/cybex/sales-history/black-friday |
| shopping.yahoo.com | Yahoo Shopping: Target Black Friday 2026 predictions (no official start date yet) | 2 | /black-friday-baby-gear, /sales-calendar | https://shopping.yahoo.com/deals/articles/target-black-friday-predictions-2026-203424957.html |
| smartersavings.net | source | 2 | /black-friday-baby-gear, /car-seats/doona-plus | https://smartersavings.net/2025/11/doona-infant-car-seat-stroller-for-only-550-shipped-was-650.html |
| smartersavings.net | Smarter Savings: Doona+ $550 (Nov 2025) | 2 | /brands/doona | https://smartersavings.net/2025/11/doona-infant-car-seat-stroller-for-only-550-shipped-was-650.html |
| www.oregonlive.com | OregonLive: Target car seat trade-in through Oct. 4, 2025 | 2 | /sales-calendar, /target-car-seat-trade-in | https://www.oregonlive.com/shopping-deals/2025/09/target-is-having-its-biggest-baby-gear-sale-of-the-year-a… |
| www.prnewswire.com | Nordstrom via PR Newswire: Anniversary Sale July 18 – Aug 9, 2026 | 2 | /brands/nuna, /sales-calendar | https://www.prnewswire.com/news-releases/youre-invited-to-the-party-of-the-year-the-nordstrom-anniversary-s… |
| www.sheknows.com | Source | 2 | /black-friday-baby-gear, /sleep/happiest-baby-snoo | https://www.sheknows.com/parenting/articles/2895257/snoo-sale/ |
| www.sheknows.com | source | 2 | /black-friday-baby-gear, /sleep/happiest-baby-snoo | https://www.sheknows.com/parenting/articles/2895257/snoo-sale/ |
| www.thebump.com | The Bump: Cyber Week baby deals 2025 (Black Friday was Nov 28) | 2 | /black-friday-baby-gear, /sales-calendar | https://www.thebump.com/a/best-black-friday-cyber-monday-baby-deals |
| www.usatoday.com | USA Today: Target car seat trade-in, April 27 – May 10, 2025 | 2 | /sales-calendar, /target-car-seat-trade-in | https://www.usatoday.com/story/shopping/2025/04/18/target-car-seat-trade-in-event-april-2025/83105282007/ |
| www.usatoday.com | USA Today | 2 | /target-car-seat-trade-in | https://www.usatoday.com/story/shopping/2025/04/18/target-car-seat-trade-in-event-april-2025/83105282007/ |
| www.forbes.com | Forbes Vetted: Prime Day baby deals 2026 | 1 | /brands/baby-brezza | https://www.forbes.com/sites/forbes-personal-shopper/2026/06/25/amazon-prime-day-baby-deals/ |
| www.mom411.org | Fall 2026 | 1 | /target-car-seat-trade-in | https://www.mom411.org/post/target-car-seat-trade-in |
| www.nbcnews.com | NBC Select: Walmart Deal Days Oct 5–11, 2026 | 1 | /sales-calendar | https://www.nbcnews.com/select/shopping/walmart-october-deal-days-announcement-2026-rcna598998 |
| www.prnewswire.com | PR Newswire: RAVA next launch | 1 | /brands/nuna | https://www.prnewswire.com/news-releases/nuna-expands-its-premium-car-seat-portfolio-with-the-launch-of-the… |
| www.prnewswire.com | PR Newswire: Cruz V3 launch | 1 | /brands/uppababy | https://www.prnewswire.com/news-releases/uppababys-new-cruz-v3-just-dropped-and-its-kind-of-a-big-deal-3025… |
| www.prnewswire.com | PR Newswire: UPPAbaby showcases latest innovations at 20th ABC Expo (May 2024) | 1 | /sales-calendar | https://www.prnewswire.com/news-releases/uppababy-showcases-latest-innovations-at-20th-abc-expo-in-las-vega… |
| www.prnewswire.com | PR Newswire: UPPAbaby&#39;s new Cruz V3 just dropped (Aug 5, 2025) | 1 | /sales-calendar | https://www.prnewswire.com/news-releases/uppababys-new-cruz-v3-just-dropped-and-its-kind-of-a-big-deal-3025… |
| www.prnewswire.com | PR Newswire: Nuna launches RAVA next | 1 | /sales-calendar | https://www.prnewswire.com/news-releases/nuna-expands-its-premium-car-seat-portfolio-with-the-launch-of-the… |
| www.retaildive.com | Retail Dive: Beyond buys buybuy BABY for $5M | 1 | /sales-calendar | https://www.retaildive.com/news/beyond-acquires-buybuy-baby-for-5-million-bed-bath-beyond/738999/ |
| www.safeintheseat.com | Safe in the Seat: fall 2026 coupon usable through Oct 17, can be used twice | 1 | /sales-calendar | https://www.safeintheseat.com/post/target-car-seat-trade-in-event |
| www.safeintheseat.com | Safe in the Seat: next dates not announced yet | 1 | /target-car-seat-trade-in | https://www.safeintheseat.com/post/target-car-seat-trade-in-event |
| www.usatoday.com | USA Today: buybuy BABY closing all locations, online only (Oct 2024) | 1 | /sales-calendar | https://www.usatoday.com/story/money/retail/2024/10/22/buybuy-baby-locations-closing/75792448007/ |
| www.usatoday.com | USA Today: spring 2025 trade-in rules and exclusions | 1 | /target-car-seat-trade-in | https://www.usatoday.com/story/shopping/2025/04/18/target-car-seat-trade-in-event-april-2025/83105282007/ |
| www.usatoday.com | Spring 2025 | 1 | /target-car-seat-trade-in | https://www.usatoday.com/story/shopping/2025/04/18/target-car-seat-trade-in-event-april-2025/83105282007/ |

### Informational: privacy-policy reference

| Host | Link text | Count | Pages | Example URL |
|---|---|---|---|---|
| www.cloudflare.com | Cloudflare's description | 1 | /privacy | https://www.cloudflare.com/web-analytics/ |
| www.cloudflare.com | privacy policy | 1 | /privacy | https://www.cloudflare.com/privacypolicy/ |

### Other-retailer commerce (price-table button)

| Host | Link text | Count | Pages | Example URL |
|---|---|---|---|---|
| www.albeebaby.com | View → | 30 | /car-seats/clek-foonf, /car-seats/clek-liing, /car-seats/cybex-aton-g-swivel … (+27 more) | https://www.albeebaby.com/products/clek-foonf-narrow-convertible-car-seat-with-anti-rebound-bar-railroad-zi… (+29 more) |
| www.macrobaby.com | View → | 28 | /car-seats/cybex-aton-g-swivel, /car-seats/cybex-callisto-g-360, /car-seats/cybex-cloud-t … (+25 more) | https://www.macrobaby.com/products/cybex-aton-g-swivel-infant-car-seat-with-180-degree-rotate-lava-grey (+27 more) |

### Target commerce (search button)

| Host | Link text | Count | Pages | Example URL |
|---|---|---|---|---|
| www.target.com | Check → | 62 | /car-seats/clek-foonf, /car-seats/clek-liing, /car-seats/cybex-aton-g-swivel … (+59 more) | https://www.target.com/s?searchTerm=Clek+Foonf (+61 more) |

## After (this change)

495 external links (links to babysaleseason.com, mailto: and in-page anchors excluded).

| Category | Links |
|---|---|
| Amazon commerce (tagged) | 200 |
| Amazon informational (help article, tagged) | 12 |
| Informational: Amazon press (aboutamazon.com) | 3 |
| Informational: MSRP / price-range citation (brand product page) | 44 |
| Informational: Target official / help / press page | 15 |
| Informational: brand/retailer sale page or fact page cited as a source | 59 |
| Informational: press / news / editorial citation | 160 |
| Informational: privacy-policy reference | 2 |

### Amazon commerce (tagged)

| Host | Link text | Count | Pages | Example URL |
|---|---|---|---|---|
| www.amazon.com | Check price on Amazon → | 124 | /car-seats/clek-foonf, /car-seats/clek-liing, /car-seats/cybex-aton-g-swivel … (+59 more) | https://www.amazon.com/s?k=Clek+Foonf&i=baby-products&tag=babysaleseaso-20 (+61 more) |
| www.amazon.com | Check on Amazon → | 53 | /brands/baby-brezza, /brands/bugaboo, /brands/cybex … (+8 more) | https://www.amazon.com/s?k=Baby+Brezza+Bottle+%26+Breastmilk+Warmer&i=baby-products&tag=babysaleseaso-20 (+52 more) |
| www.amazon.com | Search baby gear deals on Amazon → | 4 | /sales-calendar | https://www.amazon.com/s?k=premium+baby+gear&i=baby-products&tag=babysaleseaso-20 (+1 more) |
| www.amazon.com | Start an Amazon registry → | 3 | /black-friday-baby-gear, /, /registry-completion-discounts | https://www.amazon.com/baby-reg/homepage?tag=babysaleseaso-20 |
| www.amazon.com | Search Baby Brezza on Amazon → | 1 | /brands/baby-brezza | https://www.amazon.com/s?k=Baby+Brezza&i=baby-products&tag=babysaleseaso-20 |
| www.amazon.com | Search Bugaboo on Amazon → | 1 | /brands/bugaboo | https://www.amazon.com/s?k=Bugaboo&i=baby-products&tag=babysaleseaso-20 |
| www.amazon.com | Search Cybex on Amazon → | 1 | /brands/cybex | https://www.amazon.com/s?k=Cybex&i=baby-products&tag=babysaleseaso-20 |
| www.amazon.com | Search Doona on Amazon → | 1 | /brands/doona | https://www.amazon.com/s?k=Doona&i=baby-products&tag=babysaleseaso-20 |
| www.amazon.com | Search Ergobaby on Amazon → | 1 | /brands/ergobaby | https://www.amazon.com/s?k=Ergobaby&i=baby-products&tag=babysaleseaso-20 |
| www.amazon.com | Search Happiest Baby on Amazon → | 1 | /brands/happiest-baby | https://www.amazon.com/s?k=Happiest+Baby&i=baby-products&tag=babysaleseaso-20 |
| www.amazon.com | Search Nanit on Amazon → | 1 | /brands/nanit | https://www.amazon.com/s?k=Nanit&i=baby-products&tag=babysaleseaso-20 |
| www.amazon.com | Search Nuna on Amazon → | 1 | /brands/nuna | https://www.amazon.com/s?k=Nuna&i=baby-products&tag=babysaleseaso-20 |
| www.amazon.com | Search Owlet on Amazon → | 1 | /brands/owlet | https://www.amazon.com/s?k=Owlet&i=baby-products&tag=babysaleseaso-20 |
| www.amazon.com | Search Stokke on Amazon → | 1 | /brands/stokke | https://www.amazon.com/s?k=Stokke&i=baby-products&tag=babysaleseaso-20 |
| www.amazon.com | Search UPPAbaby on Amazon → | 1 | /brands/uppababy | https://www.amazon.com/s?k=UPPAbaby&i=baby-products&tag=babysaleseaso-20 |
| www.amazon.com | Compare strollers on Amazon (not a Nordstrom link) → | 1 | /sales-calendar | https://www.amazon.com/s?k=baby+stroller&i=baby-products&tag=babysaleseaso-20 |
| www.amazon.com | Compare car seats on Amazon (not part of Target’s trade-in) → | 1 | /sales-calendar | https://www.amazon.com/s?k=infant+car+seat&i=baby-products&tag=babysaleseaso-20 |
| www.amazon.com | Compare baby gear on Amazon (not a Walmart link) → | 1 | /sales-calendar | https://www.amazon.com/s?k=baby+gear+deals&i=baby-products&tag=babysaleseaso-20 |
| www.amazon.com | Compare baby gear on Amazon (not a Target link) → | 1 | /sales-calendar | https://www.amazon.com/s?k=baby+gear+deals&i=baby-products&tag=babysaleseaso-20 |
| www.amazon.com | Compare car seat prices on Amazon → | 1 | /target-car-seat-trade-in | https://www.amazon.com/s?k=infant+car+seat&i=baby-products&tag=babysaleseaso-20 |

### Amazon informational (help article, tagged)

| Host | Link text | Count | Pages | Example URL |
|---|---|---|---|---|
| www.amazon.com | Source | 9 | /car-seats/uppababy-aria-v2, /car-seats/uppababy-mesa-v3, /car-seats/uppababy-rove … (+6 more) | https://www.amazon.com/gp/help/customer/display.html?nodeId=GV4FFW94JAGFL4RH&tag=babysaleseaso-20 |
| www.amazon.com | Amazon Help: Baby Registry Completion Discount | 2 | /registry-completion-discounts, /sales-calendar | https://www.amazon.com/gp/help/customer/display.html?nodeId=GV4FFW94JAGFL4RH&tag=babysaleseaso-20 |
| www.amazon.com | Amazon Help: completion discount | 1 | /brands/uppababy | https://www.amazon.com/gp/help/customer/display.html?nodeId=GV4FFW94JAGFL4RH&tag=babysaleseaso-20 |

### Informational: Amazon press (aboutamazon.com)

| Host | Link text | Count | Pages | Example URL |
|---|---|---|---|---|
| www.aboutamazon.com | About Amazon: Big Spring Sale 2026, March 25–31 | 1 | /sales-calendar | https://www.aboutamazon.com/news/retail/amazon-big-spring-sale-faq |
| www.aboutamazon.com | About Amazon: Prime Day 2026 runs June 23–26 | 1 | /sales-calendar | https://www.aboutamazon.com/news/retail/amazon-prime-day-june-2026 |
| www.aboutamazon.com | About Amazon: Prime Big Deal Days 2026 is Oct 6–7 | 1 | /sales-calendar | https://www.aboutamazon.com/news/retail/amazon-prime-big-deals-day-2026-when-october-6-7 |

### Informational: MSRP / price-range citation (brand product page)

| Host | Link text | Count | Pages | Example URL |
|---|---|---|---|---|
| uppababy.com | checked <date> | 7 | /car-seats/uppababy-aria-v2, /car-seats/uppababy-mesa-v3, /car-seats/uppababy-rove … (+4 more) | https://uppababy.com/car-seats/infant/aria-v2/ (+6 more) |
| babybrezza.com | checked <date> | 6 | /feeding/baby-brezza-bottle-breastmilk-warmer, /feeding/baby-brezza-bottle-washer-pro, /feeding/baby-brezza-food-maker-deluxe … (+3 more) | https://babybrezza.com/products/bottle-breastmilk-warmer (+5 more) |
| www.doona.com | checked <date> | 4 | /car-seats/doona-latch-base, /car-seats/doona-plus, /car-seats/doona-x-latch-base, /car-seats/doona-x | https://www.doona.com/en-us/car-seat-stroller/accessories/latch-base (+3 more) |
| www.stokke.com | checked <date> | 4 | /high-chairs/stokke-clikk, /high-chairs/stokke-nomi, /high-chairs/stokke-tripp-trapp, /sleep/stokke-sleepi-mini | https://www.stokke.com/USA/en-us/high-chairs/clikk-highchairs/5521.html (+3 more) |
| ergobaby.com | checked <date> | 3 | /carriers/ergobaby-aerloom, /carriers/ergobaby-embrace, /carriers/ergobaby-omni-classic | https://ergobaby.com/products/aerloom-baby-carrier (+2 more) |
| owletcare.com | checked <date> | 3 | /monitors/owlet-dream-duo-3, /monitors/owlet-dream-sight, /monitors/owlet-dream-sock | https://owletcare.com/products/dream-duo-3 (+2 more) |
| www.cybex-online.com | checked <date> | 3 | /car-seats/cybex-callisto-g-360, /car-seats/cybex-cloud-t, /strollers/cybex-eos | https://www.cybex-online.com/en/us/p/cs-go-callisto-g-360-sensorsafe-3.html (+2 more) |
| clekinc.com | checked <date> | 2 | /car-seats/clek-foonf, /car-seats/clek-liing | https://clekinc.com/products/foonf (+1 more) |
| uppababy.com | brand site, <date> | 2 | /sleep/uppababy-remi, /strollers/uppababy-vista-v3 | https://uppababy.com/at-home/playard/remi/ (+1 more) |
| www.babybjorn.com | checked <date> | 2 | /carriers/babybjorn-harmony, /carriers/babybjorn-mini | https://www.babybjorn.com/products/baby-carriers/baby-carrier-harmony/ (+1 more) |
| www.bugaboo.com | checked <date> | 2 | /high-chairs/bugaboo-giraffe, /strollers/bugaboo-fox-5-renew | https://www.bugaboo.com/us-en/high-chair/bugaboo-giraffe/bugaboo-giraffe-PM008226.html (+1 more) |
| cradlewise.com | brand site, <date> | 1 | /sleep/cradlewise-smart-crib | https://cradlewise.com/en-US/product/smart-crib |
| ergobaby.com | brand site, <date> | 1 | /carriers/ergobaby-omni-deluxe | https://ergobaby.com/products/omni-deluxe-baby-carrier |
| mikucare.com | checked <date> | 1 | /monitors/miku-pro | https://mikucare.com/products/miku-pro-smart-baby-monitor |
| www.halosleep.com | checked <date> | 1 | /sleep/halo-bassinest-swivel-3 | https://www.halosleep.com/products/bassinest-swivel-sleeper-3-0-4792 |
| www.happiestbaby.com | checked <date> | 1 | /sleep/happiest-baby-snoo | https://www.happiestbaby.com/products/snoo-smart-bassinet |
| www.nanit.com | brand site, <date> | 1 | /monitors/nanit-pro | https://www.nanit.com/products/smart-baby-monitor |

### Informational: Target official / help / press page

| Host | Link text | Count | Pages | Example URL |
|---|---|---|---|---|
| corporate.target.com | Target: Car Seat Trade-In returns Sept 20 – Oct 3, 2026 | 3 | /sales-calendar, /target-car-seat-trade-in | https://corporate.target.com/press/fact-sheet/2026/09/target-car-seat-trade-in-fall-2026 |
| corporate.target.com | Target: Car Seat Trade-In, April 19 – May 2, 2026 | 2 | /sales-calendar, /target-car-seat-trade-in | https://corporate.target.com/news-features/article/2026/04/target-car-seat-trade-in-10-years-baby-event |
| www.target.com | Target Help: registry completion offer | 2 | /registry-completion-discounts, /sales-calendar | https://www.target.com/help/article/000062273 |
| www.target.com | Target: Car Seat Trade-In Event (official page) | 2 | /sales-calendar, /target-car-seat-trade-in | https://www.target.com/c/car-seat-trade-in-event/-/N-v41nu |
| corporate.target.com | Target: Circle Deal Days returns (press release) | 1 | /sales-calendar | https://corporate.target.com/press/release/2026/09/target-circle-deal-days-returns-with-major-savings-on-st… |
| corporate.target.com | Target | 1 | /target-car-seat-trade-in | https://corporate.target.com/press/fact-sheet/2026/09/target-car-seat-trade-in-fall-2026 |
| help.target.com | Target Help: Car Seat Trade-In offer in your account | 1 | /target-car-seat-trade-in | https://help.target.com/help/TargetGuestHelpArticleDetail?articleId=ka9Kd000000L7UjIAK&articleTitle=Why+don… |
| help.target.com | Target Help | 1 | /target-car-seat-trade-in | https://help.target.com/help/TargetGuestHelpArticleDetail?articleId=ka9Kd000000L7UjIAK&articleTitle=Why+don… |
| www.target.com | Target's event page | 1 | /target-car-seat-trade-in | https://www.target.com/c/car-seat-trade-in-event/-/N-v41nu |
| www.target.com | Target | 1 | /target-car-seat-trade-in | https://www.target.com/c/car-seat-trade-in-event/-/N-v41nu |

### Informational: brand/retailer sale page or fact page cited as a source

| Host | Link text | Count | Pages | Example URL |
|---|---|---|---|---|
| babybrezza.com | Source | 8 | /feeding/baby-brezza-bottle-breastmilk-warmer, /feeding/baby-brezza-bottle-washer-pro, /feeding/baby-brezza-food-maker-deluxe … (+5 more) | https://babybrezza.com/collections/sale-all-products |
| www.doona.com | Source | 6 | /car-seats/doona-latch-base, /car-seats/doona-plus, /car-seats/doona-x-latch-base … (+3 more) | https://www.doona.com/en-us/car-seat-stroller/collections/doona-nitro-black |
| www.bugaboo.com | Source | 5 | /black-friday-baby-gear, /high-chairs/bugaboo-giraffe, /strollers/bugaboo-butterfly-2 … (+2 more) | https://www.bugaboo.com/us-en/black-friday/ |
| www.cybex-online.com | Source | 5 | /black-friday-baby-gear, /car-seats/cybex-aton-g-swivel, /car-seats/cybex-callisto-g-360 … (+2 more) | https://www.cybex-online.com/en/us/black-friday-deals-sales.html |
| www.stokke.com | Source | 5 | /high-chairs/stokke-clikk, /high-chairs/stokke-nomi, /high-chairs/stokke-tripp-trapp … (+2 more) | https://www.stokke.com/USA/en-us/category/sale |
| owletcare.com | Source | 4 | /black-friday-baby-gear, /monitors/owlet-dream-duo-3, /monitors/owlet-dream-sight, /monitors/owlet-dream-sock | https://owletcare.com/pages/black-friday-2025-promo-terms |
| www.albeebaby.com | Source | 4 | /car-seats/cybex-aton-g-swivel, /car-seats/cybex-callisto-g-360, /car-seats/cybex-cloud-t, /strollers/cybex-eos | https://www.albeebaby.com/products/cybex-aton-g-swivel-sensorsafe-infant-car-seat-beach-blue-1 |
| owletcare.com | Owlet: Black Friday 2025 promo terms (Nov 20 to Dec 2, 2025) | 2 | /black-friday-baby-gear, /sales-calendar | https://owletcare.com/pages/black-friday-2025-promo-terms |
| uppababy.ca | UPPAbaby Canada: Jake Sale (20% off select Jake products) | 2 | /brands/uppababy, /strollers/uppababy-vista-v3 | https://uppababy.ca/jake-sale/ |
| uppababy.com | UPPAbaby: Our same premium baby gear, now at lower prices (Sept 12, 2025) | 2 | /brands/uppababy, /strollers/uppababy-vista-v3 | https://uppababy.com/blog/our-same-premium-baby-gear-now-at-lower-prices/ |
| www.babylist.com | Babylist: Registry Completion Discount | 2 | /registry-completion-discounts, /sales-calendar | https://www.babylist.com/registry-discount |
| www.cybex-online.com | Cybex US: Black Friday deals | 2 | /brands/cybex | https://www.cybex-online.com/en/us/black-friday-deals-sales.html |
| babybrezza.com | Baby Brezza: Sale | 1 | /brands/baby-brezza | https://babybrezza.com/collections/sale-all-products |
| buybuybaby.bedbathandbeyond.com | buybuy BABY website | 1 | /sales-calendar | https://buybuybaby.bedbathandbeyond.com/ |
| corporate.walmart.com | Walmart: Walmart Deals returns June 22–28, 2026 | 1 | /sales-calendar | https://corporate.walmart.com/news/2026/06/09/walmart-deals-returns-june-22-through-28-2026 |
| owletcare.com | Owlet: Black Friday 2025 promo terms | 1 | /brands/owlet | https://owletcare.com/pages/black-friday-2025-promo-terms |
| uppababy.com | UPPAbaby blog: ABC Kids Expo 2025 preview | 1 | /sales-calendar | https://uppababy.com/blog/abc-kids-expo-2025-uppababy-preview/ |
| www.albeebaby.com | Albee Baby: Cybex Aton G Swivel | 1 | /brands/cybex | https://www.albeebaby.com/products/cybex-aton-g-swivel-sensorsafe-infant-car-seat-beach-blue-1 |
| www.bugaboo.com | Bugaboo US: Black Friday | 1 | /brands/bugaboo | https://www.bugaboo.com/us-en/black-friday/ |
| www.doona.com | Doona US: Doona+ Nitro Black | 1 | /brands/doona | https://www.doona.com/en-us/car-seat-stroller/collections/doona-nitro-black |
| www.nanit.com | Nanit: Prime Day sale | 1 | /brands/nanit | https://www.nanit.com/pages/prime-day-sale |
| www.nanit.com | Source | 1 | /monitors/nanit-pro | https://www.nanit.com/pages/prime-day-sale |
| www.nanit.com | Nanit: Prime Day sale page | 1 | /sales-calendar | https://www.nanit.com/pages/prime-day-sale |
| www.stokke.com | Stokke US: Sale | 1 | /brands/stokke | https://www.stokke.com/USA/en-us/category/sale |

### Informational: press / news / editorial citation

| Host | Link text | Count | Pages | Example URL |
|---|---|---|---|---|
| www.thebump.com | Source | 42 | /black-friday-baby-gear, /car-seats/nuna-exec-next, /car-seats/nuna-pipa-aire-rx … (+27 more) | https://www.thebump.com/a/best-black-friday-cyber-monday-baby-deals (+1 more) |
| www.prnewswire.com | Source | 17 | /car-seats/nuna-exec-next, /car-seats/nuna-pipa-aire-rx, /car-seats/nuna-rava-next … (+14 more) | https://www.prnewswire.com/news-releases/nuna-expands-its-premium-car-seat-portfolio-with-the-launch-of-the… (+1 more) |
| www.thebump.com | source | 12 | /black-friday-baby-gear, /carriers/ergobaby-omni-classic, /feeding/baby-brezza-bottle-washer-pro … (+4 more) | https://www.thebump.com/a/amazon-prime-day-deals |
| www.thebump.com | The Bump: October Prime Day 2026 baby deals (updated Oct 6, 2026) | 12 | /brands/baby-brezza, /brands/ergobaby, /brands/nanit … (+3 more) | https://www.thebump.com/a/amazon-prime-day-deals |
| www.parents.com | Source | 10 | /black-friday-baby-gear, /car-seats/uppababy-aria-v2, /car-seats/uppababy-mesa-v3 … (+7 more) | https://www.parents.com/uppababy-black-friday-cyber-monday-sale-2025-11845707 |
| www.forbes.com | Source | 8 | /feeding/baby-brezza-bottle-breastmilk-warmer, /feeding/baby-brezza-bottle-washer-pro, /feeding/baby-brezza-food-maker-deluxe … (+5 more) | https://www.forbes.com/sites/forbes-personal-shopper/2026/06/25/amazon-prime-day-baby-deals/ |
| smartersavings.net | Source | 7 | /black-friday-baby-gear, /car-seats/doona-latch-base, /car-seats/doona-plus … (+4 more) | https://smartersavings.net/2025/11/doona-infant-car-seat-stroller-for-only-550-shipped-was-650.html |
| shomp.com | Source | 5 | /black-friday-baby-gear, /car-seats/cybex-aton-g-swivel, /car-seats/cybex-callisto-g-360 … (+2 more) | https://shomp.com/cybex/sales-history/black-friday |
| www.thebump.com | The Bump: Cyber Week baby deals 2025 | 5 | /brands/ergobaby, /brands/nanit, /brands/nuna, /brands/stokke | https://www.thebump.com/a/best-black-friday-cyber-monday-baby-deals |
| www.parents.com | Parents: UPPAbaby&#39;s rare Black Friday sale (2025) | 3 | /brands/uppababy, /strollers/uppababy-vista-v3 | https://www.parents.com/uppababy-black-friday-cyber-monday-sale-2025-11845707 |
| www.sheknows.com | SheKnows: SNOO Black Friday 2025 | 3 | /brands/happiest-baby | https://www.sheknows.com/parenting/articles/2895257/snoo-sale/ |
| shomp.com | Shomp: Cybex Black Friday sale history (2025) | 2 | /brands/cybex | https://shomp.com/cybex/sales-history/black-friday |
| shopping.yahoo.com | Yahoo Shopping: Target Black Friday 2026 predictions (no official start date yet) | 2 | /black-friday-baby-gear, /sales-calendar | https://shopping.yahoo.com/deals/articles/target-black-friday-predictions-2026-203424957.html |
| smartersavings.net | source | 2 | /black-friday-baby-gear, /car-seats/doona-plus | https://smartersavings.net/2025/11/doona-infant-car-seat-stroller-for-only-550-shipped-was-650.html |
| smartersavings.net | Smarter Savings: Doona+ $550 (Nov 2025) | 2 | /brands/doona | https://smartersavings.net/2025/11/doona-infant-car-seat-stroller-for-only-550-shipped-was-650.html |
| www.oregonlive.com | OregonLive: Target car seat trade-in through Oct. 4, 2025 | 2 | /sales-calendar, /target-car-seat-trade-in | https://www.oregonlive.com/shopping-deals/2025/09/target-is-having-its-biggest-baby-gear-sale-of-the-year-a… |
| www.prnewswire.com | Nordstrom via PR Newswire: Anniversary Sale July 18 – Aug 9, 2026 | 2 | /brands/nuna, /sales-calendar | https://www.prnewswire.com/news-releases/youre-invited-to-the-party-of-the-year-the-nordstrom-anniversary-s… |
| www.sheknows.com | Source | 2 | /black-friday-baby-gear, /sleep/happiest-baby-snoo | https://www.sheknows.com/parenting/articles/2895257/snoo-sale/ |
| www.sheknows.com | source | 2 | /black-friday-baby-gear, /sleep/happiest-baby-snoo | https://www.sheknows.com/parenting/articles/2895257/snoo-sale/ |
| www.thebump.com | The Bump: Cyber Week baby deals 2025 (Black Friday was Nov 28) | 2 | /black-friday-baby-gear, /sales-calendar | https://www.thebump.com/a/best-black-friday-cyber-monday-baby-deals |
| www.usatoday.com | USA Today: Target car seat trade-in, April 27 – May 10, 2025 | 2 | /sales-calendar, /target-car-seat-trade-in | https://www.usatoday.com/story/shopping/2025/04/18/target-car-seat-trade-in-event-april-2025/83105282007/ |
| www.usatoday.com | USA Today | 2 | /target-car-seat-trade-in | https://www.usatoday.com/story/shopping/2025/04/18/target-car-seat-trade-in-event-april-2025/83105282007/ |
| www.forbes.com | Forbes Vetted: Prime Day baby deals 2026 | 1 | /brands/baby-brezza | https://www.forbes.com/sites/forbes-personal-shopper/2026/06/25/amazon-prime-day-baby-deals/ |
| www.mom411.org | Fall 2026 | 1 | /target-car-seat-trade-in | https://www.mom411.org/post/target-car-seat-trade-in |
| www.nbcnews.com | NBC Select: Walmart Deal Days Oct 5–11, 2026 | 1 | /sales-calendar | https://www.nbcnews.com/select/shopping/walmart-october-deal-days-announcement-2026-rcna598998 |
| www.prnewswire.com | PR Newswire: RAVA next launch | 1 | /brands/nuna | https://www.prnewswire.com/news-releases/nuna-expands-its-premium-car-seat-portfolio-with-the-launch-of-the… |
| www.prnewswire.com | PR Newswire: Cruz V3 launch | 1 | /brands/uppababy | https://www.prnewswire.com/news-releases/uppababys-new-cruz-v3-just-dropped-and-its-kind-of-a-big-deal-3025… |
| www.prnewswire.com | PR Newswire: UPPAbaby showcases latest innovations at 20th ABC Expo (May 2024) | 1 | /sales-calendar | https://www.prnewswire.com/news-releases/uppababy-showcases-latest-innovations-at-20th-abc-expo-in-las-vega… |
| www.prnewswire.com | PR Newswire: UPPAbaby&#39;s new Cruz V3 just dropped (Aug 5, 2025) | 1 | /sales-calendar | https://www.prnewswire.com/news-releases/uppababys-new-cruz-v3-just-dropped-and-its-kind-of-a-big-deal-3025… |
| www.prnewswire.com | PR Newswire: Nuna launches RAVA next | 1 | /sales-calendar | https://www.prnewswire.com/news-releases/nuna-expands-its-premium-car-seat-portfolio-with-the-launch-of-the… |
| www.retaildive.com | Retail Dive: Beyond buys buybuy BABY for $5M | 1 | /sales-calendar | https://www.retaildive.com/news/beyond-acquires-buybuy-baby-for-5-million-bed-bath-beyond/738999/ |
| www.safeintheseat.com | Safe in the Seat: fall 2026 coupon usable through Oct 17, can be used twice | 1 | /sales-calendar | https://www.safeintheseat.com/post/target-car-seat-trade-in-event |
| www.safeintheseat.com | Safe in the Seat: next dates not announced yet | 1 | /target-car-seat-trade-in | https://www.safeintheseat.com/post/target-car-seat-trade-in-event |
| www.usatoday.com | USA Today: buybuy BABY closing all locations, online only (Oct 2024) | 1 | /sales-calendar | https://www.usatoday.com/story/money/retail/2024/10/22/buybuy-baby-locations-closing/75792448007/ |
| www.usatoday.com | USA Today: spring 2025 trade-in rules and exclusions | 1 | /target-car-seat-trade-in | https://www.usatoday.com/story/shopping/2025/04/18/target-car-seat-trade-in-event-april-2025/83105282007/ |
| www.usatoday.com | Spring 2025 | 1 | /target-car-seat-trade-in | https://www.usatoday.com/story/shopping/2025/04/18/target-car-seat-trade-in-event-april-2025/83105282007/ |

### Informational: privacy-policy reference

| Host | Link text | Count | Pages | Example URL |
|---|---|---|---|---|
| www.cloudflare.com | Cloudflare's description | 1 | /privacy | https://www.cloudflare.com/web-analytics/ |
| www.cloudflare.com | privacy policy | 1 | /privacy | https://www.cloudflare.com/privacypolicy/ |

## Amazon searches that may be a poor match

No product in data/products.json has an Amazon product URL yet, so every product button is a tagged Amazon search for the product name. Brands that restrict Amazon sales are likely to return third-party listings, older models or look-alikes:

- **UPPAbaby (9 products)** and **Nuna (8)**: neither sells through Amazon in the US as far as we know; expect resellers or no exact match.
- **Cradlewise (1)**: sold mainly direct; Amazon listing not confirmed.
- **Stokke, Doona, Bugaboo, Clek, Thule**: partial Amazon presence; specific colors and new models (Doona X, Bugaboo Fox 5 Renew, Cybex Callisto G 360) may not show up.
- Bases and accessories (Doona LATCH bases) may surface the wrong variant.

Not checked live: Amazon blocks automated search fetches. Adding `{ "retailer": "amazon", "url": "https://www.amazon.com/dp/<ASIN>" }` to a product's retailers[] switches its button to that exact page, tagged.
