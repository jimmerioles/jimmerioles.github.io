import * as THREE from 'three';

const MONO = '"IBM Plex Mono", ui-monospace, monospace';
const SERIF = '"Instrument Serif", Georgia, serif';

function canvas2d(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return { canvas, ctx: canvas.getContext('2d') };
}

export function makeNoiseTexture(size = 256, contrast = 0.55, repeat = 4) {
  const { canvas, ctx } = canvas2d(size, size);
  const image = ctx.createImageData(size, size);

  for (let i = 0; i < image.data.length; i += 4) {
    const value = 128 + (Math.random() - 0.5) * 255 * contrast;
    image.data[i] = value;
    image.data[i + 1] = value;
    image.data[i + 2] = value;
    image.data[i + 3] = 255;
  }

  ctx.putImageData(image, 0, 0);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeat, repeat);
  texture.anisotropy = 8;
  return texture;
}

export function makeTextTexture(
  text,
  {
    width = 1024,
    height = 160,
    font = `500 58px ${MONO}`,
    color = '#d9d2c4',
    tracking = '0.22em',
    align = 'center',
  } = {},
) {
  const { canvas, ctx } = canvas2d(width, height);
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = color;
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  if ('letterSpacing' in ctx) ctx.letterSpacing = tracking;
  ctx.fillText(text, width / 2, height / 2 + 2);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export function makeFocusScaleTexture() {
  const width = 2048;
  const height = 128;
  const { canvas, ctx } = canvas2d(width, height);
  ctx.clearRect(0, 0, width, height);

  ctx.strokeStyle = 'rgba(220, 213, 199, 0.7)';
  ctx.fillStyle = 'rgba(220, 213, 199, 0.8)';
  ctx.lineWidth = 2;

  for (let i = 0; i < 160; i += 1) {
    const x = (i / 159) * width;
    const major = i % 10 === 0;
    const mid = i % 5 === 0;
    const h = major ? 26 : mid ? 18 : 10;
    ctx.globalAlpha = major ? 0.85 : mid ? 0.55 : 0.3;
    ctx.beginPath();
    ctx.moveTo(x, height - 26);
    ctx.lineTo(x, height - 26 - h);
    ctx.stroke();
  }

  ctx.globalAlpha = 1;
  ctx.font = `500 30px ${MONO}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  const labels = ['0.8', '1', '1.5', '3', '5', '∞'];
  labels.forEach((label, i) => {
    const x = ((i + 0.5) / labels.length) * width;
    ctx.globalAlpha = 0.82;
    ctx.fillText(label, x, height - 56);
    ctx.globalAlpha = 0.4;
    ctx.beginPath();
    ctx.moveTo(x, height - 46);
    ctx.lineTo(x, height - 32);
    ctx.stroke();
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

export function makePosterTexture() {
  const width = 640;
  const height = 880;
  const { canvas, ctx } = canvas2d(width, height);

  ctx.fillStyle = '#e7ddcb';
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = '#151310';
  ctx.fillRect(56, 64, width - 112, 10);
  ctx.fillRect(56, height - 84, width - 112, 2);

  ctx.fillStyle = '#b4553a';
  ctx.beginPath();
  ctx.arc(width - 178, 238, 104, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#151310';
  ctx.font = `400 150px ${SERIF}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('Still', 56, 470);
  ctx.font = `italic 400 150px ${SERIF}`;
  ctx.fillText('Life', 112, 612);

  ctx.font = `500 24px ${MONO}`;
  ctx.fillText('STUDY / 01', 56, 720);
  ctx.textAlign = 'right';
  ctx.fillText('MERIDIAN', width - 56, 720);
  ctx.textAlign = 'left';
  ctx.font = `400 20px ${MONO}`;
  ctx.globalAlpha = 0.55;
  ctx.fillText('A PORTFOLIO IN ONE FRAME', 56, 764);
  ctx.globalAlpha = 1;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export function makeBackdropTexture() {
  const width = 1024;
  const height = 1024;
  const { canvas, ctx } = canvas2d(width, height);

  const vertical = ctx.createLinearGradient(0, 0, 0, height);
  vertical.addColorStop(0, '#1b1511');
  vertical.addColorStop(0.46, '#2b211a');
  vertical.addColorStop(0.7, '#19130f');
  vertical.addColorStop(1, '#080706');
  ctx.fillStyle = vertical;
  ctx.fillRect(0, 0, width, height);

  const pool = ctx.createRadialGradient(
    width * 0.32,
    height * 0.4,
    10,
    width * 0.32,
    height * 0.4,
    width * 0.52,
  );
  pool.addColorStop(0, 'rgba(255, 196, 128, 0.28)');
  pool.addColorStop(0.42, 'rgba(185, 120, 68, 0.09)');
  pool.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = pool;
  ctx.fillRect(0, 0, width, height);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createMaterials() {
  const leatherNoise = makeNoiseTexture(256, 0.75, 7);
  const fineNoise = makeNoiseTexture(128, 0.45, 3);

  const body = new THREE.MeshPhysicalMaterial({
    color: 0x1a1a1d,
    metalness: 0.82,
    roughness: 0.36,
    clearcoat: 0.45,
    clearcoatRoughness: 0.28,
    envMapIntensity: 1.15,
  });

  const leather = new THREE.MeshStandardMaterial({
    color: 0x121214,
    metalness: 0.08,
    roughness: 0.82,
    bumpMap: leatherNoise,
    bumpScale: 0.035,
    roughnessMap: leatherNoise,
    envMapIntensity: 0.55,
  });

  const chrome = new THREE.MeshStandardMaterial({
    color: 0xd9d9d6,
    metalness: 1,
    roughness: 0.12,
    envMapIntensity: 1.35,
  });

  const brushed = new THREE.MeshStandardMaterial({
    color: 0x9a9a96,
    metalness: 0.95,
    roughness: 0.34,
    envMapIntensity: 1.05,
  });

  const barrel = new THREE.MeshStandardMaterial({
    color: 0x242427,
    metalness: 0.88,
    roughness: 0.28,
    envMapIntensity: 1.15,
  });

  const aperture = new THREE.MeshStandardMaterial({
    color: 0x08080a,
    metalness: 0.7,
    roughness: 0.42,
    side: THREE.DoubleSide,
  });

  const glass = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: 0,
    roughness: 0.03,
    transparent: true,
    opacity: 0.18,
    envMapIntensity: 2.2,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const red = new THREE.MeshStandardMaterial({
    color: 0xc62d1d,
    metalness: 0.25,
    roughness: 0.34,
    envMapIntensity: 1.1,
  });

  const ivory = new THREE.MeshStandardMaterial({
    color: 0xe8dfcd,
    metalness: 0,
    roughness: 0.92,
  });

  const brass = new THREE.MeshStandardMaterial({
    color: 0xb8953d,
    metalness: 1,
    roughness: 0.3,
    envMapIntensity: 1.2,
  });

  const table = new THREE.MeshStandardMaterial({
    color: 0x5c4a3b,
    metalness: 0,
    roughness: 0.94,
    bumpMap: fineNoise,
    bumpScale: 0.008,
    envMapIntensity: 0.35,
  });

  const terracotta = new THREE.MeshStandardMaterial({
    color: 0xa94f36,
    metalness: 0,
    roughness: 0.78,
    envMapIntensity: 0.6,
  });

  const plaster = new THREE.MeshStandardMaterial({
    color: 0xded2bd,
    metalness: 0,
    roughness: 0.9,
    bumpMap: fineNoise,
    bumpScale: 0.006,
    envMapIntensity: 0.55,
  });

  const steel = new THREE.MeshStandardMaterial({
    color: 0xc8ccce,
    metalness: 1,
    roughness: 0.08,
    envMapIntensity: 1.4,
  });

  const glassBlock = new THREE.MeshPhysicalMaterial({
    color: 0xdfe9e8,
    metalness: 0,
    roughness: 0.06,
    transmission: 1,
    thickness: 0.28,
    ior: 1.5,
    envMapIntensity: 1.3,
  });

  return {
    body,
    leather,
    chrome,
    brushed,
    barrel,
    aperture,
    glass,
    red,
    ivory,
    brass,
    table,
    terracotta,
    plaster,
    steel,
    glassBlock,
  };
}
