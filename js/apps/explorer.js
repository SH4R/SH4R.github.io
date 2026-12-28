"use strict";

(() => {
  const desktopFiles = document.querySelector(".desktop-files");
  const pathLabel = document.querySelector("#explorer-path");
  const content = document.querySelector("#explorer-content");
  const back = document.querySelector("#explorer-back");
  const up = document.querySelector("#explorer-up");
  const home = document.querySelector("#explorer-home");
  const status = document.querySelector("#explorer-status");
  const places = document.querySelectorAll(".places button");
  const placePaths = { home: systemFiles.home, desktop: systemFiles.desktop, root: "/" };
  const homeIcons = new Map([
    ["Desktop", "desktop-folder"], ["Documents", "documents-folder"],
    ["Downloads", "downloads-folder"], ["Pictures", "pictures-folder"], ["projects", "projects"],
  ]);
  const history = [];
  let current = { path: systemFiles.home };
  let revision = 0;
  let hiddenFiles = false;
  const hiddenButton = document.querySelector("#hidden-files");
  hiddenButton.title = tr("Ukryte pliki","Hidden files");
  hiddenButton.setAttribute("aria-label",hiddenButton.title);
  hiddenButton.onclick = () => {
    hiddenFiles = !hiddenFiles;
    hiddenButton.setAttribute("aria-pressed", String(hiddenFiles));
    render();
  };
  document.querySelector("#explorer").addEventListener("keydown", event=>{
    if(event.ctrlKey && event.key.toLowerCase()==="h"){
      event.preventDefault();
      hiddenButton.click();
    }
  });

  function failed(container, error, retry) {
    desktopUI.notify("Nie można otworzyć elementu.","Could not open item.");
    const message = location.protocol === "file:"
      ? tr("Otwórz stronę przez podgląd HTTP w VS Code lub GitHub Pages.","Open the site via an HTTP preview in VS Code or GitHub Pages.")
      : error.message;
    container.replaceChildren(message + " ", createButton(tr("Spróbuj ponownie","Try again"), retry));
  }

  function navigate(path, file) {
    if (path !== current.path) history.push(current);
    current = { path, file };
    render();
  }

  function launch(directory, entry) {
    if (entry.trash) {
      openApp("explorer");
      navigate(systemFiles.trash);
      return;
    }
    if (entry.href?.startsWith("https://")) {
      window.open(entry.href, "_blank", "noopener,noreferrer");
      return;
    }
    const path = systemFiles.join(directory, entry.name);
    if (path === "/home/hannah/Downloads/Backstage-Pass.desktop") return simulation.backstage();
    if (path === systemFiles.about) return openApp("about");
    if (entry.app && openApp(entry.app)) return;
    openApp("explorer");
    navigate(path, entry.directory ? null : entry);
  }

  function fileButton(directory, entry, onDesktop) {
    const isAbout = systemFiles.join(directory, entry.name) === systemFiles.about;
    const label = isAbout ? tr("O mnie","About me") : uiLabel(entry.app==="settings" ? "Ustawienia" : entry.label ?? entry.name);
    const element = createButton(onDesktop ? label : entry.name, () => launch(directory, entry));
    const folderIcon = directory === systemFiles.home ? homeIcons.get(entry.name) : null;
    const fileIcon = entry.trash ? (user==="guest" && systemFiles.trashItems().length>0 ? "bin-full" : "bin") : entry.href?.startsWith("https://github.com/") ? "github" : appIcons[entry.app] ?? "file";
    const icon = systemIcon(entry.directory ? folderIcon ?? "folder" : fileIcon);
    const path=systemFiles.join(directory,entry.name);
    const {owner,group,mode}=systemFiles.stat(path,entry.directory);
    element.dataset.path=path;
    element.dataset.permissions=mode+"  "+owner+":"+group;
    if(!onDesktop){
      element.title=element.dataset.permissions;
      if(path==="/home/hannah/Downloads/Backstage-Pass.desktop"){
        element.textContent="Backstage Pass";
        element.classList.add("backstage");
        icon.querySelector("use").setAttribute("href","./assets/icons.svg#backstage");
      }
    }
    element.prepend(icon);
    element.classList.add(onDesktop ? "shortcut" : "explorer-entry");
    if (onDesktop) {
      const caption = document.createElement("span");
      caption.className = "shortcut-label";
      caption.textContent = label;
      element.replaceChildren(icon, caption);
      element.title = label;
      desktopGrid.enableDragging(element, entry.name);
      const app = windows.find(item => item.panel.id === (isAbout ? "about" : entry.app));
      if (app) {
        app.shortcut = element;
        element.setAttribute("aria-controls", app.panel.id);
        element.setAttribute("aria-expanded", String(!app.panel.hidden));
      }
    }
    if (entry.href) element.title = label + tr(" (otwiera się w nowej karcie)", " (opens in a new tab)");
    return element;
  }

  async function render() {
    // Odczyt może zakończyć się po przejściu do innego katalogu. Tylko ostatni widok aktualizuje DOM.
    const request = ++revision;
    const { path, file } = current;
    pathLabel.textContent = path;
    pathLabel.title = path;
    status.textContent = "";
    content.classList.remove("file-grid");
    for (const place of places) {
      if (placePaths[place.dataset.place] === path) place.setAttribute("aria-current", "location");
      else place.removeAttribute("aria-current");
    }
    back.disabled = !history.length;
    up.disabled = path === "/";
    home.disabled = path === systemFiles.home;
    content.textContent = "Wczytywanie…";
    try {
      if (file) {
        status.textContent = file.name;
        if(path==="/home/user/Documents/Infrastructure/network_topology.svg"){
          await systemFiles.read(path);
          if(request!==revision)return;
          const map=document.createElement("img");
          map.src=systemFiles.url(path,file);
          map.alt=tr("Mapa sieci ACHERON. Opis połączeń w network_segments.md.","ACHERON network map. See network_segments.md for connection details.");
          map.style.width="100%";
          content.replaceChildren(map);
          return;
        }
        if (!/\.(txt|md|eml|enc|sha256|desktop|json|log|conf|csv|ini|ya?ml|xml|sh)$/i.test(file.source ?? file.name) && file.name.slice(1).includes(".")) {
          const link = document.createElement("a");
          link.href = systemFiles.url(path, file);
          link.download = file.source ?? file.name;
          link.textContent = "Pobierz plik";
          content.replaceChildren(link);
          return;
        }
        const text = await systemFiles.read(path);
        if (request !== revision) return;
        if (systemFiles.isPolicy(path)) {
          const policy = renderMarkdown(text);
          policy.className = "privacy-text";
          content.replaceChildren(policy);
          content.scrollTop = 0;
          return;
        }
        const pre = document.createElement("pre");
        pre.textContent = text;
        content.replaceChildren(pre);
      } else {
        const entries = (await systemFiles.list(path)).filter(e=>hiddenFiles || !e.name.startsWith("."));
        if (request !== revision) return;
        status.textContent = "Liczba elementów: " + entries.length;
        content.classList.toggle("file-grid", entries.length > 0);
        if (user==="guest" && path===systemFiles.trash && entries.length) {
          content.classList.remove("file-grid");
          const rows=entries.map(entry=>{
            if(!systemFiles.inTrash(entry.name))return fileButton(path,entry,false);
            const row=document.createElement("div");
            row.className="trash-row";
            const info=document.createElement("span");
            info.textContent=entry.name+" · "+systemFiles.home+"/Downloads";
            const restore=createButton(tr("Przywróć","Restore"),()=>{
              systemFiles.restore(entry.name);
              desktopUI.notify("Przywrócono "+entry.name+" do Downloads.","Restored "+entry.name+" to Downloads.");
              renderDesktop();
              if(systemFiles.trashItems().length)render();
              else navigate(systemFiles.home+"/Downloads");
            });
            restore.setAttribute("aria-label",restore.textContent+" "+entry.name);
            row.append(systemIcon("file"),info,restore);
            return row;
          });
          content.replaceChildren(...rows);
          return;
        }
        content.replaceChildren(...entries.map(entry => fileButton(path, entry, false)));
        if (!entries.length) content.textContent = "Ten katalog jest pusty.";
      }
    } catch (error) {
      if (request === revision) failed(content, error, render);
    }
  }

  async function renderDesktop() {
    try {
      const entries = await systemFiles.list(systemFiles.desktop);
      desktopFiles.replaceChildren(...entries.map(entry => fileButton(systemFiles.desktop, entry, true)));
      desktopGrid.layoutShortcuts();
    } catch (error) {
      const message = document.createElement("div");
      failed(message, error, renderDesktop);
      desktopFiles.replaceChildren(message);
    }
  }

  const about = document.querySelector("#about-content");
  async function readAbout() {
    try {
      const text = await systemFiles.read(systemFiles.about);
      const [title, ...lines] = text.trim().split(/\r?\n/);
      const heading = document.createElement("h1");
      heading.textContent = title;
      const description = document.createElement("p");
      description.textContent = lines.join("\n").trim();
      about.replaceChildren(heading, description);
    } catch (error) {
      failed(about, error, readAbout);
    }
  }

  const privacyEntry = createButton(uiLabel("Prywatność"), () => {
    openApp("explorer");
    navigate(systemFiles.privacyForLanguage(), { name: systemFiles.privacyForLanguage().split("/").pop() });
  });
  privacyEntry.id="privacy-entry";
  privacyEntry.prepend(systemIcon("file"));
  privacyEntry.setAttribute("aria-controls", "explorer");
  document.querySelector("#app-menu").append(privacyEntry);

  back.addEventListener("click", () => {
    current = history.pop();
    render();
  });
  up.addEventListener("click", () => navigate(systemFiles.parent(current.path)));
  home.addEventListener("click", () => navigate(systemFiles.home));
  for (const place of places) {
    place.title = place.textContent;
    place.addEventListener("click", () => navigate(placePaths[place.dataset.place]));
  }
  window.addEventListener("localechange",()=>{
    if(systemFiles.isPolicy(current.path)){
      const path=systemFiles.privacyForLanguage();
      current={path,file:{name:path.split("/").pop()}};
    }
    renderDesktop();
    render();
  });
  window.addEventListener("refreshfolder",render);
  window.addEventListener("resume",()=>{render();renderDesktop()});
  document.querySelector("#about").addEventListener("appopen", readAbout);
  renderDesktop();
  render();
})();
