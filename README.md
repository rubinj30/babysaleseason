# BabySaleSeason (v1)

Shows new parents when premium baby gear goes on sale and whether today's price is a good one.
Astro 5 (fully static) + Tailwind 4, hosted on Cloudflare Pages. Data lives in JSON and JSONL in `/data`.

Live: https://babysaleseason.com (also https://babysaleseason.pages.dev; www redirects to the apex via a zone Redirect Rule)

## Run it
```bash
npm install                # Node 24+ (LTS; see .nvmrc)
npm run build              # astro build -> dist/, plus dist/_worker.js + dist/_routes.json for /api/*
npm run preview            # wrangler pages dev on http://127.0.0.1:8788 (same runtime as production)
npm run dev                # Astro dev server (pages only; /api/subscribe needs `npm run preview`)
npm run check && npm test  # type checks + unit tests (signup, worker handler, plan timeline)
```

## Data (`/data`)
| File | What it holds |
|---|---|
| `products.json` | 62 products: brand, category, MSRP (with source), retailer URLs, notes |
| `price-snapshots.jsonl` | Append-only, dated price readings. **Never edit by hand, never backfill.** |
| `sale-events.json` | Sale calendar. Every date has a source link. Unannounced dates say "typically <month>" with a source. |
| `brands.json` | When each brand has gone on sale before (with sources) |
| `known-sale-prices.json` | Sourced past sale prices (e.g. Black Friday 2025), used by the verdict |
| `retailers.json` | Retailer names and whether we can collect prices from them |
| `product-images.json` | One product photo per product: the source image URL and the page it came from (brand site, or an authorized retailer if the brand has none) |

## Refresh prices
```bash
npm run refresh                          # all products, brand + Albee Baby + MacroBaby
npm run refresh -- --only=uppababy-vista-v3 --dry
node scripts/derive-msrp.mjs             # fill missing MSRPs from brand-site list prices
npm run build                            # rebuild the pages with the new data
```
The refresher reads only public product pages. It respects robots.txt, waits 2.5 s between requests to the same site, and identifies itself with a bot user agent. It only uses prices from structured data (schema.org JSON-LD and product meta tags). If it can't find a price, it records nothing. Shopify stores whose product HTML answers 403 (Albee Baby and Ergobaby put it behind a Cloudflare JS challenge for non-browser clients around Oct 23, 2026) fall back to the store's public Ajax product JSON (`/products/<handle>.js`, allowed by their robots.txt), recorded with `method: "shopify-ajax"`. Readings older than 3 days (`STALE_AFTER_DAYS` in `src/lib/data.ts`) are never used as the current/best price, in Product structured data or as deals; they stay in the retailer table marked as not re-verified. **It does not collect Amazon or Target prices.** Amazon needs the Product Advertising API (requires Associates approval). Target needs an approved data source.
To schedule it: run `npm run refresh && npm run build` daily (e.g. GitHub Actions cron), then commit `data/price-snapshots.jsonl` and redeploy.

## Product photos (do this for every new product)
Each product shows one photo: a square thumbnail on product cards and a larger photo on its product page. When you add a product to `products.json`, add its photo the same day:
1. Find one plain product shot (on white or a light background, no lifestyle/scene shots or text callouts) on the **brand's own site**. Only if the brand has none, use an authorized retailer's own image (set `"retailer"` to its `retailers.json` key). **Never use Amazon-hosted images** (`m.media-amazon.com` etc.); the script refuses them.
2. Add an entry under `images` in `data/product-images.json`: `"<slug>": { "image": "<image URL>", "page": "<page it's shown on>", "addedOn": "YYYY-MM-DD" }` (optional `"crop": { "top": 0, "height": 0.3 }`, as fractions of the source image, for multi-view images).
3. Run `node scripts/product-images.mjs --only=<slug>` (`--force` re-downloads). It downloads the image once (cached in `.image-cache/`, not committed), trims it, centers it on white and writes `public/images/products/<slug>.webp` (480 px), `<slug>-thumb.webp` (144 px) and `<slug>-720.webp` (720 px, picked by srcset on high-DPI phones). Commit all three files and the JSON entry. Check that they are small: a few KB to about 25 KB each.
4. `npm run build`. A product without an entry or files just shows a soft tile with the brand's initials, so a missing photo never breaks a page. The script prints the products still missing one.
Pages link photos as `<file>?v=<content hash>` (`src/lib/data.ts`); the embedded worker serves a URL with the current hash with `Cache-Control: immutable` (1 year) and every file with an ETag (304s), so a changed photo gets a new URL automatically.
If a brand changes a product's look (new colorway, new version), replace the entry and rerun with `--force`.

## Plan my baby gear (`/plan`)
- Enter a due month (or exact date) or the baby's birthday and get 6 steps, each with a buy window, the sales from `data/sale-events.json` inside that window, and 2–3 catalog picks with today's verdict. Confirmed dates are marked "Confirmed". Repeats of past events are marked "Expected" with the dates they're based on.
- Steps, windows, copy and AAP/NHTSA sources: `src/config/plan.ts`. Math: `src/lib/plan-core.ts` (pure, runs in the browser). Build-time JSON: `src/lib/plan-data.ts`, embedded in the page. No accounts, no server calls; the choice is kept in `localStorage` (`bss-plan`) only.
- "Get these reminders by email" links to `/newsletter?due=YYYY-MM&stage=…`, which pre-fills the optional signup fields.

