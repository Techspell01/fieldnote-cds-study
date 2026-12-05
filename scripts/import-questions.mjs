import { readFile } from "node:fs/promises";

const file = process.argv[2];
const token = process.env.CDS_ADMIN_TOKEN;
const baseUrl = process.env.CDS_BASE_URL || "http://127.0.0.1:4173";
if (!file || !token) {
  console.error("Usage: CDS_ADMIN_TOKEN=<secret> node scripts/import-questions.mjs <questions.json>");
  process.exit(2);
}
const parsed = JSON.parse(await readFile(file,"utf8"));
const questions = Array.isArray(parsed) ? parsed : parsed.questions;
if (!Array.isArray(questions) || questions.length === 0) {
  console.error("The file must contain a questions array.");
  process.exit(2);
}
const response = await fetch(baseUrl + "/api/admin/questions/import",{
  method:"POST",
  headers:{"Content-Type":"application/json","X-Admin-Token":token},
  body:JSON.stringify({questions})
});
const body = await response.json().catch(()=>({error:"Invalid response"}));
if (!response.ok) {
  console.error("Import failed:",body.error || response.statusText);
  process.exit(1);
}
console.log("Imported",body.imported,"questions.");
