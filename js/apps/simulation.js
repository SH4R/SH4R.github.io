"use strict";

// Only UI effects. No shell, system operations or network traffic.
const simulation = (() => {
  function surface(title,kind=""){
    const dialog=document.createElement("dialog");
    dialog.className="os-modal "+kind;
    dialog.setAttribute("aria-label",title);
    const heading=document.createElement("strong");
    heading.textContent=title;
    const body=document.createElement("pre");
    const close=createButton(tr("Zamknij","Close")+" · Esc",()=>dialog.close());
    dialog.append(heading,body,close);
    dialog.onkeydown=e=>{
      e.stopPropagation();
      if(e.ctrlKey && e.key.toLowerCase()==="x"){e.preventDefault();dialog.close()}
    };
    dialog.addEventListener("close",()=>dialog.remove(),{once:true});
    document.body.append(dialog);
    dialog.showModal();
    return {dialog,body,close};
  }

  function password(account){
    return new Promise(resolve=>{
      const {dialog,body,close}=surface(tr("Hasło symulacji","Simulation password")+" · "+account);
      body.textContent=tr("Używaj tylko fikcyjnych haseł sh4rOS.","Use fictional sh4rOS passwords only.");
      const input=document.createElement("input");
      input.type="password";
      input.autocomplete="new-password";
      input.maxLength=80;
      input.ariaLabel=tr("Hasło","Password");
      const submit=createButton("OK",()=>dialog.close("ok"));
      input.onkeydown=e=>{if(e.key==="Enter")submit.click()};
      close.before(input,submit);
      dialog.addEventListener("close",()=>{
        const valid=dialog.returnValue==="ok" && input.value===os.users[account];
        input.value="";
        resolve(valid);
      });
      input.focus();
    });
  }

  function nano(path,text){
    const {body}=surface("GNU nano · "+tr("Tylko do odczytu","Read only")+" · Ctrl+X");
    body.textContent=path+"\n\n"+text;
    body.tabIndex=0;
    body.focus();
  }

  function top(snapshot){
    const {dialog,body}=surface("top · sh4rOS · q / Esc");
    body.textContent=snapshot();
    const timer=setInterval(()=>body.textContent=snapshot(),1000);
    dialog.addEventListener("keydown",e=>{if(e.key==="q")dialog.close()});
    dialog.addEventListener("close",()=>clearInterval(timer),{once:true});
  }

  async function overload(){
    const log=document.querySelector("#shell-log");
    const shell=log.parentElement;
    const status=document.createElement("div");
    status.className="pressure";
    const line=document.createElement("div");
    const meter=document.createElement("progress");
    meter.max=100;
    meter.value=0;
    meter.ariaLabel="CPU";
    status.append(line,meter);
    log.append(status);
    document.body.classList.add("overloaded");
    sessionLog("syslog","kernel: process table full");
    try{
      for(let step=0;step<=40;step++){
        const load=Math.round(step*2.5);
        meter.value=load;
        line.textContent="sh4ros  /  CPU "+load+"%  /  PID "+Math.round(2**(step/2))+
          (step>=34?"\nbash: fork: Resource temporarily unavailable":"");
        shell.scrollTop=shell.scrollHeight;
        await new Promise(resolve=>setTimeout(resolve,100));
      }
      await os.powerLoss(user);
    }finally{
      document.body.classList.remove("overloaded");
    }
  }

  let incident;
  function showBackstage(animate){
    if(incident){incident.focusStep();return}
    const dialog=document.createElement("dialog");
    incident=dialog;
    dialog.className="os-modal incident";
    dialog.ariaLabel="Backstage Pass";
    const title=document.createElement("strong");
    title.textContent="BACKSTAGE PASS  /  sh4rOS";
    const meter=document.createElement("progress");
    meter.value=0;
    const note=document.createElement("p");
    const question=document.createElement("label");
    const answer=document.createElement("input");
    answer.id=question.htmlFor="backstage-answer";
    answer.autocomplete="off";
    answer.autocapitalize="off";
    answer.spellcheck=false;
    answer.maxLength=32;
    const hint=document.createElement("small");
    hint.id="backstage-hint";
    answer.setAttribute("aria-describedby",hint.id);
    const submit=createButton("",checkPromise);
    const confirmation=document.createElement("section");
    const reply=document.createElement("p");
    reply.id="backstage-reply";
    const release=createButton("",unlock);
    release.setAttribute("aria-describedby",reply.id);
    confirmation.append(reply,release);
    confirmation.hidden=true;
    let decrypting=false;
    function labels(){
      note.textContent=tr("Jedyny okup, jaki przyjmę za odblokowanie plików, to zaproszenie na rozmowę rekrutacyjną :)","The only ransom I’ll accept for these files is a job interview :)");
      question.textContent=tr("Obiecujesz się skontaktować?","Do you promise to get in touch?");
      hint.textContent=tr("Wpisz „obiecuje”. Odpowiedź zostaje tutaj.","Type “obiecuje” (I promise). Your answer stays here.");
      meter.ariaLabel=decrypting ? tr("Odszyfrowywanie","Decrypting") : tr("Szyfrowanie","Encrypting");
      if(decrypting)title.textContent="BACKSTAGE PASS  /  "+meter.ariaLabel+"…";
      submit.textContent=tr("Wyślij","Send");
      reply.textContent=tr("Jak obiecujesz to Ci wierzę","If you promise, I believe you.");
      release.textContent=tr("Odblokuj","Unlock");
    }
    function checkPromise(){
      if(request.hidden)return;
      if(answer.value!=="obiecuje"){
        hint.textContent=tr("Spróbuj jeszcze raz. Wpisz dokładnie „obiecuje”.","Try again. Type exactly “obiecuje”.");
        answer.setAttribute("aria-invalid","true");
        answer.focus();
        answer.select();
        return;
      }
      answer.value="";
      request.hidden=true;
      confirmation.hidden=false;
      release.focus({preventScroll:true});
    }
    function unlock(){
      if(confirmation.hidden || decrypting)return;
      decrypting=true;
      confirmation.hidden=true;
      document.body.classList.remove("backstage-reveal");
      labels();
      observer.disconnect();
      const remaining=Array.from(document.querySelectorAll("[data-mask]"))
        .filter(node=>node.getClientRects().length).reverse();
      meter.max=Math.max(1,remaining.length);
      meter.value=0;
      meter.hidden=false;
      dialog.classList.add("decrypting");
      timer=setInterval(()=>{
        const node=remaining.shift();
        if(node){
          unmask(node);
          meter.value++;
        }else{
          clearInterval(timer);
          os.setBackstage(false);
        }
      },Math.min(95,1500/meter.max));
    }
    answer.onkeydown=e=>{
      if(e.key==="Enter" && !e.isComposing){e.preventDefault();checkPromise()}
    };
    release.onkeydown=e=>{if(e.key==="Enter" && e.repeat)e.preventDefault()};
    answer.oninput=()=>answer.removeAttribute("aria-invalid");
    hint.setAttribute("role","status");
    labels();
    window.addEventListener("localechange",labels);
    const row=document.createElement("div");
    row.append(answer,submit);
    const request=document.createElement("section");
    request.append(note,question,row,hint);
    request.hidden=true;
    dialog.append(title,meter,request,confirmation);
    dialog.focusStep=()=>{
      if(!confirmation.hidden)release.focus({preventScroll:true});
      else if(!request.hidden)answer.focus({preventScroll:true});
    };
    document.body.append(dialog);

    // In-memory visual aliases only. Never change names, content or user storage.
    const selectors=".shortcut,.explorer-entry:not(.backstage),.project-file,#app-menu button,#tasks button,.title-bar > span";
    const aliases=new Map();
    const titles=new WeakMap();
    function mask(node){
      if(node.hasAttribute("data-mask") || !node.isConnected)return;
      const key=node.getAttribute("aria-controls") ||
        (node.matches(".title-bar > span") ? node.closest(".app-window").id : node.textContent);
      if(node.hasAttribute("title")){
        titles.set(node,node.title);
        node.removeAttribute("title");
      }
      if(!aliases.has(key)){
        let label="";
        for(let i=0;i<8;i++)label+="ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random()*32)];
        aliases.set(key,label);
      }
      node.dataset.mask=aliases.get(key);
    }
    function unmask(node){
      delete node.dataset.mask;
      if(titles.has(node))node.title=titles.get(node);
    }
    let errorDialog;
    function deny(e){
      if(!e.target.closest(".shortcut,.explorer-entry:not(.backstage),.project-file,.places button,#app-menu button,#tasks button,#explorer-home,#explorer-up,#explorer-back"))return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if(decrypting || errorDialog?.open)return;
      const view=surface(tr("Błąd odczytu","Read error"));
      errorDialog=view.dialog;
      view.body.textContent=tr("Nie można odczytać tego elementu. Odblokuj pliki w oknie Backstage Pass.","Cannot read this item. Unlock your files in Backstage Pass.");
      errorDialog.addEventListener("close",dialog.focusStep,{once:true});
    }
    document.addEventListener("click",deny,true);
    desktopUI.dismiss();
    document.body.classList.add("backstage-active");
    dialog.addEventListener("cancel",e=>e.preventDefault());
    dialog.show();

    const targets=Array.from(document.querySelectorAll(selectors));
    const visible=animate ? targets.filter(node=>node.getClientRects().length) : [];
    const queue=new Set(visible);
    for(const node of targets)if(!queue.has(node))mask(node);
    meter.max=Math.max(1,visible.length);
    const observer=new MutationObserver(()=>{
      for(const node of document.querySelectorAll(selectors))if(!queue.has(node))mask(node);
    });
    for(const area of document.querySelectorAll(".desktop-files,#explorer-content,#project-content")){
      observer.observe(area,{childList:true,subtree:true});
    }
    function showQuestion(){
      document.body.classList.add("backstage-reveal");
      meter.hidden=true;
      request.hidden=false;
      if(!errorDialog?.open && !window.frameElement.hidden)answer.focus({preventScroll:true});
    }
    let timer;
    if(!visible.length)showQuestion();
    else timer=setInterval(()=>{
      const node=visible.shift();
      if(node){
        queue.delete(node);
        mask(node);
        meter.value++;
      }
      if(!visible.length){
        clearInterval(timer);
        showQuestion();
      }
    },Math.min(95,1500/meter.max));

    incident.restore=()=>{
      clearInterval(timer);
      errorDialog?.close();
      dialog.close();
      observer.disconnect();
      document.removeEventListener("click",deny,true);
      window.removeEventListener("localechange",labels);
      document.body.classList.remove("backstage-active","backstage-reveal");
      document.querySelectorAll("[data-mask]").forEach(unmask);
      dialog.remove();
      incident=null;
      desktopUI.notify("Przywrócono nazwy i ikony.","File names and icons restored.");
      sessionLog("syslog","Backstage Pass: desktop restored");
    };
    sessionLog("syslog","Backstage Pass: desktop labels masked");
  }
  function syncBackstage(){
    if(!os.backstageActive())incident?.restore();
    else if(!incident && !window.frameElement.hidden)showBackstage(false);
  }
  function backstage(){
    showBackstage(true);
    os.setBackstage(true);
  }
  window.addEventListener("backstagechange",syncBackstage);
  window.addEventListener("resume",syncBackstage);
  document.addEventListener("DOMContentLoaded",syncBackstage,{once:true});
  return {password,nano,top,overload,backstage};
})();
