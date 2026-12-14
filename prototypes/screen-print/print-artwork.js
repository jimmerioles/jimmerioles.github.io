import * as THREE from 'three';

const PRINT = {
  name: 'JIM MERIOLES',
  title: ['PRINTED', 'MATTER'],
  subtitle: 'SELECTED WORK / 2020 2026',
  note: 'A COVER IN ONE PULL',
  edition: 'EDITION OF 1',
  ink: 'COBALT ON WARM WHITE',
  action: 'PULL / LIFT / REPEAT',
};

function registrationMark(ctx, x, y, r = 18) {
  ctx.save();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - r - 9, y);
  ctx.lineTo(x + r + 9, y);
  ctx.moveTo(x, y - r - 9);
  ctx.lineTo(x, y + r + 9);
  ctx.stroke();
  ctx.restore();
}

function halftone(ctx, cx, cy, radius, color = '#fff') {
  ctx.save();
  ctx.fillStyle = color;
  const step = 11;
  for (let y = -radius; y <= radius; y += step) {
    for (let x = -radius; x <= radius; x += step) {
      const distance = Math.hypot(x, y) / radius;
      if (distance > 1) continue;
      const size = (1 - distance) * 4.5 + 0.35;
      const jitterX = (Math.random() - 0.5) * 0.4;
      const jitterY = (Math.random() - 0.5) * 0.4;
      ctx.beginPath();
      ctx.arc(cx + x + jitterX, cy + y + jitterY, size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export async function createArtworkTexture(renderer) {
  await Promise.all([
    document.fonts.load('400 250px "Archivo Black"'),
    document.fonts.load('400 30px "DM Mono"'),
    document.fonts.load('500 30px "DM Mono"'),
  ]);
  await document.fonts.ready;

  const W = 1600;
  const H = 2200;
  const margin = 120;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = '#fff';
  ctx.textBaseline = 'alphabetic';

  // Header
  ctx.font = '400 30px "DM Mono", monospace';
  ctx.letterSpacing = '2px';
  ctx.fillText(`${PRINT.name} / PORTFOLIO 2026`, margin, 150);
  ctx.textAlign = 'right';
  ctx.fillText('SCREEN PRINT / 01', W - margin, 150);
  ctx.textAlign = 'left';
  ctx.letterSpacing = '0px';

  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(margin, 195);
  ctx.lineTo(W - margin, 195);
  ctx.stroke();

  // Halftone field
  halftone(ctx, 1160, 500, 270);

  // Display type
  ctx.fillStyle = '#fff';
  ctx.font = '400 250px "Archivo Black", sans-serif';
  ctx.letterSpacing = '-7px';
  ctx.fillText(PRINT.title[0], 112, 1040);
  ctx.fillText(PRINT.title[1], 112, 1300);
  ctx.letterSpacing = '0px';

  // Subtitle
  ctx.font = '400 32px "DM Mono", monospace';
  ctx.letterSpacing = '1px';
  ctx.fillText(PRINT.subtitle, margin, 1415);
  ctx.font = '400 24px "DM Mono", monospace';
  ctx.fillText(PRINT.note, margin, 1465);
  ctx.letterSpacing = '0px';

  // Bottom rule
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(margin, 1900);
  ctx.lineTo(W - margin, 1900);
  ctx.stroke();

  // Bottom metadata
  ctx.font = '400 26px "DM Mono", monospace';
  ctx.letterSpacing = '1px';
  ctx.fillText(PRINT.ink, margin, 1962);
  ctx.textAlign = 'center';
  ctx.fillText(PRINT.edition, W / 2, 1962);
  ctx.textAlign = 'right';
  ctx.fillText(PRINT.action, W - margin, 1962);
  ctx.textAlign = 'left';
  ctx.letterSpacing = '0px';

  // Barcode
  let x = margin;
  for (let i = 0; i < 52; i += 1) {
    const width = 2 + Math.random() * 6;
    if (Math.random() > 0.34) ctx.fillRect(x, 2020, width, 72);
    x += width + 3;
  }

  // Registration marks
  registrationMark(ctx, 100, 100);
  registrationMark(ctx, W - 100, 100);
  registrationMark(ctx, 100, H - 100);
  registrationMark(ctx, W - 100, H - 100);

  // Ink bar
  ctx.fillStyle = '#fff';
  ctx.fillRect(margin, 2160, W - margin * 2, 10);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.NoColorSpace;
  texture.premultiplyAlpha = false;
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}
