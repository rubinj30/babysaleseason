# Analytics (Cloudflare Web Analytics and PostHog)

Cookieless measurements only. No cookies and no local storage.

Cloudflare Web Analytics, below, counts page views and page speed. The privacy policy (`src/pages/privacy.astro`, `#analytics`) describes it.

PostHog (`src/lib/analytics.ts`, privacy policy `#product-analytics`) adds a few anonymous in-memory events. It does not replace the D1 click log or the signup funnel.

## PostHog

| | |
|---|---|
| Project token | `PUBLIC_POSTHOG_KEY`, default `phc_z7trSVsWrFURGaTwLxDcAER3rynWL3VjdsSREEGQbVeN` (public client key) |
| Host | `PUBLIC_POSTHOG_HOST`, default `https://us.i.posthog.com` |
| Persistence | `memory` (no cookie, no localStorage) |
| Person profiles | `never` (no `identify`) |
| Off | autocapture, session replay, surveys, console logs, performance, heatmaps, rage clicks, dead clicks |
| Do Not Track | init is skipped, and `respect_dnt` is on |
| URLs | query string and fragment stripped from the page URL and the referrer |
| Events | `$pageview`; `retailer_clicked` (`page_path`, `retailer`, `product_slug`) once per click for `/go` and sponsored Amazon links; `newsletter_signup_submitted`; `newsletter_signup_completed` only after `{ ok: true }` |
| `nav_variant` | `new` or `current` when that `nav_preview` value is in the URL. No other query param is sent. |

Production builds only, and only on `babysaleseason.com` (and `www`). Preview hosts do not send events. `?nav_preview=new` still loads PostHog so the variant can be compared. The Cloudflare beacon below still does not.

## Cloudflare Web Analytics

| | |
|---|---|
| Account | `43bb1fa24b0724245b187b21603e8fc0` |
| Zone | `babysaleseason.com` (`5cc1b4783e9d8e59fa3a648770495f75`) |
| Web Analytics site_tag | `b90bb0e19264490bb8d075e25c54d248` (use this in queries) |
| Beacon token | `9ae68dcae2d04ab9b8c91cad0ee550ca` (public by design) |
| Data available since | 2026-10-16 (earlier data came from edge auto-injection) |

## Where the beacon lives

`src/layouts/Base.astro` (the shared layout, so every page). A small inline script adds
`<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "..."}'>`
only when:

- it's a production build (`import.meta.env.PROD`), and
- the page is served from `babysaleseason.com`, so `*.babysaleseason.pages.dev` previews and local previews don't send beacons.

The beacon posts to `https://cloudflareinsights.com/cdn-cgi/rum`. There is no CSP header
(see `scripts/make-embedded-worker.mjs`, `SEC`). If you add one, allow `script-src https://static.cloudflareinsights.com https://us.i.posthog.com`
and `connect-src https://cloudflareinsights.com https://us.i.posthog.com`. PostHog loads `array.js` from that same ingestion host.

Edge auto-injection is turned **off** on purpose (site `auto_install: false`, zone setting `rum: off`), because
Cloudflare allows only one snippet per page. If you turn it back on, remove the snippet from `Base.astro` or every pageview counts twice.

## Querying it as an agent

Use the Cloudflare MCP connector's `execute` tool (`account_id` `43bb1fa24b0724245b187b21603e8fc0`) to POST to the
GraphQL Analytics API at `/graphql`. Dataset: `rumPageloadEventsAdaptiveGroups` (pageloads; `count` = pageviews,
`sum.visits` = visits, meaning pageloads whose referrer is another site or empty). Other datasets:
`rumPerformanceEventsAdaptiveGroups` (load timings) and `rumWebVitalsEventsAdaptiveGroups` (Core Web Vitals).

Tested 2026-10-22. Change `since`/`until` (UTC, ISO 8601). The range can't go back more than about 6 months.

