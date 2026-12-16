CREATE TABLE duel_queue (
 token TEXT PRIMARY KEY NOT NULL,
 fruit INTEGER NOT NULL,
 joined INTEGER NOT NULL,
 heartbeat INTEGER NOT NULL,
 code TEXT,
 expires INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX duel_waiting ON duel_queue(code, joined);
--> statement-breakpoint
CREATE INDEX duel_expiry ON duel_queue(expires);
