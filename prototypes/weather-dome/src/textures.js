function makeCanvas(width, height = width) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function noise(ctx, width, height, count, color, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  for (let i = 0; i < count; i += 1) {
    const x = Math.random() * width;
    const y = Math.random() * height;
    const r = Math.random() * 3 + 0.5;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSun(ctx, x, y, r) {
  ctx.save();
  ctx.strokeStyle = '#e8d6ac';
  ctx.fillStyle = '#e8d6ac';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.42, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 0.64, y + Math.sin(a) * r * 0.64);
    ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    ctx.stroke();
  }
  ctx.restore();
}

function drawRain(ctx, x, y, r) {
  ctx.save();
  ctx.strokeStyle = '#e8d6ac';
  ctx.fillStyle = '#e8d6ac';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x - r * 0.35, y - r * 0.18, r * 0.3, Math.PI, 0);
  ctx.arc(x + r * 0.05, y - r * 0.38, r * 0.38, Math.PI, 0);
  ctx.arc(x + r * 0.45, y - r * 0.12, r * 0.28, Math.PI, 0);
  ctx.lineTo(x + r * 0.62, y + r * 0.08);
  ctx.lineTo(x - r * 0.62, y + r * 0.08);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 3; i += 1) {
    const px = x - r * 0.35 + i * r * 0.35;
    ctx.beginPath();
    ctx.moveTo(px, y + r * 0.28);
    ctx.lineTo(px - r * 0.1, y + r * 0.62);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSnow(ctx, x, y, r) {
  ctx.save();
  ctx.strokeStyle = '#e8d6ac';
  ctx.lineWidth = 2.8;
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * Math.PI;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    ctx.lineTo(x - Math.cos(a) * r, y - Math.sin(a) * r);
    ctx.stroke();
    for (const side of [-1, 1]) {
      const bx = x + Math.cos(a) * r * 0.55 * side;
      const by = y + Math.sin(a) * r * 0.55 * side;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + Math.cos(a + 0.9) * r * 0.3, by + Math.sin(a + 0.9) * r * 0.3);
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + Math.cos(a - 0.9) * r * 0.3, by + Math.sin(a - 0.9) * r * 0.3);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawStorm(ctx, x, y, r) {
  ctx.save();
  ctx.fillStyle = '#e8d6ac';
  ctx.strokeStyle = '#e8d6ac';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x - r * 0.32, y - r * 0.2, r * 0.3, Math.PI, 0);
  ctx.arc(x + r * 0.06, y - r * 0.4, r * 0.38, Math.PI, 0);
  ctx.arc(x + r * 0.46, y - r * 0.14, r * 0.27, Math.PI, 0);
  ctx.lineTo(x + r * 0.6, y + r * 0.08);
  ctx.lineTo(x - r * 0.64, y + r * 0.08);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + r * 0.12, y + r * 0.2);
  ctx.lineTo(x - r * 0.12, y + r * 0.62);
  ctx.lineTo(x + r * 0.04, y + r * 0.62);
  ctx.lineTo(x - r * 0.06, y + r * 0.98);
  ctx.lineTo(x + r * 0.3, y + r * 0.52);
  ctx.lineTo(x + r * 0.1, y + r * 0.52);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function makeDialTexture() {
  const size = 1024;
  const canvas = makeCanvas(size);
  const ctx = canvas.getContext('2d');
  const c = size / 2;

  const bg = ctx.createRadialGradient(c - 80, c - 120, 20, c, c, c);
  bg.addColorStop(0, '#1b3b40');
  bg.addColorStop(0.55, '#10282d');
  bg.addColorStop(1, '#08171b');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  noise(ctx, size, size, 900, '#cfe4e2', 0.035);

  ctx.save();
  ctx.translate(c, c);

  // Outer bezel lines.
  ctx.strokeStyle = 'rgba(232, 214, 172, 0.9)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(0, 0, 486, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(232, 214, 172, 0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 462, 0, Math.PI * 2);
  ctx.stroke();

  // Ticks.
  for (let i = 0; i < 72; i += 1) {
    const angle = (i / 72) * Math.PI * 2 - Math.PI / 2;
    const major = i % 9 === 0;
    const inner = major ? 428 : 442;
    const outer = 456;
    ctx.strokeStyle = major
      ? 'rgba(232, 214, 172, 0.9)'
      : 'rgba(232, 214, 172, 0.36)';
    ctx.lineWidth = major ? 4 : 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner);
    ctx.lineTo(Math.cos(angle) * outer, Math.sin(angle) * outer);
    ctx.stroke();
  }

  // Inner compass ring.
  ctx.strokeStyle = 'rgba(232, 214, 172, 0.14)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 380, 0, Math.PI * 2);
  ctx.stroke();

  // Cardinal labels and glyphs.
  const labels = [
    { name: 'CLEAR', x: 0, y: -264, glyph: drawSun, gy: -350 },
    { name: 'RAIN', x: 290, y: 26, glyph: drawRain, gy: -84 },
    { name: 'SNOW', x: 0, y: 316, glyph: drawSnow, gy: 350 },
    { name: 'STORM', x: -290, y: 26, glyph: drawStorm, gy: -84 },
  ];

  if ('letterSpacing' in ctx) ctx.letterSpacing = '7px';
  ctx.font = '500 30px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#e8d6ac';

  for (const label of labels) {
    ctx.fillText(label.name, label.x, label.y + 26);
    label.glyph(ctx, label.x, label.gy, 42);
  }

  // A thin red index mark at the top.
  ctx.fillStyle = 'rgba(196, 92, 67, 0.9)';
  ctx.beginPath();
  ctx.moveTo(0, -468);
  ctx.lineTo(-10, -488);
  ctx.lineTo(10, -488);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
  return canvas;
}

