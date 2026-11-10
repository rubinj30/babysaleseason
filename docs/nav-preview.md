# Navigation preview (`?nav_preview=new`)

A preview of a proposed mobile navigation. **The current navigation stays the default for everyone.** Nothing is assigned publicly. There is no cookie, `localStorage` key, feature-flag rollout, or experiment exposure.

## How to open it

Add `nav_preview=new` to any page. The boot script in `src/layouts/Base.astro` (from `src/lib/nav-preview.ts`) adds `html.nav-preview` before the body is parsed, so the preview paints directly. The current header is what the HTML contains for everyone else, and critical CSS in `<head>` keeps the preview markup `display: none` unless that class is set, so default visitors do not flash the new nav.

| URL | What you see |
|---|---|
| `https://babysaleseason.com/?nav_preview=new` | Homepage. Seven categories in the page, tools underneath. |
| `https://babysaleseason.com/sales-calendar?nav_preview=new` | Sale calendar. Categories panel starts closed. |
| `https://babysaleseason.com/strollers?nav_preview=new` | Strollers. Strollers is marked as the current category inside the panel. |
| `https://babysaleseason.com/strollers/stokke-yoyo3?nav_preview=new` | A real product page. Same panel, closed until Categories is opened. |
| `https://babysaleseason.com/?nav_preview=current` | Current nav. Also `nav_preview=off`. |

On screens below 768px the preview replaces the current header with two rows. Row 1 is the logo and a dark Weekly email button (`/newsletter`). Row 2 is one Categories control, labeled with an All 7 cue, that opens the existing panel. The sticky block stays those two rows; the seven categories, Sale calendar, Brands, Plan by due date, the Black Friday guide, and the first holiday and birthday gift guide stay in the panel. From 768px up, the preview keeps the current desktop header. The Categories control is at least 44px, not an icon. Escape closes the panel and returns focus to the button. On the homepage the category grid starts open in the content. On every other page it starts closed.

The boot script rewrites the `href` of same-site page links to include `nav_preview=new`. After it runs, the Strollers tile's attribute is `/strollers?nav_preview=new`, so a selector for the original `a[href="/strollers"]` matches nothing. The tile is still a normal link: a tap navigates, and the click handler does not call `preventDefault`.

Real products, prices, copy, and affiliate links are unchanged. The preview does not add sample deals or placeholder product pages.

## URLs

Public paths are identical. There is no `/preview/...` route. Links in the built HTML do not include the param, so a shared URL (Reddit, the sitemap, the footer) opens the current nav. While you are inside the preview, the boot script adds `nav_preview=new` to same-site page links and keeps any query string and `#fragment` already on that link. A link that already says `nav_preview=current` or `nav_preview=off` is the exit: the next page is the current nav, and later links are clean again.

The param is not added to:

- `/go?...` (and not to the `to=` destination)
- Amazon and other retailer URLs (Amazon links are plain and untagged since Nov 9, 2026)
- `/e` and `/api/subscribe`
- `mailto:` and other sites (Pinterest, sources)

`<link rel="canonical">` and `og:url` are the public URL with no query string (`canonicalUrl()` in `src/lib/nav-preview.ts`).

## Cache and indexing

The HTML document is the same bytes either way. The variant is chosen in the browser, so a cache cannot hand a different preview document to a normal visitor.

When a response is generated with `nav_preview` on the query string, it is not stored and not indexed:

- The boot script inserts `<meta name="robots" content="noindex">` for any `nav_preview` value.
- The embedded worker (`scripts/make-embedded-worker.mjs`) and `worker/index.ts` (when it serves the asset) set `Cache-Control: private, no-store` and `X-Robots-Tag: noindex` on those HTML responses. CSS, JS, and images are unchanged.

Pages production serves HTML as static files (`dist/_routes.json` does not send pages through the worker). Those responses are the shared document plus the meta tag the browser adds. The embedded worker is the path that also sets the response headers.

## What is not recorded

No feature-flag assignment and no experiment exposure. The preview still sets no cookie and writes no `localStorage`.

- **Cloudflare Web Analytics.** The beacon in `Base.astro` does not load when `nav_preview=new`. Preview pageviews are absent from RUM, which is how you exclude them. See `docs/analytics.md`.
- **PostHog.** When product analytics is enabled, events include `nav_variant` `new` or `current` and no other query parameter. That is not a feature-flag exposure.
- **Newsletter funnel.** `view` / `focus` / `submit` beacons (`POST /e`) are not sent during a preview session. The form still submits. A successful signup is still logged server-side as an ordinary signup (page path only, no preview flag), because `/api/subscribe` does not receive the param.
- **`/go` clicks.** The link is not rewritten, so the retailer URL never contains `nav_preview`. `worker/go.ts` stores the referrer **host only**, not the query string, and does not add a preview column. The click is an ordinary anonymous click, not an experiment exposure. To exclude preview clicks later, use Cloudflare request logs for `GET /go` and drop requests whose `Referer` contains `nav_preview=new` (same-origin navigations send the full URL; the stored row does not). Retailers do not see the param: cross-origin `Referer` is the origin only (`strict-origin-when-cross-origin`), and the redirect `Location` is the original destination.

This preview does not set a cookie or write `localStorage`. The existing `/plan` date (key `bss-plan`) is untouched. The privacy policy describes the separate PostHog events, which store only the variant name.
