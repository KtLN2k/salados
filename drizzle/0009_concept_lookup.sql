-- Match approved concepts across prompts without recording any new player data.
CREATE INDEX IF NOT EXISTS counts_by_concept ON question_counts(answer_key,topic,uses);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS terms_by_word ON judge_terms(term,answer_key);
