# Newsletter WebMCP tool

Pages containing a newsletter form expose one `subscribe_newsletter` tool in browsers
with WebMCP enabled (`document.modelContext`, with `navigator.modelContext` support
for earlier implementations). Unsupported browsers retain the ordinary form.
WebMCP is experimental and requires a compatible browser/agent; this is not a
server-side MCP endpoint.

Input: `{ "email": "person@example.com" }`. Call only when the user requests signup.
The tool uses the same `/api/subscribe` endpoint, form placement, anonymous analytics,
server validation, and Mailchimp double opt-in as a manual signup. Saved due dates
and baby details are excluded. No credentials are exposed in the browser.
The visible form displays the endpoint's message, and the tool returns that message
as text with `isError` for failures. Pending confirmation is not a completed opt-in.

## Verification

- `npm test` includes tool registration, validation, pending/already responses,
  endpoint errors, network failure, and unavailable API coverage.
- In a WebMCP-capable browser, open `/newsletter` and inspect available tools with
  the browser's agent tooling. There should be one `subscribe_newsletter` tool,
  including on pages with multiple newsletter forms.
- Invoke with a test inbox you control. Check the visible result and the Mailchimp
  confirmation email; finish opt-in through the email link.
- Without WebMCP, check a normal form submission. For local development without
  Mailchimp credentials, expect the existing "Signups open very soon" response.
