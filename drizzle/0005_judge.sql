CREATE TABLE IF NOT EXISTS judge_budget (
 day TEXT PRIMARY KEY,
 calls INTEGER NOT NULL,
 pause_until INTEGER NOT NULL DEFAULT 0
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS judge_cache (
 fingerprint TEXT PRIMARY KEY,
 answer_key TEXT NOT NULL,
 tier INTEGER NOT NULL,
 witness TEXT NOT NULL,
 confirmed INTEGER NOT NULL DEFAULT 0,
 expires INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS judge_expiry ON judge_cache(expires);
