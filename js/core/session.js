"use strict";

const os = window.frameElement && window.parent.machine;
const user = window.frameElement?.dataset.user;
if (!os || os.sessions.get(user) !== window.frameElement) {
  location.replace("./index.html");
  throw Error("Session required");
}
const tr = (pl,en) => os.lang === "en" ? en : pl;
const sessionPath = new URL(".",location.href).pathname + (user==="guest" ? "" : user+"/");
const sessionLog = (channel,event)=>os.log(channel,event,user);
for (const name of ["pointerdown","pointermove","keydown","wheel","touchstart"]) {
  window.addEventListener(name,()=>os.activity(user),{passive:true,capture:true});
}
window.addEventListener("error",()=>sessionLog("syslog","application error"));
window.addEventListener("unhandledrejection",()=>sessionLog("syslog","unhandled task failure"));

for (const element of document.querySelectorAll(".prompt-host,#terminal-title,.terminal-tabs span,.launcher-user")){
  for(const node of element.childNodes) if(node.nodeType===3)node.data=node.data.replace("guest@portfolio",user+"@sh4ros");
}
if(user==="root")document.querySelector(".shell-prompt").lastChild.data="#";
document.querySelector("#lang-switch").onclick=os.language;
document.querySelector("#session-power").onclick=os.power;
document.title=user+"@sh4ros";

