const MAX_PARTICLES = 150;
const MAX_ROCKETS = 2;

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

export class FireworksEngine {
  constructor(starsCanvas, fxCanvas, onExplode) {
    this.starsCanvas = starsCanvas;
    this.starsCtx = starsCanvas.getContext('2d');
    this.fxCanvas = fxCanvas;
    this.fxCtx = fxCanvas.getContext('2d');
    this.onExplode = onExplode;

    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.stars = [];
    this.rockets = [];
    this.particles = [];
    this.theme = 'gold';
    this.running = false;
    this.timer = null;
    this.rafId = null;

    this.resize = this.resize.bind(this);
    this.loop = this.loop.bind(this);
    window.addEventListener('resize', this.resize);
    this.resize();
  }

  setTheme(theme) {
    this.theme = theme;
    this.drawStarsStatic();
  }

  resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    // Fixed DPR = 1 for smooth Smart TV performance
    this.starsCanvas.width = this.width;
    this.starsCanvas.height = this.height;
    this.fxCanvas.width = this.width;
    this.fxCanvas.height = this.height;
    this.initStars();
    this.drawStarsStatic();
  }

  initStars() {
    const count = Math.min(70, Math.max(35, Math.floor((this.width * this.height) / 28000)));
    this.stars = Array.from({ length: count }, () => ({
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      s: Math.random() > 0.7 ? 2 : 1.2,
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

  launchRocket() {
    if (this.rockets.length >= MAX_ROCKETS) return;
    const x = this.width * (0.18 + Math.random() * 0.64);
    const targetY = this.height * (0.16 + Math.random() * 0.28);
    const palettes = THEME_FIREWORKS[this.theme] || THEME_FIREWORKS.gold;
    const palette = palettes[Math.floor(Math.random() * palettes.length)];
    this.rockets.push({
      x,
      y: this.height + 6,
      vx: (Math.random() - 0.5) * 1.4,
      vy: -Math.sqrt(2 * 0.24 * (this.height - targetY)),
      targetY,
      palette
    });
  }

  explodeRocket(r) {
    const room = MAX_PARTICLES - this.particles.length;
    if (room <= 0) return;
    const count = Math.min(48, room);
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.14;
      const speed = 2.4 + Math.random() * 4.4;
      this.particles.push({
        x: r.x,
        y: r.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color: r.palette[i % r.palette.length],
        alpha: 1,
        size: 3.2 + Math.random() * 2.2
      });
    }
    if (typeof this.onExplode === 'function') this.onExplode();
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.launchRocket();
    this.timer = setInterval(() => {
      if (this.running) this.launchRocket();
    }, 1250);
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
    ctx.clearRect(0, 0, this.width, this.height);

    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.x += r.vx;
      r.y += r.vy;
      r.vy += 0.24;

      ctx.fillStyle = '#f8e3b4';
      ctx.fillRect(r.x - 2, r.y - 2, 4, 8);

      if (r.vy >= 0 || r.y <= r.targetY) {
        this.explodeRocket(r);
        this.rockets.splice(i, 1);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.vx *= 0.965;
      p.vy *= 0.965;
      p.vy += 0.08;
      p.x += p.vx;
      p.y += p.vy;
      p.alpha -= 0.018;

      if (p.alpha <= 0.04) {
        this.particles.splice(i, 1);
        continue;
      }

      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.size, p.size);
    }

    ctx.globalAlpha = 1;
    this.rafId = requestAnimationFrame(this.loop);
  }
}
