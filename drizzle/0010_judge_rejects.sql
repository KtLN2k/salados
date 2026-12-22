-- A clear rejection is kept for a few days as a hash of the question and the
-- typed form only, never as text, so the same wrong answer gives the same
-- verdict in every room without another provider call.
CREATE TABLE IF NOT EXISTS judge_rejects (
 fingerprint TEXT PRIMARY KEY,
 excluded INTEGER NOT NULL DEFAULT 0,
 expires INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS judge_rejects_expiry ON judge_rejects(expires);