```js
async () => {
  const siteTag = 'b90bb0e19264490bb8d075e25c54d248';
  const since = '2026-10-16T00:00:00Z', until = '2026-10-23T00:00:00Z';
  const f = `filter:{siteTag:$t, datetime_geq:$s, datetime_lt:$e, bot:0}`;
  const g = (alias, dims, limit=15) => `${alias}: rumPageloadEventsAdaptiveGroups(limit:${limit}, ${f}, orderBy:[count_DESC]){ count sum{visits} dimensions{${dims}} }`;
  const query = `query($a:String!,$t:String!,$s:Time!,$e:Time!){viewer{accounts(filter:{accountTag:$a}){
    totals: rumPageloadEventsAdaptiveGroups(limit:1, ${f}){ count sum{visits} }
    ${g('byPage','requestPath')}
    ${g('byReferrer','refererHost')}
    ${g('byCountry','countryName')}
    ${g('byDevice','deviceType')}
    ${g('byDay','date',31)}
  }}}`;
  const r = await cloudflare.request({ method:'POST', path:'/graphql', body:{ query, variables:{ a: accountId, t: siteTag, s: since, e: until } } });
  const acc = r.result?.viewer?.accounts?.[0];
  if (!acc) return r; // GraphQL errors come back in r.result.errors / r.errors
  const flat = (rows) => rows.map(x => ({ ...x.dimensions, pageviews: x.count, visits: x.sum?.visits }));
  return { totals: { pageviews: acc.totals[0]?.count ?? 0, visits: acc.totals[0]?.sum.visits ?? 0 },
    byPage: flat(acc.byPage), byReferrer: flat(acc.byReferrer), byCountry: flat(acc.byCountry),
    byDevice: flat(acc.byDevice), byDay: flat(acc.byDay) };
}
```

Result for 2026-10-16 to 2026-10-23 (excluding bots): 86 pageviews and 68 visits. Top page `/` (68). Referrers: mostly direct, 1 from www.google.com. Devices: 47 desktop, 39 mobile. Countries: 72 US.

Other useful dimensions: `requestHost`, `refererPath`, `userAgentBrowser`, `userAgentOS`, `datetimeHour`,
`datetimeMinute` (for "is data arriving right now?", use `orderBy:[datetimeMinute_DESC]`). Filters accept
`requestPath_like: "/strollers/%"`, `countryName: "US"` and similar. Drop `bot:0` to include detected bots.
The dashboard is under Analytics & Logs › Web Analytics › babysaleseason.com.

## Navigation preview

`?nav_preview=new` (see `docs/nav-preview.md`) does not load this beacon. Those pageviews are not in Web Analytics, so a preview visit is not an experiment exposure and is already excluded from RUM. `?nav_preview=current` and `?nav_preview=off` are the normal site and are counted.

## Limits / gaps

- **Cloudflare has no custom events.** Web Analytics only records pageloads and performance. PostHog records retailer clicks and newsletter signup submitted/completed. Mailchimp, the D1 click log, and affiliate dashboards are still the detailed stores.
- **Retention:** about 6 months of queryable history.
- **Sampling:** about 7 days of unsampled data, then it's aggregated down to about 10%. The `Adaptive` datasets may
  sample, so treat older numbers as estimates.
- **Lag:** new pageloads show up in GraphQL after a few minutes.
- Ad blockers and privacy extensions often block `static.cloudflareinsights.com`, so counts run low.
- EU visitors are now measured. From 2026-10-16 to 2026-10-22 the auto-injected setup ran in "lite" mode, which skipped EU visitors.
- Headless browsers are flagged `bot: 1`. Filter with `bot: 0` for human traffic.

## Verification (2026-10-22, 8:09 PM EDT)

After the deploy, four headless Chrome loads of /privacy, /strollers, /brands and /sales-calendar sent beacons that got HTTP 204.
All four appeared in `rumPageloadEventsAdaptiveGroups` (bot 0) about 6 to 10 minutes later.
