import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const read = async (name) => JSON.parse(await readFile(resolve(root, name), "utf8"));
const common = new Map();
for (const file of ["content/practice-questions.json", "content/expanded-practice-questions.json", "content/advanced-practice-questions.json"]) {
  for (const q of await read(file)) if (!common.has(q.id)) common.set(q.id, q);
}
const commonRows = [...common.values()];
if (commonRows.length !== 2800) throw new Error(`Expected 2,800 common questions, found ${commonRows.length}.`);

const slug = (value) => value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
function hash(value) { let out = 2166136261; for (const ch of value) out = Math.imul(out ^ ch.charCodeAt(0), 16777619); return out >>> 0; }
function shuffled(values, seed) {
  const out = values.slice(); let state = hash(seed) || 1;
  for (let i = out.length - 1; i > 0; i--) { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; const j = state % (i + 1); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}
const rows = { "ib-acio": [], "navy-ssc": [] };
function add(examId, subject, topic, concept, prompt, answer, distractors, explanation, ordinal, difficulty = "Core") {
  const id = `${examId}-${slug(topic)}-${slug(concept)}-${String(ordinal).padStart(3, "0")}`;
  const options = shuffled([String(answer), ...distractors.map(String)], id);
  rows[examId].push({ id, examId, subject, topic, concept, passage: null, prompt, options, answerIndex: options.indexOf(String(answer)), explanation, difficulty });
}

for (const examId of ["ib-acio", "navy-ssc"]) {
  const subjectMap = examId === "ib-acio"
    ? { "General Knowledge": "General Studies", Mathematics: "Numerical Aptitude" }
    : { "General Knowledge": "General Awareness", Mathematics: "Numerical Aptitude" };
  for (const q of commonRows) {
    const topic = q.topic === "Modern history" ? "Indian history" : q.topic;
    rows[examId].push({
      ...q,
      id: `${examId}-common-${q.id}`,
      examId,
      subject: subjectMap[q.subject] || q.subject,
      topic,
      prompt: q.q ?? q.prompt,
      answerIndex: q.answer ?? q.answerIndex,
      sourceName: "Fieldnote original practice",
      sourceType: "original",
      rightsStatus: "author_created",
    });
  }
}

const ibWords = ["NAVY","SHIP","FLEET","CREW","COAST","RADAR","SONAR","OCEAN","PORT","SOUTH","ENGINE","BRIDGE","ANCHOR","DELTA","RIVER","TRACK","ALERT","WATCH","SIGNAL","RADIO","BORDER","DEPOT","ARMY","BASE","FIELD","INTEL","MAPS","SCOUT","GUARD","BEACON","ISLAND","HARBOR","SAFETY","PATROL","SECURE","CABLE","CLOUD","DATA","LIGHT","POWER","ORBIT","CYBER","CODE","GATE","CHECK","TRUST","VAULT","SIREN","SHORE","ROUTE"];
const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
function shiftWord(word, shift) { return [...word].map((ch) => letters[(letters.indexOf(ch) + shift) % 26]).join(""); }
function letterAt(position) { return letters[((position % 26) + 26) % 26]; }
function direction(dx, dy) { return dy === 0 ? (dx > 0 ? "East" : "West") : dx === 0 ? (dy > 0 ? "North" : "South") : dy > 0 ? (dx > 0 ? "North-east" : "North-west") : dx > 0 ? "South-east" : "South-west"; }

function seriesQuestions(examId, topic, subject, count, offset = 0) {
  for (let i = 0; i < count; i++) {
    const n = offset + i, start = 3 + (n % 37), step = 2 + (n % 11), sequence = Array.from({ length: 5 }, (_, j) => start + step * j), answer = start + step * 5;
    add(examId, subject, topic, "Number series", `Choose the next number: ${sequence.join(", ")}, ?`, answer,
      [answer + step, answer - step, answer + 1], `Each term increases by ${step}; the next term is ${sequence[4]} + ${step} = ${answer}.`, i + 1 + offset, i % 8 === 7 ? "Challenge" : "Core");
  }
}
function codingQuestions(examId, topic, subject, count, offset = 0) {
  for (let i = 0; i < count; i++) {
    const n = offset + i, word = ibWords[n % ibWords.length], shift = 1 + (n % 5), answer = shiftWord(word, shift);
    const alternatives = [shiftWord(word, shift + 1), shiftWord(word, shift + 2), shiftWord(word, shift + 3)];
    add(examId, subject, topic, "Letter coding", `If each letter is moved ${shift} place${shift === 1 ? "" : "s"} forward in the alphabet, how is ${word} coded?`, answer, alternatives,
      `Move each letter of ${word} forward by ${shift} place${shift === 1 ? "" : "s"} to get ${answer}.`, i + 1 + offset);
  }
}
function analogyQuestions(examId, topic, subject, count, offset = 0) {
  for (let i = 0; i < count; i++) {
    const n = offset + i, k = 2 + (n % 4), c = 1 + (n % 9), a = 3 + (n % 19), b = a * k + c, x = 5 + ((n * 3) % 23), answer = x * k + c;
    add(examId, subject, topic, "Number analogy", `Complete the analogy: ${a} : ${b} :: ${x} : ?`, answer,
      [answer + k, answer - k, x + k + c], `The first number is multiplied by ${k} and then ${c} is added (${a} × ${k} + ${c} = ${b}); apply the same rule to ${x}.`, i + 1 + offset);
  }
}
function directionQuestions(examId, topic, subject, count, offset = 0) {
  const moves = ["north", "east", "south", "west"];
  for (let i = 0; i < count; i++) {
    const n = offset + i, first = 2 + (n % 8), second = 1 + ((n * 3) % 7), third = 2 + ((n * 5) % 6), d1 = moves[n % 4], d2 = moves[(n + 1) % 4], d3 = moves[(n + 2) % 4];
    const delta = { north: [0, 1], east: [1, 0], south: [0, -1], west: [-1, 0] }, x = delta[d1][0] * first + delta[d2][0] * second + delta[d3][0] * third, y = delta[d1][1] * first + delta[d2][1] * second + delta[d3][1] * third;
    const answer = direction(x, y), options = ["North", "South", "East", "West", "North-east", "North-west", "South-east", "South-west"].filter((v) => v !== answer);
    add(examId, subject, topic, "Direction sense", `A person walks ${first} units ${d1}, ${second} units ${d2}, then ${third} units ${d3}. In which direction are they from the starting point?`, answer,
      shuffled(options, `${examId}-${n}`).slice(0, 3), `The net displacement is ${x} units east-west and ${y} units north-south, so the final direction is ${answer}.`, i + 1 + offset);
  }
}
function syllogismQuestions(examId, topic, subject, count, offset = 0) {
  const nouns = ["analysts","officers","signals","reports","networks","vessels","pilots","stations","records","teams","routes","messages","sensors","ports","cadets","islands","units","maps","devices","agents","ships","batteries","briefings","patrols","codes","files","rivers","districts","systems","groups","surveys","commands","experts","checks","plans","alerts","budgets","laws","witnesses","missions"];
  for (let i = 0; i < count; i++) {
    const n = offset + i, a = nouns[n % nouns.length], b = nouns[(n + 7) % nouns.length], c = nouns[(n + 16) % nouns.length], answer = `No ${a} are ${c}.`;
    add(examId, subject, topic, "Syllogism", `Statements: All ${a} are ${b}. No ${b} is ${c}. Which conclusion follows?`, answer,
      [`All ${c} are ${a}.`, `Some ${a} are ${c}.`, `No valid conclusion can be drawn.`], `Since every ${a} is within the ${b} group and no ${b} is a ${c}, no ${a} can be a ${c}.`, i + 1 + offset);
  }
}
function wordSeriesQuestions(examId, topic, subject, count, offset = 0) {
  for (let i = 0; i < count; i++) {
    const n = offset + i, start = n % 13, step = 1 + (n % 5), sequence = Array.from({ length: 5 }, (_, j) => letterAt(start + j * step)), answer = letterAt(start + 5 * step);
    add(examId, subject, topic, "Alphabet series", `Choose the next letter: ${sequence.join(", ")}, ?`, answer,
      [letterAt(start + 4 * step), letterAt(start + 5 * step + 1), letterAt(start + 5 * step - 1)], `The letters advance by ${step} position${step === 1 ? "" : "s"} each time; the next letter is ${answer}.`, i + 1 + offset);
  }
}
function classificationQuestions(examId, topic, subject, count, offset = 0) {
  const sets = [
    ["2, 3, 5, 9", "9", "2, 3, and 5 are prime; 9 is composite."],
    ["8, 27, 64, 100", "100", "8, 27, and 64 are perfect cubes; 100 is not."],
    ["16, 25, 36, 48", "48", "16, 25, and 36 are perfect squares; 48 is not."],
    ["12, 18, 24, 31", "31", "12, 18, and 24 are even; 31 is odd."],
    ["7, 14, 21, 30", "30", "7, 14, and 21 are multiples of 7; 30 is not."],
    ["A, E, I, B", "B", "A, E, and I are vowels; B is a consonant."],
    ["3, 6, 12, 25", "25", "The first three double at each step; 25 does not continue the pattern."],
    ["11, 13, 17, 21", "21", "11, 13, and 17 are prime; 21 is composite."]
  ];
  const candidates = ["2","3","5","7","9","12","16","18","21","24","25","27","30","31","36","48","64","100","A","B","E","I"];
  for (let i = 0; i < count; i++) {
    const n = offset + i, [set, answer, explanation] = sets[n % sets.length];
    add(examId, subject, topic, "Classification", `Which item is the odd one out in this group: ${set}?`, answer,
      shuffled(candidates.filter((x) => !set.split(", ").includes(x) && x !== answer), `${examId}-${n}`).slice(0, 3), explanation, i + 1 + offset);
  }
}
function arithmeticQuestions(examId, topic, subject, count, offset = 0) {
  for (let i = 0; i < count; i++) {
    const n = offset + i, percent = 5 * (1 + (n % 18)), base = 100 + 20 * (n % 45), answer = percent * base / 100;
    add(examId, subject, topic, "Mental arithmetic", `What is ${percent}% of ${base}?`, answer,
      [answer + percent, answer - percent, answer + base / 10], `${percent}% of ${base} = ${percent}/100 × ${base} = ${answer}.`, i + 1 + offset);
  }
}
function ratioQuestions(examId, topic, subject, count, offset = 0) {
  for (let i = 0; i < count; i++) {
    const n = offset + i, a = 2 + (n % 6), b = 3 + ((n * 2) % 7), unit = 4 + (n % 14), total = unit * (a + b), answer = unit * Math.max(a, b), other = unit * Math.min(a, b);
    add(examId, subject, topic, "Ratio calculation", `A quantity of ${total} is divided in the ratio ${a}:${b}. What is the larger share?`, answer,
      [other, total / 2, answer + unit], `There are ${a + b} parts, so each part is ${unit}; the larger share is ${Math.max(a, b)} × ${unit} = ${answer}.`, i + 1 + offset);
  }
}
function symbolQuestions(examId, topic, subject, count, offset = 0) {
  const symbols = ["↑","→","↓","←"];
  for (let i = 0; i < count; i++) {
    const n = offset + i, turns = 1 + (n % 3), start = n % 4, sequence = Array.from({ length: 5 }, (_, j) => symbols[(start + j * turns) % 4]), answer = symbols[(start + 5 * turns) % 4];
    add(examId, subject, topic, "Spatial pattern", `A pointer turns clockwise by ${turns} quarter-turn${turns === 1 ? "" : "s"} each step. Continue the sequence: ${sequence.join(" ")} ?`, answer,
      symbols.filter((x) => x !== answer).slice(0, 3), `Continue the same ${turns}-quarter-turn clockwise rotation; the next pointer is ${answer}.`, i + 1 + offset);
  }
}

function factBank(examId, subject, topic, facts, prefix) {
  facts = facts.slice(0, 50);
  const forms = [
    (name) => `What is the main purpose or meaning of ${name}?`,
    (name) => `Which description correctly matches “${name}”?`,
    (name) => `A revision card is labelled “${name}”. Which note belongs on its reverse?`,
    (name) => `Choose the accurate recall statement about ${name}.`
  ];
  facts.forEach(([name, answer, explanation], i) => {
    const decoys = [7, 16, 29].map((step) => facts[(i + step) % facts.length][1]);
    for (let variant = 0; variant < forms.length; variant++) {
      add(examId, subject, topic, name, forms[variant](name), answer, decoys, explanation, i * 4 + variant + 1,
        (i * 4 + variant) % 13 === 12 ? "Challenge" : "Core");
    }
  });
}

const currentAffairsFacts = [
  ["PM Surya Ghar: Muft Bijli Yojana","support for rooftop solar installations in households","The scheme promotes household rooftop solar adoption."],
  ["PM-KISAN","income support to eligible farmer families","PM-KISAN provides income support to eligible farmer families."],
  ["PM Vishwakarma","support for traditional artisans and craftspeople","The programme supports traditional artisans through training and related assistance."],
  ["Ayushman Bharat PM-JAY","health cover for eligible families for hospital care","PM-JAY provides health protection for eligible families."],
  ["Jal Jeevan Mission","functional household tap-water connections in rural areas","The mission focuses on rural household tap-water connections."],
  ["Pradhan Mantri Awas Yojana–Urban","housing support for eligible urban households","PMAY-U is the urban housing programme."],
  ["Pradhan Mantri Awas Yojana–Gramin","housing support for eligible rural households","PMAY-G is the rural housing programme."],
  ["Pradhan Mantri Ujjwala Yojana","LPG connections for eligible women in poor households","Ujjwala expands access to clean cooking fuel through LPG connections."],
  ["Mahatma Gandhi National Rural Employment Guarantee Act","a legal guarantee of wage employment for rural households","MGNREGA provides a demand-based rural wage-employment guarantee."],
  ["Pradhan Mantri Fasal Bima Yojana","crop insurance for farmers","PMFBY is the crop-insurance scheme."],
  ["Pradhan Mantri MUDRA Yojana","credit support for micro and small businesses","MUDRA supports lending to micro and small non-corporate businesses."],
  ["Stand-Up India","bank loans for greenfield enterprises promoted by women and SC/ST entrepreneurs","Stand-Up India facilitates bank credit for eligible women and SC/ST entrepreneurs."],
  ["Startup India","building an enabling ecosystem for startups","Startup India is a policy initiative to strengthen the startup ecosystem."],
  ["Digital India","digital public infrastructure and online public services","Digital India promotes digital infrastructure and delivery of government services."],
  ["Skill India","vocational and employability skill development","Skill India focuses on skills and vocational training."],
  ["Pradhan Mantri Jan-Dhan Yojana","financial inclusion through access to basic banking","PMJDY brings people into the formal banking system."],
  ["PM SVANidhi","working-capital support for eligible street vendors","PM SVANidhi is a micro-credit scheme for street vendors."],
  ["Atal Pension Yojana","a contributory pension scheme for old-age income security","APY is a pension scheme administered through the pension system."],
  ["Pradhan Mantri Jeevan Jyoti Bima Yojana","life insurance cover","PMJJBY is a life-insurance scheme."],
  ["Pradhan Mantri Suraksha Bima Yojana","accident insurance cover","PMSBY provides accident-insurance cover."],
  ["POSHAN Abhiyaan","improving nutrition outcomes","POSHAN Abhiyaan coordinates efforts to address malnutrition."],
  ["PM POSHAN","school meals for eligible children in government and aided schools","PM POSHAN provides school meals and supports nutrition and attendance."],
  ["Samagra Shiksha","an integrated programme for school education","Samagra Shiksha covers school education from pre-school to senior secondary levels."],
  ["Aspirational Districts Programme","improving development indicators through district-level monitoring","The programme tracks development indicators and supports convergence in selected districts."],
  ["Aspirational Blocks Programme","focused improvement of development indicators at block level","The programme applies a data-led development approach to selected blocks."],
  ["National Education Policy 2020","a framework for education reform and learning","NEP 2020 sets a broad policy framework for school and higher education."],
  ["National Food Security Act","legal entitlements to subsidised food grains for eligible households","The Act provides a statutory framework for food-security entitlements."],
  ["One Nation One Ration Card","portability of ration benefits across locations","ONORC enables eligible beneficiaries to access ration entitlements away from their registered location."],
  ["Unified Payments Interface","instant interoperable digital payments","UPI is an instant payment system operated by NPCI."],
  ["Aadhaar","a verifiable identity number issued by UIDAI","UIDAI issues Aadhaar numbers to residents after identity enrolment."],
  ["Goods and Services Tax Council","recommending GST-related rates and policy decisions","The GST Council is the constitutional forum for recommendations on GST."],
  ["Reserve Bank of India","India’s central bank and monetary authority","RBI performs central-banking functions and conducts monetary policy."],
  ["Securities and Exchange Board of India","regulating and developing India’s securities market","SEBI regulates the securities market and protects investors."],
  ["NABARD","development finance and support for agriculture and rural development","NABARD is a key development institution for agriculture and rural development."],
  ["NITI Aayog","a policy think tank supporting cooperative federalism","NITI Aayog provides policy advice and supports cooperative federalism."],
  ["National Statistical Office","official statistics and statistical surveys","NSO compiles and publishes major official statistics."],
  ["Finance Commission","recommending distribution of tax revenues between the Union and states","The Finance Commission recommends fiscal transfers and grants between levels of government."],
  ["Comptroller and Auditor General of India","auditing government receipts and expenditure","The CAG audits public accounts and reports on public finance."],
  ["Election Commission of India","conducting and supervising elections to Parliament and state legislatures","The ECI administers elections within its constitutional remit."],
  ["Union Public Service Commission","conducting recruitment examinations for Union services","UPSC conducts examinations and advises on recruitment to Union services."],
  ["National Human Rights Commission","addressing human-rights protection and complaints","NHRC is a statutory body that works on human-rights protection."],
  ["National Investigation Agency","investigating scheduled offences under its legal mandate","NIA investigates scheduled offences under the NIA Act."],
  ["Indian Computer Emergency Response Team","responding to cyber-security incidents and issuing advisories","CERT-In is the national agency for responding to cyber-security incidents."],
  ["National Critical Information Infrastructure Protection Centre","protecting critical information infrastructure","NCIIPC is the national nodal agency for critical information infrastructure protection."],
  ["National Disaster Management Authority","laying down disaster-management policy and guidelines","NDMA leads policy and planning for disaster management."],
  ["Indian Space Research Organisation","India’s national space programme","ISRO conducts India’s space research and launch programmes."],
  ["Defence Research and Development Organisation","research and development for defence technologies","DRDO develops technology for India’s defence requirements."],
  ["National Green Tribunal","adjudicating specified environmental cases","NGT provides a specialised forum for environmental disputes within its jurisdiction."],
  ["Compensatory Afforestation Fund Management and Planning Authority","managing funds related to compensatory afforestation","CAMPA oversees funds and planning for compensatory afforestation."],
  ["e-Shram","a national database and registration platform for unorganised workers","e-Shram supports registration of unorganised workers."],
  ["PM Gati Shakti","integrated planning of infrastructure projects","PM Gati Shakti supports coordinated, multi-modal infrastructure planning."]
];

const economyFacts = [
  ["Consumer Price Index","a measure of changes in prices paid by consumers","CPI tracks retail price changes in a representative consumption basket."],
  ["Wholesale Price Index","a measure of price changes at the wholesale level","WPI records price movements at the wholesale stage."],
  ["Repo rate","the rate at which RBI lends short-term funds to banks against eligible securities","The repo rate is a policy rate for liquidity supplied by RBI to banks."],
  ["Cash Reserve Ratio","the share of a bank’s net demand and time liabilities kept as cash with RBI","Banks maintain CRR balances with RBI."],
  ["Statutory Liquidity Ratio","the share of liabilities banks must maintain in specified liquid assets","SLR is maintained by banks in eligible liquid assets."],
  ["Bank rate","a rate used by RBI for certain long-term lending and penal-rate functions","The bank rate is an RBI rate distinct from retail deposit rates."],
  ["Open market operations","RBI purchases or sales of government securities to manage liquidity","OMOs influence liquidity through government-security transactions."],
  ["Monetary policy","central-bank actions affecting money, credit, and inflation conditions","Monetary policy is conducted by RBI, including policy-rate decisions."],
  ["Fiscal policy","government decisions on taxation, spending, and borrowing","Fiscal policy is set through public revenue and expenditure choices."],
  ["Fiscal deficit","government total expenditure minus receipts excluding borrowings","The fiscal deficit indicates the government’s borrowing requirement."],
  ["Revenue deficit","revenue expenditure minus revenue receipts","A revenue deficit occurs when revenue spending exceeds revenue receipts."],
  ["Primary deficit","fiscal deficit minus interest payments","Primary deficit removes interest payments from the fiscal deficit."],
  ["Capital expenditure","government spending that creates assets or reduces liabilities","Capital expenditure can create infrastructure or other public assets."],
  ["Revenue expenditure","government spending that does not directly create an asset","Salaries and routine operating costs are generally revenue expenditure."],
  ["Direct tax","a tax whose burden is generally borne by the person or entity on whom it is imposed","Income tax is a common example of a direct tax."],
  ["Indirect tax","a tax collected through transactions and often passed through prices","GST is an indirect tax."],
  ["Progressive tax","a tax structure in which the rate rises as the tax base rises","Progressive taxation applies a higher rate to higher taxable income bands."],
  ["Goods and Services Tax","a destination-based indirect tax on supply of goods and services","GST is collected on supplies and uses an input-tax-credit framework."],
  ["Inflation","a sustained rise in the general price level","Inflation lowers the purchasing power of money when incomes do not keep pace."],
  ["Deflation","a sustained fall in the general price level","Deflation is a broad and persistent decline in prices."],
  ["Stagflation","high inflation occurring alongside weak growth and high unemployment","Stagflation combines stagnation with inflation."],
  ["Gross Domestic Product","the value of final goods and services produced within a country during a period","GDP measures domestic production over a defined time period."],
  ["Gross Value Added","output value minus intermediate consumption","GVA measures value created by producers before product taxes and subsidies are reconciled to GDP."],
  ["Nominal GDP","GDP measured at current prices","Nominal GDP includes the effect of current-period prices."],
  ["Real GDP","GDP adjusted for price changes using constant prices","Real GDP helps separate output growth from price-level changes."],
  ["Per-capita income","national income divided by the population","Per-capita income is an average and does not show how income is distributed."],
  ["Current account of the balance of payments","trade in goods and services, primary income, and transfers","The current account records cross-border trade and related income and transfers."],
  ["Trade deficit","imports of goods exceed exports of goods over a period","A merchandise trade deficit means goods imports are greater than goods exports."],
  ["Foreign-exchange reserves","foreign-currency assets and other reserve assets held by the monetary authority","Reserves support external payments and can help manage volatility."],
  ["Currency depreciation","a fall in a currency’s value under a market-determined exchange rate","Depreciation makes a currency buy less foreign currency than before."],
  ["Disinvestment","sale of government ownership in a public-sector enterprise","Disinvestment reduces the government’s equity stake in an enterprise."],
  ["Privatisation","transfer of ownership or control from the public sector to private owners","Privatisation is distinct from a partial sale that leaves government control unchanged."],
  ["Minimum Support Price","an announced price intended to provide a price-support floor for specified crops","MSP is announced for specified crops as a policy price-support measure."],
  ["Public Distribution System","distribution of essential food grains to eligible beneficiaries","The PDS delivers food entitlements through a network of fair-price shops."],
  ["Direct Benefit Transfer","electronic transfer of eligible benefits to a beneficiary’s account","DBT sends benefits directly to beneficiaries through designated accounts."],
  ["Financial inclusion","access to useful and affordable formal financial services","Financial inclusion includes access to accounts, credit, payments, and insurance."],
  ["Self-help group","a small member-based group that saves and can access collective credit","SHGs support savings, mutual support, and access to finance."],
  ["Social audit","community review of records and delivery of a public programme","A social audit enables people to examine implementation and raise discrepancies."],
  ["National Institution for Transforming India","a policy body that supports cooperative and competitive federalism","NITI Aayog replaced the Planning Commission as a policy institution."],
  ["Finance Commission","a constitutional body recommending tax devolution and grants","The Finance Commission advises on fiscal relations between the Union and states."],
  ["Goods and Services Tax Council","a constitutional body making recommendations on GST","The GST Council includes Union and state representation."],
  ["Fiscal Responsibility and Budget Management framework","rules intended to support fiscal discipline and transparency","The FRBM framework concerns responsible fiscal management."],
  ["Monetary Policy Committee","the committee that determines RBI’s policy repo rate","The MPC sets the policy repo rate to achieve the inflation target."],
  ["Base effect","the influence of the comparison period on a reported growth or inflation rate","A high or low earlier base can change the apparent current growth rate."],
  ["Labour force participation rate","the share of the relevant population that is working or seeking work","LFPR includes employed people and people actively seeking work."],
  ["Unemployment rate","the share of the labour force that is without work but seeking or available for work","The unemployment rate uses the labour force, not the entire population, as its base."],
  ["Human Development Index","a composite measure using health, education, and income dimensions","HDI combines life expectancy, education, and income indicators."],
  ["Gini coefficient","a measure of inequality in a distribution","A higher Gini coefficient generally indicates greater inequality."],
  ["Demographic dividend","potential economic benefit from a relatively large working-age population","A demographic dividend depends on employment, health, and skills as well as age structure."],
  ["Gross fiscal deficit","the total gap between government expenditure and non-debt receipts","The gross fiscal deficit is the main measure of the government’s borrowing need."]
];

const securityFacts = [
  ["National Investigation Agency","investigation of scheduled offences under its legal mandate","NIA investigates offences scheduled under the NIA Act."],
  ["Intelligence Bureau","domestic intelligence and internal-security assessment","IB gathers and assesses intelligence within its assigned remit."],
  ["Research and Analysis Wing","foreign intelligence","R&AW is India’s external intelligence organisation."],
  ["National Intelligence Grid","linking designated databases for authorised counter-terror investigations","NATGRID is designed to provide authorised agencies with access to linked information for investigations."],
  ["Indian Cyber Crime Coordination Centre","coordination and support for tackling cybercrime","I4C supports coordination among agencies addressing cybercrime."],
  ["CERT-In","national cyber-incident response, advisories, and coordination","CERT-In is India’s national agency for cyber-incident response."],
  ["NCIIPC","protection of critical information infrastructure","NCIIPC is the national nodal agency for critical information infrastructure protection."],
  ["National Cyber Coordination Centre","situational awareness of cyber threats","NCCC supports cyber-threat awareness and coordination."],
  ["National Cyber Crime Reporting Portal","online reporting of cybercrime complaints","The portal enables citizens to report cybercrime through an official channel."],
  ["Cyber Swachhta Kendra","tools and guidance for detecting and removing botnets and malware","The centre offers cyber-hygiene services and tools."],
  ["National Security Council Secretariat","support to the National Security Council system","NSCS supports national-security policy coordination."],
  ["Ministry of Home Affairs","internal security, policing coordination, and central armed police forces","MHA handles a range of internal-security and home-affairs responsibilities."],
  ["Central Bureau of Investigation","investigation of cases assigned under its legal authority","CBI investigates cases assigned to it under applicable law and orders."],
  ["Enforcement Directorate","investigation of specified financial offences under its statutes","ED enforces laws including those addressing money laundering and foreign-exchange violations."],
  ["National Disaster Response Force","specialised response to disasters","NDRF provides specialised disaster-response capabilities."],
  ["National Disaster Management Authority","national disaster-management policy and guidelines","NDMA is the apex policy body under the Disaster Management Act."],
  ["Border Security Force","border guarding on India’s designated international borders","BSF is a central armed police force responsible for border-guarding duties."],
  ["Indo-Tibetan Border Police","border guarding along the India-China frontier and high-altitude duties","ITBP is a central force with border and high-altitude responsibilities."],
  ["Central Reserve Police Force","internal security and public-order duties","CRPF performs internal-security and law-and-order support roles."],
  ["Central Industrial Security Force","security of designated industrial and critical installations","CISF provides security to protected public-sector and other installations."],
  ["Sashastra Seema Bal","border guarding on the India-Nepal and India-Bhutan borders","SSB is assigned border-guarding duties on the Nepal and Bhutan borders."],
  ["Assam Rifles","security duties in the North-East and guarding along the India-Myanmar border","Assam Rifles performs security and border duties in the North-East."],
  ["National Security Guard","specialised counter-terrorism and hostage-rescue operations","NSG is a specialised force for specified high-risk operations."],
  ["Multi Agency Centre","intelligence sharing among designated security agencies","The MAC supports inter-agency intelligence coordination."],
  ["Critical information infrastructure","computer resources whose disruption can seriously affect national security or essential services","Critical information infrastructure receives special protection because disruption can have broad consequences."],
  ["Phishing","a deceptive attempt to obtain information through a message or site posing as trustworthy","Phishing relies on impersonation to trick people into revealing data or clicking unsafe links."],
  ["Spear phishing","a targeted phishing attempt tailored to a specific person or organisation","Spear phishing uses personal or organisational context to make a deceptive message seem credible."],
  ["Social engineering","manipulating people into disclosing information or taking unsafe actions","Social engineering exploits trust and behaviour rather than only technical weaknesses."],
  ["Ransomware","malicious software that blocks or encrypts data and demands payment","Ransomware can deny access to files or systems and demand a ransom."],
  ["Spyware","software designed to monitor activity or collect information without proper consent","Spyware covertly gathers information from a device or user."],
  ["Distributed denial-of-service attack","overwhelming an online service with traffic from many sources","A DDoS attack seeks to make a service unavailable by flooding it with requests."],
  ["Multi-factor authentication","requiring two or more different types of verification","MFA combines distinct factors such as knowledge, possession, or inherence."],
  ["One-time password","a short-lived code used for a single authentication or transaction step","An OTP should not be shared with callers or messages claiming to be support."],
  ["End-to-end encryption","protecting message content so only communicating endpoints can read it","In E2EE, the service intermediary should not be able to read the message content."],
  ["Firewall","a control that filters network traffic according to security rules","A firewall allows or blocks network traffic based on configured rules."],
  ["Security patch","a software update that fixes a known vulnerability or security defect","Applying security patches closes known weaknesses in software."],
  ["Data backup","a separate recoverable copy of important information","A backup supports restoration after accidental deletion, device failure, or a security incident."],
  ["Incident response","the organised process for identifying, containing, and recovering from a security incident","Incident response reduces impact and helps restore services safely."],
  ["Digital signature","a cryptographic method for verifying origin and integrity of digital data","A digital signature can help establish authenticity and detect changes."],
  ["Public-key cryptography","a cryptographic system using a mathematically related public and private key pair","Public-key cryptography uses a public key and a protected private key."],
  ["Virtual private network","an encrypted tunnel across a network to a VPN endpoint","A VPN can protect traffic between a device and its VPN endpoint but does not make all activity anonymous."],
  ["Zero-trust security","a model that verifies each access request rather than trusting network location alone","Zero trust applies explicit, continuous access checks."],
  ["Least privilege","giving an account only the access required for its task","Least privilege limits the damage from mistakes or account compromise."],
  ["Secure password practice","using unique strong passwords and a password manager where appropriate","Password reuse makes a breach at one service dangerous for other accounts."],
  ["Responsible vulnerability disclosure","reporting a weakness to the affected organisation through an authorised channel","Responsible disclosure gives the organisation a chance to address a vulnerability safely."],
  ["Open-source intelligence","analysis of information lawfully available from public sources","OSINT uses public information and must still respect law and privacy."],
  ["Disinformation","false information deliberately spread to mislead","Disinformation differs from a mistake because it is spread with an intent to deceive."],
  ["Operational security","practices that prevent sensitive details from being exposed","OPSEC reduces the information an adversary can infer from routine actions."],
  ["Cyber hygiene","routine practices that reduce common digital-security risks","Cyber hygiene includes updates, strong authentication, backups, and cautious link handling."],
  ["SIM swapping","fraudulent transfer of a victim’s phone number to a different SIM","SIM swapping can let an attacker receive calls or text-based verification codes."],
  ["Secure incident reporting","using the relevant official reporting channel and preserving basic evidence","Prompt reporting through an official channel supports coordinated response and investigation."]
];

const navyFacts = [
  ["Indian Navy Headquarters","New Delhi","The Indian Navy’s headquarters are in New Delhi."],
  ["Western Naval Command headquarters","Mumbai","Western Naval Command is headquartered in Mumbai."],
  ["Eastern Naval Command headquarters","Visakhapatnam","Eastern Naval Command is headquartered in Visakhapatnam."],
  ["Southern Naval Command headquarters","Kochi","Southern Naval Command is headquartered in Kochi."],
  ["Indian Navy Day","4 December","Navy Day is observed on 4 December."],
  ["Operation Trident","the Indian Navy’s 1971 strike on Karachi during the Indo-Pakistani War","Operation Trident was carried out on 4 December 1971."],
  ["Indian Naval Academy","Ezhimala in Kerala","The Indian Naval Academy is at Ezhimala, Kerala."],
  ["INS Vikrant","India’s first indigenously designed and built aircraft carrier","INS Vikrant is India’s first indigenous aircraft carrier."],
  ["INS Vikramaditya","an aircraft carrier in Indian Navy service","INS Vikramaditya is an aircraft carrier operated by the Indian Navy."],
  ["MARCOS","the Indian Navy’s marine commando force","MARCOS is the Indian Navy’s special operations force."],
  ["Territorial sea","a maritime zone extending up to 12 nautical miles from the baseline","Under the law of the sea, a coastal state’s territorial sea can extend up to 12 nautical miles."],
  ["Exclusive economic zone","a zone extending up to 200 nautical miles where the coastal state has specified sovereign rights","The EEZ provides defined rights over resources; it is not the same as territorial sovereignty."],
  ["Contiguous zone","a zone extending up to 24 nautical miles from the baseline for specified enforcement purposes","The contiguous zone is measured from the baseline and supports specified enforcement powers."],
  ["United Nations Convention on the Law of the Sea","the international framework governing maritime zones and ocean rights","UNCLOS sets out rules for maritime zones and uses of the sea."],
  ["International Maritime Organization","the UN specialised agency responsible for maritime safety and pollution-prevention standards","IMO develops international standards for shipping safety and environmental protection."],
  ["Exercise Malabar","a multilateral naval exercise involving India and partner navies","Malabar is a multilateral naval exercise."],
  ["Exercise Varuna","a bilateral naval exercise between India and France","Varuna is the India-France naval exercise."],
  ["Exercise SIMBEX","a bilateral maritime exercise between India and Singapore","SIMBEX is conducted by the Indian and Singapore navies."],
  ["Exercise MILAN","a multilateral naval exercise hosted by India","MILAN brings together navies for multilateral maritime cooperation."],
  ["SAGAR","Security and Growth for All in the Region","SAGAR is India’s maritime-cooperation vision for the region."],
  ["Sea lines of communication","maritime routes used for trade and movement","SLOCs are important routes for shipping and commerce."],
  ["Arabian Sea","the sea west of India","India’s western coastline borders the Arabian Sea."],
  ["Bay of Bengal","the sea east of India","India’s eastern coastline borders the Bay of Bengal."],
  ["Andaman Sea","the sea east of the Andaman Islands","The Andaman Sea lies east of the Andaman Islands."],
  ["Palk Strait","the narrow waterway between India and Sri Lanka","Palk Strait separates south-eastern India and northern Sri Lanka."],
  ["Strait of Malacca","a strategic passage between the Malay Peninsula and Sumatra","The Strait of Malacca connects the Indian Ocean region to the South China Sea region."],
  ["Strait of Hormuz","a narrow passage linking the Persian Gulf with the Gulf of Oman","The Strait of Hormuz is a major route for energy shipping."],
  ["Bab-el-Mandeb","a strait linking the Red Sea with the Gulf of Aden","Bab-el-Mandeb connects the Red Sea and the Gulf of Aden."],
  ["Aircraft carrier","a warship that operates and supports aircraft at sea","An aircraft carrier provides a mobile sea-based aviation platform."],
  ["Destroyer","a fast multi-role surface combatant","Destroyers commonly provide air, surface, and submarine defence capabilities."],
  ["Frigate","a surface combatant commonly used for escort and multi-role operations","Frigates often escort other vessels and conduct multi-role missions."],
  ["Corvette","a smaller surface combatant generally suited to coastal or specialised roles","Corvettes are smaller than most destroyers and frigates."],
  ["Submarine","a vessel designed to operate underwater","Submarines can conduct surveillance and military tasks while submerged."],
  ["SSBN","a nuclear-powered submarine designed to carry ballistic missiles","The SSBN designation refers to a nuclear-powered ballistic-missile submarine."],
  ["Fleet tanker","a support ship that replenishes fuel and stores at sea","A fleet tanker helps ships remain at sea by delivering fuel and supplies."],
  ["Sonar","a system using sound to detect or locate objects underwater","Sonar uses sound waves for underwater detection and ranging."],
  ["Radar","a system using radio waves to detect and track objects","Radar uses radio waves to determine the range and direction of objects."],
  ["Anti-submarine warfare","operations and systems used to detect and counter submarines","ASW includes sensors, platforms, and tactics to address underwater threats."],
  ["Hydrography","measurement and description of physical features of navigable waters","Hydrographic information supports safe navigation and charting."],
  ["Amphibious ship","a ship designed to move personnel and equipment between sea and shore","Amphibious vessels support operations that require landing forces or equipment."],
  ["Littoral zone","the coastal area where land and sea operations meet","Littoral operations take place close to shore."],
  ["Maritime domain awareness","understanding activity and conditions in the maritime environment","MDA brings together information to improve awareness of events at sea."],
  ["Naval ensign","a flag flown by a naval vessel to identify its national service","A naval ensign identifies a vessel’s national naval service."],
  ["Sub Lieutenant","the entry-level commissioned officer rank in the Indian Navy","Sub Lieutenant is the rank at which officers are inducted after training."],
  ["Indian Ocean","the ocean between Africa, Asia, Australia, and the Southern Ocean","India lies in the northern Indian Ocean region."],
  ["Port of Kochi","a major port on India’s south-west coast","Kochi is a major port on the Arabian Sea coast of Kerala."],
  ["Port of Visakhapatnam","a major port on India’s east coast","Visakhapatnam is on the Bay of Bengal coast."],
  ["Andaman and Nicobar Islands","an island group located in the Bay of Bengal","The islands occupy a strategic position near important maritime routes."],
  ["Lakshadweep","an island group in the Arabian Sea","Lakshadweep lies off India’s south-west coast in the Arabian Sea."],
  ["Maritime chokepoint","a narrow sea passage through which important shipping routes pass","Chokepoints matter because disruption can affect wider shipping routes."],
  ["Search and rescue at sea","locating and assisting people or vessels in distress","Maritime search and rescue coordinates help for people in danger at sea."],
  ["Naval orientation training","initial training that introduces newly commissioned officers to naval service","Naval orientation prepares officers for service before branch-specific professional training."]
];

const ssbFacts = [
  ["Indian Navy SSC shortlisting in the June 2026 notice","normalised marks in the qualifying degree","The June 2026 SSC notice states that applications are shortlisted using normalised qualifying-degree marks."],
  ["Officer Intelligence Rating test","an intelligence and reasoning screening test","OIR is part of the SSB Stage-I screening described in Navy notices."],
  ["Picture Perception and Discussion Test","observing a picture, forming a brief story, and discussing it","PPDT combines picture perception with story and discussion tasks."],
  ["SSB Stage I","OIR and picture-perception/discussion screening","The first stage described in Navy notices includes intelligence and picture-perception/discussion tasks."],
  ["SSB Stage II","psychological tests, group tasks, discussion, and interview","Stage II assesses candidates through several psychological and group/interview tasks."],
  ["Psychological assessment","a set of structured tasks conducted by the SSB psychologist","Psychological tests are one component of SSB assessment, not a coaching answer-key exercise."],
  ["Group Testing Officer tasks","group activities used to observe candidates working with others","GTO tasks assess behaviour and teamwork in structured group situations."],
  ["Personal interview at SSB","a structured conversation about a candidate’s background and views","The interview is an opportunity to discuss one’s experiences and reasoning honestly."],
  ["SSB recommendation","one stage in selection before medical fitness and final merit","A recommendation is followed by further medical and merit requirements."],
  ["Post-SSB medical examination","medical assessment of recommended candidates","Recommended candidates must meet the applicable medical standards."],
  ["Final merit in the June 2026 SSC notice","SSB marks, subject to vacancies and medical clearance","The notice says merit is prepared from SSB marks with medical clearance and availability of vacancies."],
  ["Official entry advertisement","the primary source for branch, eligibility, and selection details","The latest entry advertisement takes precedence over older general preparation material."],
  ["Candidate call-up instructions","the current instructions for the assigned SSB entry and reporting","Candidates should follow their call-up letter and the relevant advertisement."],
  ["Screening result","the decision on whether a candidate proceeds from Stage I","Candidates who do not clear Stage I do not continue to the later SSB tasks."],
  ["Narration in PPDT","a concise account based on the picture as perceived by the candidate","A PPDT story should be clear and connected to the picture the candidate observed."],
  ["PPDT group discussion","a discussion in which screened candidates share and reconcile their stories","The task involves communicating and listening in a group discussion."],
  ["Thematic Apperception Test","writing stories in response to a series of pictures","TAT is a picture-based psychological assessment exercise."],
  ["Word Association Test","responding to a sequence of presented words","WAT is a timed word-response exercise used in SSB psychological testing."],
  ["Situation Reaction Test","writing responses to short everyday or challenging situations","SRT asks candidates to record actions they would take in given situations."],
  ["Self Description Test","writing a self-description using perspectives from familiar people and oneself","SDT prompts reflection on how a candidate sees themselves and is seen by others."],
  ["Group discussion","a structured exchange of views on a topic","A constructive discussion combines a clear point, listening, and respectful turn-taking."],
  ["Group planning exercise","a team discussion and plan for a scenario with constraints","A planning task rewards understanding the situation, priorities, and workable coordination."],
  ["Progressive Group Task","a group obstacle task completed with stated rules and materials","PGT is a team problem-solving task under specified rules."],
  ["Half Group Task","a group task conducted with a smaller group","HGT gives a smaller group an opportunity to work through an obstacle task."],
  ["Command Task","an individual leadership task in which a candidate directs a small team","In a command task, a candidate plans and leads a small team through a task."],
  ["Individual Obstacles","a set of physical obstacles completed individually","Individual obstacles are a physical task; candidates should follow the board’s safety directions."],
  ["Group Obstacle Race","a team activity requiring coordination while moving through obstacles","The task requires a group to coordinate its movement and follow the instructions."],
  ["Lecturette","a short talk on a selected topic","Lecturette practice develops organisation and clear spoken communication."],
  ["Final Group Task","a concluding team obstacle task","FGT is a final group activity in the common SSB task sequence described in preparation references."],
  ["SSB conference","a board interaction used to discuss a candidate’s overall assessment","The conference is part of the board’s overall assessment process."],
  ["Officer-like qualities","a broad set of behavioural qualities observed across tasks","No single MCQ can measure the qualities considered across an SSB assessment."],
  ["Honesty in personal interview","answering from one’s real experience and knowledge","Candidates should not invent experiences or memorised personal claims."],
  ["Listening in group tasks","understanding others’ contributions before responding","Active listening improves coordination and avoids repeating points."],
  ["Clear communication","expressing a relevant point in concise and understandable language","Clarity helps the group understand an idea and act on it."],
  ["Team contribution","helping a group move toward a workable shared plan","Effective contribution can include inviting others and summarising agreed steps."],
  ["Time management in a written SSB task","organising the response within the time stated by the board","The candidate should follow the exact time limits given for each task."],
  ["Picture observation","noting visible details before forming a PPDT story","Careful observation reduces unsupported assumptions in a picture-based story."],
  ["A practical group plan","a safe, prioritised sequence that uses available resources","A workable plan should address urgency, constraints, and available resources."],
  ["A respectful disagreement","stating a reason while allowing others to contribute","Respectful disagreement focuses on the idea and supports a productive discussion."],
  ["A follow-up answer in interview","a response grounded in the candidate’s actual record and reasoning","Interview follow-ups should be answered consistently and honestly."],
  ["Medical eligibility","meeting the medical standards specified for the entry","Medical standards are set by the Navy and should be checked in the latest notice."],
  ["Degree marks for BE/B.Tech shortlisting in the June 2026 notice","marks up to the fifth semester for candidates in or completing the final year","The notice specifies the semesters considered for BE/B.Tech degree shortlisting."],
  ["Degree marks for a postgraduate programme in the June 2026 notice","all semesters if completed, or pre-final-year performance if in the final year","The June 2026 notice describes the semesters used for postgraduate shortlisting."],
  ["Entry branch preference","a candidate’s selected branch or cadre preferences in the application","The notice says candidates will only be considered for branches or cadres they selected."],
  ["Backlog condition in the June 2026 notice","a pending subject backlog can prevent a candidate from appearing at SSB","The notice states that pending backlogs can bar appearance at SSB during document verification."],
  ["SSB centre change","not permitted under the June 2026 notice","Candidates should use the assigned centre and contact the call-up officer about dates."],
  ["SSB travel allowance condition","the notice allows rail fare for a first appearance for that commission, subject to its conditions","Travel support is entry- and condition-specific; check the advertisement for details."],
  ["Navy SSC practice questions in Fieldnote","original preparation drills, not released Navy SSC exam questions","The Navy SSC entry in the app is OIR/SSB preparation; the latest notice does not list a standalone written exam."],
  ["A model SSB personality answer","there is no universal answer key for an individual psychological assessment","Preparation should focus on understanding the format and responding honestly."],
  ["Current Navy SSC eligibility","the requirements in the latest entry-specific advertisement","Branch eligibility and age windows change by entry, so use the current notice."],
  ["A 2027 Navy SSC written paper prediction","not available because the latest SSC selection notice has no standalone written examination","The app provides selection-stage practice and does not predict a nonexistent written paper."]
];

// IB Tier-I reasoning practice: number series, letter series, coding, analogies, and syllogisms.
seriesQuestions("ib-acio", "Reasoning and logical aptitude", "Reasoning / Logical Aptitude", 40, 0);
wordSeriesQuestions("ib-acio", "Reasoning and logical aptitude", "Reasoning / Logical Aptitude", 40, 80);
codingQuestions("ib-acio", "Reasoning and logical aptitude", "Reasoning / Logical Aptitude", 40, 0);
analogyQuestions("ib-acio", "Reasoning and logical aptitude", "Reasoning / Logical Aptitude", 40, 0);
syllogismQuestions("ib-acio", "Reasoning and logical aptitude", "Reasoning / Logical Aptitude", 40, 0);
factBank("ib-acio", "Current Affairs", "Current affairs and government schemes", currentAffairsFacts, "ib-current");
factBank("ib-acio", "General Studies", "Indian economy and socio-political issues", economyFacts, "ib-economy");
factBank("ib-acio", "General Studies", "Internal security, cyber and technology", securityFacts, "ib-security");

// Navy SSB selection prep uses OIR-style practice, stable naval awareness, and SSB format questions.
seriesQuestions("navy-ssc", "OIR verbal intelligence", "OIR", 50, 40);
codingQuestions("navy-ssc", "OIR verbal intelligence", "OIR", 50, 50);
analogyQuestions("navy-ssc", "OIR verbal intelligence", "OIR", 50, 40);
classificationQuestions("navy-ssc", "OIR verbal intelligence", "OIR", 50, 20);
arithmeticQuestions("navy-ssc", "OIR numerical and spatial reasoning", "OIR", 50, 0);
ratioQuestions("navy-ssc", "OIR numerical and spatial reasoning", "OIR", 50, 0);
directionQuestions("navy-ssc", "OIR numerical and spatial reasoning", "OIR", 50, 0);
symbolQuestions("navy-ssc", "OIR numerical and spatial reasoning", "OIR", 50, 0);
factBank("navy-ssc", "Naval Awareness", "Indian Navy and maritime awareness", navyFacts, "navy-awareness");
factBank("navy-ssc", "SSB Preparation", "SSB and PPDT process", ssbFacts, "navy-ssb");

for (const [examId, bank] of Object.entries(rows)) {
  const counts = new Map(); for (const q of bank) counts.set(q.topic, (counts.get(q.topic) || 0) + 1);
  if (bank.length !== 3600 || [...counts.values()].some((count) => count !== 200)) {
    throw new Error(`${examId} bank coverage mismatch: ${bank.length} total questions; ${JSON.stringify([...counts])}`);
  }
  await writeFile(resolve(root, `content/${examId}-questions.json`), JSON.stringify(bank, null, 2) + "\n", "utf8");
  console.log(`${examId}: ${bank.length} questions in ${counts.size} topics (${[...counts.values()].filter((n) => n === 200).length} topics at 200 each).`);
}
