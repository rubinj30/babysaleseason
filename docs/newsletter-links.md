# Newsletter links and attribution

How links in the Mailchimp newsletter are built (`scripts/draft-newsletter.ts`, `npm run newsletter -- --issue=N --send-date=YYYY-MM-DD`).

## Link types

| Link | Goes to | Built by | Counted in |
|---|---|---|---|
| Product name, "see every deal", calendar, plan, registry, footer | babysaleseason.com page + `utm_source=newsletter&utm_medium=email&utm_campaign=issue-N&utm_content=<slot>` | `site()` | Mailchimp click report (per URL, `html_clicks` on) |
| Store name ("at Stokke") | `https://babysaleseason.com/go?to=<store URL>&s=<store>&id=<slug>&p=/newsletter/issue-N` | `storeLink()` → `trackedRetailerLink()` | Mailchimp click report **and** D1 `clicks` (`page = '/newsletter/issue-N'`) |
| Citations | the source page, direct | `src()` | Mailchimp only |

No Amazon links (direct or via `/go`) are put in the email: the generator throws if one sneaks in. Amazon buy links live
on the site pages the email links to. See "Amazon policy" below.

### Swapping in CJ / Awin / Impact links

Store links already go through `trackedRetailerLink()`, so when a brand program is approved:

1. Set its `template` in `src/config/affiliates.ts` (`BRANDS['Stokke'] = { template: 'https://www.anrdoezrs.net/click-<PID>-<AID>?sid={subid}&url={url}', param: null, subId: 'product-page' }`).
2. Make sure the network click host is in `NETWORK_HOSTS` (`src/config/outbound.ts`).
3. Re-run `npm run newsletter -- --issue=N` and re-upload the HTML. The `/go` `to=` becomes the network deep link and
   `{subid}` becomes e.g. `stokke-nomi.newsletter_issue-1`, so network reports show the sale came from the email.

## Counting newsletter traffic

- **Store clicks from the email:** D1, no code change needed:
  `SELECT product, host, COUNT(*) FROM clicks WHERE page = '/newsletter/issue-1' AND device != 'bot' GROUP BY 1,2 ORDER BY 3 DESC;`
- **Clicks to site pages:** Mailchimp's campaign click report (per link, `utm_content` tells the slot apart).
- **Not counted today:** Cloudflare Web Analytics records the path, not the query string, so UTM visits aren't a
  separate dimension there; and a store click made *after* landing on the site from the email is logged with the site
  page as `p`, not the newsletter.

### Proposed change (not deployed): carry newsletter attribution through the site

1. `src/layouts/Base.astro`: tiny inline script. If the landing URL has `utm_source=newsletter`, save
   `sessionStorage.bss_src = 'nl-' + utm_campaign` and append `&src=<value>` to every `a[href^="/go?"]` on that and
   later pages in the session. Optionally send one `navigator.sendBeacon('/e', {"e":"landing","p":path,"f":src})`.
2. `worker/go.ts`: read `src` (`[a-z0-9-]`, max 40 chars) and store it: new `src TEXT NOT NULL DEFAULT ''` column in
   `clicks` (migration `0003`), or append it to `page` (`/strollers/x~nl-issue-1`) to avoid a schema change.
3. `worker/signup-events.ts`: allow `landing` as an event if (1) uses the beacon.
4. Tests in `scripts/tests/go.test.ts` / `signup-events.test.ts`.

No cookies, still no personal data.

## Amazon policy (checked 2026-10-28)

Since Nov 3, 2026 the site has no Amazon affiliate links at all (see docs/click-tracking.md); the email still has no Amazon links.


Associates Program Policies (updated Apr 14, 2026), https://affiliate-program.amazon.com/help/operating/policies,
Participation Requirements §4 "Promotional Limitations": Special Links may not be used in "printed material, ebook,
mailing, or any oral solicitation", but "You may include Special Links in emails, SMS and direct messaging from your
social media Sites; provided, that such communications are solicited (i.e., opted into by the receiving customer)".
The Trademark Guidelines §3(iv) still bar using Amazon Marks "in offline material or email". The Operating Agreement
(updated Oct 15, 2025), https://affiliate-program.amazon.com/help/operating/agreement, has no newsletter clause.
So tagged Amazon links in an opt-in newsletter look allowed today, but the wording ("from your social media Sites") is
ambiguous. The email keeps Amazon links out until the owner decides.

Same page, §6(y): "Unless otherwise agreed by Amazon, your Site must not have price tracking and/or price alerting
functionality." Worth an owner review for the site itself.

## Black Friday / Cyber Monday issues (2026)

| Issue | Edition | Send | Mailchimp draft |
|---|---|---|---|
| #2 | `black-friday` | Mon Nov 23, 2026, 8:30 AM ET | `612be711d8` |
| #3 | `cyber-monday` | Mon Nov 30, 2026, 8:30 AM ET | `bf32efea65` |

Campaign IDs are in `content/newsletter/campaigns.json`. Refresh the day before (Nov 22 / Nov 29):

```
npm run refresh:all
npm run newsletter -- --issue=2 --send-date=2026-11-23
npm run newsletter:push -- --issue=2 --test=jonathan.a.rubin@gmail.com
```

(`--issue=3 --send-date=2026-11-30` for Cyber Monday.) Anything on sale by then moves into the top deals on its own;
the watch / still-full-price list only shows items still at full price. Store-wide or code-only sales the price
tracker can't see go in `ANNOUNCED` in `scripts/draft-newsletter.ts` (store page + date verified; they only show while
live on the send date). `newsletter:push` only updates the draft and sends tests; it can't send or schedule to the list
(the free Mailchimp plan can't schedule either, so the send is manual).
