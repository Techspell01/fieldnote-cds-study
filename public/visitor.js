"use strict";
(function(){
  const route=document.body.dataset.analyticsRoute||"/";
  fetch("/api/analytics/visit",{method:"POST",headers:{"Content-Type":"application/json"},credentials:"same-origin",keepalive:true,body:JSON.stringify({route:route})}).catch(function(){});
})();
