// Drafts a newsletter issue from the real data in /data.
// Usage: npm run newsletter -- --issue=1 [--send-date=2026-11-02] [--edition=weekly|black-friday|cyber-monday|post-cyber-monday]
//   Editions: issues 2, 3 and 4 default to black-friday, a later Cyber Monday issue can pass --edition=cyber-monday,
//   everything else defaults to weekly.
//   Black Friday / Cyber Monday issues are built the same way from the same data, so re-running the day before the
//   send (after `npm run refresh`) picks up whatever has gone on sale by then. Push the result to its Mailchimp draft
//   with `npm run newsletter:push -- --issue=N` (scripts/mailchimp-draft.ts).
//   -> content/newsletter/issue-001.md   (readable draft, edit the voice here)
//   -> content/newsletter/issue-001.html (Mailchimp-ready "code your own" HTML, inline styles, merge tags)
//      Subject + preview text are printed below and stored in the .md front matter (set them in the campaign).
// It's a DRAFT. Nothing is sent. Every price comes from data/price-snapshots.jsonl and only prices refreshed within
// FRESH_DAYS of the latest refresh are used (a stale retailer price never becomes a "deal"). Ended sales are never shown.
// Run `npm run refresh` first so prices are from today, and re-run this right before sending.
//
// LINKS (see docs/newsletter-links.md):
//   - Product names and "see more" links go to babysaleseason.com pages with UTM params
//     (utm_source=newsletter, utm_medium=email, utm_campaign=issue-N, utm_content=<slot>).
//   - Store names ("at Stokke") go through our /go click counter with p=/newsletter/issue-N, built by
//     trackedRetailerLink(), so they pick up any affiliate wrap configured in src/config/affiliates.ts
//     (CJ/Awin/Impact templates) automatically: approve a program -> set its template -> re-run this script.
//     Stokke and Step2 brand-site clicks use the CJ / Awin wrap (s=stokke / s=step2) from affiliates.ts, and the
//     email HTML marks those /go links rel="sponsored".
//     Preferred-affiliate brands (Stokke, then Nanit) rank first on a same-percentage discount tie,
//     and are featured in "good prices" only when the brand site ties or beats other stores.
//     Nanit is live on CJ, but Nanit's offer terms say email promos need Nanit's approval, which we don't have.
//     Do not put a CJ-wrapped Nanit link in the email: if a Nanit item belongs, use a plain /go link (no wrap)
//     or leave it out.
//   - No Amazon links (direct or via /go) in the email, and never an Amazon Associates tag (we're not in the program).
//     Amazon links live on the site pages the email links to.
import fs from 'node:fs';
import { productViews, fmtMoney, fmtDate, TODAY, blackFriday, events, daysBetween, type ProductView } from '../src/lib/data';
import { SITE } from '../src/config/site';
import { trackedRetailerLink, isAmazonUrl, goLink } from '../src/lib/links';
import { NETWORK_HOSTS } from '../src/config/outbound';
import { brandSiteTiedOrBest, isPreferredAffiliateBrand, isPreferredBrandSiteUrl, preferredAffiliateRank } from '../src/lib/preferred-affiliates';

const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split('=')[1];
const issue = Number(arg('issue') || 1);
const SEND_DATE = arg('send-date') || TODAY; // the day the email goes out (display + "days to Black Friday")
type Edition = 'weekly' | 'black-friday' | 'cyber-monday' | 'post-cyber-monday';
const EDITION = (arg('edition') || ({ 2: 'black-friday', 3: 'black-friday', 4: 'black-friday', 5: 'black-friday' } as Record<number, string>)[issue] || 'weekly') as Edition;
if (!['weekly', 'black-friday', 'cyber-monday', 'post-cyber-monday'].includes(EDITION)) throw new Error(`unknown --edition=${EDITION}`);
const EDITION_LABEL: Record<Edition, string> = { weekly: '', 'black-friday': 'Black Friday', 'cyber-monday': 'Cyber Monday', 'post-cyber-monday': 'After Cyber Monday' };
// post-cyber-monday (issue 6): the sales that are still going once Cyber Monday is over. Its deals and copy are hand-verified
// in POST_* below (checked against the brands' own pages), not derived from the verdict rules, and it never says a sale "ends tonight".
const POST = EDITION === 'post-cyber-monday';
const sendDateLong = fmtDate(SEND_DATE, { month: 'long', day: 'numeric', year: 'numeric' });
const FRESH_DAYS = 2;
const CAMPAIGN = `issue-${issue}`;
const NL_PAGE = `/newsletter/${CAMPAIGN}`; // what /go records as the source page for clicks from this email

// ---------- links ----------
// Site link with UTM params, so newsletter visits can be told apart from site visits.
const site = (path: string, content: string) => {
  const [p, hash] = path.split('#');
  const u = new URL(p, SITE.url);
  u.searchParams.set('utm_source', 'newsletter');
  u.searchParams.set('utm_medium', 'email');
  u.searchParams.set('utm_campaign', CAMPAIGN);
  u.searchParams.set('utm_content', content);
  return u.toString() + (hash ? `#${hash}` : '');
};
// Store link: /go click counter (absolute), affiliate-wrapped via src/config/affiliates.ts when a program is live.
// Stokke brand-site clicks get the CJ wrap and s=stokke from that config (do not wrap again here).
const storeLink = (p: ProductView, r: ProductView['rows'][number]) => {
  if (isAmazonUrl(r.url)) throw new Error(`Amazon link for ${p.slug}: Amazon links are kept out of the email`);
  // Nanit email promos need Nanit's approval, which we don't have: count the click via /go, but do not CJ-wrap.
  const href = p.brand === 'Nanit'
    ? goLink(r.url, { page: NL_PAGE, id: p.slug, store: 'nanit' })
    : trackedRetailerLink(r.retailer, r.url, { page: NL_PAGE, id: p.slug, brand: p.brand });
  if (!href.startsWith('/go?')) throw new Error(`expected a /go link for ${p.slug}, got ${href}`);
  if (p.brand === 'Nanit' && NETWORK_HOSTS.some((h) => href.includes(h))) {
    throw new Error(`Nanit link for ${p.slug} was affiliate-wrapped; email promos are not approved`);
  }
  return SITE.url + href;
};
const isSponsoredHref = (href: string) => {
  try {
    const u = new URL(href, SITE.url);
    const to = u.searchParams.get('to') || href;
    const host = new URL(to).hostname.replace(/^www\./, '');
    return NETWORK_HOSTS.some((h) => h === host || h === 'www.' + host || h.replace(/^www\./, '') === host);
  } catch {
    return false;
  }
};

const STOKKE_SALE_URL = 'https://www.stokke.com/USA/en-us/category/sale';
const STOKKE_SALE_START = '2026-11-19';
const STOKKE_SALE_END = '2026-12-08';
const stokkeLive = SEND_DATE >= STOKKE_SALE_START && SEND_DATE <= STOKKE_SALE_END;
const stokkeSaleHref = () => {
  const href = trackedRetailerLink('brand', STOKKE_SALE_URL, { page: NL_PAGE, id: 'stokke-sale', brand: 'Stokke' });
  if (!href.startsWith('/go?')) throw new Error(`expected a /go link for the Stokke sale page, got ${href}`);
  return SITE.url + href;
};
const src = (u: string, label = 'source') => {
  if (isAmazonUrl(u)) throw new Error('Amazon source links are kept out of the email');
  return `[${label}](${u})`;
};

// ---------- data ----------
const priced = productViews.filter((p) => p.best);
const lastCheck = priced.map((p) => p.best!.ts).sort().pop()!;
// Display the check date in ET, not UTC (a 7pm ET refresh is already the next UTC day).
const lastCheckDay = new Date(lastCheck).toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
const freshCutoff = new Date(Date.parse(lastCheckDay) - FRESH_DAYS * 864e5).toISOString().slice(0, 10);
const storeName = (p: ProductView, r: ProductView['rows'][number]) => r.retailerName.replace(/ \(brand site\)$/, '');
// Lowest in-stock price among retailers refreshed in the last FRESH_DAYS. Stale rows (e.g. a store whose scraper failed) are ignored.
const IN_STOCK = (s: { availability: string | null }) => !s.availability || !/OutOfStock|SoldOut|Discontinued/i.test(s.availability);
const freshRows = (p: ProductView) => p.rows.filter((r) => r.latest && r.latest.date >= freshCutoff && IN_STOCK(r.latest as any));
const preferredBrandRow = (p: ProductView) => freshRows(p).find((r) => r.retailer === 'brand' && isPreferredBrandSiteUrl(p.brand, r.url));
// Feature a preferred-affiliate product (Stokke, then Nanit) in "good prices" only when the brand site
// is even with or cheaper than other stores. If another store is cheaper, leave it out of that section
// (don't feature a non-brand store as if it were the brand site). Stokke behavior is unchanged.
const preferredTiedOrBest = (p: ProductView) => {
  const brand = preferredBrandRow(p);
  return brandSiteTiedOrBest({
    brand: p.brand,
    brandSitePrice: brand?.latest?.price,
    otherPrices: brand ? freshRows(p).filter((r) => r !== brand).map((r) => r.latest!.price) : [],
  });
};
const freshBest = (p: ProductView) => {
  // When a preferred brand's site ties or beats other stores, feature that row (CJ link for Stokke), not a tied retailer.
  if (preferredTiedOrBest(p)) {
    const brand = preferredBrandRow(p);
    if (brand) return { row: brand, price: brand.latest!.price, store: storeName(p, brand) };
  }
  const r = freshRows(p).sort((a, b) => a.latest!.price - b.latest!.price)[0];
  return r ? { row: r, price: r.latest!.price, store: storeName(p, r) } : null;
};

