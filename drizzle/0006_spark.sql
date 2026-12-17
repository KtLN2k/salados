CREATE TABLE IF NOT EXISTS spark_votes (
  day TEXT NOT NULL,
  player TEXT NOT NULL,
  bucket TEXT NOT NULL,
  PRIMARY KEY(day,player)
) WITHOUT ROWID;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS spark_counts ON spark_votes(day,bucket);
