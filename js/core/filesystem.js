"use strict";

let fileIndex;
function filesFor(user) {
  const guest = "/home/guest";
  const home = user === "root" ? "/root" : "/home/" + user;
  const trash = home + "/.local/share/Trash/files";
  // Keep the original key for profiles that have already recovered the report.
  const recoveryKeys = new Map([["ctf-01.txt","restored"],["sh4r_note.txt","restored:sh4r_note.txt"]]);
  const inTrash = name => recoveryKeys.has(name) && os.get(recoveryKeys.get(name))!=="1";
  const trashItems = () => [...recoveryKeys.keys()].filter(inTrash);
  function restore(name){
    if(user!=="guest" || !inTrash(name))return;
    os.set(recoveryKeys.get(name),"1");
    sessionLog("syslog","trash: restored "+name+" to Downloads");
  }
  const privacyForLanguage = () => guest + "/Documents/privacy-policy" + (os.lang==="en"?".en":"") + ".md";
  const isPolicy = path => ["privacy-policy.md","privacy-policy.en.md"].some(name => path===guest+"/Documents/"+name);
  const groups = user==="sh4r" ? [user,"adm","sudo"] : user==="user" ? [user,"adm"] : [user];
  function stat(path,directory=false){
    const owner=path.match(/^\/home\/([^/]+)/)?.[1] || "root";
    const privateHome=path.startsWith("/home/") || /^\/root(?:\/|$)/.test(path);
    let group=owner, mode=directory?"rwxr-xr-x":"rw-r--r--";
    if(privateHome)mode=directory?"rwx------":"rw-------";
    if(isPolicy(path))mode="rw-r--r--";
    if(path==="/bin/bash")mode="rwxr-xr-x";
    if(path==="/etc/shadow"){group="shadow";mode="rw-r-----"}
    if(path.startsWith("/etc/sudoers.d/"))mode="r--r-----";
    const restrictedLog=path.startsWith("/var/log/") && casePaths.includes(path) && path!=="/var/log/syslog";
    if(restrictedLog || path.startsWith("/var/log/incident") || path.startsWith("/var/log/journal")){
      group="adm";
      mode=directory?"rwxr-x---":"rw-r-----";
    }
    if(path.startsWith("/proc/"))mode="r--r--r--";
    const offset=user===owner?0:groups.includes(group)?3:6;
    const allowed=user==="root" || (mode[offset]==="r" && (!directory || mode[offset+2]==="x"));
    return {owner,group,mode:(directory?"d":"-")+mode,allowed};
  }
  function sealed(path){
    return (path==="/root/.classified" || path.startsWith("/root/.classified/")) && os.get("case:archive")!=="1";
  }
  function access(path,directory=false) {
    if (!path.startsWith("/") || path.split("/").some(part=>part===".." || part===".")) throw Error("Invalid path");
    if(user==="root" && sealed(path))
      throw Error(tr("Archiwum zamknięte · Decryption Utility","Sealed archive · Decryption Utility"));
    if (stat(path,directory).allowed) return;
    // Log known virtual paths only. Never copy arbitrary command input into storage.
    const scope = path.match(/^\/(?:home\/(?:guest|hannah|sh4r)|root|etc\/(?:shadow|sudoers\.d)|var\/log\/(?:auth\.log|journal))(?=\/|$)/)?.[0];
    os.log("auth.log","access denied path="+(scope || "/home/*"),user);
    throw Error(tr("Brak dostępu","Permission denied"));
  }
  const desktop = home + "/Desktop";


  async function list(path) {
    access(path,true);
    // Pulpit, eksplorator i terminal współdzielą odczyt indeksu. Po błędzie pobieranie można ponowić.
    fileIndex ??= fetch("./data/tree.json").then(response => {
      if (!response.ok) throw new Error(tr("Nie udało się odczytać drzewa katalogów.","Could not read the file index."));
      return response.json();
    }).catch(error => {
      fileIndex = null;
      throw error;
    });
    const tree = await fileIndex;
    // Profiles inherit the portfolio. Files placed in a profile override shared entries.
    const shared = [desktop,home+"/projects"].some(dir=>path===dir || path.startsWith(dir+"/"));
    const base = shared && user!=="guest" ? guest+path.slice(home.length) : path;
    if (!Object.hasOwn(tree,base) && !Object.hasOwn(tree,path)) {
      throw new Error(tr("Nie znaleziono katalogu: ","Directory not found: ") + path);
    }
    let entries = tree[path] ?? [];
    if(path==="/opt/0xDEAD")entries=entries.filter(item=>item.name!=="README.en.md");
    if (base!==path) {
      const byName=new Map((tree[base] ?? []).map(item=>[item.name,{...item,sourceDir:base}]));
      for(const item of entries) byName.set(item.name,item);
      entries=[...byName.values()];
    }
    if (path===desktop) {
      entries = [...entries, {name:"Trash.desktop", label:tr("Kosz","Trash"), trash:true}];
    }
    if(user!=="guest" && path===desktop)entries=entries.filter(item=>item.name!=="recovery_notice.txt");
    if(path===guest+"/.local/share/Trash/files")entries=[...entries,...trashItems().map(name=>({name}))];
    if(path===guest+"/Downloads")entries=entries.filter(item=>!inTrash(item.name));
    return entries;
  }

  const parent = path => path.slice(0, path.lastIndexOf("/")) || "/";
  const join = (directory, name) => (directory === "/" ? "" : directory) + "/" + name;

  function url(path, entry, language=os.lang) {
    if(language==="en"){
      const skills=desktop+"/Skills/";
      if(path.startsWith(skills) && path.endsWith(".md")){
        return "./data/portfolio/en/skills/"+path.slice(skills.length).split("/").map(encodeURIComponent).join("/");
      }
      if(parent(path)===home+"/projects" && entry.source==="portfolio.md")return "./data/portfolio/en/projects/portfolio.md";
    }
    const translation=caseAsset(path,language);
    if(translation)return translation;
    // Ścieżka w terminalu jest wirtualna. Na serwerze plik leży w system/ i może mieć nazwę source.
    return "./system" + join(entry.sourceDir ?? parent(path), entry.source ?? entry.name)
      .split("/").map(encodeURIComponent).join("/");
  }

  async function read(path,{archiveOnly=false,language=os.lang}={}) {
    access(path);
    if (isPolicy(path)) {
      const response=await fetch("./system"+path);
      if(!response.ok) throw Error(tr("Polityka prywatności jest niedostępna.","Policy unavailable"));
      return response.text();
    }
    const entries = await list(parent(path));
    const entry = entries.find(item => item.name === path.slice(path.lastIndexOf("/") + 1));
    if (path === "/" || entry?.directory) throw new Error(tr("To jest katalog: ","Is a directory: ") + path);
    if (!entry) throw new Error(tr("Nie znaleziono pliku: ","File not found: ") + path);
    if (parent(path).endsWith("/.local/share/Trash/files")) throw Error(tr("Najpierw przywróć plik.","Restore the file first."));
    if (path==="/proc/uptime") return ((Date.now()-os.started)/1000).toFixed(2)+" 0.00";
    const live=parent(path)==="/var/log" && Object.hasOwn(os.logs,entry.name) ? os.logs[entry.name].join("\n") : null;
    if(live!==null && (!casePaths.includes(path) || !groups.includes("adm") && user!=="root"))return live;

    if(entry.trash) return "[Desktop Entry]\nType=Link\nURL=trash:///";
    let text=entry.text;
    if(typeof text!=="string"){
      const response = await fetch(url(path, entry, language));
      if (!response.ok) throw new Error(tr("Nie udało się odczytać pliku: ","Could not read file: ") + path);
      text=(await response.text()).replace(/\r\n/g,"\n");
    }
    if(casePaths.includes(path))os.set("case:seen:"+path,"1");
    return live===null || archiveOnly ? text : text.trimEnd()+"\n\n--- "+tr("Bieżąca sesja","Live session")+" / ir-ws-17 ---\n"+live;
  }


  return { sealed, stat, groups, home, desktop, privacyForLanguage, isPolicy, trash, inTrash, trashItems, restore, list, parent, join, url, read };
}
const systemFiles = filesFor(user);

const projectFiles = {
  // Aplikacja Projekty ma własną listę publikowanych opisów i ich nazw wyświetlanych.
  directory: "/home/guest/projects/",

  async list() {
    const response = await fetch("./data/filesystem.json");
    if (!response.ok) throw new Error("Nie udało się odczytać katalogu.");
    const entries = (await response.json())[this.directory];
    if (!entries || typeof entries !== "object" || Array.isArray(entries)) {
      throw new Error("Nieprawidłowy katalog projektów.");
    }
    return new Map(Object.entries(entries));
  },

  async read(source) {
    if (typeof source !== "string" || !/^[^/\\:]+\.(md|txt)$/i.test(source)) {
      throw new Error("Nieprawidłowa ścieżka pliku.");
    }
    const folder=source==="portfolio.md" && os.lang==="en" ? "./data/portfolio/en/projects/" : "./system/home/guest/projects/";
    const response = await fetch(folder + encodeURIComponent(source));
    if (!response.ok) throw new Error("Nie udało się odczytać pliku.");
    return response.text();
  }
};
