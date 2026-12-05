CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  target TEXT NOT NULL DEFAULT 'IMA' CHECK(target IN ('IMA','OTA')),
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS questions (
  id TEXT PRIMARY KEY,
  subject TEXT NOT NULL,
  topic TEXT NOT NULL,
  concept TEXT NOT NULL,
  passage TEXT,
  prompt TEXT NOT NULL,
  options_json TEXT NOT NULL,
  answer_index INTEGER NOT NULL CHECK(answer_index BETWEEN 0 AND 3),
  explanation TEXT NOT NULL,
  difficulty TEXT NOT NULL,
  source_type TEXT NOT NULL CHECK(source_type IN ('original','licensed','official')),
  source_name TEXT NOT NULL,
  source_url TEXT,
  rights_status TEXT NOT NULL CHECK(rights_status IN ('author_created','licensed','permission_granted')),
  paper_year INTEGER,
  paper_session TEXT,
  paper_series TEXT,
  daily_date TEXT,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS attempts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target TEXT NOT NULL,
  mode TEXT NOT NULL,
  label TEXT NOT NULL,
  total_questions INTEGER NOT NULL,
  correct_count INTEGER NOT NULL,
  wrong_count INTEGER NOT NULL,
  unanswered_count INTEGER NOT NULL,
  score_marks REAL NOT NULL,
  score_percent REAL NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS responses (
  attempt_id TEXT NOT NULL REFERENCES attempts(id) ON DELETE CASCADE,
  question_id TEXT NOT NULL REFERENCES questions(id),
  selected_index INTEGER,
  is_correct INTEGER NOT NULL,
  mark REAL NOT NULL,
  PRIMARY KEY(attempt_id, question_id)
);
CREATE TABLE IF NOT EXISTS question_exposures (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  question_id TEXT NOT NULL REFERENCES questions(id),
  first_seen_at TEXT NOT NULL,
  PRIMARY KEY(user_id, question_id)
);
CREATE TABLE IF NOT EXISTS visitor_pageviews (
  visitor_hash TEXT NOT NULL,
  visit_date TEXT NOT NULL,
  route TEXT NOT NULL,
  view_count INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY(visitor_hash, visit_date, route)
);
CREATE INDEX IF NOT EXISTS idx_attempts_user_date ON attempts(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_responses_question ON responses(question_id);
CREATE INDEX IF NOT EXISTS idx_questions_subject_topic ON questions(subject, topic, active);
CREATE INDEX IF NOT EXISTS idx_questions_daily_date ON questions(daily_date, active);
CREATE INDEX IF NOT EXISTS idx_visitors_date ON visitor_pageviews(visit_date);
