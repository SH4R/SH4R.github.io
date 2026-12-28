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
    if (!icons.length) return;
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

  function enableDragging(icon, name) {
    const key = `portfolio.desktop:${location.pathname}:${name}`;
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
      if (!event.isPrimary || event.button !== 0 || press) return;
      const bounds = icon.getBoundingClientRect();
      const surface = desktopFiles.getBoundingClientRect();
      press = {
        id: event.pointerId, startX: event.clientX, startY: event.clientY,
        x: bounds.left - surface.left + desktopFiles.scrollLeft,
        y: bounds.top - surface.top + desktopFiles.scrollTop,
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
      icon.classList.add("is-dragging");
      icon.style.transform = `translate(${dx}px, ${dy}px)`;
    });
    icon.addEventListener("pointerup", event => {
      if (press?.id !== event.pointerId) return;
      if (dragged) {
        const cell = nearestCell(press.x + event.clientX - press.startX,
          press.y + event.clientY - press.startY, gridMetrics());
        const icons = Array.from(desktopFiles.children);
        const other = icons.find(item => {
          const position = currentCell(item);
          return position.column === cell.column && position.row === cell.row;
        });
        if (other && other !== icon) setCell(other, currentCell(icon));
        setCell(icon, cell);
        for (const item of icons) {
          const position = currentCell(item);
          positions.set(item, position);
          try { localStorage.setItem(item.dataset.positionKey, JSON.stringify(position)); } catch {}
        }
      }
      press = null;
      icon.style.transform = "";
      icon.classList.remove("is-dragging");
    });
    icon.addEventListener("lostpointercapture", event => {
      if (press?.id !== event.pointerId) return;
      press = null;
      icon.style.transform = "";
      icon.classList.remove("is-dragging");
      layoutShortcuts();
    });
    icon.addEventListener("click", event => {
      if (dragged && event.detail > 0) event.stopImmediatePropagation();
    }, true);
  }

  new ResizeObserver(layoutShortcuts).observe(desktopFiles);
  return { enableDragging, layoutShortcuts };
})();
