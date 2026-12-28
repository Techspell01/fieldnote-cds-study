// Builds the Kerala SI expansion bank and the list of older questions it retires.
// Knowledge lives in content/kerala-si-facts/*.txt; arithmetic and reasoning are computed here.
import { createHash } from "node:crypto";
import { readFile, readdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const PRE = "kerala-si-prelims", MAIN = "kerala-si-mains";
const syllabus = {
  [PRE]: "https://www.keralapsc.gov.in/sites/default/files/inline-files/degree_level_preliminary_revised%202026.pdf",
  [MAIN]: "https://keralapsc.gov.in/sites/default/files/2025-01/_SI_of_police_exam-%20Main%20syllabus.pdf"
};
const source = {
  sagarmala: "https://www.pib.gov.in/PressReleasePage.aspx?PRID=2347580&lang=1&reg=3",
  nh65: "https://www.pib.gov.in/PressReleasePage.aspx?PRID=2354579&lang=1&reg=3",
  rail: "https://www.pib.gov.in/PressReleseDetailm.aspx?PRID=2354585&lang=1&reg=3",
  bhashini: "https://www.pib.gov.in/PressReleseDetailm.aspx?PRID=2353332&lang=1&reg=1",
  png: "https://www.pib.gov.in/PressReleasePage.aspx?PRID=2355531&lang=1&reg=6",
  gender: "https://www.pib.gov.in/PressReleseDetailm.aspx?PRID=2355141&lang=1&reg=3",
};

const facts = [
  ["On 9 December 2026, the Union Cabinet approved which port-led development scheme?", "Sagarmala 2.0", ["PM Gati Shakti 2.0", "Bharatmala 2.0", "Sagar Setu Mission"], "PIB reported the Cabinet approval on 9 December 2026. This is a dated current-affairs fact.", source.sagarmala, "PIB · Sagarmala 2.0 Cabinet approval · 09 Dec 2026"],
  ["What is the total budgetary outlay reported for Sagarmala 2.0?", "₹8,872.85 crore", ["₹5,000 crore", "₹10,287.08 crore", "₹11,220 crore"], "The Cabinet release gives an outlay of ₹8,872.85 crore.", source.sagarmala, "PIB · Sagarmala 2.0 Cabinet approval · 09 Dec 2026"],
  ["Sagarmala 2.0 is scheduled to run over which period?", "FY 2026–27 to FY 2035–36", ["FY 2025–26 to FY 2029–30", "FY 2026–27 to FY 2030–31", "FY 2027–28 to FY 2036–37"], "The release describes a ten-year period from FY 2026–27 through FY 2035–36.", source.sagarmala, "PIB · Sagarmala 2.0 Cabinet approval · 09 Dec 2026"],
  ["Which island-development pillar is newly included in Sagarmala 2.0?", "Development of Andaman and Nicobar Islands and Lakshadweep", ["Development of the Andaman Sea only", "A new inland-waterway authority", "A coastal highway in Gujarat only"], "The scheme adds an Island Development pillar covering Andaman and Nicobar Islands and Lakshadweep.", source.sagarmala, "PIB · Sagarmala 2.0 Cabinet approval · 09 Dec 2026"],
  ["For eligible Sagarmala 2.0 projects, what is the stated upper limit of assistance as a share of total project cost?", "Up to 50%", ["Up to 10%", "Up to 25%", "Up to 100% for every project"], "The Cabinet release says assistance may cover up to 50% of project cost; island development projects may receive up to 100%.", source.sagarmala, "PIB · Sagarmala 2.0 Cabinet approval · 09 Dec 2026"],
  ["Which two states contain the NH-65 section approved for six-laning from Hyderabad to Vijayawada?", "Telangana and Andhra Pradesh", ["Telangana and Karnataka", "Andhra Pradesh and Odisha", "Maharashtra and Telangana"], "The approved 226.30 km section crosses Telangana and Andhra Pradesh.", source.nh65, "PIB · NH-65 six-laning approval · 24 Dec 2026"],
  ["What is the approved length of the Hyderabad–Vijayawada NH-65 six-laning project?", "226.30 km", ["163 km", "181.30 km", "245.00 km"], "The CCEA release reports a total section length of 226.30 km.", source.nh65, "PIB · NH-65 six-laning approval · 24 Dec 2026"],
  ["Under which delivery mode was the NH-65 six-laning project approved?", "BOT (Toll)", ["EPC (annuity-free)", "Hybrid Annuity Model", "Build, transfer and lease only"], "The CCEA approved the road project on a Build-Operate-Transfer (Toll) basis.", source.nh65, "PIB · NH-65 six-laning approval · 24 Dec 2026"],
  ["What capital cost did the Cabinet report for the NH-65 Hyderabad–Vijayawada project?", "₹10,287.08 crore", ["₹8,872.85 crore", "₹11,220 crore", "₹5,010 crore"], "The release reports a total capital cost of ₹10,287.08 crore.", source.nh65, "PIB · NH-65 six-laning approval · 24 Dec 2026"],
  ["What travel-time reduction is expected after the NH-65 project, according to the release?", "About 4.5 hours to about 3 hours", ["About 6 hours to 5.5 hours", "About 3 hours to 1 hour", "About 2 hours to 4 hours"], "The release estimates the Hyderabad–Vijayawada trip would fall from roughly 4.5 hours to 3 hours.", source.nh65, "PIB · NH-65 six-laning approval · 24 Dec 2026"],
  ["The two railway projects approved in December 2026 add about how much to the Indian Railways network in Odisha?", "163 km", ["59 km", "113 km", "226.30 km"], "The two approved Odisha lines add about 163 km in total.", source.rail, "PIB · Odisha railway projects · 24 Dec 2026"],
  ["Which public-private partnership model will be used for the two approved Odisha railway projects?", "Hybrid Annuity Model", ["BOT (Toll)", "Design-Build-Finance-Operate only", "Build-Own-Operate"], "The PIB release states that both projects will be implemented through PPP under the Hybrid Annuity Model.", source.rail, "PIB · Odisha railway projects · 24 Dec 2026"],
  ["What approximate total capital cost was reported for the two Odisha railway projects?", "₹11,220 crore", ["₹8,872.85 crore", "₹10,287.08 crore", "₹5,000 crore"], "The release gives an approximate total capital cost of ₹11,220 crore.", source.rail, "PIB · Odisha railway projects · 24 Dec 2026"],
  ["The Odisha railway projects are intended in part to improve coal evacuation from which coalfields?", "Talcher Coalfields", ["Jharia Coalfields", "Raniganj Coalfields", "Korba Coalfields"], "The release links the projects to stronger coal evacuation from the Talcher Coalfields.", source.rail, "PIB · Odisha railway projects · 24 Dec 2026"],
  ["How many direct employment human-days are expected during construction of the two Odisha railway projects?", "About 55 lakh human-days", ["About 5.5 lakh human-days", "About 16 lakh human-days", "About 1.63 crore human-days"], "The PIB release estimates about 55 lakh direct employment human-days during construction.", source.rail, "PIB · Odisha railway projects · 24 Dec 2026"],
  ["By December 2026, BHASHINI supported how many Indian languages for text, according to MeitY's year-end review?", "36", ["22", "23", "35"], "The MeitY review reports 36 Indian text languages supported by BHASHINI.", source.bhashini, "PIB · MeitY Year-End Review 2026 · 22 Dec 2026"],
  ["By December 2026, BHASHINI supported how many Indian languages for voice?", "23", ["22", "35", "36"], "The MeitY review reports 23 Indian voice languages.", source.bhashini, "PIB · MeitY Year-End Review 2026 · 22 Dec 2026"],
  ["How many international languages were listed as supported by BHASHINI in the 2026 review?", "35", ["22", "23", "36"], "The review lists support for 35 international languages.", source.bhashini, "PIB · MeitY Year-End Review 2026 · 22 Dec 2026"],
  ["More than how many AI models did the MeitY review report for BHASHINI?", "350", ["50", "100", "1,500"], "The review reports over 350 optimised models deployed on its sovereign AI platform.", source.bhashini, "PIB · MeitY Year-End Review 2026 · 22 Dec 2026"],
  ["What is BHASHINI in a Box described as?", "An offline speech-to-speech translation system", ["An online banking application", "A satellite navigation receiver", "A digital land-record registry"], "The MeitY review describes BHASHINI in a Box as an offline speech-to-speech translation system for low-connectivity areas.", source.bhashini, "PIB · MeitY Year-End Review 2026 · 22 Dec 2026"],
  ["The 2026 AKSHAR standard was developed to support consistency in what?", "Character sets and composition rules for Indian-language digital text", ["Highway numbering", "Satellite orbital design", "Bank interest calculation"], "AKSHAR defines character sets and composition rules for consistent use of Indian languages across digital platforms.", source.bhashini, "PIB · MeitY Year-End Review 2026 · 22 Dec 2026"],
  ["Which language's AKSHAR standard was finalised and awaiting BIS publication in the 2026 review?", "Hindi", ["Malayalam", "Tamil", "Bengali"], "The review says the Hindi AKSHAR standard was finalised and was awaiting publication by BIS.", source.bhashini, "PIB · MeitY Year-End Review 2026 · 22 Dec 2026"],
  ["Which platform was BHASHINI set to support with a multilingual, voice-first agricultural advisory service through a December 2026 MoU?", "MahaVISTAAR", ["eGramSwaraj", "DigiLocker", "PM-KISAN"], "The MeitY review says a 11 December MoU supported voice-first agricultural advisory services under MahaVISTAAR.", source.bhashini, "PIB · MeitY Year-End Review 2026 · 22 Dec 2026"],
  ["Which tehsil became the first in India with every village connected to a PNG network in December 2026?", "Gandhinagar tehsil", ["Talcher tehsil", "Kollam tehsil", "Nandigama tehsil"], "PIB reported Gandhinagar tehsil in Gujarat as the first with 100% village coverage by a piped natural gas network.", source.png, "PIB · Gandhinagar PNG coverage · 26 Dec 2026"],
  ["Which village received the 58th and final village PNG connection in Gandhinagar tehsil?", "Ranasan", ["Nandigama", "Luburi", "Njankadavu"], "The Home Ministry release identifies Ranasan as the 58th and final village connected.", source.png, "PIB · Gandhinagar PNG coverage · 26 Dec 2026"],
  ["How many villages were connected when Gandhinagar tehsil reached 100% PNG coverage?", "58", ["35", "50", "163"], "The release says the connection in Ranasan covered the 58th and final village.", source.png, "PIB · Gandhinagar PNG coverage · 26 Dec 2026"],
  ["What Gender Budget Statement allocation for women and girls did PIB report for 2026–27?", "₹5.01 lakh crore", ["₹50,100 crore", "₹8,872.85 crore", "₹10,287.08 crore"], "The PIB backgrounder reports ₹5.01 lakh crore in Gender Budget allocations for 2026–27.", source.gender, "PIB · Her Progress, India's Progress · 25 Dec 2026"],
  ["How many Ministries and Departments reported Gender Budget allocations for 2026–27 in the PIB backgrounder?", "53", ["22", "35", "58"], "The backgrounder states that 53 Ministries and Departments and five Union Territories reported allocations.", source.gender, "PIB · Her Progress, India's Progress · 25 Dec 2026"],
  ["The 2026–27 Gender Budget Statement also included allocations reported by how many Union Territories?", "5", ["2", "7", "9"], "The PIB backgrounder lists five Union Territories alongside 53 Ministries and Departments.", source.gender, "PIB · Her Progress, India's Progress · 25 Dec 2026"],
  ["Which Ministry's year-end review reported BHASHINI's language support and AKSHAR work in December 2026?", "Ministry of Electronics and Information Technology", ["Ministry of Railways", "Ministry of Ports, Shipping and Waterways", "Ministry of Home Affairs"], "The BHASHINI and AKSHAR details appear in MeitY's Year-End Review 2026.", source.bhashini, "PIB · MeitY Year-End Review 2026 · 22 Dec 2026"]
];

const GK = "General Knowledge", MATH = "Simple Arithmetic, Mental Ability and Reasoning", SPECIAL = "Special Topics";
const EN = "General English", ML = "Regional Language (Malayalam)";
// Table key -> the syllabus topics (per exam) that its questions belong to.
const places = {
  H: [[PRE, GK, "History"], [MAIN, GK, "Kerala and Indian History"]], W: [[PRE, GK, "History"]],
  G: [[PRE, GK, "Geography"], [MAIN, GK, "Geography"]], E: [[PRE, GK, "Economics"], [MAIN, GK, "Economics"]],
  V: [[PRE, GK, "Civics"]], K: [[PRE, GK, "Civics"], [MAIN, GK, "Kerala Governance and Administration"]],
  C: [[PRE, GK, "Indian Constitution"], [MAIN, SPECIAL, "Indian Constitution"]],
  A: [[PRE, GK, "Arts, Literature, Culture and Sports"]],
  B: [[PRE, GK, "Basics of Computer"]], BX: [[PRE, GK, "Basics of Computer"], [MAIN, SPECIAL, "Basics of IT and Cyber Crimes"]],
  X: [[MAIN, SPECIAL, "Basics of IT and Cyber Crimes"]],
  S: [[PRE, GK, "Science and Technology"]], SL: [[PRE, GK, "Science and Technology"], [MAIN, GK, "Life Science and Public Health"]],
  L: [[MAIN, GK, "Life Science and Public Health"]], P: [[MAIN, SPECIAL, "Human Psychology"]],
  N: [[MAIN, SPECIAL, "Bharatiya Nyaya Sanhita (BNS)"]], S2: [[MAIN, SPECIAL, "Bharatiya Nagarik Suraksha Sanhita (BNSS)"]],
  D: [[MAIN, SPECIAL, "Bharatiya Sakshya Adhiniyam (BSA)"]], R: [[MAIN, SPECIAL, "Right to Information Act"]],
  T: [[MAIN, SPECIAL, "Information Technology Act"]],
  EV: [[PRE, EN, "English Vocabulary"], [MAIN, EN, "English Vocabulary"]], EG: [[PRE, EN, "English Grammar"], [MAIN, EN, "English Grammar"]],
  M: [[PRE, ML, "Malayalam Language"], [MAIN, ML, "Malayalam Language"]],
  Q: [[PRE, MATH, "Simple Arithmetic"], [MAIN, MATH, "Simple Arithmetic"]],
  Z: [[PRE, MATH, "Mental Ability and Reasoning"], [MAIN, MATH, "Mental Ability and Reasoning"]],
  NEWS: [[PRE, "Current Affairs", "Current Affairs"], [MAIN, "Current Affairs", "Current Affairs"]]
};
const readJson = async (path) => JSON.parse(await readFile(resolve(root, path), "utf8"));
const key = (text) => text.trim().toLocaleLowerCase();
const digest = (text) => createHash("sha256").update(text).digest("hex");
function rng(seed) { let s = parseInt(digest(seed).slice(0, 8), 16) || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; }; }
function shuffled(items, random) { const out = items.slice(); for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; } return out; }

