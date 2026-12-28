import { readFile, readdir, mkdir, unlink, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const migrationDir = resolve(root, "cloudflare", "migrations");
const files = ["content/kerala-si-prelims-questions.json", "content/kerala-si-mains-questions.json", "content/kerala-si-extra-questions.json"];
// Migrations up to this number are live on D1 and must never change. Later ones are rebuilt on every run,
// so raise this number after each deployment.
const APPLIED_THROUGH = 282;
const migrationNames = (await readdir(migrationDir)).filter((name) => /^\d+_(seed|update|retire)_kerala_si_questions\.sql$/.test(name));
for (const name of migrationNames.filter((item) => parseInt(item, 10) > APPLIED_THROUGH)) await unlink(resolve(migrationDir, name));
const appliedSql = (await Promise.all(migrationNames.filter((name) => parseInt(name, 10) <= APPLIED_THROUGH).map((name) => readFile(resolve(migrationDir, name), "utf8")))).join("\n");
const appliedIds = new Set([...appliedSql.matchAll(/\('(kerala-si-[^']+)','kerala-si-/g)].map((match) => match[1]));
// Rebuild the live state from the applied migrations, to find changed explanations and questions still to switch off.
const live = new DatabaseSync(":memory:");
for (const name of (await readdir(migrationDir)).filter((item) => /^\d+_.*\.sql$/.test(item) && parseInt(item, 10) <= APPLIED_THROUGH).sort()) live.exec(await readFile(resolve(migrationDir, name), "utf8"));
const liveRows = new Map(live.prepare("SELECT id,active,explanation FROM questions WHERE exam_id LIKE 'kerala-si-%'").all().map((row) => [row.id, row]));
live.close();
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
const createdAt = "2026-12-28T00:00:00.000Z";
const statements = [], updates = [];
for (const row of questions.values()) {
  if (appliedIds.has(row.id)) {
    const current = liveRows.get(row.id);
    if (current?.active && current.explanation !== row.explanation) updates.push(`UPDATE questions SET explanation=${quote(row.explanation)} WHERE id=${quote(row.id)};`);
    continue;
  }
  const values = [
    row.id, row.examId, row.subject, row.topic, row.concept || row.topic, row.passage || null,
    row.prompt, JSON.stringify(row.options), row.answerIndex, row.explanation, row.difficulty || "Core",
    row.sourceType || "original", row.sourceName || "Fieldnote original syllabus-based practice", row.sourceUrl || null,
    row.rightsStatus || "author_created", row.paperYear ?? null, row.paperSession || null, row.paperSeries || null,
    row.dailyDate || null, createdAt
  ];
  statements.push("(" + values.map((value, index) => index === 8 ? number(value) : quote(value)).join(",") + ")");
}
const columns = "id,exam_id,subject,topic,concept,passage,prompt,options_json,answer_index,explanation,difficulty,source_type,source_name,source_url,rights_status,paper_year,paper_session,paper_series,daily_date,created_at";
// One multi-row INSERT per file, kept well under D1's 100 KB statement limit (Malayalam uses 3 bytes a letter).
const bytes = (text) => Buffer.byteLength(text, "utf8");
const chunks = [];
let chunk = [], size = 0;
const flush = () => { if (chunk.length) chunks.push(`INSERT OR IGNORE INTO questions (${columns}) VALUES\n${chunk.join(",\n")};\n`); chunk = []; size = 0; };
for (const statement of statements) {
  if (size + bytes(statement) > 80000) flush();
  chunk.push(statement); size += bytes(statement) + 2;
}
flush();
const retiredIds = Object.keys(JSON.parse(await readFile(resolve(root, "content/kerala-si-retired.json"), "utf8"))).filter((id) => liveRows.get(id)?.active !== 0);
// A reworded question gets a new id, so its live predecessor is no longer in the files: switch that off too.
for (const [id, row] of liveRows) if (row.active && !questions.has(id)) retiredIds.push(id);
const retire = [];
for (let i = 0; i < retiredIds.length; i += 500) retire.push(`UPDATE questions SET active=0 WHERE id IN (${retiredIds.slice(i, i + 500).map(quote).join(",")});`);

await mkdir(migrationDir, { recursive: true });
const allFiles = await readdir(migrationDir);
const latestNumber = allFiles.reduce((max, name) => {
  const match = /^(\d+)_/.exec(name);
  return match ? Math.max(max, Number(match[1])) : max;
}, 0);
const firstNumber = latestNumber + 1;
const output = [...chunks.map((sql) => ["seed", sql]), ...(updates.length ? [["update", updates.join("\n") + "\n"]] : []), ...(retire.length ? [["retire", retire.join("\n") + "\n"]] : [])];
for (const [i, [kind, sql]] of output.entries()) await writeFile(resolve(migrationDir, `${String(firstNumber + i).padStart(4, "0")}_${kind}_kerala_si_questions.sql`), sql, "utf8");
console.log(`Generated ${output.length} Cloudflare D1 migration(s): ${statements.length} new questions, ${updates.length} changed explanations, ${retiredIds.length} questions to switch off (${appliedIds.size} already live).`);
