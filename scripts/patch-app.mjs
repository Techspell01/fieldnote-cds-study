import {readFile,writeFile} from 'node:fs/promises';
const serverPath='server.mjs';let s=await readFile(serverPath,'utf8');
s=s.replace('const questionSeed = JSON.parse(readFileSync(resolve(ROOT, "content", "practice-questions.json"), "utf8"));','const questionSeed = [...JSON.parse(readFileSync(resolve(ROOT, "content", "practice-questions.json"), "utf8")), ...JSON.parse(readFileSync(resolve(ROOT, "content", "expanded-practice-questions.json"), "utf8"))];');
const seedStart=s.indexOf('const questionCount = db.prepare("SELECT COUNT(*) AS n FROM questions").get().n;');
const seedEnd=s.indexOf('\nconst authAttempts = new Map();',seedStart);
if(seedStart<0||seedEnd<0)throw Error('seed block not found');
s=s.slice(0,seedStart)+`const seed = db.prepare(\`INSERT OR IGNORE INTO questions
    (id,subject,topic,concept,prompt,options_json,answer_index,explanation,difficulty,source_type,source_name,source_url,rights_status,created_at)
    VALUES (?,?,?,?,?,?,?,?,?,'original','Fieldnote original practice',NULL,'author_created',?)\`);
const seedTime = new Date().toISOString();
for (const q of questionSeed) {
  seed.run(q.id,q.subject,q.topic,q.concept,q.q ?? q.prompt,JSON.stringify(q.options),q.answer ?? q.answerIndex,q.explanation,q.difficulty || "Core",seedTime);
}
`+s.slice(seedEnd);
const oldLessons=`  if (path === "/api/lessons" && method === "GET") {
    if (!authRequired(user,res)) return;
    return send(res,200,{lessons:lessons.filter((l) => user.target === "OTA" || l.subject !== "Mathematics")});
  }`;
const newLessons=`  if (path === "/api/lessons" && method === "GET") {
    if (!authRequired(user,res)) return;
    const visible = lessons.filter((l) => user.target === "OTA" || l.subject !== "Mathematics");
    return send(res,200,{lessons:visible.map((l) => ({...l,questionCount:db.prepare("SELECT COUNT(*) AS n FROM questions WHERE active=1 AND subject=? AND topic=?").get(l.subject,l.topic).n}))});
  }`;
if(!s.includes(oldLessons))throw Error('lessons route not found');s=s.replace(oldLessons,newLessons);
const oldQuestions=`  if (path === "/api/questions" && method === "GET") {
    if (!authRequired(user,res)) return;
    const target = parseTarget(url.searchParams.get("target"),user);
    const subject = url.searchParams.get("subject");
    const topic = url.searchParams.get("topic");
    if (subject && !["English","General Knowledge","Mathematics"].includes(subject)) return fail(res,400,"Invalid subject.");
    const clauses = ["active=1"];
    const params = [];
    if (target === "OTA") clauses.push("subject<>'Mathematics'");
    if (subject) { clauses.push("subject=?"); params.push(subject); }
    if (topic) { clauses.push("topic=?"); params.push(topic); }
    const rows = db.prepare("SELECT * FROM questions WHERE " + clauses.join(" AND ") + " ORDER BY subject,topic,id").all(...params);
    return send(res,200,{questions:rows.map(questionPublic),target});
  }`;
const newQuestions=`  if (path === "/api/questions" && method === "GET") {
    if (!authRequired(user,res)) return;
    const target = parseTarget(url.searchParams.get("target"),user);
    const subject = url.searchParams.get("subject");
    const topic = url.searchParams.get("topic");
    const requested = url.searchParams.get("count");
    if (subject && !["English","General Knowledge","Mathematics"].includes(subject)) return fail(res,400,"Invalid subject.");
    if (requested !== null && (!/^\\d+$/.test(requested) || Number(requested)<1 || Number(requested)>100)) return fail(res,400,"Question count must be from 1 to 100.");
    const clauses = ["active=1"];
    const params = [];
    if (target === "OTA") clauses.push("subject<>'Mathematics'");
    if (subject) { clauses.push("subject=?"); params.push(subject); }
    if (topic) { clauses.push("topic=?"); params.push(topic); }
    const rows = db.prepare("SELECT * FROM questions WHERE " + clauses.join(" AND ") + " ORDER BY subject,topic,id").all(...params);
    if (requested === null) return send(res,200,{questions:rows.map(questionPublic),target});
    const seen = new Set(db.prepare("SELECT DISTINCT r.question_id FROM responses r JOIN attempts a ON a.id=r.attempt_id WHERE a.user_id=?").all(user.id).map((row) => row.question_id));
    const fresh = rows.filter((row) => !seen.has(row.id));
    for (let i=fresh.length-1;i>0;i--) { const j=Math.floor(Math.random()*(i+1)); [fresh[i],fresh[j]]=[fresh[j],fresh[i]]; }
    const count = Number(requested);
    const questions = fresh.slice(0,count);
    return send(res,200,{questions:questions.map(questionPublic),target,requested:count,available:rows.length,unseen:fresh.length});
  }`;