// Audience: expecting parents (mostly first-time) building a registry and buying the big gear before baby arrives.
// Each deal line says what the thing is, and lists are ordered by what you need first (car seat to get home, then
// stroller, a place to sleep, monitor, carrier; a high chair isn't needed until about 6 months).
const NEED_ORDER: Record<string, number> = { 'car-seats': 1, strollers: 2, sleep: 3, monitors: 4, carriers: 5, 'high-chairs': 6, feeding: 7 };
const need = (p: ProductView) => NEED_ORDER[p.category] ?? 9;
const KIND: Record<string, string> = {
  'uppababy-aria-v2': 'Infant car seat',
  'cybex-aton-g-swivel': 'Rotating infant car seat',
  'bugaboo-dragonfly': 'Compact city stroller',
  'bugaboo-fox-5-renew': 'Full-size stroller',
  'doona-plus': 'Infant car seat with built-in wheels',
  'uppababy-cruz-v3': 'Full-size stroller',
  'uppababy-vista-v3': 'Full-size stroller',
  'cybex-cloud-t': 'Infant car seat',
  'owlet-dream-duo-3': 'Sock monitor + video camera',
  'uppababy-kona': 'Full-size stroller',
  'stokke-sleepi-mini': 'Oval mini crib, mattress, drape rod and sheet included',
  'happiest-baby-snoo': 'Smart bassinet',
  'owlet-dream-sock': 'Sock baby monitor',
  'stokke-nomi': 'High chair, from about 6 months',
  'stokke-tripp-trapp': 'High chair, from about 6 months',
  'stokke-clikk': 'High chair',
  'stokke-yoyo3': 'Travel stroller (frame; seat sold separately)',
  'doona-liki-trike-s3': 'Folding trike',
};
const CATEGORY_KIND: Record<string, string> = { 'car-seats': 'Car seat', strollers: 'Stroller', sleep: 'Sleep', monitors: 'Baby monitor', carriers: 'Baby carrier', 'high-chairs': 'High chair', feeding: 'Feeding' };
// The store page a link now lands on, when the store has moved the product (named as the page names it).
const RENAMED: Record<string, { name: string; url: string }> = {};
// The tracked Stokke URL for stokke-yoyo3 is the YOYO³ frame alone (seat/newborn pack sold separately). $399 is the
// frame price we tracked through Nov 2 (snapshots Oct 16–Nov 2). A $399.20 Prime Day entry in known-sale-prices.json
// ("was $499.99") looks like a different, complete setup, so $399 at this URL is not itself a deal. Since Nov 3 the
// same URL has been $299, 25% below that tracked frame price. Treat it as a deal only while the fresh Stokke price
// stays meaningfully below $399.
const YOYO_FRAME_REGULAR = 399;

type Deal = { slug: string; name: string; price: number; store: string; pageHref: string; storeHref: string; note: string };
const toDeal = (p: ProductView, note: string, slot: string): Deal | null => {
  const b = freshBest(p);
  if (!b) return null;
  const rn = RENAMED[p.slug];
  const row = rn ? { ...b.row, url: rn.url } : b.row;
  const kind = KIND[p.slug] ?? CATEGORY_KIND[p.category] ?? '';
  return { slug: p.slug, name: rn?.name ?? p.name, price: b.price, store: b.store, pageHref: site(p.path, slot), storeHref: storeLink(p, row), note: [kind, note].filter(Boolean).join(' · ') };
};
const pct = (p: ProductView, price: number) => (p.msrp ? Math.round(((p.msrp.amount - price) / p.msrp.amount) * 100) : 0);

// Verified on the store's own page (date in the comment). These replace the generic "% off MSRP" note when the
// generic one would mislead (e.g. a discount that only applies to some colors).
const DEAL_NOTE: Record<string, string> = {
  // Outlet 50% off select colors ended: stokke.com Nomi JSON-LD is $369 (full list) as of 2026-11-12 evening ET, no $184.50 on the page.
  // 'stokke-nomi': '50% off select colors · final sale',
  // Snapshots: Stokke.com frame price $399 through Nov 2, $299 from Nov 3 through Nov 19. Not the $499.99 Prime Day figure.
  // The Nov 19 sale did not take the frame any lower than $299.
  'stokke-yoyo3': '25% off the $399 we tracked through Nov 2 · unchanged since Nov 3',
  // UPPAbaby Greyson sale is 20% off that colorway only. Don't compute % off the Oct 16 Aria V2
  // $449.99 MSRP (20% off $449.99 would be $359.99, but the tracker shows $319.99).
  'uppababy-cruz-v3': '20% off the Greyson colorway only',
  'uppababy-minu-v3': '20% off the Greyson colorway only',
  'uppababy-mesa-v3': '20% off the Greyson colorway only',
  'uppababy-rove': '20% off the Greyson colorway only',
  'uppababy-aria-v2': 'Greyson colorway only',
};
// Extra clause appended to the computed "% off MSRP" note when that price is still current.
const DEAL_EXTRA: Record<string, string> = {
  'stokke-tripp-trapp': 'new low',
  'stokke-clikk': 'new low',
  'bugaboo-giraffe': 'new low',
  // Fox 5 Renew is back at the Nov 7 low, not a first-time low.
  'bugaboo-fox-5-renew': 'ties the Nov 7 low',
  'ergobaby-omni-classic': 'new low',
};

// ---------- top deals: only fresh prices that are a real deal today ----------
const dealNote = (p: ProductView, price: number) => {
  if (verifiedSale(p)) return verifiedSale(p)!.note;
  if (DEAL_NOTE[p.slug]) return DEAL_NOTE[p.slug];
  const off = pct(p, price);
  const extra = DEAL_EXTRA[p.slug];
  if (off >= 1) return [`${off}% off ${fmtMoney(p.msrp!.amount)}`, extra].filter(Boolean).join(' · ');
  if (p.verdict.basis === 'history') return 'as low as its best verified sale price';
  return '';
};
// Live sales checked by hand on the store's own page, for products the verdict rule can't call a deal (no verified
// MSRP yet, or last year's sale was deeper). Each one only counts while today's fresh best price still equals
// `price` at `store` (so an ended sale drops out on the next refresh). `was` is the store's own regular price.
const VERIFIED_SALE: Record<string, { price: number; was: number; note: string; checked: string }> = {
  // happiestbaby.com SNOO and BF collection, reviewed Nov 27, 2026: new SNOO $1,396.50 (was $1,995, 30% off);
  // Certified Pre-Loved $976.50 (was $1,395). Sale terms still through Nov 29 11:59 p.m. PST. It was $1,496.25 (25% off) Nov 10–26.
  'happiest-baby-snoo': { price: 1396.5, was: 1995, note: '30% off $1,995 · Black Friday sale through Nov 29 · Certified Pre-Loved $976.50 (was $1,395)', checked: '2026-11-27' },
  // albeebaby.com product JSON: Beach Blue $299.97, compare-at $499.95 (MacroBaby $499.95 same day), in stock. Checked 2026-11-09.
  'cybex-aton-g-swivel': { price: 299.97, was: 499.95, note: '40% off $499.95 · Beach Blue color', checked: '2026-11-09' },
  // albeebaby.com product JSON: Black/Midnight Black complete $769.30, compare-at $1,099, in stock. Checked 2026-11-09.
  'bugaboo-dragonfly': { price: 769.3, was: 1099, note: '30% off $1,099 · black', checked: '2026-11-09' },
  // uppababy.com Vista V3: Greyson (Charcoal Mélange) $799.99 vs $999.99 for most other colors.
  // Rechecked Nov 25, 2026, still $799.99. 20% applies to the Greyson colorway only.
  'uppababy-vista-v3': { price: 799.99, was: 999.99, note: '20% off Greyson (Charcoal Mélange) only · other colors still $999.99', checked: '2026-11-25' },
  // us.doona.com / Albee: Doona+ Grey Hound and Ocean Blue $450, was $550. Other colors still $550.
  // Doona colors last checked Nov 24; Nov 25 refresh still showed $450 on the tracked Grey Hound URL.
  'doona-plus': { price: 450, was: 550, note: '18% off $550 · Grey Hound and Ocean Blue only; other colors still $550', checked: '2026-11-24' },
  // us.doona.com / Albee: Liki Trike S3 Grey Hound $230, was $280. Other colors we checked were still $280. Checked Nov 24.
  'doona-liki-trike-s3': { price: 230, was: 280, note: 'Grey Hound only; other colors we checked were still $280', checked: '2026-11-24' },
};
const verifiedSale = (p: ProductView) => {
  const v = VERIFIED_SALE[p.slug]; const b = freshBest(p);
  return v && b && Math.abs(b.price - v.price) < 0.005 && b.price <= p.best!.price + 0.005 ? v : null;
};
const yoyoBelowFramePrice = (p: ProductView) => {
  if (p.slug !== 'stokke-yoyo3') return false;
  const b = freshBest(p);
  // Same 3% band as the verdict "good" rule: only count YOYO when it's actually below the tracked $399 frame price.
  return !!b && b.price <= YOYO_FRAME_REGULAR * (1 - 0.03);
};
const isDealToday = (p: ProductView) => {
  // Nanit email promos need approval we don't have: leave every Nanit product out of the email.
  if (p.brand === 'Nanit') return false;
  // Don't feature a preferred-affiliate product in "good prices" when another store is cheaper than the brand site.
  if (isPreferredAffiliateBrand(p.brand) && !preferredTiedOrBest(p)) return false;
  // YOYO at the $399 frame price is not a deal (see YOYO_FRAME_REGULAR). $299 is.
  if (p.slug === 'stokke-yoyo3') return yoyoBelowFramePrice(p);
  if (verifiedSale(p)) return true;
  const b = freshBest(p);
  if (!b || (p.verdict.tone !== 'good' && p.verdict.tone !== 'fair')) return false;
  // the verdict must be about the fresh price, not a stale cheaper one
  if (b.price > p.best!.price + 0.005) return false;
  // "Good prices right now" is for standout deals. A "good" verdict at everyday list
  // (the list price is also our historical low) is not a sale.
  // 15% is the bar that keeps Fox 5 Renew (15% off) and Ergobaby (25% off, "fair" vs last year's 40%)
  // in, and Aria / Sleepi (11% off) out.
  return offPct(p, b.price) >= 15;
};
const offPct = (p: ProductView, price: number) => {
  const v = verifiedSale(p);
  if (v) return Math.round(((v.was - price) / v.was) * 100);
  if (p.slug === 'stokke-yoyo3') return Math.round(((YOYO_FRAME_REGULAR - price) / YOYO_FRAME_REGULAR) * 100);
  return pct(p, price);
};
// On a same-percentage tie, preferred affiliates rank first: Stokke, then Nanit, then everyone else
// (e.g. YOYO³ ahead of SNOO at 25% off; Stokke ahead of Nanit if both are 25% off).
const rank = (p: ProductView) => (p.verdict.tone === 'good' || verifiedSale(p) ? 1 : 0) * 1000 + offPct(p, freshBest(p)!.price) * 10 + preferredAffiliateRank(p.brand);
const TOP_N = EDITION === 'weekly' ? 5 : 9;
// Weekly: need order (car seat first). Black Friday / Cyber Monday: the biggest real discounts on registry gear go first,
// high chairs (not needed until about 6 months) last.
const topDeals = productViews.filter(isDealToday).sort((a, b) => rank(b) - rank(a)).slice(0, TOP_N)
  .sort((a, b) => {
    if (EDITION === 'weekly') return need(a) - need(b) || rank(b) - rank(a);
    // Today's deeper SNOO cut is the lead Black Friday deal; then biggest discounts, high chairs last.
    const snoo = (p: ProductView) => p.slug === 'happiest-baby-snoo' ? 0 : 1;
    return snoo(a) - snoo(b) || (need(a) >= 6 ? 1 : 0) - (need(b) >= 6 ? 1 : 0) || rank(b) - rank(a);
  })
  .map((p, i) => toDeal(p, dealNote(p, freshBest(p)!.price), `deal-${i + 1}-${p.slug}`)!);