// ---- 1. Retire flawed or repeated questions from the first bank (switched off, never deleted). ----
const base = [...await readJson("content/kerala-si-prelims-questions.json"), ...await readJson("content/kerala-si-mains-questions.json")];
const replacedTopics = new Set(["N", "S2", "D", "R", "T", "M"].flatMap((code) => places[code].map((place) => place[2])));
const seen = { [PRE]: new Set(), [MAIN]: new Set() };
const retired = {};
for (const q of base) {
  const reason = /correct association|accurate statement/.test(q.concept) ? "unclear template"
    : q.options.some((option) => /^(None of these options|All of these options|Cannot be determined from the information given)$/.test(option)) ? "filler option"
    : q.concept.endsWith("Number analogy") ? "ambiguous rule"
    : replacedTopics.has(q.topic) ? "replaced by a better set"
    : /^Which constitutional provision or amendment is associated with|^Which provision is associated with “|^Which writ a /.test(q.prompt) ? "weak template"
    : /ratio (\d+):\1\b/.test(q.prompt) ? "trivial ratio"
    : q.prompt === "Which district is the largest in Kerala by area?" ? "answer changed in 2023"
    : seen[q.examId].has(key(q.prompt)) ? "repeated prompt" : null;
  if (reason) retired[q.id] = reason; else seen[q.examId].add(key(q.prompt));
}

