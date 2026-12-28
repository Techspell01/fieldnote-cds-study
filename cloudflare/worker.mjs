import lessons from "../content/lessons.json" with { type: "json" };
import commonExams from "../content/exams.json" with { type: "json" };
import keralaSiExams from "../content/kerala-si-exams.json" with { type: "json" };
import keralaSiLessons from "../content/kerala-si-lessons.json" with { type: "json" };

const exams = [...commonExams, ...keralaSiExams];
const examById = new Map(exams.map((exam) => [exam.id, exam]));

const SESSION_COOKIE = "fieldnote_session";
const VISITOR_COOKIE = "fieldnote_visitor";
const ADMIN_COOKIE = "fieldnote_admin_session";
const SESSION_SECONDS = 1209600;
const ADMIN_SESSION_SECONDS = 31536000;
const COMMON_TOPICS = ["Vocabulary","Grammar","Sentence completion","Comprehension","Indian polity","Indian history","Indian geography","General science","Arithmetic","Ratio and proportion","Profit and loss","Time and work","Simple interest","Speed, time and distance"];
const AUTH_WINDOW = 900000;
const AUTH_LIMIT = 8;
const attemptsByClient = new Map();
const encoder = new TextEncoder();
const staticRoutes = {
  "/": "/index.html", "/index.html": "/index.html", "/app": "/app.html", "/app/": "/app.html",
  "/cds-topic-analysis": "/patterns.html", "/admin": "/admin.html", "/styles.css": "/styles.css",
  "/app.js": "/app.js", "/landing.css": "/landing.css", "/owner.js": "/owner.js",
  "/visitor.js": "/visitor.js", "/site-preview.png": "/site-preview.png", "/favicon.ico": "/favicon-32.png"
};

