CREATE TABLE racer_progress (
 player TEXT PRIMARY KEY NOT NULL,
 points INTEGER NOT NULL DEFAULT 0 CHECK (points >= 0)
);
--> statement-breakpoint
INSERT INTO racer_progress(player,points) SELECT player,total FROM duel_scores WHERE period='all' AND total>0;
--> statement-breakpoint
ALTER TABLE duel_queue ADD COLUMN look INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE duel_scores ADD COLUMN look INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
CREATE INDEX queue_profiles ON duel_queue(player,expires) WHERE code IS NULL;