// ---- 2. Question writer with validation. ----
const output = [];
function add(code, concept, prompt, answer, wrong, explanation, news = null) {
  prompt = prompt.trim(); answer = String(answer).trim();
  const options = [answer, ...wrong.map((item) => String(item).trim())];
  if (options.length !== 4 || new Set(options.map(key)).size !== 4 || options.some((item) => !item) || !explanation.trim() || /undefined|NaN|\{[ab]\}/.test(prompt + options.join() + explanation)) throw new Error(`Invalid question: ${prompt} | ${options.join(" / ")}`);
  let added = 0;
  for (const [examId, subject, topic] of places[code]) {
    if (seen[examId].has(key(prompt))) continue;
    seen[examId].add(key(prompt));
    const id = `${examId}-x-${digest(prompt).slice(0, 14)}`, mixed = shuffled(options, rng(id));
    output.push({ id, examId, subject, topic, concept, passage: null, prompt, options: mixed, answerIndex: mixed.indexOf(answer), explanation,
      difficulty: "Core", sourceType: "original", sourceName: news?.name || "Fieldnote original syllabus-based practice", sourceUrl: news?.url || syllabus[examId], rightsStatus: "author_created" });
    added++;
  }
  return added;
}

// ---- 2b. Likely questions: our own wording on points that official SI papers have asked (likely-*.txt). ----
const psc = "https://www.keralapsc.gov.in/";
const paperPages = {
  M2022: "sub-inspector-police-women-sub-inspector-police-degree-level-main-examination-police", M2023: "sub-inspector-police-trainee-main-examination-kerala-police-0",
  M2024: "sub-inspector-police-armed-police-sub-inspector-main-examination", M2025: "sub-inspector-police-armed-police-sub-inspector-main-malayalam",
  P2021a: "common-preliminary-examination-degree-level-stage-imalayalam-various", P2021b: "common-preliminary-examination-degree-level-stage-ii-various-0",
  P2022c: "common-preliminary-examination-2022-graduate-level-stage-iii-various-cat-no-0952019-0782021-1", P2023a: "common-preliminary-examination-stage-i-field-officer-kfdc-ltd-assistant-universities-sub-0",
  P2023b: "field-officer-kfdc-ltd-assistant-universities-sub-inspector-police-trainee-police-common", P2023c: "field-officer-kfdc-ltd-assistant-universities-sub-inspector-police-trainee-police-common-2",
  P2024a: "assistant-manager-excise-inspector-sub-inspector-police-etc-cpe-stage-i", P2024b: "common-preliminary-exam-2024degree-level-stage-ii", P2024c: "common-preliminary-exam-2024degree-level-sage-iii-kannada",
  P2025a: "graduate-level-preliminary-examinationsi-police-rfoexcise-inspector-malayalam", P2025b: "graduate-level-preliminary-examinationsi-police-rfoexcise-inspector-malayalam-1",
  P2026: "special-branch-asst-excise-inspector-si-police-assistant-junior-preliminary-examination"
};
let likelyCount = 0;
for (const file of ["likely-gk.txt", "likely-special.txt"]) {
  let code = null;
  for (const line of (await readFile(resolve(root, "content/kerala-si-facts", file), "utf8")).split(/\r?\n/)) {
    if (line.startsWith("@")) { code = line.slice(1).trim(); if (!places[code]) throw new Error(`Unknown topic code ${code}`); continue; }
    if (!line.trim()) continue;
    const [prompt, answer, w1, w2, w3, why, refs] = line.split("|");
    const papers = refs.split(" ").map((ref) => ref.split("-")[0]);
    if (papers.some((paper) => !paperPages[paper])) throw new Error(`Unknown paper: ${line}`);
    const names = [...new Set(papers.map((paper) => `${paper[0] === "M" ? "Mains" : "Prelims"} ${paper.slice(1, 5)}`))].join(", ");
    if (!add(code, "Likely question", prompt, answer, [w1, w2, w3], why, { name: `Likely question · point asked in SI ${names}`, url: psc + paperPages[papers[0]] })) console.log(`Already in the bank, skipped: ${prompt}`);
    else likelyCount++;
  }
}