function reply(status, body, headers = {}) {
  const out = new Headers(headers);
  out.set("Content-Type", "application/json; charset=utf-8");
  return new Response(JSON.stringify(body), { status, headers: out });
}
function fail(status, error) { return reply(status, { error }); }
function protect(response, path) {
  const h = new Headers(response.headers);
  h.set("X-Content-Type-Options", "nosniff");
  h.set("X-Frame-Options", "DENY");
  h.set("Referrer-Policy", "strict-origin-when-cross-origin");
  h.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  h.set("Content-Security-Policy", "default-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'");
  h.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  if (path.startsWith("/api/") || path === "/app" || path === "/app/" || path === "/admin") h.set("Cache-Control", "no-store");
  if (path === "/app" || path === "/app/" || path === "/admin") h.set("X-Robots-Tag", "noindex, nofollow");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers: h });
}
function hex(bytes) { return Array.from(bytes, (n) => n.toString(16).padStart(2, "0")).join(""); }
function randomHex(size) { return hex(crypto.getRandomValues(new Uint8Array(size))); }
function randomToken(size = 32) {
  let raw = "";
  for (const byte of crypto.getRandomValues(new Uint8Array(size))) raw += String.fromCharCode(byte);
  return btoa(raw).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
async function digest(value) { return hex(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(value)))); }
async function passwordHash(password, salt) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
  const result = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: encoder.encode(salt), iterations: 100000, hash: "SHA-256" }, key, 256);
  return hex(new Uint8Array(result));
}
function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i++) mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return mismatch === 0;
}
function cookie(request, name) {
  for (const part of (request.headers.get("Cookie") || "").split(";")) {
    const index = part.indexOf("=");
    if (index >= 0 && part.slice(0, index).trim() === name) {
      try { return decodeURIComponent(part.slice(index + 1).trim()); } catch { return null; }
    }
  }
  return null;
}
function setCookie(name, value, age, httpOnly = true, site = "Strict", secure = true) {
  const parts = [name + "=" + encodeURIComponent(value), "Path=/", "SameSite=" + site, "Max-Age=" + age];
  if (secure) parts.push("Secure");
  if (httpOnly) parts.push("HttpOnly");
  return parts.join("; ");
}
function validAdminToken(request, env) {
  const supplied = request.headers.get("X-Admin-Token") || cookie(request, ADMIN_COOKIE);
  return Boolean(env.CDS_ADMIN_TOKEN && supplied && safeEqual(supplied, env.CDS_ADMIN_TOKEN));
}
async function readJson(request, limit = 1048576) {
  if (Number(request.headers.get("Content-Length") || 0) > limit) throw Object.assign(new Error("Request body too large"), { status: 413 });
  const text = await request.text();
  if (encoder.encode(text).byteLength > limit) throw Object.assign(new Error("Request body too large"), { status: 413 });
  try { return JSON.parse(text || "{}"); } catch { throw Object.assign(new Error("Invalid JSON body"), { status: 400 }); }
}
function validDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(value + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}
function todayIndia() { return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date()); }
function targetValid(value) { return value === "IMA" || value === "OTA"; }
function examValid(value) { return typeof value === "string" && examById.has(value); }
function activeExamId(value, user) {
  const examId = value || user.examId || "cds";
  if (!examValid(examId)) throw Object.assign(new Error("Choose an exam workspace from the exam selector."), { status: 400 });
  if (examId !== user.examId) throw Object.assign(new Error("Select this exam in your workspace before opening its content."), { status: 400 });
  return examId;
}
function lessonCatalog(examId) {
  const exam = examById.get(examId);
  if (!exam) return [];
  if (exam.replaceCommonLessons) return keralaSiLessons[examId] || [];
  return lessons.map((item) => ({ ...item, subject: exam.commonSubjectMap[item.subject] || item.subject,
    topic: examId !== "cds" && item.topic === "Modern history" ? "Indian history" : item.topic })).concat(exam.extraLessons || []);
}
function shuffle(rows) {
  const out = rows.slice();
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}
function chooseTarget(value, user) {
  const target = value || user.target;
  if (!targetValid(target)) throw Object.assign(new Error("Choose IMA / INA / AFA or OTA."), { status: 400 });
  return target;
}
function publicQuestion(row) {
  return { id: row.id, examId: row.exam_id, subject: row.subject, topic: row.topic, concept: row.concept, passage: row.passage,
    prompt: row.prompt, options: JSON.parse(row.options_json), difficulty: row.difficulty,
    sourceType: row.source_type, sourceName: row.source_name, sourceUrl: row.source_url,
    dailyDate: row.daily_date, paperYear: row.paper_year, paperSession: row.paper_session };
}
function rateLimited(request) {
  const key = request.headers.get("CF-Connecting-IP") || "unknown";
  const now = Date.now();
  const recent = (attemptsByClient.get(key) || []).filter((n) => now - n < AUTH_WINDOW);
  recent.push(now); attemptsByClient.set(key, recent);
  return recent.length > AUTH_LIMIT;
}
async function signedInUser(request, db) {
  const token = cookie(request, SESSION_COOKIE);
  if (!token) return null;
  const tokenHash = await digest(token);
  const row = await db.prepare("SELECT s.expires_at,u.id,u.username,u.display_name,u.target,u.exam_id FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=?").bind(tokenHash).first();
  if (!row) return null;
  if (row.expires_at < Date.now()) {
    await db.prepare("DELETE FROM sessions WHERE token_hash=?").bind(tokenHash).run();
    return null;
  }
  return { id: row.id, username: row.username, displayName: row.display_name, target: row.target, examId: row.exam_id };
}
function normalizeQuestion(q, dailyDate = null) {
  const types = ["original", "licensed", "official"], rights = ["author_created", "licensed", "permission_granted"];
  if (!q || typeof q !== "object") throw new Error("Each question must be an object.");
  if (!types.includes(q.sourceType) || !rights.includes(q.rightsStatus)) throw new Error("Each question must include valid sourceType and rightsStatus values.");
  if ((q.sourceType === "original" && q.rightsStatus !== "author_created") ||
      (q.sourceType === "licensed" && q.rightsStatus !== "licensed") ||
      (q.sourceType === "official" && q.rightsStatus !== "permission_granted")) throw new Error("Source type and rights status do not match.");
  if (!Array.isArray(q.options) || q.options.length !== 4 || q.options.some((x) => typeof x !== "string" || !x.trim())) throw new Error("Questions need exactly four non-empty options.");
  if (!Number.isInteger(q.answerIndex) || q.answerIndex < 0 || q.answerIndex > 3) throw new Error("answerIndex must be 0, 1, 2, or 3.");
  for (const key of ["id", "subject", "topic", "prompt", "explanation", "sourceName"]) {
    if (typeof q[key] !== "string" || !q[key].trim() || q[key].length > 6000) throw new Error("Invalid question field: " + key);
  }
  if (q.sourceUrl) {
    let parsed;
    try { parsed = new URL(q.sourceUrl); } catch { throw new Error("sourceUrl must be a valid HTTPS URL."); }
    if (parsed.protocol !== "https:") throw new Error("sourceUrl must use HTTPS.");
  }
  const paperYear = q.paperYear == null ? null : Number(q.paperYear);
  if (paperYear != null && (!Number.isInteger(paperYear) || paperYear < 1900 || paperYear > new Date().getFullYear() + 1)) throw new Error("Invalid paperYear.");
  if (q.sourceType === "official" && (paperYear == null || !q.paperSession)) throw new Error("Official paper questions require paperYear and paperSession metadata.");
  const examId = q.examId == null ? "cds" : q.examId;
  if (!examValid(examId)) throw new Error("Choose a valid examId for each question.");
  if (dailyDate !== null && !validDate(dailyDate)) throw new Error("Daily GK date must use YYYY-MM-DD.");
  if (dailyDate !== null && (q.subject !== "General Knowledge" || q.topic !== "Daily GK")) throw new Error("Daily GK questions must use subject General Knowledge and topic Daily GK.");
  if (dailyDate !== null && examId !== "cds") throw new Error("Daily GK questions belong to the CDS study bank.");
  return { id: q.id.trim(), examId, subject: q.subject.trim(), topic: q.topic.trim(),
    concept: typeof q.concept === "string" ? q.concept.slice(0, 180) : q.topic.trim(),
    passage: typeof q.passage === "string" ? q.passage.trim().slice(0, 8000) : null,
    prompt: q.prompt.trim(), options: q.options, answerIndex: q.answerIndex, explanation: q.explanation.trim(),
    difficulty: typeof q.difficulty === "string" ? q.difficulty.slice(0, 40) : "Core",
    sourceType: q.sourceType, sourceName: q.sourceName.trim(), sourceUrl: q.sourceUrl || null,
    rightsStatus: q.rightsStatus, paperYear,
    paperSession: typeof q.paperSession === "string" ? q.paperSession.slice(0, 40) : null,
    paperSeries: typeof q.paperSeries === "string" ? q.paperSeries.slice(0, 10) : null, dailyDate };
}
function saveQuestion(db, q) {
  const sql = "INSERT INTO questions (id,exam_id,subject,topic,concept,passage,prompt,options_json,answer_index,explanation,difficulty,source_type,source_name,source_url,rights_status,paper_year,paper_session,paper_series,daily_date,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET exam_id=excluded.exam_id,subject=excluded.subject,topic=excluded.topic,concept=excluded.concept,passage=excluded.passage,prompt=excluded.prompt,options_json=excluded.options_json,answer_index=excluded.answer_index,explanation=excluded.explanation,difficulty=excluded.difficulty,source_type=excluded.source_type,source_name=excluded.source_name,source_url=excluded.source_url,rights_status=excluded.rights_status,paper_year=excluded.paper_year,paper_session=excluded.paper_session,paper_series=excluded.paper_series,daily_date=COALESCE(excluded.daily_date,questions.daily_date),active=1";
  return db.prepare(sql).bind(q.id, q.examId, q.subject, q.topic, q.concept, q.passage, q.prompt, JSON.stringify(q.options),
    q.answerIndex, q.explanation, q.difficulty, q.sourceType, q.sourceName, q.sourceUrl, q.rightsStatus,
    q.paperYear, q.paperSession, q.paperSeries, q.dailyDate, new Date().toISOString());
}
function patternsStatement(db, examId) {
  return db.prepare("SELECT topic,subject,paper_year,paper_session,COUNT(*) AS questions FROM questions WHERE exam_id=? AND active=1 AND paper_year IS NOT NULL AND paper_year<2027 AND paper_session IS NOT NULL AND rights_status IN ('licensed','permission_granted') GROUP BY topic,subject,paper_year,paper_session ORDER BY paper_year DESC,paper_session DESC").bind(examId);
}
async function getPatterns(db, examId) {
  return buildPatterns((await patternsStatement(db, examId).all()).results || []);
}
function buildPatterns(rows) {
  const papers = new Map(), topics = new Map(), years = new Set();
  let latestYear = null;
  for (const row of rows) {
    const paperKey = row.paper_year + "-" + row.paper_session;
    years.add(row.paper_year); latestYear = latestYear === null ? row.paper_year : Math.max(latestYear, row.paper_year);
    if (!papers.has(row.subject)) papers.set(row.subject, new Map());
    papers.get(row.subject).set(paperKey, { key: paperKey, year: row.paper_year, session: row.paper_session });
    const key = row.subject + "|" + row.topic;
    if (!topics.has(key)) topics.set(key, { topic: row.topic, subject: row.subject, seen: new Set(), total: 0, years: new Set() });
    const entry = topics.get(key); entry.seen.add(paperKey); entry.total += row.questions; entry.years.add(row.paper_year);
  }
  const ranked = [];
  for (const topic of topics.values()) {
    const subjectPapers = Array.from(papers.get(topic.subject).values()).sort((a, b) => b.year - a.year || b.session.localeCompare(a.session));
    const recentWindow = Math.min(5, subjectPapers.length), recentSet = new Set(subjectPapers.slice(0, recentWindow).map((x) => x.key));
    let recentCount = 0; for (const key of recentSet) if (topic.seen.has(key)) recentCount++;
    const recurrence = subjectPapers.length ? topic.seen.size / subjectPapers.length : 0;
    const recentRate = recentWindow ? recentCount / recentWindow : 0;
    ranked.push({ topic: topic.topic, subject: topic.subject, paperCount: topic.seen.size, papersSeen: subjectPapers.length,
      paperYears: topic.years.size, questionCount: topic.total,
      averageQuestions: subjectPapers.length ? Math.round(topic.total / subjectPapers.length * 10) / 10 : 0,
      recentCount, recentWindow, recurrenceRate: Math.round(recurrence * 100), recentRate: Math.round(recentRate * 100),
      priorityScore: Math.round((recurrence * .65 + recentRate * .35) * 100),
      confidence: subjectPapers.length >= 10 && topic.years.size >= 4 ? "High" : subjectPapers.length >= 6 && topic.years.size >= 3 ? "Moderate" : "Low" });
  }
  const subjectMaps = Array.from(papers.values()), paperCount = subjectMaps.reduce((sum, map) => sum + map.size, 0);
  ranked.sort((a, b) => b.priorityScore - a.priorityScore || b.averageQuestions - a.averageQuestions);
  const ready = subjectMaps.some((map) => map.size >= 6 && new Set(Array.from(map.values()).map((x) => x.year)).size >= 3);
  return { ready, papers: paperCount, years: years.size, latestYear, recentWindow: 5, topics: ranked };
}
async function getProgress(db, userId, examId) {
  // One D1 round trip instead of five: each sequential query cost a network hop to the database.
  const [summaryResult, topicsResult, recentResult, trendResult, patternResult] = await db.batch([
    db.prepare("SELECT COUNT(*) AS sessions,COALESCE(SUM(total_questions),0) AS totalQuestions,COALESCE(SUM(correct_count),0) AS correct,COALESCE(SUM(wrong_count),0) AS wrong,COALESCE(SUM(unanswered_count),0) AS unanswered,COALESCE(AVG(score_percent),0) AS averageNet FROM attempts WHERE user_id=? AND exam_id=?").bind(userId,examId),
    db.prepare("SELECT q.topic,q.subject,COUNT(*) AS total,SUM(CASE WHEN r.selected_index IS NOT NULL THEN 1 ELSE 0 END) AS attempted,SUM(CASE WHEN r.is_correct=1 THEN 1 ELSE 0 END) AS correct,SUM(CASE WHEN r.selected_index IS NOT NULL AND r.is_correct=0 THEN 1 ELSE 0 END) AS wrong,SUM(r.mark) AS netMarks FROM responses r JOIN attempts a ON a.id=r.attempt_id JOIN questions q ON q.id=r.question_id WHERE a.user_id=? AND a.exam_id=? AND q.exam_id=? GROUP BY q.subject,q.topic").bind(userId,examId,examId),
    db.prepare("SELECT id,label,target,total_questions AS total,correct_count AS correct,wrong_count AS wrong,unanswered_count AS unanswered,score_percent AS scorePercent,created_at AS createdAt FROM attempts WHERE user_id=? AND exam_id=? ORDER BY created_at DESC LIMIT 8").bind(userId,examId),
    db.prepare("SELECT score_percent AS scorePercent,created_at AS createdAt,label FROM attempts WHERE user_id=? AND exam_id=? ORDER BY created_at DESC LIMIT 7").bind(userId,examId),
    patternsStatement(db, examId)
  ]);
  const summary = summaryResult.results[0];
  const topics = topicsResult.results || [], recent = recentResult.results || [], trend = trendResult.results || [];
  const attempted = summary.correct + summary.wrong;
  return { summary: { sessions: summary.sessions, totalQuestions: summary.totalQuestions, correct: summary.correct,
    wrong: summary.wrong, unanswered: summary.unanswered, accuracy: attempted ? Math.round(summary.correct / attempted * 100) : null,
    averageNet: summary.sessions ? Math.round(summary.averageNet * 100) / 100 : null },
    topics: topics.map((t) => ({ topic: t.topic, subject: t.subject, total: t.total, attempted: t.attempted,
      correct: t.correct, wrong: t.wrong, accuracy: t.attempted ? Math.round(t.correct / t.attempted * 100) : null,
      netPercent: t.total ? Math.round(t.netMarks / t.total * 100) : 0 })),
     recent, trend: trend.reverse(), patterns: buildPatterns(patternResult.results || []) };
}

