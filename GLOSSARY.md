# Glossary

Domain terms used in code and docs. Keep entries short; link to the module that owns the rule.

- **Occurrence**: one dated run of a sale (`start`, `end`, `label`, sources) in `data/sale-events.json`. End dates are inclusive.
- **Sale window**: where today falls among a sale's occurrences: `live`, `next`, `last` (most recent ended), `current` (live or next) and `latest` (current, else last on record). Owned by `src/lib/sale-window.ts`; every live/ended/upcoming decision goes through it.
- **TODAY**: the America/New_York calendar date the site is built for (`src/lib/data.ts`, overridable with the `TODAY` env var).
- **Snapshot**: one appended price reading in `data/price-snapshots.jsonl`. Append-only; never edited or deleted.
- **Price extraction**: reading a price from a public product page (`scripts/lib/extract.mjs`, `fetchPrice`): robots.txt, then JSON-LD, meta tags, embedded offers, and on HTTP 403 the Shopify `.js` fallback.
- **Refresh core**: the pure part of the nightly refresh (`scripts/lib/refresh-core.mjs`): which listings to fetch, snapshot rows, suspicious-low flags, status merge.
- **Stale reading**: a retailer's latest snapshot older than `STALE_AFTER_DAYS`; listed, never used as a current price.
