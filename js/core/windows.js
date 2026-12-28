"use strict";

const clock = document.querySelector("#clock");
const timeFormat = new Intl.DateTimeFormat("pl-PL", {
  hour: "2-digit",
  minute: "2-digit",
});

function updateClock() {
  const now = new Date();
  clock.dateTime = now.toISOString();
  clock.textContent = timeFormat.format(now);
}

updateClock();
window.setInterval(updateClock, 1000);

const desktop = document.querySelector(".desktop");
const tasks = document.querySelector("#tasks");
const start = document.querySelector(".start");
const menu = document.querySelector("#app-menu");
const windows = [];
// Aktywne okno, jego pozycja w stosie i przycisk na pasku muszą zmieniać się razem.
let active = null;
let layer = 0;

function activate(app) {
  if (active === app) return;
  active?.panel.classList.remove("is-active");
  active?.task.setAttribute("aria-pressed", "false");
  active = app;
  app.panel.classList.add("is-active");
  app.task.setAttribute("aria-pressed", "true");
  app.panel.style.zIndex = ++layer;
}

function layout(app) {
  // box przechowuje rozmiar zwykłego okna, żeby po maksymalizacji można było go przywrócić.
  const box = app.box;
  const width = desktop.clientWidth;
  const height = desktop.clientHeight;
  if (!width || !height) return;
  box.width = clamp(box.width, 240, width);
  box.height = clamp(box.height, 140, height);
  box.x = clamp(box.x, 0, width - box.width);
  box.y = clamp(box.y, 0, height - box.height);
  const full = app.panel.classList.contains("is-maximized");
  Object.assign(app.panel.style, {
    left: (full ? 0 : box.x) + "px",
    top: (full ? 0 : box.y) + "px",
    width: (full ? width : box.width) + "px",
    height: (full ? height : box.height) + "px",
  });
}

function show(app) {
  start.open = false;
  app.panel.hidden = false;
  app.task.hidden = false;
  app.task.classList.remove("is-minimized");
  app.shortcut?.setAttribute("aria-expanded", "true");
  layout(app);
  activate(app);
  (app.panel.querySelector("#shell-input") ?? app.panel).focus();
}

function hide(app, minimize) {
  if(!minimize)sessionLog("syslog","closed "+app.panel.id);
  app.panel.hidden = true;
  app.shortcut?.setAttribute("aria-expanded", "false");
  app.task.hidden = !minimize;
  app.task.classList.toggle("is-minimized", minimize);
  app.task.setAttribute("aria-pressed", "false");
  app.panel.classList.remove("is-active");
  active = null;
  const next = windows.filter(item => !item.panel.hidden)
    .sort((a, b) => b.panel.style.zIndex - a.panel.style.zIndex)[0];
  if (next) show(next);
  else (minimize ? app.task : app.shortcut ?? start.querySelector("summary")).focus();
}

function toggleSize(app) {
  const full = app.panel.classList.toggle("is-maximized");
  const button = app.panel.querySelector("[data-maximize]");
  button.textContent = full ? "❐" : "□";
  button.title = full ? tr("Przywróć rozmiar","Restore size") : tr("Maksymalizuj","Maximize");
  button.setAttribute("aria-label", button.title);
  layout(app);
}

function bindGesture(app, handle, resize) {
  handle.addEventListener("pointerdown", event => {
    if (matchMedia("(max-width: 600px)").matches || !event.isPrimary || event.button !== 0 || event.target.closest("button") ||
        app.panel.classList.contains("is-maximized")) return;
    event.preventDefault();
    app.panel.focus();
    const origin = { ...app.box };
    const pointer = event.pointerId;
    handle.setPointerCapture(pointer);
    function move(current) {
      if (current.pointerId !== pointer) return;
      const dx = current.clientX - event.clientX;
      const dy = current.clientY - event.clientY;
      if (resize) {
        app.box.width = clamp(origin.width + dx, 240, desktop.clientWidth - origin.x);
        app.box.height = clamp(origin.height + dy, 140, desktop.clientHeight - origin.y);
      } else {
        app.box.x = origin.x + dx;
        app.box.y = origin.y + dy;
      }
      layout(app);
    }
    handle.addEventListener("pointermove", move);
    handle.addEventListener("lostpointercapture", () => {
      handle.removeEventListener("pointermove", move);
    }, { once: true });
  });
}

