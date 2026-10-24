# Affiliate program sign-ups for BabySaleSeason

Researched 2026-10-23 (ET). **Nothing here has been applied for or submitted.** Commission and cookie terms are
whatever the program or a directory showed publicly that day. Anything not confirmed on the brand's own page or
the network's public profile is marked **(unconfirmed)**, and the final terms are what the network dashboard shows
after you're approved. "Products" means how many of our 62 tracked products (or retailer rows) the program would pay on.

How the links work: for a network brand, you usually create **one network account** first (the "network" rows at the
bottom), then apply to each brand inside it. The direct URL in each brand row opens that brand's page or its
branded sign-up. Once a program approves you, put its deep-link template in `src/config/affiliates.ts`
(`BRANDS` / `RETAILERS`). `/go` click tracking and sub-IDs then work automatically (see `docs/click-tracking.md`).

## Retailers and brands

| program | network | direct application URL | commission/cookie | notes |
|---|---|---|---|---|
| Albee Baby | CJ (advertiser 4488778) | https://signup.cj.com/member/signup/publisher/?cid=4488778#/branded (opens CJ publisher sign-up pre-linked to Albee; resolved live to public.cj.com/signup/publisher?advertiserId=4488778) | 2% / 30 days (third-party directories; unconfirmed in CJ) | **30 of our retailer rows.** Albee carries almost every brand we cover, so this is the widest single program. Daily product feed and deep linking reported. Sources: https://www.affilitizer.com/programs/albeebaby.com, https://getlasso.co/affiliate/albee-baby/ |
| MacroBaby | Own program (in-house referral/ambassador platform, no network) | https://myshop.macrobaby.com/ | Up to 10% on selected brands, 5% on other eligible products (MacroBaby's own Brazil-site announcement; unconfirmed for US). Cookie not published | **28 of our retailer rows.** Pays on the 15th by PayPal/Venmo and issues a 1099. Built for social "e-shops", so confirm site/blog links are allowed (ask sales@macrobaby.com). Sources: https://myshop.macrobaby.com/, https://www.enbizopedia.com/US/Orlando/150545915046256/MacroBaby-Brasil |
| UPPAbaby (US) | AvantLink (unconfirmed; directory listing only) | Create an AvantLink account at https://www.avantlink.com/signup/affiliate, then Merchants → "No Relationship" → search UPPAbaby → Details/Apply | 5% / 30 days (directory; unconfirmed) | **9 products** (our largest brand). UPPAbaby doesn't publicly confirm a US program. If it's not in AvantLink's directory, the AU program runs on Commission Factory (AU only, so not useful here). Sources: https://commissiondex.com/programs/uppababy/, https://support.avantlink.com/hc/en-us/articles/203095229-How-to-Become-an-AvantLink-Affiliate |
| Nuna (US) | None public. Partnerships handled by their agency, The Last Layer | Email proposal to nunababy@thelastlayer.co (no application form) | Unknown. Directories claim 5% / 30 days via AvantLink (unconfirmed, and contradicted by Nuna's support page) | **8 products.** Ask the agency whether an affiliate program exists (AvantLink, Rakuten or impact). Source: https://usasupport.nunababy.com/hc/en-us/articles/12836208142735-Collaboration-Requests |
| Stokke (US) | CJ (US program active since May 2024) | https://signup.cj.com/member/signup/publisher/?cid=5389032#/branded (CJ id from a directory; may be the AU/other region, unconfirmed). Otherwise apply to "Stokke" inside CJ | Reported 3% base, rising to 5% / 7.75% / 10% by monthly volume, 30-day cookie (CJ description quoted by a directory; unconfirmed) | **5 products.** Spare parts usually excluded. FlexOffers also lists Stokke (2.4%, 45 days). Sources: https://www.affilitizer.com/programs/stokke.com, https://www.affiliate-toolkit.com/program/stokke/, https://www.flexoffers.com/affiliate-programs/stokke-affiliate-program/ |
| Cybex (US) | Sovrn Commerce for US (unconfirmed). Awin is **UK only** (Cybex UK, id 103291) | US: https://commerce.sovrn.com/merchants/224821/cybex-usa-affiliate-program (unconfirmed; not opened). UK: https://ui.awin.com/merchant-profile/103291 | UK: up to 5% / 30 days (confirmed on Awin profile). US: unknown | **4 products.** The UK program won't pay on US cybex-online.com/en/us orders. Bans brand-keyword PPC. Sources: https://ui.awin.com/merchant-profile/103291 and the search listing for Sovrn |
| Doona (US) | CJ (program 5801044, CJ-exclusive since May 2024) | https://signup.cj.com/member/signup/publisher/?cid=5801044#/branded (same CJ branded format; not opened) | 3% per sale (directory; unconfirmed). Cookie not public | **6 products.** Sources: https://www.affilitizer.com/programs/doona.com, https://bestaffiliateprograms.cc/programs/doona |
| Baby Brezza | Awin (program 52959) | https://ui.awin.com/merchant-profile/52959 (sign in to Awin, then "Join programme") | 30-day cookie (confirmed on Awin). Commission not public | **8 products.** AOV about $150 per Awin. Separate influencer program pays 5% on sales over $100, not relevant to the site. Source: https://ui.awin.com/merchant-profile/52959 |
| Bugaboo (US) | Partnerize ("Bugaboo US", since Aug 2026). Also listed on Rakuten (US, since Oct 2024) | https://join.partnerize.com/bugaboonetwork (resolves live) | Rate members-only. 90-day cookie per one directory (unconfirmed) | **4 products.** Sources: https://www.affilitizer.com/programs/bugaboo.com, https://www.affilza.com/affiliate-programs/bugaboo.com |
| Nanit | CJ (program 7812250, since Jul 2026). Previously Awin 58645 | Apply to "Nanit" inside CJ, or https://signup.cj.com/member/signup/publisher/?cid=7812250#/branded (not opened) | The old Awin terms were 2–8% with a short 7-day window (search snippet). Current CJ terms unknown (unconfirmed) | **1 product.** Directories disagree on Awin vs CJ, so check both after joining. Source: https://www.affilitizer.com/programs/nanit.com |
| Owlet | Awin (program 70796, "Owlet Baby Care Inc.", Awin-only) | https://ui.awin.com/merchant-profile/70796 | 15-day cookie (confirmed on Awin). Up to 15% (directory snippet; unconfirmed) | **3 products.** Source: https://ui.awin.com/merchant-profile/70796 |
| Ergobaby (US) | Awin (program 89091). Also on ShopMy and LTK | https://ui.awin.com/merchant-profile/89091 (Apply button on https://ergobaby.com/en-us/pages/affiliates) | 4% / 30 days (search snippet of Awin listing; the Ergobaby page confirms Awin but not the rate) | **4 products.** Review takes 5–10 business days per Ergobaby. No-website social partners are allowed too. Source: https://ergobaby.com/en-us/pages/affiliates |
| Happiest Baby (SNOO) | impact.com (Impact-only since Jan 2025) | No public branded link. Create an impact.com partner account (see below), then search "Happiest Baby" in the marketplace. Brand page: https://www.happiestbaby.com/pages/affiliates | Unconfirmed. A directory reports 3.2% on SNOO purchases and $40 per SNOO rental | **1 product.** The brand page targets influencers. Sources: https://www.affilitizer.com/programs/happiestbaby.com, https://www.happiestbaby.com/pages/affiliates |
| Clek | ShareASale (now part of Awin) per a directory. Unconfirmed | Join Awin (the ShareASale sign-up now redirects to Awin), then search "Clek". No Clek affiliate page found on clekinc.com | 5% / 30 days (directory; unconfirmed) | **2 products.** Clek also runs "Experify" (local owner referrals), which isn't an affiliate program. Source: https://commissiondex.com/programs/clek-car-seats/ |
| Thule | **No US affiliate program found** | n/a. Thule Pro (https://www.thule.com/en-us/prosite/signup) is a discount membership, not commissions | n/a | **1 product.** The old Webgains USA program ended. Buy via Albee/MacroBaby links instead. |
| Cradlewise | Awin (program 97535, Awin-only). Also an in-house ambassador program (Affiliately) | https://ui.awin.com/merchant-profile/97535 | $80 per Smart Crib sale, 15-day cookie (confirmed on Awin). The in-house program pays $50 per sale | **1 product**, but high ticket ($1,399–$1,999). Sources: https://ui.awin.com/merchant-profile/97535, https://cradlewise.com/en-US/ambassador/ |
| BabyBjörn (US) | CJ (program 5774660, CJ-only since May 2024) | https://signup.cj.com/member/signup/publisher/?cid=5774660#/branded (not opened). BabyBjörn's own page links to CJ | Reported 3–12% by category, 45-day cookie (directories; unconfirmed) | **2 products.** Sources: https://www.babybjorn.com/about/become-an-affiliate/, https://www.affilitizer.com/programs/babybjorn.com |
| Target Partners | impact.com | https://app.impact.com/campaign-promo-signup/Target.brand (Target's branded Impact sign-up; resolves live) | 7-day cookie, last click (confirmed on Target FAQ). Baby Gear & Furniture is reportedly 3% base and up to 5% by volume, with Baby Care at 0% (unconfirmed). EPC about $3–4 per 100 clicks | Requires a family-friendly site with mostly US traffic. **Target isn't an approved store on the site yet**: today it only gets the 2 sale-event links. Sources: https://partners.target.com/faqs, https://partners.target.com/termsandconditions |

## Networks (create these accounts first)

| program | network | direct application URL | commission/cookie | notes |
|---|---|---|---|---|
| CJ (Commission Junction) | CJ | https://signup.cj.com/member/signup/publisher/ (resolves to public.cj.com/signup/publisher) | Set per advertiser | Unlocks **Albee Baby, Doona, Stokke US, BabyBjörn, Nanit**. Free. Needs a live site with real content. Deep links: `https://www.anrdoezrs.net/click-<PID>-<AID>?url={url}&sid={subid}` |
| Awin (includes former ShareASale) | Awin | https://ui.awin.com/publisher-signup/en/awin/step1 | Set per advertiser | Unlocks **Baby Brezza, Ergobaby, Owlet, Cradlewise**, possibly Clek (ex-ShareASale) and Cybex UK. Awin charges publishers a small refundable sign-up deposit in some regions (unconfirmed for US). The old ShareASale sign-up (account.shareasale.com/newsignup.cfm) now redirects to Awin's getting-started page. Deep link: `https://www.awin1.com/cread.php?awinmid=<MID>&awinaffid=<AFFID>&clickref={subid}&ued={url}` |
| AvantLink | AvantLink | https://www.avantlink.com/signup/affiliate (per AvantLink support) | Set per merchant | Possibly **UPPAbaby** (unconfirmed). Manual review plus site-ownership verification. Source: https://support.avantlink.com/hc/en-us/articles/203095229-How-to-Become-an-AvantLink-Affiliate |
| impact.com | Impact | https://app.impact.com/ → "Sign up" → Partner (per Impact help). Fastest path for Target: https://app.impact.com/campaign-promo-signup/Target.brand | Set per brand | Unlocks **Happiest Baby, Target**. Source: https://help.impact.com/partner/what-would-you-like-to-learn-about/getting-started/sign-up-as-a-partner-on-impactcom |
| Rakuten Advertising | Rakuten | https://publisher.rakutenadvertising.com/register (per Rakuten publisher help) | Set per advertiser | Only Bugaboo (US) among our brands, and Partnerize is newer for Bugaboo. Low priority. Source: https://pubhelp.rakutenadvertising.com/hc/en-us/articles/20898125890573-Publisher-Sign-Up-Process |
| Partnerize | Partnerize | https://join.partnerize.com/bugaboonetwork (Bugaboo's branded join page) | Set per brand | Only needed for Bugaboo. |

## Which networks unlock the most

1. **CJ** covers the most: Albee Baby (30 retailer rows, nearly every product) plus Doona (6), Stokke (5), BabyBjörn (2) and Nanit (1). It's one account for both a multi-brand retailer and four brands.
2. **Awin** covers 16 products: Baby Brezza (8), Ergobaby (4), Owlet (3) and Cradlewise (1). Clek (2) may be there too.
3. **MacroBaby direct** has no network, but covers 28 retailer rows at a reported 5–10%.
4. **AvantLink** covers UPPAbaby (9) if the listing is real.
5. **impact.com** covers Happiest Baby (1) plus Target.
6. **Partnerize** covers Bugaboo (4).

## Recommended order to apply

1. **CJ**, then apply to Albee Baby first, then Doona, Stokke, BabyBjörn and Nanit. This gives the biggest coverage for one account.
2. **MacroBaby** (myshop.macrobaby.com). First email sales@macrobaby.com to confirm that website links qualify.
3. **Awin**, then Baby Brezza, Ergobaby, Owlet and Cradlewise. Search for Clek while you're in.
4. **AvantLink**. Search for UPPAbaby, and only stay if UPPAbaby is listed for the US.
5. **Nuna**: email nunababy@thelastlayer.co and ask about an affiliate program.
6. **Partnerize** for Bugaboo.
7. **impact.com** for Happiest Baby, and Target only if you decide to add Target as a store.
8. Cybex US through Sovrn Commerce, and Rakuten: optional, low value.

Have ready before applying: the site URL, a short description ("price tracker and sale calendar for premium baby
gear"), the disclosure page (https://babysaleseason.com/disclosure), the privacy page, rough monthly traffic, and
promotion methods (content/editorial site, email newsletter, no paid search on brand terms, no coupons).
