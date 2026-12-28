"use strict";

(() => {
  const panel = document.querySelector("#terminal");
  const form = document.querySelector("#shell-form");
  const input = document.querySelector("#shell-input");
  const prompt = form.querySelector(".shell-prompt");
  const promptPath = prompt.querySelector(".term-path");
  const log = document.querySelector("#shell-log");
  const home = systemFiles.home;
  const projects = projectFiles.directory.slice(0, -1);
  const history = [];
  let cwd = home;
  let position = 0;
  let draft = "";

  function resolve(path) {
    // Ścieżki bez początkowego ukośnika liczymy od bieżącego katalogu tej sesji.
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
    return (await systemFiles.list(path)).map(entry => entry.name + (entry.directory ? "/" : ""));
  }

  async function cat(arg) {
    if (!arg) throw new Error("Użycie: cat nazwa-pliku");
    return systemFiles.read(resolve(arg));
  }

  // Polecenia są funkcjami strony. Zwracają tekst lub węzły DOM do historii terminala.
  const commands = {
    help: () => {
      const entries = [
        ["ls [ścieżka]", "lista plików"],
        ["cd [katalog]", "zmiana katalogu (.. poziom wyżej, ~ do domu)"],
        ["pwd", "bieżąca ścieżka"],
        ["cat <plik>", "odczyt pliku"],
        ["projects", "przejdź do projektów i pokaż listę"],
        ["about", "o autorze"],
        ["contact", "otwórz formularz kontaktowy"],
        ["whoami", "bieżący użytkownik"],
        ["history", "historia poleceń"],
        ["date", "data i czas"],
        ["clear", "wyczyść ekran"],
        ["exit", "zamknij terminal"],
      ];
      const result = formatItems(entries, ([usage, description]) => {
        const row = document.createDocumentFragment();
        row.append(styled(usage.padEnd(15), "term-command"), description);
        return row;
      }, "\n");
      result.append("\n\n↑ ↓ historia · Tab uzupełnia polecenie lub ścieżkę");
      return result;
    },
    pwd: () => styled(cwd, "term-path"),
    whoami: () => styled("guest", "prompt-host"),
    about: () => systemFiles.read(systemFiles.about),
    date: () => new Date().toLocaleString("pl-PL"),
    history: () => formatItems(history, (line, i) => {
      const row = document.createDocumentFragment();
      row.append((i + 1) + "  ", styled(line, "term-command"));
      return row;
    }, "\n"),
    clear: () => { log.replaceChildren(); },
    exit: () => { panel.querySelector("[data-close]").click(); },
    ls: async arg => formatItems(await list(resolve(arg)), fileName, "\n"),
    cd: async arg => {
      const path = resolve(arg || home);
      await systemFiles.list(path);
      cwd = path;
    },
    contact: () => { openApp("contact"); },
    projects: async () => {
      const names = await list(projects);
      cwd = projects;
      return formatItems(names, fileName, "\n");
    },
    cat
  };

  function styled(text, className) {
    const span = document.createElement("span");
    span.className = className;
    span.textContent = text;
    return span;
  }

  function fileName(name) {
    return name.endsWith("/") ? styled(name, "term-path") : name;
  }

  function formatItems(items, format, separator) {
    const fragment = document.createDocumentFragment();
    items.forEach((item, index) => {
      if (index) fragment.append(separator);
      fragment.append(format(item, index));
    });
    return fragment.childNodes.length ? fragment : "";
  }

  function print(...parts) {
    const line = document.createElement("div");
    line.append(...parts);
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
    // Kopia zachowuje katalog z chwili wydania polecenia, również po późniejszym cd.
    const pastPrompt = styled("", "shell-prompt");
    pastPrompt.append(...Array.from(prompt.childNodes, node => node.cloneNode(true)));
    print(pastPrompt, " ", styled(line, "term-command"));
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
      print(styled(errorMessage(error), "term-error"));
    } finally {
      promptPath.textContent = cwd === home || cwd.startsWith(home + "/") ? "~" + cwd.slice(home.length) : cwd;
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
    if (matches.length > 1) {
      print(formatItems(matches, match ? fileName : name => styled(name, "term-command"), "  "));
    }
  });

  openApp("terminal");
})();
