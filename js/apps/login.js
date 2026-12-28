"use strict";
(() => {
  // Keep the public login out of embedded pages. Local editor previews use frames.
  if(window.self!==window.top && location.hostname==="sh4r.github.io"){
    const link=document.createElement("a");
    link.href="./index.html";
    link.target="_blank";
    link.rel="noopener noreferrer";
    link.textContent="sh4rOS ↗";
    link.style.color="white";
    document.body.replaceChildren(link);
    return;
  }
  const m=window.machine, $=s=>document.querySelector(s);
  const t=(pl,en)=>m.lang==="pl"?pl:en;
  const login=$("#login"), account=$("#account"), pass=$("#pass"), error=$("[role=alert]");
  const dialog=$("dialog"), boot=$("#boot"), on=$("#on");
  let current=null, locked=null, idle=Date.now(), timer, finishBoot;
  const auth=(event,user)=>m.log("auth.log",event,user);
  function clock(){
    $("time").textContent=new Date().toLocaleString(m.lang==="pl"?"pl-PL":"en-GB",{day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit"});
  }
  function labels(){
    document.documentElement.lang=m.lang;
    $("#language").textContent=m.lang.toUpperCase()+" ▾";
    $("#language").title=t("Zmień język","Switch language");
    $("#power").ariaLabel=t("Zasilanie","Power");
    on.ariaLabel=t("Włącz","Power on");
    account.ariaLabel=t("Użytkownik","Username");
    pass.placeholder=pass.ariaLabel=t("Hasło","Password");
    $("#login-safety").textContent=t("To symulacja. Nie wpisuj prawdziwego hasła.","This is a simulation. Never enter a real password.");
    $("#submit").textContent=locked?t("Odblokuj","Unlock"):t("Zaloguj","Log In");
    $("#cancel").textContent=t("Anuluj","Cancel");
    $("aside").textContent=t("Pełna funkcjonalność na komputerze.","For the full experience use a computer.");
    error.hidden=true;
    clock();
  }
  m.language=()=>{
    m.lang=t("en","pl");
    m.set("language",m.lang);
    labels();
    for(const frame of m.sessions.values()) frame.contentWindow.dispatchEvent(new Event("localechange"));
  };
  $("#language").onclick=m.language;
  setInterval(clock,1000);
  function modal(title,text,choices){
    dialog.querySelector("h2").textContent=title;
    dialog.querySelector("p").textContent=text;
    const nav=dialog.querySelector("nav");
    nav.replaceChildren();
    for(const [label,action] of choices){
      const button=document.createElement("button");
      button.textContent=label;
      button.onclick=()=>{dialog.close();action?.()};
      nav.append(button);
    }
    dialog.showModal();
  }
  const cancel=()=>[t("Anuluj","Cancel")];
  $("#help").onclick=()=>modal("sh4rOS · Ursus",locked?
    t("Odblokuj bieżącą sesję lub wybierz Przełącz użytkownika w menu zasilania.","Unlock the current session or select Switch user from the power menu."):
    t("Portfolio Szymona Harciarka\n\nZostaw login guest i puste hasło. Kliknij Zaloguj lub naciśnij Enter. Przycisk Portfolio na pasku otwiera doświadczenie, umiejętności i projekty. Gra 0xDEAD jest opcjonalna.\n\nTo symulacja. Nie wpisuj prawdziwych haseł. Pełna funkcjonalność na komputerze.","Szymon Harciarek’s portfolio\n\nKeep guest as the username and leave the password blank. Click Log In or press Enter. Choose Portfolio on the taskbar for experience, skills and projects. The 0xDEAD game is optional.\n\nThis is a simulation. Do not enter real passwords. For the full experience use a computer."),[["OK"]]);
  function gate(user=null){
    if(current){
      if(!user)auth("session suspended",current);
      m.sessions.get(current).hidden=true;
    }
    current=null;
    locked=user;
    account.value=user||"guest";
    account.readOnly=!!user;
    pass.value="";
    login.hidden=false;
    labels();
    if (!matchMedia("(pointer: coarse)").matches) pass.focus({preventScroll:true});
  }
  $("#cancel").onclick=()=>gate(locked);
  $("form").onsubmit=e=>{
    e.preventDefault();
    const name=locked||account.value.trim();
    const exists=Object.hasOwn(m.users,name);
    const ok=exists && pass.value===m.users[name];
    pass.value="";
    if(!ok){
      auth("login failed",exists?name:"unknown");
      error.textContent=exists?t("Nieprawidłowe hasło.","Incorrect password."):t("Konto nie istnieje.","Account does not exist.");
      error.hidden=false;
      (exists?pass:account).focus();
      return;
    }
    auth(locked?"session unlocked":m.sessions.has(name)?"session resumed":"login successful",name);
    locked=null;
    current=name;
    m.set("case:account:"+name,"1");
    login.hidden=true;
    idle=Date.now();
    let frame=m.sessions.get(name);
    if(!frame){
      frame=document.createElement("iframe");
      frame.title="sh4rOS · "+name;
      frame.dataset.user=name;
      frame.src="./desktop.html";
      m.sessions.set(name,frame);
      document.body.append(frame);
    }
    frame.hidden=false;
    frame.focus();
    frame.contentWindow.dispatchEvent(new Event("resume"));
  };
  m.activity=user=>{if(user===current) idle=Date.now()};
  function lock(){
    if(!current)return;
    auth("screen locked",current);
    if(dialog.open)dialog.close();
    gate(current);
  }
  function checkIdle(){if(Date.now()-idle>=180000)lock()}
  setInterval(checkIdle,1000);
  document.addEventListener("visibilitychange",checkIdle);
  function logout(user){
    auth("session closed",user);
    m.sessions.get(user).remove();
    m.sessions.delete(user);
    current=null;
  }
  const startLines=[
    "Ursus UEFI   •   POST\nAMD Ryzen 7 5800X   32768 MB OK\nNVMe 1 TB    NVIDIA GeForce RTX 3070",
    "GNU GRUB  2.12\n\n  > sh4rOS 1.0.0 Ursus\n    Advanced options for sh4rOS",
    "Loading Linux 6.8.0-sh4r ...\nLoading initial ramdisk ...",
    "[    0.000000] Linux 6.8.0-sh4r x86_64",
    "[    0.125000] CPU: AMD Ryzen 7 5800X",
    "[    0.347000] EXT4-fs: mounted root filesystem",
    "[  OK  ] Reached target Local File Systems.",
    "[  OK  ] Started System Logging Service.",
    "[  OK  ] Started Network Manager.",
    "[  OK  ] Started Login Service.",
    "[  OK  ] Reached target Graphical Interface.",
    "sh4rOS 1.0.0 Ursus • sh4ros tty1"];
  m.powerLoss=async name=>{
    if(current!==name)return;
    if(dialog.open)dialog.close();
    const frame=m.sessions.get(name);
    frame.hidden=true;
    current=null;
    boot.textContent="";
    boot.hidden=false;
    boot.classList.add("panic");
    boot.tabIndex=-1;
    boot.focus();
    const lines=[
      "sh4ros kernel: PID allocation failed",
      "kernel: fork rejected, process limit reached",
      "systemd[1]: Failed to allocate process resources",
      "watchdog: CPU 0 stalled for 22s",
      "CPU: 0 PID: 1 Comm: init  6.8.0-sh4r #1",
      "Hardware name: sh4rOS Ursus / x86_64",
      "Call Trace:",
      "  dump_stack+0x46/0x60",
      "  panic+0x124/0x320",
      "  do_exit+0x88/0x430",
      "  do_group_exit+0x35/0x90"
    ];
    const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
    for(const text of lines){
      boot.append(text+"\n");
      boot.scrollTop=boot.scrollHeight;
      await wait(75);
    }
    const fatal=document.createElement("strong");
    fatal.textContent="FATAL ERROR";
    boot.append("\n",fatal,"  /  Process table exhausted\n");
    boot.scrollTop=boot.scrollHeight;
    await wait(550);
    const message="Kernel panic - not syncing: Attempted to kill init! exitcode=0x00000009";
    m.log("syslog",message,name);
    boot.append("\n"+message+"\n");
    boot.scrollTop=boot.scrollHeight;
    await wait(2200);
    boot.hidden=true;
    boot.classList.remove("panic");
    boot.replaceChildren();
    powerDown(false,true);
  };
  function powerDown(restart,instant=false){
    login.hidden=true;
    pass.value="";
    for(const user of m.sessions.keys())logout(user);
    m.set("off",restart?"0":"1");
    m.log("syslog",instant?"emergency power off":restart?"system restart requested":"shutdown requested");
    if(instant){
      on.hidden=false;
      on.focus();
      return;
    }
    playPowerSequence(restart);
  }
  function playPowerSequence(restart){
    boot.hidden=false;
    boot.tabIndex=-1;
    boot.focus();
    const lines=restart?startLines:["Stopping sh4r Desktop ...","[  OK  ] Stopped Login Service.","[  OK  ] Stopped Network Manager.","[  OK  ] Unmounted /home.","Power down."];
    const duration=restart?5000:1800;
    let i=0;
    function next(){
      if(i===lines.length)return;
      if(i<3 && restart || !i)boot.textContent="";
      const line=lines[i++];
      boot.textContent+=line+"\n";
      boot.scrollTop=boot.scrollHeight;
      m.log(restart?"boot.log":"syslog",line.replaceAll("\n"," "));
      timer=setTimeout(i===lines.length?done:next,duration/lines.length);
    }
    function done(){
      clearTimeout(timer);
      finishBoot=null;
      boot.hidden=true;
      if(restart){m.started=Date.now();gate()}else{on.hidden=false;on.focus()}
    }
    if(restart)finishBoot=done;
    next();
  }
  document.addEventListener("keydown",e=>{if(e.key==="Escape")finishBoot?.()});
  on.onclick=()=>{
    on.hidden=true;
    m.set("off","0");
    m.log("boot.log","Power on");
    playPowerSequence(true);
  };
  function confirmAction(label,action){
    modal(label,t("Niezapisane zmiany zostaną utracone.","Unsaved changes will be lost."),[cancel(),[label,action]]);
  }
  m.sessionAction=(name,action)=>{
    if(current!==name || dialog.open)return;
    if(action==="logout")return confirmAction(t("Wyloguj","Log out"),()=>{logout(name);gate()});
    const restart=action==="reboot";
    confirmAction(restart?t("Uruchom ponownie","Restart"):t("Wyłącz","Power off"),()=>powerDown(restart));
  };
  m.power=()=>{
    const options=[];
    if(current) options.push([t("Zablokuj ekran","Lock screen"),lock]);
    if(current||locked)options.push([t("Przełącz użytkownika","Switch user"),()=>gate()]);
    if(current){
      const label=t("Wyloguj","Log out");
      options.push([label,()=>confirmAction(label,()=>{logout(current);gate()})]);
    }
    for(const restart of [true,false]){
      const label=restart?t("Uruchom ponownie","Restart"):t("Wyłącz","Power off");
      options.push([label,()=>confirmAction(label,()=>powerDown(restart))]);
    }
    modal(t("Zasilanie","Power"),"",[...options,cancel()]);
  };
  m.factory=()=>modal(t("Przywrócić ustawienia fabryczne?","Restore factory settings?"),
    t("Usuniesz lokalne ustawienia, logi, sesje i postępy wszystkich kont sh4rOS.","This deletes local preferences, logs, sessions and progress for all sh4rOS accounts."),
    [cancel(),[t("Przywróć","Reset"),()=>{m.reset();location.reload()}]]);
  $("#power").onclick=m.power;
  labels();
  if(m.get("off")==="1"){on.hidden=false;on.focus()}
  else {m.log("boot.log","Login screen ready");gate()}
})();
