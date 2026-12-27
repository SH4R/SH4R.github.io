"use strict";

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
    const response = await fetch("./data/projects/" + encodeURIComponent(source));
    if (!response.ok) throw new Error("Nie udało się odczytać pliku.");
    return response.text();
  }
};