// ---- 3. Knowledge tables: direct, reverse, and "which pairs are correctly matched" questions. ----
const article = (text) => text.replace(/\b([Aa]) (?=(?!uni|use|one|eu)[aeiou])/g, "$1n ");
const fill = (template, a, b) => { const text = article(template.replaceAll("{a}", a).replaceAll("{b}", b)); return text[0].toUpperCase() + text.slice(1); };
const factDir = resolve(root, "content", "kerala-si-facts");
const tables = [];
for (const file of (await readdir(factDir)).filter((name) => /^\d.*\.txt$/.test(name)).sort()) {
  for (const line of (await readFile(resolve(factDir, file), "utf8")).split(/\r?\n/)) {
    if (line.startsWith("# ")) {
      const [code, concept, forward, reverse, explain] = line.slice(2).split("|");
      tables.push({ code: file.startsWith("2-") && code === "S" ? "S2" : code, concept, forward, reverse, explain, rows: [] });
    } else if (line.trim()) {
      const at = line.indexOf(" = ");
      if (at < 0) throw new Error(`Fact line needs " = ": ${line}`);
      const [fact, note = ""] = line.slice(at + 3).split(" || "); // "a = b || note": the note is added to the explanation only
      tables.at(-1).rows.push([line.slice(0, at).trim(), fact.trim(), note.trim()]);
    }
  }
}
// Pick wrong options that are close in length and, for years and section numbers, close in value.
function distractors(answer, pool, random) {
  const choices = [...new Set(pool)].filter((item) => key(item) !== key(answer));
  const number = (text) => Number((/\d+/.exec(text) || [])[0]);
  const numeric = Number.isFinite(number(answer)) && choices.every((item) => Number.isFinite(number(item)));
  const ranked = choices.map((item) => [numeric ? Math.abs(number(item) - number(answer)) : Math.abs(item.length - answer.length), random(), item]).sort((x, y) => x[0] - y[0] || x[1] - y[1]);
  return shuffled(ranked.slice(0, 8), random).slice(0, 3).map((item) => item[2]);
}
const MATCHES = 1.5; // pair-matching questions per fact, in most tables
const MATCH_PER_ROW = { M: 0, EV: 0, EG: 0 };
for (const table of tables) {
  const { code, concept, rows } = table, as = rows.map((r) => r[0]), bs = rows.map((r) => r[1]);
  if (new Set(as.map(key)).size !== as.length) throw new Error(`${concept}: repeated left-hand fact`);
  if (new Set(bs.map(key)).size < 4) throw new Error(`${concept}: needs four different answers`);
  for (const [a, b, note] of rows) {
    const random = rng(concept + a + b), why = [fill(table.explain, a, b), note].filter(Boolean).join(" ");
    add(code, concept, fill(table.forward, a, b), b, distractors(b, bs, random), why);
    if (table.reverse !== "~" && bs.filter((item) => key(item) === key(b)).length === 1) add(code, concept, fill(table.reverse, a, b), a, distractors(a, as, random), why);
  }
  const wanted = Math.round(rows.length * (MATCH_PER_ROW[code] ?? MATCHES));
  const random = rng("match" + concept);
  const combos = ["1 only", "2 only", "3 only", "1 and 2 only", "1 and 3 only", "2 and 3 only", "1, 2 and 3"];
  const used = new Set();
  for (let made = 0, tries = 0; made < wanted && tries < wanted * 20; tries++) {
    const picked = shuffled(rows, random).slice(0, 3), signature = picked.map((r) => r[0]).sort().join("|");
    if (picked.length < 3 || used.has(signature)) continue;
    used.add(signature);
    const right = combos[Math.floor(random() * combos.length)], isRight = [1, 2, 3].map((n) => right.includes(String(n)));
    const shown = picked.map(([a, b], i) => [a, isRight[i] ? b : distractors(b, bs.filter((item) => !picked.some((r) => key(r[1]) === key(item))), random)[0]]);
    if (shown.some((pair) => !pair[1])) continue;
    const prompt = `Consider the following pairs (${concept}):\n1. ${shown[0].join(" – ")}\n2. ${shown[1].join(" – ")}\n3. ${shown[2].join(" – ")}\nWhich of the pairs given above is/are correctly matched?`;
    const verdict = isRight.every(Boolean) ? "All three pairs are correct." : picked.map(([a, b], i) => isRight[i] ? null : `Pair ${i + 1} is wrong; the correct match is ${a} – ${b}.`).filter(Boolean).join(" ");
    const why = [verdict, ...picked.map(([, , note], i) => note && `On pair ${i + 1}: ${note}`)].filter(Boolean).join(" ");
    if (add(code, `${concept} · pairs`, prompt, right, shuffled(combos.filter((c) => c !== right), random).slice(0, 3), why)) made++;
  }
}
for (const line of (await readFile(resolve(factDir, "grammar.txt"), "utf8")).split(/\r?\n/).filter(Boolean)) {
  const [prompt, answer, w1, w2, w3, why] = line.split("|");
  add("EG", "Grammar and usage", prompt, answer, [w1, w2, w3], why);
}

