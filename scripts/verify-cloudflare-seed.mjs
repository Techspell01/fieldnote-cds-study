import { DatabaseSync } from "node:sqlite";
import { readdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const migrationDir = resolve(root, "cloudflare", "migrations");
const files = (await readdir(migrationDir)).filter((name) => name.endsWith(".sql")).sort();
const db = new DatabaseSync(":memory:");
try {
  for (const file of files) db.exec(await readFile(resolve(migrationDir, file), "utf8"));
  const counts = db.prepare("SELECT COUNT(*) AS questions,COUNT(DISTINCT subject) AS subjects,COUNT(DISTINCT topic) AS topics,MAX(daily_date) AS latestDailyGk FROM questions WHERE active=1").get();
  const invalid = db.prepare("SELECT COUNT(*) AS n FROM questions WHERE answer_index NOT BETWEEN 0 AND 3 OR json_valid(options_json)=0 OR json_array_length(options_json)<>4").get();
  if (invalid.n !== 0) throw new Error("Seed data has invalid answers or options.");
  console.log(JSON.stringify({ migrations: files.length, ...counts, invalidQuestions: invalid.n }, null, 2));
} finally {
  db.close();
}
