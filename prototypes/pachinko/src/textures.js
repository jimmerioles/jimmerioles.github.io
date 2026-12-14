import * as THREE from 'three';
import { PINS, POCKETS, PLAYFIELD } from './layout.js';
import { projects } from './projects.js';

const PAPER = '#f3ebdd';
const INK = '#17140f';
const VERMILION = '#e63b23';
const COBALT = '#1d3fd1';

const makeCanvas = (width, height) => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
};

const textureFrom = (canvas, { srgb = true } = {}) => {
  const texture = new THREE.CanvasTexture(canvas);
  if (srgb) texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
};

const roundedRect = (ctx, x, y, w, h, r) => {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
};

const registrationMark = (ctx, x, y, size = 18) => {
  ctx.save();
  ctx.strokeStyle = 'rgba(23,20,15,0.38)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(x, y, size, 0, Math.PI * 2);
  ctx.moveTo(x - size * 1.6, y);
  ctx.lineTo(x + size * 1.6, y);
  ctx.moveTo(x, y - size * 1.6);
  ctx.lineTo(x, y + size * 1.6);
  ctx.stroke();
  ctx.restore();
};

export function makePlayfieldTexture() {
  const W = 1024;
  const H = 1568;
  const canvas = makeCanvas(W, H);
  const ctx = canvas.getContext('2d');

  const px = (x) => ((x - PLAYFIELD.minX) / PLAYFIELD.width) * W;
  const py = (y) => H - ((y - PLAYFIELD.minY) / PLAYFIELD.height) * H;

  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);

  // Paper grain. Deterministic-ish, cheap, and enough to stop the print from
  // looking like a flat vector.
  ctx.save();
  for (let i = 0; i < 14000; i += 1) {
    const x = Math.random() * W;
    const y = Math.random() * H;
    const a = Math.random() * 0.045;
    ctx.fillStyle = `rgba(23,20,15,${a})`;
    ctx.fillRect(x, y, 1, 1);
  }
  ctx.restore();

  // Sun rays behind the pin field.
  const sunX = px(0);
  const sunY = py(1.4);
  const sunR = 250;

  ctx.save();
  ctx.translate(sunX, sunY);
  ctx.globalAlpha = 0.11;
  ctx.fillStyle = VERMILION;
  for (let i = 0; i < 28; i += 1) {
    const a0 = (i / 28) * Math.PI * 2;
    const a1 = ((i + 1) / 28) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a0) * 1300, Math.sin(a0) * 1300);
    ctx.lineTo(Math.cos(a1) * 1300, Math.sin(a1) * 1300);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Sun disc.
  const sunGradient = ctx.createRadialGradient(sunX, sunY - 60, 20, sunX, sunY, sunR);
  sunGradient.addColorStop(0, '#ef4a2d');
  sunGradient.addColorStop(0.64, VERMILION);
  sunGradient.addColorStop(1, '#c72f19');
  ctx.fillStyle = sunGradient;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(197,154,82,0.9)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR - 8, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(23,20,15,0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR + 18, 0, Math.PI * 2);
  ctx.stroke();

  // A fine measuring grid.
  ctx.save();
  ctx.strokeStyle = 'rgba(23,20,15,0.055)';
  ctx.lineWidth = 1;
  for (let x = PLAYFIELD.minX; x <= PLAYFIELD.maxX + 0.001; x += 0.14) {
    ctx.beginPath();
    ctx.moveTo(px(x), 0);
    ctx.lineTo(px(x), H);
    ctx.stroke();
  }
  for (let y = PLAYFIELD.minY; y <= PLAYFIELD.maxY + 0.001; y += 0.14) {
    ctx.beginPath();
    ctx.moveTo(0, py(y));
    ctx.lineTo(W, py(y));
    ctx.stroke();
  }
  ctx.restore();

  // The launch lane, printed rather than built. The ball is free to cross it.
  ctx.save();
  ctx.strokeStyle = 'rgba(197,154,82,0.7)';
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 10]);
  ctx.beginPath();
  ctx.moveTo(px(0.72), py(2.0));
  ctx.lineTo(px(0.72), py(0.34));
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.translate(px(0.72) - 14, py(1.2));
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = 'rgba(23,20,15,0.45)';
  ctx.font = '500 11px "DM Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('LAUNCH', 0, 0);
  ctx.restore();

  // Cobalt waves across the lower third.
  const waveTop = py(0.96);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, waveTop);
  for (let x = 0; x <= W; x += 8) {
    const y = waveTop + Math.sin((x / W) * Math.PI * 5.2) * 22;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fillStyle = COBALT;
  ctx.fill();

  ctx.globalAlpha = 0.18;
  ctx.strokeStyle = PAPER;
  ctx.lineWidth = 5;
  for (let band = 0; band < 5; band += 1) {
    ctx.beginPath();
    for (let x = 0; x <= W; x += 8) {
      const y = waveTop + 38 + band * 34 + Math.sin((x / W) * Math.PI * 5.2 + band * 0.6) * 16;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();

  // Pin shadows, so the field feels drilled rather than drawn.
  ctx.save();
  for (const pin of PINS) {
    if (pin.feature === 'sun') continue;
    ctx.beginPath();
    ctx.arc(px(pin.x) + 3, py(pin.y) + 4, Math.max(2, (pin.r / PLAYFIELD.width) * W), 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(23,20,15,0.14)';
    ctx.fill();
  }
  ctx.restore();

  // Pocket labels.
  POCKETS.forEach((pocket, index) => {
    const project = projects[index];
    const x = px(pocket.x);
    const w = (pocket.width / PLAYFIELD.width) * W;
    const top = py(0.8);
    const bottom = py(0.46);
    const h = bottom - top;

    ctx.save();
    roundedRect(ctx, x - w / 2 + 4, top, w - 8, h, 8);
    ctx.fillStyle = 'rgba(243,235,221,0.94)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(23,20,15,0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = INK;
    ctx.font = '42px Anton, Impact, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(project.number, x - w / 2 + 14, top + 8);

    ctx.font = '600 12px "DM Mono", monospace';
    ctx.fillStyle = 'rgba(23,20,15,0.72)';
    ctx.fillText(project.tags[0].toUpperCase(), x - w / 2 + 14, top + 58);

    ctx.fillStyle = project.color;
    ctx.fillRect(x - w / 2 + 12, bottom - 22, w - 24, 8);
    ctx.restore();
  });

  // Top rail information.
  ctx.save();
  ctx.fillStyle = INK;
  ctx.font = '46px Anton, Impact, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('PACHINKO', 40, 34);

  ctx.font = '600 17px "DM Mono", monospace';
  ctx.fillStyle = 'rgba(23,20,15,0.66)';
  ctx.fillText('SELECTED WORK / 2026', 42, 90);

  ctx.textAlign = 'right';
  ctx.fillText('NO. 02', W - 40, 44);
  ctx.fillText('EDITION OF 08', W - 40, 70);
  ctx.restore();

  // Vertical caption.
  ctx.save();
  ctx.translate(28, H / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = 'rgba(23,20,15,0.5)';
  ctx.font = '500 15px "DM Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('A LITTLE LUCK / A LOT OF WORK', 0, 0);
  ctx.restore();

  // Border and registration.
  ctx.strokeStyle = 'rgba(23,20,15,0.34)';
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 20, W - 40, H - 40);
  registrationMark(ctx, 54, H - 54);
  registrationMark(ctx, W - 54, H - 54);

  // Serial at the foot.
  ctx.fillStyle = 'rgba(23,20,15,0.5)';
  ctx.font = '500 13px "DM Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('PK-02 / PRINTED IN THE BROWSER', W / 2, H - 44);

  return textureFrom(canvas);
}

export function makeMarqueeTexture() {
  const W = 1024;
  const H = 256;
  const canvas = makeCanvas(W, H);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = VERMILION;
  ctx.fillRect(0, 0, 118, H);
  ctx.fillStyle = COBALT;
  ctx.fillRect(W - 86, 0, 86, H);

  ctx.strokeStyle = 'rgba(23,20,15,0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(12, 12, W - 24, H - 24);

  ctx.fillStyle = INK;
  ctx.font = '156px Anton, Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PACHINKO', W / 2, H / 2 - 16);

  ctx.fillStyle = 'rgba(23,20,15,0.72)';
  ctx.font = '600 22px "DM Mono", monospace';
  ctx.fillText('SELECTED WORK / 2026', W / 2, H / 2 + 72);

  // Red dot for the O.
  ctx.fillStyle = VERMILION;
  ctx.beginPath();
  ctx.arc(W / 2 + 296, H / 2 - 26, 13, 0, Math.PI * 2);
  ctx.fill();

  // Screw holes.
  ctx.fillStyle = 'rgba(23,20,15,0.28)';
  for (const [x, y] of [
    [34, 34],
    [W - 34, 34],
    [34, H - 34],
    [W - 34, H - 34],
  ]) {
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  return textureFrom(canvas);
}

export function makeCounterTexture() {
  const W = 256;
  const H = 128;
  const canvas = makeCanvas(W, H);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#16130e';
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = 'rgba(243,235,221,0.25)';
  ctx.lineWidth = 2;
  ctx.strokeRect(6, 6, W - 12, H - 12);

  ctx.fillStyle = 'rgba(243,235,221,0.62)';
  ctx.font = '500 14px "DM Mono", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('COLLECTED', 18, 18);

  ctx.fillStyle = VERMILION;
  ctx.font = '52px Anton, Impact, sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'bottom';
  ctx.fillText('00', W - 70, H - 18);

  ctx.fillStyle = 'rgba(243,235,221,0.55)';
  ctx.font = '28px Anton, Impact, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('/08', W - 62, H - 18);

  return { texture: textureFrom(canvas), canvas, ctx };
}

export function drawCounter(ctx, canvas, count, total) {
  const W = canvas.width;
  const H = canvas.height;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#16130e';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(243,235,221,0.25)';
  ctx.lineWidth = 2;
  ctx.strokeRect(6, 6, W - 12, H - 12);

  ctx.fillStyle = 'rgba(243,235,221,0.62)';
  ctx.font = '500 14px "DM Mono", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('COLLECTED', 18, 18);

  ctx.fillStyle = VERMILION;
  ctx.font = '52px Anton, Impact, sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'bottom';
  ctx.fillText(String(count).padStart(2, '0'), W - 70, H - 18);

  ctx.fillStyle = 'rgba(243,235,221,0.55)';
  ctx.font = '28px Anton, Impact, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`/${String(total).padStart(2, '0')}`, W - 62, H - 18);
}

export function makeShadowTexture() {
  const S = 256;
  const canvas = makeCanvas(S, S);
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(S / 2, S / 2, 4, S / 2, S / 2, S / 2);
  gradient.addColorStop(0, 'rgba(20,16,10,0.5)');
  gradient.addColorStop(0.45, 'rgba(20,16,10,0.22)');
  gradient.addColorStop(1, 'rgba(20,16,10,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, S, S);
  return textureFrom(canvas, { srgb: false });
}

export function makeSparkTexture() {
  const S = 64;
  const canvas = makeCanvas(S, S);
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  gradient.addColorStop(0, 'rgba(255,246,220,1)');
  gradient.addColorStop(0.3, 'rgba(255,212,140,0.8)');
  gradient.addColorStop(1, 'rgba(255,180,80,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, S, S);
  return textureFrom(canvas, { srgb: false });
}
