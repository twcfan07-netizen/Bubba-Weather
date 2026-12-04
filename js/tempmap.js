// js/tempMap.js
// Standalone Temperature Map Overlay Module using Leaflet & Open-Meteo (No API key required)

let tempLayerGroup = null;
let isTempMapActive = false;
let currentUnit = 'fahrenheit'; // 'fahrenheit' or 'celsius'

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

/**
 * Generates an evenly spaced grid of coordinates inside the visible map bounds
 */
function buildGridPoints(bounds, gridSize = 5) {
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

  // Open-Meteo returns an array when multiple coordinates are passed
  const results = Array.isArray(data) ? data : [data];

  return points.map((pt, index) => ({
    lat: parseFloat(pt.lat),
    lon: parseFloat(pt.lon),
    temp: Math.round(results[index]?.current?.temperature_2m ?? 0)
  }));
}

/**
 * Draws the temperature color cells and labels onto the Leaflet map
 */
export async function updateTemperatureOverlay(map, options = {}) {
  if (!isTempMapActive || !map) return;

  const { unit = currentUnit, showLabels = true, gridSize = 5 } = options;
  currentUnit = unit;

  if (!tempLayerGroup) {
    tempLayerGroup = L.layerGroup().addTo(map);
  }

  try {
    const bounds = map.getBounds();
    const points = buildGridPoints(bounds, gridSize);
    const tempData = await fetchGridTemperatures(points, unit);

    tempLayerGroup.clearLayers();

    const latStep = (bounds.getNorth() - bounds.getSouth()) / gridSize;
    const lonStep = (bounds.getEast() - bounds.getWest()) / gridSize;

    tempData.forEach(({ lat, lon, temp }) => {
      // Convert to °F internally just to pick the consistent color bucket
      const tempF = unit === 'celsius' ? (temp * 9) / 5 + 32 : temp;
      const color = getTempColor(tempF);

      // Soft blended color block for the grid cell
      const cellBounds = [
        [lat - latStep / 2, lon - lonStep / 2],
        [lat + latStep / 2, lon + lonStep / 2]
      ];

      L.rectangle(cellBounds, {
        color: color,
        weight: 0,
        fillColor: color,
        fillOpacity: 0.32,
        interactive: false
      }).addTo(tempLayerGroup);

      // Crisp floating temperature pill
      if (showLabels) {
        const labelIcon = L.divIcon({
          className: 'bubba-temp-badge',
          html: `<span style="
            background: rgba(15, 23, 42, 0.78);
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

        L.marker([lat, lon], { icon: labelIcon, interactive: false }).addTo(tempLayerGroup);
      }
    });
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
    if (!tempLayerGroup) {
      tempLayerGroup = L.layerGroup().addTo(map);
    }
    updateTemperatureOverlay(map, { unit });
    map.on('moveend', handleMapMove);
  } else {
    if (tempLayerGroup) {
      tempLayerGroup.clearLayers();
    }
    map.off('moveend', handleMapMove);
  }

  return isTempMapActive;
}

function handleMapMove(e) {
  updateTemperatureOverlay(e.target, { unit: currentUnit });
}
