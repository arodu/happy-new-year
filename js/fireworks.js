const THEME_FIREWORKS = {
  gold: [
    ['#f5c542', '#fff1b8'],
    ['#e6c687', '#ffffff'],
    ['#ff9e64', '#ffe5b4'],
    ['#ff2e63', '#ffd166']
  ],
  venezuela: [
    ['#ffd000', '#0057b7', '#e63946'],
    ['#ffd000', '#fff1b8'],
    ['#0057b7', '#7dd3fc'],
    ['#e63946', '#ff8fa3']
  ],
  neon: [
    ['#5eead4', '#a5f3fc'],
    ['#818cf8', '#c4b5fd'],
    ['#f472b6', '#fbcfe8'],
    ['#34d399', '#6ee7b7']
  ],
  emerald: [
    ['#10b981', '#a7f3d0'],
    ['#34d399', '#f0fdf4'],
    ['#f5c542', '#6ee7b7'],
    ['#2dd4bf', '#ccfbf1']
  ],
  crimson: [
    ['#e11d48', '#fda4af'],
    ['#fb7185', '#ffe4e6'],
    ['#f5c542', '#f43f5e'],
    ['#ffffff', '#fecdd3']
  ],
  aurora: [
    ['#38bdf8', '#e0f2fe'],
    ['#818cf8', '#c7d2fe'],
    ['#2dd4bf', '#bae6fd'],
    ['#c084fc', '#f3e8ff']
  ]
};

const QUALITY_PROFILES = {
  low: {
    maxRockets: 2,
    maxParticles: 95,
    burstCount: 38,
    launchIntervalMs: 1450,
    dprCap: 1,
    drawLines: false,
    secondarySparks: false,
    trailFadeAlpha: 0.28
  },
  medium: {
    maxRockets: 3,
    maxParticles: 185,
    burstCount: 58,
    launchIntervalMs: 1050,
    dprCap: 1,
    drawLines: true,
    secondarySparks: false,
    trailFadeAlpha: 0.22
  },
  high: {
    maxRockets: 4,
    maxParticles: 320,
    burstCount: 84,
    launchIntervalMs: 820,
    dprCap: 1.5,
    drawLines: true,
    secondarySparks: true,
    trailFadeAlpha: 0.18
  }
};

export const VALID_QUALITIES = ['low', 'medium', 'high'];

export class FireworksEngine {
  constructor(starsCanvas, fxCanvas, onExplode) {
    this.starsCanvas = starsCanvas;
    this.starsCtx = starsCanvas.getContext('2d');
    this.fxCanvas = fxCanvas;
    this.fxCtx = fxCanvas.getContext('2d');
    this.onExplode = onExplode;

    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = 1;
    this.stars = [];
    this.rockets = [];
    this.particles = [];
    this.spriteCache = new Map();
    this.theme = 'gold';
    this.quality = 'medium';
    this.running = false;
    this.timer = null;
    this.rafId = null;

    this.resize = this.resize.bind(this);
    this.loop = this.loop.bind(this);
    window.addEventListener('resize', this.resize);
    this.resize();
  }

  getProfile() {
    return QUALITY_PROFILES[this.quality] || QUALITY_PROFILES.medium;
  }

  setTheme(theme) {
    this.theme = THEME_FIREWORKS[theme] ? theme : 'gold';
    this.drawStarsStatic();
  }

  setQuality(quality) {
    this.quality = VALID_QUALITIES.includes(quality) ? quality : 'medium';
    this.resize();
    if (this.running) {
      if (this.timer) clearInterval(this.timer);
      const profile = this.getProfile();
      this.timer = setInterval(() => {
        if (this.running) this.launchRocket();
      }, profile.launchIntervalMs);
    }
  }

