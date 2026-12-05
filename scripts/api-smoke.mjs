import { readFile } from "node:fs/promises";

const baseUrl=process.env.CDS_BASE_URL||"http://127.0.0.1:4174";
const adminToken=process.env.CDS_ADMIN_TOKEN;
if(!adminToken)throw new Error("Set CDS_ADMIN_TOKEN for the smoke server.");
const seed=JSON.parse(await readFile(new URL("../content/practice-questions.json",import.meta.url),"utf8"));
const answerById=new Map(seed.map((q)=>[q.id,q.answer]));
let cookie="";
async function request(path,options={}){
  const headers=Object.assign({"Accept":"application/json"},options.headers||{});
  if(cookie)headers.Cookie=cookie;
  if(options.body){headers["Content-Type"]="application/json";options.body=JSON.stringify(options.body)}
  const response=await fetch(baseUrl+path,Object.assign({},options,{headers}));
  const setCookie=response.headers.get("set-cookie");
  if(setCookie)cookie=setCookie.split(";")[0];
  const body=await response.json().catch(()=>({}));
  return {response,body};
}
const checks={};
const username="smoke"+Date.now().toString().slice(-8);
try{
  let result=await request("/api/auth/register",{method:"POST",body:{displayName:"Smoke Student",username,password:"StrongSmoke2027!"}});
  if(result.response.status!==201)throw new Error("Registration failed: "+JSON.stringify(result.body));
  checks.registration=true;
  result=await request("/api/progress");
  checks.noDemoProgress=result.body.summary.sessions===0&&result.body.summary.accuracy===null;
  if(!checks.noDemoProgress)throw new Error("A new account received non-empty progress.");
  const dailyInfo=await request("/api/daily-gk");
  checks.dailyGkPublished=dailyInfo.body.date==="2026-12-04"&&dailyInfo.body.questionCount===10&&dailyInfo.body.sources.length>=4;
  if(!checks.dailyGkPublished)throw new Error("The dated Daily GK set or its sources were not available.");
  const dailySet=await request("/api/questions?target=IMA&dailyDate=2026-12-04&count=10");
  const dailyRetake=await request("/api/questions?target=IMA&dailyDate=2026-12-04&count=10");
  checks.dailyGkFreshSet=dailySet.body.questions.length===10&&dailySet.body.questions.every((q)=>q.topic==="Daily GK"&&!("answerIndex" in q)&&!("explanation" in q))&&dailyRetake.body.questions.length===0;
  if(!checks.dailyGkFreshSet)throw new Error("Daily GK question selection or no-repeat tracking failed.");
  const questionResult=await request("/api/questions?target=IMA");
  const questions=questionResult.body.questions;
  checks.answersHidden=questions.length>=10&&questions.every((q)=>!("answerIndex" in q)&&!("explanation" in q));
  if(!checks.answersHidden)throw new Error("Question answer data was exposed before submission.");
  checks.distinctQuestionPrompts=questions.length>=2800&&new Set(questions.map((q)=>q.subject+"|"+q.topic+"|"+q.prompt.trim().toLocaleLowerCase())).size===questions.length;
  if(!checks.distinctQuestionPrompts)throw new Error("The study bank contains repeated question prompts.");
  const lessons=await request("/api/lessons");
  checks.topicBankCoverage=lessons.body.lessons.length===14&&lessons.body.lessons.every((lesson)=>lesson.questionCount>=200);
  if(!checks.topicBankCoverage)throw new Error("Some study topics have fewer than 200 available questions.");
  const papers=await request("/api/papers");
  checks.paperSourceLinks=papers.body.sources.length>=4&&papers.body.sources.every((source)=>source.url.startsWith("https://"));
  if(!checks.paperSourceLinks)throw new Error("The paper source list is missing or contains an invalid link.");
  const comprehension=await request("/api/questions?target=IMA&topic=Comprehension");
  checks.originalPassages=comprehension.body.questions.length===200&&comprehension.body.questions.some((q)=>typeof q.passage==="string"&&q.passage.length>100)&&comprehension.body.questions.every((q)=>!("answerIndex" in q)&&!("explanation" in q));
  if(!checks.originalPassages)throw new Error("Original comprehension passages were missing or answer data was exposed.");
  const firstSet=await request("/api/questions?target=IMA&topic=Vocabulary&count=40");
  const secondSet=await request("/api/questions?target=IMA&topic=Vocabulary&count=40");
  checks.fortyQuestionSets=firstSet.body.questions.length===40&&secondSet.body.questions.length===40;
  if(!checks.fortyQuestionSets)throw new Error("A topic did not return 40 questions in each fresh set.");
  const firstIds=new Set(firstSet.body.questions.map((q)=>q.id));
  checks.noRepeatOnRetake=secondSet.body.questions.every((q)=>!firstIds.has(q.id));
  if(!checks.noRepeatOnRetake)throw new Error("The second topic set reused a question.");
  const chosen=questions.filter((q)=>answerById.has(q.id)).slice(0,3);
  if(chosen.length!==3)throw new Error("Could not find original questions for the scoring check.");
  const answers={};
  answers[chosen[0].id]=answerById.get(chosen[0].id);
  answers[chosen[1].id]=(answerById.get(chosen[1].id)+1)%4;
  answers[chosen[2].id]=null;
  const attempt=await request("/api/attempts",{method:"POST",body:{questionIds:chosen.map((q)=>q.id),answers,label:"API smoke test",mode:"mixed"}});
  checks.examScoring=attempt.response.status===201&&attempt.body.attempt.correct===1&&attempt.body.attempt.wrong===1&&attempt.body.attempt.unanswered===1&&Math.abs(attempt.body.attempt.scoreMarks-2/3)<0.00001;
  if(!checks.examScoring)throw new Error("Server-side scoring was incorrect: "+JSON.stringify(attempt.body.attempt));
  const progress=await request("/api/progress");
  checks.progressPersisted=progress.body.summary.sessions===1&&progress.body.summary.correct===1&&progress.body.summary.wrong===1&&progress.body.summary.unanswered===1;
  if(!checks.progressPersisted)throw new Error("Attempt did not persist to the account.");
  const dailyAttempt=await request("/api/attempts",{method:"POST",body:{questionIds:[dailySet.body.questions[0].id],answers:{[dailySet.body.questions[0].id]:0},label:"Daily GK smoke",mode:"daily"}});
  checks.dailySessionSaved=dailyAttempt.response.status===201&&dailyAttempt.body.attempt.mode==="daily";
  if(!checks.dailySessionSaved)throw new Error("The Daily GK session was not recorded in its own mode.");
  let target=await request("/api/me",{method:"PATCH",body:{target:"OTA"}});
  const ota=await request("/api/questions?target=OTA");
  checks.otaFiltering=target.response.ok&&ota.body.questions.every((q)=>q.subject!=="Mathematics");
  if(!checks.otaFiltering)throw new Error("OTA question filter included mathematics.");
  const forbidden={id:"copyright-check",subject:"English",topic:"Test",concept:"Test",prompt:"Test fixture",options:["A","B","C","D"],answerIndex:0,explanation:"Test fixture",difficulty:"Core",sourceType:"official",sourceName:"Rights validation test",sourceUrl:"https://example.com/test",rightsStatus:"author_created",paperYear:2024,paperSession:"CDS I"};
  const denied=await request("/api/admin/questions/import",{method:"POST",headers:{"X-Admin-Token":adminToken},body:{questions:[forbidden]}});
  checks.rightsGate=denied.response.status===400;
  if(!checks.rightsGate)throw new Error("The importer did not reject mismatched official rights metadata.");
  const dailyImport=await request("/api/admin/daily-gk/import",{method:"POST",headers:{"X-Admin-Token":adminToken},body:{date:"2026-12-05",questions:[{
    id:"daily-gk-smoke-import",subject:"General Knowledge",topic:"Daily GK",concept:"Smoke fixture",prompt:"Synthetic daily GK import fixture?",options:["A","B","C","D"],answerIndex:0,
    explanation:"Synthetic fixture used only to verify the date-stamped import path.",difficulty:"Core",sourceType:"original",sourceName:"Smoke fixture",sourceUrl:"https://example.com/daily-gk-fixture",rightsStatus:"author_created"
  }]}});
  checks.dailyImport=dailyImport.response.status===200&&dailyImport.body.imported===1&&dailyImport.body.date==="2026-12-05";
  if(!checks.dailyImport)throw new Error("The Daily GK publishing import failed: "+JSON.stringify(dailyImport.body));
  const licensed=[];
  for(const year of [2022,2023,2024])for(const session of ["CDS I","CDS II"]){
    licensed.push({id:"fixture-"+year+"-"+session.replace(" ","-"),subject:"English",topic:"Vocabulary",concept:"Synthetic forecast fixture",
      prompt:"Which option matches the locally authored smoke fixture?",options:["A","B","C","D"],answerIndex:0,explanation:"Synthetic fixture used only to validate the forecast calculation.",
      difficulty:"Core",sourceType:"licensed",sourceName:"Local synthetic forecast fixture",sourceUrl:"https://example.com/local-fixture-license",rightsStatus:"licensed",paperYear:year,paperSession:session,paperSeries:"A"});
  }
  const importResult=await request("/api/admin/questions/import",{method:"POST",headers:{"X-Admin-Token":adminToken},body:{questions:licensed}});
  if(importResult.response.status!==200)throw new Error("Forecast fixture import failed: "+JSON.stringify(importResult.body));
  const forecast=await request("/api/progress");
  const vocabulary=forecast.body.patterns.topics.find((t)=>t.topic==="Vocabulary");
  checks.forecastRequiresAndUsesHistory=forecast.body.patterns.ready&&forecast.body.patterns.papers>=6&&forecast.body.patterns.years>=3&&vocabulary&&vocabulary.paperCount===6&&vocabulary.confidence==="Moderate";
  if(!checks.forecastRequiresAndUsesHistory)throw new Error("The outlook model did not rank the tagged paper fixture correctly.");
  const visitResponse=await fetch(baseUrl+"/api/analytics/visit",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({route:"/"})});
  const privateMetricsResponse=await fetch(baseUrl+"/api/admin/metrics");
  const metricsResponse=await fetch(baseUrl+"/api/admin/metrics",{headers:{"X-Admin-Token":adminToken}});
  const metrics=await metricsResponse.json();
  checks.privateVisitorMetrics=metricsResponse.ok&&metrics.uniqueVisitors>=1&&metrics.pageViews>=1&&metrics.registeredAccounts>=1&&metrics.completedSessions>=1&&metrics.activeQuestions>=2810;
  if(!checks.privateVisitorMetrics||!visitResponse.ok)throw new Error("The private visitor dashboard did not report site usage correctly.");
  checks.metricsRequireOwnerToken=privateMetricsResponse.status===403;
  const ownerPage=await fetch(baseUrl+"/admin");
  checks.ownerDashboardNoIndex=ownerPage.ok&&ownerPage.headers.get("x-robots-tag")==="noindex, nofollow"&&(await ownerPage.text()).includes("Private dashboard");
  if(!checks.metricsRequireOwnerToken||!checks.ownerDashboardNoIndex)throw new Error("The owner dashboard was not private or excluded from search indexing.");
  console.log(JSON.stringify({baseUrl,checks,forecast:{papers:forecast.body.patterns.papers,years:forecast.body.patterns.years,topic:vocabulary}},null,2));
}finally{
  if(cookie)await request("/api/account",{method:"DELETE"}).catch(()=>{});
}
