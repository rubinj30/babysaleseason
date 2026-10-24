-- Newsletter signup funnel events (worker/signup-events.ts, docs/click-tracking.md).
-- D1 database babysaleseason-clicks (bfae9cf0-c5e1-42e9-9a2e-2cb878b891b9), binding CLICKS_DB.
-- Anonymous: no email, name, IP, full user agent or cookie is ever stored.
CREATE TABLE IF NOT EXISTS signup_events (
  ts TEXT NOT NULL,                       -- UTC ISO timestamp
  day TEXT NOT NULL,                      -- UTC date YYYY-MM-DD
  event TEXT NOT NULL CHECK (event IN ('view','focus','submit','success','error')),
  error_code TEXT NOT NULL DEFAULT '',    -- error only: invalid | unavailable | blocked | error
  page TEXT NOT NULL DEFAULT '',          -- path of the page the form is on, e.g. /sales-calendar
  form_id TEXT NOT NULL DEFAULT '',       -- form placement, e.g. calendar, home, product-uppababy-vista-v3
  referrer_host TEXT NOT NULL DEFAULT '', -- host of the referring page only
  device TEXT NOT NULL DEFAULT '',        -- desktop | mobile | tablet | bot | unknown (same logic as clicks)
  country TEXT NOT NULL DEFAULT ''        -- 2-letter code from request.cf.country
);
CREATE INDEX IF NOT EXISTS signup_events_day ON signup_events(day, event);
