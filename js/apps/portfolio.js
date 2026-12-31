"use strict";

const portfolioContent = (() => {
  const panel=document.querySelector("#portfolio-card");
  const opener=document.querySelector("#portfolio-open");
  const mail="sh4rcybersecurity@gmail.com";
  const repo="https://github.com/SH4R/SH4R.github.io";
  const tracks=[
    ["Pre Security","done","Ukończona","Completed"],
    ["Cyber Security 101","active","W trakcie","In progress"],
    ["SOC Level 1","planned","Planowana","Planned"]
  ];
  // Add verified documents as {name, url} with an HTTPS verification link.
  const certificates={course:[],industry:[]};
  const sections=[
    ["portfolio","O mnie","About me"],
    ["work","Doświadczenie i certyfikaty","Experience & certificates"],
    ["skills","Umiejętności","Skills"],
    ["code","Projekty","Projects"]
  ];
  const experience=[
    ["technical-experience","Techniczne","Technical"],
    ["professional-experience","Zawodowe","Professional"],
    ["education","Edukacja","Education"],
    ["certificates","Certyfikaty","Certificates"]
  ];
  const skills=[
    ["Networking/networking.md","Sieci","Networking"],
    ["Linux/linux.md","Linux","Linux"],
    ["Windows/windows.md","Windows","Windows"],
    ["Cybersecurity/security.md","Cyberbezpieczeństwo","Cybersecurity"],
    ["Tools/tools.md","Narzędzia","Tools"],
    ["Development/development.md","Programowanie","Development"],
    ["Currently-Learning/learning.md","W trakcie nauki","Currently learning"]
  ];
  let section=0, revision=0;
  const selection=[0,0,0,0];

  async function read(file){
    const response=await fetch("./data/portfolio/"+os.lang+"/"+file);
    if(!response.ok)throw Error(tr("Nie udało się odczytać dokumentu.","Could not load document."));
    return response.text();
  }
  function el(tag,cls,text){
    const item=document.createElement(tag);
    if(cls)item.className=cls;
    if(text!==undefined)item.textContent=text;
    return item;
  }
  function link(label,href){
    const item=el("a",null,label);
    item.href=href;
    if(href.startsWith("https://")){
      item.target="_blank";
      item.rel="noopener noreferrer";
      item.append(" ↗");
    }
    return item;
  }
  function launch(id){
    panel.close();
    openApp(id);
  }
  function terminal(){
    const box=el("section","pf-terminal");
    const prompt=el("div","pf-prompt");
    prompt.append(el("span",null,"sh4r@sh4ros")," ~ $ whoami");
    const rows=el("dl");
    const track=state=>tracks.find(row=>row[1]===state)?.[0] ?? "—";
    const fields=[
      ["Username","SH4R"],["Location","Wrocław, Poland"],
      ["Career path","IT Support / SOC Analyst"],["Current focus",track("active")],
      ["Next goal",track("planned")],["Status","Open to work"]
    ];
    for(const [key,value] of fields){
      const row=el("div");
      row.append(el("dt",null,key+":"),el("dd",null,value));
      rows.append(row);
    }
    box.append(prompt,rows);
    return box;
  }
  function training(){
    const list=el("ul","pf-training");
    for(const [name,state,pl,en] of tracks){
      const item=el("li");
      item.append(name,el("span",state,tr(pl,en)));
      list.append(item);
    }
    return list;
  }
  function credentials(body){
    body.append(el("h2",null,tr("Ścieżki TryHackMe","TryHackMe learning paths")),training());
    for(const [key,pl,en] of [["course","Certyfikaty ukończenia kursów","Course completion certificates"],["industry","Certyfikaty branżowe","Industry certifications"]]){
      body.append(el("h3",null,tr(pl,en)));
      const records=certificates[key].filter(record=>record.url.startsWith("https://"));
      if(!records.length)body.append(el("p","pf-muted",tr("Brak opublikowanych dokumentów.","No documents published.")));
      for(const {name,url} of records)body.append(link(name,url));
    }
  }
  async function fill(body,tab,choice){
    if(tab===0){
      const hero=el("header","pf-hero");
      hero.append(el("small",null,"WROCŁAW  /  PL"),el("h1",null,"Szymon Harciarek"),el("p",null,"Junior IT Support / SOC Analyst L1"));
      body.append(hero,renderMarkdown(await read("about-me.md")),terminal());
    }else if(tab===1){
      const file=experience[choice][0];
      if(file==="certificates")return credentials(body);
      const article=renderMarkdown(await read("experience/"+file+".md"));
      if(choice===0){
        const next=article.querySelectorAll("h2")[1];
        article.insertBefore(training(),next ?? null);
      }
      body.append(article);
    }else if(tab===2){
      const path=systemFiles.desktop+"/Skills/"+skills[choice][0];
      body.append(renderMarkdown(await systemFiles.read(path)));
    }else{
      const files=await projectFiles.list();
      for(const [name,source] of files){
        const text=await projectFiles.read(source);
        body.append(source.endsWith(".md")?renderMarkdown(text):el("pre",null,text));
      }
      const actions=el("div","pf-actions");
      actions.append(link(tr("Kod na GitHubie","Source on GitHub"),repo),createButton(tr("Otwórz Incident 0xDEAD","Open Incident 0xDEAD"),()=>launch("incident")));
      body.append(actions);
    }
  }

  const bar=el("header","pf-bar"), side=el("aside"), main=el("div","pf-main");
  const nav=el("nav"), sub=el("nav","pf-sub"), view=el("div","pf-view");
  view.tabIndex=0;
  view.setAttribute("role","region");
  main.append(sub,view);
  const contact=el("footer");
  panel.append(bar,side,main,contact);

  async function show(){
    const version=++revision;
    const topic=selection[section];
    const options=section===1?experience:section===2?skills:null;
    sub.hidden=!options;
    const items=options ?? sections;
    view.setAttribute("aria-label",tr(items[options?topic:section][1],items[options?topic:section][2]));
    for(const [i,b] of Array.from(nav.children).entries())b.setAttribute("aria-pressed",String(i===section));
    for(const [i,b] of Array.from(sub.children).entries())b.setAttribute("aria-pressed",String(i===topic));
    main.scrollTop=0;
    view.scrollTop=0;
    view.replaceChildren(el("p","pf-muted",tr("Wczytywanie…","Loading…")));
    const body=el("div","pf-document");
    try{
      await fill(body,section,topic);
      if(version===revision)view.replaceChildren(body);
    }catch{
      if(version===revision)view.replaceChildren(el("p",null,tr("Nie udało się wczytać dokumentu.","Could not load document.")),createButton(tr("Spróbuj ponownie","Retry"),show));
    }
  }
  function openSection(index){
    section=index;
    sub.replaceChildren();
    const options=section===1?experience:section===2?skills:[];
    for(const [i,[,pl,en]] of options.entries()){
      const button=createButton(tr(pl,en),()=>{selection[section]=i;show()});
      if(section===2)button.prepend(systemIcon("folder"));
      sub.append(button);
    }
    show();
  }
  function render(){
    const brand=el("strong",null,"SH4R");
    const logo=el("img");
    logo.src="./assets/paw.svg";
    logo.alt="";
    brand.prepend(logo);
    const close=createButton("×",()=>panel.close());
    close.ariaLabel=tr("Zamknij portfolio","Close portfolio");
    const language=createButton(tr("EN","PL"),os.language);
    language.title=tr("Switch to English","Przełącz na polski");
    bar.replaceChildren(brand,el("span",null,"/ Portfolio"),language,close);
    nav.replaceChildren();
    nav.ariaLabel="Portfolio";
    sub.ariaLabel=tr("Kategorie","Categories");
    for(const [i,[icon,pl,en]] of sections.entries()){
      const button=createButton(tr(pl,en),()=>openSection(i));
      button.prepend(systemIcon(icon));
      nav.append(button);
    }
    contact.replaceChildren(link("GitHub","https://github.com/SH4R"),link(mail,"mailto:"+mail),createButton(tr("Napisz do mnie","Get in touch"),()=>launch("contact")));
    side.replaceChildren(el("span","pf-status","Open to work"),nav);
    openSection(section);
  }
  function open(){
    render();
    panel.showModal();
    nav.children[section].focus({preventScroll:true});
  }
  opener.onclick=open;
  window.addEventListener("localechange",()=>{if(panel.open)render()});
  return {read,open};
})();
