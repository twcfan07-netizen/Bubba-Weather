// js/color-palette.js
const PALETTE_STORAGE_KEY = 'bubba_temp_palette';

const TEMP_PALETTES = {
  classic: {
    label: 'Classic Spectrum',
    stops: [
      { maxF: 10, color: '#7b2cbf' }, // Deep Purple
      { maxF: 25, color: '#3a0ca3' }, // Indigo
      { maxF: 32, color: '#4361ee' }, // Freezing Blue
      { maxF: 45, color: '#4cc9f0' }, // Cyan
      { maxF: 58, color: '#2ec4b6' }, // Teal/Green
      { maxF: 70, color: '#80ed99' }, // Light Green
      { maxF: 80, color: '#ffd166' }, // Warm Yellow
      { maxF: 90, color: '#f77f00' }, // Orange
      { maxF: Infinity, color: '#d62828' } // Hot Red
    ]
  },
  sunset: {
    label: 'Sunset & Ember',
    stops: [
      { maxF: 10, color: '#2b1055' },
      { maxF: 25, color: '#4a1c6b' },
      { maxF: 32, color: '#759eb8' },
      { maxF: 45, color: '#90be6d' },
      { maxF: 58, color: '#f9c74f' },
      { maxF: 70, color: '#f8961e' },
      { maxF: 80, color: '#f3722c' },
      { maxF: 90, color: '#f94144' },
      { maxF: Infinity, color: '#900c3f' }
    ]
  },
  vivid: {
    label: 'High Contrast',
    stops: [
      { maxF: 10, color: '#560bad' },
      { maxF: 25, color: '#3f37c9' },
      { maxF: 32, color: '#00b4d8' },
      { maxF: 45, color: '#06d6a0' },
      { maxF: 58, color: '#aacc00' },
      { maxF: 70, color: '#ffbe0b' },
      { maxF: 80, color: '#fb5607' },
      { maxF: 90, color: '#ff006e' },
      { maxF: Infinity, color: '#ff0000' }
    ]
  }
};

function getActivePaletteKey() {
  const saved = localStorage.getItem(PALETTE_STORAGE_KEY);
  return TEMP_PALETTES[saved] ? saved : 'classic';
}

function setActivePaletteKey(key) {
  if (!TEMP_PALETTES[key]) return;
  localStorage.setItem(PALETTE_STORAGE_KEY, key);
  window.dispatchEvent(new CustomEvent('bubba:paletteChanged', { detail: { paletteKey: key } }));
}

function getColorFromPalette(tempF, paletteKey = getActivePaletteKey()) {
  const palette = TEMP_PALETTES[paletteKey] || TEMP_PALETTES.classic;
  for (const stop of palette.stops) {
    if (tempF <= stop.maxF) return stop.color;
  }
  return palette.stops[palette.stops.length - 1].color;
}

window.BubbaPalettes = {
  palettes: TEMP_PALETTES,
  getActiveKey: getActivePaletteKey,
  setActiveKey: setActivePaletteKey,
  getColor: getColorFromPalette
};