const skippedStale = productViews.filter((p) => (p.verdict.tone === 'good' || p.verdict.tone === 'fair') && !isDealToday(p) && p.slug !== 'stokke-yoyo3');

// ---------- worth waiting for: full price today, with last year's Black Friday price as the yardstick ----------
const WAIT_PICKS: { slug: string; note: string }[] = [
  { slug: 'happiest-baby-snoo', note: 'last Black Friday: 30% off (about $1,186)' },
  { slug: 'uppababy-cruz-v3', note: 'official sale starts Nov 23 · last Black Friday: about 20% off select colors' },
  { slug: 'uppababy-kona', note: '' },
  { slug: 'stokke-tripp-trapp', note: 'last Cyber Week: up to 30% off sitewide at Stokke' },
  { slug: 'owlet-dream-sock', note: 'last Black Friday: $100 off' },
  // doona-plus left out: $550 is now its everyday price (it was last Black Friday's sale price), so it isn't one to wait for.
];
// Black Friday / Cyber Monday watch list: big registry gear that had a verified Black Friday / Cyber Week 2025 deal
// (data/brands.json windows, data/known-sale-prices.json; sources on /black-friday-baby-gear). Notes say what happened
// LAST year; nothing here claims a 2026 price. Anything that's on sale when the generator runs moves to the top deals
// instead (isDealToday), and anything without a fresh price (scraper failing) is left out.
const BF_WATCH: { slug: string; note: string }[] = [
  { slug: 'cybex-cloud-t', note: 'last Black Friday: up to 40% off select Cybex car seats' },
  { slug: 'uppababy-vista-v3', note: 'price varies by color · last Black Friday: about 20% off at retailers' },
  { slug: 'uppababy-cruz-v3', note: 'last Black Friday: about 20% off select colors' },
  // SNOO now lists at $1,995 (it was about $1,695 last year), so say the % rather than last year's dollar price.
  { slug: 'happiest-baby-snoo', note: 'last Black Friday: 30% off, two years running' },
  { slug: 'owlet-dream-sock', note: 'last Black Friday: $100 off' },
  { slug: 'owlet-dream-duo-3', note: 'last Black Friday: $110 off' },
  { slug: 'stokke-tripp-trapp', note: 'last Cyber Week: up to 30% off sitewide at Stokke' },
  { slug: 'ergobaby-omni-classic', note: 'last Black Friday: up to 40% off select Ergobaby carriers' },
];
// Issue #3 leads with the upcoming Stokke sale, so Tripp Trapp doesn't also appear on the generic watch list.
const BF_WATCH_FOR_ISSUE = (issue === 3 && SEND_DATE < STOKKE_SALE_START) || stokkeLive
  ? BF_WATCH.filter((w) => w.slug !== 'stokke-tripp-trapp')
  : BF_WATCH;
const onTop = new Set(topDeals.map((d) => d.slug));
const pickList = (picks: { slug: string; note: string }[], slotPrefix: string) => picks.map(({ slug, note }) => {
  const p = productViews.find((x) => x.slug === slug);
  // if it went on sale, it belongs in top deals, not here
  // Leave out anything already in the top deals. Do not use verdict.tone alone: a product
  // at everyday list can be "good" just because that list price is also our historical low.
  if (!p || onTop.has(slug) || isDealToday(p)) return null;
  return { p, d: toDeal(p, note, `${slotPrefix}-${slug}`) };
}).filter((x): x is { p: ProductView; d: Deal } => !!x?.d).sort((a, b) => need(a.p) - need(b.p)).map((x) => x.d);
const waitDeals = EDITION === 'weekly'
  ? WAIT_PICKS.map(({ slug, note }) => {
    const p = productViews.find((x) => x.slug === slug);
    if (!p || p.verdict.tone !== 'wait') return null; // if it went on sale, it belongs in top deals, not here
    return { p, d: toDeal(p, note, `wait-${slug}`) };
  }).filter((x): x is { p: ProductView; d: Deal } => !!x?.d).sort((a, b) => need(a.p) - need(b.p)).map((x) => x.d)
  : pickList(BF_WATCH_FOR_ISSUE, EDITION === 'black-friday' ? 'watch' : 'still-full');

// Sales a store has announced or that are live on its own page, verified by hand (store page + date checked).
// Use this for sitewide or code-based sales the price tracker can't see (e.g. "30% off sitewide with code X").
// Shown in the Black Friday / Cyber Monday issues only while live on the send date (start <= send date <= end), so
// an ended sale never goes out. Leave empty rather than guess. Example:
//   { store: 'Stokke', what: 'up to 30% off sitewide', start: '2026-11-20', end: '2026-12-08',
//     url: 'https://www.stokke.com/USA/en-us/category/sale', verifiedOn: '2026-11-22' },
type Announced = { store: string; what: string; start: string; end: string; url: string; verifiedOn: string; id?: string };
const ANNOUNCED: Announced[] = [];
const liveAnnounced = EDITION === 'weekly' ? [] : ANNOUNCED.filter((a) => a.start <= SEND_DATE && a.end >= SEND_DATE);
const announcedLink = (a: Announced) => {
  if (isAmazonUrl(a.url)) throw new Error('Amazon links are kept out of the email');
  const href = trackedRetailerLink('brand', a.url, { page: NL_PAGE, id: a.id ?? a.store.toLowerCase().replace(/[^a-z0-9]+/g, '-'), brand: a.store });
  if (!href.startsWith('/go?')) throw new Error(`expected a /go link for ${a.store}, got ${href}`);
  return SITE.url + href;
};

