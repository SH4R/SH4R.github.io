"use strict";

(() => {
  const panel = document.querySelector("#terminal");
  const form = document.querySelector("#shell-form");
  const input = document.querySelector("#shell-input");
  const prompt = document.querySelector("#shell-prompt");
  const log = document.querySelector("#shell-log");
  const home = "/home/guest";
  const projects = projectFiles.directory.slice(0, -1);
  const folders = new Map([
    ["/", ["home/"]], ["/home", ["guest/"]], [home, ["projects/"]], [projects, []]
  ]);
  const history = [];
  let cwd = home;
  let position = 0;
  let draft = "";

  function resolve(path) {
    const expanded = path.replace(/^~(?=\/|$)/, home);
    const parts = (expanded.startsWith("/") ? expanded : cwd + "/" + expanded).split("/");
    const result = [];
    for (const part of parts) {
      if (part === "..") result.pop();
      else if (part && part !== ".") result.push(part);
    }
    return "/" + result.join("/");
  }

  async function list(path) {
    if (!folders.has(path)) throw new Error("Nie znaleziono katalogu: " + path);
    if (path === projects) return [...(await projectFiles.list()).keys()];
    return folders.get(path);
  }

  async function cat(arg) {
    if (!arg) throw new Error("Użycie: cat nazwa-pliku");
    const path = resolve(arg);
    if (folders.has(path)) throw new Error("To jest katalog: " + path);
    const split = path.lastIndexOf("/");
    if (path.slice(0, split) === projects) {
      const files = await projectFiles.list();
      const name = path.slice(split + 1);
      if (files.has(name)) return projectFiles.read(files.get(name));
    }
    throw new Error("Nie znaleziono pliku: " + path);
  }

  const commands = {
    help: () => "ls [ścieżka]   lista plików\ncd [katalog]   zmiana katalogu (.. poziom wyżej, ~ do domu)\npwd            bieżąca ścieżka\ncat <plik>     odczyt pliku\nprojects       przejdź do projektów i pokaż listę\nabout          o autorze\nwhoami         bieżący użytkownik\nhistory        historia poleceń\ndate           data i czas\nclear          wyczyść ekran\nexit           zamknij terminal\n\n↑ ↓ historia · Tab uzupełnia polecenie lub ścieżkę",
    pwd: () => cwd,
    whoami: () => "guest",
    about: () => document.querySelector("#about .document").innerText.trim() ||
      document.querySelector("#about .document").textContent.trim(),
    date: () => new Date().toLocaleString("pl-PL"),
    history: () => history.map((line, i) => (i + 1) + "  " + line).join("\n"),
    clear: () => { log.replaceChildren(); },
    exit: () => { panel.querySelector("[data-close]").click(); },
    ls: async arg => (await list(resolve(arg))).join("\n"),
    cd: arg => {
      const path = resolve(arg || home);
      if (!folders.has(path)) throw new Error("Nie znaleziono katalogu: " + path);
      cwd = path;
    },
    projects: async () => {
      const names = await list(projects);
      cwd = projects;
      return names.join("\n");
    },
    cat
  };

  function print(text) {
    const line = document.createElement("div");
    line.textContent = text;
    log.append(line);
  }

  function errorMessage(error) {
    if (location.protocol === "file:" && error instanceof TypeError) {
      return "Odczyt plików wymaga otwarcia portfolio przez localhost lub GitHub Pages.";
    }
    return error.message;
  }

  form.addEventListener("submit", async event => {
    event.preventDefault();
    const line = input.value.trim();
    if (!line || input.readOnly) return;
    print(prompt.textContent + " " + line);
    input.value = "";
    input.readOnly = true;
    history.push(line);
    position = history.length;
    draft = "";
    const [, name, rest] = /^(\S+)\s*(.*)$/.exec(line);
    try {
      if (!Object.hasOwn(commands, name)) throw new Error("Nieznane polecenie. Wpisz help.");
      const result = await commands[name](rest.replace(/^(["'])(.*)\1$/, "$2"));
      if (result) print(result);
    } catch (error) {
      print(errorMessage(error));
    } finally {
      prompt.textContent = "guest@portfolio:" + (cwd.startsWith(home) ? "~" + cwd.slice(home.length) : cwd) + "$";
      input.readOnly = false;
      form.parentElement.scrollTop = form.parentElement.scrollHeight;
    }
  });

  input.addEventListener("keydown", async event => {
    if (input.readOnly) return;
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      if (position === history.length) draft = input.value;
      const step = event.key === "ArrowUp" ? -1 : 1;
      position = Math.max(0, Math.min(history.length, position + step));
      input.value = history[position] ?? draft;
      input.setSelectionRange(input.value.length, input.value.length);
      return;
    }
    const original = input.value;
    if (event.key !== "Tab" || event.shiftKey || !original || input.selectionStart !== original.length) return;
    const match = /^(ls|cd|cat)\s+(.*)$/.exec(original);
    if (!match && /\s/.test(original)) return;
    event.preventDefault();
    let prefix = "";
    let fragment = original;
    let options = Object.keys(commands);
    if (match) {
      const split = match[2].lastIndexOf("/") + 1;
      const parent = match[2].slice(0, split);
      prefix = match[1] + " " + parent;
      fragment = match[2].slice(split);
      try {
        options = await list(resolve(parent));
        if (match[1] === "cd") options = options.filter(name => name.endsWith("/"));
      } catch { return; }
    }
    if (input.value !== original) return;
    const matches = options.filter(name => name.startsWith(fragment));
    if (matches.length === 1) input.value = prefix + matches[0];
    if (matches.length > 1) print(matches.join("  "));
  });

  document.querySelector('.shortcut[aria-controls="terminal"]').click();
})();