async function importQuestions(request, env, daily) {
  if (!validAdminToken(request, env)) return fail(403, "Valid admin token required.");
  const body = await readJson(request, 5 * 1024 * 1024);
  if (!Array.isArray(body.questions) || body.questions.length < 1 || body.questions.length > (daily ? 100 : 500)) return fail(400, daily ? "Provide 1–100 daily questions." : "Provide 1–500 questions.");
  if (daily && !validDate(body.date)) return fail(400, "Provide a valid batch date in YYYY-MM-DD format.");
  let data;
  try { data = body.questions.map((q) => normalizeQuestion(q, daily ? body.date : null)); }
  catch (error) { return fail(400, error.message); }
  if (daily && data.some((q) => !q.sourceUrl)) return fail(400, "Every Daily GK question needs a source URL.");
  await env.DB.batch(data.map((q) => saveQuestion(env.DB, q)));
  return reply(200, daily ? { imported: data.length, date: body.date } : { imported: data.length });
}

async function api(request, env, url) {
  const db = env.DB, path = url.pathname, method = request.method;
  if (path === "/api/health" && method === "GET") {
    const row = await db.prepare("SELECT COUNT(*) AS n FROM questions WHERE active=1").first();
    return reply(200, { status: "ok", database: "connected", questions: row.n });
  }
  if (path === "/api/analytics/visit" && method === "POST") {
    const body = await readJson(request, 2048);
    const route = typeof body.route === "string" && /^(\/|\/cds-topic-analysis|app:(overview|daily|practice|study|progress|forecast|papers|common|ssb|quiz|result))$/.test(body.route) ? body.route : "/";
    let visitor = cookie(request, VISITOR_COOKIE);
    const headers = new Headers();
    if (!visitor || !/^[A-Za-z0-9_-]{20,100}$/.test(visitor)) {
      visitor = randomToken(24);
      headers.append("Set-Cookie", setCookie(VISITOR_COOKIE, visitor, 31536000, true, "Lax", url.protocol === "https:"));
    }
    const visitorHash = await digest((env.CDS_ANALYTICS_SALT || env.CDS_ADMIN_TOKEN || "fieldnote") + ":" + visitor);
    await db.prepare("INSERT INTO visitor_pageviews(visitor_hash,visit_date,route,view_count) VALUES(?,?,?,1) ON CONFLICT(visitor_hash,visit_date,route) DO UPDATE SET view_count=view_count+1").bind(visitorHash, todayIndia(), route).run();
    return reply(200, { ok: true }, headers);
  }
  if (path === "/api/admin/login" && method === "POST") {
    const body = await readJson(request, 4096);
    if (!env.CDS_ADMIN_TOKEN || !safeEqual(String(body.token || ""), env.CDS_ADMIN_TOKEN)) return fail(403, "Valid admin token required.");
    const headers = new Headers();
    headers.append("Set-Cookie", setCookie(ADMIN_COOKIE, env.CDS_ADMIN_TOKEN, ADMIN_SESSION_SECONDS, true, "Strict", url.protocol === "https:"));
    return reply(200, { ok: true }, headers);
  }
  if (path === "/api/admin/metrics" && method === "GET") {
    if (!validAdminToken(request, env)) return fail(403, "Valid admin token required.");
    const all = await db.prepare("SELECT COUNT(DISTINCT visitor_hash) AS uniqueVisitors,COALESCE(SUM(view_count),0) AS pageViews FROM visitor_pageviews").first();
    const current = await db.prepare("SELECT COUNT(DISTINCT visitor_hash) AS uniqueVisitors,COALESCE(SUM(view_count),0) AS pageViews FROM visitor_pageviews WHERE visit_date=?").bind(todayIndia()).first();
    const [users, sessions, questions] = await Promise.all([db.prepare("SELECT COUNT(*) AS n FROM users").first(), db.prepare("SELECT COUNT(*) AS n FROM attempts").first(), db.prepare("SELECT COUNT(*) AS n FROM questions WHERE active=1").first()]);
    return reply(200, { uniqueVisitors: all.uniqueVisitors, pageViews: all.pageViews, todayUniqueVisitors: current.uniqueVisitors,
      todayPageViews: current.pageViews, registeredAccounts: users.n, completedSessions: sessions.n, activeQuestions: questions.n });
  }
  if (path === "/api/auth/register" && method === "POST") {
    if (rateLimited(request)) return fail(429, "Too many sign-in attempts. Try again in 15 minutes.");
    const body = await readJson(request), username = String(body.username || "").trim().toLowerCase();
    const displayName = String(body.displayName || "").trim(), password = String(body.password || "");
    if (!/^[a-z0-9_.-]{3,24}$/.test(username)) return fail(400, "Use a 3–24 character username with letters, numbers, dot, underscore, or hyphen.");
    if (displayName.length < 2 || displayName.length > 50) return fail(400, "Name must be between 2 and 50 characters.");
    if (password.length < 12 || password.length > 128) return fail(400, "Use a password between 12 and 128 characters.");
    const id = crypto.randomUUID(), salt = randomHex(16), hash = await passwordHash(password, salt), token = randomToken();
    try {
      await db.batch([
        db.prepare("INSERT INTO users(id,username,display_name,password_salt,password_hash,target,exam_id,created_at) VALUES(?,?,?,?,?,'IMA','cds',?)").bind(id, username, displayName, salt, hash, new Date().toISOString()),
        db.prepare("INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)").bind(await digest(token), id, Date.now() + SESSION_SECONDS * 1000, new Date().toISOString())
      ]);
    } catch (error) {
      if (/unique|constraint/i.test(String(error))) return fail(409, "That username is already in use.");
      throw error;
    }
    const headers = new Headers(); headers.append("Set-Cookie", setCookie(SESSION_COOKIE, token, SESSION_SECONDS, true, "Strict", url.protocol === "https:"));
    return reply(201, { user: { id, username, displayName, target: "IMA", examId: "cds" } }, headers);
  }
  if (path === "/api/auth/login" && method === "POST") {
    if (rateLimited(request)) return fail(429, "Too many sign-in attempts. Try again in 15 minutes.");
    const body = await readJson(request), username = String(body.username || "").trim().toLowerCase();
    const password = String(body.password || "").slice(0, 128);
    const row = await db.prepare("SELECT id,username,display_name,password_salt,password_hash,target,exam_id FROM users WHERE username=?").bind(username).first();
    const hash = await passwordHash(password, row ? row.password_salt : "fieldnote-static-dummy-salt");
    if (!row || !safeEqual(hash, row.password_hash)) return fail(401, "Username or password is incorrect.");
    const token = randomToken();
    await db.prepare("INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)").bind(await digest(token), row.id, Date.now() + SESSION_SECONDS * 1000, new Date().toISOString()).run();
    const headers = new Headers(); headers.append("Set-Cookie", setCookie(SESSION_COOKIE, token, SESSION_SECONDS, true, "Strict", url.protocol === "https:"));
    return reply(200, { user: { id: row.id, username: row.username, displayName: row.display_name, target: row.target, examId: row.exam_id } }, headers);
  }
  if (path === "/api/auth/logout" && method === "POST") {
    const token = cookie(request, SESSION_COOKIE);
    if (token) await db.prepare("DELETE FROM sessions WHERE token_hash=?").bind(await digest(token)).run();
    const headers = new Headers(); headers.append("Set-Cookie", setCookie(SESSION_COOKIE, "", 0, true, "Strict", url.protocol === "https:"));
    return reply(200, { ok: true }, headers);
  }

  const user = await signedInUser(request, db);
  if (path === "/api/exams" && method === "GET") {
    if (!user) return fail(401, "Sign in to continue.");
    return reply(200,{exams});
  }
  if (path === "/api/me" && method === "GET") return user ? reply(200, { user }) : fail(401, "Sign in to continue.");
  if (path === "/api/me" && method === "PATCH") {
    if (!user) return fail(401, "Sign in to continue.");
    const body = await readJson(request), target = body.target === undefined ? user.target : body.target, examId = body.examId === undefined ? user.examId : body.examId;
    if (!targetValid(target)) return fail(400, "Invalid target academy.");
    if (!examValid(examId)) return fail(400, "Invalid exam selection.");
    await db.prepare("UPDATE users SET target=?,exam_id=? WHERE id=?").bind(target,examId,user.id).run();
    return reply(200, { user: { ...user, target, examId } });
  }
  if (path === "/api/account" && method === "DELETE") {
    if (!user) return fail(401, "Sign in to continue.");
    await db.batch([
      db.prepare("DELETE FROM responses WHERE attempt_id IN (SELECT id FROM attempts WHERE user_id=?)").bind(user.id),
      db.prepare("DELETE FROM attempts WHERE user_id=?").bind(user.id),
      db.prepare("DELETE FROM sessions WHERE user_id=?").bind(user.id),
      db.prepare("DELETE FROM question_exposures WHERE user_id=?").bind(user.id),
      db.prepare("DELETE FROM users WHERE id=?").bind(user.id)
    ]);
    const headers = new Headers(); headers.append("Set-Cookie", setCookie(SESSION_COOKIE, "", 0, true, "Strict", url.protocol === "https:"));
    return reply(200, { ok: true }, headers);
  }
  if (path === "/api/lessons" && method === "GET") {
    if (!user) return fail(401, "Sign in to continue.");
    const examId = activeExamId(url.searchParams.get("examId"),user), catalog = lessonCatalog(examId);
    const visible = catalog.filter((item) => examId !== "cds" || user.target !== "OTA" || item.subject !== "Mathematics");
    const rows = (await db.prepare("SELECT subject,topic,COUNT(*) AS n FROM questions WHERE exam_id=? AND active=1 AND daily_date IS NULL GROUP BY subject,topic").bind(examId).all()).results || [];
    const counts = new Map(rows.map((row) => [row.subject + "|" + row.topic, row.n]));
    return reply(200, { lessons: visible.map((item) => ({ ...item, questionCount: counts.get(item.subject + "|" + item.topic) || 0 })) });
  }
  if (path === "/api/study-questions" && method === "GET") {
    if (!user) return fail(401, "Sign in to continue.");
    const examId = activeExamId(url.searchParams.get("examId"),user);
    if (!examId.startsWith("kerala-si-")) return fail(400,"Study-question review is available in the Kerala SI workspaces.");
    const subject = url.searchParams.get("subject"), topic = url.searchParams.get("topic");
    const offsetText = url.searchParams.get("offset") || "0", limitText = url.searchParams.get("limit") || "20";
    if (!/^\d+$/.test(offsetText) || Number(offsetText) > 10000) return fail(400,"Question offset must be from 0 to 10,000.");
    if (!/^\d+$/.test(limitText) || Number(limitText) < 1 || Number(limitText) > 50) return fail(400,"Question page size must be from 1 to 50.");
    const catalog = lessonCatalog(examId);
    if (subject && !catalog.some((lesson) => lesson.subject === subject)) return fail(400,"Invalid subject.");
    if (topic && !catalog.some((lesson) => lesson.topic === topic && (!subject || lesson.subject === subject))) return fail(400,"Invalid topic.");
    const clauses = ["active=1","exam_id=?","daily_date IS NULL"];
    const binds = [examId];
    if (subject) { clauses.push("subject=?"); binds.push(subject); }
    if (topic) { clauses.push("topic=?"); binds.push(topic); }
    const filter = clauses.join(" AND ");
    const totalRow = await db.prepare("SELECT COUNT(*) AS n FROM questions WHERE " + filter).bind(...binds).first();
    const rows = (await db.prepare("SELECT * FROM questions WHERE " + filter + " ORDER BY concept='Likely question' DESC,subject,topic,id LIMIT ? OFFSET ?").bind(...binds,Number(limitText),Number(offsetText)).all()).results || [];
    return reply(200,{examId,topic,subject,offset:Number(offsetText),limit:Number(limitText),total:totalRow.n,questions:rows.map((row) => ({...publicQuestion(row),answerIndex:row.answer_index,answerText:JSON.parse(row.options_json)[row.answer_index],explanation:row.explanation}))});
  }
  if (path === "/api/daily-gk" && method === "GET") {
    if (!user) return fail(401, "Sign in to continue.");
    const examId = activeExamId(url.searchParams.get("examId"),user);
    if (examId !== "cds") return reply(200,{date:null,questionCount:0,unseenCount:0,sources:[]});
    const latest = await db.prepare("SELECT daily_date AS date,COUNT(*) AS questionCount FROM questions WHERE exam_id='cds' AND active=1 AND daily_date IS NOT NULL GROUP BY daily_date ORDER BY daily_date DESC LIMIT 1").first();
    if (!latest) return reply(200, { date: null, questionCount: 0, unseenCount: 0, sources: [] });
    const sources = (await db.prepare("SELECT DISTINCT source_name AS name,source_url AS url FROM questions WHERE exam_id='cds' AND active=1 AND daily_date=? AND source_url IS NOT NULL ORDER BY source_name").bind(latest.date).all()).results || [];
    const seen = await db.prepare("SELECT COUNT(*) AS n FROM question_exposures e JOIN questions q ON q.id=e.question_id WHERE e.user_id=? AND q.exam_id='cds' AND q.daily_date=?").bind(user.id, latest.date).first();
    return reply(200, { date: latest.date, questionCount: latest.questionCount, unseenCount: latest.questionCount - seen.n, sources });
  }
  if (path === "/api/papers" && method === "GET") {
    if (!user) return fail(401, "Sign in to continue.");
    const examId = activeExamId(url.searchParams.get("examId"),user), exam = examById.get(examId);
    return reply(200,{examId,sourceNote:exam.sourceNote,selectionNote:exam.selectionNote,sources:exam.sources});
  }
  if (path === "/api/progress" && method === "GET") {
    if (!user) return fail(401, "Sign in to continue.");
    const examId = activeExamId(url.searchParams.get("examId"),user);
    return reply(200,await getProgress(db,user.id,examId));
  }
  if (path === "/api/questions" && method === "GET") {
    if (!user) return fail(401, "Sign in to continue.");
    const examId = activeExamId(url.searchParams.get("examId"),user), exam = examById.get(examId);
    const target = chooseTarget(url.searchParams.get("target"), user), subject = url.searchParams.get("subject");
    const topic = url.searchParams.get("topic"), dailyDate = url.searchParams.get("dailyDate"), requested = url.searchParams.get("count");
    const common = url.searchParams.get("common") === "1";
    if (subject && !lessonCatalog(examId).some((lesson) => lesson.subject === subject)) return fail(400, "Invalid subject.");
    if (requested !== null && (!/^\d+$/.test(requested) || Number(requested) < 1 || Number(requested) > 100)) return fail(400, "Question count must be from 1 to 100.");
    if (common && dailyDate !== null) return fail(400, "Common practice cannot be combined with Daily GK.");
    if (common && topic && !COMMON_TOPICS.includes(topic)) return fail(400, "Choose a topic shared by CDS, IB ACIO, and Navy preparation.");
    const clauses = ["active=1","exam_id=?"], binds = [examId];
    if (examId === "cds" && target === "OTA") clauses.push("subject<>'Mathematics'");
    if (dailyDate !== null) { if (!validDate(dailyDate)) return fail(400, "Daily GK date must use YYYY-MM-DD."); if (examId !== "cds") return fail(400,"Daily GK is available in the CDS workspace."); clauses.push("daily_date=?"); binds.push(dailyDate); }
    else clauses.push("daily_date IS NULL");
    if (subject) { clauses.push("subject=?"); binds.push(subject); }
    if (topic) { clauses.push("topic=?"); binds.push(topic); }
    if (common) { clauses.push("topic IN (" + COMMON_TOPICS.map(() => "?").join(",") + ")"); binds.push(...COMMON_TOPICS); }
    const filter = " WHERE " + clauses.join(" AND ");
    if (requested === null) return reply(200, { questions: ((await db.prepare("SELECT * FROM questions" + filter + " ORDER BY subject,topic,id").bind(...binds).all()).results || []).map(publicQuestion), target, examId });
    const count = Number(requested), unseenClause = " AND NOT EXISTS (SELECT 1 FROM question_exposures e WHERE e.user_id=? AND e.question_id=questions.id)";
    const mixed = !common && topic === null && dailyDate === null && count === exam.mixedCount && exam.sections.length;
    const statements = [
      db.prepare("SELECT COUNT(*) AS n FROM questions" + filter).bind(...binds),
      db.prepare("SELECT COUNT(*) AS n FROM questions" + filter + unseenClause).bind(...binds,user.id)
    ];
    if (mixed) {
      for (const section of exam.sections) {
        const sectionFilter = [...clauses,"subject=?"], sectionBinds = [...binds,section.subject];
        if (section.topic) { sectionFilter.push("topic=?"); sectionBinds.push(section.topic); }
        statements.push(db.prepare("SELECT id FROM questions WHERE " + sectionFilter.join(" AND ") + unseenClause + " ORDER BY RANDOM() LIMIT ?").bind(...sectionBinds,user.id,section.count));
      }
    } else statements.push(db.prepare("SELECT id FROM questions" + filter + unseenClause + " ORDER BY RANDOM() LIMIT ?").bind(...binds,user.id,count));
    const selectionResults = await db.batch(statements), available = selectionResults[0].results?.[0]?.n || 0, unseen = selectionResults[1].results?.[0]?.n || 0;
    let selected = mixed ? selectionResults.slice(2).flatMap((result) => result.results || []) : (selectionResults[2].results || []);
    selected = [...new Map(selected.map((row) => [row.id,row])).values()];
    if (selected.length < count) {
      // Exclude already-picked ids in JS: binding up to 99 ids would pass D1's 100-parameter limit.
      const selectedIds = new Set(selected.map((row) => row.id));
      const fallback = await db.prepare("SELECT id FROM questions" + filter + unseenClause + " ORDER BY RANDOM() LIMIT ?").bind(...binds,user.id,count+selectedIds.size).all();
      selected.push(...(fallback.results || []).filter((row) => !selectedIds.has(row.id)).slice(0,count-selected.length));
    }
    selected = shuffle(selected);
    const time = new Date().toISOString();
    let chosen = [];
    if (selected.length) {
      const ids = selected.map((q) => q.id);
      const [fullResult] = await db.batch([
        db.prepare("SELECT * FROM questions WHERE id IN (" + ids.map(() => "?").join(",") + ")").bind(...ids),
        ...ids.map((id) => db.prepare("INSERT OR IGNORE INTO question_exposures(user_id,question_id,first_seen_at) VALUES(?,?,?)").bind(user.id, id, time))
      ]);
      const byId = new Map((fullResult.results || []).map((row) => [row.id, row]));
      chosen = ids.map((id) => byId.get(id)).filter(Boolean);
    }
    return reply(200, { questions: chosen.map(publicQuestion), target, examId, requested: count, available, unseen });
  }
  if (path === "/api/attempts" && method === "POST") {
    if (!user) return fail(401, "Sign in to continue.");
    const body = await readJson(request), target = chooseTarget(null, user), examId = body.examId || user.examId;
    if (!examValid(examId) || examId !== user.examId) return fail(400,"Choose the active exam before submitting this session.");
    const exam = examById.get(examId);
    const ids = Array.isArray(body.questionIds) ? body.questionIds : [];
    if (ids.length < 1 || ids.length > 100 || new Set(ids).size !== ids.length || ids.some((id) => typeof id !== "string")) return fail(400, "Invalid question list.");
    const rows = (await db.prepare("SELECT * FROM questions WHERE id IN (" + ids.map(() => "?").join(",") + ")").bind(...ids).all()).results || [];
    const byId = new Map(rows.map((row) => [row.id, row])), questions = ids.map((id) => byId.get(id));
    if (questions.some((q) => !q || q.exam_id !== examId) || (examId === "cds" && target === "OTA" && questions.some((q) => q.subject === "Mathematics"))) return fail(400, "The question set is unavailable for this exam target.");
    const answers = body.answers && typeof body.answers === "object" ? body.answers : {};
    const mode = body.mode === "common" ? "common" : body.mode === "topic" ? "topic" : body.mode === "daily" ? "daily" : "mixed";
    if (mode === "common" && questions.some((q) => q.daily_date !== null || !COMMON_TOPICS.includes(q.topic))) return fail(400, "A common test can contain only shared-topic questions.");
    let correct = 0, wrong = 0, unanswered = 0, scoreMarks = 0;
    const reviewed = questions.map((q) => {
      const raw = answers[q.id], selected = raw == null ? null : Number(raw);
      if (selected !== null && (!Number.isInteger(selected) || selected < 0 || selected > 3)) throw Object.assign(new Error("Invalid selected answer."), { status: 400 });
      const isCorrect = selected !== null && selected === q.answer_index, mark = selected === null ? 0 : isCorrect ? 1 : mode === "common" ? 0 : -exam.negativeMark;
      if (selected === null) unanswered++; else if (isCorrect) correct++; else wrong++;
      scoreMarks += mark; return { q, selected, isCorrect, mark };
    });
    const label = String(body.label || (mode === "common" ? "Common Test" : mode === "topic" ? "Topic practice" : mode === "daily" ? "Daily GK" : "Mixed mini mock")).slice(0, 80);
    const id = crypto.randomUUID(), createdAt = new Date().toISOString(), scorePercent = scoreMarks / questions.length * 100;
    const batch = [db.prepare("INSERT INTO attempts(id,user_id,exam_id,target,mode,label,total_questions,correct_count,wrong_count,unanswered_count,score_marks,score_percent,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)").bind(id, user.id, examId, target, mode, label, questions.length, correct, wrong, unanswered, scoreMarks, scorePercent, createdAt)];
    for (const item of reviewed) batch.push(db.prepare("INSERT INTO responses(attempt_id,question_id,selected_index,is_correct,mark) VALUES(?,?,?,?,?)").bind(id, item.q.id, item.selected, item.isCorrect ? 1 : 0, item.mark));
    await db.batch(batch);
    return reply(201, { attempt: { id, examId, label, target, mode, total: questions.length, correct, wrong, unanswered, scoreMarks, scorePercent, createdAt, negativeMark: mode === "common" ? 0 : exam.negativeMark },
      questions: reviewed.map(({ q, selected, isCorrect, mark }) => ({ ...publicQuestion(q), selectedIndex: selected,
        correctAnswerIndex: q.answer_index, isCorrect, mark, explanation: q.explanation, answerText: JSON.parse(q.options_json)[q.answer_index] })) });
  }
  if (path === "/api/admin/daily-gk/import" && method === "POST") return importQuestions(request, env, true);
  if (path === "/api/admin/questions/import" && method === "POST") return importQuestions(request, env, false);
  return fail(404, "Not found.");
}
async function serveAsset(request, env, url) {
  const path = staticRoutes[url.pathname] || url.pathname;
  const response = await env.ASSETS.fetch(new Request(new URL(path, url.origin), request));
  if (!response.ok || !(response.headers.get("Content-Type") || "").includes("text/html")) return response;
  const html = (await response.text()).replaceAll("{{PUBLIC_BASE_URL}}", url.origin);
  const headers = new Headers(response.headers);
  headers.delete("Content-Length");
  headers.delete("Content-Encoding");
  headers.set("Content-Type", "text/html; charset=utf-8");
  headers.set("Cache-Control", "public, max-age=300");
  return new Response(html, { status: response.status, headers });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    try {
      let response;
      if (request.method === "GET" && url.pathname === "/robots.txt") {
        response = new Response("User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /app\nDisallow: /admin\nSitemap: " + url.origin + "/sitemap.xml\n", { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
      } else if (request.method === "GET" && url.pathname === "/sitemap.xml") {
        const items = ["/", "/cds-topic-analysis"].map((path) => "<url><loc>" + url.origin + path + "</loc></url>").join("");
        response = new Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + items + "</urlset>", { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
      } else if (url.pathname.startsWith("/api/")) {
        if (["POST", "PATCH", "DELETE"].includes(request.method)) {
          const origin = request.headers.get("Origin");
          if (origin && new URL(origin).origin !== url.origin) response = fail(403, "Cross-origin request rejected.");
        }
        if (!response) response = await api(request, env, url);
      } else if (request.method === "GET" || request.method === "HEAD") {
        response = await serveAsset(request, env, url);
      } else response = fail(404, "Not found.");
      return protect(response, url.pathname);
    } catch (error) {
      const status = error.status || 500;
      if (status >= 500) console.error("Fieldnote request error:", error?.stack || error);
      return protect(fail(status, status >= 500 ? "The server could not complete this request." : error.message), url.pathname);
    }
  }
};
