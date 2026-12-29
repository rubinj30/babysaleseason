# Newsletter links and attribution

How links in the Mailchimp newsletter are built (`scripts/draft-newsletter.ts`, `npm run newsletter -- --issue=N --send-date=YYYY-MM-DD`).

## Link types

| Link | Goes to | Built by | Counted in |
|---|---|---|---|
| Product name, "see every deal", calendar, plan, registry, footer | babysaleseason.com page + `utm_source=newsletter&utm_medium=email&utm_campaign=issue-N&utm_content=<slot>` | `site()` | Mailchimp click report (per URL, `html_clicks` on) |
| Store name ("at Stokke") | `https://babysaleseason.com/go?to=<store URL>&s=<store>&id=<slug>&p=/newsletter/issue-N` | `storeLink()` → `trackedRetailerLink()` | Mailchimp click report **and** D1 `clicks` (`page = '/newsletter/issue-N'`). Stokke and Nanit brand-site clicks use `s=stokke` / `s=nanit`, not `s=brand`. |
| Citations | the source page, direct | `src()` | Mailchimp only |

No Amazon links (direct or via `/go`) are put in the email: the generator throws if one sneaks in. Amazon buy links live
on the site pages the email links to. See "Amazon policy" below.

### Swapping in CJ / Awin / Impact links

Store links already go through `trackedRetailerLink()`, so when a brand program is approved:

1. Set its `template` in `src/config/affiliates.ts` (`BRANDS['Stokke'] = { template: 'https://www.anrdoezrs.net/click-<PID>-<AID>?sid={subid}&url={url}', param: null, subId: 'product-page' }`).
2. Make sure the network click host is in `NETWORK_HOSTS` (`src/config/outbound.ts`).
3. Re-run `npm run newsletter -- --issue=N` and re-upload the HTML. The `/go` `to=` becomes the network deep link and
   `{subid}` becomes e.g. `stokke-nomi.newsletter_issue-1`, so network reports show the sale came from the email.

**Stokke (issue #3; updated Dec 28, 2026):** Stokke US is live on CJ in `src/config/affiliates.ts`. Newsletter store links go through `trackedRetailerLink()`, which adds the CJ wrap and `s=stokke`. The property PID is **101912541** (Baby Sale Season promotional property on publisher account 8107809 — do not use the company CID as the click PID). All Stokke links, including products, citations and the sale page, use link ID **15735383** ("Evergreen Link for Stokke"), the link used by CJ's Deep Link Generator, with `?url=` set to the encoded stokke.com destination. Keep the existing `sid` tracking (for example, `stokke-yoyo3.newsletter_issue-9`). The earlier link IDs from Stokke's Nov 10, 2026 email (17380569, 17384325, 17384114, 17384331, 17384332, 17384327, 17384328, 17384335, 17384337, 17384121) had deep linking disabled, so every one redirected to https://www.stokke.com/USA/en-us/home. Do not use those IDs. `/go` (`worker/go.ts`) upgrades those legacy IDs in links from older pages and sent newsletters to 15735383, preserving `sid` and `url`. Do not wrap Stokke URLs a second time in the newsletter generator.

**Nanit:** Nanit is live on CJ (CID 7812250, same property PID **101912541**) on the site, with the evergreen link ID 17318628. Nanit's offer terms say email and paid social promos need Nanit's approval, which we do not have. The newsletter generator therefore does **not** CJ-wrap Nanit links: if a Nanit item belongs in an issue, it uses a plain `/go` link (`s=nanit`, no network wrap) or is left out. Do not add a CJ wrap by hand in the newsletter HTML.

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

Weekly cadence after issue #1 (Mon Nov 2) and issue #2 (Mon Nov 9):

| Issue | Edition | Send | Day-before refresh | Mailchimp draft |
|---|---|---|---|---|
| #2 | `black-friday` | Mon Nov 9, 2026, 12:32 PM ET (sent, 25 recipients) | Nov 8 | `612be711d8` |
| #3 | `black-friday` (Stokke sale starts Nov 19) | Fri Nov 13, 2026, 8:33 AM ET (sent, 26 recipients) | prices rechecked Nov 12 evening | `bf32efea65` |
| #4 | `black-friday` (Stokke sale live Nov 19–Dec 8) | Fri Nov 20, 2026, 8:00 AM ET (sent, 30 recipients; 6-person resend Nov 21) | Nov 20 refresh | `e380dd176d` |
| #5 | `black-friday` (Stokke, UPPAbaby Greyson, Doona and other official sales live) | Fri Nov 27, 2026, 7:54 AM ET (sent, 31 recipients) | Nov 27 refresh (SNOO 30% off) | `90331f57eb` |

A later Cyber Monday issue (Mon Nov 30) can be generated with `--edition=cyber-monday`. Campaign IDs are in `content/newsletter/campaigns.json`. Issue #5 was sent Fri Nov 27, 2026, 7:54 AM ET. The refresh and test commands used were:

```
npm run refresh:all
npm run newsletter -- --issue=5 --send-date=2026-11-27
npm run newsletter:push -- --issue=5 --test=jonathan.a.rubin@gmail.com
```

Anything on sale by then moves into the top deals on its own; the watch list only shows items still at full price
(including everyday list prices the site may call "good" because that list is also our historical low).
Black Friday issue subject lines follow Jonathan's two-vs-many rule, computed from official live brand sales in
`OFFICIAL_BF_SALES` (`scripts/draft-newsletter.ts`): if exactly two email-eligible brands are live, the subject
names both; if more, it is "See which brands have started their Black Friday sales." Nanit is never counted or
linked in the email (email promos need Nanit's approval). A rebuild must use that rule rather than a hardcoded
Stokke-only subject. Issue #5 leads with a live-sales list, then a "Good prices right now" section (standout deals, ranked by real savings from the latest
refresh). A Stokke product is featured there only when the Stokke.com price is even with or better than other
stores, and those store links use the CJ wrap with `s=stokke` and `rel="sponsored"`. The live Stokke sale (Nov 19–
Dec 8) sits further down, with current tracked prices only — no invented sale prices. Store-wide or code-only sales
the price tracker can't see go in `ANNOUNCED` in `scripts/draft-newsletter.ts` (store page + date verified; they only
show while live on the send date). `newsletter:push` only updates the draft and sends tests; it can't send or
schedule to the list (the free Mailchimp plan can't schedule either, so the send is manual).
