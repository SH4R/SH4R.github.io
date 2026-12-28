"use strict";

(() => {
  const themes = new Map([
    ["kali", "Kali"], ["matrix", "Matrix"], ["amber", "Amber"],
    ["cyberpunk", "Cyberpunk"], ["hannah-montana", "Hannah Montana"],
  ]);
  const poses = ["rest", "laptop", "seated"];
  const capri = document.querySelector("#capri");
  const options = document.querySelector(".theme-options");
  const key = "portfolio.appearance:" + new URL(".", location.href).pathname;

  function readPreference() {
    try { return JSON.parse(localStorage.getItem(key)) || {}; }
    catch { return {}; }
  }

  const saved = readPreference();
  let lastPose = poses.includes(saved.pose) ? saved.pose : null;

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]').content =
      getComputedStyle(document.documentElement).getPropertyValue("--panel").trim();

    capri.hidden = theme !== "cyberpunk";
    if (!capri.hidden) {
      // Po pierwszym losowaniu przechodzimy przez wszystkie pozy, także po odświeżeniu.
      const next = lastPose ? (poses.indexOf(lastPose) + 1) % poses.length : Math.floor(Math.random() * poses.length);
      lastPose = poses[next];
      capri.dataset.pose = lastPose;
      capri.src = "./assets/wallpapers/cyberpunk/poses/capri-" + lastPose + ".webp";
    }

    try { localStorage.setItem(key, JSON.stringify({ theme, pose: lastPose })); }
    catch { /* Przy zablokowanym zapisie wybór działa do zamknięcia strony. */ }
  }

  const initial = themes.has(saved.theme) ? saved.theme : "kali";
  for (const [id, name] of themes) {
    const card = document.createElement("label");
    card.className = "theme-card";
    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = "desktop-theme";
    radio.value = id;
    radio.checked = id === initial;
    const preview = document.createElement("span");
    preview.className = "theme-preview";
    preview.dataset.theme = id;
    preview.setAttribute("aria-hidden", "true");
    const caption = document.createElement("span");
    caption.className = "theme-caption";
    caption.textContent = name;
    if (id === "hannah-montana") {
      const note = document.createElement("small");
      note.textContent = "Podgląd";
      caption.append(note);
    }
    card.append(radio, preview, caption);
    options.append(card);
    radio.addEventListener("change", () => { if (radio.checked) applyTheme(id); });
  }
  applyTheme(initial);
})();
