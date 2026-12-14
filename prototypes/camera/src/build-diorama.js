import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { makeBackdropTexture, makePosterTexture } from './materials.js';

function makeContactShadowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(128, 128, 8, 128, 128, 128);
  gradient.addColorStop(0, 'rgba(0,0,0,0.85)');
  gradient.addColorStop(0.42, 'rgba(0,0,0,0.45)');
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(canvas);
}

function archGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(-0.55, 0);
  shape.lineTo(-0.55, 0.8);
  shape.absarc(0, 0.8, 0.55, Math.PI, 0, true);
  shape.lineTo(0.55, 0);
  shape.closePath();

  const hole = new THREE.Path();
  hole.moveTo(-0.32, 0);
  hole.lineTo(-0.32, 0.75);
  hole.absarc(0, 0.75, 0.32, Math.PI, 0, true);
  hole.lineTo(0.32, 0);
  hole.closePath();
  shape.holes.push(hole);

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.28,
    bevelEnabled: true,
    bevelSize: 0.012,
    bevelThickness: 0.012,
    bevelSegments: 3,
    curveSegments: 32,
  });
  geometry.center();
  return geometry;
}

export function buildDiorama(materials) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x100c09, 0.045);

  const backdrop = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 10),
    new THREE.MeshBasicMaterial({
      map: makeBackdropTexture(),
      toneMapped: true,
      depthWrite: false,
    }),
  );
  backdrop.position.set(0, 2.1, -4.4);
  scene.add(backdrop);

  const table = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 14),
    materials.table,
  );
  table.rotation.x = -Math.PI / 2;
  table.position.set(0, -1.5, -0.4);
  table.receiveShadow = true;
  scene.add(table);

  // The contact shadow under the camera model. It lives in the background
  // scene so the sharp foreground camera can sit on top of it.
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 2.4),
    new THREE.MeshBasicMaterial({
      map: makeContactShadowTexture(),
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.set(1.25, -1.49, 0.82);
  scene.add(contactShadow);

  // Still life
  const arch = new THREE.Mesh(archGeometry(), materials.plaster);
  arch.position.set(-1.62, -0.79, 0.32);
  arch.rotation.y = -0.42;
  arch.scale.setScalar(0.95);
  arch.castShadow = true;
  arch.receiveShadow = true;
  scene.add(arch);

  const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.35, 64, 64),
    materials.steel,
  );
  sphere.position.set(-0.66, -0.99, 0.58);
  sphere.castShadow = true;
  scene.add(sphere);

  const spherePlinth = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.25, 0.16, 48),
    materials.plaster,
  );
  spherePlinth.position.set(-0.66, -1.42, 0.58);
  spherePlinth.castShadow = true;
  spherePlinth.receiveShadow = true;
  scene.add(spherePlinth);

  const cube = new THREE.Mesh(
    new RoundedBoxGeometry(0.46, 0.46, 0.46, 4, 0.035),
    materials.terracotta,
  );
  cube.position.set(-0.98, -1.27, 1.18);
  cube.rotation.y = 0.42;
  cube.castShadow = true;
  cube.receiveShadow = true;
  scene.add(cube);

  const glassBlock = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.36, 0.28),
    materials.glassBlock,
  );
  glassBlock.position.set(-0.28, -1.32, 0.94);
  glassBlock.rotation.y = 0.2;
  scene.add(glassBlock);

  const posterTexture = makePosterTexture();
  const poster = new THREE.Mesh(
    new THREE.PlaneGeometry(0.56, 0.77),
    new THREE.MeshStandardMaterial({
      map: posterTexture,
      roughness: 0.88,
      metalness: 0,
      envMapIntensity: 0.35,
    }),
  );
  poster.position.set(-1.42, -1.105, 1.3);
  poster.rotation.set(-0.12, -0.18, 0.015);
  poster.castShadow = true;
  scene.add(poster);

  const posterBack = new THREE.Mesh(
    new THREE.BoxGeometry(0.57, 0.78, 0.012),
    materials.ivory,
  );
  posterBack.position.set(-1.42, -1.108, 1.288);
  posterBack.rotation.set(-0.12, -0.18, 0.015);
  posterBack.castShadow = true;
  scene.add(posterBack);

  const redBall = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 32, 32),
    materials.red,
  );
  redBall.position.set(-0.48, -1.425, 1.4);
  redBall.castShadow = true;
  scene.add(redBall);

  const brassRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.13, 0.07, 40),
    materials.brass,
  );
  brassRing.position.set(-1.82, -1.46, 1.05);
  brassRing.castShadow = true;
  scene.add(brassRing);

  const smallVase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.1, 0.5, 32),
    materials.plaster,
  );
  smallVase.position.set(-0.2, -1.25, 0.12);
  smallVase.castShadow = true;
  scene.add(smallVase);

  // Dust in the light
  const dustCount = 220;
  const dustPositions = new Float32Array(dustCount * 3);
  const dustSpeed = new Float32Array(dustCount);
  for (let i = 0; i < dustCount; i += 1) {
    dustPositions[i * 3] = -3.4 + Math.random() * 4.4;
    dustPositions[i * 3 + 1] = -1.4 + Math.random() * 3.6;
    dustPositions[i * 3 + 2] = -2.2 + Math.random() * 3.8;
    dustSpeed[i] = 0.02 + Math.random() * 0.05;
  }

  const dustGeometry = new THREE.BufferGeometry();
  dustGeometry.setAttribute(
    'position',
    new THREE.BufferAttribute(dustPositions, 3),
  );
  const dust = new THREE.Points(
    dustGeometry,
    new THREE.PointsMaterial({
      color: 0xffd7a4,
      size: 0.013,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    }),
  );
  scene.add(dust);

  // Lights
  const key = new THREE.SpotLight(0xffd0a0, 340, 22, 0.52, 0.9, 1.7);
  key.position.set(-3.8, 5.4, 3.1);
  key.target.position.set(-1.15, -1.1, 0.7);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 16;
  key.shadow.bias = -0.0007;
  key.shadow.radius = 4;
  scene.add(key);
  scene.add(key.target);

  const fill = new THREE.PointLight(0x8ea8ff, 26, 14, 2);
  fill.position.set(3.2, 1.4, -1.2);
  scene.add(fill);

  const rim = new THREE.PointLight(0xff8a5c, 34, 12, 2);
  rim.position.set(-3.4, 0.5, -2.4);
  scene.add(rim);

  const ambient = new THREE.AmbientLight(0xffffff, 0.16);
  scene.add(ambient);

  function update(delta) {
    const positions = dustGeometry.attributes.position.array;
    for (let i = 0; i < dustCount; i += 1) {
      positions[i * 3 + 1] += dustSpeed[i] * delta;
      if (positions[i * 3 + 1] > 2.4) {
        positions[i * 3 + 1] = -1.45;
      }
    }
    dustGeometry.attributes.position.needsUpdate = true;
  }

  return { scene, update, contactShadow };
}