// ---- 4. Current affairs from linked official releases. ----
for (const [prompt, answer, wrong, why, url, name] of facts) add("NEWS", "Current affairs 2026", prompt, answer, wrong, why, { url, name });
let news = null;
for (const line of (await readFile(resolve(factDir, "current-affairs.txt"), "utf8")).split(/\r?\n/).filter(Boolean)) {
  if (line.startsWith("@")) { const [, name, url] = line.split("|"); news = { name, url }; continue; }
  const [prompt, answer, w1, w2, w3, why] = line.split("|");
  add("NEWS", "Current affairs 2026", prompt, answer, [w1, w2, w3], why, news);
}

// ---- 5. Arithmetic: wrong options come from the mistakes candidates actually make. ----
const fmt = (value) => Number.isInteger(value) ? String(value) : String(Number(value.toFixed(2)));
function sum(code, concept, prompt, value, mistakes, why, unit = "", before = "") {
  const answer = fmt(value), picked = [];
  const step = value >= 1000 ? 100 : value >= 200 ? 20 : value >= 50 ? 5 : value >= 10 ? 2 : 1;
  for (const candidate of [...mistakes, value + step, value - step, value + 2 * step, value + 3 * step]) {
    const text = fmt(candidate);
    if (candidate > 0 && text !== answer && !picked.includes(text) && picked.length < 3) picked.push(text);
  }
  add(code, concept, prompt, before + answer + unit, picked.map((item) => before + item + unit), why);
}
const gcd = (a, b) => b ? gcd(b, a % b) : a;
const names = ["Anil", "Beena", "Deepa", "Faisal", "Gopal", "Hari", "Jaya", "Kiran", "Latha", "Manu", "Neethu", "Rahim", "Sheela", "Thomas", "Vinod"];
for (let i = 0; i < 60; i++) {
  const name = names[i % 15], other = names[(i + 4) % 15];
  { const total = 200 + 40 * i, p = [35, 45, 55, 60, 65, 70, 75, 80][i % 8], v = total * p / 100; sum("Q", "Percentages", `Out of ${total} candidates who wrote a test, ${p}% passed. How many candidates passed?`, v, [total - v, total * (p + 10) / 100, total * (p - 5) / 100], `${p}% of ${total} = ${total} × ${p}/100 = ${fmt(v)}.`); }
  { const p = [10, 20, 25, 30, 40, 50][i % 6], old = 200 + 20 * i, v = old * (100 + p) / 100; sum("Q", "Percentage increase", `The price of an article rises by ${p}% from ₹${old}. What is the new price?`, v, [old * (100 - p) / 100, old + p, old * p / 100], `New price = ${old} × ${100 + p}/100 = ₹${fmt(v)}.`, "", "₹"); }
  { const cp = 240 + 20 * i, p = [5, 10, 15, 20, 25, 30][i % 6], sp = cp * (100 + p) / 100; sum("Q", "Profit and loss", `By selling an article for ₹${fmt(sp)}, a trader gains ${p}%. What was the cost price?`, cp, [sp * (100 - p) / 100, sp - p, sp * 100 / (100 - p)], `Cost price = ${fmt(sp)} × 100/${100 + p} = ₹${cp}.`, "", "₹"); }
  { const mp = 500 + 50 * i, d = [10, 12, 15, 20, 25][i % 5], v = mp * (100 - d) / 100; sum("Q", "Discount", `An article marked at ₹${mp} is sold at a discount of ${d}%. What is the selling price?`, v, [mp * d / 100, mp - d, mp * (100 + d) / 100], `Selling price = ${mp} × ${100 - d}/100 = ₹${fmt(v)}.`, "", "₹"); }
  { const p = 2000 + 500 * i, r = 4 + i % 9, t = 2 + i % 4, v = p * r * t / 100; sum("Q", "Simple interest", `${name} deposits ₹${p} at ${r}% simple interest per year. What amount will ${name} receive after ${t} years?`, p + v, [v, p + p * r / 100, p + v + p * r / 100], `Interest = ${p} × ${r} × ${t}/100 = ₹${fmt(v)}; amount = ₹${p} + ₹${fmt(v)} = ₹${fmt(p + v)}.`, "", "₹"); }
  { const p = 1000 * (i + 2), r = [5, 10, 20][i % 3], v = p * ((1 + r / 100) ** 2 - 1); sum("Q", "Compound interest", `Find the compound interest on ₹${p} for 2 years at ${r}% per year, compounded annually.`, v, [p * r * 2 / 100, p + v, p * r / 100], `Amount = ${p} × (1 + ${r}/100)² = ₹${fmt(p + v)}; interest = ₹${fmt(v)}.`, "", "₹"); }
  { const a = 2 + i % 5, b = a + 1 + i % 4, part = 50 + 10 * i, total = (a + b) * part, v = b * part; sum("Q", "Ratio and proportion", `₹${total} is shared between ${name} and ${other} in the ratio ${a}:${b}. How much does ${other} get?`, v, [a * part, total / 2, (b - a) * part], `Total parts = ${a + b}; one part = ₹${part}; ${other} gets ${b} × ${part} = ₹${v}.`, "", "₹"); }
  { const s = [36, 45, 54, 60, 72, 90][i % 6], len = 100 + 10 * i, v = len / (s * 5 / 18); sum("Q", "Trains", `A train ${len} m long runs at ${s} km/h. How many seconds does it take to cross a pole?`, v, [len / s, 2 * v, len / (s * 5 / 18) + 5], `${s} km/h = ${fmt(s * 5 / 18)} m/s; time = ${len} ÷ ${fmt(s * 5 / 18)} = ${fmt(v)} seconds.`, " seconds"); }
  { const s = 30 + 5 * (i % 13), t = 2 + i % 6 + (i % 2) / 2, d = s * t; sum("Q", "Speed, time and distance", `A police vehicle covers ${fmt(d)} km in ${fmt(t)} hours. What is its average speed?`, s, [s + 5, s - 5, s + 10], `Speed = ${fmt(d)} ÷ ${fmt(t)} = ${s} km/h.`, " km/h"); }
  { const pairs = [[10, 15], [12, 24], [20, 30], [6, 12], [15, 30], [12, 6], [9, 18], [24, 48], [10, 40], [20, 5], [30, 60], [21, 28], [18, 36], [14, 35], [28, 21]], [a, b] = pairs[i % 15]; if (i < 15) { const v = a * b / (a + b); sum("Q", "Time and work", `${name} can finish a job in ${a} days and ${other} in ${b} days. In how many days can they finish it together?`, v, [(a + b) / 2, a + b, Math.abs(a - b)], `One day's work together = 1/${a} + 1/${b} = ${a + b}/${a * b}; time = ${fmt(v)} days.`, " days"); } }
  { const n = 5 + i % 6, avg = 20 + i, extra = avg + n + 1, v = (n * avg + extra) / (n + 1); sum("Q", "Average", `The average of ${n} numbers is ${avg}. If the number ${extra} is added, what is the new average?`, v, [(avg + extra) / 2, avg, v + 2], `New total = ${n} × ${avg} + ${extra} = ${n * avg + extra}; divided by ${n + 1} gives ${fmt(v)}.`); }
  { const l = 12 + i, w = 6 + i % 9, v = 2 * (l + w); sum("Q", "Mensuration", `A rectangular parade area is ${l} m long and ${w} m wide. What length of fencing is needed to enclose it?`, v, [l * w, l + w, v + 4], `Perimeter = 2 × (${l} + ${w}) = ${v} m.`, " m"); }
  { const r = 7 * (1 + i % 10), circle = i % 2, v = circle ? 22 / 7 * r * r : 2 * 22 / 7 * r; if (i < 20) sum("Q", "Mensuration", `Find the ${circle ? "area" : "circumference"} of a circle of radius ${r} cm (take π = 22/7).`, v, circle ? [2 * 22 / 7 * r, v / 2, v * 2] : [22 / 7 * r, 22 / 7 * r * r, v * 2], circle ? `Area = 22/7 × ${r}² = ${v} cm².` : `Circumference = 2 × 22/7 × ${r} = ${v} cm.`, circle ? " cm²" : " cm"); }
  { const g = 2 + i % 11, x = g * (2 + i % 5), y = g * (3 + i % 7), hcf = gcd(x, y), lcm = x * y / hcf; if (x !== y) { sum("Q", "LCM and HCF", `Find the LCM of ${x} and ${y}.`, lcm, [hcf, x * y, lcm * 2], `HCF = ${hcf}; LCM = ${x} × ${y} ÷ ${hcf} = ${lcm}.`); sum("Q", "LCM and HCF", `Find the HCF of ${x} and ${y}.`, hcf, [lcm, hcf * 2, hcf + 1], `The largest number that divides both ${x} and ${y} is ${hcf}.`); } }
  { const a = 3 + i, d = 2 + i % 7, n = 10 + i % 15, v = a + (n - 1) * d; sum("Q", "Progressions", `What is the ${n}th term of the arithmetic progression ${a}, ${a + d}, ${a + 2 * d}, ...?`.replace(/(\d)(1)th/, (m, x) => x === "1" ? m : `${x}1st`).replace(/([^1]2)th/, "$1nd").replace(/([^1]3)th/, "$1rd"), v, [a + n * d, a * n, v - d], `Term = ${a} + (${n} − 1) × ${d} = ${v}.`); }
  { const b = 2 + i % 6, m = 3 + i % 4, n = 2 + (i >> 2) % 3, v = b ** (m - 1); sum("Q", "Laws of exponents", `Simplify: ${b}^${m + n} ÷ ${b}^${n + 1}.`, v, [b ** m, b * (m - 1), b ** (m + 1)], `Subtract the powers: ${b}^(${m + n} − ${n + 1}) = ${b}^${m - 1} = ${v}.`); }
  { const x = 11 + i, v = x * x; sum("Q", "Squares and square roots", `What is the square root of ${v}?`, x, [x + 2, x - 2, x + 10], `${x} × ${x} = ${v}, so √${v} = ${x}.`); }
  { const x = 5 + i % 12, y = 2 + i % 7, z = 3 + i % 5, v = x + y * z - y; sum("Q", "Basic operations", `Find the value of ${x} + ${y} × ${z} − ${y}.`, v, [(x + y) * z - y, x + y * (z - y), v + y], `Multiply first: ${x} + ${y * z} − ${y} = ${v}.`); }
}