// Official brand Black Friday / holiday sales, verified on the brand's own page (date in verifiedOn).
// Used for the "Black Friday sales that are live" section AND for the subject line. Jonathan's rule:
// if exactly two email-eligible brands are live, name both in the subject; if more, use
// "See which brands have started their Black Friday sales." Nanit is a live official sale but is
// never included in the email (or in that count): email promos need Nanit's approval, which we don't have.
// end: null means we confirmed the sale is live but do not have a verified end date — include it on
// send dates on/after start until an end is added.
type OfficialBfSale = {
  store: string;
  brand?: string;
  start: string;
  end: string | null;
  what: string;
  url: string | null;
  id: string;
  email: boolean;
  inSection: 'list' | 'oneliner' | 'none';
  hideInPreview?: boolean;
  verifiedOn: string;
};
const OFFICIAL_BF_SALES: OfficialBfSale[] = [
  // stokke.com/USA/en-us/category/sale: "Black Friday is live!" Sale window from Stokke's Nov 10 announcement. Rechecked Nov 25.
  { store: 'Stokke', brand: 'Stokke', start: '2026-11-19', end: '2026-12-08',
    what: 'Nov 19 to Dec 8, including the Tripp Trapp at $265 and Clikk at $119.20',
    url: STOKKE_SALE_URL, id: 'stokke-sale', email: true, inSection: 'list', verifiedOn: '2026-11-25' },
  // uppababy.com / uppababy.com/black-friday-cyber-monday/: Greyson sale started Nov 23. UPPAbaby gives no end date;
  // Car and Driver (Nov 19, 2026) reports through Nov 30. Rechecked Nov 25, still live.
  { store: 'UPPAbaby', start: '2026-11-23', end: '2026-11-30',
    what: '20% off the Greyson colorway only, started Nov 23. UPPAbaby doesn\'t give an end date; Car and Driver says through Nov 30. Vista V3 Greyson $799.99, Cruz V3 $719.99, Mesa V3 $279.99, and more',
    url: 'https://uppababy.com/black-friday-cyber-monday/', id: 'uppababy-sale', email: true, inSection: 'list', verifiedOn: '2026-11-25' },
  // us.doona.com/collections/black-friday, checked Nov 24: Doona+ Grey Hound and Ocean Blue $450 (was $550),
  // Liki S3 Grey Hound $230 (was $280), SensAlert $60 (was $99). Doona states no end date; Albee says Dec 1.
  // Nov 25 refresh still showed Doona+ $450 and Liki S3 $230; other colors/SensAlert were not re-checked that morning.
  { store: 'Doona', start: '2026-11-24', end: null,
    what: 'Doona+ Grey Hound and Ocean Blue $450 (was $550), Liki S3 Grey Hound $230 (was $280), SensAlert $60 (was $99). Doona doesn\'t state an end date; retailers say Dec 1',
    url: 'https://www.us.doona.com/collections/black-friday', id: 'doona-sale', email: true, inSection: 'list', verifiedOn: '2026-11-24' },
  // bugaboo.com/us-en/black-friday-terms-and-conditions/: "available from November 19th 2026, 12:00AM EST to December 1 2026, 11:59PM EST." Rechecked Nov 25.
  { store: 'Bugaboo', start: '2026-11-19', end: '2026-12-01',
    what: 'official US sale Nov 19 to Dec 1. 20% off Kangaroo and select accessories, 15% off Fox 5 Renew, Donkey 6 and bundles, 10% off Butterfly 2 Plus and Dragonfly Plus',
    url: 'https://www.bugaboo.com/us-en/black-friday-terms-and-conditions/', id: 'bugaboo-sale', email: true, inSection: 'list', verifiedOn: '2026-11-25' },
  // cybex-online.com/en/us/black-friday-deals-sales.html FAQ: offers start Nov 9 (Nov 6 for Club) and run until Dec 1, 2026. Rechecked Nov 25.
  { store: 'Cybex', start: '2026-11-09', end: '2026-12-01',
    what: 'shop sale through Dec 1. 20% off Cloud G Pro, Aton G Swivel and Solution G2; 25% off Callisto Select',
    url: 'https://www.cybex-online.com/en/us/black-friday-deals-sales.html', id: 'cybex-sale', email: true, inSection: 'list', verifiedOn: '2026-11-25' },
  // happiestbaby.com/collections/black-friday-sale: still 12:00am PST 11/9/26 through 11:59pm PST 11/29/26.
  // Reviewed Nov 27: new SNOO $1,396.50 / $1,995 (30% off); Certified Pre-Loved $976.50 / $1,395. It was 25% off Nov 10–26.
  { store: 'Happiest Baby', start: '2026-11-09', end: '2026-11-29',
    what: 'through Sunday, Nov 29, SNOO 30% off at $1,396.50; Certified Pre-Loved $976.50 (was $1,395)',
    url: 'https://www.happiestbaby.com/collections/black-friday-sale', id: 'happiest-baby-sale', email: true, inSection: 'list', verifiedOn: '2026-11-27' },
  // cradlewise.com product page terms, rechecked Nov 25: "Black Friday starts from 11/12/2026 at 12 AM PT to 11/30/2026 at 11:59 PM PT." Savings vary by delivery window.
  { store: 'Cradlewise', start: '2026-11-12', end: '2026-11-30',
    what: 'through Nov 30, Smart Crib, savings vary by delivery window',
    url: 'https://cradlewise.com/en-US/product/smart-crib', id: 'cradlewise-sale', email: true, inSection: 'list', verifiedOn: '2026-11-25' },
  // owletcare.com/pages/black-friday-cyber-monday-2026-promo-terms: Nov 15 through Dec 1, 2026. Cart-verified Nov 25.
  // hideInPreview: keep Owlet out of the subject/preview even when prices are confirmed.
  { store: 'Owlet', start: '2026-11-15', end: '2026-12-01',
    what: "Black Friday sale is live on Owlet's site (free swaddle with select purchases).",
    url: 'https://owletcare.com/pages/black-friday-cyber-monday-2026-promo-terms', id: 'owlet-sale', email: true, inSection: 'list', hideInPreview: true, verifiedOn: '2026-11-25' },
  // Live official sale, but email promos need Nanit's approval — never put it in the email or subject count.
  { store: 'Nanit', brand: 'Nanit', start: '2026-11-13', end: '2026-12-07',
    what: '', url: null, id: 'nanit-sale', email: false, inSection: 'none', hideInPreview: true, verifiedOn: '2026-11-25' },
  // babyletto.com/pages/promotion-terms-and-conditions: BFCM valid 11/20/26 12:00 am PT through 12/1/26 12:00 am PT. Rechecked Nov 25.
  { store: 'Babyletto', start: '2026-11-20', end: '2026-11-30',
    what: "Babyletto's sale is live through Nov 30: 15% off at $1,500+, 20% off at $2,000+",
    url: 'https://babyletto.com/pages/promotion-terms-and-conditions', id: 'babyletto-sale', email: true, inSection: 'oneliner', hideInPreview: true, verifiedOn: '2026-11-25' },
];
const officialLiveOn = (s: OfficialBfSale) => s.start <= SEND_DATE && (s.end == null || s.end >= SEND_DATE);
// Email-eligible official brand sales that belong in the live list (not Nanit, not one-liners). This is the
// two-vs-many subject count.
const liveBfList = OFFICIAL_BF_SALES.filter((s) => s.email && s.inSection === 'list' && officialLiveOn(s));
const liveBfOneliners = OFFICIAL_BF_SALES.filter((s) => s.email && s.inSection === 'oneliner' && officialLiveOn(s));
const officialSaleHref = (s: OfficialBfSale) => {
  if (!s.url) throw new Error(`no official URL for ${s.store}`);
  if (isAmazonUrl(s.url)) throw new Error('Amazon links are kept out of the email');
  if (s.brand === 'Nanit') throw new Error('Nanit links are kept out of the email');
  const href = trackedRetailerLink('brand', s.url, { page: NL_PAGE, id: s.id, brand: s.brand ?? s.store });
  if (!href.startsWith('/go?')) throw new Error(`expected a /go link for ${s.store}, got ${href}`);
  return SITE.url + href;
};
// Quote Owlet prices only when our fresh snapshots confirm a markdown. Otherwise keep the no-price wording.
const owletListWhat = () => {
  const parts: string[] = [];
  for (const slug of ['owlet-dream-sock', 'owlet-dream-duo-3', 'owlet-dream-sight'] as const) {
    const p = productViews.find((x) => x.slug === slug);
    const b = p ? freshBest(p) : null;
    if (!p || !b || !p.msrp || b.price > p.msrp.amount * (1 - 0.03)) continue;
    parts.push(`${p.name.replace(/^Owlet /, '')} ${fmtMoney(b.price)}`);
  }
  if (!parts.length) return "Black Friday sale is live through Dec 1 (free swaddle with select purchases). I don't have confirmed prices on our tracker yet.";
  return `through Dec 1: ${parts.join(', ')}, plus a free swaddle with select purchases`;
};

const bf = blackFriday();
// This year's Black Friday occurrence is the one that hasn't ended by the send date (works before, during and after TODAY).
const bfOcc = [...bf.event.occurrences].sort((a, b) => a.start.localeCompare(b.start)).find((o) => o.end >= SEND_DATE) ?? bf.status.occurrence ?? [...bf.event.occurrences].sort((a, b) => a.start.localeCompare(b.start)).pop()!; // after Cyber Monday: fall back to this year's (already ended) occurrence
const bfLast = bf.event.occurrences.filter((o) => o.end < bfOcc.start).pop();
const daysToBf = daysBetween(SEND_DATE, bfOcc.start);
const bfWhen = daysToBf <= 0 ? 'today' : daysToBf === 1 ? 'tomorrow' : `${daysToBf} days away`;
const reg = events.find((e) => e.id === 'registry-completion-discounts')!;
const md_ = (iso: string) => fmtDate(iso, { month: 'short', day: 'numeric' });
const weekday = (iso: string) => fmtDate(iso, { weekday: 'long' });

const SUBJECT: Record<Edition, string> = {
  weekly: issue === 1 ? 'Expecting? Baby gear that\'s actually on sale now (and what to wait for)' : `Baby gear on sale now, ${daysToBf} days to Black Friday`,
  'black-friday': topDeals.length ? 'Black Friday baby gear: what\'s on sale now, and what to watch for' : 'Black Friday baby gear: what to watch for this week',
  'cyber-monday': topDeals.length ? 'Cyber Monday baby gear deals worth it (and what\'s still full price)' : 'Cyber Monday: what\'s actually on sale in baby gear',
  'post-cyber-monday': 'See which baby gear sales are still going after Cyber Monday',
};
// Subject follows Jonathan's two-vs-many rule for official live brand sales (see liveBfList above).
// This has to survive a rebuild: do not hardcode a Stokke-only subject while more than two sales are live.
const twoBrandSubject = (a: string, b: string) => `${a} and ${b} have started their Black Friday sales`;
const manyBrandSubject = 'See which brands have started their Black Friday sales';
const subject = POST
  ? SUBJECT[EDITION]
  : issue === 3 && SEND_DATE < STOKKE_SALE_START
  ? "Black Friday deals are starting (and what's on sale now)"
  : liveBfList.length >= 3
    ? manyBrandSubject
    : liveBfList.length === 2
      ? twoBrandSubject(liveBfList[0].store, liveBfList[1].store)
      : liveBfList.length === 1
        ? `${liveBfList[0].store}'s Black Friday sale is live (plus today's best prices)`
        : SUBJECT[EDITION];
