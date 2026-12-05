"use strict";
(function(){
const form=document.getElementById("ownerForm"),tokenInput=document.getElementById("adminToken"),error=document.getElementById("ownerError"),metrics=document.getElementById("ownerMetrics"),grid=document.getElementById("metricsGrid");
const dailyForm=document.getElementById("dailyImportForm"),dailyFile=document.getElementById("dailyBatchFile"),dailyStatus=document.getElementById("dailyImportStatus");
const labels={uniqueVisitors:"Unique browsers · all time",todayUniqueVisitors:"Unique browsers · today",pageViews:"Page views · all time",todayPageViews:"Page views · today",registeredAccounts:"Student accounts",completedSessions:"Practice sessions",activeQuestions:"Questions in the bank"};
function showError(message){error.hidden=false;error.textContent=message;metrics.hidden=true}
async function loadMetrics(){
  error.hidden=true;
  const response=await fetch("/api/admin/metrics",{headers:{"X-Admin-Token":tokenInput.value.trim(),"Accept":"application/json"},credentials:"same-origin"});
  const data=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(data.error||"Could not load site usage.");
  grid.innerHTML=Object.keys(labels).map(function(key){return '<article class="owner-card"><span>'+labels[key]+'</span><strong>'+Number(data[key]||0).toLocaleString("en-IN")+'</strong></article>'}).join("");
  metrics.hidden=false;
}
form.addEventListener("submit",function(event){event.preventDefault();loadMetrics().catch(function(e){showError(e.message)})});
document.getElementById("refreshMetrics").addEventListener("click",function(){loadMetrics().catch(function(e){showError(e.message)})});
dailyForm.addEventListener("submit",async function(event){
  event.preventDefault();dailyStatus.style.color="#777";dailyStatus.textContent="Checking the dated question batch…";
  try{
    const file=dailyFile.files&&dailyFile.files[0];if(!file)throw new Error("Choose a reviewed JSON batch file.");
    if(file.size>5*1024*1024)throw new Error("The batch file must be smaller than 5 MB.");
    const batch=JSON.parse(await file.text());
    if(!/^\d{4}-\d{2}-\d{2}$/.test(batch.date)||!Array.isArray(batch.questions)||batch.questions.length<1||batch.questions.length>100)throw new Error("The file needs a YYYY-MM-DD date and 1–100 questions.");
    if(!tokenInput.value.trim())throw new Error("Enter the owner token before publishing.");
    const response=await fetch("/api/admin/daily-gk/import",{method:"POST",headers:{"Content-Type":"application/json","X-Admin-Token":tokenInput.value.trim(),"Accept":"application/json"},credentials:"same-origin",body:JSON.stringify(batch)});
    const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||"The Daily GK batch could not be published.");
    dailyStatus.style.color="#315d3a";dailyStatus.textContent="Published "+data.imported+" reviewed questions for "+data.date+". The newest dated set will appear in Daily GK.";dailyFile.value="";
    loadMetrics().catch(function(){});
  }catch(e){dailyStatus.style.color="#8a2222";dailyStatus.textContent=e.message||"Could not read the question file."}
});
})();
