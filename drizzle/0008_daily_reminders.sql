CREATE TABLE IF NOT EXISTS push_identity (
 id INTEGER PRIMARY KEY CHECK(id=1),
 public_key TEXT NOT NULL,
 private_jwk TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS push_devices (
 player TEXT PRIMARY KEY,
 endpoint TEXT NOT NULL UNIQUE,
 last_day TEXT NOT NULL DEFAULT '',
 refreshed INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS push_due ON push_devices(last_day,refreshed);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS push_auth (
 origin TEXT PRIMARY KEY,
 token TEXT NOT NULL,
 valid_until INTEGER NOT NULL
);
