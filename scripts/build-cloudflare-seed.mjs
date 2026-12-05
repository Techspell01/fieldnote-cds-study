import { readdir, readFile, mkdir, rm, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const migrationDir = resolve(root, "cloudflare", "migrations");
const files = [
  "content/practice-questions.json",
  "content/expanded-practice-questions.json",
  "content/advanced-practice-questions.json",
];
const questionMap = new Map();
for (const file of files) {
  const rows = JSON.parse(await readFile(resolve(root, file), "utf8"));
  for (const row of rows) if (!questionMap.has(row.id)) questionMap.set(row.id, row);
}

const createdAt = new Date().toISOString();
const quote = (value) => value == null ? "NULL" : "'" + String(value).replaceAll("'", "''") + "'";
const number = (value) => value == null ? "NULL" : String(Number(value));
const statements = [];
for (const row of questionMap.values()) {
  const prompt = row.id === "x-vocabulary-001"
    ? "In the sentence ‘the storm began to abate’, choose the word closest in meaning to ‘abate’"
    : row.q ?? row.prompt;
  const topic = row.topic === "Modern history" ? "Indian history" : row.topic;
  const values = [
    row.id, row.subject, topic, row.concept || topic, row.passage || null, prompt,
    JSON.stringify(row.options), row.answer ?? row.answerIndex, row.explanation, row.difficulty || "Core",
    "original", "Fieldnote original practice", null, "author_created", null, null, null, null, createdAt,
  ];
  statements.push("INSERT OR IGNORE INTO questions (id,subject,topic,concept,passage,prompt,options_json,answer_index,explanation,difficulty,source_type,source_name,source_url,rights_status,paper_year,paper_session,paper_series,daily_date,created_at) VALUES (" +
    values.map((value, index) => index === 7 ? number(value) : quote(value)).join(",") + ");");
}

const daily = JSON.parse(await readFile(resolve(root, "content/daily-gk.json"), "utf8"));
for (const row of daily.questions) {
  const values = [
    row.id, row.subject, row.topic, row.concept || row.topic, null, row.prompt,
    JSON.stringify(row.options), row.answerIndex, row.explanation, row.difficulty || "Core",
    "original", row.sourceName, row.sourceUrl || null, "author_created", null, null, null, daily.date, createdAt,
  ];
  statements.push("INSERT OR IGNORE INTO questions (id,subject,topic,concept,passage,prompt,options_json,answer_index,explanation,difficulty,source_type,source_name,source_url,rights_status,paper_year,paper_session,paper_series,daily_date,created_at) VALUES (" +
    values.map((value, index) => index === 7 ? number(value) : quote(value)).join(",") + ");");
}

await mkdir(migrationDir, { recursive: true });
for (const name of await readdir(migrationDir)) {
  if (/^00\d+_seed_questions\.sql$/.test(name)) await rm(resolve(migrationDir, name));
}
let chunk = [], size = 0, migrationNumber = 2;
for (const statement of statements) {
  if (chunk.length && size + statement.length + 1 > 65000) {
    const name = String(migrationNumber++).padStart(4, "0") + "_seed_questions.sql";
    await writeFile(resolve(migrationDir, name), chunk.join("\n") + "\n", "utf8");
    chunk = []; size = 0;
  }
  chunk.push(statement); size += statement.length + 1;
}
if (chunk.length) {
  const name = String(migrationNumber++).padStart(4, "0") + "_seed_questions.sql";
  await writeFile(resolve(migrationDir, name), chunk.join("\n") + "\n", "utf8");
}
console.log("Generated D1 seed migrations for " + statements.length + " questions in " + (migrationNumber - 2) + " files.");
