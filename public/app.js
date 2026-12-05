"use strict";
(function(){
const authScreen=document.getElementById("authScreen");
const appShell=document.getElementById("appShell");
const view=document.getElementById("view");
const toast=document.getElementById("toast");
const targetSelect=document.getElementById("targetSelect");
let user=null,page="overview",authMode="login",activeSubject="All",lessonDetail=null,quiz=null,timer=null,lastResult=null,progressCache=null,lessonsCache=[];
const PAPER_URL="https://www.upsc.gov.in/exam-documents/question-papers/";
const KEY_URL="https://www.upsc.gov.in/exam-documents/answer-key/";

function escapeHtml(value){return String(value==null?"":value).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function showToast(message){toast.textContent=message;toast.classList.add("show");clearTimeout(showToast.timer);showToast.timer=setTimeout(function(){toast.classList.remove("show")},2500)}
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
function trackPage(route){fetch("/api/analytics/visit",{method:"POST",headers:{"Content-Type":"application/json"},credentials:"same-origin",keepalive:true,body:JSON.stringify({route:"app:"+route})}).catch(function(){})}
function updateAccountUI(){
  const initial=(user.displayName||user.username||"S").trim().charAt(0).toUpperCase();
  document.getElementById("accountName").textContent=user.displayName||user.username;
  document.getElementById("accountHandle").textContent="@"+user.username;
  document.getElementById("avatar").textContent=initial;
  document.getElementById("topAvatar").textContent=initial;
  targetSelect.value=user.target;
}
function showAuth(){
  appShell.hidden=true;authScreen.classList.remove("hidden");
  const register=authMode==="register";
  authScreen.innerHTML='<section class="auth-intro"><div class="auth-brand"><span class="auth-brand-mark">F</span><strong>FIELDNOTE&nbsp; / &nbsp;CDS STUDY</strong></div><div class="auth-message"><div class="eyebrow">Prepare with purpose</div><h1>A clearer path to your CDS goal.</h1><p>Practice by topic, learn from each answer, and use your own progress to decide what to study next.</p></div><div class="auth-bottom">Independent preparation companion · No exam outcome is guaranteed.</div></section><section class="auth-card-wrap"><div class="auth-card"><div class="eyebrow">Student workspace</div><h2>'+(register?"Create your account":"Welcome back")+'</h2><p>'+(register?"Your practice history will be saved to your account.":"Sign in to continue your study plan.")+'</p><div id="authError" class="auth-error" hidden></div><form id="authForm" autocomplete="on">'+(register?'<div class="form-field"><label for="displayName">Your name</label><input id="displayName" name="displayName" autocomplete="name" minlength="2" maxlength="50" required></div>':'')+'<div class="form-field"><label for="username">Username</label><input id="username" name="username" autocomplete="username" minlength="3" maxlength="24" pattern="[A-Za-z0-9_.-]+" required></div><div class="form-field"><label for="password">Password</label><input id="password" name="password" type="password" autocomplete="'+(register?"new-password":"current-password")+'" minlength="'+(register?"12":"1")+'" maxlength="128" required></div>'+(register?'<div class="form-hint">Use 12 or more characters. Your password is hashed before storage.</div>':'')+'<button class="button button-black" style="width:100%;margin-top:12px" type="submit">'+(register?"Create account":"Sign in")+'</button></form><p style="margin:14px 0 0"> '+(register?"Already have an account?":"New to Fieldnote?")+' <button class="auth-switch" data-action="toggle-auth">'+(register?"Sign in":"Create an account")+'</button></p><div class="auth-legal">Your account and study history are stored by this app. Choose a unique password. Public hosting should use HTTPS and provide a privacy contact.</div></div></section>';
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
    user=response.user;authScreen.innerHTML="";appShell.hidden=false;authScreen.classList.add("hidden");updateAccountUI();page="overview";await renderPage();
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
async function loadCommon(){
  const result=await Promise.all([api("/api/progress"),api("/api/lessons")]);
  progressCache=result[0];lessonsCache=result[1].lessons;
}
function renderStat(label,value,foot,symbol){
  return '<article class="stat-card"><div class="stat-top"><span>'+label+'</span><span class="stat-symbol">'+symbol+'</span></div><div class="stat-value">'+value+'</div><div class="stat-foot">'+foot+'</div></article>';
}
function topicCard(lesson,showButton){
  const practice=performanceFor(lesson.topic,lesson.subject);
  const width=practice?practice.accuracy:0;
  return '<article class="topic-card" data-topic-card="'+escapeHtml(lesson.topic)+'"><div class="topic-card-top"><span class="subject-label">'+escapeHtml(displaySubject(lesson.subject))+'</span><span class="signal">'+escapeHtml(topicPriority(lesson.topic,lesson.subject))+'</span></div><h3>'+escapeHtml(lesson.topic)+'</h3><p>'+escapeHtml(lesson.intro)+'</p><div class="topic-bottom"><span>'+escapeHtml(topicAccuracyLabel(lesson.topic,lesson.subject))+'</span><span>'+escapeHtml((lesson.questionCount||0)+" total · 40 per set")+'</span></div><div class="mini-progress"><i style="width:'+width+'%"></i></div><div style="display:flex;gap:6px;margin-top:11px"><button class="button button-white" data-action="open-lesson" data-topic="'+escapeHtml(lesson.topic)+'">Study</button><button class="button button-black" data-action="start-topic" data-topic="'+escapeHtml(lesson.topic)+'">Practise</button></div></article>';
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
async function renderOverview(){
  setCrumb("Overview");
  await loadCommon();
  const s=progressCache.summary;
  const recs=getRecommendations();
  const trend=progressCache.trend;
  const bars=trend.length?trend.map(function(item,i){const height=Math.max(2,Math.min(100,item.scorePercent));const day=new Intl.DateTimeFormat("en-IN",{weekday:"short"}).format(new Date(item.createdAt));return '<div class="chart-column"><div class="chart-bar '+(i===trend.length-1?"latest":"")+'" style="height:'+height+'%"></div><span class="chart-day">'+escapeHtml(day)+'</span></div>'}).join(""):'';
  const patterns=progressCache.patterns;
  const patternBox=patterns.ready?'<div class="focus-list">'+patterns.topics.slice(0,4).map(function(t){return '<div class="focus-item"><span class="focus-icon">'+iconFor(t.topic)+'</span><div><div class="focus-name">'+escapeHtml(t.topic)+'</div><div class="focus-meta">'+escapeHtml(t.subject)+' · appeared in '+t.paperCount+' of '+t.papersSeen+' subject papers</div></div><span class="priority">'+t.confidence+' signal</span></div>'}).join("")+'</div><div class="admin-note">This is a topic-frequency signal from the indexed, rights-cleared archive, not a prediction of exact questions.</div>':'<div class="empty-state"><strong>Topic outlook is not ready yet</strong>No cleared, year-tagged paper set is indexed. Start with the syllabus and your practice results; connect a licensed archive to unlock historical frequency analysis.</div><div style="text-align:center"><button class="button button-white" data-page="papers">Open study sources</button></div>';
  const readiness=s.sessions?Math.max(0,Math.min(99,Math.round((s.accuracy*0.55)+(Math.max(0,s.averageNet)*0.45)))):"—";
  view.innerHTML='<div class="page-head"><div><div class="eyebrow">Your preparation workspace</div><h1>Welcome, '+escapeHtml(user.displayName||user.username)+'.</h1><p>Study with focus. Use every attempt to decide the next step.</p></div><div class="date-label">'+new Intl.DateTimeFormat("en-IN",{weekday:"long",month:"long",day:"numeric"}).format(new Date())+'</div></div>'+
  '<section class="hero"><div class="hero-copy"><div class="eyebrow">One useful session at a time</div><h2>Build your CDS readiness with deliberate practice.</h2><p>Choose a 40-question topic session or a mixed practice set. New questions are selected first, and completed questions are saved to your account.</p><div class="hero-actions"><button class="button button-white" data-action="start-mixed">Start 40-question practice&nbsp; ↗</button><button class="button button-dark-outline" data-page="daily">Open Daily GK</button><button class="button button-dark-outline" data-page="study">Open study library</button></div></div><div class="hero-art"><div class="readiness"><div class="readiness-core"><div class="readiness-value">'+readiness+'</div><div class="readiness-caption">'+(s.sessions?"readiness index":"start here")+'</div></div></div></div></section>'+
  '<div class="stat-grid">'+renderStat("Completed sessions",s.sessions,"Saved to your account","◉")+renderStat("Question accuracy",s.accuracy==null?"—":s.accuracy+"%","Correct / attempted questions","✓")+renderStat("Average net score",s.averageNet==null?"—":Number(s.averageNet).toFixed(1)+"%","Includes one-third penalty","∑")+renderStat("Topics practised",progressCache.topics.length,"From your submitted answers","↗")+'</div>'+
  '<div class="columns"><article class="panel"><div class="panel-heading"><div><div class="panel-title">Recent practice</div><div class="panel-sub">Scores from completed sessions</div></div><button class="text-button" data-page="progress">Progress details →</button></div>'+(trend.length?'<div class="chart">'+bars+'</div><div class="chart-caption"><span>Latest '+trend.length+' sessions</span><span>Net score trend</span></div>':'<div class="empty-state"><strong>No sessions completed</strong>Your real scores will appear after your first practice set.</div>')+'</article><article class="panel"><div class="panel-heading"><div><div class="panel-title">Your next topics</div><div class="panel-sub">Sorted by your results; untouched topics are not scored</div></div><button class="text-button" data-page="study">Study plan →</button></div>'+(recs.length?'<div class="focus-list">'+recs.map(function(l){const p=performanceFor(l.topic,l.subject);return '<div class="focus-item"><span class="focus-icon">'+iconFor(l.topic)+'</span><div><div class="focus-name">'+escapeHtml(l.topic)+'</div><div class="focus-meta">'+escapeHtml(displaySubject(l.subject))+' · '+escapeHtml(topicAccuracyLabel(l.topic,l.subject))+'</div><div class="progress-track"><div class="progress-fill" style="width:'+(p?p.accuracy:0)+'%"></div></div></div><span class="priority">'+escapeHtml(topicPriority(l.topic,l.subject))+'</span></div>'}).join("")+'</div>':'<div class="empty-state"><strong>No topics are available for this target</strong>Change the target academy or add study content.</div>')+'</article></div>'+
  sectionTitle("2027 topic outlook","Only available after enough cleared papers are indexed",{page:"forecast",label:"View outlook →"})+
  '<div class="panel"><div class="panel-heading"><div><div class="panel-title">Recurring topics from past papers</div><div class="panel-sub">The sample size and recency are shown before any outlook is generated.</div></div><span class="signal">'+(patterns.ready?patterns.papers+" papers":"Not ready")+'</span></div>'+patternBox+'</div>'+
  sectionTitle("Choose a next step","Continue at your own pace",null)+
  '<div class="action-grid"><article class="action-card" data-action="start-mixed"><div class="action-icon">◉</div><div class="action-title">Mixed mini mock</div><div class="action-desc">Ten randomized questions with a 12-minute timer and exam-style scoring.</div><div class="action-link">Start practice&nbsp; →</div></article><article class="action-card" data-page="practice"><div class="action-icon">⌁</div><div class="action-title">Practise a topic</div><div class="action-desc">Choose one subject area and review explanations after your attempt.</div><div class="action-link">Browse topics&nbsp; →</div></article><article class="action-card" data-page="papers"><div class="action-icon">↗</div><div class="action-title">Open paper sources</div><div class="action-desc">Reach official UPSC papers and selected coaching explanations.</div><div class="action-link">View references&nbsp; →</div></article></div>'+
  '<div class="footer-note">Practice and topic trends support preparation; they do not guarantee selection or predict exact exam questions.</div>';
}
async function renderPractice(){
  setCrumb("Practice");await loadCommon();
  const subjects=user.target==="OTA"?["All","English","General Knowledge"]:["All","English","General Knowledge","Mathematics"];
  const shown=lessonsCache.filter(function(l){return activeSubject==="All"||l.subject===activeSubject});
  view.innerHTML='<div class="page-head"><div><div class="eyebrow">Practice room</div><h1>Choose a focused session.</h1><p>Each topic session contains up to 40 fresh questions. Completed questions are not repeated until the topic bank is used.</p></div><button class="button button-black" data-action="start-mixed">Start 40-question mixed set&nbsp; ↗</button></div>'+
  '<div class="warning-panel"><strong>Question source:</strong> in-app questions are original Fieldnote practice, not copied previous-year questions. The official papers and coaching solutions are linked in Paper sources.</div>'+
  '<div class="panel" style="margin-bottom:12px"><div class="panel-heading"><div><div class="panel-title">Subject</div><div class="panel-sub">OTA excludes Mathematics, following the written-paper structure.</div></div></div><div class="filters">'+subjects.map(function(s){return '<button class="filter '+(activeSubject===s?"active":"")+'" data-subject="'+escapeHtml(s)+'">'+escapeHtml(s==="All"?"All subjects":s)+'</button>'}).join("")+'</div></div>'+
  '<div class="topic-grid">'+shown.map(function(l){return topicCard(l,true)}).join("")+'</div>';
}
async function renderStudy(){
  setCrumb("Study library");await loadCommon();
  const subjects=user.target==="OTA"?["All","English","General Knowledge"]:["All","English","General Knowledge","Mathematics"];
  const shown=lessonsCache.filter(function(l){return activeSubject==="All"||l.subject===activeSubject});
  if(lessonDetail){renderLesson(lessonDetail);return}
  view.innerHTML='<div class="page-head"><div><div class="eyebrow">Study library</div><h1>Understand the topic. Then practise it.</h1><p>Short notes, worked examples, and up to 40 new questions per practice session for each study area.</p></div><button class="button button-white" data-page="papers">External sources&nbsp; ↗</button></div>'+
  '<div class="filters" style="margin-bottom:12px">'+subjects.map(function(s){return '<button class="filter '+(activeSubject===s?"active":"")+'" data-subject="'+escapeHtml(s)+'">'+escapeHtml(s==="All"?"All subjects":s)+'</button>'}).join("")+'</div>'+
  '<div class="lesson-grid">'+shown.map(function(l){return '<article class="lesson-card"><div class="topic-card-top"><span class="subject-label">'+escapeHtml(displaySubject(l.subject))+'</span><span class="signal">'+escapeHtml((l.questionCount||0)+" questions")+'</span></div><h3>'+escapeHtml(l.topic)+'</h3><p>'+escapeHtml(l.intro)+'</p><div class="lesson-meta">'+escapeHtml(topicAccuracyLabel(l.topic,l.subject))+' · '+escapeHtml(topicPriority(l.topic,l.subject))+' · '+escapeHtml((l.questionCount||0)+" questions in bank; 40 per set")+'</div><button class="button button-black" data-action="open-lesson" data-topic="'+escapeHtml(l.topic)+'">Study topic&nbsp; →</button></article>'}).join("")+'</div>';
}
function renderLesson(lesson){
  const question=lesson.practice?null:null;
  view.innerHTML='<div class="lesson-view"><button class="back-button" data-action="back-study">← Back to study library</button><div class="lesson-hero"><div class="eyebrow">'+escapeHtml(displaySubject(lesson.subject))+' · '+escapeHtml(lesson.time)+'</div><h2>'+escapeHtml(lesson.topic)+'</h2><p>'+escapeHtml(lesson.intro)+'</p></div><article class="lesson-block"><h3>What to remember</h3><ul>'+lesson.points.map(function(p){return '<li>'+escapeHtml(p)+'</li>'}).join("")+'</ul></article><article class="lesson-block"><h3>Worked example</h3><p>Use the concept in a short exam-style situation.</p><div class="example-box">'+escapeHtml(lesson.example)+'</div></article><article class="lesson-block"><h3>Practise this topic</h3><p>Your result will update the progress page and the suggested study order.</p><button class="button button-black" data-action="start-topic" data-topic="'+escapeHtml(lesson.topic)+'">Start 40-question topic set&nbsp; →</button></article></div>';
}
async function renderProgress(){
  setCrumb("My progress");await loadCommon();
  const s=progressCache.summary,topics=lessonsCache.map(function(l){const p=performanceFor(l.topic,l.subject);return{lesson:l,progress:p}}).sort(function(a,b){const aa=!a.progress||!a.progress.attempted?-1:a.progress.accuracy,bb=!b.progress||!b.progress.attempted?-1:b.progress.accuracy;return aa-bb});
  const rows=topics.map(function(x){const p=x.progress,acc=p&&p.attempted?p.accuracy:null;return '<tr><td>'+escapeHtml(x.lesson.topic)+'</td><td>'+escapeHtml(displaySubject(x.lesson.subject))+'</td><td>'+escapeHtml(acc==null?"Not practised":acc+"%")+'</td><td>'+escapeHtml(p?p.attempted:0)+'</td><td>'+escapeHtml(topicPriority(x.lesson.topic,x.lesson.subject))+'</td></tr>'}).join("");
  const recent=progressCache.recent.length?progressCache.recent.map(function(a){return '<article class="review-item"><div class="review-top"><span>'+escapeHtml(a.label)+'</span><time>'+new Date(a.createdAt).toLocaleDateString("en-IN")+'</time></div><div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px"><strong style="font-size:15px">'+Number(a.scorePercent).toFixed(1)+'%</strong><span style="font-size:8px;color:#777">'+a.correct+'/'+a.total+' correct · '+a.wrong+' wrong · '+a.unanswered+' skipped</span></div></article>'}).join(""):'<div class="empty-state"><strong>No saved sessions yet</strong>Complete a set to see your attempt history here.</div>';
  view.innerHTML='<div class="page-head"><div><div class="eyebrow">Your own results</div><h1>Progress you can act on.</h1><p>Every score below comes from a completed session in your account. New topics remain unassessed until you practise them.</p></div><button class="button button-white" data-action="delete-account">Delete account</button></div>'+
  '<div class="stat-grid">'+renderStat("Completed sessions",s.sessions,"Saved on this server","◉")+renderStat("Accuracy",s.accuracy==null?"—":s.accuracy+"%","Correct / attempted","✓")+renderStat("Average net score",s.averageNet==null?"—":Number(s.averageNet).toFixed(1)+"%","Wrong answers lose one third","∑")+renderStat("Topics practised",progressCache.topics.length,"Based on your answer history","↗")+'</div>'+
  '<div class="columns"><article class="panel"><div class="panel-heading"><div><div class="panel-title">Topic performance</div><div class="panel-sub">Correct answers per attempted question. Unseen topics are not scored.</div></div></div><div style="overflow:auto"><table class="data-table"><thead><tr><th>Topic</th><th>Subject</th><th>Accuracy</th><th>Questions</th><th>Priority</th></tr></thead><tbody>'+rows+'</tbody></table></div></article><article class="panel"><div class="panel-heading"><div><div class="panel-title">Recent sessions</div><div class="panel-sub">Latest completed practice</div></div></div>'+recent+'</article></div>'+
  '<div class="footer-note">Account deletion permanently removes this account and its attempts from this server.</div>';
}
async function renderForecast(){
  setCrumb("2027 topic outlook");await loadCommon();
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
  setCrumb("Paper sources");await loadCommon();
  const data=await api("/api/papers");
  const sources=data.sources||[];
  view.innerHTML='<div class="page-head"><div><div class="eyebrow">Official papers and independent references</div><h1>Study from trusted sources.</h1><p>Open the original paper, verify the answer key, then use Fieldnote’s topic practice to reinforce what you learned.</p></div><button class="button button-black" data-page="forecast">See 2027 topic outlook&nbsp; ↗</button></div>'+
  '<div class="warning-panel"><strong>Previous-year question text is not copied into Fieldnote.</strong> Use the source links below to read official papers and coaching explanations on their own sites. In-app questions are original practice material.</div>'+
  '<section class="panel"><div class="panel-heading"><div><div class="panel-title">Paper and analysis links</div><div class="panel-sub">External resources open in a new tab</div></div><span class="signal">'+sources.length+' sources</span></div><div class="source-cards">'+sources.map(function(s){return '<a class="source-card" href="'+escapeHtml(s.url)+'" target="_blank" rel="noopener noreferrer"><strong>'+escapeHtml(s.name)+'</strong><p>'+escapeHtml(s.description)+'</p><span>Open source&nbsp; ↗</span></a>'}).join("")+'</div></section>'+ 
  '<div class="section-row"><h2>How to use the sources</h2></div><div class="columns"><article class="panel"><div class="panel-title">1. Attempt the official paper first</div><p style="font-size:9px;color:#666;line-height:1.7">Choose the correct year, subject, and test-booklet series. Follow the time limit shown in the official notice and record uncertain questions for review.</p></article><article class="panel"><div class="panel-title">2. Check the official key</div><p style="font-size:9px;color:#666;line-height:1.7">Match the answer key to the same booklet series. Coaching explanations can help with reasoning, but independently derived answers should be checked against an official key where available.</p></article></div>'+ 
  '<div class="footer-note">Use the 2027 outlook as a revision guide. Topic-weightage analyses are independent estimates; UPSC does not publish official topic-wise predictions.</div>';
}

function renderQuiz(){
  if(!quiz)return;
  targetSelect.disabled=true;
  const q=quiz.questions[quiz.index],left=quiz.remaining,mm=String(Math.floor(left/60)).padStart(2,"0"),ss=String(left%60).padStart(2,"0"),letters=["A","B","C","D"];
  const map=quiz.questions.map(function(item,i){return '<button class="question-num '+(quiz.answers[i]!=null?"answered ":"")+(quiz.index===i?"current ":"")+(quiz.flags[i]?"flagged":"")+'" data-question="'+i+'" aria-label="Question '+(i+1)+'">'+(i+1)+'</button>'}).join("");
  view.innerHTML='<div class="page-head"><div><div class="eyebrow">'+escapeHtml(quiz.label)+'</div><h1>Take your time. Check your reasoning.</h1><p>Correct: +1 · Incorrect: −⅓ · Unanswered: 0</p></div><button class="button button-white" data-action="quit-quiz">Exit session</button></div><div class="quiz-layout"><article class="quiz-card" data-current-question=\"'+escapeHtml(q.id)+'\"><div class="quiz-head"><div class="quiz-meta"><strong>'+escapeHtml(q.subject)+' · '+escapeHtml(q.topic)+'</strong>Question '+(quiz.index+1)+' of '+quiz.questions.length+' · '+escapeHtml(q.sourceName)+'</div><div class="timer '+(left<60?"warning":"")+'" id="timer">◷ &nbsp;'+mm+':'+ss+'</div></div>'+(q.passage?'<section class="reading-passage"><div class="eyebrow">Read the passage</div><p>'+escapeHtml(q.passage)+'</p></section>':'')+'<div class="question-meta">'+escapeHtml(q.concept||q.topic)+' · '+escapeHtml(q.difficulty||"Core")+'</div><h2 class="question-text">'+escapeHtml(q.prompt)+'</h2><div class="options">'+q.options.map(function(option,i){return '<button class="option '+(quiz.answers[quiz.index]===i?"selected":"")+'" data-answer="'+i+'"><span class="option-key">'+letters[i]+'</span><span>'+escapeHtml(option)+'</span></button>'}).join("")+'</div><div class="quiz-controls"><button class="button button-white" data-action="previous" '+(quiz.index===0?"disabled":"")+'>&larr; Previous</button><div class="control-group"><button class="button button-white" data-action="flag">'+(quiz.flags[quiz.index]?"Unmark review":"Mark for review")+'</button><button class="button button-black" data-action="next">'+(quiz.index===quiz.questions.length-1?"Review & submit":"Next question →")+'</button></div></div></article><aside class="quiz-nav"><h3>Question navigator</h3><p>Select a question or mark it to return before submitting.</p><div class="question-map">'+map+'</div><div class="legend"><span><i></i>Answered</span><span><i class="current"></i>Current</span><span><i class="flagged"></i>Review</span></div><button class="button button-black" style="width:100%;margin-top:14px" data-action="submit-quiz">Submit session</button></aside></div>';
}
async function renderDailyGK(){
  setCrumb("Daily GK");
  const data=await api("/api/daily-gk");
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
async function startSession(mode,topic,dailyDate){
  try{
    const countRequested=40;
    const query="/api/questions?target="+encodeURIComponent(user.target)+(dailyDate?"&dailyDate="+encodeURIComponent(dailyDate):topic?"&topic="+encodeURIComponent(topic):"")+"&count="+countRequested;
    const data=await api(query);
    const questions=data.questions||[];
    const count=questions.length;
    if(count===0){showToast("You have completed all fresh questions available in this set. Choose another topic or review the study notes.");return}
    const sessionMode=dailyDate?"daily":topic?"topic":"mixed";
    quiz={questions:questions,answers:Array(count).fill(null),flags:Array(count).fill(false),index:0,remaining:count*72,mode:sessionMode,label:dailyDate?"Daily GK · "+dailyDate+" · "+count+" fresh questions":topic?topic+" · "+count+" fresh questions":"Mixed practice · "+count+" fresh questions"};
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
  const payload={questionIds:quiz.questions.map(function(q){return q.id}),answers:{},mode:quiz.mode,label:quiz.label};
  quiz.answers.forEach(function(answer,i){payload.answers[quiz.questions[i].id]=answer});
  try{
    const result=await api("/api/attempts",{method:"POST",body:payload});
    lastResult=result;quiz=null;page="result";trackPage("result");await renderResult();if(auto)showToast("Time is up. Your answers have been submitted.");
  }catch(error){startTimer();showToast("Your answers were not saved: "+error.message)}
}
async function renderResult(){
  targetSelect.disabled=false;
  setCrumb("Session results");
  if(!lastResult){page="overview";return renderPage()}
  const a=lastResult.attempt;
  view.innerHTML='<div class="page-head"><div><div class="eyebrow">Session saved to your account</div><h1>Review is where progress sticks.</h1><p>Read the explanations, then choose one topic to revisit.</p></div><button class="button button-white" data-page="progress">View progress</button></div><section class="result-hero"><div><div class="eyebrow" style="color:#aaa">'+escapeHtml(a.label)+'</div><h2>Net score</h2><p>'+a.correct+' correct · '+a.wrong+' incorrect · '+a.unanswered+' unanswered</p></div><div class="result-score">'+Number(a.scorePercent).toFixed(1)+'<small> / 100</small></div></section><div class="result-stats"><div class="result-stat"><span>Correct</span><strong>'+a.correct+'</strong></div><div class="result-stat"><span>Incorrect</span><strong>'+a.wrong+'</strong></div><div class="result-stat"><span>Unanswered</span><strong>'+a.unanswered+'</strong></div><div class="result-stat"><span>Accuracy</span><strong>'+Math.round(a.correct/Math.max(1,a.correct+a.wrong)*100)+'%</strong></div></div><article class="panel"><div class="panel-heading"><div><div class="panel-title">Answer review</div><div class="panel-sub">Your selected answer, correct option, and explanation</div></div></div>'+lastResult.questions.map(function(q,i){const selected=q.selectedIndex,letters=["A","B","C","D"];return '<article class="review-item"><div class="review-top"><span>'+escapeHtml(q.subject)+' · '+escapeHtml(q.topic)+' · '+escapeHtml(q.sourceName)+'</span><span>'+(q.isCorrect?"Correct":selected==null?"Skipped":"Review")+'</span></div><h4>'+(i+1)+'. '+escapeHtml(q.prompt)+'</h4><div class="review-answer correct">Correct answer: '+letters[q.correctAnswerIndex]+'. '+escapeHtml(q.answerText)+'</div><div class="review-answer">Your answer: '+(selected==null?"Not answered":letters[selected]+". "+escapeHtml(q.options[selected]))+'</div><div class="review-explanation">'+escapeHtml(q.explanation)+'</div></article>'}).join("")+'</article><div class="section-row"><h2>Next step</h2></div><div class="action-grid"><article class="action-card" data-action="start-mixed"><div class="action-icon">↻</div><div class="action-title">Take another mixed set</div><div class="action-desc">Build timing and exam stamina with a new question order.</div><div class="action-link">Practice again →</div></article><article class="action-card" data-page="progress"><div class="action-icon">↗</div><div class="action-title">See your topic performance</div><div class="action-desc">Find the next topic that needs more attention.</div><div class="action-link">Open progress →</div></article><article class="action-card" data-page="study"><div class="action-icon">▤</div><div class="action-title">Review the study notes</div><div class="action-desc">Revisit the concept behind a missed answer.</div><div class="action-link">Open library →</div></article></div>';
}
async function renderPage(){
  if(!user){showAuth();return}
  targetSelect.disabled=page==="quiz";
  appShell.hidden=false;authScreen.classList.add("hidden");updateAccountUI();
  try{
    if(page==="overview")await renderOverview();
    else if(page==="daily")await renderDailyGK();
    else if(page==="practice")await renderPractice();
    else if(page==="study")await renderStudy();
    else if(page==="progress")await renderProgress();
    else if(page==="forecast")await renderForecast();
    else if(page==="papers")await renderPapers();
    else if(page==="quiz")renderQuiz();
    else if(page==="result")await renderResult();
    document.querySelectorAll(".nav button").forEach(function(button){button.classList.toggle("active",button.dataset.page===page)});
  }catch(error){if(error.status===401){user=null;showAuth()}else{view.innerHTML='<div class="empty-state"><strong>Something went wrong</strong>'+escapeHtml(error.message)+'<div style="margin-top:10px"><button class="button button-white" data-action="retry">Try again</button></div></div>'}}
}
function navigate(next){
  if(quiz&&next!=="quiz"&&!confirm("Leave this session? Current answers will be lost."))return;
  if(quiz&&next!=="quiz"){stopTimer();quiz=null}
  lessonDetail=null;page=next;trackPage(next);renderPage();
}
document.addEventListener("click",async function(event){
  const nav=event.target.closest("[data-page]");
  if(nav){event.preventDefault();navigate(nav.dataset.page);return}
  const subject=event.target.closest("[data-subject]");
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
    case"start-topic":await startSession("topic",topic);break;
    case"start-daily":await startSession("daily",null,action.dataset.date);break;
    case"open-lesson":lessonDetail=lessonsCache.find(function(l){return l.topic===topic})||null;page="study";await renderPage();break;
    case"back-study":lessonDetail=null;page="study";await renderPage();break;
    case"previous":if(quiz&&quiz.index>0){quiz.index--;renderQuiz()}break;
    case"next":if(quiz&&quiz.index<quiz.questions.length-1){quiz.index++;renderQuiz()}else if(quiz&&confirm("Submit this session now?"))await submitQuiz(false);break;
    case"flag":if(quiz){quiz.flags[quiz.index]=!quiz.flags[quiz.index];renderQuiz()}break;
    case"submit-quiz":if(quiz&&confirm("Submit now? Unanswered questions receive no penalty."))await submitQuiz(false);break;
    case"quit-quiz":if(quiz&&confirm("Exit this session? Current answers will be lost.")){stopTimer();quiz=null;page="practice";await renderPage()}break;
    case"logout":if(confirm("Sign out of Fieldnote?")){await api("/api/auth/logout",{method:"POST",body:{}});user=null;progressCache=null;showAuth()}break;
    case"retry":await renderPage();break;
    case"delete-account":if(confirm("Permanently delete this account and all saved attempts? This cannot be undone.")){await api("/api/account",{method:"DELETE"});user=null;showAuth();showToast("Account and study history deleted.")}break;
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
  try{const result=await api("/api/me",{method:"PATCH",body:{target:target}});user=result.user;activeSubject="All";lessonsCache=[];await renderPage();showToast("Target updated.")}
  catch(error){targetSelect.value=old;showToast(error.message)}
});
async function boot(){
  trackPage("overview");
  try{const result=await api("/api/me");user=result.user;page="overview";await renderPage()}
  catch(error){authMode="login";showAuth()}
}
boot();
})();
