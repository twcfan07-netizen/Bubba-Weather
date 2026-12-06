if (!window.BubbaRadarPalettes && !document.querySelector('script[src*="color-palette.js"]')) {
  const s = document.createElement('script');
  s.src = 'js/color-palette.js';
  document.head.appendChild(s);
}

// js/tempmap.js
// Smooth Blended Temperature Map Overlay Module using Leaflet, Canvas & Open-Meteo

let tempCanvasLayer = null;
let tempLabelsGroup = null;
let isTempMapActive = false;
let currentUnit = 'fahrenheit'; // 'fahrenheit' or 'celsius'
let latestTempPoints = [];

// Vibrant multi-color spectrum matching classic weather temperature scales (°F)
function getTempColor(tempF) {
  if (tempF <= 10) return '#7b2cbf'; // Deep Purple
  if (tempF <= 25) return '#3a0ca3'; // Indigo
  if (tempF <= 32) return '#4361ee'; // Freezing Blue
  if (tempF <= 45) return '#4cc9f0'; // Cyan
  if (tempF <= 58) return '#2ec4b6'; // Teal/Green
  if (tempF <= 70) return '#80ed99'; // Light Green
  if (tempF <= 80) return '#ffd166'; // Warm Yellow
  if (tempF <= 90) return '#f77f00'; // Orange
  return '#d62828'; // Hot Red
}
