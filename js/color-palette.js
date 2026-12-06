if (!window.BubbaRadarPalettes && !document.querySelector('script[src*="color-palette.js"]')) {
  const s = document.createElement('script');
  s.src = 'js/color-palette.js';
  document.head.appendChild(s);
}

// js/color-palette.js
const RADAR_PALETTE_KEY = 'bubba_radar_palette';

const RADAR_PALETTES = {
  classic: {
    label: 'Classic Radar',
    rainviewerColor: 2, // Universal Blue
    cssFilter: 'none',
    legend: ['#7fd8ff', '#1e90ff', '#00e676', '#ffea00', '#ff9100', '#ff1744', '#d500f9']
  },
  twc: {
    label: 'TWC Classic',
    rainviewerColor: 4, // The Weather Channel scheme
    cssFilter: 'contrast(1.12) saturate(1.25)',
    legend: ['#00e5ff', '#00b0ff', '#00e676', '#ffff00', '#ff9100', '#ff1744', '#e040fb']
  },
  nexrad: {
    label: 'NEXRAD Vivid',
    rainviewerColor: 6, // NEXRAD Level-III
    cssFilter: 'contrast(1.2) saturate(1.35)',
    legend: ['#00ffea', '#00b8d4', '#00c853', '#ffd600', '#ff6d00', '#d50000', '#aa00ff']
  },
  sunset: {
    label: 'Sunset Radar',
    rainviewerColor: 7, // Rainbow
    cssFilter: 'hue-rotate(-25deg) saturate(1.3)',
    legend: ['#ffbe0b', '#fb5607', '#ff006e', '#8338ec', '#3a86ff', '#ff595e', '#ffca3a']
  }
};

function getActiveRadarPaletteKey() {
  const saved = localStorage.getItem(RADAR_PALETTE_KEY);
  return RADAR_PALETTES[saved] ? saved : 'classic';
}

function setActiveRadarPaletteKey(key) {
  if (!RADAR_PALETTES[key]) return;
  localStorage.setItem(RADAR_PALETTE_KEY, key);
  window.dispatchEvent(
    new CustomEvent('bubba:radarPaletteChanged', {
      detail: { paletteKey: key, palette: RADAR_PALETTES[key] }
    })
  );
}

window.BubbaRadarPalettes = {
  palettes: RADAR_PALETTES,
  getActiveKey: getActiveRadarPaletteKey,
  setActiveKey: setActiveRadarPaletteKey,
  getActive: () => RADAR_PALETTES[getActiveRadarPaletteKey()]
};

(function attachRadarPaletteUI() {
  function applyFilterToRadar() {
    const active = window.BubbaRadarPalettes.getActive();
    const layers = document.querySelectorAll('.leaflet-tile-pane .leaflet-layer');
    const radarLayer = layers.length > 1 ? layers[layers.length - 1] : layers[0];
    if (radarLayer) {
      radarLayer.style.filter = active.cssFilter || 'none';
    }
  }

  function findInspectBox() {
    const candidates = Array.from(document.querySelectorAll('div, section, p'));
    // Find the most specific element containing the inspect prompt
    for (let i = candidates.length - 1; i >= 0; i--) {
      const el = candidates[i];
      if (
        el.id !== 'bubba-radar-palette-bar' &&
        el.textContent &&
        el.textContent.includes('Tap & hold on the map to inspect an area')
      ) {
        return el;
      }
    }
    return null;
  }

  function buildPaletteBar() {
    const bar = document.createElement('div');
    bar.id = 'bubba-radar-palette-bar';
    bar.style.cssText =
      'display:flex;align-items:center;justify-content:space-between;gap:8px;margin:10px 0;padding:8px 12px;border-radius:10px;background:rgba(15,23,42,0.06);font-size:13px;';

    const label = document.createElement('label');
    label.htmlFor = 'bubba-radar-palette-select';
    label.textContent = 'Radar Palette:';
    label.style.fontWeight = '600';

    const select = document.createElement('select');
    select.id = 'bubba-radar-palette-select';
    select.style.cssText =
      'padding:4px 8px;border-radius:6px;border:1px solid #cbd5e1;background:#fff;color:#0f172a;';

    Object.entries(window.BubbaRadarPalettes.palettes).forEach(([key, pal]) => {
      const opt = document.createElement('option');
      opt.value = key;
      opt.textContent = pal.label;
      select.appendChild(opt);
    });

    select.value = window.BubbaRadarPalettes.getActiveKey();
    select.addEventListener('change', (e) => {
      window.BubbaRadarPalettes.setActiveKey(e.target.value);
    });

    bar.appendChild(label);
    bar.appendChild(select);
    return bar;
  }

  function placePaletteBar() {
    const inspectBox = findInspectBox();
    if (!inspectBox || !inspectBox.parentElement) return false;

    const existing = document.getElementById('bubba-radar-palette-bar') || buildPaletteBar();
    if (existing.nextSibling !== inspectBox) {
      inspectBox.parentElement.insertBefore(existing, inspectBox);
    }
    return true;
  }

  function syncAll() {
    placePaletteBar();
    applyFilterToRadar();
  }

  window.addEventListener('bubba:radarPaletteChanged', applyFilterToRadar);
  window.addEventListener('DOMContentLoaded', syncAll);
  window.addEventListener('load', syncAll);

  // Watch for dynamic rendering of the radar/inspect section
  const observer = new MutationObserver(() => {
    placePaletteBar();
    applyFilterToRadar();
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });

  // Brief retry window in case the map renders slightly after load
  let attempts = 0;
  const timer = setInterval(() => {
    attempts += 1;
    syncAll();
    if (attempts >= 15) clearInterval(timer);
  }, 400);
})();
