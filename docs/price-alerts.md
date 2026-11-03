# Price-drop email alerts (SHELVED)

> **Shelved Nov 3, 2026 (owner decision).** Removed from the site to keep Amazon Associates links (Operating Agreement
> §6(y) bars price alerting on Associates sites). No alert box on product pages, no `/api/alerts` endpoints, no
> post-refresh drop check, no sender. The code lives in git history (commit a369e62). The D1 table `price_alerts`
> (migrations/0003_price_alerts.sql) was left in place with its rows untouched; nothing reads or writes it now.
> Everything below describes the feature as it was built, for reference if it ever comes back (it would need Amazon's
> written OK or dropping the Associates tag).

"Get an email when this drops" box on every product page (`src/components/PriceAlertForm.astro`, under the price chart).
Email + optional target price (prefilled about 10% under today's best), optional unticked "also send me the newsletter" box. No account, no password.

**Status (Nov 3, 2026): signups are stored; no emails are sent yet.** No email provider is set up. Nothing sends until
`EMAIL_PROVIDER` is set on the Pages project (see "Going live").

## How it works

| Piece | Where |
|---|---|
| Form | `src/components/PriceAlertForm.astro` → `POST /api/alerts` (JSON from the page script, plain form post without JS) |
| Rules (validation, drop detection, email content) | `src/lib/price-alerts-core.ts` |
| Worker handlers | `worker/price-alerts.ts`, routed in `worker/index.ts` and the embedded entry in `scripts/make-embedded-worker.mjs` |
| Sending (small interface, one adapter per provider) | `worker/email.ts` |
| Storage | D1 `babysaleseason-clicks`, table `price_alerts` (`migrations/0003_price_alerts.sql`) |
| Current prices for the Worker | `/api/alert-prices.json`, built from `data/` with the site (`src/pages/api/alert-prices.json.ts`) |
| Tests | `scripts/tests/price-alerts.test.ts` (runs the handlers against real SQLite) |

**Signup** (`POST /api/alerts`): same-origin only, 4 KB max, honeypot field `website` (bots get a fake success), 8 signups per
10 minutes per IP (in memory, the IP is never stored), a global brake of 500/hour, max 30 alerts per email. Same email + product
updates the existing alert. We store: email (lowercased), product slug, target (or none = "any 5%+ drop"), price that day,
created time, confirmed flag, a random token, and the last price we emailed about. No IP, user agent, name or cookie.
If the newsletter box is ticked, the email goes to Mailchimp audience `1d93ecc0ac` as **pending** (Mailchimp sends its own
confirmation email; tag source `price-alert`), the same as `/api/subscribe`.

**Double opt-in.** An alert only gets drop emails after the person clicks the link in a confirmation email. While no provider is
set up, signups wait unconfirmed; when sending goes live the first run sends each of them one confirmation email.
Unconfirmed alerts are deleted 14 days after their confirmation email went out.

**Drop detection** (`runAlerts`): reads `/api/alert-prices.json` (the prices the daily refresh just deployed) and, for each confirmed alert:
- notify when today's best price is at or below the target, or (no target) 5%+ below the price at signup;
- never the same drop twice: after an email, the next one needs another 5%+ drop, or the price to go back above the trigger and
  drop again after a 7-day cooldown;
- each email is claimed in D1 before sending (conditional UPDATE), so overlapping runs can't double-send; a failed send is released.

It runs automatically a few seconds after the first visit following each deploy (at most every 10 minutes, at most 40 emails per
run, and only when a provider is configured), so the daily refresh needs no change. It can also be triggered with
`curl -X POST https://babysaleseason.com/api/alerts/run`. It is a no-op returning `{"sending":false}` until a provider is set.

**Email content:** product name, old vs new price, store, "lowest price we've tracked" only when the new price is at or below
the lowest we've recorded, a "See the deal" button through `babysaleseason.com/go` (non-Amazon stores; otherwise the product
page), stop-this-alert and unsubscribe-from-all links, plus `List-Unsubscribe` / `List-Unsubscribe-Post` (one-click) headers.

