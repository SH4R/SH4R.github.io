"use strict";

(() => {
  const desktopFiles = document.querySelector(".desktop-files");
  const positions = new WeakMap();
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

  function button(label, action) {
    const element = document.createElement("button");
    element.type = "button";
    element.textContent = label;
    element.addEventListener("click", action);
    return element;
  }

  function failed(container, error, retry) {
    const message = location.protocol === "file:"
      ? "Otwórz stronę przez podgląd HTTP w VS Code lub GitHub Pages."
      : error.message;
    container.replaceChildren(message + " ", button("Spróbuj ponownie", retry));
  }

  function navigate(path, file) {
    if (path !== current.path) history.push(current);
    current = { path, file };
    render();
  }

  function launch(directory, entry) {
    const path = systemFiles.join(directory, entry.name);
    if (path === systemFiles.about) return openApp("about");
    if (entry.app && openApp(entry.app)) return;
    if (entry.app === "settings") return;
    openApp("explorer");
    navigate(path, entry.directory ? null : entry);
  }

  function gridMetrics() {
    const style = getComputedStyle(desktopFiles);
    const left = parseFloat(style.paddingLeft);
    const top = parseFloat(style.paddingTop);
    const width = parseFloat(style.gridTemplateColumns);
    const height = parseFloat(style.gridAutoRows);
    const columns = Math.max(1, Math.floor((desktopFiles.clientWidth - left - parseFloat(style.paddingRight)) / width));
    const visibleRows = Math.floor((desktopFiles.clientHeight - top - parseFloat(style.paddingBottom)) / height);
    const rows = Math.max(visibleRows, Math.ceil(desktopFiles.childElementCount / columns));
    return { left, top, width, height, columns, rows };
  }

  function nearestCell(x, y, grid) {
    return {
      column: clamp(Math.round((x - grid.left) / grid.width), 0, grid.columns - 1),
      row: clamp(Math.round((y - grid.top) / grid.height), 0, grid.rows - 1),
    };
  }

  function setCell(icon, cell) {
    icon.style.gridColumnStart = cell.column + 1;
    icon.style.gridRowStart = cell.row + 1;
  }

  function currentCell(icon) {
    return { column: Number(icon.style.gridColumnStart) - 1, row: Number(icon.style.gridRowStart) - 1 };
  }

  function layoutShortcuts() {
    const icons = Array.from(desktopFiles.querySelectorAll(".shortcut"));
    if (!icons.length) return;
    const grid = gridMetrics();
    const available = [];
    for (let column = 0; column < grid.columns; column++) {
      for (let row = 0; row < grid.rows; row++) available.push({ column, row });
    }
    // Reserve saved positions before filling empty cells with new shortcuts.
    icons.sort((a, b) => Number(positions.has(b)) - Number(positions.has(a)));
    for (const icon of icons) {
      const saved = positions.get(icon);
      let index = 0;
      if (saved) {
        const preferred = Number.isInteger(saved.column) ? saved : nearestCell(saved.x, saved.y, grid);
        const distance = cell => Math.hypot(cell.column - preferred.column, cell.row - preferred.row);
        for (let i = 1; i < available.length; i++) {
          if (distance(available[i]) < distance(available[index])) index = i;
        }
      }
      setCell(icon, available.splice(index, 1)[0]);
    }
  }

  function enableDragging(icon, name) {
    const key = `portfolio.desktop:${location.pathname}:${name}`;
    icon.dataset.positionKey = key;
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      if ((Number.isInteger(saved?.column) && Number.isInteger(saved?.row)) ||
          (Number.isFinite(saved?.x) && Number.isFinite(saved?.y))) positions.set(icon, saved);
    } catch { /* Storage is optional in private or embedded previews. */ }

    let press = null;
    let dragged = false;
    icon.addEventListener("pointerdown", event => {
      if (!event.isPrimary || event.button !== 0 || press) return;
      const bounds = icon.getBoundingClientRect();
      const surface = desktopFiles.getBoundingClientRect();
      press = {
        id: event.pointerId, startX: event.clientX, startY: event.clientY,
        x: bounds.left - surface.left + desktopFiles.scrollLeft,
        y: bounds.top - surface.top + desktopFiles.scrollTop,
      };
      dragged = false;
      icon.setPointerCapture(event.pointerId);
    });
    icon.addEventListener("pointermove", event => {
      if (press?.id !== event.pointerId) return;
      const dx = event.clientX - press.startX;
      const dy = event.clientY - press.startY;
      if (!dragged && Math.hypot(dx, dy) < 5) return;
      dragged = true;
      icon.classList.add("is-dragging");
      icon.style.transform = `translate(${dx}px, ${dy}px)`;
    });
    icon.addEventListener("pointerup", event => {
      if (press?.id !== event.pointerId) return;
      if (dragged) {
        const cell = nearestCell(press.x + event.clientX - press.startX,
          press.y + event.clientY - press.startY, gridMetrics());
        const icons = Array.from(desktopFiles.children);
        const other = icons.find(item => {
          const position = currentCell(item);
          return position.column === cell.column && position.row === cell.row;
        });
        if (other && other !== icon) setCell(other, currentCell(icon));
        setCell(icon, cell);
        for (const item of icons) {
          const position = currentCell(item);
          positions.set(item, position);
          try { localStorage.setItem(item.dataset.positionKey, JSON.stringify(position)); } catch {}
        }
      }
      press = null;
      icon.style.transform = "";
      icon.classList.remove("is-dragging");
    });
    icon.addEventListener("lostpointercapture", event => {
      if (press?.id !== event.pointerId) return;
      press = null;
      icon.style.transform = "";
      icon.classList.remove("is-dragging");
      layoutShortcuts();
    });
    icon.addEventListener("click", event => {
      if (dragged && event.detail > 0) event.stopImmediatePropagation();
    }, true);
  }

  function fileButton(directory, entry, onDesktop) {
    const isAbout = systemFiles.join(directory, entry.name) === systemFiles.about;
    const label = isAbout ? "O mnie" : entry.label ?? entry.name;
    const element = button(onDesktop ? label : entry.name, () => launch(directory, entry));
    const folderIcon = directory === systemFiles.home ? homeIcons.get(entry.name) : null;
    const icon = systemIcon(entry.directory ? folderIcon ?? "folder" : appIcons[entry.app] ?? "file");
    element.prepend(icon);
    element.className = onDesktop ? "shortcut" : "explorer-entry";
    if (onDesktop) {
      const caption = document.createElement("span");
      caption.className = "shortcut-label";
      caption.textContent = label;
      element.replaceChildren(icon, caption);
      element.title = label;
      enableDragging(element, entry.name);
      const app = windows.find(item => item.panel.id === (isAbout ? "about" : entry.app));
      if (app) {
        app.shortcut = element;
        element.setAttribute("aria-controls", app.panel.id);
        element.setAttribute("aria-expanded", String(!app.panel.hidden));
      }
    }
    return element;
  }

  async function render() {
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
      layoutShortcuts();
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
  new ResizeObserver(layoutShortcuts).observe(desktopFiles);
  renderDesktop();
  render();
})();
