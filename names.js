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

  function getSavedPlaceContainers() {
    const candidates = Array.from(document.querySelectorAll("button, div, span, li, a"));
    const savedLabelEl = candidates.find((el) =>
      /^saved places\s*:?$/i.test((el.textContent || "").trim())
    );

    const searchRoot =
      savedLabelEl?.parentElement ||
      document.querySelector('[class*="saved"], [id*="saved"]') ||
      document.body;

    const pills = [];
    searchRoot.querySelectorAll("button, .chip, .pill, .saved-place, .saved-location").forEach((el) => {
      if (el.classList.contains("bw-rename-btn")) return;
      const rawText = (el.textContent || "").replace(/×/g, "").trim();
      if (!rawText || /^saved places\s*:?$/i.test(rawText) || rawText === "×") return;

      // Avoid matching the parent row itself if it wraps multiple pills
      const childButtons = el.querySelectorAll("button").length;
      if (childButtons > 1) return;

      pills.push(el);
    });

    return pills;
  }

  function getLabelNode(pillEl) {
    const textNodes = Array.from(pillEl.childNodes).filter(
      (node) => node.nodeType === Node.TEXT_NODE && node.textContent.replace(/×/g, "").trim().length > 0
    );
    if (textNodes.length > 0) return textNodes[0];

    const span = Array.from(pillEl.children).find(
      (child) => !child.classList.contains("bw-rename-btn") && !/^\s*×\s*$/.test(child.textContent || "")
    );
    return span || null;
  }

  function applyCustomLabels() {
    const labels = loadLabels();
    const pills = getSavedPlaceContainers();

    pills.forEach((pill) => {
      const labelNode = getLabelNode(pill);
      if (!labelNode) return;

      if (!pill.dataset.originalLabel) {
        const currentText = (
          labelNode.nodeType === Node.TEXT_NODE ? labelNode.textContent : labelNode.textContent
        )
          .replace(/×/g, "")
          .trim();
        if (!currentText) return;
        pill.dataset.originalLabel = currentText;
      }

      const key = pill.dataset.originalLabel;
      const displayLabel = labels[key] || key;

      if (labelNode.nodeType === Node.TEXT_NODE) {
        labelNode.textContent = displayLabel;
      } else {
        labelNode.textContent = displayLabel;
      }

      const host = pill.parentElement || pill;
      if (!host.querySelector(`.bw-rename-btn[data-for="${CSS.escape(key)}"]`)) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "bw-rename-btn";
        btn.dataset.for = key;
        btn.textContent = "Rename";
        btn.style.marginLeft = "4px";
        btn.style.marginRight = "8px";
        btn.style.fontSize = "12px";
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

        pill.insertAdjacentElement("afterend", btn);
      }
    });
  }

  const observer = new MutationObserver(() => applyCustomLabels());

  function start() {
    applyCustomLabels();
    if (document.body) {
      observer.observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
