"use strict";

(() => {
  const directory = systemFiles.home + "/projects/";
  const path = document.querySelector("#project-path");
  const content = document.querySelector("#project-content");
  const back = document.querySelector("#project-back");
  path.textContent = directory;
  let files = new Map();
  let revision = 0;

  function renderDirectory(selected) {
    revision++;
    path.textContent = directory;
    back.hidden = true;
    content.replaceChildren();
    if (!files.size) content.textContent = "Ten folder jest pusty.";
    for (const name of files.keys()) {
      const entry = createButton(name, () => openFile(name));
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
      content.append(createButton("Spróbuj ponownie", loadDirectory));
    }
  }

  async function openFile(name) {
    // Powrót do katalogu unieważnia odczyt, nawet jeśli odpowiedź z plikiem dopiero nadejdzie.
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
      content.append(createButton("Spróbuj ponownie", () => openFile(name)));
    }
  }

  back.addEventListener("click", () => renderDirectory(path.textContent.slice(directory.length)));
  window.addEventListener("localechange",()=>{
    if(!back.hidden)openFile(path.textContent.slice(directory.length));
  });
  loadDirectory();
})();