function openApp(id) {
  const app = windows.find(item => item.panel.id === id);
  if (!app) return false;
  sessionLog("syslog", "opened " + id);
  show(app);
  app.panel.dispatchEvent(new Event("appopen"));
  return true;
}

// Każda sekcja .app-window z desktop.html dostaje wspólne kontrolki, wpis w menu i przycisk na pasku.
for (const panel of document.querySelectorAll(".app-window")) {
  const bar = panel.querySelector(".title-bar");
  bar.prepend(systemIcon(appIcons[panel.id]));
  const close = bar.querySelector("[data-close]");
  const controls = document.querySelector("#window-tools").content.firstElementChild.cloneNode(true);
  bar.append(controls);
  controls.append(close);
  panel.tabIndex = -1;

  const name = panel.dataset.name;
  const task = document.createElement("button");
  task.textContent = name;
  task.prepend(systemIcon(appIcons[panel.id]));
  task.setAttribute("aria-controls", panel.id);
  const entry = task.cloneNode(true);
  menu.append(entry);
  tasks.append(task);
  task.hidden = true;

  const isTerminal = panel.id === "terminal";
  const isExplorer = panel.id === "explorer";
  const width = Math.min(desktop.clientWidth, panel.id==="incident" ? 850 : isTerminal || isExplorer ? 580 : 540);
  const height = panel.id==="incident" ? 570 : panel.id === "contact" ? 680 :
    isExplorer || panel.id === "settings" ? 380 : isTerminal ? 310 : 280;
  const freeWidth = desktop.clientWidth - width;
  const app = { panel, task, box: {
    x: isTerminal ? freeWidth * .93 : isExplorer ? Math.min(115, freeWidth * .2) : freeWidth / 2,
    y: (desktop.clientHeight - height) * (isTerminal ? .26 : .16),
    width, height,
  }};
  if(panel.id==="incident")app.box.y=Math.max(0,(desktop.clientHeight-height)/2);
  windows.push(app);
  const grip = document.createElement("div");
  grip.className = "size-grip";
  grip.title = "Przeciągnij, aby zmienić rozmiar";
  panel.append(grip);
  bindGesture(app, bar, false);
  bindGesture(app, grip, true);

  entry.addEventListener("click", () => openApp(panel.id));
  task.addEventListener("click", () => active === app ? hide(app, true) : show(app));
  panel.addEventListener("pointerdown", () => activate(app));
  panel.addEventListener("focusin", () => activate(app));
  close.addEventListener("click", () => hide(app, false));
  controls.querySelector("[data-minimize]").addEventListener("click", () => hide(app, true));
  controls.querySelector("[data-maximize]").addEventListener("click", () => toggleSize(app));
  bar.addEventListener("dblclick", event => {
    if(matchMedia("(max-width: 600px)").matches)return;
    if (!event.target.closest("button")) toggleSize(app);
  });
}

for (const event of ["resize","resume"]) window.addEventListener(event, () => windows.forEach(layout));
document.addEventListener("pointerdown", event => {
  if (!start.contains(event.target)) start.open = false;
});
document.addEventListener("keydown", event => {
  if (event.key !== "Escape" || document.querySelector("dialog:modal")) return;
  if (document.body.matches(".overloaded,.backstage-active") || event.target.closest?.(".incident")) return;
  if (start.open) {
    start.open = false;
    start.querySelector("summary").focus();
  } else if (active) {
    hide(active, false);
  }
});
