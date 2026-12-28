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

  function failed(container, error, retry) {
    const message = location.protocol === "file:"
      ? "Otwórz stronę przez podgląd HTTP w VS Code lub GitHub Pages."
      : error.message;
    container.replaceChildren(message + " ", createButton("Spróbuj ponownie", retry));
  }

  function navigate(path, file) {
    if (path !== current.path) history.push(current);
    current = { path, file };
    render();
  }

  function launch(directory, entry) {
    if (entry.href?.startsWith("https://")) {
      window.open(entry.href, "_blank", "noopener,noreferrer");
      return;
    }
    const path = systemFiles.join(directory, entry.name);
    if (path === systemFiles.about) return openApp("about");
    if (entry.app && openApp(entry.app)) return;
    openApp("explorer");
    navigate(path, entry.directory ? null : entry);
  }

  function fileButton(directory, entry, onDesktop) {
    const isAbout = systemFiles.join(directory, entry.name) === systemFiles.about;
    const label = isAbout ? "O mnie" : entry.label ?? entry.name;
    const element = createButton(onDesktop ? label : entry.name, () => launch(directory, entry));
    const folderIcon = directory === systemFiles.home ? homeIcons.get(entry.name) : null;
    const fileIcon = entry.href?.startsWith("https://github.com/") ? "github" : appIcons[entry.app] ?? "file";
    const icon = systemIcon(entry.directory ? folderIcon ?? "folder" : fileIcon);
    element.prepend(icon);
    element.className = onDesktop ? "shortcut" : "explorer-entry";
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
    if (entry.href) element.title = label + " (otwiera się w nowej karcie)";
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
        if (!/\.(txt|md|desktop|json|log|conf|csv|ini|ya?ml|xml|sh)$/i.test(file.source ?? file.name) && file.name.includes(".")) {
          const link = document.createElement("a");
          link.href = systemFiles.url(path, file);
          link.download = file.source ?? file.name;
          link.textContent = "Pobierz plik";
          content.replaceChildren(link);
          return;
        }
        const text = await systemFiles.read(path);
        if (request !== revision) return;
        if (path === systemFiles.privacy) {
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
        const entries = await systemFiles.list(path);
        if (request !== revision) return;
        status.textContent = "Liczba elementów: " + entries.length;
        content.classList.toggle("file-grid", entries.length > 0);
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

  const privacyEntry = createButton("Prywatność", () => {
    openApp("explorer");
    navigate(systemFiles.privacy, { name: systemFiles.privacy.split("/").pop() });
  });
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
  document.querySelector("#about").addEventListener("appopen", readAbout);
  renderDesktop();
  render();
})();
