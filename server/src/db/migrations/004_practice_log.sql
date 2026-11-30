CREATE TABLE practice_log (
  id serial PRIMARY KEY,
  user_id int REFERENCES users ON DELETE CASCADE,
  scenario text NOT NULL,
  created_at timestamptz DEFAULT now());
CREATE INDEX practice_user_time ON practice_log (user_id, created_at);