**Links in emails** (`/api/alerts/confirm|stop|unsubscribe?t=TOKEN`): opening the link shows a page with one button (so mail
scanners that pre-open links don't act); the button POSTs. Stop deletes that alert; unsubscribe deletes every alert for that
email. One-click unsubscribe from mail apps POSTs straight to the unsubscribe URL.

## Picking a provider (research Nov 3, 2026; nothing signed up)

| | Cost at our size | Setup | Deliverability | Fit |
|---|---|---|---|---|
| **Resend** (recommended) | Free: 3,000 emails/mo, 100/day. Pro $20/mo for 50k | Sign up, add domain, add 3 DNS records on a `send.` subdomain (DKIM TXT `resend._domainkey`, MX + SPF TXT on `send.babysaleseason.com`); doesn't touch the root MX used by Email Routing | Good; dedicated transactional infra, DKIM/SPF aligned, bounce/complaint handling | Simple HTTPS API, adapter already written (`resend`) |
| Cloudflare Email Service (Email Sending) | Needs Workers Paid ($5/mo); 3,000 emails/mo included, then $0.35 per 1,000. Public beta | Onboard babysaleseason.com in the dashboard (Cloudflare adds the DNS itself, same zone), add a `send_email` binding named `EMAIL` | New service (beta); conservative daily quotas on new accounts | No API key to manage, same vendor; adapter written (`cloudflare`) |
| Postmark | Free 100/mo (testing only); Basic $15/mo for 10k | Account approval, DKIM TXT + Return-Path CNAME | Best reputation for transactional mail | Adapter written (`postmark`); pricier |
| Brevo | Free 300/day, no card; paid from ~$9/mo | Account review, DKIM + Brevo code TXT records | Fine; shared IPs on free plan, Brevo branding on free | Adapter written (`brevo`) |
| Mailchimp Transactional (Mandrill) | Needs a paid Mailchimp Standard plan (~$20+/mo) plus $20 per 25k-email block | Add-on, separate API key + DNS | Good | Not worth it at this size; free Mailchimp can't send per-product triggered email |

**Recommendation: Resend free plan.** Alert volume will be small for months (a 100/day cap is plenty), it costs nothing,
DNS is three records that don't collide with Email Routing, and the adapter is ready. If you'd rather keep everything in Cloudflare
and don't mind $5/mo (you may already be on Workers Paid; check Billing → Subscriptions), Cloudflare Email Service is the runner-up.

## Going live (Jonathan)

1. Sign up for the provider and verify `babysaleseason.com` (Resend: add the DNS records it shows in Cloudflare DNS for the
   `send` subdomain; keep "Proxy" off). Sending address: `alerts@babysaleseason.com`, replies go to `hello@babysaleseason.com`.
2. Add a mailing address to the footer of alert emails (CAN-SPAM needs a physical postal address; a PO box works):
   `ADDRESS` in `src/lib/price-alerts-core.ts`.
3. On the Pages project set `EMAIL_PROVIDER=resend` (plain var) and the secret `EMAIL_API_KEY`; optional `EMAIL_FROM`.
   For Cloudflare: `EMAIL_PROVIDER=cloudflare` and a `send_email` binding named `EMAIL` instead of a key.
4. Redeploy, then `curl -X POST https://babysaleseason.com/api/alerts/run` and check the result.

## Handy D1 queries

```sql
SELECT product, COUNT(*) n, SUM(confirmed) confirmed FROM price_alerts GROUP BY product ORDER BY n DESC;
SELECT COUNT(*) FROM price_alerts WHERE last_notified_at > datetime('now','-7 days');
```

## Amazon note

Amazon Associates Operating Agreement §6(y) says a site in the program must not have price tracking or price alerting
"unless otherwise agreed by Amazon". Alert emails never contain Amazon links, but the feature itself sits on a site that
uses the Amazon tag. Worth an email to Associates support or a decision before relying on it.