// Preview: up to 3 deals in need order, short name + what it is. Qualifiers stay attached. Fewer deals if it won't fit in 150.
const PREVIEW_NAME: Record<string, string> = { 'cybex-aton-g-swivel': 'Cybex Aton G Swivel car seat', 'bugaboo-dragonfly': 'Bugaboo Dragonfly', 'uppababy-aria-v2': 'UPPAbaby Aria V2 car seat', 'stokke-sleepi-mini': 'Stokke Sleepi Mini', 'stokke-nomi': 'Stokke Nomi high chair', 'happiest-baby-snoo': 'SNOO', 'uppababy-cruz-v3': 'UPPAbaby Cruz V3', 'uppababy-vista-v3': 'UPPAbaby Vista V3', 'owlet-dream-sock': 'Owlet Dream Sock', 'stokke-tripp-trapp': 'Stokke Tripp Trapp', 'stokke-yoyo3': 'Stokke YOYO³', 'stokke-clikk': 'Stokke Clikk', 'bugaboo-giraffe': 'Bugaboo Giraffe', 'bugaboo-fox-5-renew': 'Bugaboo Fox 5 Renew', 'miku-pro': 'Miku Pro', 'doona-plus': 'Doona+', 'doona-liki-trike-s3': 'Doona Liki S3', 'ergobaby-omni-classic': 'Ergobaby Omni Classic', 'uppababy-mesa-v3': 'UPPAbaby Mesa V3', 'uppababy-minu-v3': 'UPPAbaby Minu V3' };
const PREVIEW_QUAL: Record<string, string> = { 'stokke-nomi': ' (select colors)' };
const PREVIEW_LEAD: Record<Edition, string> = { weekly: 'On sale now: ', 'black-friday': 'On sale now: ', 'cyber-monday': 'Cyber Monday: ', 'post-cyber-monday': '' };
const PREVIEW_TAIL: Record<Edition, string> = { weekly: ' Plus what to wait for.', 'black-friday': ' Plus last year\'s Black Friday deals to watch for.', 'cyber-monday': ' Plus what\'s still full price.', 'post-cyber-monday': '' };
const PREVIEW_NONE: Record<Edition, string> = {
  weekly: 'Nothing clears our bar this week. Here\'s what to wait for.',
  'black-friday': `Black Friday is ${weekday(bfOcc.start)}. What went on sale last year, and the prices to beat this week.`,
  'cyber-monday': 'Nothing clears our bar yet. What\'s still full price, and the registry discount that beats most deals.',
  'post-cyber-monday': '', // set below once the Stokke end-date phrasing for SEND_DATE is known
};
const previewFor = (n: number) => `${PREVIEW_LEAD[EDITION]}${topDeals.slice(0, n).map((d) => `${PREVIEW_NAME[d.slug] ?? d.name} ${fmtMoney(d.price)}${PREVIEW_QUAL[d.slug] ?? ''}`).join(', ')}.${PREVIEW_TAIL[EDITION]}`;
let preview = PREVIEW_NONE[EDITION];
for (let n = Math.min(3, topDeals.length); n >= 1; n--) { const t = previewFor(n); if (t.length <= 150) { preview = t; break; } }
if (issue === 3 && SEND_DATE < STOKKE_SALE_START && topDeals.length) {
  // Lead with the top current deals, not the upcoming Stokke sale (that's further down in the email).
  preview = PREVIEW_NONE[EDITION];
  const names = (n: number) => topDeals.slice(0, n).map((d) => `${PREVIEW_NAME[d.slug] ?? d.name} ${fmtMoney(d.price)}${PREVIEW_QUAL[d.slug] ?? ''}`).join(', ');
  const candidates: string[] = [];
  for (let n = Math.min(3, topDeals.length); n >= 1; n--) {
    const lead = names(n);
    candidates.push(`${lead}. Plus Stokke's holiday sale starting Nov 19.`, `${lead}. Stokke's sale starts Nov 19.`, previewFor(n));
  }
  for (const t of candidates) { if (t.length <= 150) { preview = t; break; } }
}
if (liveBfList.length >= 2 && topDeals.length) {
  // Lead with standout priced deals (Stokke / Bugaboo / SNOO first). Keep Nanit and Owlet out of the preview.
  const bySlug = new Map(topDeals.map((d) => [d.slug, d]));
  const featured = ['happiest-baby-snoo', 'cybex-aton-g-swivel', 'stokke-yoyo3', 'ergobaby-omni-classic', 'stokke-tripp-trapp', 'doona-plus', 'stokke-clikk', 'uppababy-vista-v3', 'bugaboo-giraffe']
    .map((slug) => bySlug.get(slug)).filter((d): d is Deal => !!d);
  const names = (n: number) => featured.slice(0, n).map((d) => `${PREVIEW_NAME[d.slug] ?? d.name} ${fmtMoney(d.price)}${PREVIEW_QUAL[d.slug] ?? ''}`).join(', ');
  const previewBrand = (slug: string) => ({
    'stokke-tripp-trapp': 'Stokke', 'stokke-clikk': 'Stokke', 'stokke-yoyo3': 'Stokke',
    'bugaboo-giraffe': 'Bugaboo', 'bugaboo-fox-5-renew': 'Bugaboo', 'bugaboo-dragonfly': 'Bugaboo',
    'happiest-baby-snoo': 'Happiest Baby', 'cybex-aton-g-swivel': 'Cybex',
    'doona-plus': 'Doona', 'doona-liki-trike-s3': 'Doona',
    'uppababy-vista-v3': 'UPPAbaby', 'uppababy-cruz-v3': 'UPPAbaby',
  }[slug]);
  const named = new Set(featured.slice(0, 3).map((d) => previewBrand(d.slug)).filter(Boolean) as string[]);
  const also = liveBfList.filter((s) => !s.hideInPreview && !named.has(s.store)).map((s) => s.store);
  const alsoTail = also.length >= 2
    ? ` Official sales are also live at ${also[0]}, ${also[1]}, and more.`
    : also.length === 1
      ? ` Official sales are also live at ${also[0]}, and more.`
      : liveBfList.length >= 3 ? ' Official brand sales are live, and more have started.' : '';
  const candidates: string[] = [];
  for (let n = Math.min(3, featured.length || topDeals.length); n >= 1; n--) {
    const lead = featured.length ? names(n) : topDeals.slice(0, n).map((d) => `${PREVIEW_NAME[d.slug] ?? d.name} ${fmtMoney(d.price)}`).join(', ');
    candidates.push(`${lead}.${alsoTail}`, `${lead}.`, previewFor(n));
  }
  for (const t of candidates) { if (t.length <= 150) { preview = t; break; } }
}
const daysToStokkeEnd = daysBetween(SEND_DATE, STOKKE_SALE_END);
const stokkeEndPhrase = SEND_DATE > STOKKE_SALE_END
  ? 'was scheduled through Tuesday, Dec 8'
  : SEND_DATE === STOKKE_SALE_END
    ? 'ends today, Tuesday, Dec 8'
    : daysToStokkeEnd === 1
      ? 'ends tomorrow, Tuesday, Dec 8'
      : 'runs through Tuesday, Dec 8';
if (POST) {
  PREVIEW_NONE[EDITION] = `SNOO $1,396.50, Stokke Tripp Trapp $265, Doona+ $450 (select colors). Stokke's sale ${stokkeEndPhrase.replace('runs through', 'is on through')}.`;
  if (PREVIEW_NONE[EDITION]!.length > 150) throw new Error(`post-cyber preview is ${PREVIEW_NONE[EDITION]!.length} chars`);
  preview = PREVIEW_NONE[EDITION]!;
}
if (preview.length > 150) throw new Error(`preview text is ${preview.length} chars; Mailchimp cuts it at 150`);

// ---------- blocks (each renders to markdown and to email HTML) ----------
type Block =
  | { t: 'h2'; text: string } | { t: 'p'; text: string; small?: boolean } | { t: 'ul'; items: string[] }
  | { t: 'deals'; items: Deal[] } | { t: 'button'; text: string; href: string } | { t: 'hr' } | { t: 'raw'; md: string; html: string };
// Upcoming Stokke Black Friday / Holiday sale (Nov 19–Dec 8, 2026), announced by Stokke on Nov 10.
// Percentages are Stokke's "up to" figures, not computed sale prices. Current prices are from our snapshots only.
const stokkeUpcomingNote: Record<string, string> = {
  'stokke-tripp-trapp': 'currently full list. Stokke says the sale starts at 20% off.',
  'stokke-yoyo3': "currently $299 on Stokke, down from $399 we tracked through Nov 2. Stokke says up to 25% off (accessories up to 35%) starting Nov 19 — I'll check then whether it goes any lower.",
  'stokke-sleepi-mini': "currently $798 on Stokke, with no marked-down list price on the Mini bundle page. Stokke's Nov 19 sale is up to 10% off Sleepi Mini only, per Stokke.",
  'stokke-clikk': "currently 21% off $189. The Nov 19 sale is up to 20% off, per Stokke — today's price already matches that.",
  'stokke-nomi': 'currently full list. The Nov 19 sale is up to 20% off.',
};
const stokkeUpcomingDeals: Deal[] = (['stokke-tripp-trapp', 'stokke-yoyo3', 'stokke-sleepi-mini', 'stokke-clikk', 'stokke-nomi'] as const)
  .map((slug) => {
    const p = productViews.find((x) => x.slug === slug);
    if (!p) return null;
    const brandRow = p.rows.find((r) => r.retailer === 'brand' && r.latest);
    const b = brandRow ? { row: brandRow, price: brandRow.latest!.price, store: storeName(p, brandRow) } : freshBest(p);
    if (!b) return null;
    const rn = RENAMED[p.slug];
    const row = rn ? { ...b.row, url: rn.url } : b.row;
    const kind = KIND[p.slug] ?? CATEGORY_KIND[p.category] ?? '';
    const note = [kind, stokkeUpcomingNote[slug]].filter(Boolean).join(' · ');
    return { slug: p.slug, name: rn?.name ?? p.name, price: b.price, store: b.store, pageHref: site(p.path, `stokke-upcoming-${p.slug}`), storeHref: storeLink(p, row), note };
  })
  .filter((d): d is Deal => !!d);

