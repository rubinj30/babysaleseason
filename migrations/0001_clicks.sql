-- Already applied (2026-10-23). Kept for reference / fresh databases.
CREATE TABLE IF NOT EXISTS clicks (ts TEXT NOT NULL, day TEXT NOT NULL, store TEXT NOT NULL, product TEXT NOT NULL DEFAULT '',
  page TEXT NOT NULL DEFAULT '', host TEXT NOT NULL, country TEXT NOT NULL DEFAULT '', ref TEXT NOT NULL DEFAULT '',
  device TEXT NOT NULL DEFAULT '');
CREATE INDEX IF NOT EXISTS clicks_day ON clicks(day);
