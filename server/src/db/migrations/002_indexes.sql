CREATE UNIQUE INDEX vocab_user_front ON vocab_cards (user_id, lower(front_fr));
CREATE UNIQUE INDEX pq_prompt ON placement_questions (prompt_fr);
CREATE INDEX goals_user ON goals (user_id, id DESC);
CREATE INDEX paths_user_active ON learning_paths (user_id) WHERE is_active;
