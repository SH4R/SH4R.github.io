"use strict";

(() => {
  const directory = projectFiles.directory;
  const path = document.querySelector("#project-path");
  const content = document.querySelector("#project-content");
  const back = document.querySelector("#project-back");
  let files = new Map();
  let revision = 0;

  function button(label, action) {
    const element = document.createElement("button");
    element.type = "button";
    element.textContent = label;
    element.addEventListener("click", action);
    return element;
  }

  function renderDirectory(selected) {
    revision++;
    path.textContent = directory;
    back.hidden = true;
    content.replaceChildren();
    if (!files.size) content.textContent = "Ten folder jest pusty.";
    for (const name of files.keys()) {
      const entry = button(name, () => openFile(name));
      entry.className = "project-file";
      content.append(entry);
      if (name === selected) entry.focus();
    }
  }

  async function loadDirectory() {
    content.textContent = "Odczytywanie katalogu…";
    try {
      files = await projectFiles.list();
      renderDirectory();
    } catch {
      content.textContent = location.protocol === "file:"
        ? "Otwórz stronę przez localhost lub GitHub Pages, aby wczytać katalog. "
        : "Nie udało się odczytać katalogu projektów. ";
      content.append(button("Spróbuj ponownie", loadDirectory));
    }
  }

  async function openFile(name) {
    const request = ++revision;
    const source = files.get(name);
    path.textContent = directory + name;
    back.hidden = false;
    back.focus();
    content.textContent = "Odczytywanie pliku…";
    try {
      const text = await projectFiles.read(source);
      if (request !== revision) return;
      if (/\.md$/i.test(source)) content.replaceChildren(renderMarkdown(text));
      else {
        const pre = document.createElement("pre");
        pre.textContent = text;
        content.replaceChildren(pre);
      }
    } catch {
      if (request !== revision) return;
      content.textContent = "Nie udało się odczytać pliku. ";
      content.append(button("Spróbuj ponownie", () => openFile(name)));
    }
  }

  // Build DOM nodes so project text, including HTML examples, stays inert.
  function appendInline(parent, text) {
    const tokens = /(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\(https?:\/\/[^\s)]+\))/g;
    for (const part of text.split(tokens)) {
      const link = /^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/.exec(part);
      if (link) {
        const a = document.createElement("a");
        a.textContent = link[1];
        a.href = link[2];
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
    function flushParagraph() {
      if (!paragraph.length) return;
      const p = document.createElement("p");
      appendInline(p, paragraph.join(" "));
      article.append(p);
      paragraph = [];
    }
    for (const line of text.replace(/\r\n?/g, "\n").split("\n")) {
      if (/^```/.test(line)) {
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

  back.addEventListener("click", () => renderDirectory(path.textContent.slice(directory.length)));
  loadDirectory();
})();
