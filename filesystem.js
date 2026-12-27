"use strict";

const systemFiles = (() => {
  const home = "/home/guest";
  const desktop = home + "/Desktop";
  let index;

  async function list(path) {
    index ??= fetch("./data/tree.json").then(response => {
      if (!response.ok) throw new Error("Nie udało się odczytać drzewa katalogów.");
      return response.json();
    }).catch(error => {
      index = null;
      throw error;
    });
    const tree = await index;
    if (!Object.hasOwn(tree, path)) throw new Error("Nie znaleziono katalogu: " + path);
    return tree[path];
  }

  const parent = path => path.slice(0, path.lastIndexOf("/")) || "/";
  const join = (directory, name) => (directory === "/" ? "" : directory) + "/" + name;

  function url(path, entry) {
    return "./system" + join(parent(path), entry.source ?? entry.name)
      .split("/").map(encodeURIComponent).join("/");
  }

  async function read(path) {
    const entries = await list(parent(path));
    const entry = entries.find(item => item.name === path.slice(path.lastIndexOf("/") + 1));
    if (path === "/" || entry?.directory) throw new Error("To jest katalog: " + path);
    if (!entry) throw new Error("Nie znaleziono pliku: " + path);
    const response = await fetch(url(path, entry));
    if (!response.ok) throw new Error("Nie udało się odczytać pliku: " + path);
    return response.text();
  }

  return { home, desktop, about: desktop + "/O mnie.txt", list, parent, join, url, read };
})();

const projectFiles = {
  directory: "/home/guest/projects/",

  async list() {
    const response = await fetch("./data/filesystem.json");
    if (!response.ok) throw new Error("Nie udało się odczytać katalogu.");
    const entries = (await response.json())[this.directory];
    if (!entries || typeof entries !== "object" || Array.isArray(entries)) {
      throw new Error("Nieprawidłowy katalog projektów.");
    }
    return new Map(Object.entries(entries));
  },

  async read(source) {
    if (typeof source !== "string" || !/^[^/\\:]+\.(md|txt)$/i.test(source)) {
      throw new Error("Nieprawidłowa ścieżka pliku.");
    }
    const response = await fetch("./system/home/guest/projects/" + encodeURIComponent(source));
    if (!response.ok) throw new Error("Nie udało się odczytać pliku.");
    return response.text();
  }
};
