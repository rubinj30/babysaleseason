# Outbound click tracking (/go)

Cloudflare Web Analytics counts page views but not outbound link clicks. **Every commerce link**, including
Amazon (product pages, searches, the baby registry, and Amazon help/citation links) and Babylist, Target, and
Walmart registry, help, and other citation links, goes through our own
redirect so clicks are counted in D1:
```
/go?to=<encoded destination URL>&s=<store>&id=<product slug or event id>&p=<source page>
```
Amazon Associates declined the application on Nov 9, 2026 and closed `babysaleseaso-20`, so no tag is added
anywhere. `/go` destinations for Amazon are untagged, and the worker also strips Associates params from
legacy Amazon links (old pages, sent newsletters).

`worker/go.ts` handles it (wired into `worker/index.ts` and the embedded worker built by `scripts/make-embedded-worker.mjs`):

1. **Validates** `to`: must be `https://`, no username/password, no odd port, and the host must be (a subdomain of)
   a domain in `src/config/outbound.ts` (retailers, brand sites, affiliate-network click hosts). Anything else gets
   **400** and no redirect, so `/go` is not an open redirect. HEAD redirects but isn't counted; POST is refused.
2. **Records one anonymous click**: timestamp, store, product slug, source page, destination host, country (from
   Cloudflare's `cf.country`), referrer **host only**, and device class (`desktop` / `mobile` / `tablet` / `bot` /
   `unknown`, derived in memory from the user agent). **Not stored:** IP address, full user agent, cookies, full referrer
   URL, query strings of the referrer. No cookies are set.
3. **302** to the destination (Amazon URLs with Associates params stripped first). Response headers:
   `cache-control: no-store`, `x-robots-tag: noindex, nofollow`.

Logging never blocks or breaks the redirect: with no bindings, or if a write fails, the visitor is still redirected.
`robots.txt` has `Disallow: /go` for every user agent, and the links keep `rel="sponsored nofollow noopener"`.
Citation/source links for Amazon, Babylist, Target, and Walmart are routed through `/go` so those clicks are counted, still untagged, and they keep `rel="noopener"` (not sponsored). Other citation/source links stay direct.

## Where clicks are stored

Bindings on the Pages project `babysaleseason` (account `43bb1fa24b0724245b187b21603e8fc0`), set through the API
(`deployment_configs`) and mirrored in `wrangler.toml`:

| Binding | Type | Name / id | Used for |
|---|---|---|---|
| `CLICKS_DB` | D1 | `babysaleseason-clicks` (`bfae9cf0-c5e1-42e9-9a2e-2cb878b891b9`), production only | **Primary for reporting**: one row per click in table `clicks`. Queryable through the Cloudflare connector. |
| `CLICKS` | Workers Analytics Engine | dataset `babysaleseason_clicks` | **Not active yet.** Optional second copy for long-term analytics. |

**Analytics Engine status (2026-10-23):** the code supports it, but Analytics Engine isn't enabled on this Cloudflare
account. Deploying with the `CLICKS` binding failed ("You need to enable Analytics Engine"), so the binding was removed
and clicks currently go to D1 only. To turn it on: open
https://dash.cloudflare.com/43bb1fa24b0724245b187b21603e8fc0/workers/analytics-engine and enable it, add the binding
back (Pages project → Settings → Bindings → Analytics Engine, `CLICKS` → `babysaleseason_clicks`, or PATCH
`deployment_configs.production.analytics_engine_datasets`), uncomment it in `wrangler.toml`, and redeploy. No code
change is needed.

D1 is the store you should report from anyway: the Analytics Engine SQL API (`/accounts/<id>/analytics_engine/sql`) returned **HTTP 403** for the
Cloudflare connector even though it holds Account Analytics Read (tested 2026-10-23), so the connector can't read AE.
D1 is readable through the connector. To query AE yourself, create an API token with *Account Analytics: Read* in the
dashboard and use the SQL API (example below).

D1 table:

```sql
CREATE TABLE clicks (ts TEXT NOT NULL, day TEXT NOT NULL, store TEXT NOT NULL, product TEXT NOT NULL DEFAULT '',
  page TEXT NOT NULL DEFAULT '', host TEXT NOT NULL, country TEXT NOT NULL DEFAULT '', ref TEXT NOT NULL DEFAULT '',
  device TEXT NOT NULL DEFAULT '');
CREATE INDEX clicks_day ON clicks(day);
```

`ts` and `day` are **UTC** (`day` = `YYYY-MM-DD`). Analytics Engine blobs: `blob1` store, `blob2` product, `blob3` page,
`blob4` destination host, `blob5` country, `blob6` referrer host, `blob7` device; `double1` = 1; `index1` = store.

`store` values in new /go visits include `amazon`, `step2` (Step2 via Awin), `stokke` (Stokke via CJ), `brand` (other brand websites; see `host`), `albee`, `macrobaby`,
`target`, `walmart`, `babylist`, `nordstrom`, `buybuybaby`, and `sovrn` (Sovrn Commerce manual links). `id` is the product slug, sale-event id, `registry`,
a help-article slug (`help-<id>`), or a short path slug for other citation pages.

