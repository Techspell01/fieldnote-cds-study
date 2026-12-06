ALTER TABLE users ADD COLUMN exam_id TEXT NOT NULL DEFAULT 'cds';
ALTER TABLE questions ADD COLUMN exam_id TEXT NOT NULL DEFAULT 'cds';
ALTER TABLE attempts ADD COLUMN exam_id TEXT NOT NULL DEFAULT 'cds';

CREATE INDEX IF NOT EXISTS idx_questions_exam_subject_topic
  ON questions(exam_id, subject, topic, active);
CREATE INDEX IF NOT EXISTS idx_attempts_user_exam_date
  ON attempts(user_id, exam_id, created_at);