// ---------- post-cyber-monday (issue 6): hand-verified leftover sales after Cyber Monday ----------
// Rechecked on the brands' own pages Dec 5, 2026 between about 7:04 and 7:10 PM ET (JSON-LD / sale pages / Shopify product JSON),
// plus the Dec 5 nightly refresh (d7d6bac, ~12:43 AM ET). Nanit is never in the email (no email-promo approval).
// Ergobaby's US Cyber Week sale ended Dec 4; Omni Classic, Embrace and Omni Deluxe were back at full price on Dec 5.
// Doona has no published end date; its SALE collection was still live on Dec 5, so it is in the live list with that hedge.
type PostDeal = { slug: string; price: number; was: number; note: string; snapshotMustMatch?: boolean };
const POST_DEALS: PostDeal[] = [
  // stokke.com product JSON-LD and sale page, Dec 5: Tripp Trapp $265.00 (was $349), Clikk $119.20 (was $149), YOYO³ frame $299.00.
  { slug: 'stokke-tripp-trapp', price: 265, was: 349, note: '24% off $349', snapshotMustMatch: true },
  { slug: 'stokke-clikk', price: 119.2, was: 149, note: '20% off $149', snapshotMustMatch: true },
  // The YOYO³ frame at this URL has been $299 since Nov 3 (see YOYO_FRAME_REGULAR), so it is not new for the Dec 8 sale.
  { slug: 'stokke-yoyo3', price: 299, was: 399, note: '$299 since Nov 3, down from the $399 we tracked through Nov 2', snapshotMustMatch: true },
  // happiestbaby.com Black Friday and Cyber Week collection pages, Dec 5: SNOO $1,396.50 (was $1,995), Certified Pre-Loved $976.50 (was $1,395).
  // The product page's static HTML did not expose JSON-LD tonight; the Dec 5 refresh recorded $1,396.50 on the product URL.
  { slug: 'happiest-baby-snoo', price: 1396.5, was: 1995, note: '30% off $1,995 · Certified Pre-Loved $976.50 (was $1,395)', snapshotMustMatch: true },
  // us.doona.com SALE collection (the /collections/black-friday URL), Dec 5: Doona+ Grey Hound and Ocean Blue $450 (was $550);
  // Liki Trike S3 Grey Hound $230 (was $280). SensAlert was $60 (was $99); we don't track it.
  { slug: 'doona-plus', price: 450, was: 550, note: '18% off $550 · Grey Hound and Ocean Blue only', snapshotMustMatch: true },
  { slug: 'doona-liki-trike-s3', price: 230, was: 280, note: 'Grey Hound only', snapshotMustMatch: true },
];
const postDeal = (d: PostDeal, slot: string): Deal => {
  const p = productViews.find((x) => x.slug === d.slug);
  const row = p?.rows.find((r) => r.retailer === 'brand' && r.latest);
  if (!p || !row) throw new Error(`no brand row for ${d.slug}`);
  const snap = row.latest!.price;
  if (d.snapshotMustMatch && Math.abs(snap - d.price) > 0.005) throw new Error(`${d.slug}: verified $${d.price} but the latest snapshot says $${snap}; re-verify before sending`);
  const kind = KIND[d.slug] ?? CATEGORY_KIND[p.category] ?? '';
  return { slug: p.slug, name: p.name, price: d.price, store: storeName(p, row), pageHref: site(p.path, slot), storeHref: storeLink(p, row), note: [kind, d.note].filter(Boolean).join(' · ') };
};
const postDeals = Object.fromEntries(POST_DEALS.map((d) => [d.slug, postDeal(d, `still-on-${d.slug}`)])) as Record<string, Deal>;
const doonaSaleHref = () => {
  const href = trackedRetailerLink('brand', 'https://www.us.doona.com/collections/black-friday', { page: NL_PAGE, id: 'doona-sale', brand: 'Doona' });
  if (!href.startsWith('/go?')) throw new Error(`expected a /go link for the Doona sale page, got ${href}`);
  return SITE.url + href;
};
const cybexHolidayHref = () => {
  const href = trackedRetailerLink('brand', 'https://www.cybex-online.com/en/us/holiday-offers/', { page: NL_PAGE, id: 'cybex-holiday', brand: 'Cybex' });
  if (!href.startsWith('/go?')) throw new Error(`expected a /go link for the Cybex holiday page, got ${href}`);
  return SITE.url + href;
};
const pushPostSections = () => {
  B.push({ t: 'p', text: `Hi, it's Jonathan from [BabySaleSeason](${site('/', 'intro')}). **Cyber Monday is over, but a few official brand sales are still going.** Here's what I could confirm on Saturday, Dec 5. I only give an end date when the brand itself gives one, and some of these could change by the time you read this, so check the price before you buy.` });
  B.push({ t: 'h2', text: '🛍️ Still on when I checked' });
  B.push({ t: 'p', text: `**[Stokke](${stokkeSaleHref()}):** the Black Friday and holiday sale **${stokkeEndPhrase}**, per the dates Stokke announced in November. I rechecked Stokke's US site on Dec 5 and the sale prices were still up. Tripp Trapp, Clikk and Nomi ($295.20, was $369) are 20% off or better, and Stokke's sale page also lists Snoozi at 35% off and Limas carriers at 30% off (we don't track those). Sale prices can vary by color or bundle.` });
  B.push({ t: 'deals', items: [postDeals['stokke-tripp-trapp'], postDeals['stokke-clikk'], postDeals['stokke-yoyo3']] });
  B.push({ t: 'p', text: `**[Happiest Baby](${site('/brands/happiest-baby', 'happiest-baby')}):** the published Black Friday window ended Nov 29 at 11:59 p.m. PT ("or while supplies last"), and the Cyber Week collection page still carries terms that ended Nov 30. On Dec 5, SNOO was still 30% off on Happiest Baby's sale pages, and the homepage still said "Cyber Week Sale - 30% OFF SNOO & PRE-LOVED SNOO." They haven't published a new end date, so the price is live right now but could go any time. If it's on your list, I wouldn't wait.` });
  B.push({ t: 'deals', items: [postDeals['happiest-baby-snoo']] });
  B.push({ t: 'p', text: `**[Doona](${doonaSaleHref()}):** Doona's US sale collection was still up on Dec 5, with no published end date (Doona says limited time, while stock lasts). Retailers had listed Dec 1 as the last day, but the prices below were still live when I checked.` });
  B.push({ t: 'deals', items: [postDeals['doona-plus'], postDeals['doona-liki-trike-s3']] });
  B.push({ t: 'p', text: `**[Cybex](${cybexHolidayHref()}):** Cybex's official US Black Friday shop sale ended Dec 1, but its Holiday Offers page was still up on Dec 5, with no end date stated. The Callisto G 360 Select was $487.46 (was $649.95), the Gazelle S Select $599.98 (was $799.95), and the Libelle $279.96 (was $349.95). The Callisto G 360 SensorSafe we track was still $699.95.` });
  B.push({ t: 'p', small: true, text: `Prices checked Dec 5, on each brand's own site. [Every deal, with sources →](${site('/black-friday-baby-gear', 'bf-guide')}) · [Full sale calendar →](${site('/sales-calendar', 'calendar')})` });
  B.push({ t: 'h2', text: '⏹️ Wrapped up' });
  B.push({ t: 'p', text: `Ergobaby's US Cyber Week sale ended Dec 4, and the Omni Classic, Embrace, and Omni Deluxe were back at full price when I checked on Dec 5. Bugaboo's official US sale ended Dec 1, and Owlet's promo did too (Dream Sock $299.99, Dream Duo $379.99, and Dream Sight $99.99 were already back to full price). UPPAbaby's Greyson sale and its Cyber Monday James deal are over, and the Vista V3 Greyson was $999.99 on UPPAbaby's site on Dec 5. If you still see a sale price on any of these, treat it as a bonus, not a plan.` });
};

const B: Block[] = [];
// Intro: the longer personal intro for the first two issues, then the short 2-sentence version.
if (POST) {
  pushPostSections();
} else if (issue === 3 && SEND_DATE < STOKKE_SALE_START) {
  B.push({ t: 'p', text: `Hi, it's Jonathan from [BabySaleSeason](${site('/', 'intro')}), issue #3 of the paternity-leave side project I started to help parents catch the real baby-gear deals. **Black Friday is ${bfWhen}, but some of the better brand sales start earlier.** Here are the best prices we're seeing right now, then what's coming this month — including Stokke's holiday sale, Thursday, Nov 19 through Tuesday, Dec 8.` });
} else if (liveBfList.length >= 3) {
  B.push({ t: 'p', text: `Hi, it's Jonathan from [BabySaleSeason](${site('/', 'intro')}). **Black Friday is ${bfWhen}, and several official brand sales are already live** — including Stokke's, through Tuesday, Dec 8, plus UPPAbaby's Greyson sale and Doona's US store sale. Here's which sales have started, then the best prices we're seeing right now.` });
} else if (liveBfList.length === 2) {
  B.push({ t: 'p', text: `Hi, it's Jonathan from [BabySaleSeason](${site('/', 'intro')}). **${liveBfList[0].store} and ${liveBfList[1].store} have started their Black Friday sales**, and Black Friday itself is ${bfWhen}. Here are the best prices we're seeing right now, then what to watch for this week.` });
} else if (liveBfList.length === 1 || stokkeLive) {
  B.push({ t: 'p', text: `Hi, it's Jonathan from [BabySaleSeason](${site('/', 'intro')}). **${(liveBfList[0]?.store ?? 'Stokke')}'s Black Friday and holiday sale is live${stokkeLive ? ' through Tuesday, Dec 8' : ''}**, and Black Friday itself is ${bfWhen}. Here are the best prices we're seeing right now — including new lows on the Tripp Trapp and Clikk — then what to watch for this week.` });
} else if (issue <= 2) {
  B.push({ t: 'p', text: `Hi, I'm Jonathan. I have two little kids (our youngest arrived this July), and every time we needed a big piece of gear I asked the same question: buy it now, or wait for a sale? So I built the thing I wanted: a site that checks prices on the big gear you need before baby arrives (stroller, car seat, crib and the rest) and tells you plainly whether to **buy now or wait**.` });
  B.push({ t: 'p', text: issue === 1
    ? `That's [BabySaleSeason](${site('/', 'intro')}), and this is the first email. If you're expecting and building a registry, once a week or so I'll send what's actually on sale, what's coming up, and what to hold off on. Short, honest, no fake "deals."`
    : `That's [BabySaleSeason](${site('/', 'intro')}), and this is the second email. Thanks for sticking around! Quick confession: nearly every affiliate program I applied to turned me down (Amazon included), so at this point I'm just doing this to help other parents find good deals. Once a week or so I'll send what's actually on sale, what's coming up, and what to hold off on. Short, honest, no fake "deals."` });
} else if (EDITION === 'cyber-monday') {
  B.push({ t: 'p', text: `Hi, it's Jonathan from [BabySaleSeason](${site('/', 'intro')}). It's Cyber Monday, so here's the short version: what's actually on sale in big baby gear today, and what still hasn't budged.` });
} else {
  B.push({ t: 'p', text: `Hi, I'm Jonathan, a dad of two (our youngest arrived in July). I built [BabySaleSeason](${site('/', 'intro')}) to answer one question about premium baby gear: buy now, or wait for a sale? Here's this week's answer.` });
}
if (EDITION === 'black-friday' && !(issue === 3 && SEND_DATE < STOKKE_SALE_START) && !stokkeLive) {
  B.push({ t: 'p', text: `**Black Friday is ${weekday(bfOcc.start)}, ${md_(bfOcc.start)}, and Cyber Monday is ${md_(bfOcc.end)}.** Last year, brand sales started about a week early (around ${md_(bfLast!.start)}) and some ran into December ${src(bfLast!.sources.find((x) => x.url.includes('owletcare'))?.url ?? bfLast!.sources[0].url)}. Here's what's on sale already and what to watch for.` });
}

if (!POST && liveBfList.length) {
  B.push({ t: 'h2', text: '🛍️ Black Friday sales that are live' });
  B.push({ t: 'ul', items: liveBfList.map((s) => {
    const what = s.store === 'Owlet' ? owletListWhat() : s.what;
    return `**[${s.store}](${officialSaleHref(s)}):** ${what}`;
  }) });
  const onelinerBits = liveBfOneliners.map((s) => {
    const label = s.what;
    return s.url ? `[${label}](${officialSaleHref(s)})` : label;
  });
  // Amazon is a retailer event, not a brand sale: mention it with no link and no prices (Associates links stay out of the email).
  if (SEND_DATE >= '2026-11-19' && SEND_DATE <= '2026-11-30') {
    onelinerBits.push("Amazon's Black Friday deals are live");
  }
  if (onelinerBits.length) {
    B.push({ t: 'p', small: true, text: onelinerBits.join('. ') + '.' });
  }
}

const pricesChecked = { t: 'p' as const, small: true, text: `Prices checked ${md_(lastCheckDay)}. They change, so check the store before you buy.` };
const goodPricesHeading = EDITION === 'cyber-monday'
  ? '🔥 Cyber Monday deals'
  : EDITION === 'black-friday' && (stokkeLive || liveBfList.length)
    ? '🔥 Best Black Friday prices right now'
    : (issue === 3 && SEND_DATE < STOKKE_SALE_START) || stokkeLive
      ? '🔥 Good prices right now'
      : '🔥 On sale right now';
if (!POST) {
  B.push({ t: 'h2', text: goodPricesHeading });
  if (topDeals.length) B.push({ t: 'deals', items: topDeals });
  else B.push({ t: 'p', text: 'Nothing clears our bar this week. That happens, and it\'s useful to know.' });
  if (liveAnnounced.length) B.push({ t: 'ul', items: liveAnnounced.map((a) => `**[${a.store}](${announcedLink(a)}):** ${a.what}, through ${md_(a.end)}`) });
  B.push(pricesChecked);
}
B.push({ t: 'button', text: 'See every deal on BabySaleSeason →', href: site('/#good-deals', 'button-all-deals') });

