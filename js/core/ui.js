"use strict";

// Identyfikator aplikacji wskazuje symbol w arkuszu ikon wspólnym dla pulpitu, menu i okien.
const appIcons = { portfolio:"portfolio", incident:"case", contact: "mail", projects: "projects", explorer: "folder", terminal: "terminal", settings: "settings" };

function systemIcon(name) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  const use = document.createElementNS(ns, "use");
  use.setAttribute("href", "./assets/icons.svg#" + name);
  svg.setAttribute("aria-hidden", "true");
  svg.classList.add("file-icon");
  svg.append(use);
  return svg;
}

function createButton(label, action) {
  const element = document.createElement("button");
  element.type = "button";
  element.textContent = label;
  element.addEventListener("click", action);
  return element;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}
