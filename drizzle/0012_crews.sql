CREATE TABLE IF NOT EXISTS crew_scores (
 day TEXT NOT NULL,
 player TEXT NOT NULL,
 side INTEGER NOT NULL CHECK(side IN (0,1)),
 points INTEGER NOT NULL DEFAULT 0 CHECK(points>=0),
 PRIMARY KEY(day,player)
) WITHOUT ROWID;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS crew_history ON crew_scores(player,day) WHERE points>0;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS crew_results (
 day TEXT PRIMARY KEY,
 red INTEGER NOT NULL,
 blue INTEGER NOT NULL
) WITHOUT ROWID;
