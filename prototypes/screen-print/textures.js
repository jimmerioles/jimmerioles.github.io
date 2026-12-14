import * as THREE from 'three';

function canvasTexture(canvas, renderer, { srgb = true } = {}) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  texture.needsUpdate = true;
  return texture;
}

function addNoise(ctx, width, height, amount = 8, alpha = 1) {
  const image = ctx.getImageData(0, 0, width, height);
  const data = image.data;
  for (let i = 0; i < data.length; i += 4) {
    const n = (Math.random() - 0.5) * amount;
    data[i] = Math.max(0, Math.min(255, data[i] + n));
    data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + n));
    data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + n));
    if (alpha !== 1) data[i + 3] = Math.round(255 * alpha);
  }
  ctx.putImageData(image, 0, 0);
}

export function createTableTexture(renderer) {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const gradient = ctx.createRadialGradient(size * 0.5, size * 0.46, size * 0.08, size * 0.5, size * 0.5, size * 0.72);
  gradient.addColorStop(0, '#dedad0');
  gradient.addColorStop(0.55, '#d2cdc2');
  gradient.addColorStop(1, '#bdb7aa');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  addNoise(ctx, size, size, 9);

  ctx.globalAlpha = 0.05;
  for (let i = 0; i < 1400; i += 1) {
    ctx.strokeStyle = Math.random() > 0.5 ? '#fffdf8' : '#8a8578';
    ctx.lineWidth = 0.5 + Math.random() * 1.4;
    const x = Math.random() * size;
    const y = Math.random() * size;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (Math.random() - 0.5) * 22, y + (Math.random() - 0.5) * 22);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const texture = canvasTexture(canvas, renderer);
  texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping;
  return texture;
}

export function createMatTexture(renderer) {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#3f4a42';
  ctx.fillRect(0, 0, size, size);
  addNoise(ctx, size, size, 6);

  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(212, 222, 202, 0.09)';
  for (let i = 0; i <= size; i += 16) {
    ctx.beginPath();
    ctx.moveTo(i + 0.5, 0);
    ctx.lineTo(i + 0.5, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i + 0.5);
    ctx.lineTo(size, i + 0.5);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(224, 234, 214, 0.16)';
  for (let i = 0; i <= size; i += 128) {
    ctx.beginPath();
    ctx.moveTo(i + 0.5, 0);
    ctx.lineTo(i + 0.5, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i + 0.5);
    ctx.lineTo(size, i + 0.5);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(236, 244, 228, 0.28)';
  ctx.lineWidth = 2;
  ctx.strokeRect(10, 10, size - 20, size - 20);

  const texture = canvasTexture(canvas, renderer);
  texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping;
  return texture;
}

export function createLabelTexture(renderer) {
  const width = 512;
  const height = 160;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#f4efe4';
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = '#1d2ed6';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, width - 20, height - 20);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#1b1a17';
  ctx.font = '500 54px monospace';
  ctx.fillText('COBALT', width / 2, 82);

  ctx.fillStyle = '#1d2ed6';
  ctx.font = '400 26px monospace';
  ctx.fillText('SCREEN INK / 01', width / 2, 122);

  return canvasTexture(canvas, renderer);
}

export function createGlowTexture(renderer) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(
    size / 2,
    size / 2,
    4,
    size / 2,
    size / 2,
    size / 2,
  );
  gradient.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  gradient.addColorStop(0.35, 'rgba(255, 255, 255, 0.4)');
  gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return canvasTexture(canvas, renderer, { srgb: false });
}

export function createSoftShadowTexture(renderer) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);
  ctx.filter = 'blur(28px)';
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.fillRect(96, 96, size - 192, size - 192);
  ctx.filter = 'none';
  return canvasTexture(canvas, renderer, { srgb: false });
}

export function createPaperTexture(renderer) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#f2ede2';
  ctx.fillRect(0, 0, size, size);
  addNoise(ctx, size, size, 7);

  ctx.globalAlpha = 0.07;
  for (let i = 0; i < 2200; i += 1) {
    ctx.strokeStyle = Math.random() > 0.5 ? '#fffdf8' : '#b7aa93';
    ctx.lineWidth = 0.4 + Math.random() * 0.9;
    const x = Math.random() * size;
    const y = Math.random() * size;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (Math.random() - 0.5) * 16, y + (Math.random() - 0.5) * 16);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const texture = canvasTexture(canvas, renderer);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 3);
  return texture;
}

export function createWoodTexture(renderer, base = '#b98d5f') {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 110; i += 1) {
    const tone = Math.random();
    ctx.strokeStyle =
      tone > 0.55
        ? `rgba(255, 236, 205, ${0.03 + Math.random() * 0.07})`
        : `rgba(64, 38, 18, ${0.04 + Math.random() * 0.12})`;
    ctx.lineWidth = 0.5 + Math.random() * 2.2;
    const y = Math.random() * size;
    ctx.beginPath();
    for (let x = -8; x <= size + 8; x += 14) {
      const curve =
        Math.sin(x * 0.018 + i * 0.7) * 3.2 +
        Math.sin(x * 0.006 + i * 2.1) * 6.2 +
        Math.sin(x * 0.05 + i) * 0.8;
      if (x === -8) ctx.moveTo(x, y + curve);
      else ctx.lineTo(x, y + curve);
    }
    ctx.stroke();
  }

  ctx.globalAlpha = 0.1;
  addNoise(ctx, size, size, 6);
  ctx.globalAlpha = 1;

  const texture = canvasTexture(canvas, renderer);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

export function createMeshTexture(renderer) {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#e9e2d2';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(166, 154, 132, 0.26)';
  ctx.lineWidth = 1;
  const step = 8;
  for (let i = 0; i <= size; i += step) {
    ctx.beginPath();
    ctx.moveTo(i + 0.5, 0);
    ctx.lineTo(i + 0.5, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i + 0.5);
    ctx.lineTo(size, i + 0.5);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(255, 252, 244, 0.18)';
  for (let i = 0; i <= size; i += step) {
    ctx.beginPath();
    ctx.moveTo(i + 1.5, 0);
    ctx.lineTo(i + 1.5, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i + 1.5);
    ctx.lineTo(size, i + 1.5);
    ctx.stroke();
  }

  const texture = canvasTexture(canvas, renderer);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1, 1.35);
  return texture;
}
