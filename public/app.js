"use strict";
(function(){
const authScreen=document.getElementById("authScreen");
const appShell=document.getElementById("appShell");
const view=document.getElementById("view");
const toast=document.getElementById("toast");
const targetSelect=document.getElementById("targetSelect");
const targetControl=document.getElementById("targetControl");
const examSelect=document.getElementById("examSelect");
let user=null,page="overview",authMode="login",activeSubject="All",lessonDetail=null,studyBankTopic=null,studyBankSubject=null,studyBankOffset=0,quiz=null,timer=null,lastResult=null,progressCache=null,lessonsCache=[],examsCache=null,examsLoad=null,ssbTimer=null,ssbRemaining=0,ssbPhase="idle",ppdtIndex=0,renderGeneration=0;
const practiceDataCache=new Map(),practiceDataLoads=new Map(),practiceDataEpoch=new Map();
const PRACTICE_CACHE_TTL=30000;
const COMMON_TOPICS=["Vocabulary","Grammar","Sentence completion","Comprehension","Indian polity","Indian history","Indian geography","General science","Arithmetic","Ratio and proportion","Profit and loss","Time and work","Simple interest","Speed, time and distance"];
const PPDT_SCENES=[
  {title:"Coastal community planning",description:"Several people are gathered beside a shoreline and a small boat. Observe the scene and create a practical, constructive story.",svg:'<svg viewBox="0 0 680 300" role="img" aria-label="Original practice illustration of people planning near a coast" style="width:100%;height:auto;border-radius:10px;background:#dce9e7"><rect width="680" height="155" fill="#dce9e7"/><circle cx="555" cy="55" r="26" fill="#e6c88f"/><path d="M0 145 Q110 112 210 145 T430 143 T680 137 V300 H0Z" fill="#a4c8c6"/><path d="M0 205 Q160 188 310 206 T680 202 V300 H0Z" fill="#709e9f"/><path d="M0 230 Q180 212 370 232 T680 222 V300 H0Z" fill="#d4c6a0"/><path d="M90 235 Q180 210 286 235 L250 260 H125Z" fill="#a46f4a"/><path d="M125 232 L160 207 L206 232" fill="#f4eee0"/><circle cx="375" cy="170" r="13" fill="#594c42"/><path d="M375 184 L369 222 L394 224 L386 184Z" fill="#4b6670"/><path d="M372 221 L359 256 M389 222 L405 251 M372 191 L349 209 M385 192 L404 206" stroke="#594c42" stroke-width="7" stroke-linecap="round"/><circle cx="456" cy="180" r="12" fill="#594c42"/><path d="M456 193 L449 226 L472 228 L468 194Z" fill="#b87550"/><path d="M452 225 L440 255 M468 226 L484 251 M451 201 L432 216 M468 200 L486 213" stroke="#594c42" stroke-width="7" stroke-linecap="round"/><path d="M300 142 Q330 119 360 142" fill="none" stroke="#657b73" stroke-width="5"/><rect x="290" y="142" width="70" height="28" rx="4" fill="#7c947c"/></svg>'},
  {title:"A local response effort",description:"A small group is gathered near a road, a bridge, and a water channel after heavy rain. Build a realistic story from what you can see.",svg:'<svg viewBox="0 0 680 300" role="img" aria-label="Original practice illustration of a community beside a bridge after rain" style="width:100%;height:auto;border-radius:10px;background:#e3e9e6"><rect width="680" height="142" fill="#e3e9e6"/><path d="M0 138 L130 65 L260 143 L390 70 L520 145 L620 75 L680 116 V210 H0Z" fill="#9eada1"/><path d="M0 201 Q100 182 200 201 T400 201 T680 194 V300 H0Z" fill="#8eb1b0"/><path d="M70 190 H610 M105 190 Q160 244 215 190 M435 190 Q490 244 545 190" fill="none" stroke="#806f5c" stroke-width="12"/><path d="M0 246 Q130 224 250 247 T500 245 T680 235 V300 H0Z" fill="#c6b896"/><circle cx="320" cy="164" r="12" fill="#554d43"/><path d="M320 177 L314 216 L337 216 L330 178Z" fill="#587781"/><path d="M317 214 L305 245 M334 214 L348 241 M316 187 L298 203 M331 187 L350 199" stroke="#554d43" stroke-width="7" stroke-linecap="round"/><circle cx="390" cy="166" r="12" fill="#554d43"/><path d="M390 179 L384 216 L406 216 L400 179Z" fill="#b77b53"/><path d="M387 214 L376 244 M404 214 L418 242 M385 189 L369 204 M401 189 L418 201" stroke="#554d43" stroke-width="7" stroke-linecap="round"/><rect x="270" y="144" width="78" height="22" rx="4" fill="#7f765f"/><path d="M36 272 Q87 252 138 271 M535 274 Q580 256 633 273" fill="none" stroke="#729291" stroke-width="4"/></svg>'},
  {title:"A student initiative",description:"A few young people are gathered around a table in a public room, with a notice board behind them. Decide who they are and what useful step they take.",svg:'<svg viewBox="0 0 680 300" role="img" aria-label="Original practice illustration of students planning around a table" style="width:100%;height:auto;border-radius:10px;background:#eee9dc"><rect width="680" height="300" fill="#eee9dc"/><rect x="65" y="35" width="550" height="150" rx="8" fill="#d8d0be"/><rect x="105" y="65" width="170" height="90" fill="#f2efe6" stroke="#a39a87" stroke-width="4"/><path d="M125 130 L155 98 L181 120 L205 88 L254 135" fill="none" stroke="#769287" stroke-width="7"/><rect x="350" y="62" width="210" height="82" rx="6" fill="#c5d2c5"/><path d="M375 91 H530 M375 111 H510 M375 130 H490" stroke="#899b88" stroke-width="6" stroke-linecap="round"/><path d="M0 205 H680 V300 H0Z" fill="#b7ad96"/><rect x="210" y="204" width="260" height="21" rx="7" fill="#806f5c"/><path d="M228 222 V286 M451 222 V286" stroke="#806f5c" stroke-width="10"/><circle cx="275" cy="166" r="13" fill="#554d43"/><path d="M275 180 L269 215 L292 215 L286 180Z" fill="#66807c"/><path d="M273 211 L263 243 M289 211 L300 242 M274 187 L257 201 M289 187 L305 200" stroke="#554d43" stroke-width="7" stroke-linecap="round"/><circle cx="405" cy="166" r="13" fill="#554d43"/><path d="M405 180 L399 215 L422 215 L416 180Z" fill="#aa7954"/><path d="M403 211 L392 243 M419 211 L430 242 M404 188 L386 201 M418 188 L435 200" stroke="#554d43" stroke-width="7" stroke-linecap="round"/></svg>'}
];

function escapeHtml(value){return String(value==null?"":value).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function showToast(message){toast.textContent=message;toast.classList.add("show");clearTimeout(showToast.timer);showToast.timer=setTimeout(function(){toast.classList.remove("show")},2500)}
function showPageLoading(route,message){
  const labels={overview:"Overview",daily:"Daily GK",practice:"Practice",common:"Common Test",ssb:"SSB preparation",study:"Study library",progress:"My progress",forecast:"Preparation outlook",papers:"Paper sources",result:"Session results"};
  const title=labels[route]||"Study workspace";
  const selectedExam=currentExam().label||(user&&user.examId==="navy-ssc"?"Indian Navy SSC Officers":user&&user.examId==="ib-acio"?"IB ACIO Grade II":"CDS");
  setCrumb(title);
  document.querySelectorAll(".nav button").forEach(function(button){button.classList.toggle("active",button.dataset.page===route)});
  view.innerHTML='<div class="page-loading" role="status" aria-live="polite"><span class="loading-spinner" aria-hidden="true"></span><div><strong>'+escapeHtml(message||("Loading "+title+"…"))+'</strong><span>Preparing your '+escapeHtml(selectedExam)+' workspace</span></div></div>';
}
function renderIsCurrent(token,route){return token==null||(token===renderGeneration&&page===route)}
async function api(path,options){
  options=options||{};
  const headers=Object.assign({"Accept":"application/json"},options.headers||{});
  if(options.body&&typeof options.body!=="string"){headers["Content-Type"]="application/json";options.body=JSON.stringify(options.body)}
  const response=await fetch(path,Object.assign({credentials:"same-origin"},options,{headers:headers}));
  let body={};try{body=await response.json()}catch(e){}
  if(!response.ok){const error=new Error(body.error||"The request could not be completed.");error.status=response.status;throw error}
  return body;
}
function setCrumb(text){document.getElementById("crumb").textContent=text}
function currentExam(){return (examsCache||[]).find(function(exam){return exam.id===(user&&user.examId)})||{id:"cds",label:"CDS",name:"Combined Defence Services",shortName:"CDS",overviewTitle:"Build your CDS readiness with deliberate practice.",overviewDescription:"Practise by topic and track your progress.",practiceNote:"In-app questions are original Fieldnote practice.",selectionNote:"",forecastTitle:"CDS 2027 topic outlook",mixedCount:40,timePerQuestionSeconds:72,negativeMark:1/3,targetAcademies:true,dailyGk:true,outlook:[],sources:[]}}
function trackPage(route){fetch("/api/analytics/visit",{method:"POST",headers:{"Content-Type":"application/json"},credentials:"same-origin",keepalive:true,body:JSON.stringify({route:"app:"+route})}).catch(function(){})}
function updateAccountUI(){
  const initial=(user.displayName||user.username||"S").trim().charAt(0).toUpperCase();
  document.getElementById("accountName").textContent=user.displayName||user.username;
  document.getElementById("accountHandle").textContent="@"+user.username;
  document.getElementById("avatar").textContent=initial;
  document.getElementById("topAvatar").textContent=initial;
  const exam=currentExam();
  examSelect.value=exam.id;
  targetSelect.value=user.target;
  targetControl.hidden=!exam.targetAcademies;
  document.getElementById("examCrumb").textContent=exam.label+" preparation";
  document.getElementById("forecastNavLabel").textContent=exam.forecastTitle;
  document.querySelector('[data-exam-scope="cds"]').hidden=!exam.dailyGk;
  document.querySelector('[data-exam-scope="navy"]').hidden=exam.id!=="navy-ssc";
  document.querySelector('[data-page="common"]').hidden=!!exam.hideCommonTest;
  document.querySelector(".nav").style.setProperty("--nav-count",String(document.querySelectorAll(".nav button:not([hidden])").length));
}
function showAuth(){
  appShell.hidden=true;authScreen.classList.remove("hidden");
  const register=authMode==="register";
  authScreen.innerHTML='<section class="auth-intro"><div class="auth-brand"><span class="auth-brand-mark">F</span><strong>FIELDNOTE&nbsp; / &nbsp;EXAM STUDY</strong></div><div class="auth-message"><div class="eyebrow">Prepare with purpose</div><h1>A clearer path to your exam goal.</h1><p>Practice by topic, learn from each answer, and use your own progress to decide what to study next.</p></div><div class="auth-bottom">Independent preparation companion · No exam outcome is guaranteed.</div></section><section class="auth-card-wrap"><div class="auth-card"><div class="eyebrow">Student workspace</div><h2>'+(register?"Create your account":"Welcome back")+'</h2><p>'+(register?"Your practice history will be saved to your account.":"Sign in to continue your study plan.")+'</p><div id="authError" class="auth-error" hidden></div><form id="authForm" autocomplete="on">'+(register?'<div class="form-field"><label for="displayName">Your name</label><input id="displayName" name="displayName" autocomplete="name" minlength="2" maxlength="50" required></div>':'')+'<div class="form-field"><label for="username">Username</label><input id="username" name="username" autocomplete="username" minlength="3" maxlength="24" pattern="[A-Za-z0-9_.-]+" required></div><div class="form-field"><label for="password">Password</label><input id="password" name="password" type="password" autocomplete="'+(register?"new-password":"current-password")+'" minlength="'+(register?"12":"1")+'" maxlength="128" required></div>'+(register?'<div class="form-hint">Use 12 or more characters. Your password is hashed before storage.</div>':'')+'<button class="button button-black" style="width:100%;margin-top:12px" type="submit">'+(register?"Create account":"Sign in")+'</button></form><p style="margin:14px 0 0"> '+(register?"Already have an account?":"New to Fieldnote?")+' <button class="auth-switch" data-action="toggle-auth">'+(register?"Sign in":"Create an account")+'</button></p><div class="auth-legal">Your account and study history are stored by this app. Choose a unique password. Public hosting should use HTTPS and provide a privacy contact.</div></div></section>';
  authScreen.classList.remove("hidden");
  document.getElementById("authForm").addEventListener("submit",submitAuth);
}
async function submitAuth(event){
  event.preventDefault();
  const form=new FormData(event.currentTarget);
  const body={username:String(form.get("username")||"").trim(),password:String(form.get("password")||"")};
  const register=authMode==="register";
  if(register)body.displayName=String(form.get("displayName")||"").trim();
  const button=event.currentTarget.querySelector("button[type=submit]");button.disabled=true;button.textContent=register?"Creating account…":"Signing in…";
  try{
    const response=await api(register?"/api/auth/register":"/api/auth/login",{method:"POST",body:body});
    user=response.user;authScreen.innerHTML="";appShell.hidden=false;authScreen.classList.add("hidden");page="overview";await renderPage();
  }catch(error){
    const node=document.getElementById("authError");node.hidden=false;node.textContent=error.message;
    button.disabled=false;button.textContent=register?"Create account":"Sign in";
  }
}
function iconFor(topic){const icons={"Vocabulary":"Aa","Grammar":"✎","Sentence completion":"…","Comprehension":"▤","Indian polity":"§","Modern history":"◷","Indian geography":"⌖","General science":"∴","Arithmetic":"÷","Ratio and proportion":"⅟","Profit and loss":"₹","Time and work":"◴","Simple interest":"%","Speed, time and distance":"↗"};return icons[topic]||"·"}
function displaySubject(subject){return subject==="General Knowledge"?"General knowledge":subject}
function performanceFor(topic,subject){
  if(!progressCache)return null;
  return progressCache.topics.find(function(item){return item.topic===topic&&item.subject===subject})||null;
}
function topicPriority(topic,subject){
  const item=performanceFor(topic,subject);
  if(!item||item.attempted===0)return "Not assessed";
  if(item.accuracy<55)return "Focus now";
  if(item.accuracy<70)return "Build skill";
  return "On track";
}
function topicAccuracyLabel(topic,subject){
  const item=performanceFor(topic,subject);
  return !item||item.attempted===0?"Not practised":item.accuracy+"% accuracy";
}
function sortedLessons(){
  return lessonsCache.slice().sort(function(a,b){
    const aa=performanceFor(a.topic,a.subject),bb=performanceFor(b.topic,b.subject);
    const av=!aa||!aa.attempted?-1:aa.accuracy,bv=!bb||!bb.attempted?-1:bb.accuracy;
    return av-bv;
  });
}
function invalidatePracticeCache(examId){
  const keys=new Set([...practiceDataCache.keys(),...practiceDataLoads.keys()]);
  keys.forEach(function(key){
    if(!examId||key.startsWith(examId+"|")){
      practiceDataEpoch.set(key,(practiceDataEpoch.get(key)||0)+1);
      practiceDataCache.delete(key);
      practiceDataLoads.delete(key);
    }
  });
}
async function loadCommon(){
  if(!examsCache){
    if(!examsLoad)examsLoad=api("/api/exams").then(function(data){examsCache=data.exams}).finally(function(){examsLoad=null});
    await examsLoad;
  }
  const examId=user&&user.examId||"cds",exam=(examsCache||[]).find(function(item){return item.id===examId});
  const target=exam&&exam.targetAcademies&&user?user.target:"",key=examId+"|"+target;
  let data=practiceDataCache.get(key),epoch=practiceDataEpoch.get(key)||0;
  if(!data||Date.now()-data.loadedAt>PRACTICE_CACHE_TTL){
    let request=practiceDataLoads.get(key);
    if(!request){
      const requestEpoch=epoch;
      request=Promise.all([
        api("/api/progress?examId="+encodeURIComponent(examId)),
        api("/api/lessons?examId="+encodeURIComponent(examId)+(target?"&target="+encodeURIComponent(target):""))
      ]).then(function(result){
        const entry={progress:result[0],lessons:result[1].lessons,loadedAt:Date.now(),epoch:requestEpoch};
        if((practiceDataEpoch.get(key)||0)===requestEpoch)practiceDataCache.set(key,entry);
        return entry;
      }).finally(function(){if(practiceDataLoads.get(key)===request)practiceDataLoads.delete(key)});
      practiceDataLoads.set(key,request);
    }
    data=await request;
  }
  if(data.epoch!==(practiceDataEpoch.get(key)||0))return loadCommon();
  if(user&&user.examId===examId&&(exam&&!exam.targetAcademies||user.target===target)){
    progressCache=data.progress;lessonsCache=data.lessons;
  }
}
function renderStat(label,value,foot,symbol){
  return '<article class="stat-card"><div class="stat-top"><span>'+label+'</span><span class="stat-symbol">'+symbol+'</span></div><div class="stat-value">'+value+'</div><div class="stat-foot">'+foot+'</div></article>';
}
function topicCard(lesson,showButton){
  const practice=performanceFor(lesson.topic,lesson.subject);
  const width=practice?practice.accuracy:0;
  const bank=currentExam().id.startsWith("kerala-si-")?'<button class="button button-white" data-action="open-study-questions" data-topic="'+escapeHtml(lesson.topic)+'" data-subject="'+escapeHtml(lesson.subject)+'">Study questions</button>':"";
  return '<article class="topic-card" data-topic-card="'+escapeHtml(lesson.topic)+'"> <div class="topic-card-top"><span class="subject-label">'+escapeHtml(displaySubject(lesson.subject))+'</span><span class="signal">'+escapeHtml(topicPriority(lesson.topic,lesson.subject))+'</span></div><h3>'+escapeHtml(lesson.topic)+'</h3><p>'+escapeHtml(lesson.intro)+'</p><div class="topic-bottom"><span>'+escapeHtml(topicAccuracyLabel(lesson.topic,lesson.subject))+'</span><span>'+escapeHtml((lesson.questionCount||0)+" distinct questions")+'</span></div><div class="mini-progress"><i style="width:'+width+'%"></i></div><div style="display:flex;gap:6px;margin-top:11px;flex-wrap:wrap"><button class="button button-white" data-action="open-lesson" data-topic="'+escapeHtml(lesson.topic)+'">Study notes</button>'+bank+'<button class="button button-black" data-action="start-topic" data-topic="'+escapeHtml(lesson.topic)+'">Practise</button></div></article>';
}
function sectionTitle(title,detail,action){
  return '<div class="section-row"><h2>'+title+'</h2><span>'+detail+(action?'<button class="text-button" data-page="'+action.page+'">'+action.label+'</button>':"")+'</span></div>';
}
function getRecommendations(){
  const sorted=sortedLessons();
  const practised=sorted.filter(function(l){const p=performanceFor(l.topic,l.subject);return p&&p.attempted>0});
  const notStarted=sorted.filter(function(l){const p=performanceFor(l.topic,l.subject);return !p||p.attempted===0});
  return practised.length?practised.slice(0,3):notStarted.slice(0,3);
}
async function renderOverview(token){
  const exam=currentExam();setCrumb("Overview");await loadCommon();if(!renderIsCurrent(token,"overview"))return;
  const summary=progressCache.summary,recs=getRecommendations(),trend=progressCache.trend,patterns=progressCache.patterns;
  const bars=trend.map(function(item,i){const height=Math.max(2,Math.min(100,item.scorePercent));const day=new Intl.DateTimeFormat("en-IN",{weekday:"short"}).format(new Date(item.createdAt));return '<div class="chart-column"><div class="chart-bar '+(i===trend.length-1?"latest":"")+'" style="height:'+height+'%"></div><span class="chart-day">'+escapeHtml(day)+'</span></div>'}).join("");
  const readiness=summary.sessions?Math.max(0,Math.min(99,Math.round(summary.accuracy*.55+Math.max(0,summary.averageNet)*.45))):"--";
  const priorities=exam.outlook.slice(0,4).map(function(item){return '<div class="focus-item"><span class="focus-icon">'+iconFor(item.topic)+'</span><div><div class="focus-name">'+escapeHtml(item.topic)+'</div><div class="focus-meta">'+escapeHtml(item.subject)+' &middot; '+escapeHtml(item.detail)+'</div></div><span class="priority">Priority</span></div>'}).join("");
  const patternPanel=exam.id==="cds"?'<div class="panel"><div class="panel-heading"><div><div class="panel-title">Recurring topics from past papers</div><div class="panel-sub">Historical topic frequency is an estimate, not a prediction.</div></div><span class="signal">'+(patterns.ready?patterns.papers+" papers":"Not ready")+'</span></div>'+(patterns.ready?'<div class="focus-list">'+patterns.topics.slice(0,4).map(function(item){return '<div class="focus-item"><span class="focus-icon">'+iconFor(item.topic)+'</span><div><div class="focus-name">'+escapeHtml(item.topic)+'</div><div class="focus-meta">'+escapeHtml(item.subject)+' &middot; in '+item.paperCount+' of '+item.papersSeen+' subject papers</div></div><span class="priority">'+escapeHtml(item.confidence)+' signal</span></div>'}).join("")+'</div>':'<div class="empty-state">No cleared, year-tagged paper set is indexed yet. Use the official papers and full syllabus.</div>')+'</div>':'<div class="panel"><div class="panel-heading"><div><div class="panel-title">Preparation priorities</div><div class="panel-sub">Use these syllabus areas to structure revision.</div></div><button class="text-button" data-page="forecast">Full outlook &rarr;</button></div><div class="focus-list">'+priorities+'</div><div class="admin-note">The 2027 outlook highlights preparation areas; it cannot identify exact future questions.</div></div>';
  const dailyButton=exam.dailyGk?'<button class="button button-dark-outline" data-page="daily">Open Daily GK</button>':'';
  const ssbButton=exam.id==="navy-ssc"?'<button class="button button-dark-outline" data-page="ssb">SSB preparation</button>':'';
  const commonButton=exam.hideCommonTest?"":'<button class="button button-dark-outline" data-page="common">Common Test</button>';
  const commonCard=exam.hideCommonTest?"":'<article class="action-card" data-page="common"><div class="action-icon">C</div><div class="action-title">Common Test</div><div class="action-desc">Take a 40-question practice set from topics shared across CDS, IB ACIO, and Navy banks.</div><div class="action-link">Open shared topics &rarr;</div></article>';
  const penalty=exam.negativeMark?"Wrong answers lose "+(exam.id==="ib-acio"?"one quarter":"one third"):"No penalty in this practice score";
  view.innerHTML='<div class="page-head"><div><div class="eyebrow">'+escapeHtml(exam.name)+'</div><h1>Welcome, '+escapeHtml(user.displayName||user.username)+'.</h1><p>Use your results to choose what to study next. Progress is saved separately for each exam.</p></div><div class="date-label">'+new Intl.DateTimeFormat("en-IN",{weekday:"long",month:"long",day:"numeric"}).format(new Date())+'</div></div>'+
  '<section class="hero"><div class="hero-copy"><div class="eyebrow">One useful session at a time</div><h2>'+escapeHtml(exam.overviewTitle)+'</h2><p>'+escapeHtml(exam.overviewDescription)+' New questions are selected first and completed questions are saved to your account.</p><div class="hero-actions"><button class="button button-white" data-action="start-mixed">Start '+exam.mixedCount+'-question practice&nbsp; &rarr;</button>'+dailyButton+commonButton+ssbButton+'<button class="button button-dark-outline" data-page="study">Open study library</button></div></div><div class="hero-art"><div class="readiness"><div class="readiness-core"><div class="readiness-value">'+readiness+'</div><div class="readiness-caption">'+(summary.sessions?"readiness index":"start here")+'</div></div></div></div></section>'+
  '<div class="stat-grid">'+renderStat("Completed sessions",summary.sessions,"Saved to your account","&#9679;")+renderStat("Question accuracy",summary.accuracy==null?"&mdash;":summary.accuracy+"%","Correct / attempted questions","&#10003;")+renderStat("Average net score",summary.averageNet==null?"&mdash;":Number(summary.averageNet).toFixed(1)+"%",penalty,"&#8721;")+renderStat("Topics practised",progressCache.topics.length,"From your submitted answers","&#8599;")+'</div>'+
  '<div class="columns"><article class="panel"><div class="panel-heading"><div><div class="panel-title">Recent practice</div><div class="panel-sub">Scores from completed sessions</div></div><button class="text-button" data-page="progress">Progress details &rarr;</button></div>'+(trend.length?'<div class="chart">'+bars+'</div><div class="chart-caption"><span>Latest '+trend.length+' sessions</span><span>Net score trend</span></div>':'<div class="empty-state"><strong>No sessions completed</strong>Your scores will appear after your first practice set.</div>')+'</article><article class="panel"><div class="panel-heading"><div><div class="panel-title">Your next topics</div><div class="panel-sub">Sorted by your results; untouched topics are not scored</div></div><button class="text-button" data-page="study">Study plan &rarr;</button></div>'+(recs.length?'<div class="focus-list">'+recs.map(function(lesson){const p=performanceFor(lesson.topic,lesson.subject);return '<div class="focus-item"><span class="focus-icon">'+iconFor(lesson.topic)+'</span><div><div class="focus-name">'+escapeHtml(lesson.topic)+'</div><div class="focus-meta">'+escapeHtml(lesson.subject)+' &middot; '+escapeHtml(topicAccuracyLabel(lesson.topic,lesson.subject))+'</div><div class="progress-track"><div class="progress-fill" style="width:'+(p?p.accuracy:0)+'%"></div></div></div><span class="priority">'+escapeHtml(topicPriority(lesson.topic,lesson.subject))+'</span></div>'}).join("")+'</div>':'<div class="empty-state"><strong>No topics are available for this target</strong>Change the target academy or add study content.</div>')+'</article></div>'+
  sectionTitle(exam.forecastTitle,"Revision guidance based on published patterns",{page:"forecast",label:"View outlook &rarr;"})+patternPanel+
  sectionTitle("Choose a next step","Continue at your own pace",null)+
  '<div class="action-grid"><article class="action-card" data-action="start-mixed"><div class="action-icon">Q</div><div class="action-title">Mixed practice set</div><div class="action-desc">'+exam.mixedCount+' randomized questions with an exam-specific timer and scoring rule.</div><div class="action-link">Start practice &rarr;</div></article><article class="action-card" data-page="practice"><div class="action-icon">T</div><div class="action-title">Practise a topic</div><div class="action-desc">Choose a subject area and review explanations after your attempt.</div><div class="action-link">Browse topics &rarr;</div></article><article class="action-card" data-page="papers"><div class="action-icon">S</div><div class="action-title">Open paper sources</div><div class="action-desc">Open official notices, papers, and clearly labelled memory-based references.</div><div class="action-link">View references &rarr;</div></article>'+commonCard+(exam.id==="navy-ssc"?'<article class="action-card" data-page="ssb"><div class="action-icon">S</div><div class="action-title">SSB preparation</div><div class="action-desc">Review the selection stages, practise PPDT, and prepare for group and interview tasks.</div><div class="action-link">Open SSB guide &rarr;</div></article>':'')+'</div>'+
  '<div class="footer-note">Practice supports preparation. Outlook topics are not guarantees of future questions or selection.</div>';
}
async function renderPractice(token){
  const exam=currentExam();setCrumb("Practice");await loadCommon();if(!renderIsCurrent(token,"practice"))return;
  const subjects=["All"].concat([...new Set(lessonsCache.map(function(lesson){return lesson.subject}))]);
  const shown=lessonsCache.filter(function(lesson){return activeSubject==="All"||lesson.subject===activeSubject});
  view.innerHTML='<div class="page-head"><div><div class="eyebrow">Practice room &middot; '+escapeHtml(exam.label)+'</div><h1>Choose a focused session.</h1><p>Question totals are shown for each syllabus topic. Practise up to 40 fresh questions at a time; mixed sets follow the selected exam format.</p></div><button class="button button-black" data-action="start-mixed">Start '+exam.mixedCount+'-question mixed set&nbsp; &rarr;</button></div>'+
  '<div class="warning-panel"><strong>Question and exam note:</strong> '+escapeHtml(exam.practiceNote)+'</div>'+
  '<div class="panel" style="margin-bottom:12px"><div class="panel-heading"><div><div class="panel-title">Subject</div><div class="panel-sub">Choose a subject to filter its topics.</div></div></div><div class="filters">'+subjects.map(function(subject){return '<button class="filter '+(activeSubject===subject?"active":"")+'" data-subject="'+escapeHtml(subject)+'">'+escapeHtml(subject==="All"?"All subjects":subject)+'</button>'}).join("")+'</div></div>'+
  '<div class="topic-grid">'+shown.map(function(lesson){return topicCard(lesson,true)}).join("")+'</div>';
}
async function renderCommon(token){
  const exam=currentExam();setCrumb("Common Test");await loadCommon();if(!renderIsCurrent(token,"common"))return;
  const topics=lessonsCache.filter(function(lesson){return COMMON_TOPICS.includes(lesson.topic)});
  const subjects=[...new Set(topics.map(function(lesson){return lesson.subject}))];
  const topicCards=subjects.map(function(subject){
    const cards=topics.filter(function(lesson){return lesson.subject===subject}).map(function(lesson){
      return '<article class="topic-card"><div class="topic-card-top"><span class="subject-label">'+escapeHtml(displaySubject(lesson.subject))+'</span><span class="signal">Shared topic</span></div><h3>'+escapeHtml(lesson.topic)+'</h3><p>'+escapeHtml(lesson.intro)+'</p><div class="topic-bottom"><span>'+escapeHtml(topicAccuracyLabel(lesson.topic,lesson.subject))+'</span><span>'+escapeHtml((lesson.questionCount||0)+' questions · 40 per set')+'</span></div><div class="mini-progress"><i style="width:'+(performanceFor(lesson.topic,lesson.subject)?.accuracy||0)+'%"></i></div><div style="display:flex;gap:6px;margin-top:11px"><button class="button button-black" data-action="start-common-topic" data-topic="'+escapeHtml(lesson.topic)+'">Practise shared topic</button></div></article>';
    }).join("");
    return '<section class="panel" style="margin:12px 0"><div class="panel-heading"><div><div class="panel-title">'+escapeHtml(subject)+'</div><div class="panel-sub">Shared foundations</div></div><span class="signal">'+topics.filter(function(item){return item.subject===subject}).length+' topics</span></div><div class="topic-grid">'+cards+'</div></section>';
  }).join("");
  const navyNote=exam.id==="navy-ssc"?'<div class="warning-panel"><strong>Navy SSC note:</strong> the current officer-entry notice describes degree-based shortlisting and SSB selection, not a separate written paper. This is foundational practice only.</div>':"";
  view.innerHTML='<div class="page-head"><div><div class="eyebrow">Shared foundations · '+escapeHtml(exam.label)+' workspace</div><h1>Common Test</h1><p>Practise the 14 syllabus topics present in the CDS, IB ACIO, and Navy question banks. Each selected exam uses its own questions and saves results to its own progress.</p></div><button class="button button-black" data-action="start-common">Start 40-question Common Test →</button></div>'+navyNote+
    '<div class="warning-panel"><strong>How scoring works:</strong> Common Test uses no negative marking. It is a cross-exam practice set, not an official exam paper. You can take a mixed set or focus on any shared topic.</div>'+topicCards+
    '<div class="footer-note">The common topics are English vocabulary, grammar, sentence completion and comprehension; polity, history, geography and general science; plus arithmetic, ratio, profit and loss, time and work, simple interest, and speed, time and distance.</div>';
}
async function renderSsb(){
  const exam=currentExam();
  if(exam.id!=="navy-ssc"){page="overview";return renderPage()}
  setCrumb("SSB preparation");
  const scene=PPDT_SCENES[ppdtIndex];
  const prompts=[
    {group:"About you and your motivation",items:["Tell me about yourself in two minutes.","Why do you want to join the Indian Navy as an officer?","Why have you chosen this branch or entry?","What does service life in the Navy mean to you?","Which qualities of an officer are you working to develop?","What have you learned about the training and responsibilities for this entry?"]},
    {group:"Education and experience",items:["Which subject in your degree interests you most, and why?","Describe a project or assignment you are proud of.","What is one setback in your studies and how did you respond?","How do you organize competing deadlines?","What would a teacher or supervisor say you should improve?"]},
    {group:"Teamwork and leadership",items:["Describe a time you helped a group make progress.","Tell me about a disagreement in a team and how you handled it.","When have you taken responsibility for a mistake?","How do you respond when a teammate is not contributing?","Describe a decision you made with limited time.","What would you do if your plan failed during a group task?"]},
    {group:"Self-awareness and judgment",items:["Name two strengths and one area you are improving.","How do you respond to criticism? Give a real example.","What recent responsibility did you take at home or in your community?","How do you stay calm when plans change?","What would you do if you noticed a safety risk during training?","What does integrity mean in day-to-day work?"]},
    {group:"Navy and current affairs",items:["What recent national or international issue have you followed, and why?","Which maritime security challenges should India prepare for?","What is one public role of the Indian Navy that interests you?","How would you explain the importance of sea lanes to a civilian?","Which official source would you use to verify a recruitment update?","What have you learned about the Navy command or branch relevant to your entry?"]}
  ];
  const gdTopics=["Should India invest more in maritime infrastructure?","How can young people build digital resilience?","Balancing national security and individual privacy","The role of teamwork in disaster response","Renewable energy and energy security","Social media: public awareness or misinformation?","How can India improve road and public safety?","Technology in education: access and quality","Leadership during a sudden crisis","Protecting coastal communities and ecosystems"];
  const sourceCards=[
    {name:"Indian Navy SSC Officers advertisement · June 2026",url:"https://www.joinindiannavy.gov.in/files/Advertisement_SSC_Jun_2026.pdf",description:"Current official entry notice. Read the branch-specific eligibility, degree shortlisting, and instructions."},
    {name:"Indian Navy recruitment portal",url:"https://www.joinindiannavy.gov.in/",description:"Use the official portal for current officer-entry notices and candidate instructions."},
    {name:"Earlier official Navy SSB stage description",url:"https://www.joinindiannavy.gov.in/files/event_attachments/ues.pdf",description:"An earlier notice describing OIR and PPDT screening followed by psychological tests, group tasks, discussion, and interview. Current call-up instructions take precedence."}
  ];
  const stageCards=[
    ["1 · Entry shortlisting","For the June 2026 SSC notice, candidates are shortlisted using normalized qualifying-degree marks. There is no separate written SSC paper in that notice."],
    ["2 · Stage I screening","Official Navy notices have described an intelligence-rating test and Picture Perception and Discussion Test (PPDT). Non-qualifiers are screened out at this stage."],
    ["3 · Stage II assessment","Candidates who qualify screening continue to the SSB assessment, which can include psychological tests, group tasks and an interview. The exact schedule comes from the call-up letter."],
    ["4 · Medical and merit","Recommended candidates complete the prescribed medical examination. Final selection follows the applicable entry rules, vacancies and merit list."]
  ];
  const interviewMarkup=prompts.map(function(section){return '<article class="panel"><div class="panel-title">'+escapeHtml(section.group)+'</div><ol class="ssb-prompt-list">'+section.items.map(function(item){return '<li>'+escapeHtml(item)+'</li>'}).join("")+'</ol></article>'}).join("");
  const gdMarkup=gdTopics.map(function(item,index){return '<div class="focus-item"><span class="focus-icon">'+String(index+1).padStart(2,"0")+'</span><div><div class="focus-name">'+escapeHtml(item)+'</div><div class="focus-meta">Practice motion · use clear reasons and examples</div></div></div>'}).join("");
  view.innerHTML='<div class="page-head"><div><div class="eyebrow">Indian Navy SSC · preparation guide</div><h1>Prepare for the SSB process.</h1><p>Understand the stages, practise picture perception, and prepare to explain your real experiences with clarity.</p></div><button class="button button-white" data-page="papers">Official notices ↗</button></div>'+
    '<div class="warning-panel"><strong>Selection update:</strong> the June 2026 Navy SSC notice uses degree-based shortlisting followed by SSB and medical stages; it does not list a separate written examination. Check the latest entry notice and your call-up letter because details can change.</div>'+
    '<div class="outlook-grid">'+stageCards.map(function(item){return '<article class="panel"><div class="panel-title">'+escapeHtml(item[0])+'</div><p class="daily-guidance">'+escapeHtml(item[1])+'</p></article>'}).join("")+'</div>'+
    '<div class="section-row"><h2>PPDT picture practice</h2><span>Original practice scene · suggested timing</span></div><section class="panel"><div class="panel-heading"><div><div class="panel-title">'+escapeHtml(scene.title)+'</div><div class="panel-sub">'+escapeHtml(scene.description)+'</div></div><span class="signal" id="ssbTimer">'+(ssbPhase==="idle"?"Ready":"00:00")+'</span></div><div style="max-width:760px;margin:10px auto 14px">'+scene.svg+'</div><div class="hero-actions"><button class="button button-white" data-action="ssb-observe">Start 30-second observation</button><button class="button button-black" data-action="ssb-write">Start 4-minute story</button><button class="button button-white" data-action="ssb-next-scene">Next scene</button></div><p class="daily-guidance">These are suggested personal practice timings, not a promise of official timing. Observe the visible details, write a concise realistic story with a main character and constructive action, then review it. The story box stays in this browser and is not saved to your account.</p><label for="ppdtStory">Your practice story</label><textarea id="ppdtStory" rows="6" maxlength="1800" placeholder="Write what the main character notices, decides, and does."></textarea><div class="section-row"><h3>Self-review after writing</h3></div><ul class="ssb-checks"><li>Did I include a clear main character and a plausible goal?</li><li>Did I describe practical actions and a reasonable outcome?</li><li>Did I use details that could be observed in the picture?</li><li>Can I retell the story briefly and listen to alternate interpretations?</li></ul></section>'+
    '<div class="section-row"><h2>What the later assessment can include</h2><span>Learn the formats · use your own experiences</span></div><div class="columns"><article class="panel"><div class="panel-title">Psychological task preparation</div><ul class="ssb-checks"><li><strong>TAT:</strong> build a coherent story from the scene and show realistic initiative.</li><li><strong>WAT:</strong> practise quick, natural responses to words without memorizing slogans.</li><li><strong>SRT:</strong> think through safe, practical first steps in everyday situations.</li><li><strong>Self-description:</strong> reflect on how family, friends, teachers, and you may describe your habits.</li></ul><p class="daily-guidance">These activities are intended to understand your usual way of thinking. Practise honest, specific responses rather than trying to imitate a model personality.</p></article><article class="panel"><div class="panel-title">Group discussion and group tasks</div><ul class="ssb-checks"><li>Listen and respond to the point being made; avoid interrupting or speaking over others.</li><li>Make one clear point at a time and support it with a relevant example.</li><li>Invite quieter candidates into the discussion and help the group stay on the topic.</li><li>Disagree with the idea respectfully; remain open when another point is stronger.</li><li>In a task, share a simple plan, notice safety, and cooperate with the group.</li></ul></article></div>'+
    '<div class="section-row"><h2>Interview practice questions</h2><span>Practice prompts · actual questions vary</span></div><div class="outlook-grid">'+interviewMarkup+'</div>'+
    '<div class="section-row"><h2>Group discussion practice</h2><span>Use these motions to practise balanced discussion</span></div><section class="panel"><div class="focus-list">'+gdMarkup+'</div><div class="daily-guidance"><strong>Simple practice routine:</strong> take 60 seconds to outline two sides, speak in short turns, listen for useful points, and finish by summarizing common ground. The goal is useful group participation, not dominating the room.</div></section>'+
    '<div class="section-row"><h2>Official source links</h2><span>Follow the newest entry instructions</span></div><div class="source-grid">'+sourceCards.map(function(item){return '<a class="source-card" href="'+escapeHtml(item.url)+'" target="_blank" rel="noopener noreferrer"><strong>'+escapeHtml(item.name)+'</strong><p>'+escapeHtml(item.description)+'</p><span>Open source ↗</span></a>'}).join("")+'</div>'+
    '<div class="footer-note">Earlier Navy notices help explain common SSB stages. Your current advertisement and call-up letter govern your selection process.</div>';
}
function runSsbTimer(phase){
  clearInterval(ssbTimer);ssbPhase=phase;ssbRemaining=phase==="observe"?30:240;
  const timerNode=document.getElementById("ssbTimer");
  const paint=function(){const node=document.getElementById("ssbTimer");if(node)node.textContent=(ssbPhase==="observe"?"Observe · ":"Write · ")+String(Math.floor(ssbRemaining/60)).padStart(2,"0")+":"+String(ssbRemaining%60).padStart(2,"0")};
  if(timerNode)paint();
  ssbTimer=setInterval(function(){ssbRemaining=Math.max(0,ssbRemaining-1);paint();if(ssbRemaining===0){clearInterval(ssbTimer);ssbTimer=null;ssbPhase="done";const node=document.getElementById("ssbTimer");if(node)node.textContent=phase==="observe"?"Observation complete":"Story time complete"}},1000);
}
async function renderStudy(token){
  const exam=currentExam();setCrumb("Study library");await loadCommon();if(!renderIsCurrent(token,"study"))return;
  if(studyBankTopic){await renderStudyBank(token);return}
  const subjects=["All"].concat([...new Set(lessonsCache.map(function(lesson){return lesson.subject}))]);
  const shown=lessonsCache.filter(function(lesson){return activeSubject==="All"||lesson.subject===activeSubject});
  if(lessonDetail){renderLesson(lessonDetail);return}
  view.innerHTML='<div class="page-head"><div><div class="eyebrow">Study library &middot; '+escapeHtml(exam.label)+'</div><h1>Understand the topic. Then practise it.</h1><p>Short notes, worked examples, and the distinct question count for each study area.</p></div><button class="button button-white" data-page="papers">External sources&nbsp; &rarr;</button></div>'+
  '<div class="warning-panel"><strong>Exam note:</strong> '+escapeHtml(exam.practiceNote)+'</div><div class="filters" style="margin-bottom:12px">'+subjects.map(function(subject){return '<button class="filter '+(activeSubject===subject?"active":"")+'" data-subject="'+escapeHtml(subject)+'">'+escapeHtml(subject==="All"?"All subjects":subject)+'</button>'}).join("")+'</div>'+
  '<div class="lesson-grid">'+shown.map(function(lesson){const bank=currentExam().id.startsWith("kerala-si-")?'<button class="button button-white" data-action="open-study-questions" data-topic="'+escapeHtml(lesson.topic)+'" data-subject="'+escapeHtml(lesson.subject)+'">Study questions</button>':"";return '<article class="lesson-card"><div class="topic-card-top"><span class="subject-label">'+escapeHtml(lesson.subject)+'</span><span class="signal">'+escapeHtml((lesson.questionCount||0)+" distinct questions")+'</span></div><h3>'+escapeHtml(lesson.topic)+'</h3><p>'+escapeHtml(lesson.intro)+'</p><div class="lesson-meta">'+escapeHtml(topicAccuracyLabel(lesson.topic,lesson.subject))+' &middot; '+escapeHtml(topicPriority(lesson.topic,lesson.subject))+' &middot; 40 per practice set</div><div style="display:flex;gap:6px;flex-wrap:wrap"><button class="button button-black" data-action="open-lesson" data-topic="'+escapeHtml(lesson.topic)+'">Study notes</button>'+bank+'</div></article>'}).join("")+'</div>';
}
async function renderStudyBank(token){
  const exam=currentExam(),lesson=lessonsCache.find(function(item){return item.topic===studyBankTopic&&item.subject===studyBankSubject});
  if(!lesson){studyBankTopic=null;studyBankSubject=null;return renderStudy(token)}
  const params=new URLSearchParams({examId:exam.id,subject:lesson.subject,topic:lesson.topic,offset:String(studyBankOffset),limit:"20"});
  const data=await api("/api/study-questions?"+params.toString());if(!renderIsCurrent(token,"study"))return;
  const rows=data.questions||[],letters=["A","B","C","D"],start=data.total?data.offset+1:0,end=data.offset+rows.length;
  const cards=rows.map(function(q,index){return '<article class="review-item"><div class="review-top"><span>'+escapeHtml(q.subject)+' &middot; '+escapeHtml(q.topic)+' &middot; '+escapeHtml(q.sourceName||"Fieldnote original")+'</span><span>Study question '+(data.offset+index+1)+'</span></div><h3 style="font-size:14px;line-height:1.5;margin:12px 0">'+escapeHtml(q.prompt)+'</h3><div class="study-options">'+q.options.map(function(option,optionIndex){return '<div class="study-option '+(optionIndex===q.answerIndex?"correct":"")+'"><strong>'+letters[optionIndex]+'.</strong> '+escapeHtml(option)+(optionIndex===q.answerIndex?'<span class="study-correct-tag">Answer</span>':"")+'</div>'}).join("")+'</div><div class="review-explanation" style="margin-top:10px"><strong>Why:</strong> '+escapeHtml(q.explanation)+'</div>'+(q.sourceUrl?'<a class="study-source" href="'+escapeHtml(q.sourceUrl)+'" target="_blank" rel="noopener noreferrer">Source: '+escapeHtml(q.sourceName||"official release")+' &rarr;</a>':"")+'</article>'}).join("");
  view.innerHTML='<div class="page-head"><div><div class="eyebrow">Study first &middot; '+escapeHtml(exam.label)+'</div><h1>'+escapeHtml(lesson.topic)+' question bank</h1><p>Answers and explanations are visible here. This review does not use up questions from your mock practice.</p></div><button class="button button-white" data-action="back-study">Back to study library</button></div><div class="warning-panel"><strong>'+escapeHtml(String(data.total))+' distinct questions</strong> &middot; Showing '+start+' - '+end+' &middot; use topic practice when you are ready to test yourself.</div><div class="study-question-list">'+(cards||'<div class="empty-state">No study questions are available for this topic yet.</div>')+'</div><div class="study-pagination"><button class="button button-white" data-action="study-previous" '+(data.offset===0?"disabled":"")+'>Previous</button><span>'+start+' - '+end+' of '+data.total+'</span><button class="button button-white" data-action="study-next" '+(end>=data.total?"disabled":"")+'>Next</button><button class="button button-black" data-action="start-topic" data-topic="'+escapeHtml(lesson.topic)+'">Practise this topic</button></div>';
}
function renderLesson(lesson){
  const bank=currentExam().id.startsWith("kerala-si-")?'<button class="button button-white" data-action="open-study-questions" data-topic="'+escapeHtml(lesson.topic)+'" data-subject="'+escapeHtml(lesson.subject)+'">Read questions with answers</button>':"";
  view.innerHTML='<div class="lesson-view"><button class="back-button" data-action="back-study">&larr; Back to study library</button><div class="lesson-hero"><div class="eyebrow">'+escapeHtml(lesson.subject)+' &middot; '+escapeHtml(lesson.time)+'</div><h2>'+escapeHtml(lesson.topic)+'</h2><p>'+escapeHtml(lesson.intro)+'</p></div><article class="lesson-block"><h3>What to remember</h3><ul>'+lesson.points.map(function(point){return '<li>'+escapeHtml(point)+'</li>'}).join("")+'</ul></article><article class="lesson-block"><h3>Worked example</h3><p>Use the concept in a short exam-style situation.</p><div class="example-box">'+escapeHtml(lesson.example)+'</div></article><article class="lesson-block"><h3>Study and practise</h3><p>Your result updates progress in the selected exam and suggested study order.</p><div style="display:flex;gap:7px;flex-wrap:wrap">'+bank+'<button class="button button-black" data-action="start-topic" data-topic="'+escapeHtml(lesson.topic)+'">Start 40-question topic set&nbsp; &rarr;</button></div></article></div>';
}
async function renderProgress(token){
  const exam=currentExam();setCrumb("My progress");await loadCommon();if(!renderIsCurrent(token,"progress"))return;
  const summary=progressCache.summary,topics=lessonsCache.map(function(lesson){const p=performanceFor(lesson.topic,lesson.subject);return{lesson:lesson,progress:p}}).sort(function(a,b){const aa=!a.progress||!a.progress.attempted?-1:a.progress.accuracy,bb=!b.progress||!b.progress.attempted?-1:b.progress.accuracy;return aa-bb});
  const rows=topics.map(function(item){const p=item.progress,accuracy=p&&p.attempted?p.accuracy:null;return '<tr><td>'+escapeHtml(item.lesson.topic)+'</td><td>'+escapeHtml(item.lesson.subject)+'</td><td>'+escapeHtml(accuracy==null?"Not practised":accuracy+"%")+'</td><td>'+escapeHtml(p?p.attempted:0)+'</td><td>'+escapeHtml(topicPriority(item.lesson.topic,item.lesson.subject))+'</td></tr>'}).join("");
  const recent=progressCache.recent.length?progressCache.recent.map(function(attempt){return '<article class="review-item"><div class="review-top"><span>'+escapeHtml(attempt.label)+'</span><time>'+new Date(attempt.createdAt).toLocaleDateString("en-IN")+'</time></div><div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px"><strong style="font-size:15px">'+Number(attempt.scorePercent).toFixed(1)+'%</strong><span style="font-size:8px;color:#777">'+attempt.correct+'/'+attempt.total+' correct &middot; '+attempt.wrong+' wrong &middot; '+attempt.unanswered+' skipped</span></div></article>'}).join(""):'<div class="empty-state"><strong>No saved sessions yet</strong>Complete a set to see your attempt history here.</div>';
  const scoreNote=exam.negativeMark?(exam.id==="ib-acio"?"Wrong answers lose one quarter":"Wrong answers lose one third"):"Practice score only; the Navy SSC process has no standalone written-paper marks";
  view.innerHTML='<div class="page-head"><div><div class="eyebrow">Your own results &middot; '+escapeHtml(exam.label)+'</div><h1>Progress you can act on.</h1><p>Every score below comes from sessions completed in the selected exam. New topics remain unassessed until you practise them.</p></div><button class="button button-white" data-action="delete-account">Delete account</button></div>'+
  '<div class="stat-grid">'+renderStat("Completed sessions",summary.sessions,"Saved on this server","&#9679;")+renderStat("Accuracy",summary.accuracy==null?"&mdash;":summary.accuracy+"%","Correct / attempted","&#10003;")+renderStat("Average net score",summary.averageNet==null?"&mdash;":Number(summary.averageNet).toFixed(1)+"%",scoreNote,"&#8721;")+renderStat("Topics practised",progressCache.topics.length,"Based on your answer history","&#8599;")+'</div>'+
  '<div class="columns"><article class="panel"><div class="panel-heading"><div><div class="panel-title">Topic performance</div><div class="panel-sub">Correct answers per attempted question. Unseen topics are not scored.</div></div></div><div style="overflow:auto"><table class="data-table"><thead><tr><th>Topic</th><th>Subject</th><th>Accuracy</th><th>Questions</th><th>Priority</th></tr></thead><tbody>'+rows+'</tbody></table></div></article><article class="panel"><div class="panel-heading"><div><div class="panel-title">Recent sessions</div><div class="panel-sub">Latest completed '+escapeHtml(exam.label)+' practice</div></div></div>'+recent+'</article></div>'+
  '<div class="footer-note">Account deletion permanently removes this account and its attempts from this server. Exam progress is tracked separately.</div>';
}
async function renderForecast(token){
  const exam=currentExam();setCrumb(exam.forecastTitle);await loadCommon();if(!renderIsCurrent(token,"forecast"))return;
  if(exam.id!=="cds"){
    const groups=[...new Set(exam.outlook.map(function(item){return item.subject}))].map(function(subject){
      const items=exam.outlook.filter(function(item){return item.subject===subject});
      const rows=items.map(function(item){
        const topicMap={"General Studies, including polity and economy":"Indian economy and socio-political issues","OIR and PPDT screening":"OIR verbal intelligence","Psychological tests, group tasks, and interview":"SSB and PPDT process","Naval and maritime awareness":"Indian Navy and maritime awareness"};
        const lesson=lessonsCache.find(function(entry){return entry.topic===(topicMap[item.topic]||item.topic)});
        const action=lesson?'<button class="button button-black" data-action="start-topic" data-topic="'+escapeHtml(lesson.topic)+'">Practise this topic</button>':'<button class="button button-white" data-page="study">Open study library</button>';
        return '<div class="outlook-row"><span class="outlook-rank">&bull;</span><div><div class="outlook-title">'+escapeHtml(item.topic)+'</div><div class="outlook-detail">'+escapeHtml(item.detail)+'</div></div>'+action+'</div>';
      }).join("");
      return '<article class="panel"><div class="panel-heading"><div><div class="panel-title">'+escapeHtml(subject)+'</div><div class="panel-sub">Preparation areas</div></div><span class="signal">'+items.length+' topics</span></div>'+rows+'</article>';
    }).join("");
    const noWritten=exam.id==="navy-ssc"?'<div class="warning-panel"><strong>No written-paper prediction:</strong> the current Navy SSC notice describes degree-based shortlisting, SSB, medical examination, and merit. This page is preparation guidance for selection stages and OIR-style drills.</div>':'';
    view.innerHTML='<div class="page-head"><div><div class="eyebrow">2027 preparation outlook · '+escapeHtml(exam.label)+'</div><h1>Plan revision around useful preparation areas.</h1><p>These focus areas reflect the published scheme and commonly used practice formats. Confirm the next official notice before the 2027 cycle.</p></div><button class="button button-white" data-page="papers">Open official sources&nbsp; &rarr;</button></div>'+noWritten+'<div class="warning-panel"><strong>Selection format:</strong> '+escapeHtml(exam.selectionNote)+'</div><div class="outlook-grid">'+groups+'</div><div class="admin-note">Exact future questions and individual selection outcomes cannot be known. Use this as a study plan, then cover the complete published requirements.</div>';
    return;
  }
  setCrumb("CDS 2027 topic outlook");
  const p=progressCache.patterns;
  const signals=[
    {subject:"English",topic:"Word-meaning formats",volume:"15–29 in recent papers",trend:"Rising format",detail:"A recent paper analysis reports this format in five sittings since CDS I 2024.",practice:"Vocabulary"},
    {subject:"English",topic:"Sentence ordering",volume:"10 per paper",trend:"Stable",detail:"The same analysis reports ten questions in each of ten sittings.",practice:null},
    {subject:"English",topic:"Parts of speech",volume:"At least 10 per paper",trend:"Stable",detail:"Reported in every analysed sitting; it reached 15 questions in CDS II 2025.",practice:"Grammar"},
    {subject:"English",topic:"Comprehension",volume:"0–5 in the latest sample",trend:"Variable",detail:"The analysis reports no passage questions in either 2025 paper and five in CDS I 2026.",practice:"Comprehension"},
    {subject:"General Knowledge",topic:"Current affairs and defence",volume:"About 25 per paper",trend:"High share",detail:"A separate analysis of ten papers from 2022 to 2026 reports this as the largest GK block.",practice:null},
    {subject:"General Knowledge",topic:"History",volume:"About 21 per paper",trend:"High share",detail:"Ancient, medieval, modern, and culture questions all contribute to this block.",practice:"Indian history"},
    {subject:"General Knowledge",topic:"Geography",volume:"About 20 per paper",trend:"High share",detail:"Recent papers include physical and Indian geography, resources, and environment.",practice:"Indian geography"},
    {subject:"General Knowledge",topic:"School-level science",volume:"About 28 per paper combined",trend:"Steady",detail:"The GK analysis reports roughly 9–10 questions each from Physics, Chemistry, and Biology.",practice:"General science"},
    {subject:"General Knowledge",topic:"Polity and economy",volume:"About 11 each",trend:"Moderate",detail:"These averages are lower than history, geography, and current affairs in the cited sample.",practice:"Indian polity"},
    {subject:"Mathematics",topic:"Trigonometry",volume:"About 12–13 per paper",trend:"Steady",detail:"A 12-sitting analysis reports a tight range, plus about two Heights and Distances questions per paper.",practice:null},
    {subject:"Mathematics",topic:"Number system",volume:"About 18 in the last four",trend:"Rising",detail:"The same analysis reports a recent rise from roughly 13 questions before CDS II 2024.",practice:"Arithmetic"},
    {subject:"Mathematics",topic:"Mensuration",volume:"About 12 in recent papers",trend:"Falling",detail:"The reported average has moved down from about 16 questions in the earlier sample.",practice:null}
  ];
  const renderSignal=function(x){return '<div class="outlook-row"><span class="outlook-rank">↗</span><div><div class="outlook-title">'+escapeHtml(x.topic)+' <span class="subject-label">· '+escapeHtml(displaySubject(x.subject))+'</span></div><div class="outlook-detail">'+escapeHtml(x.detail)+'</div>'+(x.practice?'<div class="outlook-detail">Fieldnote practice topic: '+escapeHtml(x.practice)+'</div>':'<div class="outlook-detail">Use the official paper link for a full practice set in this area.</div>')+'</div><span class="confidence">'+escapeHtml(x.volume)+'</span><div style="grid-column:2/4;margin-top:4px">'+(x.practice?'<button class="button button-black" data-action="start-topic" data-topic="'+escapeHtml(x.practice)+'">Practise this topic</button>':'<button class="button button-white" data-page="papers">Open paper sources</button>')+'</div></div>'};
  const groups=["English","General Knowledge","Mathematics"].map(function(subject){const rows=signals.filter(function(x){return x.subject===subject});return '<article class="panel"><div class="panel-heading"><div><div class="panel-title">'+escapeHtml(displaySubject(subject))+'</div><div class="panel-sub">Recent topic evidence</div></div><span class="signal">'+rows.length+' signals</span></div>'+rows.map(renderSignal).join("")+'</article>'}).join("");
  const local=p.ready?'<div class="focus-list">'+p.topics.slice(0,8).map(function(t){return '<div class="focus-item"><span class="focus-icon">'+iconFor(t.topic)+'</span><div><div class="focus-name">'+escapeHtml(t.topic)+'</div><div class="focus-meta">'+escapeHtml(t.subject)+' · in '+t.paperCount+' of '+t.papersSeen+' subject papers</div></div><span class="priority">'+escapeHtml(t.confidence)+'</span></div>'}).join("")+'</div><div class="admin-note">Local indexed sample: '+p.papers+' cleared paper sessions across '+p.years+' years. These frequencies are separate from the external analysis above.</div>':'<div class="empty-state"><strong>Student-specific local pattern model is not indexed yet</strong>The topic signals above are available now from linked independent analyses. This installation can calculate its own historical frequencies after permission-cleared paper metadata is imported.</div>';
  view.innerHTML='<div class="page-head"><div><div class="eyebrow">Expected topic coverage · CDS 2027</div><h1>Plan revision around recurring areas.</h1><p>These are topic-level signals from independent past-paper analyses, not predictions of exact questions or an official UPSC weightage.</p></div><button class="button button-white" data-page="papers">Open source papers&nbsp; ↗</button></div>'+  '<div class="warning-panel"><strong>How to use this:</strong> Secure the recurring syllabus areas first, then revise the full syllabus. Topic totals vary by paper and by how analysts classify questions.</div>'+  '<div class="outlook-grid">'+groups+'</div>'+  '<section class="panel" style="margin-top:14px"><div class="panel-heading"><div><div class="panel-title">Fieldnote history model</div><div class="panel-sub">Built only from questions with recorded reuse rights</div></div><span class="signal">'+(p.ready?p.papers+' papers':'Awaiting archive')+'</span></div>'+local+'</section>'+  '<div class="panel" style="margin-top:14px"><div class="panel-title">Sources and method</div><p style="font-size:9px;color:#666;line-height:1.7">English and Mathematics signals are summarized from an independent analysis of 12 sittings from CDS II 2020 through CDS I 2026. General Knowledge averages are from an independent count of ten official papers from CDS I 2022 through CDS II 2026; its authors report that 1,166 of 1,200 questions could be classified and that topic labels are approximate. UPSC does not publish these topic weights. The 2027 paper can differ.</p><p style="font-size:9px;line-height:1.6"><a href="/cds-topic-analysis" target="_blank" rel="noopener noreferrer">Read the public CDS topic-pattern analysis ?</a></p><div class="source-cards"><a class="source-card" href="https://cdsexamanalysis.vercel.app/" target="_blank" rel="noopener noreferrer"><strong>English and Mathematics paper analysis</strong><p>12 sittings · topic trends · sample notes</p><span>Open analysis ↗</span></a><a class="source-card" href="https://defencedirecteducation.com/2026/11/17/cds-gk-topic-wise-weightage/" target="_blank" rel="noopener noreferrer"><strong>General Knowledge weightage analysis</strong><p>Ten official papers · approximate topic counts</p><span>Open analysis ↗</span></a></div><div class="admin-note">Exact future questions cannot be known. Use this outlook to prioritize revision, then practise the full syllabus and check official UPSC papers.</div></div>';
}
async function renderPapers(){
  const exam=currentExam();setCrumb("Paper sources");await loadCommon();
  const data=await api("/api/papers?examId="+encodeURIComponent(exam.id));
  const sources=data.sources||[];
  const selection='<div class="warning-panel"><strong>Selection format:</strong> '+escapeHtml(data.selectionNote)+'</div>';
  const how=exam.id==="navy-ssc"?'<div class="section-row"><h2>How to prepare with these sources</h2></div><div class="columns"><article class="panel"><div class="panel-title">1. Follow your entry notice</div><p style="font-size:9px;color:#666;line-height:1.7">Read the current branch advertisement and call-up instructions. Shortlisting and SSB steps may vary by entry.</p></article><article class="panel"><div class="panel-title">2. Practise SSB task skills</div><p style="font-size:9px;color:#666;line-height:1.7">Use the OIR and SSB references to understand task formats. Fieldnote does not claim these drills are official past questions or a written-paper score.</p></article></div>':'<div class="section-row"><h2>How to use the sources</h2></div><div class="columns"><article class="panel"><div class="panel-title">1. Review the official scheme</div><p style="font-size:9px;color:#666;line-height:1.7">Use the latest notice for sections, timing, eligibility, and selection stages. The 2027 scheme may change.</p></article><article class="panel"><div class="panel-title">2. Treat recalled questions carefully</div><p style="font-size:9px;color:#666;line-height:1.7">Memory-based papers are reconstructed by candidates or coaching providers; they are not official releases. Verify answers and current facts from primary sources.</p></article></div>';
  view.innerHTML='<div class="page-head"><div><div class="eyebrow">Official notices and independent references</div><h1>Study from trusted sources.</h1><p>'+escapeHtml(data.sourceNote)+'</p></div><button class="button button-black" data-page="forecast">See preparation outlook&nbsp; &rarr;</button></div>'+selection+
  '<div class="warning-panel"><strong>In-app question bank:</strong> '+escapeHtml(exam.practiceNote)+'</div>'+
  '<section class="panel"><div class="panel-heading"><div><div class="panel-title">Paper and analysis links</div><div class="panel-sub">External resources open in a new tab</div></div><span class="signal">'+sources.length+' sources</span></div><div class="source-cards">'+sources.map(function(item){return '<a class="source-card" href="'+escapeHtml(item.url)+'" target="_blank" rel="noopener noreferrer"><strong>'+escapeHtml(item.name)+'</strong><p>'+escapeHtml(item.description)+'</p><span>Open source&nbsp; &rarr;</span></a>'}).join('')+'</div></section>'+how+
  '<div class="footer-note">Future exam questions cannot be predicted exactly. Confirm all dates, eligibility, and selection requirements in the next official notice.</div>';
}
function renderQuiz(){
  if(!quiz)return;
  targetSelect.disabled=true;examSelect.disabled=true;
  const exam=currentExam(),q=quiz.questions[quiz.index],left=quiz.remaining,mm=String(Math.floor(left/60)).padStart(2,"0"),ss=String(left%60).padStart(2,"0"),letters=["A","B","C","D"];
  const scoring=quiz.mode==="common"?"Common Test practice score: correct answers count; no negative marking.":exam.id==="navy-ssc"?"Practice drill only; there is no Navy SSC written-paper score.":"Correct: +1 &middot; Incorrect: &minus;"+(exam.negativeMark===0.25?"1/4":"1/3")+" &middot; Unanswered: 0";
  const map=quiz.questions.map(function(item,i){return '<button class="question-num '+(quiz.answers[i]!=null?"answered ":"")+(quiz.index===i?"current ":"")+(quiz.flags[i]?"flagged":"")+'" data-question="'+i+'" aria-label="Question '+(i+1)+'">'+(i+1)+'</button>'}).join("");
  view.innerHTML='<div class="page-head"><div><div class="eyebrow">'+escapeHtml(quiz.label)+'</div><h1>Take your time. Check your reasoning.</h1><p>'+scoring+'</p></div><button class="button button-white" data-action="quit-quiz">Exit session</button></div><div class="quiz-layout"><article class="quiz-card" data-current-question="'+escapeHtml(q.id)+'"><div class="quiz-head"><div class="quiz-meta"><strong>'+escapeHtml(q.subject)+' &middot; '+escapeHtml(q.topic)+'</strong>Question '+(quiz.index+1)+' of '+quiz.questions.length+' &middot; '+escapeHtml(q.sourceName)+'</div><div class="timer '+(left<60?"warning":"")+'" id="timer">&#9686; &nbsp;'+mm+':'+ss+'</div></div>'+(q.passage?'<section class="reading-passage"><div class="eyebrow">Read the passage</div><p>'+escapeHtml(q.passage)+'</p></section>':'')+'<div class="question-meta">'+escapeHtml(q.concept||q.topic)+' &middot; '+escapeHtml(q.difficulty||"Core")+'</div><h2 class="question-text">'+escapeHtml(q.prompt)+'</h2><div class="options">'+q.options.map(function(option,i){return '<button class="option '+(quiz.answers[quiz.index]===i?"selected":"")+'" data-answer="'+i+'"><span class="option-key">'+letters[i]+'</span><span>'+escapeHtml(option)+'</span></button>'}).join("")+'</div><div class="quiz-controls"><button class="button button-white" data-action="previous" '+(quiz.index===0?"disabled":"")+'>&larr; Previous</button><div class="control-group"><button class="button button-white" data-action="flag">'+(quiz.flags[quiz.index]?"Unmark review":"Mark for review")+'</button><button class="button button-black" data-action="next">'+(quiz.index===quiz.questions.length-1?"Review & submit":"Next question &rarr;")+'</button></div></div></article><aside class="quiz-nav"><h3>Question navigator</h3><p>Select a question or mark it to return before submitting.</p><div class="question-map">'+map+'</div><div class="legend"><span><i></i>Answered</span><span><i class="current"></i>Current</span><span><i class="flagged"></i>Review</span></div><button class="button button-black" style="width:100%;margin-top:14px" data-action="submit-quiz">Submit session</button></aside></div>';
}
async function renderDailyGK(token){
  setCrumb("Daily GK");
  const data=await api("/api/daily-gk?examId="+encodeURIComponent(currentExam().id));
  if(!renderIsCurrent(token,"daily"))return;
  if(!data.date){view.innerHTML='<div class="empty-state"><strong>No Daily GK set is available yet</strong>A reviewed question batch will appear here when it is published.</div>';return}
  const date=new Date(data.date+"T12:00:00");
  const formatted=new Intl.DateTimeFormat("en-IN",{weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(date);
  const today=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata"}).format(new Date());
  const freshness=data.date===today?"Updated today":"Latest available set";
  const sourceCards=(data.sources||[]).map(function(source){return '<a class="source-card" href="'+escapeHtml(source.url)+'" target="_blank" rel="noopener noreferrer"><strong>'+escapeHtml(source.name)+'</strong><p>Open the source used to write this batch and verify the underlying update.</p><span>Open source&nbsp; ↗</span></a>'}).join("");
  view.innerHTML='<div class="page-head"><div><div class="eyebrow">Current affairs · General Knowledge</div><h1>Daily GK, ready to practise.</h1><p>A dated set of original questions with explanations and links to the source material.</p></div><span class="signal">'+escapeHtml(freshness)+'</span></div>'+
    '<section class="hero daily-hero"><div class="hero-copy"><div class="eyebrow">'+escapeHtml(formatted)+'</div><h2>Read today’s news. Recall it tomorrow.</h2><p>'+data.questionCount+' questions · '+data.unseenCount+' new to your account · source-linked explanations</p><div class="hero-actions"><button class="button button-white" data-action="start-daily" data-date="'+escapeHtml(data.date)+'" '+(data.unseenCount===0?'disabled':'')+'>Start Daily GK&nbsp; ↗</button><button class="button button-dark-outline" data-page="progress">View progress</button></div></div><div class="hero-art"><div class="readiness"><div class="readiness-core"><div class="readiness-value">GK</div><div class="readiness-caption">daily practice</div></div></div></div></section>'+
    (data.date===today?'':'<div class="warning-panel"><strong>No newer daily batch has been published yet.</strong> This date is the latest reviewed update in the app.</div>')+
    '<div class="columns daily-columns"><article class="panel"><div class="panel-heading"><div><div class="panel-title">A short current affairs session</div><div class="panel-sub">Answer first, then review the explanation and source.</div></div><span class="signal">'+(data.unseenCount===0?'Completed':data.questionCount+' questions')+'</span></div><p class="daily-guidance">Daily GK questions are original Fieldnote practice based on linked public sources. The date tells you exactly which news batch they cover.</p></article><article class="panel"><div class="panel-title">How updates work</div><p class="daily-guidance">New daily sets are added as reviewed question batches. Each set carries its own date, source links, and answer explanations.</p></article></div>'+
    '<div class="section-row"><h2>Sources for this update</h2><span>'+data.sources.length+' source'+(data.sources.length===1?'':'s')+'</span></div><div class="source-grid">'+(sourceCards||'<div class="empty-state">No source links were saved for this batch.</div>')+'</div>'+
    '<div class="footer-note">Daily updates are published after the source facts and answers are reviewed. They do not predict exact CDS questions.</div>';
}
async function startSession(mode,topic,dailyDate,commonMode){
  try{
    const exam=currentExam();
    const countRequested=commonMode?40:dailyDate||topic?40:exam.mixedCount;
    const params=new URLSearchParams({examId:exam.id,count:String(countRequested)});
    if(exam.targetAcademies)params.set("target",user.target);
    if(dailyDate)params.set("dailyDate",dailyDate);else if(topic)params.set("topic",topic);
    if(commonMode)params.set("common","1");
    const query="/api/questions?"+params.toString();
    const data=await api(query);
    const questions=data.questions||[];
    const count=questions.length;
    if(count===0){showToast("You have completed all fresh questions available in this set. Choose another topic or review the study notes.");return}
    const sessionMode=dailyDate?"daily":commonMode?"common":topic?"topic":"mixed";
    quiz={examId:exam.id,questions:questions,answers:Array(count).fill(null),flags:Array(count).fill(false),index:0,remaining:count*exam.timePerQuestionSeconds,mode:sessionMode,label:dailyDate?"Daily GK · "+dailyDate+" · "+count+" fresh questions":commonMode?"Common Test · "+count+" fresh shared-topic questions":topic?topic+" · "+count+" fresh questions":exam.shortName+" mixed practice · "+count+" fresh questions"};
    page="quiz";trackPage("quiz");lessonDetail=null;startTimer();renderQuiz();setCrumb("Practice session");
  }catch(error){showToast(error.message)}
}
function stopTimer(){if(timer){clearInterval(timer);timer=null}}
function startTimer(){
  stopTimer();
  timer=setInterval(function(){
    if(!quiz)return;
    quiz.remaining--;
    if(quiz.remaining<=0){quiz.remaining=0;stopTimer();submitQuiz(true);return}
    const el=document.getElementById("timer");
    if(el){el.textContent="◷  "+String(Math.floor(quiz.remaining/60)).padStart(2,"0")+":"+String(quiz.remaining%60).padStart(2,"0");el.classList.toggle("warning",quiz.remaining<60)}
  },1000);
}
async function submitQuiz(auto){
  if(!quiz)return;
  stopTimer();
  const payload={examId:user.examId,questionIds:quiz.questions.map(function(q){return q.id}),answers:{},mode:quiz.mode,label:quiz.label};
  quiz.answers.forEach(function(answer,i){payload.answers[quiz.questions[i].id]=answer});
  try{
    const result=await api("/api/attempts",{method:"POST",body:payload});
    invalidatePracticeCache(quiz.examId);lastResult=result;quiz=null;page="result";trackPage("result");await renderResult();if(auto)showToast("Time is up. Your answers have been submitted.");
  }catch(error){startTimer();showToast("Your answers were not saved: "+error.message)}
}
async function renderResult(){
  targetSelect.disabled=false;examSelect.disabled=false;
  setCrumb("Session results");
  if(!lastResult){page="overview";return renderPage()}
  const a=lastResult.attempt;
  const exam=currentExam(),scoreTitle=a.mode==="common"?"Common practice score · no negative marking":exam.id==="navy-ssc"?"Practice score · not an official written-paper mark":"Net score";
  view.innerHTML='<div class="page-head"><div><div class="eyebrow">Session saved to your account</div><h1>Review is where progress sticks.</h1><p>Read the explanations, then choose one topic to revisit.</p></div><button class="button button-white" data-page="progress">View progress</button></div><section class="result-hero"><div><div class="eyebrow" style="color:#aaa">'+escapeHtml(a.label)+'</div><h2>'+scoreTitle+'</h2><p>'+a.correct+' correct · '+a.wrong+' incorrect · '+a.unanswered+' unanswered</p></div><div class="result-score">'+Number(a.scorePercent).toFixed(1)+'<small> / 100</small></div></section><div class="result-stats"><div class="result-stat"><span>Correct</span><strong>'+a.correct+'</strong></div><div class="result-stat"><span>Incorrect</span><strong>'+a.wrong+'</strong></div><div class="result-stat"><span>Unanswered</span><strong>'+a.unanswered+'</strong></div><div class="result-stat"><span>Accuracy</span><strong>'+Math.round(a.correct/Math.max(1,a.correct+a.wrong)*100)+'%</strong></div></div><article class="panel"><div class="panel-heading"><div><div class="panel-title">Answer review</div><div class="panel-sub">Your selected answer, correct option, and explanation</div></div></div>'+lastResult.questions.map(function(q,i){const selected=q.selectedIndex,letters=["A","B","C","D"];return '<article class="review-item"><div class="review-top"><span>'+escapeHtml(q.subject)+' · '+escapeHtml(q.topic)+' · '+escapeHtml(q.sourceName)+'</span><span>'+(q.isCorrect?"Correct":selected==null?"Skipped":"Review")+'</span></div><h4>'+(i+1)+'. '+escapeHtml(q.prompt)+'</h4><div class="review-answer correct">Correct answer: '+letters[q.correctAnswerIndex]+'. '+escapeHtml(q.answerText)+'</div><div class="review-answer">Your answer: '+(selected==null?"Not answered":letters[selected]+". "+escapeHtml(q.options[selected]))+'</div><div class="review-explanation">'+escapeHtml(q.explanation)+'</div></article>'}).join("")+'</article><div class="section-row"><h2>Next step</h2></div><div class="action-grid"><article class="action-card" data-action="start-mixed"><div class="action-icon">↻</div><div class="action-title">Take another mixed set</div><div class="action-desc">Build timing and practice with a new question order.</div><div class="action-link">Practice again →</div></article><article class="action-card" data-page="progress"><div class="action-icon">↗</div><div class="action-title">See your topic performance</div><div class="action-desc">Find the next topic that needs more attention.</div><div class="action-link">Open progress →</div></article><article class="action-card" data-page="study"><div class="action-icon">▤</div><div class="action-title">Review the study notes</div><div class="action-desc">Revisit the concept behind a missed answer.</div><div class="action-link">Open library →</div></article></div>';
}
async function renderPage(){
  if(!user){showAuth();return}
  const token=++renderGeneration,route=page;
  showPageLoading(route);
  appShell.hidden=false;authScreen.classList.add("hidden");
  try{
    if(!examsCache){if(!examsLoad)examsLoad=api("/api/exams").then(function(data){examsCache=data.exams}).finally(function(){examsLoad=null});await examsLoad}
    if(!renderIsCurrent(token,route))return;
    targetSelect.disabled=route==="quiz";examSelect.disabled=route==="quiz";updateAccountUI();
    if(route==="overview")await renderOverview(token);
    else if(route==="daily")await renderDailyGK(token);
    else if(route==="practice")await renderPractice(token);
    else if(route==="common")await renderCommon(token);
    else if(route==="ssb")await renderSsb();
    else if(route==="study")await renderStudy(token);
    else if(route==="progress")await renderProgress(token);
    else if(route==="forecast")await renderForecast(token);
    else if(route==="papers")await renderPapers();
    else if(route==="quiz")renderQuiz();
    else if(route==="result")await renderResult();
    if(!renderIsCurrent(token,route))return;
    document.querySelectorAll(".nav button").forEach(function(button){button.classList.toggle("active",button.dataset.page===page)});
  }catch(error){if(!renderIsCurrent(token,route))return;if(error.status===401){user=null;progressCache=null;lessonsCache=[];invalidatePracticeCache();showAuth()}else{view.innerHTML='<div class="empty-state"><strong>Something went wrong</strong>'+escapeHtml(error.message)+'<div style="margin-top:10px"><button class="button button-white" data-action="retry">Try again</button></div></div>'}}
}
function navigate(next){
  if(quiz&&next!=="quiz"&&!confirm("Leave this session? Current answers will be lost."))return;
  if(quiz&&next!=="quiz"){stopTimer();quiz=null}
  if(next!=="ssb"&&ssbTimer){clearInterval(ssbTimer);ssbTimer=null;ssbPhase="idle"}
  if(next===page)return;
  lessonDetail=null;if(next!=="study"){studyBankTopic=null;studyBankSubject=null;studyBankOffset=0}page=next;trackPage(next);renderPage();
}
document.addEventListener("click",async function(event){
  const nav=event.target.closest("[data-page]");
  if(nav){event.preventDefault();navigate(nav.dataset.page);return}
  const subject=event.target.closest("[data-subject]:not([data-action])");
  if(subject){activeSubject=subject.dataset.subject;await renderPage();return}
  const answer=event.target.closest("[data-answer]");
  if(answer&&quiz){quiz.answers[quiz.index]=Number(answer.dataset.answer);renderQuiz();return}
  const question=event.target.closest("[data-question]");
  if(question&&quiz){quiz.index=Number(question.dataset.question);renderQuiz();return}
  const action=event.target.closest("[data-action]");
  if(!action)return;
  const topic=action.dataset.topic;
  switch(action.dataset.action){
    case"toggle-auth":authMode=authMode==="login"?"register":"login";showAuth();break;
    case"start-mixed":await startSession("mixed");break;
    case"start-topic":studyBankTopic=null;studyBankSubject=null;await startSession("topic",topic);break;
    case"start-common":await startSession("common",null,null,true);break;
    case"start-common-topic":await startSession("common",topic,null,true);break;
    case"start-daily":await startSession("daily",null,action.dataset.date);break;
    case"ssb-observe":runSsbTimer("observe");break;
    case"ssb-write":runSsbTimer("write");break;
    case"ssb-next-scene":if((document.getElementById("ppdtStory")?.value||"").trim()&&!confirm("Move to a new picture and clear this story?"))break;clearInterval(ssbTimer);ssbTimer=null;ssbPhase="idle";ssbRemaining=0;ppdtIndex=(ppdtIndex+1)%PPDT_SCENES.length;await renderSsb();break;
    case"open-study-questions":studyBankTopic=topic;studyBankSubject=action.dataset.subject;studyBankOffset=0;lessonDetail=null;page="study";await renderPage();break;
    case"study-previous":studyBankOffset=Math.max(0,studyBankOffset-20);await renderPage();break;
    case"study-next":studyBankOffset+=20;await renderPage();break;
    case"open-lesson":studyBankTopic=null;studyBankSubject=null;lessonDetail=lessonsCache.find(function(l){return l.topic===topic})||null;page="study";await renderPage();break;
    case"back-study":lessonDetail=null;studyBankTopic=null;studyBankSubject=null;studyBankOffset=0;page="study";await renderPage();break;
    case"previous":if(quiz&&quiz.index>0){quiz.index--;renderQuiz()}break;
    case"next":if(quiz&&quiz.index<quiz.questions.length-1){quiz.index++;renderQuiz()}else if(quiz&&confirm("Submit this session now?"))await submitQuiz(false);break;
    case"flag":if(quiz){quiz.flags[quiz.index]=!quiz.flags[quiz.index];renderQuiz()}break;
    case"submit-quiz":if(quiz&&confirm("Submit now? Unanswered questions receive no penalty."))await submitQuiz(false);break;
    case"quit-quiz":if(quiz&&confirm("Exit this session? Current answers will be lost.")){stopTimer();quiz=null;page="practice";await renderPage()}break;
    case"logout":if(confirm("Sign out of Fieldnote?")){await api("/api/auth/logout",{method:"POST",body:{}});user=null;progressCache=null;lessonsCache=[];invalidatePracticeCache();showAuth()}break;
    case"retry":showPageLoading(page,"Retrying "+page+"…");await renderPage();break;
    case"delete-account":if(confirm("Permanently delete this account and all saved attempts? This cannot be undone.")){await api("/api/account",{method:"DELETE"});user=null;progressCache=null;lessonsCache=[];invalidatePracticeCache();showAuth();showToast("Account and study history deleted.")}break;
  }
});
document.addEventListener("keydown",function(event){
  if(!quiz||page!=="quiz"||event.target.matches("input,textarea,select"))return;
  if(event.key==="ArrowRight"&&quiz.index<quiz.questions.length-1){quiz.index++;renderQuiz()}
  else if(event.key==="ArrowLeft"&&quiz.index>0){quiz.index--;renderQuiz()}
  else if(["1","2","3","4"].includes(event.key)){quiz.answers[quiz.index]=Number(event.key)-1;renderQuiz()}
});
targetSelect.addEventListener("change",async function(){
  const old=user.target,target=targetSelect.value;
  const token=++renderGeneration;targetSelect.disabled=true;showPageLoading(page,"Updating your target…");
  try{const result=await api("/api/me",{method:"PATCH",body:{target:target}});user=result.user;activeSubject="All";lessonsCache=[];invalidatePracticeCache(user.examId);await renderPage();showToast("Target updated.")}
  catch(error){targetSelect.value=old;showToast(error.message);if(token===renderGeneration)await renderPage()}
  finally{targetSelect.disabled=page==="quiz"}
});
examSelect.addEventListener("change",async function(){
  const old=user.examId,examId=examSelect.value;
  const token=++renderGeneration,exam=(examsCache||[]).find(function(item){return item.id===examId});examSelect.disabled=true;showPageLoading("overview","Switching to "+(exam?exam.label:"your exam")+"…");
  try{const result=await api("/api/me",{method:"PATCH",body:{examId:examId}});user=result.user;activeSubject="All";lessonDetail=null;studyBankTopic=null;studyBankSubject=null;studyBankOffset=0;progressCache=null;lessonsCache=[];page="overview";trackPage("overview");await renderPage();showToast("Exam workspace updated.")}
  catch(error){examSelect.value=old;showToast(error.message);if(token===renderGeneration)await renderPage()}
  finally{examSelect.disabled=page==="quiz"}
});
async function boot(){
  trackPage("overview");
  try{const result=await api("/api/me");user=result.user;page="overview";await renderPage()}
  catch(error){authMode="login";showAuth()}
}
boot();
})();