// ---- 6. Mental ability and reasoning. ----
const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ", shift = (word, n) => [...word].map((ch) => alphabet[(alphabet.indexOf(ch) + n + 26) % 26]).join("");
const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const codeWords = ["PATROL", "RESCUE", "RECORD", "JUSTICE", "OFFICER", "SAFETY", "BRIDGE", "RIVER", "SCHOOL", "COUNCIL", "ENERGY", "FOREST", "OCEAN", "CULTURE", "POLICY", "REPORT", "SIGNAL", "SERVICE", "VILLAGE", "NATION"];
for (let i = 0; i < 60; i++) {
  { const s = 2 + i % 10, d = 2 + (i >> 1) % 6, a = [s]; for (let k = 0; k < 5; k++) a.push(a[k] + d + k * (1 + i % 3)); sum("Z", "Number series", `Find the next number: ${a.slice(0, 5).join(", ")}, ?`, a[5], [a[4] + (a[4] - a[3]), a[5] + 2, a[5] - 3], `The differences are ${a.slice(1).map((x, k) => x - a[k]).join(", ")}; the next number is ${a[5]}.`); }
  { const s = 1 + i % 9, m = 2 + i % 3, c = (i >> 1) % 5, a = [s]; for (let k = 0; k < 4; k++) a.push(a[k] * m + c); sum("Z", "Number series", `Complete the series: ${a.slice(0, 4).join(", ")}, ?`, a[4], [a[3] * m, a[4] + m, a[3] + (a[3] - a[2])], `Each term is multiplied by ${m}${c ? ` and ${c} is added` : ""}; the next number is ${a[4]}.`); }
  { const s = i % 26, d = 1 + i % 5, a = [0, 1, 2, 3, 4].map((k) => alphabet[(s + k * d) % 26] + alphabet[(25 - s - k * d + 260) % 26]); add("Z", "Letter series", `Complete the letter series: ${a.slice(0, 4).join(", ")}, ?`, a[4], [shift(a[4], 1), a[4][0] + shift(a[4][1], 1), shift(a[4][0], 1) + a[4][1]], `The first letter moves forward ${d} and the second moves back ${d} each time, giving ${a[4]}.`); }
  { const w = codeWords[i % 20], n = [1, 2, 3, -1, -2][(i + (i / 20 | 0)) % 5], sample = codeWords[(i + 7) % 20], v = shift(w, n); add("Z", "Coding and decoding", `In a certain code ${sample} is written as ${shift(sample, n)}. How is ${w} written in that code?`, v, [n + 1, -n, n - 1, n + 2, n - 2, n + 3].filter((k, at, all) => k !== 0 && k !== n && all.indexOf(k) === at).slice(0, 3).map((k) => shift(w, k)), `Each letter moves ${Math.abs(n)} place${Math.abs(n) > 1 ? "s" : ""} ${n > 0 ? "forward" : "back"}, so ${w} becomes ${v}.`); }
  { const legs = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17], [12, 16, 20]], [x, y, h] = legs[i % 6], [d1, d2] = [["north", "east"], ["south", "west"], ["east", "south"], ["west", "north"]][(i / 6 | 0) % 4]; if (i < 24) sum("Z", "Direction and distance", `${names[i % 15]} walks ${x} km ${d1} and then ${y} km ${d2}. How far is ${names[i % 15]} from the starting point in a straight line?`, h, [x + y, y - x, h + 1], `The path makes a right angle, so distance = √(${x}² + ${y}²) = ${h} km.`, " km"); }
  { const dirs = ["north", "east", "south", "west"], f = i % 4, turns = [[1, 1], [1, 3], [3, 3], [1, 2], [3, 1], [2, 3]][(i >> 2) % 6], word = { 1: "turns right", 2: "turns around", 3: "turns left" }, end = (f + turns[0] + turns[1]) % 4; if (i < 24) add("Z", "Direction sense", `${names[i % 15]} faces ${dirs[f]}, ${word[turns[0]]} and then ${word[turns[1]]}. Which direction does ${names[i % 15]} face now?`, dirs[end], dirs.filter((d) => d !== dirs[end]), `Facing ${dirs[f]}, the first move leads to ${dirs[(f + turns[0]) % 4]} and the second to ${dirs[end]}.`); }
  { const day = i % 7, n = 10 + i * 3, v = weekdays[(day + n) % 7]; add("Z", "Calendar", `If today is ${weekdays[day]}, what day of the week will it be after ${n} days?`, v, shuffled(weekdays.filter((d) => d !== v), rng("cal" + i)).slice(0, 3), `${n} leaves remainder ${n % 7} when divided by 7; ${n % 7} day(s) after ${weekdays[day]} is ${v}.`); }
  { const h = 1 + i % 12, m = [0, 10, 20, 30, 40, 50][(i * 5 + (i / 12 | 0)) % 6], raw = Math.abs(30 * (h % 12) - 5.5 * m), v = Math.min(raw, 360 - raw); if (v > 0) sum("Z", "Clock", `What is the smaller angle between the hands of a clock at ${h}:${String(m).padStart(2, "0")}?`, v, [360 - v, Math.abs(30 * (h % 12) - 6 * m) || v + 15, v + 10].filter((x) => x <= 360), `Angle = |30 × ${h % 12} − 5.5 × ${m}|, taking the smaller side: ${fmt(v)}°.`, "°"); }
  { const n = 30 + i % 25, top = 5 + i % 17, v = n - top + 1; sum("Z", "Ranking", `In a class of ${n} students, ${names[i % 15]} is ranked ${top} from the top. What is the rank from the bottom?`, v, [n - top, n - top + 2, top], `Rank from the bottom = ${n} − ${top} + 1 = ${v}.`); }
  { const k = 2 + i % 3, age = 6 + i % 10, yrs = 3 + i % 7; sum("Z", "Ages", `A parent is ${k + 1} times as old as a child who is ${age} years old. What will be the sum of their ages after ${yrs} years?`, (k + 2) * age + 2 * yrs, [(k + 2) * age, (k + 2) * age + yrs, (k + 1) * age + yrs], `Present sum = ${age} + ${(k + 1) * age} = ${(k + 2) * age}; after ${yrs} years add 2 × ${yrs}: ${(k + 2) * age + 2 * yrs}.`, " years"); }
}
for (const [items, odd, why] of [["rose, lily, jasmine, carrot", "carrot", "Carrot is a vegetable root; the others are flowers"], ["triangle, square, circle, rectangle", "circle", "A circle has no straight sides"], ["copper, iron, silver, oxygen", "oxygen", "Oxygen is a gas and a non-metal"], ["Mercury, Venus, Moon, Mars", "Moon", "The Moon is a satellite; the others are planets"], ["sparrow, crow, bat, parrot", "bat", "The bat is a mammal; the others are birds"], ["9, 16, 25, 30", "30", "30 is not a perfect square"], ["2, 3, 5, 9", "9", "9 is not a prime number"], ["8, 27, 64, 81", "81", "81 is not a perfect cube"], ["Theyyam, Kathakali, Mohiniyattam, Yakshagana", "Yakshagana", "Yakshagana belongs mainly to Karnataka; the others to Kerala"], ["Periyar, Pamba, Godavari, Chaliyar", "Godavari", "The Godavari does not flow in Kerala"], ["robbery, theft, extortion, bail", "bail", "Bail is a legal relief; the others are offences"], ["Hindi, Tamil, Python, Malayalam", "Python", "Python is a programming language"], ["whale, shark, dolphin, seal", "shark", "The shark is a fish; the others are mammals"], ["kidney, liver, heart, femur", "femur", "The femur is a bone; the others are organs"], ["RAM, keyboard, mouse, scanner", "RAM", "RAM is memory; the others are input devices"]]) {
  const list = items.split(", "); add("Z", "Odd one out", `Find the odd one out: ${items}.`, odd, list.filter((item) => item !== odd), `${why}.`);
}
for (const [prompt, answer, wrong, why] of [
  ["Doctor : Hospital :: Teacher : ?", "School", ["Book", "Student", "Lesson"], "A teacher works in a school as a doctor works in a hospital"], ["Pen : Write :: Knife : ?", "Cut", ["Sharp", "Steel", "Kitchen"], "A knife is used to cut"], ["Kerala : Thiruvananthapuram :: Karnataka : ?", "Bengaluru", ["Mysuru", "Mangaluru", "Hubballi"], "Bengaluru is the capital of Karnataka"], ["Thermometer : Temperature :: Barometer : ?", "Pressure", ["Humidity", "Wind", "Rainfall"], "A barometer measures atmospheric pressure"], ["Lion : Den :: Bee : ?", "Hive", ["Nest", "Web", "Burrow"], "Bees live in a hive"], ["Eye : Sight :: Ear : ?", "Hearing", ["Sound", "Head", "Taste"], "The ear is the organ of hearing"], ["India : Rupee :: Japan : ?", "Yen", ["Yuan", "Won", "Ringgit"], "The yen is the currency of Japan"], ["Cow : Calf :: Horse : ?", "Foal", ["Cub", "Lamb", "Kid"], "A young horse is a foal"], ["Judge : Court :: Pilot : ?", "Aircraft", ["Airport", "Sky", "Ticket"], "A pilot works in an aircraft"], ["Book : Pages :: Year : ?", "Months", ["Calendar", "Time", "Festival"], "A year is made up of months"], ["Heart : Cardiologist :: Skin : ?", "Dermatologist", ["Neurologist", "Dentist", "Oncologist"], "A dermatologist treats the skin"], ["Hot : Cold :: Victory : ?", "Defeat", ["Triumph", "Battle", "Medal"], "The words are opposites"]]) add("Z", "Word analogy", `Complete the analogy: ${prompt}`, answer, wrong, `${why}.`);
