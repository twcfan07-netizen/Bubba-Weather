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
