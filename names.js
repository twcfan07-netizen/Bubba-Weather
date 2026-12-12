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

  function findSavedPlacesBar() {
    const all = Array.from(document.querySelectorAll("*"));
    const labelEl = all.find((el) => {
      if (el.children.length > 0) return false;
      const t = (el.textContent || "").trim().toLowerCase();
      return t === "saved places:" || t === "saved places";
    });
    return labelEl ? labelEl.parentElement : null;
  }

  function getItemTitle(item) {
    // Prefer a direct text node or inner text element without "×"
    const textParts = Array.from(item.childNodes)
      .filter((n) => n.nodeType === Node.TEXT_NODE)
      .map((n) => n.textContent.replace(/×/g, "").trim())
      .filter(Boolean);

    if (textParts.length > 0) return textParts[0];

    const inner = Array.from(item.querySelectorAll("span, strong, b, a, p")).find((el) => {
      const t = (el.textContent || "").replace(/×/g, "").trim();
      return t && t !== "×" && !el.classList.contains("bw-rename-btn");
    });

    return inner ? inner.textContent.replace(/×/g, "").trim() : "";
  }

  function setItemTitle(item, newText) {
    const textNode = Array.from(item.childNodes).find(
      (n) => n.nodeType === Node.TEXT_NODE && n.textContent.replace(/×/g, "").trim().length > 0
    );
    if (textNode) {
      textNode.textContent = newText + " ";
      return;
    }

    const inner = Array.from(item.querySelectorAll("span, strong, b, a, p")).find((el) => {
      const t = (el.textContent || "").replace(/×/g, "").trim();
      return t && t !== "×" && !el.classList.contains("bw-rename-btn");
    });
    if (inner) {
      inner.textContent = newText;
    }
  }

  function applyCustomLabels() {
    const bar = findSavedPlacesBar();
    if (!bar) return;

    const labels = loadLabels();
    const items = Array.from(bar.children).filter((el) => {
      if (el.classList.contains("bw-rename-btn")) return false;
      const t = (el.textContent || "").trim().toLowerCase();
      if (!t || t === "saved places:" || t === "saved places") return false;
      return true;
    });

    items.forEach((item) => {
      if (!item.dataset.originalLabel) {
        const orig = getItemTitle(item);
        if (!orig) return;
        item.dataset.originalLabel = orig;
      }

      const key = item.dataset.originalLabel;
      const shown = labels[key] || key;
      setItemTitle(item, shown);

      const nextEl = item.nextElementSibling;
      const alreadyHasBtn = nextEl && nextEl.classList && nextEl.classList.contains("bw-rename-btn");

      if (!alreadyHasBtn) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "bw-rename-btn";
        btn.textContent = "Rename";
        btn.style.margin = "0 6px 0 2px";
        btn.style.padding = "2px 6px";
        btn.style.fontSize = "11px";
        btn.style.cursor = "pointer";

        btn.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          const current = labels[key] || key;
          const next = prompt("Custom location name (leave blank to reset):", current);
          if (next === null) return;
          const trimmed = next.trim();
          if (trimmed) {
            labels[key] = trimmed;
          } else {
            delete labels[key];
          }
          saveLabels(labels);
          applyCustomLabels();
        });

        item.insertAdjacentElement("afterend", btn);
      }
    });
  }

  const observer = new MutationObserver(() => applyCustomLabels());

  function init() {
    applyCustomLabels();
    if (document.body) {
      observer.observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