for (const [prompt, answer, wrong, why] of [
  ["Pointing to a man, Latha said, “He is the only son of my father's father.” How is the man related to Latha?", "Father", ["Uncle", "Brother", "Grandfather"], "The only son of her father's father is her father"], ["A is B's sister. C is B's mother. D is C's father. How is A related to D?", "Granddaughter", ["Daughter", "Grandmother", "Niece"], "A is C's daughter and C is D's daughter"], ["P is the brother of Q. Q is the daughter of R. How is P related to R?", "Son", ["Nephew", "Brother", "Father"], "P and Q share the same parent, and P is male"], ["Anil's mother is the only daughter of Meera's mother. How is Meera related to Anil, if Meera is a woman?", "Mother", ["Aunt", "Sister", "Grandmother"], "The only daughter of Meera's mother is Meera herself"], ["X's father is Y's son. How is Y related to X, if Y is a man?", "Grandfather", ["Father", "Uncle", "Brother"], "Y is the father of X's father"], ["M is the son of N. N is the sister of K, who is a man. How is K related to M?", "Maternal uncle", ["Father", "Cousin", "Grandfather"], "K is M's mother's brother"], ["R is the wife of S. S is the brother of T, who is a woman. How is R related to T?", "Sister-in-law", ["Sister", "Mother", "Cousin"], "A brother's wife is a sister-in-law"]]) add("Z", "Family relations", prompt, answer, wrong, `${why}.`);

// ---- 7. Final checks and files. ----
const prompts = new Set(), ids = new Set();
for (const q of output) {
  const p = q.examId + key(q.prompt);
  if (prompts.has(p) || ids.has(q.id)) throw new Error(`Repeated question: ${q.id}`);
  prompts.add(p); ids.add(q.id);
}
await writeFile(resolve(root, "content/kerala-si-extra-questions.json"), JSON.stringify(output, null, 1) + "\n", "utf8");
await writeFile(resolve(root, "content/kerala-si-retired.json"), JSON.stringify(retired, null, 1) + "\n", "utf8");
for (const examId of [PRE, MAIN]) {
  const kept = base.filter((q) => q.examId === examId && !retired[q.id]).length, fresh = output.filter((q) => q.examId === examId).length;
  console.log(`${examId}: ${kept} earlier questions kept + ${fresh} new = ${kept + fresh} active`);
}
console.log(`Retired ${Object.keys(retired).length} flawed or repeated questions; ${output.length} new questions written.`);
console.log(`Likely questions from past SI papers: ${likelyCount}.`);
