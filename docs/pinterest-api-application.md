# Pinterest API application draft

Prepared January 2, 2027. No Pinterest app has been created by this preparation.

Sign in at https://developers.pinterest.com/ as the **babysaleseason** business account, make sure its email is verified, open My apps (https://developers.pinterest.com/apps/), accept the Developer Terms, and select **Connect app**. Submit for Trial access.

## Text to paste

**App name**

BabySaleSeason Pin Scheduler

**Company name**

BabySaleSeason

**Company website or app link**

https://babysaleseason.com/

**Link to Privacy policy**

https://babysaleseason.com/privacy

**App description / purpose**

BabySaleSeason Pin Scheduler is a private, single-user scheduling tool for BabySaleSeason (https://babysaleseason.com), a website that helps parents and parents-to-be find baby gear sales and compare prices. BabySaleSeason's owner is the only person who will use the app. It will publish original image Pins created by BabySaleSeason to existing boards on BabySaleSeason's own business account, babysaleseason, through the official Pinterest API v5. Each Pin links to a relevant page on babysaleseason.com. That website contains affiliate links, which are disclosed on the site.

**Use case details**

The owner reviews and approves each Pin, including its image, title, description, link and destination board, before scheduling it. The app will publish approved Pins at the scheduled time, usually no more than one Pin per day, and will record published items to avoid duplicates. It will call GET /v5/boards to read the IDs and names of our own boards, and POST /v5/pins to create the approved image Pin. We request boards:read, boards:write, pins:read and pins:write, the scopes listed for creating a Pin. We will test in the sandbox with Trial access and need Standard access to publish public Pins. The owner authorizes the app through Pinterest OAuth 2.0. OAuth tokens are kept in encrypted secret storage and refreshed automatically. Board data is read at publishing time and not saved. Tokens are deleted when access is revoked, upon request, or when the integration is retired. We never share or sell Pinterest data. The app stops if it receives a rate-limit response or warning. It does not serve other users, create ads, follow accounts, send messages, automate engagement, or scrape Pinterest.

If there is only one description field, paste both paragraphs together. If there's a character limit, shorten them; the following is a shorter option:

A private, single-user tool for publishing original, owner-approved BabySaleSeason Pins to our own Pinterest business account, babysaleseason, at about one Pin per day. It reads only our own boards and links Pins to babysaleseason.com. OAuth tokens are stored encrypted; we never share or sell Pinterest data.

**Other choices, if shown**

- App icon: use the BabySaleSeason logo or a PNG version of the site icon, if an icon is required.
- Developer purpose: choose the option closest to publishing organic content for my own business.
- Use cases: choose content publishing, content marketing or Pin scheduling. Don't select advertising, audience or catalog options.
- Audience: choose the option closest to internal use, only myself, or my own business. If it asks for a number of users, enter 1.
- Contact email: hello@babysaleseason.com
- Redirect URI: https://babysaleseason.com/

Use BabySaleSeason as one word so the company name matches babysaleseason.com. Some developers have reported errors saying the privacy policy URL must include the company name.

## Which fields are confirmed

- Official docs confirm the app name rule (at least 3 Latin letters or numbers; can't contain "Pinterest"), an app description, a use case, a privacy policy link, and redirect URI configuration: https://developers.pinterest.com/docs/getting-started/connect-app/ and https://developers.pinterest.com/docs/key-concepts/access-tiers/.
- Official auth docs say at least one redirect URI is provided when registering the app: https://developers.pinterest.com/docs/getting-started/set-up-authentication-and-authorization/. The Connect app guide separately describes adding it later under My apps > Manage > Configure > Redirect URIs.
- Pinterest's community forum users refer to "Company name", "Company website or App link", "Link to Privacy policy" and app purpose. A third-party guide (https://help.alteryx.com/platform/zh-CHS/connections/configure-connectivity/enable-oauth-2-0-authentication/oauth-2-0-for-pinterest.html) lists app icon, app name, company name, company website or app link, privacy policy link, app purpose, developer purpose, use cases and audience.
- I couldn't confirm the current form's exact field labels, required fields, dropdown options or character limits from official docs, and I didn't open the signed-in form. This applies especially to the app icon, developer purpose, use-case and audience selections, contact email, and user count. Skip any field the form doesn't show.

## Redirect URI

Simplest: register **https://babysaleseason.com/**. It already returns HTTP 200 without redirecting, so no site change is needed. This is a one-time authorization. After approving, copy the full address-bar URL into secure storage and we'll exchange the code on the server, checking the `state` value first. The authorization code is sensitive, so don't post that URL publicly. Use the exact same redirect URI, including the trailing slash, in the authorization request and token exchange.

**https://babysaleseason.com/pinterest/callback** also works for copying the code from the address bar, but that path currently returns a 404 page. The site is static and its Worker only handles `/api/*`, so it can't exchange tokens automatically today. A static callback page or an automatic handler could be added later. Pinterest requires an exact match and no secondary redirect.

## After submitting

1. Wait for Pinterest's email about Trial access. Save the app ID and app secret in secure storage if approved.
2. Build and test the OAuth flow and a sandbox Pin. Record a demo showing OAuth and a successful API action, without exposing secrets.
3. Request Standard access with the demo video. Trial Pins are visible only to their creator; public Pins require Standard access. Reviews can take several weeks.
