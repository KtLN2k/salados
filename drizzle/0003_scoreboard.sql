ALTER TABLE duel_queue ADD COLUMN player TEXT;
--> statement-breakpoint
ALTER TABLE duel_queue ADD COLUMN nickname TEXT;
--> statement-breakpoint
CREATE TABLE online_players (
 player TEXT PRIMARY KEY NOT NULL,
 seen INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX online_seen ON online_players(seen);
--> statement-breakpoint
CREATE TABLE duel_scores (
 period TEXT NOT NULL,
 player TEXT NOT NULL,
 nickname TEXT NOT NULL,
 fruit INTEGER NOT NULL,
 best INTEGER NOT NULL,
 total INTEGER NOT NULL,
 games INTEGER NOT NULL,
 PRIMARY KEY(period,player)
);
--> statement-breakpoint
CREATE INDEX duel_best ON duel_scores(period,best DESC,player);
--> statement-breakpoint
CREATE INDEX duel_total ON duel_scores(period,total DESC,player);
