"use strict";

(() => {
  const themes = new Map([
    ["kali", "Kali"], ["matrix", "Matrix"], ["amber", "Amber"],
    ["cyberpunk", "Cyberpunk"], ["hannah-montana", "Hannah Montana"],
  ]);
  if (user !== "hannah") themes.delete("hannah-montana");
  const poses = ["rest", "laptop", "seated"];
  const capri = document.querySelector("#capri");
  const options = document.querySelector(".theme-options");
  const key = "portfolio.appearance:" + sessionPath;

  function readPreference() {
    try { return JSON.parse(localStorage.getItem(key)) || {}; }
    catch { return {}; }
  }

  const saved = readPreference();
  let lastPose = poses.includes(saved.pose) ? saved.pose : null;

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]').content =
      getComputedStyle(document.documentElement).getPropertyValue("--panel").trim();

    capri.hidden = theme !== "cyberpunk";
    if (!capri.hidden) {
      // Po pierwszym losowaniu przechodzimy przez wszystkie pozy, także po odświeżeniu.
      const next = lastPose ? (poses.indexOf(lastPose) + 1) % poses.length : Math.floor(Math.random() * poses.length);
      lastPose = poses[next];
      capri.dataset.pose = lastPose;
      capri.src = "./assets/wallpapers/cyberpunk/poses/capri-" + lastPose + ".webp";
    }

    try { localStorage.setItem(key, JSON.stringify({ theme, pose: lastPose })); }
    catch { /* Przy zablokowanym zapisie wybór działa do zamknięcia strony. */ }
  }

  const initial = themes.has(saved.theme) ? saved.theme : user === "hannah" ? "hannah-montana" : "kali";
  for (const [id, name] of themes) {
    const card = document.createElement("label");
    card.className = "theme-card";
    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = "desktop-theme";
    radio.value = id;
    radio.checked = id === initial;
    const preview = document.createElement("span");
    preview.className = "theme-preview";
    preview.dataset.theme = id;
    preview.setAttribute("aria-hidden", "true");
    const caption = document.createElement("span");
    caption.className = "theme-caption";
    caption.textContent = name;

    card.append(radio, preview, caption);
    options.append(card);
    radio.addEventListener("change", () => { if (radio.checked) {applyTheme(id); sessionLog("syslog","theme selected "+id); desktopUI.notify("Motyw pulpitu · "+name,"Desktop theme · "+name);} });
  }
  applyTheme(initial);
})();

(() => {
  const tabs=document.querySelector("#preferences");
  const themes=document.querySelector("#theme-picker");
  const panel=document.createElement("section");
  themes.after(panel);
  let page=0;
  function refresh(){
    const labels=[tr("Wygląd","Appearance"),tr("Język","Language"),"System",tr("Prywatność","Privacy"),tr("Reset fabryczny","Factory reset")];
    tabs.replaceChildren(...labels.map((label,i)=>{
      const button=createButton(label,()=>{page=i;refresh();tabs.children[i].focus()});
      button.setAttribute("aria-pressed",String(page===i));
      return button;
    }));
    themes.hidden=page!==0;
    panel.hidden=page===0;
    panel.replaceChildren();
    if(page===1){
      for(const [code,label] of [["pl","Polski"],["en","English"]]){
        const button=createButton(label,()=>{if(os.lang!==code)os.language()});
        button.disabled=os.lang===code;
        panel.append(button);
      }
    }
    if(page===2){
      const pre=document.createElement("pre");
      pre.textContent="sh4rOS 1.0.0 Ursus · "+tr("symulacja","simulation")+"\nLinux 6.8.0-sh4r x86_64\nAMD Ryzen 7 5800X · 32 GB RAM\nNVIDIA GeForce RTX 3070 · 1 TB NVMe\n"+user+"@sh4ros";
      panel.append(pre);
    }
    if(page===3){
      panel.append(tr("Logi symulacji i preferencje są przechowywane lokalnie w przeglądarce. ","Simulation logs and preferences are stored locally in this browser. "),
        createButton(tr("Polityka prywatności","Privacy policy"),()=>document.querySelector("#privacy-entry").click()));
    }
    if(page===4){
      panel.append(tr("Usuń lokalne ustawienia, logi i postępy wszystkich kont. ","Erase local preferences, logs and progress for all accounts. "),createButton(labels[4],os.factory));
    }
  }
  window.addEventListener("localechange",refresh);
  refresh();
})();
