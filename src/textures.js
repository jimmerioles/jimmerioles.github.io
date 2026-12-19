import * as THREE from 'three';

const SRGB = THREE.SRGBColorSpace;

function canvas2d(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return { canvas, ctx: canvas.getContext('2d') };
}

export function makeNoiseTexture(size = 256) {
  const { canvas, ctx } = canvas2d(size, size);
  const image = ctx.createImageData(size, size);
  for (let i = 0; i < image.data.length; i += 4) {
    const v = 110 + Math.random() * 80;
    image.data[i] = v;
    image.data[i + 1] = v;
    image.data[i + 2] = v;
    image.data[i + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(4, 4);
  return texture;
}

export function makeShadowTexture() {
  const { canvas, ctx } = canvas2d(512, 512);
  const gradient = ctx.createRadialGradient(256, 256, 20, 256, 256, 250);
  gradient.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
  gradient.addColorStop(0.45, 'rgba(0, 0, 0, 0.26)');
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 512, 512);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = SRGB;
  return texture;
}

export function makeMarqueeTexture() {
  const width = 1300;
  const height = 200;
  const { canvas, ctx } = canvas2d(width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = SRGB;
  texture.anisotropy = 8;

  function paintPanel() {
    const panel = ctx.createLinearGradient(0, 0, 0, height);
    panel.addColorStop(0, '#2b2b2b');
    panel.addColorStop(0.55, '#282828');
    panel.addColorStop(1, '#252525');
    ctx.fillStyle = panel;
    ctx.fillRect(0, 0, width, height);

    // Fine powder-coat grain keeps the panel matte instead of flat glossy black.
    let seed = 0x9e3779b9;
    for (let i = 0; i < 4200; i += 1) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const x = seed % width;
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const y = seed % height;
      ctx.fillStyle = (seed & 1) === 0
        ? 'rgba(255, 255, 255, 0.022)'
        : 'rgba(0, 0, 0, 0.07)';
      ctx.fillRect(x, y, 2, 2);
    }
  }

  function draw(logo) {
    paintPanel();

    const logoSize = 144;
    const logoY = 28;
    const gap = 36;
    const name = 'JIM MERIOLES';
    const role = 'SENIOR FULLSTACK + PRODUCT + AGENTIC ENGINEER';

    ctx.letterSpacing = '0.5px';
    ctx.font = '400 84px "DM Serif Display", Georgia, serif';
    const nameWidth = ctx.measureText(name).width;

    ctx.letterSpacing = '2px';
    ctx.font = '400 30px "DM Mono", ui-monospace, monospace';
    const roleWidth = ctx.measureText(role).width;

    const contentWidth = logoSize + gap + Math.max(nameWidth, roleWidth);
    const logoX = (width - contentWidth) / 2;
    const textX = logoX + logoSize + gap;

    if (logo) {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(logo, logoX, logoY, logoSize, logoSize);
    }

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.letterSpacing = '0.5px';
    ctx.font = '400 84px "DM Serif Display", Georgia, serif';
    ctx.fillText(name, textX, 74);

    ctx.letterSpacing = '2px';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
    ctx.font = '400 30px "DM Mono", ui-monospace, monospace';
    ctx.fillText(role, textX, 136);
  }

  draw(null);

  const logo = new Image();
  logo.decoding = 'async';
  logo.onload = () => {
    draw(logo);
    texture.needsUpdate = true;
  };
  logo.src = `${import.meta.env.BASE_URL}logo-v1-2.svg`;

  if (document.fonts?.load) {
    Promise.all([
      document.fonts.load('400 84px "DM Serif Display"'),
      document.fonts.load('400 30px "DM Mono"'),
    ]).then(() => {
      draw(logo.complete ? logo : null);
      texture.needsUpdate = true;
    });
  }

  return texture;
}

export function makeTagTexture(number) {
  const { canvas, ctx } = canvas2d(128, 160);
  ctx.fillStyle = '#f5f5f5';
  ctx.fillRect(0, 0, 128, 160);

  ctx.fillStyle = '#d37520';
  ctx.fillRect(0, 0, 10, 160);

  ctx.strokeStyle = 'rgba(17, 17, 17, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(5, 5, 118, 150);

  // Punched hole.
  ctx.fillStyle = '#111111';
  ctx.beginPath();
  ctx.arc(68, 26, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(17, 17, 17, 0.5)';
  ctx.font = '500 10px "DM Mono", ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('NO.', 68, 52);

  ctx.fillStyle = '#111111';
  ctx.font = '500 42px "DM Mono", ui-monospace, monospace';
  ctx.fillText(number, 68, 88);

  ctx.strokeStyle = 'rgba(17, 17, 17, 0.22)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(34, 120);
  ctx.lineTo(102, 120);
  ctx.stroke();

  ctx.fillStyle = 'rgba(17, 17, 17, 0.45)';
  ctx.font = '500 9px "DM Mono", ui-monospace, monospace';
  ctx.fillText('PRIZE', 68, 136);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = SRGB;
  texture.anisotropy = 8;
  return texture;
}

export function makeFrontGraphicTexture() {
  const { canvas, ctx } = canvas2d(512, 512);
  ctx.clearRect(0, 0, 512, 512);

  ctx.fillStyle = 'rgba(17, 17, 17, 0.92)';
  ctx.font = '400 330px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('01', 256, 232);

  ctx.fillStyle = '#d37520';
  ctx.fillRect(154, 390, 204, 3);

  ctx.fillStyle = 'rgba(17, 17, 17, 0.58)';
  ctx.font = '500 19px "DM Mono", ui-monospace, monospace';
  ctx.fillText('SERIES 01 / 2026', 256, 432);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = SRGB;
  texture.anisotropy = 8;
  return texture;
}

const SEGMENTS = {
  0: ['a', 'b', 'c', 'd', 'e', 'f'],
  1: ['b', 'c'],
  2: ['a', 'b', 'g', 'e', 'd'],
  3: ['a', 'b', 'g', 'c', 'd'],
  4: ['f', 'g', 'b', 'c'],
  5: ['a', 'f', 'g', 'c', 'd'],
  6: ['a', 'f', 'g', 'e', 'c', 'd'],
  7: ['a', 'b', 'c'],
  8: ['a', 'b', 'c', 'd', 'e', 'f', 'g'],
  9: ['a', 'b', 'c', 'd', 'f', 'g'],
};

function drawDigit(ctx, x, y, digit, scale = 1) {
  const w = 54 * scale;
  const h = 92 * scale;
  const t = 9 * scale;
  const gap = 4 * scale;
  const active = SEGMENTS[digit] ?? [];
  const on = '#d37520';
  const off = 'rgba(211, 117, 32, 0.10)';

  const seg = (name, sx, sy, sw, sh) => {
    ctx.fillStyle = active.includes(name) ? on : off;
    ctx.fillRect(x + sx, y + sy, sw, sh);
  };

  seg('a', t + gap, 0, w - (t + gap) * 2, t);
  seg('b', w - t, t + gap, t, h / 2 - gap - t);
  seg('c', w - t, h / 2 + gap, t, h / 2 - gap - t);
  seg('d', t + gap, h - t, w - (t + gap) * 2, t);
  seg('e', 0, h / 2 + gap, t, h / 2 - gap - t);
  seg('f', 0, t + gap, t, h / 2 - gap - t);
  seg('g', t + gap, h / 2 - t / 2, w - (t + gap) * 2, t);
}

export function makeDisplayTexture(value = 0, label = 'COLLECTED') {
  const { canvas, ctx } = canvas2d(512, 256);
  ctx.fillStyle = '#0b0b08';
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = 'rgba(211, 117, 32, 0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(10, 10, 492, 236);

  const text = String(Math.max(0, Math.min(99, value))).padStart(2, '0');
  const scale = 1.55;
  const digitW = 54 * scale;
  const gap = 18;
  const totalW = digitW * 2 + gap;
  const startX = (512 - totalW) / 2;
  const startY = 52;

  ctx.shadowColor = 'rgba(211, 117, 32, 0.55)';
  ctx.shadowBlur = 16;
  drawDigit(ctx, startX, startY, Number(text[0]), scale);
  drawDigit(ctx, startX + digitW + gap, startY, Number(text[1]), scale);
  ctx.shadowBlur = 0;

  ctx.fillStyle = 'rgba(211, 117, 32, 0.62)';
  ctx.font = '500 18px "DM Mono", ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(label, 256, 224);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = SRGB;
  texture.anisotropy = 8;
  return texture;
}

export function makeLabelTexture(lines = ['DRAG TO AIM', 'PRESS TO DROP']) {
  const { canvas, ctx } = canvas2d(512, 128);
  ctx.fillStyle = '#f2f3f4';
  ctx.fillRect(0, 0, 512, 128);

  ctx.strokeStyle = 'rgba(17, 17, 17, 0.2)';
  ctx.lineWidth = 2;
  ctx.strokeRect(6, 6, 500, 116);

  ctx.fillStyle = 'rgba(17, 17, 17, 0.72)';
  ctx.font = '500 22px "DM Mono", ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  lines.forEach((line, index) => {
    ctx.fillText(line, 256, 46 + index * 34);
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = SRGB;
  texture.anisotropy = 8;
  return texture;
}

export function makeBeaconHighlightTexture() {
  const { canvas, ctx } = canvas2d(64, 64);
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
  gradient.addColorStop(0.35, 'rgba(255, 248, 240, 0.66)');
  gradient.addColorStop(1, 'rgba(255, 240, 226, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = SRGB;
  return texture;
}

export function makeBeaconGlowTexture() {
  const { canvas, ctx } = canvas2d(128, 128);
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(211, 117, 32, 0.5)');
  gradient.addColorStop(0.35, 'rgba(211, 117, 32, 0.24)');
  gradient.addColorStop(1, 'rgba(211, 117, 32, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = SRGB;
  return texture;
}

export function makeStickerTexture() {
  const { canvas, ctx } = canvas2d(256, 256);
  ctx.clearRect(0, 0, 256, 256);

  ctx.fillStyle = '#d37520';
  ctx.beginPath();
  ctx.arc(128, 128, 108, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(128, 128, 92, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = '500 20px "DM Mono", ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SERIES', 128, 92);
  ctx.font = '700 64px Georgia, serif';
  ctx.fillText('01', 128, 138);
  ctx.font = '500 16px "DM Mono", ui-monospace, monospace';
  ctx.fillText('COLLECT', 128, 182);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = SRGB;
  texture.anisotropy = 8;
  return texture;
}