## How to see click counts

### Through the Cloudflare connector (agents)

`execute` tool, `account_id` `43bb1fa24b0724245b187b21603e8fc0`:

```js
async () => {
  const db = 'bfae9cf0-c5e1-42e9-9a2e-2cb878b891b9';
  const sql = `SELECT store, product, page, COUNT(*) AS clicks FROM clicks
               WHERE day = ? AND device != 'bot' GROUP BY store, product, page ORDER BY clicks DESC`;
  const r = await cloudflare.request({ method: 'POST', path: `/accounts/${accountId}/d1/database/${db}/query`,
    body: { sql, params: [new Date().toISOString().slice(0, 10)] } });
  return r.result[0].results;
}
```

Other useful queries (same call, change `sql`/`params`):

```sql
-- last 7 days by store
SELECT store, COUNT(*) AS clicks FROM clicks WHERE day >= date('now','-6 days') AND device != 'bot' GROUP BY store ORDER BY clicks DESC;
-- top products last 30 days
SELECT product, COUNT(*) AS clicks FROM clicks WHERE day >= date('now','-29 days') AND device != 'bot' AND product != '' GROUP BY product ORDER BY clicks DESC LIMIT 20;
-- which brand sites
SELECT host, COUNT(*) FROM clicks WHERE store = 'brand' GROUP BY host ORDER BY 2 DESC;
-- by day
SELECT day, COUNT(*) FROM clicks WHERE device != 'bot' GROUP BY day ORDER BY day DESC LIMIT 30;
```

### In the Cloudflare dashboard (owner)

Workers & Pages → D1 → `babysaleseason-clicks` → Console, and paste any query above.

### Analytics Engine (needs your own API token)

```bash
curl -s "https://api.cloudflare.com/client/v4/accounts/43bb1fa24b0724245b187b21603e8fc0/analytics_engine/sql" \
  -H "Authorization: Bearer $CF_ANALYTICS_TOKEN" \
  --data "SELECT blob1 AS store, blob2 AS product, blob3 AS page, SUM(_sample_interval) AS clicks
          FROM babysaleseason_clicks WHERE timestamp > NOW() - INTERVAL '1' DAY AND blob7 != 'bot'
          GROUP BY store, product, page ORDER BY clicks DESC"
```

## Navigation preview (`?nav_preview=new`)

The proposed nav (see `docs/nav-preview.md`) does not rewrite `/go` links and does not copy `nav_preview` into `to=`. A click from a preview page is stored like any other click: referrer **host only**, no experiment exposure, no preview column. PostHog's `retailer_clicked` event, when analytics is on, records the page path, retailer, and product slug for that same click without the destination URL or other query params.

Preview pageviews are already absent from Cloudflare Web Analytics (the beacon does not load). `/go` rows in D1 are not labeled, on purpose. To exclude them later, filter Cloudflare request logs for `GET /go` whose `Referer` contains `nav_preview=new`.

## Housekeeping

