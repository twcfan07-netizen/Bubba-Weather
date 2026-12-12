(() => {
  const STORAGE_KEY = "bubbaWeatherCustomLabels";

  function loadLabels() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    } catch {
      return {};
    }
  }

  function saveLabels(labels) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(labels));
  }

  function applyCustomLabels() {
    const labels = loadLabels();
    document.querySelectorAll("[data-saved-location-id]").forEach((el) => {
      const id = el.getAttribute("data-saved-location-id");
      const titleEl = el.querySelector("[data-location-label]") || el.firstElementChild;
      if (!titleEl) return;

      if (!titleEl.dataset.originalLabel) {
        titleEl.dataset.originalLabel = titleEl.textContent.trim();
      }

      titleEl.textContent = labels[id] || titleEl.dataset.originalLabel;

      if (!el.querySelector(".bw-rename-btn")) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "bw-rename-btn";
        btn.textContent = "Rename";
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const current = labels[id] || titleEl.dataset.originalLabel;
          const next = prompt("Custom location name (leave blank to reset):", current);
          if (next === null) return;
          const trimmed = next.trim();
          if (trimmed) {
            labels[id] = trimmed;
          } else {
            delete labels[id];
          }
          saveLabels(labels);
          applyCustomLabels();
        });
        el.appendChild(btn);
      }
    });
  }

  const observer = new MutationObserver(() => applyCustomLabels());
  window.addEventListener("DOMContentLoaded", () => {
    applyCustomLabels();
    observer.observe(document.body, { childList: true, subtree: true });
  });
})();
