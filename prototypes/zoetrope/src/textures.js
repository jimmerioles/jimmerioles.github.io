import * as THREE from 'three';

function canvas2d(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return { canvas, ctx: canvas.getContext('2d') };
}

function seeded(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function cross(ctx, x, y) {
  ctx.beginPath();
  ctx.moveTo(x - 5, y);
  ctx.lineTo(x + 5, y);
  ctx.moveTo(x, y - 5);
  ctx.lineTo(x, y + 5);
  ctx.stroke();
}

function wrapLines(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';

  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }

  if (line) lines.push(line);
  return lines;
}

function makeTexture(canvas, { repeat = null } = {}) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  if (repeat) {
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeat[0], repeat[1]);
  }
  return texture;
}

export function makeWoodTexture() {
  const { canvas, ctx } = canvas2d(512, 512);
  ctx.fillStyle = '#3a2a1e';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 170; i += 1) {
    const y0 = Math.random() * 512;
    const alpha = 0.06 + Math.random() * 0.22;
    const r = 18 + Math.random() * 42;
    const g = 10 + Math.random() * 26;
    const b = 5 + Math.random() * 14;
    ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
    ctx.lineWidth = 0.5 + Math.random() * 2.6;
    ctx.beginPath();

    for (let x = 0; x <= 512; x += 16) {
      const y =
        y0 +
        Math.sin(x * 0.018 + i * 1.7) * 4 +
        Math.sin(x * 0.006 + i * 0.9) * 8;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }

    ctx.stroke();
  }

  for (let k = 0; k < 3; k += 1) {
    const cx = 80 + Math.random() * 352;
    const cy = 80 + Math.random() * 352;
    for (let r = 4; r < 28; r += 4) {
      ctx.strokeStyle = `rgba(16, 10, 5, ${0.18 - r * 0.005})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, r * 1.7, r, 0.2, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  return makeTexture(canvas, { repeat: [1.4, 1.4] });
}

export function makeFloorTexture() {
  const { canvas, ctx } = canvas2d(1024, 1024);
  const gradient = ctx.createRadialGradient(512, 512, 20, 512, 512, 520);
  gradient.addColorStop(0, '#5a4632');
  gradient.addColorStop(0.18, '#3b2e22');
  gradient.addColorStop(0.45, '#1a1510');
  gradient.addColorStop(0.75, '#0d0b09');
  gradient.addColorStop(1, '#0d0b09');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1024, 1024);

  for (let i = 0; i < 2600; i += 1) {
    ctx.fillStyle = `rgba(255, 230, 190, ${Math.random() * 0.02})`;
    ctx.fillRect(Math.random() * 1024, Math.random() * 1024, 1, 1);
  }

  return makeTexture(canvas);
}

export function makePlaqueTexture() {
  const { canvas, ctx } = canvas2d(512, 100);
  ctx.fillStyle = '#171310';
  ctx.fillRect(0, 0, 512, 100);
  ctx.strokeStyle = '#b08d57';
  ctx.lineWidth = 2;
  ctx.strokeRect(6, 6, 500, 88);

  ctx.fillStyle = '#d9b77a';
  ctx.font = '500 26px "DM Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('THE ZOETROPE', 256, 40);

  ctx.fillStyle = '#8c7350';
  ctx.font = '400 12px "DM Mono", monospace';
  ctx.fillText('EDITION 01 / 24 FRAMES', 256, 70);

  return makeTexture(canvas);
}

export function makeDrawerLabelTexture() {
  const { canvas, ctx } = canvas2d(512, 64);
  ctx.fillStyle = '#171310';
  ctx.fillRect(0, 0, 512, 64);
  ctx.strokeStyle = '#b08d57';
  ctx.lineWidth = 2;
  ctx.strokeRect(4, 4, 504, 56);

  ctx.fillStyle = '#d9b77a';
  ctx.font = '500 18px "DM Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('THE INDEX', 256, 26);

  ctx.fillStyle = '#8c7350';
  ctx.font = '400 10px "DM Mono", monospace';
  ctx.fillText('DRAW A CARD', 256, 46);

  return makeTexture(canvas);
}

export function makeDustTexture() {
  const { canvas, ctx } = canvas2d(64, 64);
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(255, 235, 200, 1)');
  gradient.addColorStop(0.3, 'rgba(255, 220, 170, 0.55)');
  gradient.addColorStop(1, 'rgba(255, 220, 170, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

export function makeCounter() {
  const { canvas, ctx } = canvas2d(128, 64);
  const texture = makeTexture(canvas);

  function draw(value) {
    ctx.clearRect(0, 0, 128, 64);
    ctx.fillStyle = '#0b0907';
    ctx.fillRect(0, 0, 128, 64);
    ctx.strokeStyle = 'rgba(176, 141, 87, 0.5)';
    ctx.lineWidth = 2;
    ctx.strokeRect(3, 3, 122, 58);
    ctx.fillStyle = '#d9b77a';
    ctx.font = '500 34px "DM Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(value).padStart(2, '0'), 64, 34);
    texture.needsUpdate = true;
  }

  draw(1);
  return { canvas, texture, draw };
}

export function makeCardTexture(project, frame) {
  const { canvas, ctx } = canvas2d(512, 320);
  ctx.fillStyle = '#efe6d2';
  ctx.fillRect(0, 0, 512, 320);

  ctx.strokeStyle = '#171512';
  ctx.lineWidth = 2;
  ctx.strokeRect(14, 14, 484, 292);

  ctx.fillStyle = '#171512';
  ctx.font = '500 12px "DM Mono", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('THE ZOETROPE', 30, 42);
  ctx.textAlign = 'right';
  ctx.fillText(project.year, 482, 42);

  ctx.strokeStyle = 'rgba(23, 21, 18, 0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(30, 54);
  ctx.lineTo(482, 54);
  ctx.stroke();

  ctx.fillStyle = '#171512';
  ctx.font = '600 44px "Bodoni Moda", Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(project.title, 30, 132);

  ctx.font = '400 13px "DM Mono", monospace';
  ctx.fillStyle = 'rgba(23, 21, 18, 0.6)';
  ctx.fillText(project.discipline.toUpperCase(), 30, 158);

  ctx.font = '400 14px "Inter", sans-serif';
  ctx.fillStyle = 'rgba(23, 21, 18, 0.78)';
  const lines = wrapLines(ctx, project.blurb, 300);
  let y = 196;
  for (const line of lines.slice(0, 4)) {
    ctx.fillText(line, 30, y);
    y += 20;
  }

  ctx.strokeStyle = '#8e2f26';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(420, 236, 40, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#8e2f26';
  ctx.font = '500 10px "DM Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('SELECTED', 420, 232);
  ctx.fillText('2026', 420, 248);

  ctx.fillStyle = '#8c8171';
  ctx.font = '400 10px "DM Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`FRAME ${String(frame).padStart(2, '0')} / 24`, 30, 286);

  return makeTexture(canvas);
}

export function makeRunnerFrame(index, count) {
  const { canvas, ctx } = canvas2d(256, 320);
  ctx.scale(0.5, 0.5);
  const phase = (index / count) * Math.PI * 2;

  ctx.save();
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = '#000000';
  ctx.beginPath();
  ctx.ellipse(256, 580, 92, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = 'rgba(176, 141, 87, 0.28)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(256, 470, 150 + Math.sin(phase) * 6, -0.15, Math.PI + 0.15);
  ctx.stroke();

  const bob = Math.sin(phase * 2) * 8;
  const lean = Math.sin(phase) * 8;
  const hip = { x: 256, y: 410 + bob };
  const neck = { x: 256 + lean, y: 292 + bob };
  const head = { x: neck.x + Math.sin(phase) * 4, y: neck.y - 40 };
  const shoulderL = { x: neck.x - 24, y: neck.y + 14 };
  const shoulderR = { x: neck.x + 24, y: neck.y + 14 };

  function leg(offset) {
    const a = 0.72 * Math.sin(phase + offset);
    const knee = {
      x: hip.x + Math.sin(a) * 78,
      y: hip.y + Math.cos(a) * 78,
    };
    const bend = 0.85 + 0.65 * Math.max(0, Math.sin(phase + offset + 0.9));
    const b = a - bend;
    const ankle = {
      x: knee.x + Math.sin(b) * 74,
      y: knee.y + Math.cos(b) * 74,
    };
    const toe = {
      x: ankle.x + Math.sin(b + 1.1) * 28,
      y: ankle.y + Math.cos(b + 1.1) * 10,
    };
    return { knee, ankle, toe };
  }

  function arm(offset) {
    const a = -0.85 * Math.sin(phase + offset);
    const elbow = {
      x: neck.x + Math.sin(a) * 56,
      y: neck.y + 14 + Math.cos(a) * 56,
    };
    const b = a + 1 + 0.3 * Math.sin(phase + offset);
    const hand = {
      x: elbow.x + Math.sin(b) * 54,
      y: elbow.y + Math.cos(b) * 54,
    };
    return { elbow, hand };
  }

  const legFront = leg(0);
  const legBack = leg(Math.PI);
  const armFront = arm(Math.PI);
  const armBack = arm(0);

  function limb(points, color, width) {
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i += 1) {
      ctx.lineTo(points[i].x, points[i].y);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  }

  function joint(point, radius, color) {
    ctx.beginPath();
    ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }

  limb([hip, legBack.knee, legBack.ankle, legBack.toe], '#8f7350', 22);
  limb([shoulderL, armBack.elbow, armBack.hand], '#8f7350', 18);

  limb([hip, neck], '#c9ad7f', 38);
  limb([shoulderL, shoulderR], '#c9ad7f', 24);

  limb([hip, legFront.knee, legFront.ankle, legFront.toe], '#efe3c8', 24);
  limb([shoulderR, armFront.elbow, armFront.hand], '#efe3c8', 20);

  joint(hip, 18, '#c9ad7f');
  joint(neck, 16, '#c9ad7f');
  joint(legFront.knee, 11, '#efe3c8');
  joint(legFront.ankle, 8, '#efe3c8');
  joint(armFront.elbow, 9, '#efe3c8');
  joint(armFront.hand, 8, '#efe3c8');

  ctx.beginPath();
  ctx.arc(head.x, head.y, 27, 0, Math.PI * 2);
  ctx.fillStyle = '#efe3c8';
  ctx.fill();

  ctx.save();
  ctx.globalAlpha = 0.35;
  limb([hip, legFront.knee, legFront.ankle], '#fff8e8', 5);
  ctx.restore();

  ctx.fillStyle = 'rgba(176, 141, 87, 0.6)';
  ctx.font = '500 11px "DM Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('THE RUNNER / 24', 256, 620);

  return makeTexture(canvas);
}

export function makeWorkFrame(index, count, project, variant) {
  const { canvas, ctx } = canvas2d(256, 320);
  ctx.scale(0.5, 0.5);
  ctx.fillStyle = '#efe6d2';
  ctx.fillRect(0, 0, 512, 640);

  for (let i = 0; i < 600; i += 1) {
    ctx.fillStyle = `rgba(23, 21, 18, ${Math.random() * 0.025})`;
    ctx.fillRect(Math.random() * 512, Math.random() * 640, 1, 1);
  }

  ctx.strokeStyle = '#171512';
  ctx.lineWidth = 3;
  ctx.strokeRect(22, 22, 468, 596);

  ctx.fillStyle = '#171512';
  ctx.font = '500 15px "DM Mono", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(`NO. ${project.no}`, 42, 58);
  ctx.textAlign = 'right';
  ctx.fillText(project.year, 470, 58);

  ctx.strokeStyle = 'rgba(23, 21, 18, 0.3)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(42, 74);
  ctx.lineTo(470, 74);
  ctx.stroke();

  const shift = (variant % 4) * 12;
  ctx.fillStyle = project.accent;
  const mode = variant % 3;

  if (mode === 0) {
    ctx.beginPath();
    ctx.arc(330, 210 + shift, 92, 0, Math.PI * 2);
    ctx.fill();
  } else if (mode === 1) {
    ctx.fillRect(120, 150 + shift, 280, 110);
  } else {
    ctx.beginPath();
    ctx.moveTo(120, 270 + shift);
    ctx.lineTo(300, 140 + shift);
    ctx.lineTo(410, 270 + shift);
    ctx.closePath();
    ctx.fill();
  }

  ctx.save();
  ctx.globalAlpha = 0.1;
  ctx.fillStyle = '#171512';
  ctx.font = '600 260px "Bodoni Moda", Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(project.no, 28, 480);
  ctx.restore();

  ctx.fillStyle = '#171512';
  ctx.font = '600 62px "Bodoni Moda", Georgia, serif';
  ctx.textAlign = 'left';
  const lines = wrapLines(ctx, project.title, 430);
  let titleY = 360;
  for (const line of lines) {
    ctx.fillText(line, 42, titleY);
    titleY += 64;
  }

  ctx.font = '400 15px "DM Mono", monospace';
  ctx.fillText(project.discipline.toUpperCase(), 42, 520);

  ctx.font = '400 11px "DM Mono", monospace';
  ctx.fillStyle = 'rgba(23, 21, 18, 0.55)';
  ctx.fillText(project.tags.join(' / ').toUpperCase(), 42, 548);

  ctx.strokeStyle = 'rgba(23, 21, 18, 0.5)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(42, 570);
  ctx.lineTo(470, 570);
  ctx.stroke();
  cross(ctx, 42, 592);
  cross(ctx, 470, 592);

  return makeTexture(canvas);
}

export function makeWordFrame(index, count) {
  const { canvas, ctx } = canvas2d(256, 320);
  ctx.scale(0.5, 0.5);
  const word = 'WORK';
  const progress = Math.min(1, index / (count * 0.55));
  const ease = 1 - (1 - progress) ** 3;

  ctx.font = '600 120px "Bodoni Moda", Georgia, serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  const widths = [...word].map((letter) => ctx.measureText(letter).width);
  const total = widths.reduce((a, b) => a + b, 0);
  let x = (512 - total) / 2;

  [...word].forEach((letter, i) => {
    const finalX = x + widths[i] / 2;
    x += widths[i];

    const r1 = seeded(i * 3 + 1);
    const r2 = seeded(i * 7 + 2);
    const r3 = seeded(i * 11 + 3);

    const startX = finalX + (r1 * 2 - 1) * 190;
    const startY = 330 + (r2 * 2 - 1) * 170;
    const startRot = (r3 * 2 - 1) * 0.9;

    const px = lerp(startX, finalX, ease);
    const py = lerp(startY, 330 + Math.sin(index * 0.4 + i) * 2, ease);
    const rot = lerp(startRot, 0, ease);

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(rot);
    ctx.fillStyle = '#efe3c8';
    ctx.fillText(letter, -widths[i] / 2, 0);
    ctx.restore();
  });

  ctx.globalAlpha = Math.max(0, (progress - 0.5) * 2);
  ctx.fillStyle = '#b08d57';
  ctx.font = '400 14px "DM Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('SELECTED WORK / 2026', 256, 438);
  ctx.globalAlpha = 1;

  ctx.strokeStyle = 'rgba(176, 141, 87, 0.4)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(156, 412);
  ctx.lineTo(356, 412);
  ctx.stroke();

  return makeTexture(canvas);
}