if (!POST && issue === 3 && SEND_DATE < STOKKE_SALE_START) {
  B.push({ t: 'h2', text: "🎄 Stokke's holiday sale starts Nov 19" });
  B.push({ t: 'p', text: `Stokke's holiday sale runs **Thursday, Nov 19 through Tuesday, Dec 8**. The percentages below are what Stokke announced. The sale hasn't started yet, so I don't have sale prices to share — just the prices we track today, so you know where each one stands.` });
  B.push({ t: 'deals', items: stokkeUpcomingDeals });
  // Limas is Stokke's carrier, Yoga is the bouncer (Morgane's Nov 10 email swapped the names; discounts and link IDs stay with the real products).
  B.push({ t: 'p', text: `Also in the sale, per Stokke (we don't track these, so I don't have current prices): Steps high chair up to 20% off, Flexi Bath up to 25%, Snoozi bassinet up to 35%, JetKids up to 25%, Limas carrier up to 30%, and the Yoga bouncer up to 20%.` });
  B.push({ t: 'p', small: true, text: `I'll check prices when it goes live and include them in a later email. [Stokke's sale page →](${stokkeSaleHref()}) · [Our Stokke page →](${site('/brands/stokke', 'stokke-brand')}) · [Black Friday guide →](${site('/black-friday-baby-gear', 'stokke-bf-guide')})` });
} else if (!POST && stokkeLive) {
  const featuredAbove = topDeals.filter((d) => d.slug.startsWith('stokke-'));
  const featuredNames = featuredAbove.map((d) => d.name.replace(/^Stokke /, '')).join(', ').replace(/, ([^,]+)$/, ' and $1');
  const remaining = (['stokke-sleepi-mini', 'stokke-nomi', 'stokke-tripp-trapp', 'stokke-yoyo3', 'stokke-clikk'] as const)
    .filter((slug) => !onTop.has(slug))
    .map((slug) => {
      const p = productViews.find((x) => x.slug === slug);
      if (!p) return null;
      const brandRow = p.rows.find((r) => r.retailer === 'brand' && r.latest);
      const b = brandRow ? { row: brandRow, price: brandRow.latest!.price, store: storeName(p, brandRow) } : freshBest(p);
      if (!b) return null;
      const kind = KIND[p.slug] ?? CATEGORY_KIND[p.category] ?? '';
      const off = p.msrp ? Math.round(((p.msrp.amount - b.price) / p.msrp.amount) * 100) : 0;
      const liveNote = slug === 'stokke-sleepi-mini' && off >= 1 && p.msrp
        ? `currently ${off}% off ${fmtMoney(p.msrp.amount)}, in line with Stokke's announced "up to 10% off" for Sleepi Mini only`
        : slug === 'stokke-nomi' && off >= 1 && p.msrp
          ? `currently ${off}% off ${fmtMoney(p.msrp.amount)}, in line with Stokke's announced "up to 20% off"`
          : slug === 'stokke-nomi'
            ? `currently full list. Stokke announced up to 20% off, but it was not marked down when we checked ${md_(lastCheckDay)}`
            : off >= 1 && p.msrp
              ? `currently ${off}% off ${fmtMoney(p.msrp.amount)}`
              : undefined;
      const note = [kind, liveNote].filter(Boolean).join(' · ');
      return { slug: p.slug, name: p.name, price: b.price, store: b.store, pageHref: site(p.path, `stokke-live-${p.slug}`), storeHref: storeLink(p, b.row), note };
    })
    .filter((d): d is Deal => !!d);
  B.push({ t: 'h2', text: "🎄 Stokke's holiday sale is live" });
  B.push({ t: 'p', text: `Stokke's holiday sale runs **through Tuesday, Dec 8**.${featuredNames ? ` The ${featuredNames} prices above are from this sale.` : ''} Here's where the other items we track stand, plus the rest of the sale.` });
  if (remaining.length) B.push({ t: 'deals', items: remaining });
  // Limas is Stokke's carrier, Yoga is the bouncer (Morgane's Nov 10 email swapped the names; discounts and link IDs stay with the real products).
  B.push({ t: 'p', text: `Also in the sale, per Stokke (we don't track these, so I don't have current prices): Steps high chair up to 20% off, Flexi Bath up to 25%, Snoozi bassinet up to 35%, JetKids up to 25%, Limas carrier up to 30%, and the Yoga bouncer up to 20%.` });
  B.push({ t: 'p', small: true, text: `[Stokke's sale page →](${stokkeSaleHref()}) · [Our Stokke page →](${site('/brands/stokke', 'stokke-brand')}) · [Black Friday guide →](${site('/black-friday-baby-gear', 'stokke-bf-guide')})` });
}

if (EDITION === 'weekly') {
  B.push({ t: 'h2', text: '⏳ Buy now or wait for Black Friday?' });
  B.push({ t: 'p', text: `**Black Friday ${md_(bfOcc.start)} · Cyber Monday ${md_(bfOcc.end)}.** Last year, brand sales started about a week early (around ${md_(bfLast!.start)}) ${src(bfLast!.sources.find((x) => x.url.includes('owletcare'))?.url ?? bfLast!.sources[0].url)}. If baby is due before then, get the car seat now: you need it to bring baby home. Otherwise, these are full price today, with Black Friday ${bfWhen}, and worth holding off on:` });
  B.push({ t: 'deals', items: waitDeals });
  B.push({ t: 'p', small: true, text: `[Last year's Black Friday prices, with sources →](${site('/black-friday-baby-gear', 'bf-guide')}) · [Full sale calendar →](${site('/sales-calendar', 'calendar')})` });
} else if (EDITION === 'black-friday' && waitDeals.length) {
  // If Owlet's official sale is in the live section, don't also list its products at stale full prices.
  const owletLive = liveBfList.some((s) => s.store === 'Owlet');
  const watchItems = owletLive ? waitDeals.filter((d) => !d.slug.startsWith('owlet-')) : waitDeals;
  B.push({ t: 'h2', text: '👀 Still full price' });
  B.push({ t: 'p', text: `Still full price as of ${md_(lastCheckDay)}, even with sales going on. ${watchItems.length === 1 ? "This one" : "Each"} had a real deal last Black Friday. (Due soon? Get the car seat now. You need it to bring baby home.)` });
  if (watchItems.length) B.push({ t: 'deals', items: watchItems });
  B.push({ t: 'p', small: true, text: `[Last year's Black Friday deals and today's prices to beat →](${site('/black-friday-baby-gear', 'bf-guide')}) · [Full sale calendar →](${site('/sales-calendar', 'calendar')})` });
} else if (EDITION === 'cyber-monday' && waitDeals.length) {
  B.push({ t: 'h2', text: '🤷 Still full price' });
  B.push({ t: 'p', text: `These had deals last Black Friday but were still full price when I checked on ${md_(lastCheckDay)}. If one's on your registry, the completion discount below may be your best way to get money off.` });
  B.push({ t: 'deals', items: waitDeals });
  B.push({ t: 'p', small: true, text: `[Every product's price today, and what it went for last year →](${site('/black-friday-baby-gear', 'bf-guide')})` });
}

if (issue === 3) {
  B.push({ t: 'h2', text: '🎁 First-holiday and birthday gifts' });
  B.push({ t: 'p', text: `Also new on the site: a [first-holiday and birthday gift guide](${site('/first-holiday-birthday-gifts', 'step2-gift-guide')}), with Step2 climbers, wagons and kitchens that grow with your kid.` });
}

const pushPlan = () => {
  B.push({ t: 'h2', text: '🗓️ Plan it by your due date' });
  B.push({ t: 'p', text: `Enter your due date at **[babysaleseason.com/plan](${site('/plan', 'plan')})** and get a 6-step timeline: what to buy when, and which sales land in each window. No account needed.` });
};
const pushRegistry = () => {
  B.push({ t: 'h2', text: '💡 Registry completion discounts' });
  B.push({ t: 'p', text: EDITION === 'cyber-monday' || POST
    ? 'Missed a deal, or your stroller never went on sale? Once your registry is set up, most stores give you a discount on whatever is left before baby arrives, and it works on brands that rarely discount (hi, UPPAbaby):'
    : 'Once your registry is set up, most stores give you a discount on whatever is left before baby arrives. It\'s often the best deal on brands that rarely discount (hi, UPPAbaby):' });
  // From data/sale-events.json "registry-completion-discounts" (Amazon/Target/Babylist help pages), reworded for due dates.
  const REG_LINE: Record<string, string> = {
    Amazon: '15% off eligible items left on your registry for Prime members (up to $300 off), from 60 days before your due date.',
    Target: '15% Target Circle offer, from 8 weeks before your due date.',
    Babylist: '15% off items bought in the Babylist Shop (up to $600 off), from 60 days before your due date.',
  };
  B.push({ t: 'ul', items: reg.details!.map((d) => `**${d.who}:** ${REG_LINE[d.who] ?? d.what.split(/(?<=\.) /)[0]}`) });
  B.push({ t: 'p', text: `Each needs the registry open 14 to 30 days first, so it pays to start early. [Rules, windows and how to start a registry →](${site('/registry-completion-discounts', 'registry')})` });
};
if (EDITION === 'cyber-monday' || POST) { pushRegistry(); pushPlan(); } else { pushPlan(); pushRegistry(); }

B.push({ t: 'hr' });
B.push({ t: 'p', text: 'Not sure which stroller, car seat or crib to get, or when to buy it? Just hit reply. It comes straight to me, and I read every one. And if this was useful, forward it to a friend who\'s expecting.' });
B.push({ t: 'p', text: 'Jonathan · BabySaleSeason' });
B.push({ t: 'hr' });
B.push({ t: 'p', small: true, text: `Some links are affiliate links, and I may earn a small commission at no cost to you. It never affects my picks. [How our verdicts work](${site('/about#verdicts', 'footer-verdicts')}) · [Disclosure](${site('/disclosure', 'footer-disclosure')})` });
B.push({ t: 'raw', md: `*You're getting this because you signed up at babysaleseason.com. [Unsubscribe](*|UNSUB|*) · [Update your preferences](*|UPDATE_PROFILE|*)*\n*|LIST:ADDRESSLINE|*`, html: '' });

const issueLine = [`Issue #${issue}`, EDITION_LABEL[EDITION], sendDateLong].filter(Boolean).join(' · ');
// The site signup form still uses SITE.newsletterName ("...and what to wait for").
// On a live Black Friday issue, the email H1 should say the sales are on, not that you should wait.
const headline = POST
  ? 'Baby gear sales still going after Cyber Monday'
  : EDITION === 'black-friday' && (stokkeLive || liveBfList.length)
  ? 'Black Friday baby gear sales are live'
  : SITE.newsletterName;