  getGlowSprite(color) {
    let sprite = this.spriteCache.get(color);
    if (sprite) return sprite;

    const size = 24;
    const half = size / 2;
    const off = document.createElement('canvas');
    off.width = size;
    off.height = size;
    const octx = off.getContext('2d');

    const grad = octx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.28, color);
    grad.addColorStop(0.65, color + '55');
    grad.addColorStop(1, color + '00');

    octx.fillStyle = grad;
    octx.fillRect(0, 0, size, size);

    this.spriteCache.set(color, off);
    return off;
  }

  resize() {
    const profile = this.getProfile();
    this.dpr = Math.min(window.devicePixelRatio || 1, profile.dprCap);
    this.width = window.innerWidth;
    this.height = window.innerHeight;

    this.starsCanvas.width = Math.floor(this.width * this.dpr);
    this.starsCanvas.height = Math.floor(this.height * this.dpr);
    this.starsCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    this.fxCanvas.width = Math.floor(this.width * this.dpr);
    this.fxCanvas.height = Math.floor(this.height * this.dpr);
    this.fxCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    this.initStars();
    this.drawStarsStatic();
  }

  initStars() {
    const count = Math.min(85, Math.max(40, Math.floor((this.width * this.height) / 24000)));
    this.stars = Array.from({ length: count }, () => ({
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      s: Math.random() > 0.72 ? 2.1 : 1.2,
      a: (Math.random() * 0.55 + 0.25).toFixed(2)
    }));
  }

  drawStarsStatic() {
    if (!this.stars.length) return;
    this.starsCtx.clearRect(0, 0, this.width, this.height);
    const starColor = getComputedStyle(document.body).getPropertyValue('--star-color').trim() || '#f8e3b4';
    this.starsCtx.fillStyle = starColor;
    for (let i = 0; i < this.stars.length; i++) {
      const st = this.stars[i];
      this.starsCtx.globalAlpha = st.a;
      this.starsCtx.fillRect(st.x, st.y, st.s, st.s);
    }
    this.starsCtx.globalAlpha = 1;
  }

  getTrailFillStyle() {
    const profile = this.getProfile();
    const bgDeep = getComputedStyle(document.body).getPropertyValue('--bg-deep').trim() || '#04060d';
    const r = parseInt(bgDeep.slice(1, 3), 16) || 4;
    const g = parseInt(bgDeep.slice(3, 5), 16) || 6;
    const b = parseInt(bgDeep.slice(5, 7), 16) || 13;
    return `rgba(${r}, ${g}, ${b}, ${profile.trailFadeAlpha})`;
  }

  launchRocket() {
    const profile = this.getProfile();
    if (this.rockets.length >= profile.maxRockets) return;

    const x = this.width * (0.14 + Math.random() * 0.72);
    const targetY = this.height * (0.14 + Math.random() * 0.28);
    const palettes = THEME_FIREWORKS[this.theme] || THEME_FIREWORKS.gold;
    const palette = palettes[Math.floor(Math.random() * palettes.length)];
    const styles = ['chrysanthemum', 'willow', 'doubleRing', 'palm'];
    const style = styles[Math.floor(Math.random() * styles.length)];

    this.rockets.push({
      x,
      y: this.height + 6,
      prevX: x,
      prevY: this.height + 6,
      vx: (Math.random() - 0.5) * 1.6,
      vy: -Math.sqrt(2 * 0.23 * (this.height - targetY)),
      targetY,
      palette,
      style
    });
  }

  explodeRocket(r) {
    const profile = this.getProfile();
    const room = profile.maxParticles - this.particles.length;
    if (room <= 0) return;

    const baseCount = Math.min(profile.burstCount, room);
    const scale = Math.max(0.9, Math.min(1.35, this.width / 1280));

    for (let i = 0; i < baseCount; i++) {
      const angle = (Math.PI * 2 * i) / baseCount + (Math.random() - 0.5) * 0.1;
      let speed;
      let color = r.palette[i % r.palette.length];
      let gravity = 0.068;
      let drag = 0.966;
      let decay = 0.011 + Math.random() * 0.008;
      let size = (12 + Math.random() * 6) * scale;

      if (r.style === 'doubleRing') {
        const inner = i % 2 === 0;
        speed = (inner ? 2.6 : 5.1) * scale;
        color = inner ? r.palette[0] : r.palette[r.palette.length - 1];
      } else if (r.style === 'willow') {
        speed = (1.6 + Math.random() * 4.4) * scale;
        gravity = 0.095;
        drag = 0.955;
        decay = 0.007 + Math.random() * 0.005;
        color = r.palette[0];
      } else if (r.style === 'palm') {
        speed = (2.4 + Math.random() * 4.8) * scale;
        gravity = 0.082;
        size = (15 + Math.random() * 7) * scale;
      } else {
        speed = (1.8 + Math.random() * 5.1) * scale;
      }

      this.particles.push({
        x: r.x,
        y: r.y,
        prevX: r.x,
        prevY: r.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color,
        sprite: this.getGlowSprite(color),
        alpha: 1,
        gravity,
        drag,
        decay,
        size,
        flicker: profile.secondarySparks && Math.random() > 0.65
      });
    }

    if (typeof this.onExplode === 'function') this.onExplode();
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.launchRocket();
    const profile = this.getProfile();
    this.timer = setInterval(() => {
      if (this.running) this.launchRocket();
    }, profile.launchIntervalMs);
    if (!this.rafId) this.loop();
  }

  stop() {
    this.running = false;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.rockets.length = 0;
    this.particles.length = 0;
    this.fxCtx.clearRect(0, 0, this.width, this.height);
  }

  loop() {
    if (!this.running && this.rockets.length === 0 && this.particles.length === 0) {
      this.fxCtx.clearRect(0, 0, this.width, this.height);
      this.rafId = null;
      return;
    }

    const ctx = this.fxCtx;
    const profile = this.getProfile();

    // Silky trails using translucent source-over fillRect (much faster than destination-out on TVs)
    ctx.fillStyle = this.getTrailFillStyle();
    ctx.fillRect(0, 0, this.width, this.height);

    // Update & draw rockets
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#f8e3b4';
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.prevX = r.x;
      r.prevY = r.y;
      r.x += r.vx;
      r.y += r.vy;
      r.vy += 0.23;

      ctx.beginPath();
      ctx.moveTo(r.prevX, r.prevY);
      ctx.lineTo(r.x, r.y);
      ctx.stroke();

      if (r.vy >= 0 || r.y <= r.targetY) {
        this.explodeRocket(r);
        this.rockets.splice(i, 1);
      }
    }

    // Group velocity streaks by color (single stroke per color batch)
    const linesByColor = profile.drawLines ? new Map() : null;

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.prevX = p.x;
      p.prevY = p.y;
      p.vx *= p.drag;
      p.vy *= p.drag;
      p.vy += p.gravity;
      p.x += p.vx;
      p.y += p.vy;
      p.alpha -= p.decay;

      if (p.alpha <= 0.03) {
        this.particles.splice(i, 1);
        continue;
      }

      const drawAlpha = p.flicker ? p.alpha * (0.55 + Math.random() * 0.45) : p.alpha;

      if (linesByColor) {
        let bucket = linesByColor.get(p.color);
        if (!bucket) {
          bucket = [];
          linesByColor.set(p.color, bucket);
        }
        bucket.push(p);
      }

      const half = p.size / 2;
      ctx.globalAlpha = drawAlpha;
      ctx.drawImage(p.sprite, p.x - half, p.y - half, p.size, p.size);
    }

    if (linesByColor) {
      ctx.lineWidth = 1.6;
      linesByColor.forEach((group, color) => {
        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        for (let i = 0; i < group.length; i++) {
          const p = group[i];
          ctx.moveTo(p.prevX, p.prevY);
          ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();
      });
    }

    ctx.globalAlpha = 1;
    this.rafId = requestAnimationFrame(this.loop);
  }
}
