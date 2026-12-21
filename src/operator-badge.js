import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

async function loadLogo() {
  const image = new Image();
  image.decoding = 'async';
  image.src = '/logo-v1-2.svg';
  await image.decode();
  return image;
}

function drawArcText(ctx, text, cx, cy, radius, startAngle, endAngle, options = {}) {
  const { fromBottom = false, font = '500 15px "DM Mono", monospace', fill = 'rgba(244, 238, 227, 0.58)' } = options;
  ctx.save();
  ctx.font = font;
  ctx.fillStyle = fill;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const chars = [...text];
  const angleSpan = endAngle - startAngle;
  const step = angleSpan / Math.max(1, chars.length - 1);
  chars.forEach((char, index) => {
    const angle = startAngle + step * index;
    ctx.save();
    ctx.translate(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
    ctx.rotate(angle + (fromBottom ? Math.PI : Math.PI / 2));
    ctx.fillText(char, 0, 0);
    ctx.restore();
  });
  ctx.restore();
}

function createFaceTexture(renderer, logo) {
  const size = 640;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const bg = ctx.createRadialGradient(250, 210, 30, 320, 320, 420);
  bg.addColorStop(0, '#302d28');
  bg.addColorStop(0.55, '#23201d');
  bg.addColorStop(1, '#181615');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(320, 320, 250, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(211, 117, 32, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(320, 320, 238, 0, Math.PI * 2);
  ctx.stroke();

  const logoSize = 270;
  ctx.drawImage(logo, 320 - logoSize / 2, 320 - logoSize / 2 - 8, logoSize, logoSize);

  drawArcText(ctx, 'JIM MERIOLES', 320, 320, 272, -Math.PI / 2 - 0.55, -Math.PI / 2 + 0.55, {
    font: '500 17px "DM Mono", monospace',
    fill: 'rgba(244, 238, 227, 0.7)',
  });

  ctx.fillStyle = 'rgba(244, 238, 227, 0.5)';
  ctx.font = '500 14px "DM Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('OPERATOR BADGE', 320, 515);
  ctx.fillStyle = 'rgba(224, 138, 56, 0.85)';
  ctx.fillText('EST. 2015', 320, 540);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  texture.needsUpdate = true;
  return texture;
}

export async function mountOperatorBadge(root) {
  const canvas = root?.querySelector('canvas');
  const stage = root?.querySelector('.about-badge__stage');
  if (!root || !canvas || !stage) return;

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reduceMotion = motionQuery.matches;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
  } catch {
    return;
  }

  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  let logo;
  try {
    logo = await loadLogo();
  } catch {
    return;
  }

  try {
    await document.fonts?.load('500 17px "DM Mono"');
  } catch {}

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 30);
  camera.position.set(0, 0, 5.35);
  camera.lookAt(0, 0, 0);

  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const envTarget = pmrem.fromScene(room, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.55;
    room.dispose?.();
    pmrem.dispose();
  } catch {}

  scene.add(new THREE.HemisphereLight(0xfff6e8, 0x1c1610, 1.5));

  const key = new THREE.DirectionalLight(0xfff0dc, 3.2);
  key.position.set(2.8, 3.4, 4.6);
  scene.add(key);

  const warmRim = new THREE.DirectionalLight(0xd37520, 2.1);
  warmRim.position.set(-3.2, 1.3, 2.4);
  scene.add(warmRim);

  const coolFill = new THREE.DirectionalLight(0xbfd6ff, 0.75);
  coolFill.position.set(-2.2, -2.4, 3.2);
  scene.add(coolFill);

  const badge = new THREE.Group();
  scene.add(badge);

  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(1.02, 1.02, 0.24, 80),
    new THREE.MeshStandardMaterial({ color: 0x252320, roughness: 0.32, metalness: 0.86 }),
  );
  body.rotation.x = Math.PI / 2;
  badge.add(body);

  const face = new THREE.Mesh(
    new THREE.CircleGeometry(1, 80),
    new THREE.MeshStandardMaterial({
      map: createFaceTexture(renderer, logo),
      roughness: 0.46,
      metalness: 0.2,
    }),
  );
  face.position.z = 0.124;
  badge.add(face);

  const bezel = new THREE.Mesh(
    new THREE.TorusGeometry(1.045, 0.055, 16, 96),
    new THREE.MeshStandardMaterial({ color: 0x4a453d, roughness: 0.26, metalness: 0.9 }),
  );
  bezel.position.z = 0.075;
  badge.add(bezel);

  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(1.16, 0.012, 10, 96),
    new THREE.MeshStandardMaterial({
      color: 0xd37520,
      emissive: 0xd37520,
      emissiveIntensity: 0.48,
      roughness: 0.4,
      metalness: 0.35,
    }),
  );
  halo.position.z = -0.03;
  badge.add(halo);

  const lampCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.105, 0.105, 0.07, 28),
    new THREE.MeshStandardMaterial({ color: 0x423d36, roughness: 0.28, metalness: 0.88 }),
  );
  lampCollar.rotation.x = Math.PI / 2;
  lampCollar.position.set(0, 1.015, 0.06);
  badge.add(lampCollar);

  const lampMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xd37520,
    emissive: 0xd37520,
    emissiveIntensity: 0.85,
    roughness: 0.16,
    metalness: 0.05,
    clearcoat: 1,
    clearcoatRoughness: 0.12,
  });
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.082, 32, 24), lampMaterial);
  lamp.position.set(0, 1.015, 0.105);
  badge.add(lamp);

  const baseRotation = { x: -0.12, y: -0.26 };
  const pointer = { x: 0, y: 0 };
  const rotation = { x: baseRotation.x, y: baseRotation.y };
  badge.rotation.set(baseRotation.x, baseRotation.y, 0);

  let raf = 0;
  let onScreen = true;
  let started = false;

  function resize() {
    const rect = stage.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    renderer.setPixelRatio(dpr);
    renderer.setSize(rect.width, rect.height, false);
    camera.aspect = rect.width / rect.height;
    camera.updateProjectionMatrix();
    if (reduceMotion || !started) {
      renderer.render(scene, camera);
    }
  }

  function renderStatic() {
    badge.rotation.x = baseRotation.x;
    badge.rotation.y = baseRotation.y;
    badge.position.y = 0;
    lampMaterial.emissiveIntensity = 0.85;
    halo.material.emissiveIntensity = 0.48;
    renderer.render(scene, camera);
  }

  function frame(now) {
    raf = 0;
    if (reduceMotion || !onScreen || document.hidden) return;
    const time = now * 0.001;
    const targetX = baseRotation.x + pointer.y * 0.28 + Math.sin(time * 0.42) * 0.035;
    const targetY = baseRotation.y + pointer.x * 0.4 + Math.sin(time * 0.31) * 0.055;
    rotation.x += (targetX - rotation.x) * 0.075;
    rotation.y += (targetY - rotation.y) * 0.075;
    badge.rotation.x = rotation.x;
    badge.rotation.y = rotation.y;
    badge.position.y = Math.sin(time * 0.7) * 0.032;
    lampMaterial.emissiveIntensity = 0.78 + Math.sin(time * 1.9) * 0.18;
    halo.material.emissiveIntensity = 0.42 + Math.sin(time * 1.3 + 0.8) * 0.12;
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  }

  function start() {
    if (raf || reduceMotion || !onScreen || document.hidden) return;
    raf = requestAnimationFrame(frame);
  }

  function stop() {
    if (!raf) return;
    cancelAnimationFrame(raf);
    raf = 0;
  }

  function sync() {
    if (reduceMotion) {
      stop();
      renderStatic();
      return;
    }
    if (onScreen && !document.hidden) start();
    else stop();
  }

  resize();
  root.classList.add('is-ready');
  started = true;
  renderStatic();
  sync();

  if ('ResizeObserver' in window) {
    const resizeObserver = new ResizeObserver(() => resize());
    resizeObserver.observe(stage);
  } else {
    window.addEventListener('resize', resize);
  }

  if ('IntersectionObserver' in window) {
    const screenObserver = new IntersectionObserver(
      ([entry]) => {
        onScreen = entry.isIntersecting;
        sync();
      },
      { threshold: 0.02 },
    );
    screenObserver.observe(stage);
  }

  window.addEventListener(
    'pointermove',
    (event) => {
      if (reduceMotion || event.pointerType === 'touch') return;
      pointer.x = clamp((event.clientX / window.innerWidth - 0.5) * 2, -1, 1);
      pointer.y = clamp((event.clientY / window.innerHeight - 0.5) * 2, -1, 1);
    },
    { passive: true },
  );

  const resetPointer = () => {
    pointer.x = 0;
    pointer.y = 0;
  };
  window.addEventListener('blur', resetPointer);
  document.documentElement.addEventListener('pointerleave', resetPointer);

  document.addEventListener('visibilitychange', sync);

  motionQuery.addEventListener?.('change', (event) => {
    reduceMotion = event.matches;
    if (reduceMotion) {
      stop();
      renderStatic();
    } else {
      renderStatic();
      sync();
    }
  });
}
