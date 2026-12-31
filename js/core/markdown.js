"use strict";

// Dokumenty portfolio składają się z węzłów DOM. HTML pozostaje zwykłym tekstem.
function appendInline(parent, text) {
  const tokens = /(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^\s)]+\))/g;
  for (const part of text.split(tokens)) {
    const link = /^\[([^\]]+)\]\((https:\/\/[^\s)]+|mailto:[\w.+-]+@[\w.-]+)\)$/.exec(part);
    if (link) {
      const a = document.createElement("a");
      a.textContent = link[1];
      a.href = link[2];
      if (a.protocol !== "mailto:") {
        a.target = "_blank";
        a.rel = "noopener noreferrer";
      }
      parent.append(a);
    } else if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      const code = document.createElement("code");
      code.textContent = part.slice(1, -1);
      parent.append(code);
    } else if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      const strong = document.createElement("strong");
      strong.textContent = part.slice(2, -2);
      parent.append(strong);
    } else parent.append(part);
  }
}

function renderMarkdown(text) {
  const article = document.createElement("article");
  let paragraph = [];
  let list = null;
  let code = null;
  let table = null;
  function flushParagraph() {
    if (!paragraph.length) return;
    const p = document.createElement("p");
    appendInline(p, paragraph.join(" "));
    article.append(p);
    paragraph = [];
  }
  for (const line of text.replace(/\r\n?/g, "\n").split("\n")) {
    const cells = !code && /^\|.*\|\s*$/.test(line) ? line.trim().slice(1,-1).split("|").map(cell=>cell.trim()) : null;
    if (!cells) table = null;
    if (cells) {
      flushParagraph();
      list = null;
      if (cells.every(cell=>/^:?-{3,}:?$/.test(cell))) continue;
      const header = !table;
      if (header) {
        table = document.createElement("table");
        article.append(table);
      }
      const section = header ? table.createTHead() : table.tBodies[0] || table.createTBody();
      const row = section.insertRow();
      for (const value of cells) {
        const cell = document.createElement(header ? "th" : "td");
        if (header) cell.scope = "col";
        appendInline(cell,value);
        row.append(cell);
      }
    } else if (/^```/.test(line)) {
      flushParagraph();
      list = null;
      if (code) code = null;
      else {
        code = document.createElement("pre");
        article.append(code);
      }
    } else if (code) code.append(line + "\n");
    else {
      const heading = /^(#{1,6})\s+(.+)$/.exec(line);
      const item = /^\s*([-*+]|\d+\.)\s+(.+)$/.exec(line);
      if (heading || item || !line.trim()) flushParagraph();
      if (!item) list = null;
      if (heading) {
        const h = document.createElement("h" + heading[1].length);
        appendInline(h, heading[2]);
        article.append(h);
      } else if (item) {
        const tag = item[1].endsWith(".") ? "ol" : "ul";
        if (list?.localName !== tag) {
          list = document.createElement(tag);
          article.append(list);
        }
        const li = document.createElement("li");
        appendInline(li, item[2]);
        list.append(li);
      } else if (line.trim()) paragraph.push(line.trim());
    }
  }
  flushParagraph();
  return article;
}
