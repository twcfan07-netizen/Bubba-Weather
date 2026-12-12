if (!window.BubbaRadarPalettes && !document.querySelector('script[src*="color-palette.js"]')) {
  const s = document.createElement('script');
  s.src = 'js/color-palette.js';
  document.head.appendChild(s);
}

(() => {
  const CANVAS_ID = 'weatherFxCanvas';

  const state = {
    canvas: null,
    ctx: null,
    width: 0,
    height: 0,
    dpr: 1,
    condition: 'Partly Cloudy',
    isDay: true,
    particles: [],
    clouds: [],
    fogBands: [],
    flashAlpha: 0,
    flashTimer: 90,
    rafId: null,
    lastTime: 0
  };

  function ensureCanvas() {
    let canvas = document.getElementById(CANVAS_ID);
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.id = CANVAS_ID;
      canvas.setAttribute('aria-hidden', 'true');
      canvas.style.position = 'fixed';
      canvas.style.inset = '0';
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.style.pointerEvents = 'none';
      canvas.style.zIndex = '0';
      document.body.prepend(canvas);
    }

    const appEl = document.querySelector('.app');
    if (appEl && !appEl.style.position) {
      appEl.style.position = 'relative';
    }
    if (appEl && !appEl.style.zIndex) {
      appEl.style.zIndex = '1';
    }

    state.canvas = canvas;
    state.ctx = canvas.getContext('2d');
    resizeCanvas();
  }

  function resizeCanvas() {
    if (!state.canvas || !state.ctx) return;
    state.dpr = Math.min(window.devicePixelRatio || 1, 2);
    state.width = window.innerWidth;
    state.height = window.innerHeight;
    state.canvas.width = Math.floor(state.width * state.dpr);
    state.canvas.height = Math.floor(state.height * state.dpr);
    state.ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    buildScene();
  }

  function detectMode(conditionText = '') {
    const c = String(conditionText).toLowerCase();
    if (c.includes('thunder') || c.includes('severe') || c.includes('scattered') || c.includes('isolated')) {
      return 'storm';
    }
    if (
      c.includes('blizzard') ||
      c.includes('heavy snow') ||
      c.includes('snow') ||
      c.includes('flurries') ||
      c.includes('sleet') ||
      c.includes('wintry') ||
      c.includes('frozen') ||
      c.includes('freezing') ||
      c.includes('hail')
    ) {
      return 'winter';
    }
    if (c.includes('rain') || c.includes('drizzle') || c.includes('shower')) {
      return 'rain';
    }
    if (c.includes('fog') || c.includes('haze') || c.includes('smoke')) {
      return 'fog';
    }
    if (c.includes('cloudy') || c.includes('overcast')) {
      return 'clouds';
    }
    return 'clear';
  }

  function buildScene() {
    const mode = detectMode(state.condition);
    const w = state.width || window.innerWidth;
    const h = state.height || window.innerHeight;

    state.particles = [];
    state.clouds = [];
    state.fogBands = [];

    if (mode === 'fog') {
      const bandCount = 7;
      for (let i = 0; i < bandCount; i++) {
        state.fogBands.push({
          x: Math.random() * (w + 400) - 200,
          y: (h * 0.12) + ((i / bandCount) * h * 0.78),
          rx: 180 + Math.random() * 190,
          ry: 46 + Math.random() * 44,
          speed: (0.2 + Math.random() * 0.35) * (i % 2 === 0 ? 1 : -1),
          alpha: state.isDay ? 0.24 + Math.random() * 0.12 : 0.2 + Math.random() * 0.12
        });
      }
      return;
    }

    const cloudCount = mode === 'clear' ? 3 : mode === 'clouds' ? 9 : 6;
    for (let i = 0; i < cloudCount; i++) {
      state.clouds.push({
        x: Math.random() * (w + 300) - 150,
        y: Math.random() * Math.max(160, h * 0.45),
        radiusX: 90 + Math.random() * 110,
        radiusY: 32 + Math.random() * 34,
        speed: (mode === 'storm' ? 0.45 : 0.16) + Math.random() * 0.25,
        alpha: mode === 'clear' ? 0.08 : state.isDay ? 0.22 : 0.16
      });
    }

    if (mode === 'rain' || mode === 'storm') {
      const isHeavy = state.condition.toLowerCase().includes('heavy') || mode === 'storm';
      const count = Math.min(180, Math.max(45, Math.floor(w / (isHeavy ? 6 : 11))));
      for (let i = 0; i < count; i++) {
        state.particles.push({
          type: 'rain',
          x: Math.random() * w,
          y: Math.random() * h,
          len: isHeavy ? 18 + Math.random() * 10 : 11 + Math.random() * 7,
          speedY: isHeavy ? 12 + Math.random() * 6 : 7.5 + Math.random() * 4,
          speedX: isHeavy ? -2.6 : -1.2,
          alpha: isHeavy ? 0.36 : 0.24
        });
      }
    } else if (mode === 'winter') {
      const isSleetOrMix =
        state.condition.toLowerCase().includes('sleet') ||
        state.condition.toLowerCase().includes('wintry') ||
        state.condition.toLowerCase().includes('frozen') ||
        state.condition.toLowerCase().includes('freezing');
      const count = Math.min(130, Math.max(35, Math.floor(w / 10)));
      for (let i = 0; i < count; i++) {
        state.particles.push({
          type: isSleetOrMix && i % 2 === 0 ? 'sleet' : 'snow',
          x: Math.random() * w,
          y: Math.random() * h,
          r: 2 + Math.random() * 3.2,
          speedY: isSleetOrMix ? 4.8 + Math.random() * 2.5 : 1.3 + Math.random() * 1.8,
          drift: (Math.random() - 0.5) * 1.1,
          phase: Math.random() * Math.PI * 2,
          alpha: 0.55 + Math.random() * 0.35
        });
      }
    } else if (mode === 'clear' && !state.isDay) {
      const starCount = Math.min(90, Math.max(30, Math.floor(w / 18)));
      for (let i = 0; i < starCount; i++) {
        state.particles.push({
          type: 'star',
          x: Math.random() * w,
          y: Math.random() * Math.max(220, h * 0.65),
          r: 0.9 + Math.random() * 1.7,
          phase: Math.random() * Math.PI * 2,
          twinkleSpeed: 0.02 + Math.random() * 0.03
        });
      }
    }
  }

  function drawFog(ctx, w) {
    const baseRgb = state.isDay ? '226, 232, 240' : '148, 163, 184';
    state.fogBands.forEach((b) => {
      b.x += b.speed;
      if (b.speed > 0 && b.x - b.rx > w + 120) {
        b.x = -b.rx - 120;
      } else if (b.speed < 0 && b.x + b.rx < -120) {
        b.x = w + b.rx + 120;
      }

      const grad = ctx.createRadialGradient(b.x, b.y, b.ry * 0.1, b.x, b.y, b.rx);
      grad.addColorStop(0, `rgba(${baseRgb}, ${b.alpha})`);
      grad.addColorStop(1, `rgba(${baseRgb}, 0)`);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(b.x, b.y, b.rx, b.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function drawClouds(ctx, w) {
    state.clouds.forEach((c) => {
      c.x += c.speed;
      if (c.x - c.radiusX > w + 80) {
        c.x = -c.radiusX - 80;
      }

      const grad = ctx.createRadialGradient(c.x, c.y, c.radiusY * 0.15, c.x, c.y, c.radiusX);
      const baseRgb = state.isDay ? '255, 255, 255' : '148, 163, 184';
      grad.addColorStop(0, `rgba(${baseRgb}, ${c.alpha})`);
      grad.addColorStop(1, `rgba(${baseRgb}, 0)`);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, c.radiusX, c.radiusY, 0, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function drawClearEffects(ctx, w, h, now) {
    if (state.isDay) {
      const rayGrad = ctx.createRadialGradient(w * 0.85, 40, 10, w * 0.85, 40, Math.max(w, h) * 0.65);
      rayGrad.addColorStop(0, 'rgba(254, 240, 138, 0.28)');
      rayGrad.addColorStop(0.45, 'rgba(253, 224, 71, 0.08)');
      rayGrad.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = rayGrad;
      ctx.fillRect(0, 0, w, h);
    } else {
      state.particles.forEach((s) => {
        if (s.type !== 'star') return;
        s.phase += s.twinkleSpeed;
        const alpha = 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(s.phase + now * 0.001));
        ctx.fillStyle = `rgba(248, 250, 252, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  }

  function drawPrecipitation(ctx, w, h) {
    state.particles.forEach((p) => {
      if (p.type === 'rain') {
        p.x += p.speedX;
        p.y += p.speedY;
        if (p.y > h + 20 || p.x < -30) {
          p.x = Math.random() * (w + 60);
          p.y = -15;
        }
        ctx.strokeStyle = state.isDay
          ? `rgba(2, 132, 199, ${p.alpha})`
          : `rgba(125, 211, 252, ${p.alpha})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + p.speedX * 1.4, p.y + p.len);
        ctx.stroke();
      } else if (p.type === 'sleet') {
        p.x += p.drift - 0.8;
        p.y += p.speedY;
        if (p.y > h + 15) {
          p.x = Math.random() * w;
          p.y = -10;
        }
        ctx.strokeStyle = `rgba(186, 230, 253, ${p.alpha})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - 2, p.y + 7);
        ctx.stroke();
      } else if (p.type === 'snow') {
        p.phase += 0.025;
        p.x += Math.sin(p.phase) * 0.6 + p.drift * 0.35;
        p.y += p.speedY;
        if (p.y > h + 15) {
          p.x = Math.random() * w;
          p.y = -10;
        }
        ctx.fillStyle = `rgba(255, 255, 255, ${p.alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }

  function drawStormFlash(ctx, w, h) {
    if (detectMode(state.condition) !== 'storm') return;
    state.flashTimer -= 1;
    if (state.flashTimer <= 0) {
      state.flashAlpha = 0.22 + Math.random() * 0.16;
      state.flashTimer = 180 + Math.floor(Math.random() * 260);
    }
    if (state.flashAlpha > 0.005) {
      ctx.fillStyle = `rgba(224, 242, 254, ${state.flashAlpha.toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
      state.flashAlpha *= 0.86;
    }
  }

  function tick(now = 0) {
    if (!state.ctx) return;
    const w = state.width || window.innerWidth;
    const h = state.height || window.innerHeight;

    state.ctx.clearRect(0, 0, w, h);
    drawClearEffects(state.ctx, w, h, now);
    drawFog(state.ctx, w);
    drawClouds(state.ctx, w);
    drawPrecipitation(state.ctx, w, h);
    drawStormFlash(state.ctx, w, h);

    state.rafId = requestAnimationFrame(tick);
  }

  function syncFromDom() {
    const condEl = document.getElementById('currentCondition');
    const themeAttr = document.documentElement.getAttribute('data-theme');
    const nextCond = condEl ? condEl.textContent.trim() : state.condition;
    const nextIsDay = themeAttr !== 'night';

    const changed = nextCond !== state.condition || nextIsDay !== state.isDay;
    state.condition = nextCond;
    state.isDay = nextIsDay;
    if (changed) {
      buildScene();
    }
  }

  function init() {
    ensureCanvas();
    syncFromDom();

    window.addEventListener('resize', resizeCanvas);

    const observer = new MutationObserver(syncFromDom);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme']
    });

    const condEl = document.getElementById('currentCondition');
    if (condEl) {
      observer.observe(condEl, {
        childList: true,
        characterData: true,
        subtree: true
      });
    }

    if (!state.rafId) {
      state.rafId = requestAnimationFrame(tick);
    }
  }

  window.BubbaWeatherAnimations = {
    setWeather(condition, isDay = true) {
      ensureCanvas();
      state.condition = condition || 'Partly Cloudy';
      state.isDay = Boolean(isDay);
      buildScene();
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

(() => {
  if (!document.querySelector('script[src*="names.js"]')) {
    const s = document.createElement('script');
    s.src = 'names.js';
    s.defer = true;
    document.head.appendChild(s);
  }
})();
