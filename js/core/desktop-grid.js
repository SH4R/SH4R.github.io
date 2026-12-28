"use strict";

// Siatka przechowuje preferowane pozycje, a przy zmianie rozmiaru dopasowuje je do dostępnych pól.
const desktopGrid = (() => {
  const desktopFiles = document.querySelector(".desktop-files");
  const positions = new WeakMap();

  function gridMetrics() {
    const style = getComputedStyle(desktopFiles);
    const left = parseFloat(style.paddingLeft);
    const top = parseFloat(style.paddingTop);
    const width = parseFloat(style.gridTemplateColumns);
    const height = parseFloat(style.gridAutoRows);
    const columns = Math.max(1, Math.floor((desktopFiles.clientWidth - left - parseFloat(style.paddingRight)) / width));
    const visibleRows = Math.floor((desktopFiles.clientHeight - top - parseFloat(style.paddingBottom)) / height);
    const rows = Math.max(visibleRows, Math.ceil(desktopFiles.childElementCount / columns));
    return { left, top, width, height, columns, rows };
  }

  function nearestCell(x, y, grid) {
    return {
      column: clamp(Math.round((x - grid.left) / grid.width), 0, grid.columns - 1),
      row: clamp(Math.round((y - grid.top) / grid.height), 0, grid.rows - 1),
    };
  }

  function setCell(icon, cell) {
    icon.style.gridColumnStart = cell.column + 1;
    icon.style.gridRowStart = cell.row + 1;
  }

  function currentCell(icon) {
    return { column: Number(icon.style.gridColumnStart) - 1, row: Number(icon.style.gridRowStart) - 1 };
  }

  function layoutShortcuts() {
    const icons = Array.from(desktopFiles.querySelectorAll(".shortcut"));
    if (!icons.length || !desktopFiles.clientWidth) return;
    const grid = gridMetrics();
    const available = [];
    for (let column = 0; column < grid.columns; column++) {
      for (let row = 0; row < grid.rows; row++) available.push({ column, row });
    }
    // Najpierw przywracamy zapisane pozycje. Nowe ikony zajmują pozostałe pola.
    icons.sort((a, b) => Number(positions.has(b)) - Number(positions.has(a)));
    for (const icon of icons) {
      const saved = positions.get(icon);
      let index = 0;
      if (saved) {
        const preferred = Number.isInteger(saved.column) ? saved : nearestCell(saved.x, saved.y, grid);
        const distance = cell => Math.hypot(cell.column - preferred.column, cell.row - preferred.row);
        for (let i = 1; i < available.length; i++) {
          if (distance(available[i]) < distance(available[index])) index = i;
        }
      }
      setCell(icon, available.splice(index, 1)[0]);
    }
  }

  function moveGroup(group, dx, dy) {
    const grid = gridMetrics();
    const cells = group.map(currentCell);
    const columns = cells.map(cell => cell.column);
    const rows = cells.map(cell => cell.row);
    const x = clamp(Math.round(dx / grid.width), -Math.min(...columns), grid.columns - 1 - Math.max(...columns));
    const y = clamp(Math.round(dy / grid.height), -Math.min(...rows), grid.rows - 1 - Math.max(...rows));
    if (!x && !y) return;

    // Follow overlapping moves backwards to find the vacant cell for each displaced icon.
    const key = cell => cell.column + ":" + cell.row;
    const origins = new Map();
    const destinations = cells.map(cell => {
      const target = { column: cell.column + x, row: cell.row + y };
      origins.set(key(target), cell);
      return target;
    });
    const icons = desktopFiles.querySelectorAll(".shortcut");
    for (const item of icons) {
      if (group.includes(item)) continue;
      let cell = currentCell(item);
      while (origins.has(key(cell))) cell = origins.get(key(cell));
      setCell(item, cell);
    }
    group.forEach((item, index) => setCell(item, destinations[index]));
    for (const item of icons) {
      const position = currentCell(item);
      positions.set(item, position);
      try { localStorage.setItem(item.dataset.positionKey, JSON.stringify(position)); } catch {}
    }
  }

  function enableDragging(icon, name) {
    const key = `portfolio.desktop:${sessionPath}:${name}`;
    icon.dataset.positionKey = key;
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      // Wcześniejsza wersja pulpitu zapisywała piksele zamiast kolumn i wierszy.
      if ((Number.isInteger(saved?.column) && Number.isInteger(saved?.row)) ||
          (Number.isFinite(saved?.x) && Number.isFinite(saved?.y))) positions.set(icon, saved);
    } catch { /* Podgląd może blokować zapis. Wtedy układ działa w pamięci. */ }

    let press = null;
    let dragged = false;
    icon.addEventListener("pointerdown", event => {
      if (event.pointerType === "touch") return;
      if (!event.isPrimary || event.button !== 0 || press) return;
      press = {
        id: event.pointerId, startX: event.clientX, startY: event.clientY,
        group: icon.classList.contains("chosen")
          ? Array.from(desktopFiles.querySelectorAll(".shortcut.chosen")) : [icon],
      };
      dragged = false;
      icon.setPointerCapture(event.pointerId);
    });
    icon.addEventListener("pointermove", event => {
      if (press?.id !== event.pointerId) return;
      const dx = event.clientX - press.startX;
      const dy = event.clientY - press.startY;
      if (!dragged && Math.hypot(dx, dy) < 5) return;
      dragged = true;
      for (const item of press.group) {
        item.classList.add("is-dragging");
        item.style.transform = `translate(${dx}px, ${dy}px)`;
      }
    });
    function finishDrag() {
      for (const item of press.group) {
        item.style.transform = "";
        item.classList.remove("is-dragging");
      }
      press = null;
    }
    icon.addEventListener("pointerup", event => {
      if (press?.id !== event.pointerId) return;
      if (dragged) {
        moveGroup(press.group, event.clientX - press.startX, event.clientY - press.startY);
      } else {
        for (const item of press.group) item.classList.toggle("chosen", item === icon);
      }
      finishDrag();
    });
    icon.addEventListener("lostpointercapture", event => {
      if (press?.id !== event.pointerId) return;
      finishDrag();
      layoutShortcuts();
    });
    icon.addEventListener("click", event => {
      if (dragged && event.detail > 0) event.stopImmediatePropagation();
    }, true);
  }

  new ResizeObserver(layoutShortcuts).observe(desktopFiles);
  window.addEventListener("resume", layoutShortcuts);
  function arrange(){
    for(const icon of desktopFiles.querySelectorAll(".shortcut")){
      positions.delete(icon);
      try { localStorage.removeItem(icon.dataset.positionKey); } catch {}
    }
    layoutShortcuts();
  }
  return { enableDragging, layoutShortcuts, arrange };
})();
