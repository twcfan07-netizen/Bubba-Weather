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
  if (tempF <= 68) return '#80ed99'; // Light Green
  if (tempF <= 78) return '#ffd166'; // Yellow
  if (tempF <= 88) return '#f77f00'; // Orange
  if (tempF <= 98) return '#e63946'; // Red
  return '#9b2226';                    // Extreme Dark Red
}

function hexToRgba(hex, alpha) {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Generates an evenly spaced grid of coordinates inside the visible map bounds
 */
function buildGridPoints(bounds, gridSize = 7) {
  const south = bounds.getSouth();
  const north = bounds.getNorth();
  const west = bounds.getWest();
  const east = bounds.getEast();

  const lats = [];
  const lons = [];

  for (let i = 0; i < gridSize; i++) {
    const lat = south + ((north - south) * (i + 0.5)) / gridSize;
    const lon = west + ((east - west) * (i + 0.5)) / gridSize;
    lats.push(lat.toFixed(3));
    lons.push(lon.toFixed(3));
  }

  const points = [];
  for (const lat of lats) {
    for (const lon of lons) {
      points.push({ lat, lon });
    }
  }
  return points;
}

/**
 * Fetches temperatures for all grid points in a single Open-Meteo batch request
 */
async function fetchGridTemperatures(points, unit = 'fahrenheit') {
  const latList = points.map(p => p.lat).join(',');
  const lonList = points.map(p => p.lon).join(',');
  const tempUnitParam = unit === 'celsius' ? 'celsius' : 'fahrenheit';

  const url = `https://api.open-meteo.com/v1/forecast?latitude=${latList}&longitude=${lonList}&current=temperature_2m&temperature_unit=${tempUnitParam}`;

  const response = await fetch(url);
  if (!response.ok) throw new Error('Failed to fetch temperature grid');
  const data = await response.json();

  const results = Array.isArray(data) ? data : [data];

  return points.map((pt, index) => ({
    lat: parseFloat(pt.lat),
    lon: parseFloat(pt.lon),
    temp: Math.round(results[index]?.current?.temperature_2m ?? 0)
  }));
}

/**
 * Draws a feathered, blended temperature heatmap onto a canvas sized to the map
 */
function renderBlendedCanvas(map, canvas, tempData, unit) {
  const size = map.getSize();
  const dpr = window.devicePixelRatio || 1;

  canvas.width = Math.max(1, Math.floor(size.x * dpr));
  canvas.height = Math.max(1, Math.floor(size.y * dpr));
  canvas.style.width = `${size.x}px`;
  canvas.style.height = `${size.y}px`;

  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, size.x, size.y);

  if (!tempData.length) return;

  // Radius scales smoothly with viewport so overlapping gradients blend seamlessly
  const baseSpan = Math.max(size.x, size.y);
  const radius = Math.max(90, Math.min(260, baseSpan * 0.24));

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  tempData.forEach(({ lat, lon, temp }) => {
    const pt = map.latLngToContainerPoint([lat, lon]);
    const tempF = unit === 'celsius' ? (temp * 9) / 5 + 32 : temp;
    const color = getTempColor(tempF);

    const grad = ctx.createRadialGradient(pt.x, pt.y, radius * 0.08, pt.x, pt.y, radius);
    grad.addColorStop(0, hexToRgba(color, 0.42));
    grad.addColorStop(0.55, hexToRgba(color, 0.22));
    grad.addColorStop(1, hexToRgba(color, 0));

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.restore();
}

function ensureLayers(map) {
  if (!tempCanvasLayer) {
    const CanvasOverlay = L.Layer.extend({
      onAdd(leafletMap) {
        this._map = leafletMap;
        this._canvas = L.DomUtil.create('canvas', 'bubba-temp-canvas');
        this._canvas.style.position = 'absolute';
        this._canvas.style.top = '0';
        this._canvas.style.left = '0';
        this._canvas.style.pointerEvents = 'none';
        this._canvas.style.zIndex = '410';

        const pane = leafletMap.getPane('overlayPane') || leafletMap.getPanes().mapPane;
        pane.appendChild(this._canvas);
        this.redraw();
      },
      onRemove(leafletMap) {
        if (this._canvas && this._canvas.parentNode) {
          this._canvas.parentNode.removeChild(this._canvas);
        }
        this._map = null;
      },
      redraw() {
        if (!this._map || !this._canvas) return;
        const topLeft = this._map.containerPointToLayerPoint([0, 0]);
        L.DomUtil.setPosition(this._canvas, topLeft);
        renderBlendedCanvas(this._map, this._canvas, latestTempPoints, currentUnit);
      }
    });

    tempCanvasLayer = new CanvasOverlay().addTo(map);
  }

  if (!tempLabelsGroup) {
    tempLabelsGroup = L.layerGroup().addTo(map);
  }
}

/**
 * Draws the blended temperature field and floating labels onto the Leaflet map
 */
export async function updateTemperatureOverlay(map, options = {}) {
  if (!isTempMapActive || !map) return;

  const { unit = currentUnit, showLabels = true, gridSize = 7 } = options;
  currentUnit = unit;
  ensureLayers(map);

  try {
    const bounds = map.getBounds();
    const points = buildGridPoints(bounds, gridSize);
    const tempData = await fetchGridTemperatures(points, unit);
    latestTempPoints = tempData;

    tempCanvasLayer.redraw();
    tempLabelsGroup.clearLayers();

    if (showLabels) {
      tempData.forEach(({ lat, lon, temp }) => {
        const tempF = unit === 'celsius' ? (temp * 9) / 5 + 32 : temp;
        const color = getTempColor(tempF);

        const labelIcon = L.divIcon({
          className: 'bubba-temp-badge',
          html: `<span style="
            background: rgba(15, 23, 42, 0.82);
            color: #fff;
            border: 1.5px solid ${color};
            border-radius: 999px;
            padding: 2px 7px;
            font-size: 12px;
            font-weight: 700;
            box-shadow: 0 2px 6px rgba(0,0,0,0.35);
            white-space: nowrap;
          ">${temp}°</span>`,
          iconSize: [36, 20],
          iconAnchor: [18, 10]
        });

        L.marker([lat, lon], { icon: labelIcon, interactive: false }).addTo(tempLabelsGroup);
      });
    }
  } catch (err) {
    console.error('[Bubba Weather TempMap]', err);
  }
}

/**
 * Toggles the temperature overlay on or off and attaches map movement listeners
 */
export function toggleTemperatureMap(map, unit = 'fahrenheit') {
  isTempMapActive = !isTempMapActive;
  currentUnit = unit;

  if (isTempMapActive) {
    ensureLayers(map);
    updateTemperatureOverlay(map, { unit });
    map.on('moveend', handleMapMove);
  } else {
    latestTempPoints = [];
    if (tempCanvasLayer && tempCanvasLayer._canvas) {
      const ctx = tempCanvasLayer._canvas.getContext('2d');
      ctx.clearRect(0, 0, tempCanvasLayer._canvas.width, tempCanvasLayer._canvas.height);
    }
    if (tempLabelsGroup) {
      tempLabelsGroup.clearLayers();
    }
    map.off('moveend', handleMapMove);
  }

  return isTempMapActive;
}

function handleMapMove(e) {
  const map = e.target;
  if (tempCanvasLayer) {
    tempCanvasLayer.redraw();
  }
  updateTemperatureOverlay(map, { unit: currentUnit });
}
