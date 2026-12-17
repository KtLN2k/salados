-- Scoped hashes identify spellings. Keep only the approved dictionary headword.
CREATE TABLE IF NOT EXISTS judge_terms (
 fingerprint TEXT PRIMARY KEY,
 topic TEXT NOT NULL,
 term TEXT NOT NULL,
 answer_key TEXT NOT NULL,
 tier INTEGER NOT NULL CHECK (tier BETWEEN 0 AND 5)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS judge_forms (
 fingerprint TEXT PRIMARY KEY,
 canonical TEXT NOT NULL REFERENCES judge_terms(fingerprint) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS judge_forms_canonical ON judge_forms(canonical);
