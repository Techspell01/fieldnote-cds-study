import { createServer } from "node:http";
import { readFileSync, mkdirSync } from "node:fs";
import { resolve, dirname, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { randomBytes, randomUUID, createHash, scryptSync, timingSafeEqual } from "node:crypto";
import { DatabaseSync } from "node:sqlite";

const ROOT = dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 4173);
const HOST = process.env.HOST || "127.0.0.1";
const PROD = process.env.NODE_ENV === "production";
const DB_PATH = resolve(process.env.CDS_DB_PATH || resolve(ROOT, "data", "fieldnote.sqlite"));
mkdirSync(dirname(DB_PATH), { recursive: true });

const questionSeed = [...JSON.parse(readFileSync(resolve(ROOT, "content", "practice-questions.json"), "utf8")), ...JSON.parse(readFileSync(resolve(ROOT, "content", "expanded-practice-questions.json"), "utf8")), ...JSON.parse(readFileSync(resolve(ROOT, "content", "advanced-practice-questions.json"), "utf8"))];
const questionSeedByExam = [
  ...questionSeed,
  ...JSON.parse(readFileSync(resolve(ROOT, "content", "ib-acio-questions.json"), "utf8")),
  ...JSON.parse(readFileSync(resolve(ROOT, "content", "navy-ssc-questions.json"), "utf8")),
  ...JSON.parse(readFileSync(resolve(ROOT, "content", "kerala-si-prelims-questions.json"), "utf8")),
  ...JSON.parse(readFileSync(resolve(ROOT, "content", "kerala-si-mains-questions.json"), "utf8")),
  ...JSON.parse(readFileSync(resolve(ROOT, "content", "kerala-si-extra-questions.json"), "utf8"))
];
const exams = [
  ...JSON.parse(readFileSync(resolve(ROOT, "content", "exams.json"), "utf8")),
  ...JSON.parse(readFileSync(resolve(ROOT, "content", "kerala-si-exams.json"), "utf8"))
];
const retiredQuestions = JSON.parse(readFileSync(resolve(ROOT, "content", "kerala-si-retired.json"), "utf8"));
const examById = new Map(exams.map((exam) => [exam.id, exam]));
const dailyGkSeed = JSON.parse(readFileSync(resolve(ROOT, "content", "daily-gk.json"), "utf8"));
const lessons = JSON.parse(readFileSync(resolve(ROOT, "content", "lessons.json"), "utf8"));
const keralaSiLessons = JSON.parse(readFileSync(resolve(ROOT, "content", "kerala-si-lessons.json"), "utf8"));