export function makeTableTexture() {
  const size = 1024;
  const canvas = makeCanvas(size);
  const ctx = canvas.getContext('2d');
  const c = size / 2;

  ctx.fillStyle = '#071316';
  ctx.fillRect(0, 0, size, size);

  // Mineral veins.
  for (let i = 0; i < 26; i += 1) {
    const y0 = Math.random() * size;
    const amp = 20 + Math.random() * 120;
    const freq = 0.6 + Math.random() * 2.4;
    ctx.beginPath();
    for (let x = -20; x <= size + 20; x += 8) {
      const y =
        y0 +
        Math.sin((x / size) * Math.PI * freq + i) * amp +
        Math.sin((x / size) * Math.PI * freq * 3.1 + i * 2) * amp * 0.22;
      if (x === -20) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = `rgba(92, 140, 138, ${0.025 + Math.random() * 0.06})`;
    ctx.lineWidth = 0.6 + Math.random() * 1.8;
    ctx.stroke();
  }

  noise(ctx, size, size, 2400, '#a9c7c2', 0.035);

  const vignette = ctx.createRadialGradient(c, c, size * 0.12, c, c, size * 0.52);
  vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vignette.addColorStop(0.72, 'rgba(2, 7, 9, 0.35)');
  vignette.addColorStop(1, 'rgba(2, 7, 9, 0.82)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, size, size);

  return canvas;
}

export function makeStoneTexture() {
  const size = 512;
  const canvas = makeCanvas(size);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0d1d21';
  ctx.fillRect(0, 0, size, size);

  noise(ctx, size, size, 1800, '#b6d0ca', 0.05);
  noise(ctx, size, size, 700, '#02090b', 0.09);

  for (let i = 0; i < 12; i += 1) {
    const y0 = Math.random() * size;
    ctx.beginPath();
    for (let x = -10; x <= size + 10; x += 6) {
      const y = y0 + Math.sin((x / size) * Math.PI * (1 + i * 0.2) + i) * 12;
      if (x === -10) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = `rgba(160, 196, 188, ${0.02 + Math.random() * 0.04})`;
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  return canvas;
}

export function makePlaqueTexture() {
  const w = 1024;
  const h = 256;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#d5b578');
  bg.addColorStop(0.45, '#b78c50');
  bg.addColorStop(1, '#8c6737');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(58, 38, 14, 0.55)';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, w - 36, h - 36);
  ctx.strokeStyle = 'rgba(255, 239, 196, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(28, 28, w - 56, h - 56);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#2c1d0b';
  if ('letterSpacing' in ctx) ctx.letterSpacing = '10px';
  ctx.font = '400 54px "Newsreader", Georgia, serif';
  ctx.fillText('THE WEATHER DOME', w / 2, 100);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '8px';
  ctx.font = '500 24px "IBM Plex Mono", monospace';
  ctx.fillStyle = 'rgba(44, 29, 11, 0.78)';
  ctx.fillText('STATION 01 · MERIOLES', w / 2, 172);

  return canvas;
}

export function makeSnowflakeTexture() {
  const size = 64;
  const canvas = makeCanvas(size);
  const ctx = canvas.getContext('2d');
  const c = size / 2;
  const g = ctx.createRadialGradient(c, c, 0, c, c, c);
  g.addColorStop(0, 'rgba(255, 255, 255, 1)');
  g.addColorStop(0.35, 'rgba(245, 250, 255, 0.95)');
  g.addColorStop(0.7, 'rgba(220, 236, 245, 0.35)');
  g.addColorStop(1, 'rgba(220, 236, 245, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

export function makeWindowTexture() {
  const w = 128;
  const h = 160;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');

  const glow = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w * 0.7);
  glow.addColorStop(0, '#ffd79a');
  glow.addColorStop(0.55, '#f2a955');
  glow.addColorStop(1, '#8a431a');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#2a1609';
  ctx.lineWidth = 12;
  ctx.strokeRect(6, 6, w - 12, h - 12);
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(w / 2, 10);
  ctx.lineTo(w / 2, h - 10);
  ctx.moveTo(10, h * 0.42);
  ctx.lineTo(w - 10, h * 0.42);
  ctx.stroke();

  return canvas;
}

export function makeRippleTexture() {
  const size = 256;
  const canvas = makeCanvas(size);
  const ctx = canvas.getContext('2d');
  const c = size / 2;
  ctx.clearRect(0, 0, size, size);
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.arc(c, c, 40 + i * 34, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(210, 236, 240, ${0.28 - i * 0.07})`;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  return canvas;
}

export function makeGlowTexture() {
  const size = 128;
  const canvas = makeCanvas(size);
  const ctx = canvas.getContext('2d');
  const c = size / 2;
  const g = ctx.createRadialGradient(c, c, 0, c, c, c);
  g.addColorStop(0, 'rgba(255, 255, 255, 1)');
  g.addColorStop(0.25, 'rgba(255, 240, 210, 0.65)');
  g.addColorStop(0.6, 'rgba(255, 210, 150, 0.16)');
  g.addColorStop(1, 'rgba(255, 200, 130, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

export function makeShadowTexture() {
  const size = 256;
  const canvas = makeCanvas(size);
  const ctx = canvas.getContext('2d');
  const c = size / 2;
  const g = ctx.createRadialGradient(c, c, 0, c, c, c);
  g.addColorStop(0, 'rgba(0, 0, 0, 0.62)');
  g.addColorStop(0.42, 'rgba(0, 0, 0, 0.34)');
  g.addColorStop(0.72, 'rgba(0, 0, 0, 0.1)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}
