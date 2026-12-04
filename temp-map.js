export function getTempColorStops(tempF) {
  if (tempF <= 0) return [59, 7, 100, 175];      // Deep purple
  if (tempF <= 20) return [29, 78, 216, 175];    // Royal blue
  if (tempF <= 35) return [6, 182, 212, 170];    // Cyan
  if (tempF <= 55) return [34, 197, 94, 165];    // Green
  if (tempF <= 75) return [234, 179, 8, 170];    // Yellow
  if (tempF <= 90) return [249, 115, 22, 180];   // Orange
  return [220, 38, 38, 190];                     // Hot red
}

export class TemperatureMapController {
  constructor(map, options = {}) {
    this.map = map;
    this.gridStep = options.gridStep ?? 32;
    this.opacity = options.opacity ?? 0.75;
    this.layer = null;
    this.active = false;
  }

  createLayer() {
    const step = this.gridStep;
    const mapInstance = this.map;

    const TempGridLayer = L.GridLayer.extend({
      createTile(coords, done) {
        const tile = document.createElement('canvas');
        const size = this.getTileSize();
        tile.width = size.x;
        tile.height = size.y;
        const ctx = tile.getContext('2d');

        const cols = Math.ceil(size.x / step) + 1;
        const rows = Math.ceil(size.y / step) + 1;
        const points = [];

        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const px = Math.min(c * step, size.x);
            const py = Math.min(r * step, size.y);
            const worldPoint = coords.scaleBy(size).add([px, py]);
            const latlng = mapInstance.unproject(worldPoint, coords.z);
            points.push({ px, py, lat: latlng.lat, lon: latlng.lng });
          }
        }

        const lats = points.map((p) => p.lat.toFixed(3)).join(',');
        const lons = points.map((p) => p.lon.toFixed(3)).join(',');

        fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}` +
            `&current=temperature_2m&temperature_unit=fahrenheit`
        )
          .then((res) => {
            if (!res.ok) throw new Error(`Temperature grid HTTP ${res.status}`);
            return res.json();
          })
          .then((payload) => {
            const list = Array.isArray(payload) ? payload : [payload];
            points.forEach((pt, idx) => {
              const tempVal = Number(list[idx]?.current?.temperature_2m);
              if (Number.isNaN(tempVal)) return;
              const [r, g, b, a] = getTempColorStops(tempVal);
              const grad = ctx.createRadialGradient(
                pt.px,
                pt.py,
                2,
                pt.px,
                pt.py,
                step * 1.15
              );
              grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${a / 255})`);
              grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
              ctx.fillStyle = grad;
              ctx.fillRect(0, 0, size.x, size.y);
            });
            done(null, tile);
          })
          .catch((err) => {
            done(err, tile);
          });

        return tile;
      }
    });

    return new TempGridLayer({ opacity: this.opacity });
  }

  enable() {
    if (!this.map || typeof L === 'undefined') return;
    if (!this.layer) {
      this.layer = this.createLayer();
    }
    if (!this.map.hasLayer(this.layer)) {
      this.layer.addTo(this.map);
    }
    this.active = true;
  }

  disable() {
    if (!this.map) return;
    if (this.layer && this.map.hasLayer(this.layer)) {
      this.map.removeLayer(this.layer);
    }
    this.active = false;
  }

  toggle(forceState) {
    const nextState = typeof forceState === 'boolean' ? forceState : !this.active;
    if (nextState) {
      this.enable();
    } else {
      this.disable();
    }
    return this.active;
  }

  refresh() {
    if (!this.active || !this.map) return;
    this.disable();
    this.layer = this.createLayer();
    this.enable();
  }
}
