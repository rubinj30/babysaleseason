# Outbound click tracking (/go)

Cloudflare Web Analytics counts page views but not clicks on links that leave the site. Every commerce link on
BabySaleSeason (retailer rows, the best-price button, "Check Amazon" links, Amazon registry buttons, sale-event shop
links) therefore points at our own redirect:

```
/go?to=<encoded destination URL>&s=<store>&id=<product slug or event id>&p=<source page>
```

`worker/go.ts` handles it (wired into `worker/index.ts` and the embedded worker built by `scripts/make-embedded-worker.mjs`):

1. **Validates** `to`: must be `https://`, no username/password, no odd port, and the host must be (a subdomain of)
   a domain in `src/config/outbound.ts` (retailers, brand sites, affiliate-network click hosts). Anything else gets
   **400** and no redirect, so `/go` is not an open redirect. HEAD redirects but isn't counted; POST is refused.
2. **Records one anonymous click**: timestamp, store, product slug, source page, destination host, country (from
   Cloudflare's `cf.country`), referrer **host only**, and device class (`desktop` / `mobile` / `tablet` / `bot` /
   `unknown`, derived in memory from the user agent). **Not stored:** IP address, full user agent, cookies, full referrer
   URL, query strings of the referrer. No cookies are set.
3. **302** to the destination unchanged (the Amazon `tag=babysaleseaso-20` stays exactly as built). Response headers:
   `cache-control: no-store`, `x-robots-tag: noindex, nofollow`.

Logging never blocks or breaks the redirect: with no bindings, or if a write fails, the visitor is still redirected.
`robots.txt` has `Disallow: /go` for every user agent, and the links keep `rel="sponsored nofollow noopener"`.
Citation/source links are not routed through `/go`.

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

`store` values: `brand` (the brand's own site; see `host` for which brand), `albee`, `macrobaby`, `amazon`, `target`,
`walmart`, `nordstrom`, `buybuybaby`. `id` is the product slug, `registry` for Amazon registry buttons, or the sale-event id.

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

## Housekeeping

- Bot clicks (`device = 'bot'`, which includes curl) are recorded but should be filtered out of reports.
- Clicks made by us while testing are tagged `p=/_test` (see the verification log below) and can be excluded with `page != '/_test'`.
- D1 free tier is plenty (100k writes/day). To prune: `DELETE FROM clicks WHERE day < date('now','-400 days')`.
- Adding a store: add its domain to `src/config/outbound.ts` (the go test fails if a products.json URL isn't allowed).

## Affiliate sub-IDs

Amazon needs none (the tag stays). For other programs, set `template` (or `param`) in `src/config/affiliates.ts`;
`{subid}` is filled with the product slug and/or page (`subId: 'product' | 'page' | 'product-page'`) at build time,
so network reports show which product/page earned the sale. Add the network's click host to
`NETWORK_HOSTS` in `src/config/outbound.ts` if it isn't there yet.
