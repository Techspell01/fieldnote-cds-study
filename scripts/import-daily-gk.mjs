import { readFile } from "node:fs/promises";

const file = process.argv[2];
const token = process.env.CDS_ADMIN_TOKEN;
const baseUrl = process.env.CDS_BASE_URL || "http://127.0.0.1:4173";
if (!file || !token) {
  console.error("Usage: CDS_ADMIN_TOKEN=<secret> node scripts/import-daily-gk.mjs <daily-gk.json>");
  process.exit(2);
}
const batch = JSON.parse(await readFile(file,"utf8"));
if (!batch || !/^\d{4}-\d{2}-\d{2}$/.test(batch.date) || !Array.isArray(batch.questions) || batch.questions.length === 0) {
  console.error("The file must contain a YYYY-MM-DD date and a non-empty questions array.");
  process.exit(2);
}
const response = await fetch(baseUrl + "/api/admin/daily-gk/import",{
  method:"POST",
  headers:{"Content-Type":"application/json","X-Admin-Token":token},
  body:JSON.stringify(batch)
});
const body = await response.json().catch(()=>({error:"Invalid response"}));
if (!response.ok) {
  console.error("Daily GK import failed:",body.error || response.statusText);
  process.exit(1);
}
console.log("Imported",body.imported,"Daily GK questions for",body.date+".");
