CREATE TABLE question_counts (
 topic TEXT NOT NULL,
 answer_key TEXT NOT NULL,
 uses INTEGER NOT NULL DEFAULT 0,
 PRIMARY KEY(topic,answer_key)
);
