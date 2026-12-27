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
let active = null;
let layer = 0;

function activate(app) {
  active?.panel.classList.remove("is-active");
  active?.task.setAttribute("aria-pressed", "false");
  active = app;
  app.panel.classList.add("is-active");
  app.task.setAttribute("aria-pressed", "true");
  app.panel.style.zIndex = ++layer;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function layout(app) {
  const box = app.box;
  const width = desktop.clientWidth;
  const height = desktop.clientHeight;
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
  app.shortcut.setAttribute("aria-expanded", "true");
  layout(app);
  activate(app);
  (app.panel.querySelector("#shell-input") ?? app.panel).focus();
}

function hide(app, minimize) {
  app.panel.hidden = true;
  app.shortcut.setAttribute("aria-expanded", "false");
  app.task.hidden = !minimize;
  app.task.classList.toggle("is-minimized", minimize);
  app.task.setAttribute("aria-pressed", "false");
  app.panel.classList.remove("is-active");
  active = null;
  const next = windows.filter(item => !item.panel.hidden)
    .sort((a, b) => b.panel.style.zIndex - a.panel.style.zIndex)[0];
  if (next) show(next);
  else (minimize ? app.task : app.shortcut).focus();
}

function toggleSize(app) {
  const full = app.panel.classList.toggle("is-maximized");
  const button = app.panel.querySelector("[data-maximize]");
  button.textContent = full ? "❐" : "□";
  button.title = full ? "Przywróć rozmiar" : "Maksymalizuj";
  button.setAttribute("aria-label", button.title);
  layout(app);
}

function bindGesture(app, handle, resize) {
  handle.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0 || event.target.closest("button") ||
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

for (const shortcut of document.querySelectorAll(".shortcut")) {
  const panel = document.getElementById(shortcut.getAttribute("aria-controls"));
  const bar = panel.querySelector(".title-bar");
  const close = bar.querySelector("[data-close]");
  const controls = document.querySelector("#window-tools").content.firstElementChild.cloneNode(true);
  bar.append(controls);
  controls.append(close);
  panel.tabIndex = -1;

  const name = shortcut.lastChild.textContent.trim();
  const task = document.createElement("button");
  task.textContent = name;
  task.setAttribute("aria-controls", panel.id);
  const entry = task.cloneNode(true);
  menu.append(entry);
  tasks.append(task);
  task.hidden = true;

  const offset = panel.id === "terminal" ? 0 : windows.length * 38;
  const app = { panel, shortcut, task, box: {
    x: (desktop.clientWidth - 540) / 2 + offset,
    y: (desktop.clientHeight - 280) / 2 + offset,
    width: 540, height: 280,
  }};
  windows.push(app);
  const grip = document.createElement("div");
  grip.className = "size-grip";
  grip.title = "Przeciągnij, aby zmienić rozmiar";
  panel.append(grip);
  bindGesture(app, bar, false);
  bindGesture(app, grip, true);

  for (const launcher of [shortcut, entry]) {
    launcher.addEventListener("click", () => show(app));
  }
  task.addEventListener("click", () => active === app ? hide(app, true) : show(app));
  panel.addEventListener("pointerdown", () => activate(app));
  panel.addEventListener("focusin", () => activate(app));
  close.addEventListener("click", () => hide(app, false));
  controls.querySelector("[data-minimize]").addEventListener("click", () => hide(app, true));
  controls.querySelector("[data-maximize]").addEventListener("click", () => toggleSize(app));
  bar.addEventListener("dblclick", event => {
    if (!event.target.closest("button")) toggleSize(app);
  });
}

window.addEventListener("resize", () => windows.forEach(layout));
document.addEventListener("pointerdown", event => {
  if (!start.contains(event.target)) start.open = false;
});
document.addEventListener("keydown", event => {
  if (event.key !== "Escape") return;
  if (start.open) {
    start.open = false;
    start.querySelector("summary").focus();
  } else if (active) {
    hide(active, false);
  }
});
