"use strict";

(() => {
  const $=s=>document.querySelector(s);
  function node(tag,text,cls){
    const el=document.createElement(tag);
    if(text!==undefined)el.textContent=text;
    if(cls)el.className=cls;
    return el;
  }
  const button=(label,action)=>createButton(label,action);
  const base=p=>p.split("/").pop();
  const file=name=>casePaths.find(p=>base(p)===name);
  const get=k=>os.get("case:"+k);
  const set=(k,v)=>os.set("case:"+k,v);
  const seen=p=>get("seen:"+p)==="1";
  const portfolio=$("#portfolio-card");
  const opener=$("#portfolio-open");
  opener.hidden=user!=="guest";
  opener.onclick=()=>{
    const head=node("header");
    head.append(node("strong","Szymon Harciarek"),button(tr("Zamknij","Close"),()=>portfolio.close()));
    const tabs=node("nav"), content=node("article");
    const email=node("a","sh4rcybersecurity@gmail.com");
    email.href="mailto:"+email.textContent;
    portfolio.replaceChildren(head,tabs,content,email);
    portfolio.showModal();
    let revision=0;
    async function show(tab,load){
      const token=++revision;
      for(const b of tabs.children)b.setAttribute("aria-pressed",String(b===tab));
      content.replaceChildren(node("p",tr("Wczytywanie…","Loading…")));
      try{
        const items=await load();
        if(token===revision){content.replaceChildren(...items);content.scrollTop=0}
      }catch{if(token===revision)content.textContent=tr("Nie można wczytać dokumentu.","Document unavailable.")}
    }
    const add=(name,load)=>{
      const tab=button(name,()=>show(tab,load));
      tabs.append(tab);
    };
    const read=path=>systemFiles.read(systemFiles.desktop+"/"+path);
    add(tr("O mnie","About"),async()=>[node("pre",await read("O mnie.txt"))]);
    add(tr("Doświadczenie i certyfikaty","Experience & certificates"),async()=>{
      const text=await read("Doświadczenie i certyfikaty.txt");
      return [node("pre",text.includes("[Stanowisko lub rola]")?tr("Sekcja w przygotowaniu.","This section is in progress."):text)];
    });
    add(tr("Umiejętności","Skills"),async()=>{
      const entries=await systemFiles.list(systemFiles.desktop+"/Skills");
      return Promise.all(entries.filter(e=>e.name.endsWith(".txt")).map(async e=>{
        const details=node("details");
        details.append(node("summary",e.name.slice(0,-4)),node("pre",await read("Skills/"+e.name)));
        return details;
      }));
    });
    add(tr("Projekty","Projects"),async()=>Promise.all(Array.from(await projectFiles.list(),async ([name,src])=>{
      const section=node("section");
      const text=await projectFiles.read(src);
      section.append(node("h3",name),src.endsWith(".md")?renderMarkdown(text):node("pre",text));
      return section;
    })));
    tabs.firstChild.click();
  };

  const panel=$("#incident"), nav=$("#case-nav"), view=$("#case-view");
  const tools=["Case Manager","Log Viewer","Mini SIEM","Network Monitor","Mail Client","Metadata Viewer","Hex Viewer","Decryption Utility","Hash Utility","Incident Report","Shift Handbook"];
  let tab=0;
  let practice=false;
  const practiceDraft=new Map();
  const root=user==="root";
  const analyst=["user","sh4r","root"].includes(user);
  const recovered=()=>get("archive")==="1";
  function available(p){
    if(!systemFiles.stat(p).allowed)return false;
    if(systemFiles.sealed(p))return false;
    if(p.startsWith("/home/guest/Downloads/") && systemFiles.inTrash(base(p)))return false;
    if(p.startsWith("/var/log/") && !analyst)return false;
    return true;
  }
  function select(options,label){
    const el=node("select");
    el.ariaLabel=label;
    for(const [value,name] of options)el.add(new Option(name,value));
    return el;
  }
  function field(hint){
    const input=node("input");
    input.placeholder=input.ariaLabel=hint;
    input.autocomplete="off";
    input.maxLength=100;
    return input;
  }
  function result(parent){
    const text=node("p","","case-feedback");
    text.setAttribute("role","status");
    parent.append(text);
    return text;
  }
  const supportingFiles=["0xDEAD_report.md","access.log","auth.log","syslog","argus_observations.txt"];
  const missingRecords=()=>[...new Set([...supportingFiles,...questions.flatMap(q=>q.slice(5))])].filter(name=>!seen(file(name)));

  // A hint panel belongs to its current view. It never advances the investigation.
  function addHints(pane,index,hint){
    if(get("ending") && !practice && (index===0 || index===9))return;
    const topics={
      guest:[
        ["Pierwszy dostęp","First access"],
        ["Polecenie mówi o utylizacji. Co ktoś już próbował usunąć?","The order mentions disposal. What has someone already tried to delete?"],
        ["Na pulpicie guest przywróć oba pliki z kosza. Przeczytaj je w Downloads. „Dom” to katalog domowy. Włącz widok ukrytych plików.","On guest, restore both items from Trash and read them in Downloads. Home is a directory. Show hidden files there."],
        ["W /home/guest/.recovery/courier.txt odszukaj drugą wizytę kuriera. Połącz kod stanowiska, znak - i numer plomby. Przełącz użytkownika na user. Hasło to IR-17-402.","Find the courier’s second visit in /home/guest/.recovery/courier.txt. Join the station ID and seal number with a hyphen. Switch to user with password IR-17-402."]
      ],
      handbook:[
        ["Dokumentacja i triage","Documentation and triage"],
        ["Porównaj kierunek ruchu i czas zdarzenia z zakresem zaplanowanych prac.","Compare traffic direction and event time with scheduled work."],
        ["Sprawdź Tickets, mapę i network_segments.md. Dla alertów spoza sieci otwórz shift_register.txt. Zasady oceny są w incident_response.md.","Read Tickets, the map and network_segments.md. For other alerts see shift_register.txt. See incident_response.md for confidence levels."],
        ["Triage w kolejności alertów · HD-392, SEC-118, CH-69, CH-71, CH-72, eskalacja IR. Źródło skanu i cel eksportu mają różne adresy.","Triage in order · HD-392, SEC-118, CH-69, CH-71, CH-72, escalate to IR. The probe source differs from the export destination."]
      ],
      timeline:[
        ["Chronologia","Timeline"],
        ["Porównaj wyjście człowieka z budynku z końcem sesji jego laptopa. To dwa różne zapisy.","Compare the badge exit with the laptop disconnect. These are separate records."],
        ["Na koncie user otwórz raport w /var/log/incident. W Podręczniku zmiany sprawdź mapę. Przy ocenie alertów wybierz temat „Dokumentacja i triage”. W Mini SIEM odszukaj S9 w vpn.log. Filtruj po przydzielonym adresie ip, a potem po nazwie hosta SSH. Czas nawiązania VPN różni się od czasu udanego logowania.","On user, open the report in /var/log/incident. Check the shift map. For alerts select the Documentation and triage hint topic. In Mini SIEM find S9 in vpn.log, then search the leased ip and the SSH hostname. VPN connection and successful login have different times."],
        ["S9 → 10.8.0.44 → srv-archive-01. Wyjście 20:15 · access.log. Logowanie 21:41, root 21:42 i blokada 22:10 · auth.log. Audyt 21:44 i BP-7 21:51 · syslog. Eksport 21:46 · firewall.log. Zamknięcie 22:24 · revisions.csv. Kliknij Porównaj oś czasu. Dodatkowe zdarzenia · 19:58 revisions.csv, 21:37 access.log, 21:40 vpn.log, 21:54 access.log, 21:57 revisions.csv.","S9 → 10.8.0.44 → srv-archive-01. Exit 20:15 · access.log. Login 21:41, root 21:42, suspension 22:10 · auth.log. Audit 21:44 and BP-7 21:51 · syslog. Export 21:46 · firewall.log. Closure 22:24 · revisions.csv. Click Check timeline. Extra events · 19:58 revisions.csv, 21:37 access.log, 21:40 vpn.log, 21:54 access.log, 21:57 revisions.csv."]
      ],
      admin:[
        ["Konto administratora","Administrator account"],
        ["Która wersja dokumentu powstała przed incydentem? Ktoś z poprzedniej zmiany też zauważył różnicę.","Which revision predates the incident? The previous analyst noticed a difference too."],
        ["Porównaj /var/log/incident/revisions.csv z raportem. W Mail Client na profilu user odszukaj dispatch.eml.","Compare /var/log/incident/revisions.csv with the report. Open dispatch.eml in Mail Client on user."],
        ["W menu zasilania wybierz Przełącz użytkownika. Wpisz sh4r jako login i hasło. Polecenie su zmienia tylko konto powłoki.","Choose Switch user in the power menu. Enter sh4r for both fields. The su command only changes the shell account."]
      ],
      archive:[
        ["Archiwum","Archive"],
        ["Administrator zachował historię swojej pracy. Nie musisz uruchamiać podejrzanego programu.","The administrator left a record of his work. You can avoid running the suspicious program."],
        ["Na koncie sh4r przejrzyj Documents, w tym argus_observations.txt. W katalogu domowym przeczytaj .bash_history. Porównaj nazwy paczki w .backup i archiwum w .evidence.","On sh4r read Documents, including argus_observations.txt. Read .bash_history in the home directory. Compare .backup and .evidence."],
        ["Otwórz .backup/Backstage-Pass.txt, .backup/Backstage-Pass.conf i .evidence/evidence.archive.enc. W Decryption Utility wpisz 0xDEAD-ARGUS. Słowo obiecuje odblokowuje tylko pulpit.","Read .backup/Backstage-Pass.txt, .backup/Backstage-Pass.conf and .evidence/evidence.archive.enc. Enter 0xDEAD-ARGUS in Decryption Utility. The word obiecuje only unlocks the desktop."]
      ],
      vault:[
        ["Depozyt i integralność","Vault and integrity"],
        ["Kto może zatwierdzić utylizację? W nagłówku odzyskanego archiwum znajdziesz zasadę logowania.","Who can authorize disposal? The recovered archive header explains the login convention."],
        ["Zaloguj się na pulpicie superużytkownika. Przeczytaj final_report.md i włącz ukryte pliki. Przejrzyj oba katalogi w .classified.","Sign in to the superuser desktop. Read final_report.md, show hidden files and inspect both directories in .classified."],
        ["Po odzyskaniu archiwum przełącz konto na root z hasłem root. Sprawdź sześć plików w Hash Utility. Porównaj OP-44 z identities.csv i original_audit.log.","After recovery switch to root with password root. Check all six files in Hash Utility. Compare OP-44 with identities.csv and original_audit.log."]
      ],
      report:[
        ["Raport i źródła","Report and sources"],
        ["Rozdziel trzy role. Kto wydał polecenie, kto siedział przy konsoli i do kogo należało konto?","Separate three roles. Who gave the order, who used the console and who owned the account?"],
        ["W Podręczniku zmiany otwórz Procedures/escalation_matrix.md. Każda odpowiedź wymaga źródła. Otwórz dokument w eksploratorze lub terminalu, potem kliknij Odśwież źródła. Sprawdź też podstawową chronologię w Mini SIEM.","Open Procedures/escalation_matrix.md in the Shift Handbook. Each answer needs a citation. Read the file in the explorer or terminal, then refresh sources. Confirm the core timeline in Mini SIEM."],
        ["Klucz raportu · sprawdź też integralność dowodów.","Report key · verify evidence integrity as well."]
      ],
      verdict:[
        ["Decyzja końcowa","Final decision"],
        ["Zanim zdecydujesz, porównaj to, co każda ze stron chce dostać w zamian za pomoc.","Before deciding, compare what each party wants in exchange for help."],
        ["Porównaj obsidian.eml z settlement.eml. Istnieje jeszcze jedna możliwość związana z indeksem bazy.","Compare obsidian.eml with settlement.eml. The database index points to another possibility."],
        ["Odczytaj /root/.classified/ARGUS/surveillance_database.enc. Wróć do Incident Report i wpisz JANUS-9 w Custodian override. Możesz jeszcze wrócić przed potwierdzeniem.","Read /root/.classified/ARGUS/surveillance_database.enc. Return to Incident Report and enter JANUS-9 in Custodian override. You can go back until you confirm."]
      ]
    };
    function suggest(){
      if(index===9 && practice)return "report";
      if(index===9 && get("signed"))return "verdict";
      if(!get("started"))return "guest";
      if(index===10)return "handbook";
      if(index===2 || index===3)return "timeline";
      if(index===7 && !recovered())return "archive";
      if(recovered()){
        if(!root)return "vault";
        if(!timelineConfirmed())return "timeline";
        if(index===9)return "report";
        if(index===8 || vault.some(p=>!verified(p)))return "vault";
        return "report";
      }
      if(user==="sh4r" || user==="hannah" || root)return "archive";
      if(user==="guest" && !get("account:user"))return "guest";
      return timelineConfirmed()?"admin":"timeline";
    }
    const box=node("div",undefined,"case-hints");
    const toggle=button(tr("Podpowiedź","Hint"),()=>{
      box.hidden=!box.hidden;
      toggle.setAttribute("aria-expanded",String(!box.hidden));
      if(!box.hidden){
        topic.value=suggest();
        show(1);
      }
    });
    toggle.className="hint-toggle";
    toggle.setAttribute("aria-expanded","false");
    toggle.setAttribute("aria-controls","case-hints");
    box.id="case-hints";
    box.hidden=true;
    const topic=select(Object.entries(topics).map(([k,v])=>[k,tr(...v[0])]),tr("Temat podpowiedzi","Hint topic"));
    const text=node("p");
    text.setAttribute("aria-live","polite");
    const next=button("",()=>show(level+1));
    let level=1;
    function show(n){
      level=n;
      box.dataset.level=n;
      text.textContent=n+"/3 · "+tr(...topics[topic.value][n]);
      if(topic.value==="report" && n>=2){
        if(n===3){
          const answers=questions.map(([pl,en,a,b,correct,...files],i)=>(i+1)+". "+tr(a,b).split("|")[correct]+" · "+files.join(" + "));
          const ratings=assessments.map(([, ,key])=>levels().find(([id])=>id===key)[1]);
          text.append(node("strong",answers.join("\n")+"\n"+tr("Pewność","Confidence")+" · "+ratings.join(" / ")));
        }
        const missing=missingRecords();
        if(missing.length)text.append(node("strong",tr("Brakuje w aktach · ","Missing from the case · ")+missing.map(file).join(", ")));
        if(!timelineConfirmed())text.append(node("strong",tr("Potwierdź podstawową chronologię w Mini SIEM.","Confirm the core timeline in Mini SIEM.")));
      }
      next.textContent=n===1?tr("Dokładniejsza wskazówka","More detail"):tr("Pokaż rozwiązanie","Reveal solution");
      next.hidden=n===3;
    }
    topic.onchange=()=>show(1);
    box.append(topic,text,next);
    const heading=pane.querySelector("h2");
    const bar=node("div",undefined,"case-heading");
    heading.before(bar);
    bar.append(heading,toggle);
    bar.after(box);
    if(hint && Object.hasOwn(topics,hint.topic)){
      box.hidden=false;
      toggle.setAttribute("aria-expanded","true");
      topic.value=hint.topic;
      show(hint.level);
    }
  }
  // Only restore transient controls when redrawing the same tool. Never replay actions.
  function refreshTool(){
    if(panel.hidden)return;
    const hint=view.querySelector("#case-hints:not([hidden])");
    const state={
      hint:hint && {topic:hint.querySelector("select").value,level:Number(hint.dataset.level)},
      expanded:new Set(Array.from(view.querySelectorAll("details[open]"),el=>el.dataset.record)),
      drafts:new Map(Array.from(view.querySelectorAll("[data-draft]"),el=>[el.dataset.draft,el.value])),
      decision:view.querySelector("article")?.dataset.decision
    };
    open(tab,state);
  }
  function restore(control,key,state){
    control.dataset.draft=key;
    if(state.drafts?.has(key)){
      const value=state.drafts.get(key);
      if(!control.options || Array.from(control.options).some(option=>option.value===value))control.value=value;
    }
  }
  function open(index,state={}){
    if(!get("started"))index=0;
    tab=index;
    nav.replaceChildren();
    tools.forEach((name,i)=>{
      const b=button(i===10?tr("Podręcznik zmiany",name):name,()=>open(i));
      b.disabled=i!==0 && !get("started");
      b.setAttribute("aria-pressed",String(i===index));
      nav.append(b);
    });
    nav.children[index].scrollIntoView({block:"nearest",inline:"nearest"});
    const pane=node("article");
    view.replaceChildren(pane);
    view.scrollTop=0;
    pane.append(node("small","ACHERON SYSTEMS   /   IR-17   /   "+user+"@sh4ros"),node("h2",nav.children[index].textContent));
    addHints(pane,index,state.hint);
    if(index===0)return dossier(pane,state);
    if(index===10)return handbook(pane,state);
    if(index===9)return report(pane,state);
    if(index===7)return decrypt(pane,state);
    if(index===8)return verify(pane);
    if(index===2 || index===3)return correlate(pane,index===3,state);
    reader(pane,index,state);
  }
  function dossier(pane,state){
    if(get("ending"))return epilogue(pane,get("ending"));
    const card=node("div",undefined,"case-cover");
    card.append(node("small",tr("INCYDENT   /   ZAMKNIĘTY   /   17 XI 2026","INCIDENT   /   CLOSED   /   17 NOV 2026")),node("h1","0xDEAD"),
      node("strong",tr("Dowody są prawdziwe. Wniosek jest fałszywy.","The evidence is real. The conclusion is not.")));
    const brief=node("details",undefined,"case-intro");
    const briefing=node("div",tr("Wczytywanie…","Loading…"));
    brief.dataset.record="brief";
    brief.open=state.expanded?.has("brief") ?? !get("started");
    brief.append(node("summary",tr("README · Polecenie służbowe IR-17","README · Work order IR-17")),briefing);
    pane.append(card,brief);
    const path="/opt/0xDEAD/README.md";
    systemFiles.read(path).then(text=>briefing.replaceChildren(renderMarkdown(text)))
      .catch(error=>briefing.textContent=error.message);
    if(!get("started")){
      pane.append(button(tr("Otwórz sprawę","Reopen case"),()=>{set("started","1");open(0)}));
      return;
    }
    pane.append(node("small",tr("Profile użyte w kopii","Profiles used in this image")+" · "+Object.keys(os.users).filter(u=>get("account:"+u)).join(" / ")));
    if(user==="user" || root)pane.append(button(tr("Podręcznik zmiany · mapa, procedury, zgłoszenia","Shift handbook · map, procedures, tickets"),()=>open(10)));
    const evidence=casePaths.filter(seen);
    pane.append(button(tr("Odśwież akta","Refresh case"),()=>open(0)));
    pane.append(node("h3",tr("Zebrane materiały","Collected records")+" · "+evidence.length));
    if(!evidence.length)pane.append(node("p",tr("Odczytane dokumenty sprawy trafiają tutaj automatycznie. Uprawnienia narzędzi zależą od konta na pulpicie.","Case files are registered when read. Tools use the desktop account’s permissions.")));
    for(const path of evidence){
      const row=node("details");
      row.dataset.record=path;
      row.open=state.expanded?.has(path) ?? false;
      row.append(node("summary",(verified(path)?"✓ ":"")+base(path)));
      const text=node("pre",path);
      row.append(text);
      row.ontoggle=async()=>{
        if(!row.open)return;
        try{text.textContent=path+"\n\n"+await systemFiles.read(path)}
        catch(e){text.textContent=path+"\n"+e.message}
      };
      pane.append(row);
    }
    const notes=node("textarea");
    const notice=node("small",tr("Notes jest wspólny dla wszystkich profili sh4rOS w tej przeglądarce. Nie wpisuj danych osobowych ani haseł.","All sh4rOS profiles in this browser share these notes. Keep personal data and passwords out."));
    notice.id="case-notes-info";
    notes.setAttribute("aria-describedby",notice.id);
    notes.placeholder=tr("Notatki ze śledztwa","Case notes");
    notes.ariaLabel=notes.placeholder;
    notes.maxLength=4000;
    notes.value=(get("notes")||"").slice(0,notes.maxLength);
    notes.oninput=()=>set("notes",notes.value);
    pane.append(notes,notice);
    if(timelineConfirmed())pane.append(node("p",tr("Chronologia potwierdzona.","Timeline confirmed.")));
    if(recovered())pane.append(node("p",tr("Archiwum odzyskane · /root/.classified","Archive recovered · /root/.classified")));
  }

  function reader(pane,index,state){
    const paths=casePaths.filter(p=>available(p) && (index===1?(p.endsWith(".log")||base(p)==="syslog"):index===4?p.endsWith(".eml"):seen(p)||p.endsWith("0xDEAD_report.md")));
    if(!paths.length)return pane.append(node("p",tr("Brak dostępnych materiałów na tym koncie.","No records available for this account.")));
    const picker=select(paths.map(p=>[p,p]),tools[index]);
    const filter=field(tr("Filtruj tekst","Filter text"));
    const output=node("pre");
    restore(picker,"file",state);
    restore(filter,"filter",state);
    pane.append(picker);
    if(index===1)pane.append(filter);
    pane.append(output);
    let source="";
    function draw(){
      if(index===6){
        const bytes=new TextEncoder().encode(source);
        const lines=[];
        for(let i=0;i<bytes.length;i+=16){
          const chunk=Array.from(bytes.slice(i,i+16));
          lines.push(i.toString(16).padStart(6,"0")+"  "+chunk.map(n=>n.toString(16).padStart(2,"0")).join(" ").padEnd(47)+"  "+chunk.map(n=>n>31&&n<127?String.fromCharCode(n):".").join(""));
        }
        output.textContent=lines.join("\n");
      }else if(index===5){
        const path=picker.value;
        const meta=systemFiles.stat(path);
        output.textContent=[path,meta.owner+" : "+meta.group+"   "+meta.mode,new TextEncoder().encode(source).length+" B · UTF-8",
          path.endsWith("0xDEAD_report.md")?"Created 2026-11-17T19:58:02.000Z · Modified 2026-11-17T22:24:00.000Z\nAuthor VH-01 · revisions.csv":path.includes("Backstage-Pass")?"Build BP-7 · ws-exec-44 · 21:51 UTC":"",source.split("\n")[0]].join("\n");
      }else output.textContent=source.split("\n").filter(l=>l.toLowerCase().includes(filter.value.toLowerCase())).join("\n");
    }
    async function load(){
      const path=picker.value;
      try{
        const text=await systemFiles.read(path,{archiveOnly:true});
        if(path!==picker.value)return;
        source=text;
        draw();
      }catch(e){output.textContent=e.message}
    }
    filter.oninput=draw;
    picker.onchange=load;
    load();
  }

  function handbook(pane,state){
    if(user!=="user" && !root){
      pane.append(node("p",tr("Dokumentacja zmiany jest dostępna na profilach user i root.","Use the user or root desktop for the shift handbook.")));
      return;
    }
    const docs=casePaths.filter(p=>p.startsWith("/home/user/") || p.startsWith("/var/log/incident/"));

    const picker=select(docs.map(p=>[p,p.replace("/home/user/Documents/","").replace("/var/log/incident/","Incident/")]),tr("Dokument","Document"));
    const body=node("div",undefined,"shift-document");
    async function load(){
      const path=picker.value;
      body.textContent=tr("Wczytywanie…","Loading…");
      try{
        const text=await systemFiles.read(path);
        if(path!==picker.value)return;
        if(path.endsWith("/network_topology.svg")){
          const img=node("img");
          img.src=caseAsset(path) ?? "./system"+path;
          img.alt=tr("Mapa sieci. Opis połączeń w network_segments.md.","Network map. See network_segments.md for details.");
          body.replaceChildren(img);
        }else body.replaceChildren(path.endsWith(".md")?renderMarkdown(text):node("pre",text));
      }catch(e){if(path===picker.value)body.textContent=e.message}
    }
    picker.value=file("Intake.txt");
    restore(picker,"document",state);
    picker.onchange=load;
    pane.append(picker,body);
    load();
  }

  function triage(pane,state){
    const box=node("details");
    box.dataset.record="triage";
    box.open=state.expanded?.has("triage") ?? false;
    box.append(node("summary",tr("Triage · sprawdź poboczne alerty (opcjonalne)","Triage · review secondary alerts (optional)")),
      node("p",tr("Dopasuj wpis w kolejce lub pozostaw zdarzenie do eskalacji. Zajrzyj do Tickets w Podręczniku zmiany.","Match a ticket or escalate the event. See Tickets in the Shift Handbook.")));
    const options=[["","—"],...["HD-392","SEC-118","CH-69","CH-71","CH-72"].map(id=>[id,id]),["IR",tr("Eskaluj do IR","Escalate to IR")]];
    const alerts=[
      ["15:02 · fin07 / 10.7.3.27","HD-392","Klient księgowości zapamiętał stare hasło.","Finance client used a stale password."],
      ["20:47 · LAB-07 / DENIED","SEC-118","Dodatkowy patrol pomylił czytniki.","The relief guard used the wrong reader."],
      ["20:48 · srv-files-01 / indexer","CH-69","Przerwa mieści się w oknie prac.","The interruption matches the maintenance window."],
      ["21:39 · 2 GiB → 192.0.2.8","CH-71","Magazyn potwierdził odbiór bloku.","The backup recipient acknowledged the block."],
      ["21:41 · 203.0.113.9 → K44","CH-72","Kontrolowana próba została odrzucona.","The planned probe was blocked."],
      ["21:46 · 842 MiB → 203.0.113.81","IR","Brak zgodnego zgłoszenia. Kierunek ruchu ma znaczenie.","No matching ticket. Check the direction of traffic."]
    ];
    const checks=alerts.map(([label,expected,pl,en],i)=>{
      const row=node("section");
      const pick=select(options,label);
      const feedback=node("small");
      pick.value=get("alert:"+i)||"";
      pick.onchange=()=>{set("alert:"+i,pick.value);feedback.textContent=""};
      row.append(node("strong",label),pick,feedback);
      box.append(row);
      return ()=>{
        feedback.textContent=pick.value===expected?"✓ "+tr(pl,en):tr("Sprawdź zakres i czas zgłoszenia.","Review ticket scope and time.");
      };
    });
    box.append(button(tr("Sprawdź klasyfikację","Check triage"),()=>checks.forEach(check=>check())));
    pane.append(box);
  }

  function logBrowser(pane,names,rows,skipped,state){
    const filter=field(tr("Szukaj, np. sh4r 21:41","Search, e.g. sh4r 21:41"));
    const source=select([["",tr("Wszystkie źródła","All sources")],...names.map(n=>[n,n])],tr("Źródło","Source"));
    const mode=select([["normal",tr("Widok SIEM","SIEM view")],["raw",tr("Surowe wpisy","Raw events")]],tr("Widok","View"));
    const controls=node("div",undefined,"log-filters");
    const count=node("small");
    count.setAttribute("role","status");
    const output=node("pre",undefined,"log-results");
    output.tabIndex=0;
    restore(source,"source",state);
    restore(mode,"mode",state);
    restore(filter,"filter",state);
    function draw(){
      const tokens=filter.value.trim().toLowerCase().split(/\s+/);
      const matches=rows.filter(row=>(!source.value || source.value===row.name) && tokens.every(term=>row.search.includes(term)));
      count.textContent=matches.length+" / "+rows.length+tr(" zdarzeń · czas UTC · plik:wiersz"," events · UTC · file:line");
      output.textContent=matches.map(row=>mode.value==="raw"?row.raw:row.label).join("\n") || tr("Brak wyników.","No results.");
      output.scrollTop=0;
      output.scrollLeft=0;
    }
    filter.oninput=source.onchange=mode.onchange=draw;
    controls.append(source,mode,filter,button(tr("Wyczyść filtry","Clear filters"),()=>{
      source.value=filter.value="";draw();
    }));
    pane.append(controls,count,output);
    if(skipped)pane.append(node("p",tr("Pominięte wiersze poza zakresem lub nierozpoznane: ","Unrecognized or out-of-scope lines: ")+skipped));
    pane.append(node("small",tr("Spacja łączy warunki, np. user=sh4r 21:41. Numer tunelu znajdziesz na bramie VPN. Dalej śledź przydzielony adres ip. Zapora podaje czas zakończenia przepływu.","Space combines terms, e.g. user=sh4r 21:41. Tunnel IDs belong to the VPN gateway. Follow the leased ip. Firewall times mark flow completion.")));
    draw();
  }

  // Older saves confirmed times alone. Keep the times, but require citations before signing.
  const timelineConfirmed=()=>get("timeline")==="cited";
  async function correlate(pane,network,state){
    if(!analyst)return pane.append(node("p",tr("Wymagana grupa adm.","Group adm required.")));
    const names=network?["vpn.log","firewall.log"]:["vpn.log","firewall.log","access.log","auth.log","syslog","revisions.csv"];
    pane.append(node("p","17 NOV 2026 · UTC"));
    const imports=await Promise.all(names.map(async name=>{
      try{
        const text=await systemFiles.read(file(name),{archiveOnly:true});
        return incidentLogs.importFile(name,text);
      }catch(e){
        pane.append(node("p",name+" · "+e.message));
        return {rows:[],skipped:0};
      }
    }));
    const rows=imports.flatMap(item=>item.rows).sort((a,b)=>a.clock.localeCompare(b.clock));
    logBrowser(pane,names,rows,imports.reduce((n,item)=>n+item.skipped,0),state);
    if(network)return;
    triage(pane,state);
    const events=[
      ["Eksport","Export","21:46",["firewall.log"]],
      ["Wyjście karty SH-17","SH-17 badge exit","20:15",["access.log"]],
      ["Zamknięcie raportu","Report closed","22:24",["0xDEAD_report.md","revisions.csv"]],
      ["Blokada konta","Account suspended","22:10",["auth.log"]],
      ["Audyt zatrzymany","Audit stopped","21:44",["syslog"]],
      ["Udane SSH po VPN S9","SSH success after VPN S9","21:41",["auth.log"]],
      ["Backstage Pass","Backstage Pass","21:51",["syslog"]],
      ["Sesja root","Root session","21:42",["auth.log"]],
      ["Pierwsza wersja raportu","First report draft","19:58",["revisions.csv"]],
      ["Wejście OP-44 do pokoju 913","OP-44 enters room 913","21:37",["access.log"]],
      ["Połączenie VPN S9","S9 VPN connection","21:40",["vpn.log"]],
      ["Wyjście OP-44 z pokoju 913","OP-44 leaves room 913","21:54",["access.log"]],
      ["Usunięcie wzmianki o VPN i K44","VPN and K44 references removed","21:57",["revisions.csv"]]
    ];
    const sources=[...names,"0xDEAD_report.md"].sort();
    const options=[["",tr("Wybierz źródło","Select source")],...sources.map(name=>[name,name])];
    pane.append(node("h3",tr("Rekonstrukcja · HH:MM UTC","Reconstruction · HH:MM UTC")),
      node("p",tr("Wpisz godzinę i wskaż plik potwierdzający każde zdarzenie. Możesz też korzystać z dokumentów w /var/log/incident.","Enter the time and select a supporting file for each event. You can also use documents in /var/log/incident.")));
    const extraHeading=node("h3",tr("Uzupełnienie śledztwa","Additional findings"));
    const inputs=events.map(([pl,en,time,allowed],i)=>{
      if(i===8){
        pane.append(extraHeading,
          node("p",tr("Te pięć zdarzeń możesz sprawdzić osobno. Nie wpływają na zaliczenie podstawowej osi czasu.","Check these five events separately. They do not affect the core timeline.")));
      }
      const label=tr(pl,en);
      const row=node("div",undefined,"timeline-row");
      const input=field("HH:MM");
      input.ariaLabel=label+" · "+tr("Godzina UTC","UTC time");
      input.maxLength=5;
      input.value=get("time:"+i)||"";
      restore(input,"time:"+i,state);
      const source=select(options,label+" · "+tr("Źródło","Source"));
      source.value=get("source:"+i)||"";
      function changed(){
        if(i<8){
          set("timeline","");
          msg.textContent="";
        }else extraMsg.textContent="";
      }
      input.oninput=()=>{changed();set("time:"+i,input.value.match(/^\d{2}:\d{2}$/)?.[0]||"")};
      source.onchange=()=>{changed();set("source:"+i,source.value)};
      row.append(node("span",label),input,source);
      pane.append(row);
      return {input,source,time,allowed};
    });
    const extraMsg=result(pane);
    const msg=result(pane);
    const success=tr("Godziny i źródła są spójne.","Times and sources match.");
    if(timelineConfirmed())msg.textContent=success;
    function check(rows,feedback){
      const complete=rows.every(({input,source})=>input.value && source.value);
      const ok=rows.every(({input,source,time,allowed})=>input.value===time && allowed.includes(source.value));
      feedback.textContent=ok?success:complete
        ?tr("Godziny lub źródła nie zgadzają się z materiałem.","Times or sources conflict with the records.")
        :tr("Uzupełnij wszystkie godziny i źródła.","Fill in all times and sources.");
      return ok;
    }
    extraHeading.before(msg,button(tr("Porównaj oś czasu","Check timeline"),()=>{
      set("timeline",check(inputs.slice(0,8),msg)?"cited":"");
    }));
    pane.append(button(tr("Sprawdź uzupełnienie","Check additional findings"),()=>check(inputs.slice(8),extraMsg)));
  }

  function decrypt(pane,state){
    if(recovered())return pane.append(node("p",tr("Odzyskano /root/.classified · profil root","Recovered /root/.classified · root profile")));
    const archive=file("evidence.archive.enc");
    if(!seen(archive) || !available(archive))return pane.append(node("p",tr("Nie otwarto archiwum na dostępnym profilu.","No accessible archive has been opened.")));
    const token=field(tr("Token odzyskiwania","Recovery token"));
    pane.append(node("pre",archive+"\nBP-7  /  SEALED"),token);
    restore(token,"token",state);
    const msg=result(pane);
    pane.append(button(tr("Odzyskaj archiwum","Recover archive"),async()=>{
      try{
        const config=file("Backstage-Pass.conf");
        if(!seen(config) || !seen(file("Backstage-Pass.txt"))){
          msg.textContent=tr("Brak konfiguracji lub opisu próbki w aktach.","Configuration or sample notes missing from the case.");return;
        }
        const code=(await systemFiles.read(config)).match(/^recovery_token=(.+)$/m)?.[1];
        if(!code || token.value.trim()!==code){msg.textContent=tr("Token odrzucony.","Token rejected.");return}
        set("archive","1");
        desktopUI.notify("Odzyskano archiwum IR-17.","IR-17 archive recovered.");
        open(7);
      }catch(e){msg.textContent=e.message}
    }));
  }

  // The published evidence changed. Keep discoveries, but require a new integrity check.
  const verified=path=>get("verified:"+path)==="W402-v2";
  const vault=casePaths.filter(p=>p.startsWith("/root/.classified/")&&!p.endsWith(".sha256"));
  async function verify(pane){
    if(!root || !recovered())return pane.append(node("p",tr("Brak dostępu do depozytu.","Evidence vault unavailable.")));
    pane.append(node("p",tr("SHA-256 · UTF-8 / LF. Zgodność z wykazem depozytariusza nie przesądza o prawdziwości treści.","SHA-256 · UTF-8 / LF. A matching copy does not prove the claims in a document.")));
    try{
      // Both editions represent the same record. Check both before sharing its verified flag.
      const ledgers=await Promise.all(["pl","en"].map(async language=>{
        const text=await systemFiles.read(file("evidence_hashes.sha256"),{language});
        return {language,entries:new Set(text.split("\n"))};
      }));
      for(const path of vault){
        const row=node("section");
        const output=node("pre",verified(path)?"✓ "+base(path):path);
        row.append(button(tr("Sprawdź ","Verify ")+base(path),async()=>{
          try{
            const checks=await Promise.all(ledgers.map(async ({language,entries})=>{
              const bytes=new TextEncoder().encode(await systemFiles.read(path,{language}));
              const digest=await crypto.subtle.digest("SHA-256",bytes);
              const hex=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,"0")).join("");
              return {language,hex,ok:entries.has(hex+"  "+path)};
            }));
            set("verified:"+path,checks.every(check=>check.ok)?"W402-v2":"0");
            output.textContent=checks.map(({language,hex,ok})=>language.toUpperCase()+" "+
              (ok?tr("✓ ZGODNY","✓ MATCH"):tr("× NIEZGODNY","× MISMATCH"))+"  "+hex).join("\n");
          }catch(e){output.textContent=e.message}
        }),output);
        pane.append(row);
      }
    }catch(e){pane.append(node("p",e.message))}
  }

  const questions=[
    ["Czy sam zapis sesji dowodzi, że sh4r osobiście wykonał eksport?","Does the session establish that sh4r personally performed the export?","Tak|Nie ustala tożsamości osoby|Dowodzi współpracy z NULL","Yes|It does not identify the person|It proves collusion with NULL",1,"original_audit.log"],
    ["Który projekt najpewniej próbowano ukryć?","Which project was most likely being concealed?","ARGUS|Rozbudowę VPN|Modernizację kopii","ARGUS|VPN expansion|Backup upgrade",0,"executive_approval.txt","project_manifest.md"],
    ["Kto zatwierdził CHG-2026-1174?","Who approved CHG-2026-1174?","OBSIDIAN|sh4r|Victor Hale","OBSIDIAN|sh4r|Victor Hale",2,"operation_order.txt"],
    ["Komu przypisano alias NULL w ewidencji?","Who is assigned the NULL alias?","Victor Hale|Mira Voss|sh4r","Victor Hale|Mira Voss|sh4r",1,"identities.csv"],
    ["Czemu według zlecenia służył BP-7?","What was the ordered purpose of BP-7?","Ograniczeniu dostępu do dowodów|Uzyskaniu okupu|Sprawdzeniu kopii","Restrict access to evidence|Extortion|Backup testing",0,"operation_order.txt"],
    ["Co umożliwia ARGUS?","What does ARGUS enable?","Kopie VPN|Wyłącznie statystyki zbiorcze|Masowe profilowanie osób","VPN backups|Aggregate statistics only|Mass profiling of individuals",2,"project_manifest.md"],
    ["Co podważa niezależność raportu IR-17?","What casts doubt on the independence of report IR-17?","Błędna strefa czasu|Wniosek o winie sprzed sesji|Brak podpisu","Wrong timezone|Finding predates session|Missing signature",1,"revisions.csv"],
    ["Który certyfikat zarejestrowano dla S9?","Which certificate was logged for S9?","OP-44|SH-17|VH-01","OP-44|SH-17|VH-01",0,"vpn.log"],
    ["Dokąd wysłano 842 MiB?","Where did the 842 MiB go?","192.0.2.8|203.0.113.9|203.0.113.81","192.0.2.8|203.0.113.9|203.0.113.81",2,"firewall.log"],
    ["Który adres tunelu łączy sesję SSH z przepływem o 21:46?","Which leased IP connects SSH to the 21:46 flow?","10.8.0.17|198.51.100.77|10.8.0.44","10.8.0.17|198.51.100.77|10.8.0.44",2,"auth.log","firewall.log"],
    ["Dlaczego serwer dopuścił hasło?","Why did the server accept a password?","Zmiana na stanowisku IR|Czasowy wyjątek EX-44|Zmiana klucza hosta","IR workstation change|Temporary exception EX-44|Host key rotation",1,"syslog"],
    ["Kto powinien otrzymać eskalację w razie konfliktu interesów?","Who should handle an escalation involving a conflict of interest?","Komisja niezależnej kontroli|Autor raportu|Dział kadr","Independent review board|Report author|Human resources",0,"escalation_matrix.md"]
  ];
  const assessments=[
    ["Zapora odnotowała 882 900 992 bajty wychodzące do 203.0.113.81.","The firewall recorded 882,900,992 outbound bytes to 203.0.113.81.","fact"],
    ["Operację najprawdopodobniej przeprowadziła osoba przypisana do OP-44. Zgadzają się karta, certyfikat i zapisy konsoli.","The person associated with OP-44 likely performed the operation. Badge, certificate and console records agree.","likely"],
    ["Właściciel konta świadomie pomagał operatorowi.","The account owner knowingly assisted the operator.","unknown"]
  ];
  const levels=()=>[["fact",tr("Potwierdzone","Confirmed")],["likely",tr("Wysoka pewność","High confidence")],["unknown",tr("Brak podstaw","Insufficient evidence")]];
  function report(pane,state){
    if(get("ending") && !practice)return epilogue(pane,get("ending"));
    if(!root || !recovered())return pane.append(node("p",tr("Podpis raportu wymaga profilu root oraz otwartego archiwum.","Signing requires the root desktop and an open archive.")));
    if(get("signed") && !practice)return verdict(pane,state);
    if(practice){
      pane.append(node("strong",tr("Ćwiczenie · odpowiedzi pozostają w tej sesji. Zapisany finał pozostanie bez zmian.","Practice · answers stay in this session. Your ending is preserved.")),
        button(tr("Wróć do zakończenia","Return to ending"),()=>{practice=false;open(9)}));
    }
    pane.append(node("p",tr("Dołącz dowody do każdego ustalenia. Tam, gdzie są dwa pola, wskaż dwa źródła w dowolnej kolejności. W Podręczniku zmiany znajdziesz procedury IR. Zatwierdź oś czasu i sprawdź cytowane pliki depozytu w Hash Utility.","Cite records for each finding. For two citations use distinct sources in either order. See the Shift Handbook for IR procedures. Confirm the timeline and verify cited vault files in Hash Utility.")));
    const sources=casePaths.filter(seen).map(p=>[p,base(p)]).sort((a,b)=>a[1].localeCompare(b[1]));
    function saved(options,label,key){
      const el=select([["","—"],...options],label);
      el.value=(practice?practiceDraft.get(key):get(key))||"";
      if(el.selectedIndex<0)el.selectedIndex=0;
      el.onchange=()=>practice?practiceDraft.set(key,el.value):set(key,el.value);
      return el;
    }
    const fields=questions.map(([pl,en,a,b,correct,...evidence],i)=>{
      const row=node("section");
      const label=tr(pl,en);
      const answer=saved(tr(a,b).split("|").map((v,n)=>[String(n),v]),label,"answer:"+i);
      row.append(node("strong",(i+1)+". "+label),answer);
      const cites=evidence.map((name,j)=>{
        const title=tr("Dowód ","Evidence ")+(j+1);
        const cite=saved(sources,title+" · "+label,(j?"second:":"cite:")+i);
        cite.options[0].textContent=title;
        row.append(cite);
        return cite;
      });
      pane.append(row);
      return {answer,correct,cites,evidence};
    });
    pane.append(button(tr("Odśwież źródła","Refresh sources"),()=>open(9)));
    pane.append(node("h3",tr("Ocena pewności","Confidence assessment")),
      node("p",tr("Rozdziel bezpośredni zapis, interpretację kilku śladów i twierdzenie bez wystarczających dowodów.","Distinguish direct observations, inferences from several records and unsupported claims.")));
    const ratings=assessments.map(([pl,en,expected],i)=>{
      const row=node("section");
      const label=tr(pl,en);
      const input=saved(levels(),label,"confidence:"+i);
      row.append(node("strong",label),input);
      pane.append(row);
      return {input,expected};
    });
    const msg=result(pane);
    pane.append(button(practice?tr("Sprawdź raport","Check report"):tr("Podpisz raport","Sign report"),()=>{
      const missing=missingRecords();
      if(missing.length){
        msg.textContent=tr("Brakujące akta · ","Missing records · ")+missing.join(", ");return;
      }
      if(!timelineConfirmed()){msg.textContent=tr("Potwierdź godziny i źródła w Mini SIEM.","Confirm times and sources in Mini SIEM.");return}
      for(const [i,{answer,correct,cites,evidence}] of fields.entries()){
        if(answer.value!==String(correct) || evidence.some(name=>!cites.some(c=>c.value===file(name)))){
          msg.textContent=tr("Wniosek lub źródło wymaga korekty · ","Review finding or source · ")+(i+1);return;
        }
      }
      const rating=ratings.findIndex(({input,expected})=>input.value!==expected);
      if(rating>=0){msg.textContent=tr("Sprawdź ocenę pewności · ","Review confidence · ")+(rating+1);return}
      const unverified=vault.filter(p=>questions.some(q=>q.slice(5).includes(base(p)))&&!verified(p));
      if(unverified.length){
        msg.textContent=tr("Sprawdź w Hash Utility · ","Verify in Hash Utility · ")+unverified.map(base).join(", ");return;
      }
      if(practice){
        msg.textContent=tr("Raport poprawny. Zapisany finał pozostał bez zmian.","Report complete. Your original ending is unchanged.");
        return;
      }
      set("signed","1");open(9);
    }));
  }

  const endings=[
  [
    "WHISTLEBLOWER",
    "Przekaż zanonimizowane dowody prasie",
    "Send redacted evidence to journalists"
  ],
  [
    "REVOLUTION",
    "Oddaj całość OBSIDIAN",
    "Give OBSIDIAN the entire archive"
  ],
  [
    "SILENCE",
    "Przyjmij ofertę Acheron",
    "Accept Acheron’s deal"
  ],
  [
    "ZERO TRACE",
    "Zniszcz kopię",
    "Destroy the copy"
  ],
  [
    "GOD MODE",
    "Przejmij ARGUS",
    "Take control of ARGUS"
  ]
];
  function verdict(pane,state){
    pane.append(node("h3",tr("Decyzja","The Verdict")),node("p",tr("Raport podpisany. Decyzja zostanie zapisana lokalnie. Żadne dane nie zostaną wysłane.","Report signed. Your decision stays local. No data will be sent.")));
    function choice([id,pl,en]){
      const confirmChoice=()=>{
        pane.dataset.decision=id;
        view.scrollTop=0;
        pane.replaceChildren(node("h2",tr(pl,en)),button(tr("Potwierdź decyzję","Confirm decision"),()=>{
          set("ending",id);open(9);
        }),button(tr("Wróć","Back"),()=>open(9)));
      };
      pane.append(button(tr(pl,en),confirmChoice));
      if(state.decision===id)confirmChoice();
    }
    if(state.decision){
      const selected=endings.find(([id])=>id===state.decision);
      if(selected)return choice(selected);
    }
    endings.slice(0,4).forEach(choice);
    if(seen(file("surveillance_database.enc"))){
      const code=field("Custodian override");
      restore(code,"override",state);
      pane.append(code);
      code.oninput=()=>{if(code.value==="JANUS-9"){code.hidden=true;choice(endings[4])}};
      code.oninput();
    }
  }
  function epilogue(pane,id){
    if(!Object.hasOwn(caseEpilogues,id))return;
    const [title,...paragraphs]=caseEpilogues[id][os.lang] || caseEpilogues[id].pl;
    const story=node("div",undefined,"epilogue");
    story.append(node("small","IR-17 / FINAL / "+id),node("h2",title));
    for(const text of paragraphs)story.append(node("p",text));
    story.append(node("small",tr("KONIEC · 0xDEAD","END · 0xDEAD")));
    pane.append(story);
    if(root && recovered()){
      pane.append(button(tr("Przećwicz nowy raport","Practice the updated report"),()=>{
        practice=true;
        open(9);
      }));
    }else{
      pane.append(node("small",tr("Na pulpicie root możesz ponownie przećwiczyć raport bez zmiany finału.","Use the root desktop to practice the report without changing your ending.")));
    }
  }
  panel.addEventListener("appopen",()=>open(tab));
  window.addEventListener("localechange",refreshTool);
  window.addEventListener("resume",refreshTool);
})();