- Bot clicks (`device = 'bot'`, which includes curl) are recorded but should be filtered out of reports.
- Clicks made by us while testing are tagged `p=/_test` (see the verification log below) and can be excluded with `page != '/_test'`.
- D1 free tier is plenty (100k writes/day). To prune: `DELETE FROM clicks WHERE day < date('now','-400 days')`.
- Adding a store: add its domain to `src/config/outbound.ts` (the go test fails if a products.json URL isn't allowed).

## Affiliate sub-IDs

Amazon needs none (we are not in Associates; destinations stay untagged). For other programs, set `template` (or `param`) in `src/config/affiliates.ts`;
`{subid}` is filled with the product slug and/or page (`subId: 'product' | 'page' | 'product-page'`) at build time,
so network reports show which product/page earned the sale. Network limits are enforced in code: CJ `sid` max 64 chars with `.` sent as `%2E`
(`encodeDots`), Awin `clickref` max 50 (`maxSubId`). On a product's own page the page part drops the repeated slug
(`stokke-clikk.high-chairs`, not `...high-chairs_stokke-clikk`). `scripts/tests/affiliate-wrap.test.ts` fails the build if any
Stokke, Nanit or Step2 commerce link bypasses its CJ/Awin wrap (editorial citation links to the brand site stay direct, not sponsored). Add the network's click host to
`NETWORK_HOSTS` in `src/config/outbound.ts` if it isn't there yet.

## Sovrn Commerce

Added Dec 28, 2026. Account: hello@babysaleseason.com. Manual links only; do not add Sovrn's site-wide JavaScript, so existing Stokke, Nanit and Step2 links stay unchanged. The only Sovrn link is for the Cybex Callisto G 360's Cybex-brand-site store link (`PRODUCT_LINK_OVERRIDES` in `src/config/affiliates.ts`). It still goes through `/go`, with `s=sovrn`. Awaiting the first real visitor click, then Sovrn's site review; clicks before approval earn nothing. Do not click the Sovrn link for testing.

# Newsletter signup funnel (`signup_events`)

Same D1 database (`babysaleseason-clicks`, binding `CLICKS_DB`), table **`signup_events`**, one row per event.
Code: `worker/signup-events.ts`, `worker/index.ts` (`/api/subscribe`), `src/components/NewsletterForm.astro`.
Schema: `migrations/0002_signup_events.sql` (the API deploy path doesn't run migrations; it was applied once through
the Cloudflare connector's D1 query endpoint on 2026-10-24).

| Column | Meaning |
|---|---|
| `ts` | UTC ISO timestamp |
| `day` | UTC date `YYYY-MM-DD` |
| `event` | `view` (form scrolled into view, once per form per page load), `focus` (first focus in the form, once per form per page load), `submit` (submit pressed, JS form), `success` / `error` (server-side, after the Mailchimp result) |
| `error_code` | `error` rows only: `invalid` (bad email, rejected before Mailchimp), `unavailable` (Mailchimp not configured), `blocked` (unsubscribed/compliance), `error` (Mailchimp/network failure) |
| `page` | path of the page the form is on: `/`, `/sales-calendar`, `/newsletter`, `/car-seats/nuna-pipa`, ... (`/_test` = our tests) |
| `form_id` | form placement (the form's `source`, slugified): `home`, `calendar`, `newsletter-page`, `black-friday`, `product-<slug>`, `brand-<slug>`, ... |
| `referrer_host` | host of the referring page only (usually our own host, since the form is on our pages) |
| `device` | `desktop` / `mobile` / `tablet` / `bot` / `unknown`, same `deviceClass()` as `clicks` |
| `country` | 2-letter code from `request.cf.country` |

**Never stored:** email, name, IP address, full user agent, cookies, full referrer URL, due date.

How events arrive:

- `view`, `focus`, `submit`: `navigator.sendBeacon('/e', '{"e":"view","p":"/sales-calendar","f":"calendar"}')`.
  `POST /e` accepts only `e` ∈ {view, focus, submit} (unknown or server-only events → **400**), a path-shaped `p`
  (≤120 chars, else 400), body ≤512 bytes (else 400/413), no cross-site `Origin` (403), and at most 20 events per
  client per minute per worker isolate (429; counted in memory only, the IP is never written). Returns **204**.
- `success`, `error`: written by `/api/subscribe` itself after `subscribe()` returns, with `page` and `form_id` from
  hidden form fields (falls back to the referer path / `source`). The honeypot (bot) path isn't logged.
- Without JS the form still posts normally: no view/focus/submit rows, but success/error are still recorded.
- A failed or missing D1 write never affects the beacon response or the signup.

## Signup funnel queries

Same connector call as above (`/d1/database/bfae9cf0-c5e1-42e9-9a2e-2cb878b891b9/query`).

```sql
-- Daily funnel by page, last 30 days: views → focus → submit → success, with conversion rates (%)
SELECT day, page,
  SUM(event = 'view')    AS views,
  SUM(event = 'focus')   AS focuses,
  SUM(event = 'submit')  AS submits,
  SUM(event = 'success') AS successes,
  SUM(event = 'error')   AS errors,
  ROUND(100.0 * SUM(event = 'focus')   / NULLIF(SUM(event = 'view'), 0), 1)   AS focus_per_view_pct,
  ROUND(100.0 * SUM(event = 'submit')  / NULLIF(SUM(event = 'focus'), 0), 1)  AS submit_per_focus_pct,
  ROUND(100.0 * SUM(event = 'success') / NULLIF(SUM(event = 'submit'), 0), 1) AS success_per_submit_pct,
  ROUND(100.0 * SUM(event = 'success') / NULLIF(SUM(event = 'view'), 0), 2)   AS success_per_view_pct
FROM signup_events
WHERE day >= date('now', '-29 days') AND device != 'bot' AND page != '/_test'
GROUP BY day, page
ORDER BY day DESC, views DESC;

-- Same funnel by form placement (all days)
SELECT form_id, SUM(event='view') AS views, SUM(event='focus') AS focuses, SUM(event='submit') AS submits,
  SUM(event='success') AS successes,
  ROUND(100.0 * SUM(event='success') / NULLIF(SUM(event='view'), 0), 2) AS success_per_view_pct
FROM signup_events WHERE device != 'bot' AND page != '/_test' GROUP BY form_id ORDER BY views DESC;

-- Errors by day, code and page, last 30 days
SELECT day, error_code, page, COUNT(*) AS errors
FROM signup_events
WHERE event = 'error' AND day >= date('now', '-29 days') AND page != '/_test'
GROUP BY day, error_code, page
ORDER BY day DESC, errors DESC;
```

Housekeeping: test rows use `page = '/_test'` (`DELETE FROM signup_events WHERE page = '/_test'` to clear them).
Prune: `DELETE FROM signup_events WHERE day < date('now','-400 days')`.
