import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import gsap from 'gsap';
import { makeCardTexture, makeDrawerLabelTexture } from './textures.js';

const TAU = Math.PI * 2;
const FRAME_COUNT = 24;
const DRUM_RADIUS = 0.9;
const DRUM_BOTTOM = 1.13;
const DRUM_TOP = 1.98;
const FIGURE_RADIUS = 0.74;
const FIGURE_Y = 1.55;

export function createZoetrope({ woodTexture, plaqueTexture, counter, reels }) {
  const group = new THREE.Group();

  const brass = new THREE.MeshStandardMaterial({
    color: 0xb08d57,
    metalness: 1,
    roughness: 0.28,
    envMapIntensity: 1.25,
  });
  const brassDark = new THREE.MeshStandardMaterial({
    color: 0x7d6138,
    metalness: 0.9,
    roughness: 0.42,
    envMapIntensity: 0.8,
  });
  const brassAged = new THREE.MeshStandardMaterial({
    color: 0x8a6f47,
    metalness: 1,
    roughness: 0.4,
    envMapIntensity: 0.65,
  });
  const steel = new THREE.MeshStandardMaterial({
    color: 0x1b1a18,
    metalness: 0.85,
    roughness: 0.42,
  });
  const wood = new THREE.MeshStandardMaterial({
    map: woodTexture,
    color: 0xffffff,
    roughness: 0.55,
    metalness: 0.04,
  });

  function mesh(geometry, material) {
    const object = new THREE.Mesh(geometry, material);
    object.castShadow = true;
    object.receiveShadow = true;
    return object;
  }

  // Plinth
  const plinth = mesh(new RoundedBoxGeometry(2.4, 0.95, 2.0, 5, 0.05), wood);
  plinth.position.y = 0.475;
  group.add(plinth);

  const topPlate = mesh(new RoundedBoxGeometry(2.5, 0.06, 2.1, 2, 0.02), steel);
  topPlate.position.y = 0.98;
  group.add(topPlate);

  const trim = mesh(new RoundedBoxGeometry(2.44, 0.07, 2.04, 2, 0.02), brassAged);
  trim.position.y = 0.035;
  group.add(trim);

  for (const [x, z] of [
    [-1.05, -0.85],
    [1.05, -0.85],
    [-1.05, 0.85],
    [1.05, 0.85],
  ]) {
    const foot = mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.07, 16), brass);
    foot.position.set(x, 0.035, z);
    group.add(foot);
  }

  // Base ring
  const baseRing = mesh(new THREE.CylinderGeometry(0.95, 0.99, 0.1, 64), brassAged);
  baseRing.position.y = 1.05;
  group.add(baseRing);

  const seat = mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.03, 64), steel);
  seat.position.y = 1.105;
  group.add(seat);

  // Spindle
  const spindle = mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.08, 24), brass);
  spindle.position.y = 1.54;
  group.add(spindle);

  const finial = mesh(new THREE.SphereGeometry(0.055, 24, 24), brass);
  finial.position.y = 2.1;
  group.add(finial);

  // Drum
  const drum = new THREE.Group();
  group.add(drum);

  const ringGeometry = new THREE.TorusGeometry(DRUM_RADIUS, 0.026, 8, 96);
  const topRing = mesh(ringGeometry, brass);
  topRing.rotation.x = Math.PI / 2;
  topRing.position.y = DRUM_TOP;
  drum.add(topRing);

  const bottomRing = topRing.clone();
  bottomRing.position.y = DRUM_BOTTOM;
  drum.add(bottomRing);

  const disc = mesh(new THREE.CircleGeometry(DRUM_RADIUS - 0.02, 64), steel);
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = DRUM_BOTTOM + 0.01;
  drum.add(disc);

  const slatGeometry = new THREE.BoxGeometry(0.16, DRUM_TOP - DRUM_BOTTOM, 0.022);
  for (let i = 0; i < FRAME_COUNT; i += 1) {
    const angle = (i / FRAME_COUNT) * TAU;
    const slat = mesh(slatGeometry, steel);
    slat.position.set(
      Math.sin(angle) * DRUM_RADIUS,
      (DRUM_TOP + DRUM_BOTTOM) / 2,
      Math.cos(angle) * DRUM_RADIUS,
    );
    slat.rotation.y = angle;
    drum.add(slat);
  }

  // Frames
  const figureGeometry = new THREE.PlaneGeometry(0.19, 0.2375);
  const figures = [];

  for (let i = 0; i < FRAME_COUNT; i += 1) {
    const angle = (i / FRAME_COUNT) * TAU;
    const material = new THREE.MeshBasicMaterial({
      map: reels[0].frames[i],
      transparent: true,
      alphaTest: 0.02,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    const figure = new THREE.Mesh(figureGeometry, material);
    figure.position.set(
      Math.sin(angle) * FIGURE_RADIUS,
      FIGURE_Y,
      Math.cos(angle) * FIGURE_RADIUS,
    );
    figure.rotation.y = angle;
    drum.add(figure);
    figures.push(figure);
  }

  const innerLight = new THREE.PointLight(0xffd9a0, 4, 1.8, 2);
  innerLight.position.set(0, 1.66, 0);
  group.add(innerLight);

  // Drawer
  const drawer = new THREE.Group();
  drawer.position.set(0, 0.55, 0.99);
  group.add(drawer);

  const drawerFace = mesh(new RoundedBoxGeometry(1.3, 0.18, 0.06, 2, 0.01), wood);
  drawerFace.position.z = 0.03;
  drawer.add(drawerFace);

  const drawerHandle = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.26, 12), brass);
  drawerHandle.rotation.z = Math.PI / 2;
  drawerHandle.position.set(0, 0, 0.075);
  drawer.add(drawerHandle);

  const drawerLabel = new THREE.Mesh(
    new THREE.PlaneGeometry(0.45, 0.056),
    new THREE.MeshBasicMaterial({
      map: makeDrawerLabelTexture(),
      toneMapped: false,
    }),
  );
  drawerLabel.position.set(0, 0.06, 0.062);
  drawer.add(drawerLabel);

  const drawerBox = mesh(new THREE.BoxGeometry(1.2, 0.14, 0.6), steel);
  drawerBox.position.set(0, 0, -0.28);
  drawer.add(drawerBox);

  const cardMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.9,
    metalness: 0,
    side: THREE.DoubleSide,
  });
  const card = mesh(new THREE.PlaneGeometry(0.86, 0.54), cardMaterial);
  card.position.set(0, 0.09, -0.1);
  card.rotation.x = -Math.PI / 2;
  card.visible = false;
  drawer.add(card);

  let cardTexture = null;

  // Plaque and counter
  const plaque = mesh(
    new THREE.PlaneGeometry(0.8, 0.156),
    new THREE.MeshStandardMaterial({
      map: plaqueTexture,
      metalness: 0.4,
      roughness: 0.45,
    }),
  );
  plaque.position.set(0.55, 0.8, 1.003);
  plaque.castShadow = false;
  group.add(plaque);

  const counterFrame = mesh(new RoundedBoxGeometry(0.34, 0.18, 0.02, 2, 0.005), brass);
  counterFrame.position.set(-0.55, 0.8, 1.0);
  group.add(counterFrame);

  const counterPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.3, 0.15),
    new THREE.MeshBasicMaterial({ map: counter.texture, toneMapped: false }),
  );
  counterPlane.position.set(-0.55, 0.8, 1.012);
  counterPlane.castShadow = false;
  group.add(counterPlane);

  // Reel lever
  const lever = new THREE.Group();
  lever.position.set(-0.95, 0.78, 1.02);
  lever.rotation.z = -0.5;
  group.add(lever);

  const leverBase = mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.05, 16), brass);
  leverBase.rotation.x = Math.PI / 2;
  lever.add(leverBase);

  const leverArm = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 8), brass);
  leverArm.position.y = 0.11;
  lever.add(leverArm);

  const leverKnob = mesh(new THREE.SphereGeometry(0.038, 16, 16), brass);
  leverKnob.position.y = 0.23;
  lever.add(leverKnob);

  let reelIndex = 0;
  let frameIndex = 0;

  function setReel(index) {
    reelIndex = ((index % reels.length) + reels.length) % reels.length;
    const reel = reels[reelIndex];

    figures.forEach((figure, i) => {
      figure.material.map = reel.frames[i];
      figure.material.opacity = 0;
      figure.material.needsUpdate = true;
    });

    gsap.to(
      figures.map((figure) => figure.material),
      {
        opacity: 1,
        duration: 0.4,
        ease: 'power2.out',
      },
    );

    gsap.to(lever.rotation, {
      z: [-0.5, 0, 0.5][reelIndex],
      duration: 0.5,
      ease: 'back.out(2)',
    });
  }

  function setFrame(index) {
    const next = ((index % FRAME_COUNT) + FRAME_COUNT) % FRAME_COUNT;
    if (next === frameIndex) return;
    frameIndex = next;
    counter.draw(frameIndex + 1);
  }

  function getCard(index = frameIndex) {
    const reel = reels[reelIndex];
    return reel.cardFor ? reel.cardFor(index) : reel.card;
  }

  function openDrawer(cardData, frame) {
    if (cardTexture) cardTexture.dispose();
    cardTexture = makeCardTexture(cardData, frame + 1);
    cardMaterial.map = cardTexture;
    cardMaterial.needsUpdate = true;
    card.visible = true;

    gsap.to(drawer.position, { z: 1.44, duration: 0.6, ease: 'power3.out' });
    gsap.to(card.position, { y: 0.22, z: 0.08, duration: 0.6, ease: 'power3.out' });
    gsap.to(card.rotation, { x: -1.2, duration: 0.6, ease: 'power3.out' });
  }

  function closeDrawer() {
    gsap.to(drawer.position, {
      z: 0.99,
      duration: 0.5,
      ease: 'power3.inOut',
      onComplete: () => {
        card.visible = false;
      },
    });
    gsap.to(card.position, { y: 0.09, z: -0.1, duration: 0.5, ease: 'power3.inOut' });
    gsap.to(card.rotation, { x: -Math.PI / 2, duration: 0.5, ease: 'power3.inOut' });
  }

  function getState() {
    return { reelIndex, frameIndex };
  }

  return {
    group,
    drum,
    lever,
    figures,
    setReel,
    setFrame,
    getCard,
    openDrawer,
    closeDrawer,
    getState,
  };
}