## Verdicts
`src/lib/verdict.ts` is the single source of truth. The same text is shown on every product page under "How we decide".

## Affiliates
All tags live in `src/config/affiliates.ts`. They are placeholders (`TODO_...`) today. Links still work but earn nothing. After joining a program, fill in the tag, then update `src/pages/disclosure.astro`.

## Newsletter
- Signup form → `POST /api/subscribe` (Cloudflare Worker, `worker/index.ts`) → `src/lib/subscribe-core.ts` → Mailchimp Marketing API: `PUT /3.0/lists/{list}/members/{md5(email)}` with `status_if_new: "pending"` (double opt-in), then tags the member `website` (and `src-<form>`). The datacenter comes from the key suffix (e.g. `-us20`).
- Already-subscribed addresses get "You're already on the list". People who unsubscribed earlier get a fresh confirmation email. Invalid or fake addresses and compliance-blocked ones get a clear message.
- **Without `MAILCHIMP_API_KEY` and `MAILCHIMP_LIST_ID`**, nothing is stored. Visitors see "Signups open very soon…" (HTTP 503 / redirect to `/newsletter?error=unavailable`).
- Production (Pages project `babysaleseason`): `MAILCHIMP_API_KEY` is an encrypted secret and `MAILCHIMP_LIST_ID` (`1d93ecc0ac`, audience "Baby Sale Season") is a plain variable. Change them with `npx wrangler pages secret put MAILCHIMP_API_KEY --project-name babysaleseason` or in the dashboard, then redeploy. Locally: copy `.dev.vars.example` to `.dev.vars` (never commit it, or `.mailchimp.env`).
- Optional due date / baby's birthday on every signup form (collapsed by default). It's saved to Mailchimp merge fields **DUEDATE** (date: the exact date, or the 1st of the month if only a month was picked) and **BABYSTAGE** (`expecting` / `born`). It's only sent when filled in, out-of-range values are ignored, and if Mailchimp rejects the fields the signup is retried without them. Logic: `normalizeBaby()` in `src/lib/subscribe-core.ts`.
- Draft an issue from the current data: `npm run newsletter -- --issue=2` → `content/newsletter/issue-002.md`. Edit the `<!-- EDIT -->` parts before sending.

## Screenshots
`npm run preview` in one shell, then `npm run screenshots` → `screenshots/` (`BASE_URL=https://babysaleseason.pages.dev SHOTS_DIR=screenshots/live` for the live site).

## Deploy (Cloudflare Pages, project `babysaleseason`)
```bash
npx wrangler login     # once (or set CLOUDFLARE_API_TOKEN + CLOUDFLARE_ACCOUNT_ID)
SITE_URL=https://babysaleseason.com npm run deploy
```
**Default deploy path (agents/routines, incl. the nightly price refresh): `npm run deploy`** with `CLOUDFLARE_API_TOKEN` in the environment (a custom token with Account > Cloudflare Pages > Edit; never print, log or commit it) and `CLOUDFLARE_ACCOUNT_ID=43bb1fa24b0724245b187b21603e8fc0` (not secret). Run `npm run build`, `npm test`, `npm run check` and `npm run seo:check` first. Bindings (D1 `CLICKS_DB`, `MAILCHIMP_*`) live on the Pages project, so they carry over. Verify live afterwards (/, a product page, a `/go` link returns 302, `/e` and `/api/subscribe` respond, an image returns 200). First wrangler production deploy: 2026-11-18, deployment c5d771d4. **Only if wrangler fails** (token missing/expired, API outage), fall back to the MCP embedded path below. It is capped at 4 MiB and had ~38 KB headroom.
`npm run deploy` = `npm run build && wrangler pages deploy --project-name babysaleseason --branch main`.
- `SITE_URL` (build time): canonical URLs, sitemap and robots.txt. Use the custom domain once one is attached. Default: https://babysaleseason.com.
- `MAILCHIMP_API_KEY` (Pages secret) + `MAILCHIMP_LIST_ID` (Pages variable), runtime: enable real signups. Optional `MAILCHIMP_TAG` (default `website`).
- Daily refresh + deploy: `.github/workflows/daily-refresh.yml` (inactive until the secrets, variable and schedule described in the file are set).
- Preview deployments: `npx wrangler pages deploy --project-name babysaleseason --branch <name>` (any branch except `main`) gives `https://<name>.babysaleseason.pages.dev`. Preview has no Mailchimp vars, so signups show the fallback.
- `scripts/make-embedded-worker.mjs` (set `BRANCH=<name>` for a preview) is a fallback used for deploys through the Cloudflare API connector (it packs all pages into the Worker as gzip+Z85 so the execute payload stays under the 4 MiB request limit). Use `npm run deploy` first; use this only if wrangler fails. Its uploaded assets replace the embedded ones. Run it with `node scripts/make-embedded-worker.mjs`, then pass `.deploy/payload-embedded.js` as the code to the Cloudflare MCP `execute` tool.

## TODO (owner)
Affiliate tags (Amazon done; Target and others pending), legal review of Privacy/Disclosure, Mailchimp audience settings (see below), custom domain, analytics (none installed).
