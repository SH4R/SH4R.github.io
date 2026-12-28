import { readdir, readFile, writeFile } from "node:fs/promises";
import { watch } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("../system/", import.meta.url));
const target = new URL("../data/tree.json", import.meta.url);
const aliases = new URL("../data/filesystem.json", import.meta.url);

// Skrypt działa w Node podczas edycji treści. Do publikacji trafia gotowe drzewo katalogów.
async function buildIndex() {
  const tree = {};
  const names = JSON.parse(await readFile(aliases, "utf8"));

  async function visit(path) {
    const entries = [];
    tree[path] = entries;
    const children = await readdir(join(root, path), { withFileTypes: true });
    children.sort((a, b) => a.name.localeCompare(b.name, "pl"));
    const mappings = Object.entries(names[path + "/"] ?? {});
    for (const child of children) {
      // The public index is generated from disk, including untracked files.
      if (child.name === ".gitkeep" || /^(?:\.env(?:\..*)?|.*\.(?:key|pem|p12|pfx)|0xDEAD-author\.md)$/i.test(child.name)) continue;
      const childPath = (path === "/" ? "" : path) + "/" + child.name;
      if (child.isDirectory()) {
        entries.push({ name: child.name, directory: true });
        await visit(childPath);
      } else if (child.isFile()) {
        const alias = mappings.find(([, filename]) => filename === child.name);
        const entry = alias ? { name: alias[0], source: child.name } : { name: child.name };
        // Some static servers refuse requests for dotfiles. Include only the
        // fictional shell files from the virtual home directories in the index.
        if (/^\/(?:home\/(?:guest|user|sh4r|hannah)|root)\/\.(?:bash_history|profile)$/.test(childPath)) {
          entry.text = (await readFile(join(root, childPath), "utf8")).replace(/\r\n/g, "\n");
        }
        // Skrót może wskazywać okno aplikacji lub zewnętrzną stronę HTTPS.
        if (child.name.endsWith(".desktop")) {
          const text = await readFile(join(root, childPath), "utf8");
          const url = /^URL=(.+)$/m.exec(text)?.[1].trim();
          if (url?.match(/^#[a-z][a-z0-9-]*$/)) entry.app = url.slice(1);
          if (url?.startsWith("https://")) entry.href = new URL(url).href;
          if (entry.app || entry.href) {
            entry.label = /^Name=(.+)$/m.exec(text)?.[1].trim() || child.name;
          }
        }
        entries.push(entry);
      }
    }
    if (new Set(entries.map(entry => entry.name)).size !== entries.length) {
      throw new Error("Powtarzająca się nazwa w katalogu " + path);
    }
  }

  await visit("/");
  const json = JSON.stringify(tree, null, 2) + "\n";
  if (json !== await readFile(target, "utf8").catch(() => "")) await writeFile(target, json);
}

await buildIndex();
if (process.argv.includes("--watch")) {
  // Edytor potrafi zgłosić kilka zmian naraz. Kolejka zapobiega równoczesnym zapisom indeksu.
  let pending = Promise.resolve();
  let timer;
  const schedule = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      pending = pending.then(buildIndex).catch(error => console.error(error.message));
    }, 100);
  };
  watch(root, { recursive: true }, schedule);
  watch(aliases, schedule);
}
