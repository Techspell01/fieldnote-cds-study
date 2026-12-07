import { readFile, readdir, mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const migrationDir = resolve(root, "cloudflare", "migrations");
const files = ["content/ib-acio-questions.json", "content/navy-ssc-questions.json"];
const questionMap = new Map();
for (const file of files) {
  const rows = JSON.parse(await readFile(resolve(root, file), "utf8"));
  for (const row of rows) {
    if (!row.examId || !["ib-acio", "navy-ssc"].includes(row.examId)) throw new Error(`Invalid exam id in ${file}: ${row.id}`);
    if (!questionMap.has(row.id)) questionMap.set(row.id, row);
  }
}

const createdAt = "2026-12-07T00:00:00.000Z";
const quote = (value) => value == null ? "NULL" : "'" + String(value).replaceAll("'", "''") + "'";
const number = (value) => value == null ? "NULL" : String(Number(value));
const statements = [];
for (const row of questionMap.values()) {
  const values = [
    row.id, row.examId, row.subject, row.topic, row.concept || row.topic, row.passage || null,
    row.q ?? row.prompt, JSON.stringify(row.options), row.answer ?? row.answerIndex, row.explanation,
    row.difficulty || "Core", "original", "Fieldnote original practice", null, "author_created",
    null, null, null, null, createdAt,
  ];
  statements.push("INSERT OR IGNORE INTO questions (id,exam_id,subject,topic,concept,passage,prompt,options_json,answer_index,explanation,difficulty,source_type,source_name,source_url,rights_status,paper_year,paper_session,paper_series,daily_date,created_at) VALUES (" +
    values.map((value, index) => index === 8 ? number(value) : quote(value)).join(",") + ");");
}

const chunks = [];
let chunk = [], size = 0;
for (const statement of statements) {
  if (chunk.length && size + statement.length + 1 > 65000) {
    chunks.push(chunk.join("\n") + "\n");
    chunk = []; size = 0;
  }
  chunk.push(statement); size += statement.length + 1;
}
if (chunk.length) chunks.push(chunk.join("\n") + "\n");

await mkdir(migrationDir, { recursive: true });
for (let i = 0; i < chunks.length; i++) {
  const migrationNumber = String(i + 32).padStart(4, "0");
  const path = resolve(migrationDir, migrationNumber + "_seed_exam_questions.sql");
  let existing = null;
  try { existing = await readFile(path, "utf8"); }
  catch (error) { if (error.code !== "ENOENT") throw error; }
  if (existing !== null && existing !== chunks[i]) {
    throw new Error(`${migrationNumber} is already present with different content; preserve applied migrations and create a new migration instead.`);
  }
  if (existing === null) await writeFile(path, chunks[i], "utf8");
}

const dailyBatch = JSON.parse(await readFile(resolve(root, "content", "daily-gk.json"), "utf8"));
const dailyStatements = dailyBatch.questions.map((row) => {
  const values = [
    row.id, "cds", row.subject, row.topic, row.concept || row.topic, row.passage || null,
    row.prompt, JSON.stringify(row.options), row.answerIndex, row.explanation,
    row.difficulty || "Core", row.sourceType || "original", row.sourceName || "Fieldnote original practice",
    row.sourceUrl || null, row.rightsStatus || "author_created", null, null, null, dailyBatch.date, createdAt,
  ];
  return "INSERT OR IGNORE INTO questions (id,exam_id,subject,topic,concept,passage,prompt,options_json,answer_index,explanation,difficulty,source_type,source_name,source_url,rights_status,paper_year,paper_session,paper_series,daily_date,created_at) VALUES (" +
    values.map((value, index) => index === 8 ? number(value) : quote(value)).join(",") + ");";
}).join("\n") + "\n";
const migrationFiles = await readdir(migrationDir);
const existingDailyName = migrationFiles.find((name) => name.endsWith("_seed_daily_gk_" + dailyBatch.date + ".sql"));
const latestNumber = migrationFiles.reduce((max, name) => {
  const match = /^(\d+)_/.exec(name);
  return match ? Math.max(max, Number(match[1])) : max;
}, 0);
const dailyNumber = existingDailyName ? Number(existingDailyName.split("_")[0]) : latestNumber + 1;
const dailyName = String(dailyNumber).padStart(4, "0") + "_seed_daily_gk_" + dailyBatch.date + ".sql";
const dailyPath = resolve(migrationDir, dailyName);
let existingDaily = null;
try { existingDaily = await readFile(dailyPath, "utf8"); }
catch (error) { if (error.code !== "ENOENT") throw error; }
if (existingDaily !== null && existingDaily !== dailyStatements) {
  throw new Error(`${dailyName} is already present with different content; preserve applied migrations and create a new dated batch.`);
}
if (existingDaily === null) await writeFile(dailyPath, dailyStatements, "utf8");
console.log("Generated D1 seed migrations for " + statements.length + " exam questions and " + dailyBatch.questions.length + " Daily GK questions.");