if(!s.includes(oldQuestions))throw Error('question route not found');s=s.replace(oldQuestions,newQuestions);
await writeFile(serverPath,s,'utf8');

const appPath='public/app.js';let a=await readFile(appPath,'utf8');
a=a.replace('Start a 10-question mock&nbsp; ↗','Start 40-question practice&nbsp; ↗');
a=a.replace('Choose a short topic set or a mixed mini mock. Review the reasoning after submission and return to the areas where your own results show a gap.','Choose a 40-question topic session or a mixed practice set. New questions are selected first, and completed questions are saved to your account.');
a=a.replace('Use a mixed set for timing or practise a topic with answer review.','Each topic session contains up to 40 fresh questions. Completed questions are not repeated until the topic bank is used.');
a=a.replace('Start mixed mock&nbsp; ↗','Start 40-question mixed set&nbsp; ↗');
a=a.replace('Start a 10-question mock&nbsp; ↗','Start 40-question mixed practice&nbsp; ↗');
a=a.replace("escapeHtml(lesson.time)+'</span></div><h3>'+escapeHtml(lesson.topic)","escapeHtml(lesson.time)+'</span><span class=\"signal\">'+escapeHtml((lesson.questionCount||0)+' questions')+'</span></div><h3>'+escapeHtml(lesson.topic)");
a=a.replace("escapeHtml(topicPriority(lesson.topic,lesson.subject))+'</div><button class=\"button button-black\" data-action=\"open-lesson\"","escapeHtml(topicPriority(lesson.topic,lesson.subject))+' · '+escapeHtml((lesson.questionCount||0)+' questions')+'</div><button class=\"button button-black\" data-action=\"open-lesson\"");
a=a.replace('Start topic practice&nbsp; →','Start 40-question topic set&nbsp; →');
const oldSession=`async function startSession(mode,topic){
  try{
    const query=topic?"/api/questions?target="+encodeURIComponent(user.target)+"&topic="+encodeURIComponent(topic):"/api/questions?target="+encodeURIComponent(user.target);
    const data=await api(query);
    let questions=data.questions;
    if(activeSubject!=="All"&&!topic&&mode!=="mixed")questions=questions.filter(function(q){return q.subject===activeSubject});
    questions=questions.slice().sort(function(){return Math.random()-.5});
    const count=topic?Math.min(5,questions.length):Math.min(10,questions.length);
    if(count===0){showToast("There are no practice questions for that topic yet.");return}
    quiz={questions:questions.slice(0,count),answers:Array(count).fill(null),flags:Array(count).fill(false),index:0,remaining:count*72,mode:topic?"topic":"mixed",label:topic?topic+" practice":"Mixed mini mock"};
    page="quiz";lessonDetail=null;startTimer();renderQuiz();setCrumb("Practice session");
  }catch(error){showToast(error.message)}
}`;
const newSession=`async function startSession(mode,topic){
  try{
    const query="/api/questions?target="+encodeURIComponent(user.target)+(topic?"&topic="+encodeURIComponent(topic):"")+"&count=40";
    const data=await api(query);
    const questions=data.questions||[];
    const count=questions.length;
    if(count===0){showToast("You have completed all fresh questions available in this set. Choose another topic or review the study notes.");return}
    quiz={questions:questions,answers:Array(count).fill(null),flags:Array(count).fill(false),index:0,remaining:count*72,mode:topic?"topic":"mixed",label:topic?topic+" · "+count+" fresh questions":"Mixed practice · "+count+" fresh questions"};
    page="quiz";lessonDetail=null;startTimer();renderQuiz();setCrumb("Practice session");
  }catch(error){showToast(error.message)}
}`;
if(!a.includes(oldSession))throw Error('startSession not found');a=a.replace(oldSession,newSession);
await writeFile(appPath,a,'utf8');