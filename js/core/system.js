"use strict";
// Fictional accounts only. Nothing in this public site is a security boundary.
const machine = (() => {
  const users = { guest:"", user:"IR-17-402", sh4r:"sh4r", root:"root", hannah:"montana" };
  const prefix = "sh4ros:" + new URL(".",location.href).pathname + ":";
  const memory = new Map();
  function get(key) {
    if (memory.has(key)) return memory.get(key);
    try { return localStorage.getItem(prefix+key); } catch { return null; }
  }
  function set(key,value) {
    memory.set(key,String(value));
    try { localStorage.setItem(prefix+key,String(value)); } catch {}
  }
  // One shared puzzle state for the fictional profiles. Never store the answer.
  const sessions=new Map();
  const puzzleKey="backstageActive";
  function notifyDesktops(){
    for(const frame of sessions.values()){
      frame.contentWindow?.dispatchEvent(new Event("backstagechange"));
    }
  }
  function setBackstage(active){
    set(puzzleKey,active?"1":"0");
    notifyDesktops();
  }
  window.addEventListener("storage",event=>{
    if(event.key?.startsWith(prefix+"case:")){memory.delete(event.key.slice(prefix.length));return}
    if(event.key!==null && event.key!==prefix+puzzleKey)return;
    memory.delete(puzzleKey);
    notifyDesktops();
  });
  const backstageActive=()=>get(puzzleKey)==="1";
  const channels = ["auth.log","syslog","boot.log"];
  const logs = {};
  for (const channel of channels) {
    try { logs[channel] = JSON.parse(get(channel)); } catch {}
    logs[channel] = Array.isArray(logs[channel])
      ? logs[channel].slice(-150).filter(line=>typeof line==="string")
          .map(line=>line.replace(/[\x00-\x1f\x7f]/g," ").slice(0,400))
      : [];
  }
  function log(channel,event,user="system") {
    const name = Object.hasOwn(users,user) ? user : user==="system" ? user : "unknown";
    // Each event is a single local record. Callers pass fixed messages and allowlisted identifiers.
    const message=event.replace(/[\x00-\x1f\x7f]/g," ").slice(0,240);
    const service=message.startsWith("[exercise] sshd") ? "sshd[702]" :
      /^sudo /.test(message) ? "sudo[1043]" :
      /^su /.test(message) ? "su[1044]" :
      /^access denied/.test(message) ? "audit[321]" :
      channel==="auth.log" ? "sh4r-login[412]" :
      /^(kernel:|Kernel panic|\[ +\d+\.)/.test(message) ? "kernel" :
      channel==="boot.log" || /^\[  OK  \]/.test(message) ? "systemd[1]" : "sh4r-desktop[810]";
    const level=/panic|emergency power/i.test(message) ? "CRITICAL" :
      /error|failure|process table full/i.test(message) ? "ERROR" :
      /failed|denied|refused|labels masked/i.test(message) ? "WARNING" : "INFO";
    const line=new Date().toISOString()+" sh4ros "+service+": ["+level+"] user="+name+" "+message.replace(/^(kernel: |\[exercise\] sshd: )/,prefix=>prefix.startsWith("[")?"[exercise] ":"");
    logs[channel] = [...logs[channel].slice(-149),line];
    set(channel, JSON.stringify(logs[channel]));
  }
  function reset() {
    memory.clear();
    try {
      const page = new URL(".",location.href).pathname;
      const paths=[page,page+"index.html",...Object.keys(users).map(u=>page+u+"/")];
      for (const k of Object.keys(localStorage)) {
        if (k.startsWith(prefix) || paths.some(p=>k==="portfolio.appearance:"+p) ||
          paths.some(p=>k.startsWith("portfolio.desktop:"+p+":"))) localStorage.removeItem(k);
      }
    } catch {}
  }
  const savedLanguage=get("language");
  const lang = ["pl","en"].includes(savedLanguage) ? savedLanguage : (navigator.language.startsWith("pl")?"pl":"en");
  if (!logs.syslog.length) log("syslog","[exercise] sshd: refused connection from 192.0.2.17");
  if (!logs["auth.log"].length) log("auth.log","[exercise] sshd: failed login from 192.0.2.17");
  return {users,get,set,reset,log,logs,lang,started:Date.now(),sessions,setBackstage,backstageActive};
})();
window.machine = machine;
