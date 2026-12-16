CREATE TABLE rooms (
 code TEXT PRIMARY KEY NOT NULL,
 rev INTEGER NOT NULL,
 body TEXT NOT NULL,
 expires INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX room_expiry ON rooms (expires);
