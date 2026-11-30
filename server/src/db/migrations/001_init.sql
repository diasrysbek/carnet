CREATE TABLE users (
  id serial PRIMARY KEY, email text UNIQUE NOT NULL, password_hash text NOT NULL,
  language text NOT NULL DEFAULT 'ru' CHECK (language IN ('ru','kk','en')),
  created_at timestamptz DEFAULT now());
CREATE TABLE goals (
  id serial PRIMARY KEY, user_id int REFERENCES users ON DELETE CASCADE,
  type text NOT NULL, custom_text text, target_level text NOT NULL, created_at timestamptz DEFAULT now());
CREATE TABLE level_assessments (
  id serial PRIMARY KEY, user_id int REFERENCES users ON DELETE CASCADE,
  branch text NOT NULL CHECK (branch IN ('a0_direct','test','a0_suggested')),
  result_level text NOT NULL, answers jsonb, created_at timestamptz DEFAULT now());
CREATE TABLE placement_questions (
  id serial PRIMARY KEY, level text NOT NULL, difficulty int NOT NULL, type text NOT NULL,
  prompt_fr text NOT NULL, options jsonb, answer text NOT NULL);
CREATE TABLE modules (
  id serial PRIMARY KEY, code text UNIQUE NOT NULL, level text NOT NULL, position int NOT NULL, topic_tag text);
CREATE TABLE module_translations (
  module_id int REFERENCES modules ON DELETE CASCADE, lang text NOT NULL,
  title text NOT NULL, description text,
  status text NOT NULL DEFAULT 'needs_review' CHECK (status IN ('approved','needs_review')),
  origin text NOT NULL DEFAULT 'ai' CHECK (origin IN ('human','ai')),
  PRIMARY KEY (module_id, lang));
CREATE TABLE user_sources (
  id serial PRIMARY KEY, user_id int REFERENCES users ON DELETE CASCADE,
  url text, kind text NOT NULL CHECK (kind IN ('link','paste')),
  status text NOT NULL DEFAULT 'pending', detected_level text,
  fragments jsonb, -- только короткие отрывки (до 12 слов, до 20 шт.), слова и ссылка; сырой текст не хранится
  lesson_id int, created_at timestamptz DEFAULT now());
CREATE TABLE lessons (
  id serial PRIMARY KEY, module_id int REFERENCES modules, code text UNIQUE, level text NOT NULL,
  position int, est_minutes int DEFAULT 12, topic_tags text[] DEFAULT '{}',
  content_fr jsonb NOT NULL, owner_user_id int REFERENCES users ON DELETE CASCADE,
  user_source_id int REFERENCES user_sources);
ALTER TABLE user_sources ADD FOREIGN KEY (lesson_id) REFERENCES lessons;
CREATE TABLE lesson_translations (
  lesson_id int REFERENCES lessons ON DELETE CASCADE, lang text NOT NULL,
  title text NOT NULL, explanation jsonb, options jsonb,
  status text NOT NULL DEFAULT 'needs_review' CHECK (status IN ('approved','needs_review')),
  origin text NOT NULL DEFAULT 'ai' CHECK (origin IN ('human','ai')),
  reviewed_by int REFERENCES users, reviewed_at timestamptz,
  PRIMARY KEY (lesson_id, lang));
CREATE TABLE goal_topic_priority (
  goal_type text NOT NULL, topic_tag text NOT NULL,
  tier text NOT NULL CHECK (tier IN ('first','later','full')), target_level text,
  PRIMARY KEY (goal_type, topic_tag));
CREATE TABLE learning_paths (
  id serial PRIMARY KEY, user_id int REFERENCES users ON DELETE CASCADE, goal_id int REFERENCES goals,
  start_level text, target_level text, is_active boolean DEFAULT true, generated_at timestamptz DEFAULT now());
CREATE TABLE learning_path_items (
  path_id int REFERENCES learning_paths ON DELETE CASCADE, lesson_id int REFERENCES lessons,
  position int NOT NULL, tier text, est_minutes int, PRIMARY KEY (path_id, lesson_id));
CREATE TABLE user_progress (
  user_id int REFERENCES users ON DELETE CASCADE, lesson_id int REFERENCES lessons,
  status text DEFAULT 'new', score numeric, attempts int DEFAULT 0, mistakes jsonb, completed_at timestamptz,
  PRIMARY KEY (user_id, lesson_id));
CREATE TABLE vocab_cards (
  id serial PRIMARY KEY, user_id int REFERENCES users ON DELETE CASCADE,
  front_fr text NOT NULL, back text NOT NULL, back_lang text NOT NULL, example_fr text,
  lesson_id int REFERENCES lessons, user_source_id int REFERENCES user_sources,
  back_status text DEFAULT 'needs_review',
  ease numeric DEFAULT 2.5, interval_days int DEFAULT 0, repetitions int DEFAULT 0,
  due_at timestamptz DEFAULT now(), last_reviewed_at timestamptz);
CREATE INDEX ON vocab_cards (user_id, due_at);
