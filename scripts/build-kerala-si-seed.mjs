import { readFile, readdir, mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const migrationDir = resolve(root, "cloudflare", "migrations");
const files = ["content/kerala-si-prelims-questions.json", "content/kerala-si-mains-questions.json"];
const questions = new Map();
for (const file of files) {
  const rows = JSON.parse(await readFile(resolve(root, file), "utf8"));
  for (const row of rows) {
    if (!["kerala-si-prelims", "kerala-si-mains"].includes(row.examId)) throw new Error(`Unexpected SI exam id in ${file}: ${row.id}`);
    if (!questions.has(row.id)) questions.set(row.id, row);
  }
}
const quote = (value) => value == null ? "NULL" : "'" + String(value).replaceAll("'", "''") + "'";
const number = (value) => value == null ? "NULL" : String(Number(value));
const createdAt = "2026-12-14T00:00:00.000Z";
const statements = [];
for (const row of questions.values()) {
  const values = [
    row.id, row.examId, row.subject, row.topic, row.concept || row.topic, row.passage || null,
    row.prompt, JSON.stringify(row.options), row.answerIndex, row.explanation, row.difficulty || "Core",
    row.sourceType || "original", row.sourceName || "Fieldnote original syllabus-based practice", row.sourceUrl || null,
    row.rightsStatus || "author_created", row.paperYear ?? null, row.paperSession || null, row.paperSeries || null,
    row.dailyDate || null, createdAt
  ];
  statements.push("INSERT OR IGNORE INTO questions (id,exam_id,subject,topic,concept,passage,prompt,options_json,answer_index,explanation,difficulty,source_type,source_name,source_url,rights_status,paper_year,paper_session,paper_series,daily_date,created_at) VALUES (" +
    values.map((value, index) => index === 8 ? number(value) : quote(value)).join(",") + ");");
}
const chunks = [];
let chunk = [], size = 0;
for (const statement of statements) {
  if (chunk.length && size + statement.length + 1 > 60000) { chunks.push(chunk.join("\n") + "\n"); chunk = []; size = 0; }
  chunk.push(statement); size += statement.length + 1;
}
if (chunk.length) chunks.push(chunk.join("\n") + "\n");

await mkdir(migrationDir, { recursive: true });
const existingFiles = (await readdir(migrationDir)).filter((name) => /^\d+_seed_kerala_si_questions\.sql$/.test(name));
const allFiles = await readdir(migrationDir);
const latestNumber = allFiles.reduce((max, name) => {
  const match = /^(\d+)_/.exec(name);
  return match ? Math.max(max, Number(match[1])) : max;
}, 0);
const firstNumber = existingFiles.length ? Math.min(...existingFiles.map((name) => Number(name.split("_")[0]))) : latestNumber + 1;
for (let i = 0; i < chunks.length; i++) {
  const name = String(firstNumber + i).padStart(4, "0") + "_seed_kerala_si_questions.sql";
  const path = resolve(migrationDir, name);
  let existing = null;
  try { existing = await readFile(path, "utf8"); }
  catch (error) { if (error.code !== "ENOENT") throw error; }
  if (existing !== null && existing !== chunks[i]) throw new Error(`${name} differs from the generated bank. Applied migrations are immutable; create a new dated seed instead.`);
  if (existing === null) await writeFile(path, chunks[i], "utf8");
}
if (existingFiles.length > chunks.length) throw new Error("More Kerala SI migrations exist than the generated bank; preserve those migration files and review the seed history.");
console.log(`Generated ${chunks.length} additive Cloudflare D1 migration(s) for ${questions.size.toLocaleString()} Kerala SI questions.`);
