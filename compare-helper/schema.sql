CREATE TABLE IF NOT EXISTS events (ts INTEGER NOT NULL, sid TEXT NOT NULL, type TEXT NOT NULL, page TEXT, data TEXT, w INTEGER, dark INTEGER, dev INTEGER, country TEXT, device TEXT, bot INTEGER, city TEXT, region TEXT, org TEXT, vid TEXT);
CREATE INDEX IF NOT EXISTS events_ts ON events (ts);
-- added 2026-12-16 to an existing table: ALTER TABLE events ADD COLUMN city TEXT; (and region, org, vid)
