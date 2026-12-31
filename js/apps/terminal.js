"use strict";

(() => {
  const panel=document.querySelector("#terminal");
  const form=document.querySelector("#shell-form");
  const input=document.querySelector("#shell-input");
  const prompt=form.querySelector(".shell-prompt");
  const promptPath=prompt.querySelector(".term-path");
  const log=document.querySelector("#shell-log");
  const history=[], stack=[];
  let actor=user, cwd=systemFiles.home, position=0, draft="";
  const accounts={root:0,guest:1000,sh4r:1001,hannah:1002,user:1003};
  const manual={
    incident:["","otwórz akta 0xDEAD","open the 0xDEAD case"],
    help:["","lista poleceń","list commands"],
    man:["COMMAND","opis polecenia","command reference"],
    ls:["[-la] [PATH]","pliki i uprawnienia","files and permissions"],
    cd:["[DIR]","zmień katalog (.. lub ~)","change directory (.. or ~)"],
    pwd:["","bieżący katalog","working directory"],
    cat:["FILE","odczytaj plik","read a file"],
    nano:["FILE","podgląd tylko do odczytu · Ctrl+X zamyka","read-only viewer · Ctrl+X exits"],
    head:["[-n N] FILE","pierwsze wiersze","first lines"],
    tail:["[-n N] FILE","ostatnie wiersze","last lines"],
    grep:["[-i] TEXT FILE","wyszukaj dosłowny tekst","search for literal text"],
    find:["[DIR] [-name GLOB]","wyszukaj pliki (* i ?)","find files (* and ?)"],
    whoami:["","bieżący użytkownik","current user"],
    id:["","identyfikatory konta i grup","user and group IDs"],
    groups:["","grupy konta","account groups"],
    su:["[-] [USER]","zmień konto w terminalu, exit wraca","switch shell user, exit returns"],
    sudo:["COMMAND","wykonaj jedno polecenie jako root","run one command as root"],
    hostname:["","nazwa hosta","host name"],
    uname:["[-a]","informacje o jądrze","kernel information"],
    uptime:["","czas działania systemu","system uptime"],
    neofetch:["","informacje o systemie","system overview"],
    ps:["[aux]","lista procesów","list processes"],
    top:["","monitor procesów · q zamyka","process monitor · q exits"],
    ip:["a","interfejsy sieciowe","network interfaces"],
    ping:["[-c N] HOST","symulacja bez ruchu sieciowego","offline simulation, no network traffic"],
    date:["","data i czas","date and time"],
    history:["","historia poleceń","command history"],
    projects:["","przejdź do projektów","open project directory"],
    about:["","o autorze","about the author"],
    contact:["","otwórz formularz kontaktowy","open contact form"],
    clear:["","wyczyść ekran","clear screen"],
    exit:["","zakończ powłokę","exit shell"],
    logout:["","wyloguj z pulpitu","log out of the desktop"],
    shutdown:["[now]","wyłącz sh4rOS","power off sh4rOS"],
    reboot:["","uruchom ponownie sh4rOS","restart sh4rOS"],
    forkbomb:["","Try me :)","Try me :)"]
  };
  function describe(name){
    if(!Object.hasOwn(manual,name))throw Error(tr("Nieznane polecenie. Wpisz help.","Unknown command. Type help."));
    const [args,pl,en]=manual[name];
    return (name+" "+args).padEnd(25)+tr(pl,en);
  }
  function resolve(path,home){
    const expanded=path.replace(/^~(?=\/|$)/,home);
    const parts=(expanded.startsWith("/")?expanded:cwd+"/"+expanded).split("/");
    const result=[];
    for(const part of parts){
      if(part==="..")result.pop();
      else if(part && part!==".")result.push(part);
    }
    return "/"+result.join("/");
  }
  function split(text){
    const words=[];
    let word="",quote="";
    for(const ch of text){
      if(quote){if(ch===quote)quote="";else word+=ch}
      else if(ch==='"'||ch==="'")quote=ch;
      else if(/\s/.test(ch)){if(word)words.push(word);word=""}
      else word+=ch;
    }
    if(quote)throw Error(tr("Domknij cudzysłów.","Missing closing quote."));
    if(word)words.push(word);
    return words;
  }
  const up=()=>{
    const s=Math.floor((Date.now()-os.started)/1000);
    return Math.floor(s/3600)+"h "+Math.floor(s/60)%60+"m "+s%60+"s";
  };
  function processes(name){
    const rows=["USER       PID  %CPU  %MEM  COMMAND","root         1   0.0   0.1  /sbin/init","root       412   0.1   0.2  sh4ros-session"];
    let pid=810;
    for(const [owner,frame] of os.sessions){
      rows.push(owner.padEnd(10)+String(pid++).padStart(4)+"   0.5   1.2  desktop");
      for(const win of frame.contentDocument?.querySelectorAll(".app-window:not([hidden])") ?? []){
        rows.push(owner.padEnd(10)+String(pid++).padStart(4)+"   0.2   0.3  "+win.id);
      }
    }
    rows.push(name.padEnd(10)+"1042   0.1   0.1  bash");
    return rows.join("\n");
  }
  // Match wildcards without evaluating a user-supplied regular expression.
  function matches(pattern,text){
    let i=0,j=0,star=-1,retry=0;
    while(j<text.length){
      if(pattern[i]==="*"){star=i++;retry=j}
      else if(pattern[i]==="?" || pattern[i]===text[j]){i++;j++}
      else if(star>=0){i=star+1;j=++retry}
      else return false;
    }
    return pattern.slice(i).split("").every(ch=>ch==="*");
  }
  async function search(files,path,pattern){
    const pending=[path],results=[];
    while(pending.length){
      const dir=pending.pop();
      if(matches(pattern,dir.split("/").pop()||"/"))results.push(dir);
      let entries;
      try{entries=await files.list(dir)}
      catch(e){results.push(dir+": "+e.message);continue}
      for(const entry of entries){
        const full=files.join(dir,entry.name);
        if(entry.directory)pending.push(full);
        else if(matches(pattern,entry.name))results.push(full);
      }
    }
    return results.join("\n");
  }
  async function execute(words,name=actor,elevated=false){
    const [cmd,...args]=words;
    const usage=()=>{throw Error(describe(cmd))};
    const files=filesFor(name);
    const path=value=>resolve(value,files.home);
    const arg=args.join(" ");
    const auth=event=>os.log("auth.log",event,name);
    if(!Object.hasOwn(manual,cmd))usage();
    if(!manual[cmd][0] && args.length)usage();
    switch(cmd){
      case "incident":openApp("incident");return;
      case "help":return Object.keys(manual).map(describe).join("\n")+"\n\n"+tr("↑ ↓ historia · Tab uzupełnia · wszystko jest symulacją","↑ ↓ history · Tab completes · all commands are simulated");
      case "man":return describe(arg);
      case "pwd":return cwd;
      case "whoami":return name;
      case "groups":return files.groups.join(" ");
      case "id":{
        const ids={...accounts,adm:4,sudo:27};
        const group=g=>ids[g]+"("+g+")";
        return "uid="+group(name)+" gid="+group(name)+" groups="+files.groups.map(group).join(",");
      }
      case "cd":
      case "projects":{
        const dir=cmd==="projects"?files.home+"/projects":path(arg||"~");
        const entries=await files.list(dir);
        cwd=dir;
        if(cmd==="projects")return entries.map(e=>e.name).join("\n");
        return;
      }
      case "ls":{
        const flags=args[0]?.startsWith("-")?args.shift():"";
        if(flags && !/^-[al]+$/.test(flags))usage();
        const dir=path(args.join(" "));
        const entries=[...await files.list(dir)];
        if(flags.includes("a"))entries.unshift({name:".",directory:true},{name:"..",directory:true});
        return entries.filter(e=>flags.includes("a")||!e.name.startsWith(".")).map(e=>{
          const label=e.name+(e.directory?"/":"");
          if(!flags.includes("l"))return label;
          const meta=files.stat(path(files.join(dir,e.name)),e.directory);
          return [meta.mode,meta.owner.padEnd(7),meta.group.padEnd(7),label].join(" ");
        }).join("\n");
      }
      case "cat":
      case "nano":
      case "head":
      case "tail":
      case "grep":{
        const insensitive=cmd==="grep" && args[0]==="-i";
        if(insensitive)args.shift();
        const needle=cmd==="grep"?args.shift():null;
        let n=10;
        if(["head","tail"].includes(cmd) && args[0]==="-n"){
          args.shift();
          if(!/^\d{1,6}$/.test(args[0]))usage();
          n=Number(args.shift());
        }
        if(!args.length)usage();
        const file=path(args.join(" "));
        const format=text=>{
          if(cmd==="cat")return text;
          const lines=text.replace(/\r?\n$/,"").split(/\r?\n/);
          if(cmd==="grep")return lines.filter(l=>insensitive?l.toLowerCase().includes(needle.toLowerCase()):l.includes(needle)).join("\n");
          return (cmd==="head"?lines.slice(0,n):n?lines.slice(-n):[]).join("\n");
        };
        const language=os.lang;
        const text=await files.read(file);
        if(cmd==="nano")return simulation.nano(file,text);
        if(caseAsset(file,"en"))return {file,files,format,text,language};
        return format(text);
      }
      case "find":{
        const i=args.indexOf("-name");
        if(i!==-1 && i!==args.length-2)usage();
        return search(files,path((i<0?args:args.slice(0,i)).join(" ")),i<0?"*":args[i+1]);
      }
      case "su":{
        if(args[0]==="-")args.shift();
        const target=args[0]||"root";
        if(args.length>1 || stack.length>=10)usage();
        if(!Object.hasOwn(accounts,target)){
          auth("su failed target=unknown");
          throw Error(tr("Konto nie istnieje.","Unknown user."));
        }
        if(name!=="root" && target!==name && !(await simulation.password(target))){
          auth("su failed target="+target);
          throw Error(tr("Odmowa dostępu.","Access denied."));
        }
        auth("su opened target="+target);
        os.set("case:account:"+target,"1");
        stack.push({actor,cwd});
        actor=target;
        cwd=filesFor(actor).home;
        return;
      }
      case "sudo":{
        const target=Object.hasOwn(manual,args[0])?args[0]:"unknown";
        auth("sudo requested command="+target);
        if(elevated || !args.length || ["sudo","su","cd","projects","exit","history"].includes(target))usage();
        if(name!=="root" && (!files.groups.includes("sudo") || !(await simulation.password(name)))){
          auth("sudo denied");
          throw Error(tr("sudo: brak uprawnień","sudo: permission denied"));
        }
        auth("sudo authorized command="+target);
        return execute(args,"root",true);
      }
      case "hostname":return "sh4ros";
      case "uname":
        if(arg && arg!=="-a")usage();
        return arg?"Linux sh4ros 6.8.0-sh4r #1 SMP x86_64 GNU/Linux":"Linux";
      case "uptime":return "up "+up()+", "+os.sessions.size+" users, load average: 0.12, 0.08, 0.04";
      case "neofetch":return name+"@sh4ros\nOS: sh4rOS 1.0.0 Ursus x86_64\nKernel: 6.8.0-sh4r\nUptime: "+up()+"\nCPU: AMD Ryzen 7 5800X\nGPU: NVIDIA GeForce RTX 3070\nMemory: 8688 / 32768 MiB";
      case "ps":
        if(arg && arg!=="aux")usage();
        return processes(name);
      case "top":return simulation.top(()=>new Date().toLocaleTimeString()+" · up "+up()+"\n\n"+processes(name));
      case "ip":
        if(arg!=="a")usage();
        return "1: lo: <LOOPBACK,UP>\n   inet 127.0.0.1/8\n   inet6 ::1/128\n2: eth0: <BROADCAST,UP>\n   inet 192.0.2.42/24";
      case "ping":{
        let count=4;
        if(args[0]==="-c"){args.shift();count=Number(args.shift())}
        if(!Number.isInteger(count)||count<1||count>10||args.length!==1||!/^[-a-z0-9.:]{1,253}$/i.test(args[0]))usage();
        const host=args[0];
        return ["[DEMO] PING "+host,...Array.from({length:count},(_,i)=>"64 bytes from "+host+": icmp_seq="+(i+1)+" ttl=64 time="+(1+i%3/10).toFixed(1)+" ms"),count+" transmitted, "+count+" received, 0% packet loss"].join("\n");
      }
      case "date":return new Date().toLocaleString(tr("pl-PL","en-GB"));
      case "history":return history.map((line,i)=>(i+1)+"  "+line).join("\n");
      case "about":return portfolioContent.read("about-me.md");
      case "contact":openApp("contact");return;
      case "clear":log.replaceChildren();return;
      case "exit":
        if(stack.length){
          auth("su closed");
          ({actor,cwd}=stack.pop());
        }else panel.querySelector("[data-close]").click();
        return;
      case "shutdown":
      case "reboot":
      case "logout":
        if(arg && arg!=="now")usage();
        if(cmd!=="logout" && name!=="root")throw Error(tr("Wymagane uprawnienia root.","Root required."));
        os.sessionAction(user,cmd);
        return;
      case "forkbomb":return simulation.overload();
    }
  }

  function styled(text,className){
    const span=document.createElement("span");
    span.className=className;
    span.textContent=text;
    return span;
  }
  // Refresh only previously displayed case documents, without executing shell commands.
  const documents=new WeakMap();
  async function translateDocument(line,doc,cache){
    const language=os.lang;
    if(doc.language===language)return;
    try{
      if(!cache.has(doc.file))cache.set(doc.file,doc.files.read(doc.file,{language}));
      const text=await cache.get(doc.file);
      if(!line.isConnected || language!==os.lang)return;
      line.textContent=doc.format(text);
      doc.language=language;
    }catch(error){
      if(language===os.lang){
        line.textContent=error.message;
        doc.language=null;
      }
    }
  }
  window.addEventListener("localechange",()=>{
    const cache=new Map();
    for(const line of log.children){
      const doc=documents.get(line);
      if(doc)translateDocument(line,doc,cache);
    }
  });
  function print(...parts){
    const line=document.createElement("div");
    line.append(...parts);
    log.append(line);
    while(log.childElementCount>300)log.firstElementChild.remove();
    return line;
  }
  function updatePrompt(){
    const home=filesFor(actor).home;
    prompt.querySelector(".prompt-host").textContent=actor+"@sh4ros";
    prompt.lastChild.data=actor==="root"?"#":"$";
    promptPath.textContent=cwd===home || cwd.startsWith(home+"/")?"~"+cwd.slice(home.length):cwd;
  }
  form.addEventListener("submit",async event=>{
    event.preventDefault();
    const line=input.value.trim();
    if(!line || input.readOnly)return;
    const past=styled("", "shell-prompt");
    past.append(...Array.from(prompt.childNodes,node=>node.cloneNode(true)));
    print(past," ",styled(line,"term-command"));
    input.value="";
    input.readOnly=true;
    history.push(line);
    if(history.length>200)history.shift();
    position=history.length;
    draft="";
    try{
      const result=await execute(split(line));
      if(typeof result==="string")print(result);
      else if(result?.format){
        const line=print(result.format(result.text));
        documents.set(line,result);
        translateDocument(line,result,new Map());
      }
    }catch(error){
      print(styled(error.message,"term-error"));
    }finally{
      updatePrompt();
      input.readOnly=false;
      form.parentElement.scrollTop=form.parentElement.scrollHeight;
    }
  });

  input.addEventListener("keydown",async event=>{
    if(input.readOnly)return;
    if(event.key==="ArrowUp" || event.key==="ArrowDown"){
      event.preventDefault();
      if(position===history.length)draft=input.value;
      position=Math.max(0,Math.min(history.length,position+(event.key==="ArrowUp"?-1:1)));
      input.value=history[position]??draft;
      input.setSelectionRange(input.value.length,input.value.length);
      return;
    }
    const original=input.value;
    if(event.key!=="Tab" || event.shiftKey || !original || input.selectionStart!==original.length)return;
    const match=/^(ls|cd|cat|head|tail|nano|find)\s+(.*)$/.exec(original);
    if(!match && /\s/.test(original))return;
    event.preventDefault();
    let prefix="", fragment=original, options=Object.keys(manual);
    if(match){
      const offset=match[2].lastIndexOf("/")+1;
      const parent=match[2].slice(0,offset);
      prefix=match[1]+" "+parent;
      fragment=match[2].slice(offset);
      try{
        const files=filesFor(actor);
        options=(await files.list(resolve(parent,files.home)))
          .filter(e=>(match[1]!=="cd" || e.directory) && (fragment.startsWith(".") || !e.name.startsWith(".")))
          .map(e=>e.name+(e.directory?"/":""));
      }catch{return}
    }
    if(input.value!==original)return;
    const choices=options.filter(value=>value.startsWith(fragment));
    if(choices.length===1)input.value=prefix+choices[0];
    if(choices.length>1)print(choices.join("  "));
  });
  panel.querySelector("[data-close]").addEventListener("click",()=>{
    if(!stack.length)return;
    os.log("auth.log","su session ended",actor);
    actor=user;
    cwd=systemFiles.home;
    stack.length=0;
    log.replaceChildren();
    history.length=position=0;
    draft=input.value="";
    updatePrompt();
  });
  updatePrompt();
  if(user!=="guest" && !matchMedia("(max-width: 600px)").matches)openApp("terminal");
})();
