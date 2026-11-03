-- SHELVED Nov 3, 2026: the price-alert feature was removed (docs/price-alerts.md). Table kept as-is; nothing uses it.
-- Price-drop email alerts (worker/price-alerts.ts, docs/price-alerts.md).
-- D1 database babysaleseason-clicks (bfae9cf0-c5e1-42e9-9a2e-2cb878b891b9), binding CLICKS_DB. Applied 2026-11-03.
-- Only what's needed to send the alert. No IP, name, user agent or cookie. Stopping/unsubscribing deletes the row.
CREATE TABLE IF NOT EXISTS price_alerts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL,                 -- lowercased
  product TEXT NOT NULL,               -- product slug, e.g. uppababy-vista-v3
  target_price REAL,                   -- NULL = any drop of 5%+ from price_at_signup
  price_at_signup REAL,                -- best price shown when they signed up (the "was" price in the first email)
  created_at TEXT NOT NULL,            -- UTC ISO
  confirmed INTEGER NOT NULL DEFAULT 0 CHECK (confirmed IN (0, 1)),  -- double opt-in
  confirmed_at TEXT,
  confirm_sent_at TEXT,                -- when the confirm email went out (NULL until sending is live)
  token TEXT NOT NULL UNIQUE,          -- random; in confirm / stop / unsubscribe links
  last_notified_price REAL,            -- last price we emailed about (no repeat emails for the same drop)
  last_notified_at TEXT,
  UNIQUE (email, product)
);
CREATE INDEX IF NOT EXISTS price_alerts_product ON price_alerts(product, confirmed);
CREATE INDEX IF NOT EXISTS price_alerts_created ON price_alerts(created_at);