const db = new DatabaseSync(DB_PATH);
db.exec("PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;");
db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  target TEXT NOT NULL DEFAULT 'IMA' CHECK(target IN ('IMA','OTA')),
  exam_id TEXT NOT NULL DEFAULT 'cds',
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
  exam_id TEXT NOT NULL DEFAULT 'cds',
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
  exam_id TEXT NOT NULL DEFAULT 'cds',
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
CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS visitor_pageviews (
  visitor_hash TEXT NOT NULL,
  visit_date TEXT NOT NULL,
  route TEXT NOT NULL,
  view_count INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY(visitor_hash,visit_date,route)
);
CREATE INDEX IF NOT EXISTS idx_attempts_user_date ON attempts(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_responses_question ON responses(question_id);
CREATE INDEX IF NOT EXISTS idx_questions_subject_topic ON questions(subject, topic, active);
CREATE INDEX IF NOT EXISTS idx_visitors_date ON visitor_pageviews(visit_date);
`);

if (!db.prepare("PRAGMA table_info(questions)").all().some((column) => column.name === "passage")) db.exec("ALTER TABLE questions ADD COLUMN passage TEXT");

// Additive migrations preserve existing student accounts, question history, and CDS progress.
if (!db.prepare("PRAGMA table_info(users)").all().some((column) => column.name === "exam_id")) db.exec("ALTER TABLE users ADD COLUMN exam_id TEXT NOT NULL DEFAULT 'cds'");
if (!db.prepare("PRAGMA table_info(questions)").all().some((column) => column.name === "exam_id")) db.exec("ALTER TABLE questions ADD COLUMN exam_id TEXT NOT NULL DEFAULT 'cds'");
if (!db.prepare("PRAGMA table_info(attempts)").all().some((column) => column.name === "exam_id")) db.exec("ALTER TABLE attempts ADD COLUMN exam_id TEXT NOT NULL DEFAULT 'cds'");
db.exec("CREATE INDEX IF NOT EXISTS idx_questions_exam_subject_topic ON questions(exam_id,subject,topic,active)");
db.exec("CREATE INDEX IF NOT EXISTS idx_attempts_user_exam_date ON attempts(user_id,exam_id,created_at)");

// Additive migration for databases created by earlier Fieldnote versions.
if (!db.prepare("PRAGMA table_info(questions)").all().some((column) => column.name === "daily_date")) {
  db.exec("ALTER TABLE questions ADD COLUMN daily_date TEXT");
}
db.exec("CREATE INDEX IF NOT EXISTS idx_questions_daily_date ON questions(daily_date, active)");

const analyticsConfig = process.env.CDS_ANALYTICS_SALT;
let analyticsSalt = analyticsConfig;
if (!analyticsSalt) {
  analyticsSalt = db.prepare("SELECT value FROM app_settings WHERE key='analytics_salt'").get()?.value;
  if (!analyticsSalt) {
    analyticsSalt = randomBytes(32).toString("hex");
    db.prepare("INSERT INTO app_settings(key,value) VALUES('analytics_salt',?)").run(analyticsSalt);
  }
}
const publicBaseUrl = process.env.PUBLIC_BASE_URL ? new URL(process.env.PUBLIC_BASE_URL).origin : null;

const seed = db.prepare(`INSERT OR IGNORE INTO questions
    (id,exam_id,subject,topic,concept,passage,prompt,options_json,answer_index,explanation,difficulty,source_type,source_name,source_url,rights_status,daily_date,created_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,NULL,?)`);
const dailySeed = db.prepare(`INSERT OR IGNORE INTO questions
    (id,exam_id,subject,topic,concept,passage,prompt,options_json,answer_index,explanation,difficulty,source_type,source_name,source_url,rights_status,daily_date,created_at)
    VALUES (?,'cds',?,?,?,?,?,?,?,?,?,'original',?,?, 'author_created',?,?)`);
const seedTime = new Date().toISOString();
db.exec("BEGIN IMMEDIATE");
try {
  for (const q of questionSeedByExam) {
    seed.run(q.id,q.examId || "cds",q.subject,q.topic,q.concept,q.passage || null,q.q ?? q.prompt,JSON.stringify(q.options),q.answer ?? q.answerIndex,q.explanation,q.difficulty || "Core",q.sourceType || "original",q.sourceName || "Fieldnote original practice",q.sourceUrl || null,q.rightsStatus || "author_created",seedTime);
  }
  for (const q of dailyGkSeed.questions) {
    dailySeed.run(q.id,q.subject,q.topic,q.concept,null,q.prompt,JSON.stringify(q.options),q.answerIndex,q.explanation,q.difficulty || "Core",q.sourceName,q.sourceUrl,dailyGkSeed.date,seedTime);
  }
  db.prepare("UPDATE questions SET prompt=? WHERE id=? AND source_type='original' AND rights_status='author_created'").run("In the sentence ‘the storm began to abate’, choose the word closest in meaning to ‘abate’.","x-vocabulary-001");
  db.exec("UPDATE questions SET topic='Indian history' WHERE topic='Modern history'");
  // Flawed or repeated early questions stay in the table for old results but are no longer served.
  const retire = db.prepare("UPDATE questions SET active=0 WHERE id=?");
  for (const id of Object.keys(retiredQuestions)) retire.run(id);
  db.exec("COMMIT");
} catch (error) {
  db.exec("ROLLBACK");
  throw error;
}

const authAttempts = new Map();
const AUTH_WINDOW = 15 * 60 * 1000;
const AUTH_LIMIT = 8;
const SESSION_DAYS = 14;
const COOKIE_NAME = "fieldnote_session";
const ADMIN_COOKIE_NAME = "fieldnote_admin_session";
const ADMIN_SESSION_SECONDS = 31536000;
const COMMON_TOPICS = ["Vocabulary","Grammar","Sentence completion","Comprehension","Indian polity","Indian history","Indian geography","General science","Arithmetic","Ratio and proportion","Profit and loss","Time and work","Simple interest","Speed, time and distance"];
const VISITOR_COOKIE_NAME = "fieldnote_visitor";

function sha256(value) {
  return createHash("sha256").update(value).digest("hex");
}
function passwordHash(password, salt) {
  return scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }).toString("hex");
}
function safeEqual(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && timingSafeEqual(left, right);
}
function cookieValue(req, name) {
  const header = req.headers.cookie || "";
  for (const part of header.split(";")) {
    const at = part.indexOf("=");
    if (at < 0) continue;
    if (part.slice(0, at).trim() === name) return decodeURIComponent(part.slice(at + 1).trim());
  }
  return null;
}
function appendCookie(res, value) {
  const existing = res.getHeader("Set-Cookie");
  const cookies = existing == null ? [] : Array.isArray(existing) ? existing : [existing];
  res.setHeader("Set-Cookie", [...cookies,value]);
}
function setCookie(res, token, maxAge) {
  const parts = [COOKIE_NAME + "=" + encodeURIComponent(token), "Path=/", "HttpOnly", "SameSite=Strict", "Max-Age=" + maxAge];
  if (PROD) parts.push("Secure");
  appendCookie(res,parts.join("; "));
}
function clearCookie(res) {
  const parts = [COOKIE_NAME + "=", "Path=/", "HttpOnly", "SameSite=Strict", "Max-Age=0"];
  if (PROD) parts.push("Secure");
  appendCookie(res,parts.join("; "));
}
function currentUser(req) {
  const token = cookieValue(req, COOKIE_NAME);
  if (!token) return null;
  const key = sha256(token);
  const session = db.prepare(`SELECT s.expires_at, u.id, u.username, u.display_name, u.target, u.exam_id
    FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=?`).get(key);
  if (!session) return null;
  if (session.expires_at < Date.now()) {
    db.prepare("DELETE FROM sessions WHERE token_hash=?").run(key);
    return null;
  }
  return { id: session.id, username: session.username, displayName: session.display_name, target: session.target, examId: session.exam_id };
}
function issueSession(res, userId) {
  const token = randomBytes(32).toString("base64url");
  const expires = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
  db.prepare("INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)")
    .run(sha256(token), userId, expires, new Date().toISOString());
  setCookie(res, token, SESSION_DAYS * 24 * 60 * 60);
}
function securityHeaders(res) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  res.setHeader("Content-Security-Policy", "default-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'");
  res.setHeader("Cache-Control", "no-store");
  if (PROD) res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
}
function send(res, status, body, headers = {}) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", ...headers });
  res.end(JSON.stringify(body));
}
function fail(res, status, error) {
  send(res, status, { error });
}
function checkOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    return new URL(origin).host === req.headers.host;
  } catch {
    return false;
  }
}
async function readJson(req, maxBytes = 1024 * 1024) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > maxBytes) throw Object.assign(new Error("Request body too large"), { status: 413 });
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
  } catch {
    throw Object.assign(new Error("Invalid JSON body"), { status: 400 });
  }
}
function rateLimited(req) {
  const key = req.socket.remoteAddress || "unknown";
  const now = Date.now();
  const list = (authAttempts.get(key) || []).filter((t) => now - t < AUTH_WINDOW);
  list.push(now);
  authAttempts.set(key, list);
  return list.length > AUTH_LIMIT;
}
function authRequired(user, res) {
  if (user) return true;
  fail(res, 401, "Sign in to continue.");
  return false;
}
function targetValid(target) {
  return target === "IMA" || target === "OTA";
}
function examValid(examId) {
  return typeof examId === "string" && examById.has(examId);
}
function activeExamId(value, user) {
  const examId = value || user.examId || "cds";
  if (!examValid(examId)) throw Object.assign(new Error("Choose an exam workspace from the exam selector."), { status:400 });
  if (examId !== user.examId) throw Object.assign(new Error("Select this exam in your workspace before opening its content."), { status:400 });
  return examId;
}
function shuffledQuestions(rows) {
  const shuffled = rows.slice();
  for (let i=shuffled.length-1;i>0;i--) { const j=Math.floor(Math.random()*(i+1)); [shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]]; }
  return shuffled;
}
function lessonCatalog(examId) {
  const exam = examById.get(examId);
  if (!exam) return [];
  if (exam.replaceCommonLessons) return keralaSiLessons[examId] || [];
  const mapped = lessons.map((lesson) => ({ ...lesson, subject: exam.commonSubjectMap[lesson.subject] || lesson.subject,
    topic: examId !== "cds" && lesson.topic === "Modern history" ? "Indian history" : lesson.topic }));
  return mapped.concat(exam.extraLessons || []);
}
function validIsoDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + "T00:00:00Z");
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0,10) === value;
}
function normalizeQuestion(q, dailyDate = null) {
  const allowedTypes = ["original","licensed","official"];
  const allowedRights = ["author_created","licensed","permission_granted"];
  if (!q || typeof q !== "object") throw new Error("Each question must be an object.");
  if (!allowedTypes.includes(q.sourceType) || !allowedRights.includes(q.rightsStatus)) throw new Error("Each question must include valid sourceType and rightsStatus values.");
  if ((q.sourceType === "original" && q.rightsStatus !== "author_created") ||
      (q.sourceType === "licensed" && q.rightsStatus !== "licensed") ||
      (q.sourceType === "official" && q.rightsStatus !== "permission_granted")) {
    throw new Error("Source type and rights status do not match. Official questions require permission_granted.");
  }
  const options = q.options;
  if (!Array.isArray(options) || options.length !== 4 || options.some((x) => typeof x !== "string" || !x.trim())) throw new Error("Questions need exactly four non-empty options.");
  if (!Number.isInteger(q.answerIndex) || q.answerIndex < 0 || q.answerIndex > 3) throw new Error("answerIndex must be 0, 1, 2, or 3.");
  for (const key of ["id","subject","topic","prompt","explanation","sourceName"]) {
    if (typeof q[key] !== "string" || !q[key].trim() || q[key].length > 6000) throw new Error("Invalid question field: " + key);
  }
  const examId = q.examId == null ? "cds" : q.examId;
  if (!examValid(examId)) throw new Error("Choose a valid examId for each question.");
  if (q.sourceUrl) { let parsed; try { parsed = new URL(q.sourceUrl); } catch { throw new Error("sourceUrl must be a valid HTTPS URL."); } if (parsed.protocol !== "https:") throw new Error("sourceUrl must use HTTPS."); }
  const paperYear = q.paperYear == null ? null : Number(q.paperYear);
  if (paperYear != null && (!Number.isInteger(paperYear) || paperYear < 1900 || paperYear > new Date().getFullYear() + 1)) throw new Error("Invalid paperYear.");
  if (q.sourceType === "official" && (paperYear == null || !q.paperSession)) throw new Error("Official paper questions require paperYear and paperSession metadata.");
  if (dailyDate !== null && !validIsoDate(dailyDate)) throw new Error("Daily GK date must use YYYY-MM-DD.");
  if (dailyDate !== null && examId !== "cds") throw new Error("Daily GK questions belong to the CDS study bank.");
  if (dailyDate !== null && (q.subject !== "General Knowledge" || q.topic !== "Daily GK")) throw new Error("Daily GK questions must use subject General Knowledge and topic Daily GK.");
  return {
    id:q.id.trim(), examId, subject:q.subject.trim(), topic:q.topic.trim(),
    concept:typeof q.concept === "string" ? q.concept.slice(0,180) : q.topic.trim(),
    passage:typeof q.passage === "string" ? q.passage.trim().slice(0,8000) : null,
    prompt:q.prompt.trim(), options, answerIndex:q.answerIndex, explanation:q.explanation.trim(),
    difficulty:typeof q.difficulty === "string" ? q.difficulty.slice(0,40) : "Core",
    sourceType:q.sourceType, sourceName:q.sourceName.trim(), sourceUrl:q.sourceUrl || null,
    rightsStatus:q.rightsStatus, paperYear, paperSession:typeof q.paperSession === "string" ? q.paperSession.slice(0,40) : null,
    paperSeries:typeof q.paperSeries === "string" ? q.paperSeries.slice(0,10) : null,
    dailyDate
  };
}
function saveQuestion(q) {
  db.prepare(`INSERT INTO questions
    (id,exam_id,subject,topic,concept,passage,prompt,options_json,answer_index,explanation,difficulty,source_type,source_name,source_url,rights_status,paper_year,paper_session,paper_series,daily_date,created_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    ON CONFLICT(id) DO UPDATE SET exam_id=excluded.exam_id,subject=excluded.subject,topic=excluded.topic,concept=excluded.concept,passage=excluded.passage,prompt=excluded.prompt,
    options_json=excluded.options_json,answer_index=excluded.answer_index,explanation=excluded.explanation,difficulty=excluded.difficulty,
    source_type=excluded.source_type,source_name=excluded.source_name,source_url=excluded.source_url,rights_status=excluded.rights_status,
    paper_year=excluded.paper_year,paper_session=excluded.paper_session,paper_series=excluded.paper_series,
    daily_date=COALESCE(excluded.daily_date,questions.daily_date),active=1`)
    .run(q.id,q.examId,q.subject,q.topic,q.concept,q.passage,q.prompt,JSON.stringify(q.options),q.answerIndex,q.explanation,q.difficulty,q.sourceType,q.sourceName,q.sourceUrl,q.rightsStatus,q.paperYear,q.paperSession,q.paperSeries,q.dailyDate || null,new Date().toISOString());
}
function questionPublic(row) {
  return { id:row.id,examId:row.exam_id,subject:row.subject,topic:row.topic,concept:row.concept,passage:row.passage,prompt:row.prompt,options:JSON.parse(row.options_json),
    difficulty:row.difficulty,sourceType:row.source_type,sourceName:row.source_name,sourceUrl:row.source_url,dailyDate:row.daily_date,paperYear:row.paper_year,paperSession:row.paper_session };
}
function getPatterns(examId) {
  const rows = db.prepare("SELECT topic,subject,paper_year,paper_session,COUNT(*) AS questions FROM questions WHERE exam_id=? AND active=1 AND paper_year IS NOT NULL AND paper_year < 2027 AND paper_session IS NOT NULL AND rights_status IN ('licensed','permission_granted') GROUP BY topic,subject,paper_year,paper_session ORDER BY paper_year DESC,paper_session DESC").all(examId);
  const papersBySubject = new Map();
  const topics = new Map();
  const yearSet = new Set();
  let newest = null;
  for (const row of rows) {
    const subjectKey = row.subject;
    const paperKey = row.paper_year + "-" + row.paper_session;
    yearSet.add(row.paper_year);
    newest = newest == null ? row.paper_year : Math.max(newest,row.paper_year);
    if (!papersBySubject.has(subjectKey)) papersBySubject.set(subjectKey,new Map());
    const subjectPapers = papersBySubject.get(subjectKey);
    if (!subjectPapers.has(paperKey)) subjectPapers.set(paperKey,{key:paperKey,year:row.paper_year,session:row.paper_session});
    const topicKey = subjectKey + "|" + row.topic;
    if (!topics.has(topicKey)) topics.set(topicKey,{topic:row.topic,subject:row.subject,seen:new Set(),totalQuestions:0,years:new Set()});
    const topic = topics.get(topicKey);
    topic.seen.add(paperKey);
    topic.totalQuestions += row.questions;
    topic.years.add(row.paper_year);
  }
  let paperTotal = 0;
  const bySubject = new Map();
  for (const [subject,paperMap] of papersBySubject.entries()) {
    const ordered = Array.from(paperMap.values()).sort((a,b)=>b.year-a.year || b.session.localeCompare(a.session));
    paperTotal += ordered.length;
    bySubject.set(subject,ordered);
  }
  const ranked = Array.from(topics.values()).map((topic)=>{
    const subjectPapers = bySubject.get(topic.subject) || [];
    const recentWindow = Math.min(5,subjectPapers.length);
    const recentSet = new Set(subjectPapers.slice(0,recentWindow).map((paper)=>paper.key));
    let recentCount = 0;
    for (const paper of recentSet) if (topic.seen.has(paper)) recentCount++;
    const papersSeen = subjectPapers.length;
    const recurrence = papersSeen ? topic.seen.size / papersSeen : 0;
    const recentRate = recentWindow ? recentCount / recentWindow : 0;
    const priorityScore = recurrence * .65 + recentRate * .35;
    const confidence = papersSeen >= 10 && topic.years.size >= 4 ? "High" : papersSeen >= 6 && topic.years.size >= 3 ? "Moderate" : "Low";
    return {topic:topic.topic,subject:topic.subject,paperCount:topic.seen.size,papersSeen,paperYears:topic.years.size,
      questionCount:topic.totalQuestions,averageQuestions:papersSeen?Math.round(topic.totalQuestions/papersSeen*10)/10:0,
      recentCount,recentWindow,recurrenceRate:Math.round(recurrence*100),recentRate:Math.round(recentRate*100),
      priorityScore:Math.round(priorityScore*100),confidence};
  }).sort((a,b)=>b.priorityScore-a.priorityScore || b.averageQuestions-a.averageQuestions);
  const ready = Array.from(bySubject.values()).some((papers)=>{
    const years = new Set(papers.map((paper)=>paper.year));
    return papers.length >= 6 && years.size >= 3;
  });
  return {ready,papers:paperTotal,years:yearSet.size,latestYear:newest,recentWindow:5,topics:ranked};
}
function getProgress(userId,examId) {
  const summary = db.prepare(`SELECT COUNT(*) AS sessions,COALESCE(SUM(total_questions),0) AS totalQuestions,
    COALESCE(SUM(correct_count),0) AS correct,COALESCE(SUM(wrong_count),0) AS wrong,
    COALESCE(SUM(unanswered_count),0) AS unanswered,COALESCE(AVG(score_percent),0) AS averageNet
    FROM attempts WHERE user_id=? AND exam_id=?`).get(userId,examId);
  const attempted = summary.correct + summary.wrong;
  const topics = db.prepare(`SELECT q.topic,q.subject,COUNT(*) AS total,
    SUM(CASE WHEN r.selected_index IS NOT NULL THEN 1 ELSE 0 END) AS attempted,
    SUM(CASE WHEN r.is_correct=1 THEN 1 ELSE 0 END) AS correct,
    SUM(CASE WHEN r.selected_index IS NOT NULL AND r.is_correct=0 THEN 1 ELSE 0 END) AS wrong,
    SUM(r.mark) AS netMarks
    FROM responses r JOIN attempts a ON a.id=r.attempt_id JOIN questions q ON q.id=r.question_id
    WHERE a.user_id=? AND a.exam_id=? AND q.exam_id=? GROUP BY q.subject,q.topic`).all(userId,examId,examId).map((t) => ({
      topic:t.topic,subject:t.subject,total:t.total,attempted:t.attempted,correct:t.correct,wrong:t.wrong,
      accuracy:t.attempted ? Math.round(t.correct/t.attempted*100) : null,
      netPercent:t.total ? Math.round(t.netMarks/t.total*100) : 0
    }));
  const recent = db.prepare(`SELECT id,label,target,total_questions AS total,correct_count AS correct,wrong_count AS wrong,
    unanswered_count AS unanswered,score_percent AS scorePercent,created_at AS createdAt
    FROM attempts WHERE user_id=? AND exam_id=? ORDER BY created_at DESC LIMIT 8`).all(userId,examId);
  const trend = db.prepare(`SELECT score_percent AS scorePercent,created_at AS createdAt,label FROM attempts
    WHERE user_id=? AND exam_id=? ORDER BY created_at DESC LIMIT 7`).all(userId,examId).reverse();
  return {
    summary:{sessions:summary.sessions,totalQuestions:summary.totalQuestions,correct:summary.correct,wrong:summary.wrong,
      unanswered:summary.unanswered,accuracy:attempted?Math.round(summary.correct/attempted*100):null,
      averageNet:summary.sessions?Math.round(summary.averageNet*100)/100:null},
    topics,recent,trend,patterns:getPatterns(examId)
  };
}
function validateAdminToken(req) {
  const expected = process.env.CDS_ADMIN_TOKEN;
  const supplied = req.headers["x-admin-token"] || cookieValue(req, ADMIN_COOKIE_NAME);
  if (!expected || !supplied) return false;
  return safeEqual(supplied, expected);
}
function getSessionHash(req) {
  const token = cookieValue(req, COOKIE_NAME);
  return token ? sha256(token) : null;
}
function parseTarget(value, user) {
  const target = value || user.target;
  if (!targetValid(target)) throw Object.assign(new Error("Choose IMA / INA / AFA or OTA."), { status:400 });
  return target;
}

async function handle(req, res) {
  securityHeaders(res);
  const url = new URL(req.url, "http://" + (req.headers.host || "localhost"));
  const path = url.pathname;
  const method = req.method || "GET";
  if (path === "/api/health" && method === "GET") return send(res, 200, { status:"ok", database:"connected", questions:db.prepare("SELECT COUNT(*) AS n FROM questions WHERE active=1").get().n });
  if (method === "GET" && path === "/robots.txt") {
    const sitemapLine = publicBaseUrl ? "Sitemap: " + publicBaseUrl + "/sitemap.xml\n" : "";
    const body = "User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /app\nDisallow: /admin\n" + sitemapLine;
    res.writeHead(200,{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"public, max-age=3600"});
    return res.end(body);
  }
  if (method === "GET" && path === "/sitemap.xml") {
    if (!publicBaseUrl) return res.writeHead(503,{"Content-Type":"text/plain; charset=utf-8"}).end("Set PUBLIC_BASE_URL to your public HTTPS domain before submitting this sitemap.");
    const locations = ["/","/cds-topic-analysis"].map((route) => "<url><loc>" + publicBaseUrl + route + "</loc></url>").join("");
    res.writeHead(200,{"Content-Type":"application/xml; charset=utf-8","Cache-Control":"public, max-age=3600"});
    return res.end("<?xml version=\"1.0\" encoding=\"UTF-8\"?><urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">" + locations + "</urlset>");
  }
  const staticRoutes = {"/":"index.html","/index.html":"index.html","/app":"app.html","/app/":"app.html","/cds-topic-analysis":"patterns.html","/admin":"admin.html","/styles.css":"styles.css","/app.js":"app.js","/landing.css":"landing.css","/owner.js":"owner.js","/visitor.js":"visitor.js","/site-preview.png":"site-preview.png","/favicon.svg":"favicon.svg","/favicon-32.png":"favicon-32.png","/icon-192.png":"icon-192.png","/icon-512.png":"icon-512.png","/icon-maskable-512.png":"icon-maskable-512.png","/apple-touch-icon.png":"apple-touch-icon.png","/manifest.webmanifest":"manifest.webmanifest"};
  if (method === "GET" && Object.prototype.hasOwnProperty.call(staticRoutes,path)) {
    const fileName = staticRoutes[path];
    const filePath = resolve(ROOT, "public", fileName);
    let body = readFileSync(filePath);
    if (extname(filePath) === ".html") body = Buffer.from(body.toString("utf8").replaceAll("{{PUBLIC_BASE_URL}}",publicBaseUrl || ("http://127.0.0.1:" + PORT)));
    const types = { ".html":"text/html; charset=utf-8", ".css":"text/css; charset=utf-8", ".js":"text/javascript; charset=utf-8", ".png":"image/png", ".svg":"image/svg+xml", ".webmanifest":"application/manifest+json" };
    if (path === "/app" || path === "/app/" || path === "/admin") res.setHeader("X-Robots-Tag","noindex, nofollow");
    res.writeHead(200, { "Content-Type":types[extname(filePath)] || "application/octet-stream", "Cache-Control":"public, max-age=300" });
    return res.end(body);
  }

  if (path.startsWith("/api/") && ["POST","PATCH","DELETE"].includes(method) && !checkOrigin(req)) return fail(res, 403, "Cross-origin request rejected.");

  if (path === "/api/analytics/visit" && method === "POST") {
    const body = await readJson(req,2048);
    const route = typeof body.route === "string" && /^(\/|\/cds-topic-analysis|app:(overview|daily|practice|study|progress|forecast|papers|common|ssb|quiz|result))$/.test(body.route) ? body.route : "/";
    let visitorToken = cookieValue(req,VISITOR_COOKIE_NAME);
    if (!visitorToken || !/^[A-Za-z0-9_-]{20,100}$/.test(visitorToken)) {
      visitorToken = randomBytes(24).toString("base64url");
      const parts = [VISITOR_COOKIE_NAME + "=" + visitorToken,"Path=/","HttpOnly","SameSite=Lax","Max-Age=31536000"];
      if (PROD) parts.push("Secure");
      appendCookie(res,parts.join("; "));
    }
    const visitorHash = sha256(analyticsSalt + ":" + visitorToken);
    const day = new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata"}).format(new Date());
    db.prepare(`INSERT INTO visitor_pageviews(visitor_hash,visit_date,route,view_count) VALUES(?,?,?,1)
      ON CONFLICT(visitor_hash,visit_date,route) DO UPDATE SET view_count=view_count+1`).run(visitorHash,day,route);
    return send(res,200,{ok:true});
  }
  if (path === "/api/admin/login" && method === "POST") {
    const expected = process.env.CDS_ADMIN_TOKEN;
    const body = await readJson(req,4096);
    if (!expected || !safeEqual(String(body.token || ""),expected)) return fail(res,403,"Valid admin token required.");
    const parts = [ADMIN_COOKIE_NAME + "=" + encodeURIComponent(expected),"Path=/","HttpOnly","SameSite=Strict","Max-Age=" + ADMIN_SESSION_SECONDS];
    if (PROD) parts.push("Secure");
    appendCookie(res,parts.join("; "));
    return send(res,200,{ok:true});
  }
  if (path === "/api/admin/metrics" && method === "GET") {
    if (!validateAdminToken(req)) return fail(res,403,"Valid admin token required.");
    const today = new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata"}).format(new Date());
    const visitors = db.prepare(`SELECT COUNT(DISTINCT visitor_hash) AS uniqueVisitors,
      COALESCE(SUM(view_count),0) AS pageViews FROM visitor_pageviews`).get();
    const current = db.prepare(`SELECT COUNT(DISTINCT visitor_hash) AS uniqueVisitors,
      COALESCE(SUM(view_count),0) AS pageViews FROM visitor_pageviews WHERE visit_date=?`).get(today);
    return send(res,200,{uniqueVisitors:visitors.uniqueVisitors,pageViews:visitors.pageViews,
      todayUniqueVisitors:current.uniqueVisitors,todayPageViews:current.pageViews,
      registeredAccounts:db.prepare("SELECT COUNT(*) AS n FROM users").get().n,
      completedSessions:db.prepare("SELECT COUNT(*) AS n FROM attempts").get().n,
      activeQuestions:db.prepare("SELECT COUNT(*) AS n FROM questions WHERE active=1").get().n});
  }

  if (path === "/api/auth/register" && method === "POST") {
    if (rateLimited(req)) return fail(res,429,"Too many sign-in attempts. Try again in 15 minutes.");
    const body = await readJson(req);
    const username = String(body.username || "").trim().toLowerCase();
    const displayName = String(body.displayName || "").trim();
    const password = String(body.password || "");
    if (!/^[a-z0-9_.-]{3,24}$/.test(username)) return fail(res,400,"Use a 3–24 character username with letters, numbers, dot, underscore, or hyphen.");
    if (displayName.length < 2 || displayName.length > 50) return fail(res,400,"Name must be between 2 and 50 characters.");
    if (password.length < 12 || password.length > 128) return fail(res,400,"Use a password between 12 and 128 characters.");
    if (db.prepare("SELECT 1 FROM users WHERE username=?").get(username)) return fail(res,409,"That username is already in use.");
    const id = randomUUID();
    const salt = randomBytes(16).toString("hex");
    const hash = passwordHash(password,salt);
    db.prepare("INSERT INTO users(id,username,display_name,password_salt,password_hash,target,created_at) VALUES(?,?,?,?,?,'IMA',?)")
      .run(id,username,displayName,salt,hash,new Date().toISOString());
    issueSession(res,id);
    return send(res,201,{user:{id,username,displayName,target:"IMA",examId:"cds"}});
  }
  if (path === "/api/auth/login" && method === "POST") {
    if (rateLimited(req)) return fail(res,429,"Too many sign-in attempts. Try again in 15 minutes.");
    const body = await readJson(req);
    const username = String(body.username || "").trim().toLowerCase();
    const password = String(body.password || "");
    const row = db.prepare("SELECT id,username,display_name,password_salt,password_hash,target,exam_id FROM users WHERE username=?").get(username);
    const salt = row ? row.password_salt : "fieldnote-static-dummy-salt";
    const derived = passwordHash(password.slice(0,128),salt);
    if (!row || !safeEqual(derived,row.password_hash)) return fail(res,401,"Username or password is incorrect.");
    issueSession(res,row.id);
    return send(res,200,{user:{id:row.id,username:row.username,displayName:row.display_name,target:row.target,examId:row.exam_id}});
  }
  if (path === "/api/auth/logout" && method === "POST") {
    const key = getSessionHash(req);
    if (key) db.prepare("DELETE FROM sessions WHERE token_hash=?").run(key);
    clearCookie(res);
    return send(res,200,{ok:true});
  }

  const user = currentUser(req);
  if (path === "/api/exams" && method === "GET") {
    if (!authRequired(user,res)) return;
    return send(res,200,{exams});
  }
  if (path === "/api/me" && method === "GET") return user ? send(res,200,{user}) : fail(res,401,"Sign in to continue.");
  if (path === "/api/me" && method === "PATCH") {
    if (!authRequired(user,res)) return;
    const body = await readJson(req);
    const target = body.target === undefined ? user.target : body.target;
    const examId = body.examId === undefined ? user.examId : body.examId;
    if (!targetValid(target)) return fail(res,400,"Invalid target academy.");
    if (!examValid(examId)) return fail(res,400,"Invalid exam selection.");
    db.prepare("UPDATE users SET target=?,exam_id=? WHERE id=?").run(target,examId,user.id);
    return send(res,200,{user:{...user,target,examId}});
  }
  if (path === "/api/account" && method === "DELETE") {
    if (!authRequired(user,res)) return;
    db.prepare("DELETE FROM users WHERE id=?").run(user.id);
    clearCookie(res);
    return send(res,200,{ok:true});
  }
  if (path === "/api/lessons" && method === "GET") {
    if (!authRequired(user,res)) return;
    const examId = activeExamId(url.searchParams.get("examId"),user);
    const catalog = lessonCatalog(examId);
    const visible = catalog.filter((l) => examId !== "cds" || user.target !== "OTA" || l.subject !== "Mathematics");
    const rows = db.prepare("SELECT subject,topic,COUNT(*) AS n FROM questions WHERE active=1 AND daily_date IS NULL AND exam_id=? GROUP BY subject,topic").all(examId);
    const counts = new Map(rows.map((row) => [row.subject + "|" + row.topic,row.n]));
    return send(res,200,{lessons:visible.map((l) => ({...l,questionCount:counts.get(l.subject + "|" + l.topic) || 0}))});
  }
  if (path === "/api/study-questions" && method === "GET") {
    if (!authRequired(user,res)) return;
    const examId = activeExamId(url.searchParams.get("examId"),user);
    if (!examId.startsWith("kerala-si-")) return fail(res,400,"Study-question review is available in the Kerala SI workspaces.");
    const subject = url.searchParams.get("subject"), topic = url.searchParams.get("topic");
    const offsetText = url.searchParams.get("offset") || "0", limitText = url.searchParams.get("limit") || "20";
    if (!/^\d+$/.test(offsetText) || Number(offsetText) > 10000) return fail(res,400,"Question offset must be from 0 to 10,000.");
    if (!/^\d+$/.test(limitText) || Number(limitText) < 1 || Number(limitText) > 50) return fail(res,400,"Question page size must be from 1 to 50.");
    const catalog = lessonCatalog(examId);
    if (subject && !catalog.some((lesson) => lesson.subject === subject)) return fail(res,400,"Invalid subject.");
    if (topic && !catalog.some((lesson) => lesson.topic === topic && (!subject || lesson.subject === subject))) return fail(res,400,"Invalid topic.");
    const clauses = ["active=1","exam_id=?","daily_date IS NULL"];
    const params = [examId];
    if (subject) { clauses.push("subject=?"); params.push(subject); }
    if (topic) { clauses.push("topic=?"); params.push(topic); }
    const where = clauses.join(" AND "), total = db.prepare("SELECT COUNT(*) AS n FROM questions WHERE " + where).get(...params).n;
    const questions = db.prepare("SELECT * FROM questions WHERE " + where + " ORDER BY concept='Likely question' DESC,subject,topic,id LIMIT ? OFFSET ?").all(...params,Number(limitText),Number(offsetText));
    return send(res,200,{examId,topic,subject,offset:Number(offsetText),limit:Number(limitText),total,questions:questions.map((row) => ({...questionPublic(row),answerIndex:row.answer_index,answerText:JSON.parse(row.options_json)[row.answer_index],explanation:row.explanation}))});
  }
  if (path === "/api/daily-gk" && method === "GET") {
    if (!authRequired(user,res)) return;
    const examId = activeExamId(url.searchParams.get("examId"),user);
    if (examId !== "cds") return send(res,200,{date:null,questionCount:0,unseenCount:0,sources:[]});
    const latest = db.prepare("SELECT MAX(daily_date) AS date,COUNT(*) AS questionCount FROM questions WHERE exam_id='cds' AND active=1 AND daily_date IS NOT NULL AND daily_date=(SELECT MAX(daily_date) FROM questions WHERE exam_id='cds' AND active=1 AND daily_date IS NOT NULL)").get();
    if (!latest.date) return send(res,200,{date:null,questionCount:0,unseenCount:0,sources:[]});
    const sources = db.prepare("SELECT DISTINCT source_name AS name,source_url AS url FROM questions WHERE exam_id='cds' AND active=1 AND daily_date=? AND source_url IS NOT NULL ORDER BY source_name").all(latest.date);
    const seen = db.prepare("SELECT COUNT(*) AS n FROM question_exposures e JOIN questions q ON q.id=e.question_id WHERE e.user_id=? AND q.exam_id='cds' AND q.daily_date=?").get(user.id,latest.date).n;
    return send(res,200,{date:latest.date,questionCount:latest.questionCount,unseenCount:latest.questionCount-seen,sources});
  }
  if (path === "/api/papers" && method === "GET") {
    if (!authRequired(user,res)) return;
    const examId = activeExamId(url.searchParams.get("examId"),user);
    const exam = examById.get(examId);
    return send(res,200,{examId,sourceNote:exam.sourceNote,selectionNote:exam.selectionNote,sources:exam.sources});
  }
  if (path === "/api/progress" && method === "GET") {
    if (!authRequired(user,res)) return;
    const examId = activeExamId(url.searchParams.get("examId"),user);
    return send(res,200,getProgress(user.id,examId));
  }
  if (path === "/api/questions" && method === "GET") {
    if (!authRequired(user,res)) return;
    const examId = activeExamId(url.searchParams.get("examId"),user);
    const exam = examById.get(examId);
    const target = parseTarget(url.searchParams.get("target"),user);
    const subject = url.searchParams.get("subject");
    const topic = url.searchParams.get("topic");
    const dailyDate = url.searchParams.get("dailyDate");
    const common = url.searchParams.get("common") === "1";
    const requested = url.searchParams.get("count");
    const catalog = lessonCatalog(examId);
    if (subject && !catalog.some((lesson) => lesson.subject === subject)) return fail(res,400,"Invalid subject.");
    if (requested !== null && (!/^\d+$/.test(requested) || Number(requested)<1 || Number(requested)>100)) return fail(res,400,"Question count must be from 1 to 100.");
    if (common && dailyDate !== null) return fail(res,400,"Common practice cannot be combined with Daily GK.");
    if (common && topic && !COMMON_TOPICS.includes(topic)) return fail(res,400,"Choose a topic shared by CDS, IB ACIO, and Navy preparation.");
    const clauses = ["active=1","exam_id=?"];
    const params = [examId];
    if (examId === "cds" && target === "OTA") clauses.push("subject<>'Mathematics'");
    if (dailyDate !== null) {
      if (!validIsoDate(dailyDate)) return fail(res,400,"Daily GK date must use YYYY-MM-DD.");
      if (examId !== "cds") return fail(res,400,"Daily GK is available in the CDS workspace.");
      clauses.push("daily_date=?"); params.push(dailyDate);
    } else clauses.push("daily_date IS NULL");
    if (subject) { clauses.push("subject=?"); params.push(subject); }
    if (topic) { clauses.push("topic=?"); params.push(topic); }
    if (common) { clauses.push("topic IN (" + COMMON_TOPICS.map(() => "?").join(",") + ")"); params.push(...COMMON_TOPICS); }
    const filter = clauses.join(" AND ");
    if (requested === null) return send(res,200,{questions:db.prepare("SELECT * FROM questions WHERE " + filter + " ORDER BY subject,topic,id").all(...params).map(questionPublic),target});
    const count = Number(requested), available = db.prepare("SELECT COUNT(*) AS n FROM questions WHERE " + filter).get(...params).n;
    const unseen = db.prepare("SELECT COUNT(*) AS n FROM questions WHERE " + filter + " AND NOT EXISTS (SELECT 1 FROM question_exposures e WHERE e.user_id=? AND e.question_id=questions.id)").get(...params,user.id).n;
    const freshIds = (limit, extra = [], extraParams = [], excluded = []) => {
      const filters = [...clauses,...extra,"NOT EXISTS (SELECT 1 FROM question_exposures e WHERE e.user_id=? AND e.question_id=questions.id)"];
      const binds = [...params,...extraParams,user.id];
      if (excluded.length) { filters.push("id NOT IN (" + excluded.map(() => "?").join(",") + ")"); binds.push(...excluded); }
      return db.prepare("SELECT id FROM questions WHERE " + filters.join(" AND ") + " ORDER BY RANDOM() LIMIT ?").all(...binds,limit);
    };
    let selected;
    if (!common && topic === null && dailyDate === null && count === exam.mixedCount && exam.sections.length) {
      selected = [];
      for (const section of exam.sections) {
        const extra = ["subject=?"], extraParams = [section.subject];
        if (section.topic) { extra.push("topic=?"); extraParams.push(section.topic); }
        selected.push(...freshIds(section.count,extra,extraParams));
      }
      if (selected.length < count) selected.push(...freshIds(count-selected.length,[],[],selected.map((row)=>row.id)));
      selected = shuffledQuestions(selected);
    } else selected = freshIds(count);
    const ids = selected.map((row) => row.id);
    const byId = ids.length ? new Map(db.prepare("SELECT * FROM questions WHERE id IN (" + ids.map(() => "?").join(",") + ")").all(...ids).map((row) => [row.id,row])) : new Map();
    const questions = ids.map((id) => byId.get(id)).filter(Boolean);
    const exposedAt = new Date().toISOString();
    const markExposed = db.prepare("INSERT OR IGNORE INTO question_exposures(user_id,question_id,first_seen_at) VALUES(?,?,?)");
    for (const question of questions) markExposed.run(user.id,question.id,exposedAt);
    return send(res,200,{examId,questions:questions.map(questionPublic),target,requested:count,available,unseen});
  }
  if (path === "/api/attempts" && method === "POST") {
    if (!authRequired(user,res)) return;
    const body = await readJson(req);
    const examId = body.examId || user.examId;
    if (!examValid(examId) || examId !== user.examId) return fail(res,400,"Choose the active exam before submitting this session.");
    const exam = examById.get(examId);
    const target = parseTarget(null,user);
    const ids = Array.isArray(body.questionIds) ? body.questionIds : [];
    if (ids.length < 1 || ids.length > 100 || new Set(ids).size !== ids.length || ids.some((id) => typeof id !== "string")) return fail(res,400,"Invalid question list.");
    const questions = ids.map((id) => db.prepare("SELECT * FROM questions WHERE id=?").get(id));
    if (questions.some((q) => !q || q.exam_id !== examId) || (examId === "cds" && target === "OTA" && questions.some((q) => q.subject === "Mathematics"))) return fail(res,400,"The question set is unavailable for this exam target.");
    const answers = body.answers && typeof body.answers === "object" ? body.answers : {};
    const mode = body.mode === "common" ? "common" : body.mode === "topic" ? "topic" : body.mode === "daily" ? "daily" : "mixed";
    if (mode === "common" && questions.some((q) => q.daily_date !== null || !COMMON_TOPICS.includes(q.topic))) return fail(res,400,"A common test can contain only shared-topic questions.");
    let correct = 0, wrong = 0, unanswered = 0, scoreMarks = 0;
    const reviewed = questions.map((q) => {
      const raw = answers[q.id];
      const selected = raw === null || raw === undefined ? null : Number(raw);
      if (selected !== null && (!Number.isInteger(selected) || selected < 0 || selected > 3)) throw Object.assign(new Error("Invalid selected answer."), { status:400 });
      const isCorrect = selected !== null && selected === q.answer_index;
      const mark = selected === null ? 0 : isCorrect ? 1 : mode === "common" ? 0 : -exam.negativeMark;
      if (selected === null) unanswered++; else if (isCorrect) correct++; else wrong++;
      scoreMarks += mark;
      return { q, selected, isCorrect, mark };
    });
    const label = String(body.label || (mode === "common" ? "Common Test" : mode === "topic" ? "Topic practice" : mode === "daily" ? "Daily GK" : "Mixed mini mock")).slice(0,80);
    const id = randomUUID();
    const createdAt = new Date().toISOString();
    const scorePercent = scoreMarks / questions.length * 100;
    db.exec("BEGIN IMMEDIATE");
    try {
      db.prepare(`INSERT INTO attempts(id,user_id,exam_id,target,mode,label,total_questions,correct_count,wrong_count,unanswered_count,score_marks,score_percent,created_at)
        VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(id,user.id,examId,target,mode,label,questions.length,correct,wrong,unanswered,scoreMarks,scorePercent,createdAt);
      const saveResponse = db.prepare("INSERT INTO responses(attempt_id,question_id,selected_index,is_correct,mark) VALUES(?,?,?,?,?)");
      for (const item of reviewed) saveResponse.run(id,item.q.id,item.selected,item.isCorrect?1:0,item.mark);
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
    return send(res,201,{attempt:{id,examId,label,target,mode,total:questions.length,correct,wrong,unanswered,scoreMarks,scorePercent,createdAt,negativeMark:mode === "common" ? 0 : exam.negativeMark},
      questions:reviewed.map(({q,selected,isCorrect,mark}) => ({...questionPublic(q),selectedIndex:selected,correctAnswerIndex:q.answer_index,isCorrect,mark,explanation:q.explanation,answerText:JSON.parse(q.options_json)[q.answer_index]}))});
  }
  if (path === "/api/admin/daily-gk/import" && method === "POST") {
    if (!validateAdminToken(req)) return fail(res,403,"Valid admin token required.");
    const body = await readJson(req,5*1024*1024);
    if (!Array.isArray(body.questions) || body.questions.length < 1 || body.questions.length > 100) return fail(res,400,"Provide 1–100 daily questions.");
    if (!validIsoDate(body.date)) return fail(res,400,"Provide a valid batch date in YYYY-MM-DD format.");
    let normalized;
    try { normalized = body.questions.map((q) => normalizeQuestion(q,body.date)); }
    catch (error) { return fail(res,400,error.message); }
    if (normalized.some((q) => !q.sourceUrl)) return fail(res,400,"Every Daily GK question needs a source URL.");
    db.exec("BEGIN IMMEDIATE");
    try { for (const q of normalized) saveQuestion(q); db.exec("COMMIT"); }
    catch (error) { db.exec("ROLLBACK"); throw error; }
    return send(res,200,{imported:normalized.length,date:body.date});
  }
  if (path === "/api/admin/questions/import" && method === "POST") {
    if (!validateAdminToken(req)) return fail(res,403,"Valid admin token required.");
    const body = await readJson(req,5*1024*1024);
    if (!Array.isArray(body.questions) || body.questions.length < 1 || body.questions.length > 500) return fail(res,400,"Provide 1–500 questions.");
    let normalized;
    try { normalized = body.questions.map((q) => normalizeQuestion(q)); } catch (error) { return fail(res,400,error.message); }
    db.exec("BEGIN IMMEDIATE");
    try { for (const q of normalized) saveQuestion(q); db.exec("COMMIT"); }
    catch (error) { db.exec("ROLLBACK"); throw error; }
    return send(res,200,{imported:normalized.length});
  }

  return fail(res,404,"Not found.");
}

const server = createServer((req,res) => {
  securityHeaders(res);
  handle(req,res).catch((error) => {
    if (res.headersSent) { res.destroy(); return; }
    const status = error.status || 500;
    if (status >= 500) console.error(error);
    fail(res,status,status >= 500 ? "The server could not complete this request." : error.message);
  });
});
server.listen(PORT,HOST,() => console.log("Fieldnote listening on http://" + HOST + ":" + PORT + " using " + DB_PATH));
process.on("SIGINT",() => { db.close(); server.close(() => process.exit(0)); });
process.on("SIGTERM",() => { db.close(); server.close(() => process.exit(0)); });