// ---------- markdown ----------
const dealMd = (d: Deal) => `- **[${d.name}](${d.pageHref})**: **${fmtMoney(d.price)}** at [${d.store}](${d.storeHref})${d.note ? ` · ${d.note}` : ''}`;
const mdBody = B.map((b) => {
  switch (b.t) {
    case 'h2': return `## ${b.text}`;
    case 'p': return b.small ? `*${b.text}*` : b.text;
    case 'ul': return b.items.map((i) => `- ${i}`).join('\n');
    case 'deals': return b.items.map(dealMd).join('\n');
    case 'button': return `**[${b.text}](${b.href})**`;
    case 'hr': return '---';
    case 'raw': return b.md;
  }
}).join('\n\n');
const md = `---
title: "${headline}: Issue #${issue}"
subject: "${subject}"
preview: "${preview}"
send_date: ${SEND_DATE}
${EDITION === 'weekly' ? '' : `edition: ${EDITION}\n`}prices_checked: ${lastCheck}
status: draft
---

# ${headline}
*${issueLine}*

${mdBody}
`;

// ---------- HTML (Mailchimp "code your own"; inline styles, Gmail/dark-mode friendly) ----------
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const C = { ink: '#1f2a37', muted: '#5b6675', accent: '#2f6f5e', bg: '#f6f3ee', card: '#ffffff', line: '#e6e0d6', deal: '#f3f8f6', price: '#1d5a4a' };
const FONT = 'font-family:Helvetica,Arial,sans-serif;';
function inline(s: string, linkColor = C.accent) {
  const links: string[] = [];
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, h) => { links.push(`<a class="lnk" href="${h}"${isSponsoredHref(h) ? ' rel="sponsored nofollow noopener"' : ''} style="color:${linkColor};text-decoration:underline;">${t}</a>`); return `\u0000${links.length - 1}\u0000`; });
  s = esc(s).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => links[Number(i)].replace(/>([^<]*)</, (m, t) => '>' + t.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>') + '<'));
}
const pH = (t: string, small = false) => `<p class="${small ? 'muted' : 'ink'}" style="margin:0 0 14px;${FONT}font-size:${small ? 13 : 16}px;line-height:1.55;color:${small ? C.muted : C.ink};">${inline(t)}</p>`;
// Unique per-row ids so Gmail iOS doesn't treat successive deal cards (or earlier test
// sends) as repeated quoted content and hide them behind a "..." trim marker.
const dealRow = (d: Deal) => `<tr><td class="deal" id="deal-${esc(d.slug)}" style="padding:12px 14px;background:${C.deal};border:1px solid ${C.line};border-radius:8px;" bgcolor="${C.deal}">
<p class="ink" style="margin:0;${FONT}font-size:16px;line-height:1.4;color:${C.ink};"><a class="lnk" href="${d.pageHref}" style="color:${C.ink};text-decoration:none;font-weight:bold;">${esc(d.name)}</a>: <strong class="price" style="color:${C.price};">${fmtMoney(d.price)}</strong> at <a class="lnk" href="${d.storeHref}"${isSponsoredHref(d.storeHref) ? ' rel="sponsored nofollow noopener"' : ''} style="color:${C.accent};text-decoration:underline;">${esc(d.store)}</a></p>
${d.note ? `<p class="muted" style="margin:2px 0 0;${FONT}font-size:13px;line-height:1.4;color:${C.muted};">${esc(d.note)}</p>` : ''}
</td></tr><tr><td height="8" id="gap-${esc(d.slug)}" style="font-size:0;line-height:0;">&nbsp;</td></tr>`;
const renderBlock = (b: Block): string => {
  switch (b.t) {
    case 'h2': return `<h2 class="ink" style="margin:28px 0 12px;${FONT}font-size:19px;line-height:1.3;color:${C.ink};">${inline(b.text)}</h2>`;
    case 'p': return pH(b.text, b.small);
    case 'ul': return `<ul style="margin:0 0 14px;padding-left:20px;">${b.items.map((i) => `<li class="ink" style="margin:0 0 8px;${FONT}font-size:15px;line-height:1.5;color:${C.ink};">${inline(i)}</li>`).join('')}</ul>`;
    case 'deals': return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 8px;">${b.items.map(dealRow).join('\n')}</table>`;
    case 'button': return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 8px;"><tr><td class="btn" bgcolor="${C.accent}" style="background:${C.accent};border-radius:999px;"><a href="${b.href}" style="display:inline-block;padding:12px 22px;${FONT}font-size:15px;font-weight:bold;color:#ffffff;text-decoration:none;border-radius:999px;">${esc(b.text)}</a></td></tr></table>`;
    case 'hr': return `<hr style="border:0;border-top:1px solid ${C.line};margin:24px 0;">`;
    case 'raw': return `<p class="muted" style="margin:0 0 6px;${FONT}font-size:12px;line-height:1.5;color:${C.muted};">You're getting this because you signed up at babysaleseason.com. <a class="lnk" href="*|UNSUB|*" style="color:${C.muted};">Unsubscribe</a> · <a class="lnk" href="*|UPDATE_PROFILE|*" style="color:${C.muted};">Update your preferences</a></p><p class="muted" style="margin:0;${FONT}font-size:12px;line-height:1.5;color:${C.muted};">*|HTML:LIST_ADDRESS_HTML|*</p>`;
  }
};
// Keep each heading with the blocks that belong to it in one table. Gmail iOS often
// trims at a heading/table boundary when the following cards look like earlier emails.
const htmlParts: string[] = [];
for (let i = 0; i < B.length; ) {
  const b = B[i];
  if (b.t === 'h2') {
    const start = i;
    i += 1;
    while (i < B.length && B[i].t !== 'h2' && B[i].t !== 'hr' && B[i].t !== 'raw') i += 1;
    const group = B.slice(start, i);
    const rows = group.map((block) => {
      if (block.t === 'h2') {
        return `<tr><td style="padding:28px 0 12px;"><h2 class="ink" style="margin:0;${FONT}font-size:19px;line-height:1.3;color:${C.ink};">${inline(block.text)}</h2><!-- ${CAMPAIGN}-sec --></td></tr>`;
      }
      if (block.t === 'deals') return block.items.map(dealRow).join('\n');
      return `<tr><td>${renderBlock(block)}</td></tr>`;
    }).join('\n');
    htmlParts.push(`<table role="presentation" class="sec" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 8px;">${rows}</table>`);
    continue;
  }
  htmlParts.push(renderBlock(b)!);
  i += 1;
}
const html = htmlParts.join('\n');

const doc = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>*|MC:SUBJECT|*</title>
<style>
  :root { color-scheme: light dark; supported-color-schemes: light dark; }
  @media (prefers-color-scheme: dark) {
    .bg { background:#14181c !important; }
    .card { background:#1e242a !important; border-color:#333b44 !important; }
    .deal { background:#1a2b27 !important; border-color:#2f4a43 !important; }
    .ink, .ink a, .deal a { color:#ece9e4 !important; }
    .muted, .muted a { color:#a7b0ba !important; }
    .price { color:#8fd3bd !important; }
    a.lnk { color:#8fd3bd !important; }
  }
  [data-ogsc] .ink { color:#ece9e4 !important; } [data-ogsc] .price { color:#8fd3bd !important; }
  @media only screen and (max-width:480px) { .card { padding:20px 16px 14px !important; } }
</style>
</head>
<body class="bg" style="margin:0;padding:0;background:${C.bg};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(preview)}&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<!-- ${CAMPAIGN} ${SEND_DATE} ${lastCheckDay} -->
<table role="presentation" class="bg" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.bg}" style="background:${C.bg};">
<tr><td align="center" style="padding:20px 10px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;">
<tr><td style="padding:0 8px 12px;${FONT}font-size:14px;font-weight:bold;"><a href="${site('/', 'header')}" style="color:${C.accent};text-decoration:none;">BabySaleSeason</a></td>
<td align="right" style="padding:0 8px 12px;${FONT}font-size:12px;"><a class="lnk" href="*|ARCHIVE|*" style="color:${C.muted};">View in browser</a></td></tr>
<tr><td colspan="2" class="card" bgcolor="${C.card}" style="background:${C.card};border:1px solid ${C.line};border-radius:10px;padding:26px 26px 18px;">
<h1 class="ink" style="margin:0 0 4px;${FONT}font-size:24px;line-height:1.25;color:${C.ink};">${esc(headline)}</h1>
<p class="muted" style="margin:0 0 18px;${FONT}font-size:13px;color:${C.muted};">${esc(issueLine)}</p>
${html}
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>
`;

for (const href of [...doc.matchAll(/href="([^"]+)"/g)].map((m) => m[1])) {
  let decoded = href;
  try { decoded = decodeURIComponent(href.replace(/\+/g, ' ')); } catch { /* leave as-is */ }
  if (/anrdoezrs\.net|awin1\.com/i.test(decoded) && /nanit\.com/i.test(decoded)) {
    throw new Error('CJ-wrapped Nanit link found in the email HTML; email promos are not approved');
  }
}
if (/\bNanit\b|nanit\.com/i.test(doc) || /\bNanit\b|nanit\.com/i.test(md)) {
  throw new Error('Nanit must stay out of the email; email promos are not approved');
}
if (/babysaleseaso-20|href="[^"]*amzn\.|href="[^"]*amazon\.[^"]*[?&](tag|ascsubtag|linkCode)=/i.test(doc) || /\bto=https?%3A%2F%2F(www\.)?amazon\.[^"&]*(%3F|%26)(tag|ascsubtag)%3D/i.test(doc)) {
  throw new Error('Tagged Amazon link found in the email HTML');
}

fs.mkdirSync('content/newsletter', { recursive: true });
const base = `content/newsletter/issue-${String(issue).padStart(3, '0')}`;
fs.writeFileSync(base + '.md', md);
fs.writeFileSync(base + '.html', doc);
console.log('wrote', base + '.md', base + '.html');
console.log('subject:', subject);
console.log('preview:', preview);
if (skippedStale.length) console.log('skipped (deal price not refreshed in the last', FRESH_DAYS, 'days or no longer lowest):', skippedStale.map((p) => `${p.slug} ${fmtMoney(p.best!.price)} ${p.best!.retailer} ${p.best!.date}`).join(', '));
