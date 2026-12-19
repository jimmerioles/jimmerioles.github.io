import * as THREE from 'three';
import gsap from 'gsap';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { createMachine } from './machine.js';
import { createPrize } from './prizes.js';
import { PrizePhysics } from './physics.js';
import { makeNoiseTexture, makeShadowTexture } from './textures.js';
import { projects, totalProjects } from './projects.js';
import { createStats } from './stats.js';
import './style.css';
import './theme.js';

RectAreaLightUniformsLib.init();

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const damp = (current, target, lambda, dt) => THREE.MathUtils.lerp(
  current,
  target,
  1 - Math.exp(-lambda * dt),
);

const stage = document.getElementById('stage');
const heroCopy = document.querySelector('.hero__copy');
const controls = document.querySelector('.controls');
const masthead = document.querySelector('.masthead');
const nav = document.querySelector('.nav');
const dragSurface = document.getElementById('drag-surface');
const dropButton = document.getElementById('drop-button');
const counterValue = document.getElementById('counter-value');
const counterDots = document.getElementById('counter-dots');
const prizeDialog = document.getElementById('prize-dialog');
const prizeCard = prizeDialog.querySelector('.prize-card');
const prizePoster = document.getElementById('prize-poster');
const prizeVideo = document.getElementById('prize-video');
const prizePlay = document.getElementById('prize-play');
const prizeNumber = document.getElementById('prize-number');
const prizeTitle = document.getElementById('prize-title');
const prizeBlurb = document.getElementById('prize-blurb');
const prizeSwatch = document.getElementById('prize-swatch');
const prizeTags = document.getElementById('prize-tags');
const prizeLinks = document.getElementById('prize-links');
const prizeClose = document.getElementById('prize-close');
const prizeAgain = document.getElementById('prize-again');

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarsePointer = window.matchMedia('(pointer: coarse)').matches;

// -----------------------------------------------------------------------------
// Renderer, scene, camera
// -----------------------------------------------------------------------------

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  alpha: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setClearColor(0x000000, 0);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
stage.appendChild(renderer.domElement);

const stats = createStats({ renderer });

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(
  27,
  window.innerWidth / window.innerHeight,
  0.1,
  40,
);
const cameraGoal = {
  x: 2.9,
  y: 2.55,
  z: 5.9,
  tx: 0.1,
  ty: 1.2,
  tz: 0,
};
camera.position.set(cameraGoal.x, cameraGoal.y, cameraGoal.z);
camera.lookAt(cameraGoal.tx, cameraGoal.ty, cameraGoal.tz);

const pmrem = new THREE.PMREMGenerator(renderer);
const environment = new RoomEnvironment();
const environmentMap = pmrem.fromScene(environment, 0.04).texture;
scene.environment = environmentMap;
scene.environmentIntensity = 0.62;
environment.dispose?.();
pmrem.dispose();

const hemisphere = new THREE.HemisphereLight(0xf7faff, 0xb8bcc0, 0.5);
scene.add(hemisphere);

const key = new THREE.DirectionalLight(0xffffff, 2.25);
key.position.set(3.6, 6.2, 4.6);
key.target.position.set(0.55, 1, 0);
scene.add(key, key.target);

const fill = new THREE.DirectionalLight(0xeaf2ff, 0.65);
fill.position.set(-4.5, 3.2, 3.4);
scene.add(fill);

const rim = new THREE.DirectionalLight(0xffffff, 1.0);
rim.position.set(0, 3.8, -4.5);
scene.add(rim);

const noiseTexture = makeNoiseTexture();
const shadowTexture = makeShadowTexture();

const machine = createMachine({ noiseTexture });
machine.group.position.set(0.55, 0, 0);
scene.add(machine.group);

// Soft studio contact shadow. The machine is lit by the key, fill, and rim,
// while its interior spotlight handles real shadows inside the case.
const contactShadow = new THREE.Mesh(
  new THREE.PlaneGeometry(2.7, 1.95),
  new THREE.MeshBasicMaterial({
    map: shadowTexture,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  }),
);
contactShadow.rotation.x = -Math.PI / 2;
contactShadow.position.set(0.55, 0.003, 0);
scene.add(contactShadow);

// -----------------------------------------------------------------------------
// Prizes and physics
// -----------------------------------------------------------------------------

const physics = new PrizePhysics({
  minX: -0.52,
  maxX: 0.52,
  minZ: -0.31,
  maxZ: 0.31,
  floor: 0.94,
});

const prizeEntries = projects.map((project, index) => {
  const prize = createPrize(project, { noiseTexture });
  // Golden-angle spiral spreads the pile evenly as the roster grows.
  const angle = index * 2.399963229728653;
  const radius = 0.06 + Math.sqrt(index) * 0.06;
  const home = new THREE.Vector3(
    Math.cos(angle) * radius,
    1.24 + index * (0.44 / Math.max(1, totalProjects - 1)),
    Math.sin(angle) * radius * 0.58,
  );
  const homeQuat = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(
      (Math.random() - 0.5) * 0.5,
      (Math.random() - 0.5) * 2,
      (Math.random() - 0.5) * 0.5,
    ),
  );

  prize.group.position.copy(home);
  prize.group.quaternion.copy(homeQuat);
  machine.group.add(prize.group);

  const body = {
    id: project.id,
    project,
    mesh: prize.group,
    radius: prize.radius,
    pos: home.clone(),
    home: home.clone(),
    homeQuat: homeQuat.clone(),
    quat: homeQuat.clone(),
    vel: new THREE.Vector3(),
    angVel: new THREE.Vector3(
      (Math.random() - 0.5) * 0.6,
      (Math.random() - 0.5) * 0.6,
      (Math.random() - 0.5) * 0.6,
    ),
    held: false,
    removed: false,
    asleep: false,
    sleepTimer: 0,
  };

  physics.add(body);
  return { prize, body };
});

// A tiny interior reflection probe. A perfect metallic sphere cannot show
// movement from its own rotation, so the reflective prizes sample the actual
// claw, gantry, and light strip instead of the static room environment.
const reflectionTarget = new THREE.WebGLCubeRenderTarget(coarsePointer ? 128 : 256, {
  type: THREE.HalfFloatType,
  generateMipmaps: true,
  minFilter: THREE.LinearMipmapLinearFilter,
});
const reflectionCamera = new THREE.CubeCamera(0.05, 5, reflectionTarget);
reflectionCamera.position.set(0, 1.45, 0.18);
machine.group.add(reflectionCamera);

for (const { prize } of prizeEntries) {
  prize.group.traverse((child) => {
    if (!child.isMesh || !child.material) return;
    const materials = Array.isArray(child.material) ? child.material : [child.material];
    for (const material of materials) {
      if (!material || (!material.isMeshStandardMaterial && !material.isMeshPhysicalMaterial)) {
        continue;
      }
      if (material.metalness < 0.2 && !material.transmission) continue;
      material.envMap = reflectionTarget.texture;
      material.envMapIntensity = Math.max(material.envMapIntensity ?? 0, 1.2);
      material.needsUpdate = true;
    }
  });
}

// Capture the studio room once so chrome prizes keep some contrast even when
// the case is very brightly lit.
const reflectionRoom = new RoomEnvironment();
const reflectionBackgroundTarget = new THREE.WebGLCubeRenderTarget(256);
const reflectionBackgroundCamera = new THREE.CubeCamera(
  0.1,
  100,
  reflectionBackgroundTarget,
);
reflectionBackgroundCamera.update(renderer, reflectionRoom);
reflectionRoom.dispose?.();
const reflectionBackground = reflectionBackgroundTarget.texture;

let reflectionDirty = true;
let lastReflectionAt = 0;
const reflectionInterval = coarsePointer ? 180 : 90;

function updateReflections(now) {
  if (!reflectionDirty || now - lastReflectionAt < reflectionInterval) return;

  reflectionDirty = false;
  lastReflectionAt = now;

  const previousBackground = scene.background;
  const shadowAutoUpdate = renderer.shadowMap.autoUpdate;
  const glassPanels = machine.parts.glassPanels ?? [];

  scene.background = reflectionBackground;
  renderer.shadowMap.autoUpdate = false;
  for (const panel of glassPanels) panel.visible = false;

  machine.group.updateMatrixWorld(true);
  reflectionCamera.update(renderer, scene);

  for (const panel of glassPanels) panel.visible = true;
  renderer.shadowMap.autoUpdate = shadowAutoUpdate;
  scene.background = previousBackground;
}

// Soft floor shadows under the pile. Unlike the old halo, these stay flat on
// the floor and never rotate with the prize.
const prizeShadowGeometry = new THREE.PlaneGeometry(0.42, 0.42);
const prizeShadows = prizeEntries.map(({ body }) => {
  const material = new THREE.MeshBasicMaterial({
    map: shadowTexture,
    color: 0x000000,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    toneMapped: false,
  });
  const mesh = new THREE.Mesh(prizeShadowGeometry, material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(body.pos.x, 0.947, body.pos.z);
  mesh.renderOrder = 2;
  machine.group.add(mesh);
  return mesh;
});

// -----------------------------------------------------------------------------
// Claw state
// -----------------------------------------------------------------------------

const REST_CABLE = 0.22;
const claw = { x: 0.38, z: -0.22, cable: REST_CABLE, open: 1 };
const reflectionClaw = { x: claw.x, z: claw.z, cable: claw.cable, open: claw.open };
let targetX = 0;
let targetZ = 0;
let state = 'intro';
let clawSettled = true;
let heldBody = null;
const collected = new Set();
const pointer = new THREE.Vector2();
const gantryY = 1.7;
const grip = new THREE.Vector3();
const heldOffset = new THREE.Vector3();
const heldQuat = new THREE.Quaternion().setFromEuler(
  new THREE.Euler(0.08, 0.5, -0.08),
);
const heldTargetPrev = new THREE.Vector3();
const heldTargetVel = new THREE.Vector3();
const heldTargetVelInstant = new THREE.Vector3();
const heldDrift = new THREE.Vector3();
const heldAccel = new THREE.Vector3();
const HELD_SPRING = 260;
const HELD_DAMPING = 28;
const HELD_MAX_DRIFT = 0.028;

machine.setClaw(claw.x, claw.z);
machine.setCable(claw.cable);
machine.setProngs(claw.open);

// -----------------------------------------------------------------------------
// UI
// -----------------------------------------------------------------------------

function renderDots() {
  for (let i = 0; i < totalProjects; i += 1) {
    const dot = document.createElement('span');
    dot.className = 'counter__dot';
    counterDots.appendChild(dot);
  }
}

function updateCounter() {
  counterValue.textContent = String(collected.size).padStart(2, '0');
  [...counterDots.children].forEach((dot, index) => {
    dot.classList.toggle('is-filled', collected.has(projects[index].id));
  });
  machine.setDisplay(collected.size);

  if (collected.size === totalProjects) {
    dropButton.disabled = false;
    dropButton.querySelector('.drop-button__text').textContent = 'Reset the machine';
    dropButton.querySelector('.drop-button__arrow').textContent = '↺';
  } else {
    dropButton.querySelector('.drop-button__text').textContent = 'Press to drop';
    dropButton.querySelector('.drop-button__arrow').textContent = '↓';
  }
}

let activePrizeProject = null;

function resetPrizeMedia() {
  prizeVideo.pause();
  if (prizeVideo.hasAttribute('src')) {
    prizeVideo.removeAttribute('src');
    prizeVideo.load();
  }
  prizeVideo.hidden = true;
  prizePoster.hidden = false;
  prizePlay.hidden = !activePrizeProject?.video;
}

function showPrize(project) {
  activePrizeProject = project;
  prizeNumber.textContent = `Prize ${project.number} / ${String(totalProjects).padStart(2, '0')}`;
  prizeTitle.textContent = project.title;
  prizeBlurb.textContent = project.blurb;
  prizeSwatch.style.background = project.color;

  prizeVideo.pause();
  if (prizeVideo.hasAttribute('src')) {
    prizeVideo.removeAttribute('src');
    prizeVideo.load();
  }
  prizeVideo.hidden = true;
  prizePoster.src = project.poster;
  prizePoster.alt = `${project.title} project preview`;
  prizePoster.hidden = false;
  prizePlay.hidden = !project.video;
  prizePlay.setAttribute('aria-label', `Play explainer video for ${project.title}`);

  const links = [];
  if (project.live) {
    links.push({ label: 'Open live demo', href: project.live, primary: true });
  } else if (project.repo) {
    links.push({ label: 'View on GitHub', href: project.repo, primary: true });
  }
  if (project.caseStudy) {
    links.push({ label: 'Case study', href: project.caseStudy });
  }
  if (project.repo && project.live) {
    links.push({ label: 'GitHub', href: project.repo });
  }
  prizeLinks.innerHTML = links
    .map((link) => `
      <a
        class="prize-card__${link.primary ? 'link' : 'sub-link'}"
        href="${link.href}"
        target="_blank"
        rel="noreferrer"
      >${link.label} <span aria-hidden="true">↗</span></a>
    `)
    .join('');

  prizeTags.innerHTML = project.tags
    .map((tag) => `<li class="tag">${tag}</li>`)
    .join('');

  if (!prizeDialog.open) {
    prizeDialog.showModal();
    if (!reducedMotion) {
      gsap.fromTo(
        prizeCard,
        { y: 24, opacity: 0, rotate: -1.2 },
        { y: 0, opacity: 1, rotate: 0, duration: 0.5, ease: 'power3.out' },
      );
    }
  }

  prizeClose.focus({ preventScroll: true });
}

function closePrize() {
  if (prizeDialog.open) prizeDialog.close();
}

prizeClose.addEventListener('click', closePrize);
prizeAgain.addEventListener('click', closePrize);
prizeDialog.addEventListener('click', (event) => {
  if (event.target === prizeDialog) closePrize();
});
prizePlay.addEventListener('click', () => {
  const project = activePrizeProject;
  if (!project?.video) return;
  prizeVideo.src = project.video;
  prizeVideo.poster = project.poster;
  prizeVideo.setAttribute('aria-label', `${project.title} explainer video`);
  prizeVideo.hidden = false;
  prizePoster.hidden = true;
  prizePlay.hidden = true;
  prizeVideo.play()?.catch(() => {});
});
prizeDialog.addEventListener('cancel', (event) => {
  event.preventDefault();
  closePrize();
});
prizeDialog.addEventListener('close', () => {
  resetPrizeMedia();
  if (state === 'reveal' && clawSettled) {
    state = 'ready';
    dropButton.disabled = false;
  }
});

function resetMachine() {
  collected.clear();
  for (const { prize, body } of prizeEntries) {
    body.held = false;
    body.removed = false;
    body.asleep = false;
    body.sleepTimer = 0;
    body.pos.copy(body.home);
    body.quat.copy(body.homeQuat);
    body.vel.set(0, 0, 0);
    body.angVel.set(
      (Math.random() - 0.5) * 0.5,
      (Math.random() - 0.5) * 0.5,
      (Math.random() - 0.5) * 0.5,
    );
    prize.group.visible = true;
    prize.group.scale.setScalar(1);
    prize.group.position.copy(body.home);
    prize.group.quaternion.copy(body.homeQuat);
  }
  heldBody = null;
  heldOffset.set(0, 0, 0);
  state = 'ready';
  dropButton.disabled = false;
  updateCounter();
  machine.openFlap(false);
}

function deliverPrize(body) {
  if (!body) {
    machine.openFlap(true);
    gsap.delayedCall(0.5, () => machine.openFlap(false));
    return;
  }

  const project = body.project;
  // Release from the true grip point, not from any residual sway offset.
  grip.set(claw.x, gantryY - claw.cable - 0.135, claw.z).add(heldOffset);
  body.pos.copy(grip);
  body.mesh.position.copy(grip);
  body.quat.copy(heldQuat);
  body.mesh.quaternion.copy(heldQuat);
  body.vel.set(0, 0, 0);
  body.angVel.set(0, 0, 0);
  body.held = false;
  body.removed = true;
  heldBody = null;

  machine.openFlap(true);
  gsap.to(body.mesh.position, {
    y: 0.9,
    duration: 0.45,
    ease: 'power2.in',
  });
  gsap.to(body.mesh.scale, {
    x: 0.04,
    y: 0.04,
    z: 0.04,
    duration: 0.35,
    delay: 0.28,
    ease: 'power2.in',
    onComplete: () => {
      body.mesh.visible = false;
    },
  });
  gsap.delayedCall(0.7, () => machine.openFlap(false));

  collected.add(project.id);
  updateCounter();
  state = 'reveal';
  dropButton.disabled = true;
  gsap.delayedCall(0.5, () => {
    showPrize(project);
  });
}

function drop() {
  if (state !== 'ready') return;
  if (collected.size === totalProjects) {
    resetMachine();
    return;
  }

  state = 'dropping';
  clawSettled = false;
  dropButton.disabled = true;
  dragSurface.classList.add('has-played');

  machine.pressButton(true);
  gsap.delayedCall(0.18, () => machine.pressButton(false));

  const downCable = 0.47;
  const liftCable = 0.22;
  const travelCable = 0.3;

  // The gantry carries real weight: descend, close, lift clear of the pile,
  // then traverse slowly before lowering and opening over the prize chute.
  const timeline = gsap.timeline();

  timeline.to(claw, {
    cable: downCable,
    duration: 0.82,
    ease: 'sine.inOut',
  }, 0);

  timeline.call(() => {
    grip.set(claw.x, gantryY - claw.cable - 0.135, claw.z);
    heldBody = physics.grab(grip.x, grip.z, grip.y);
    heldOffset.set(0, 0, 0);

    if (heldBody) {
      heldOffset.subVectors(heldBody.pos, grip);
      if (heldOffset.length() > 0.07) heldOffset.setLength(0.07);
      heldTargetPrev.copy(grip).add(heldOffset);
      heldTargetVel.set(0, 0, 0);
      heldBody.vel.set(0, 0, 0);
      heldBody.angVel.set(0, 0, 0);
    }
  }, null, 0.9);

  timeline.to(claw, {
    open: 0,
    duration: 0.34,
    ease: 'power2.out',
  }, 0.82);

  timeline.to(claw, {
    cable: liftCable,
    duration: 0.88,
    ease: 'sine.inOut',
  }, 1.2);

  timeline.to(claw, {
    x: -0.38,
    z: 0.24,
    duration: 1.32,
    ease: 'sine.inOut',
  }, 2.16);

  timeline.to(claw, {
    cable: travelCable,
    duration: 0.34,
    ease: 'sine.inOut',
  }, 3.62);

  timeline.to(claw, {
    open: 1,
    duration: 0.28,
    ease: 'power2.out',
  }, 4.0);

  timeline.call(() => {
    deliverPrize(heldBody);
  }, null, 4.18);

  timeline.to(claw, {
    cable: REST_CABLE,
    duration: 0.88,
    ease: 'sine.inOut',
  }, 4.36);

  timeline.to(claw, {
    x: 0,
    z: 0,
    duration: 1.25,
    ease: 'sine.inOut',
  }, 4.36);

  timeline.call(() => {
    targetX = 0;
    targetZ = 0;
    clawSettled = true;
    if (state === 'dropping' || (state === 'reveal' && !prizeDialog.open)) {
      state = 'ready';
      dropButton.disabled = false;
    }
  }, null, 5.61);
}

// -----------------------------------------------------------------------------
// Input
// -----------------------------------------------------------------------------

let dragging = false;

const buttonRaycaster = new THREE.Raycaster();
const buttonPointer = new THREE.Vector2();
const aimRaycaster = new THREE.Raycaster();
const aimPointer = new THREE.Vector2();
const aimPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.15);
const aimHit = new THREE.Vector3();

function isOverMachineButton(event) {
  const target = renderer.domElement.getBoundingClientRect();
  buttonPointer.x = ((event.clientX - target.left) / target.width) * 2 - 1;
  buttonPointer.y = -((event.clientY - target.top) / target.height) * 2 + 1;
  buttonRaycaster.setFromCamera(buttonPointer, camera);
  return buttonRaycaster.intersectObjects(machine.parts.buttonTargets, false).length > 0;
}

function setTargetFromEvent(event) {
  const rect = renderer.domElement.getBoundingClientRect();
  aimPointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  aimPointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  aimRaycaster.setFromCamera(aimPointer, camera);
  if (!aimRaycaster.ray.intersectPlane(aimPlane, aimHit)) return;

  // Map the pointer onto the prize plane inside the machine, not onto the
  // rectangular DOM hit area, so the claw follows the point under the cursor.
  targetX = clamp(aimHit.x - machine.group.position.x, -0.45, 0.45);
  targetZ = clamp(aimHit.z, -0.27, 0.27);
}

dragSurface.addEventListener('pointerdown', (event) => {
  if (state !== 'ready') return;

  if (isOverMachineButton(event)) {
    event.preventDefault();
    drop();
    return;
  }

  dragging = true;
  dragSurface.setPointerCapture(event.pointerId);
  dragSurface.classList.add('is-dragging');
  setTargetFromEvent(event);
});

dragSurface.addEventListener('pointermove', (event) => {
  if (state === 'ready') {
    dragSurface.classList.toggle(
      'is-button-hover',
      !dragging && isOverMachineButton(event),
    );
  }
  if (!dragging || state !== 'ready') return;
  setTargetFromEvent(event);
});

dragSurface.addEventListener('pointerleave', () => {
  dragSurface.classList.remove('is-button-hover');
});

function endDrag(event) {
  if (!dragging) return;
  dragging = false;
  dragSurface.classList.remove('is-dragging');
  if (dragSurface.hasPointerCapture?.(event.pointerId)) {
    dragSurface.releasePointerCapture(event.pointerId);
  }
}

dragSurface.addEventListener('pointerup', endDrag);
dragSurface.addEventListener('pointercancel', endDrag);

dropButton.addEventListener('click', drop);

window.addEventListener('keydown', (event) => {
  if (state !== 'ready') return;
  const step = 0.045;

  if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') {
    targetX = clamp(targetX - step, -0.45, 0.45);
    event.preventDefault();
  } else if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') {
    targetX = clamp(targetX + step, -0.45, 0.45);
    event.preventDefault();
  } else if (event.key === 'ArrowUp' || event.key === 'w' || event.key === 'W') {
    targetZ = clamp(targetZ - step, -0.27, 0.27);
    event.preventDefault();
  } else if (event.key === 'ArrowDown' || event.key === 's' || event.key === 'S') {
    targetZ = clamp(targetZ + step, -0.27, 0.27);
    event.preventDefault();
  } else if (event.key === ' ' || event.key === 'Enter') {
    if (document.activeElement === dropButton) return;
    event.preventDefault();
    drop();
  }
});

let chromeHover = false;
const chromeSelector = '.masthead a, .theme-toggle, .controls button, .stats-tab, .stats-panel, .prize-dialog';

window.addEventListener('pointermove', (event) => {
  // Pause idle scene rendering while the pointer is over page chrome so link
  // hover states paint immediately instead of waiting behind a WebGL frame.
  chromeHover = event.pointerType === 'mouse' &&
    event.target instanceof Element &&
    Boolean(event.target.closest(chromeSelector));

  if (chromeHover) return;

  // Keep the subtle camera float tied to the machine surface so moving across
  // the masthead or footer never drags the scene around under the pointer.
  const rect = dragSurface.getBoundingClientRect();
  if (
    event.clientX < rect.left ||
    event.clientX > rect.right ||
    event.clientY < rect.top ||
    event.clientY > rect.bottom
  ) {
    return;
  }
  pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
  pointer.y = (event.clientY / window.innerHeight) * 2 - 1;
});

document.documentElement.addEventListener('pointerleave', () => {
  chromeHover = false;
});

// -----------------------------------------------------------------------------
// Layout
// -----------------------------------------------------------------------------

let isMobile = false;

const mobileViewDirection = new THREE.Vector3(1.55, 0.92, 8.9);
const mobileViewDistance = mobileViewDirection.length();
mobileViewDirection.normalize();

const machineFitPoints = [];
for (const x of [-0.76, 0.76]) {
  for (const y of [-0.02, 2.18]) {
    for (const z of [-0.56, 0.56]) {
      machineFitPoints.push(new THREE.Vector3(x, y, z));
    }
  }
}

const fitProjection = new THREE.Vector3();

const MOBILE_MIN_GAP = 24;

function solveMobileCamera(width, height, box) {
  const fov = 30;
  camera.fov = fov;
  camera.updateProjectionMatrix();

  let tx = 0;
  let ty = 1.78;
  let tz = 0;
  let distance = mobileViewDistance;

  function measure() {
    camera.position.set(
      tx + mobileViewDirection.x * distance,
      ty + mobileViewDirection.y * distance,
      tz + mobileViewDirection.z * distance,
    );
    camera.lookAt(tx, ty, tz);
    camera.updateMatrixWorld(true);

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    for (const point of machineFitPoints) {
      fitProjection.copy(point).project(camera);
      const px = ((fitProjection.x + 1) / 2) * width;
      const py = ((1 - fitProjection.y) / 2) * height;
      minX = Math.min(minX, px);
      maxX = Math.max(maxX, px);
      minY = Math.min(minY, py);
      maxY = Math.max(maxY, py);
    }

    return { minX, maxX, minY, maxY };
  }

  const focal = (height / 2) / Math.tan(THREE.MathUtils.degToRad(fov / 2));

  for (let i = 0; i < 10; i += 1) {
    const bounds = measure();
    const boundsWidth = Math.max(1, bounds.maxX - bounds.minX);
    const boundsHeight = Math.max(1, bounds.maxY - bounds.minY);
    const fit = Math.min(
      (box.right - box.left) / boundsWidth,
      (box.bottom - box.top) / boundsHeight,
    );

    if (!Number.isFinite(fit) || fit <= 0) break;
    distance /= fit;

    const fitted = measure();
    const centerX = (fitted.minX + fitted.maxX) / 2;
    const centerY = (fitted.minY + fitted.maxY) / 2;
    const targetX = (box.left + box.right) / 2;
    const targetY = (box.top + box.bottom) / 2;
    const pixelsPerWorld = focal / distance;

    tx -= (targetX - centerX) / pixelsPerWorld;
    ty += (targetY - centerY) / pixelsPerWorld;
  }

  const bounds = measure();
  cameraGoal.x = tx + mobileViewDirection.x * distance;
  cameraGoal.y = ty + mobileViewDirection.y * distance;
  cameraGoal.z = tz + mobileViewDirection.z * distance;
  cameraGoal.tx = tx;
  cameraGoal.ty = ty;
  cameraGoal.tz = tz;
  camera.fov = fov;

  return bounds;
}

function fitMobileCamera(width, height) {
  const copyStyle = getComputedStyle(heroCopy);
  const currentPadding = parseFloat(copyStyle.paddingTop) || 0;
  const copyHeight = heroCopy.getBoundingClientRect().height - currentPadding;
  const navBottom = masthead.offsetTop + nav.offsetTop + nav.offsetHeight;
  const controlsTop = controls.offsetTop;
  const bottomGap = clamp(height * 0.018, 12, 16);
  const sideMargin = Math.max(14, width * 0.04);
  const available = controlsTop - bottomGap - navBottom - copyHeight;

  const provisionalBox = {
    left: sideMargin,
    right: width - sideMargin,
    top: navBottom + copyHeight + MOBILE_MIN_GAP * 2,
    bottom: controlsTop - bottomGap,
  };

  if (available - MOBILE_MIN_GAP * 2 < 80) {
    heroCopy.style.removeProperty('padding-top');
    cameraGoal.x = 1.55;
    cameraGoal.y = 2.7;
    cameraGoal.z = 8.9;
    cameraGoal.tx = 0;
    cameraGoal.ty = 1.78;
    cameraGoal.tz = 0;
    camera.fov = 30;
    return;
  }

  const provisionalBounds = solveMobileCamera(width, height, provisionalBox);
  const provisionalHeight = provisionalBounds.maxY - provisionalBounds.minY;
  const provisionalBoxHeight = provisionalBox.bottom - provisionalBox.top;

  let gap = MOBILE_MIN_GAP;
  if (provisionalHeight < provisionalBoxHeight - 0.5) {
    gap = Math.max(MOBILE_MIN_GAP, (available - provisionalHeight) / 2);
  }

  const paddingTop = navBottom + gap;
  if (Math.abs(paddingTop - currentPadding) > 0.2) {
    heroCopy.style.paddingTop = `${paddingTop}px`;
  }

  solveMobileCamera(width, height, {
    left: sideMargin,
    right: width - sideMargin,
    top: navBottom + copyHeight + gap * 2,
    bottom: controlsTop - bottomGap,
  });
}

const dragProjection = new THREE.Vector3();

function layoutDragSurface(width, height) {
  if (!machineFitPoints.length) return;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const point of machineFitPoints) {
    dragProjection
      .set(point.x + machine.group.position.x, point.y, point.z)
      .project(camera);
    const px = ((dragProjection.x + 1) / 2) * width;
    const py = ((1 - dragProjection.y) / 2) * height;
    minX = Math.min(minX, px);
    maxX = Math.max(maxX, px);
    minY = Math.min(minY, py);
    maxY = Math.max(maxY, py);
  }

  const pad = clamp(Math.min(width, height) * 0.012, 8, 16);
  const left = clamp(minX - pad, 0, width - 1);
  const top = clamp(minY - pad, 0, height - 1);
  const right = clamp(maxX + pad, left + 1, width);
  const bottom = clamp(maxY + pad, top + 1, height);

  dragSurface.style.left = `${left}px`;
  dragSurface.style.top = `${top}px`;
  dragSurface.style.width = `${right - left}px`;
  dragSurface.style.height = `${bottom - top}px`;
  dragSurface.style.right = 'auto';
  dragSurface.style.bottom = 'auto';
}

function applyLayout() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  isMobile = width <= 820;
  const isTablet = width > 820 && width <= 1100;

  camera.aspect = width / height;

  if (isMobile) {
    machine.group.position.x = 0;
    contactShadow.position.x = 0;
    camera.fov = 30;
    camera.updateProjectionMatrix();
    fitMobileCamera(width, height);
  } else if (isTablet) {
    heroCopy.style.removeProperty('padding-top');
    machine.group.position.x = 0.35;
    contactShadow.position.x = 0.35;
    cameraGoal.x = 2.5;
    cameraGoal.y = 2.45;
    cameraGoal.z = 6.1;
    cameraGoal.tx = 0.1;
    cameraGoal.ty = 1.3;
    cameraGoal.tz = 0;
    camera.fov = 28;
  } else {
    heroCopy.style.removeProperty('padding-top');
    machine.group.position.x = 0.55;
    contactShadow.position.x = 0.55;
    cameraGoal.x = 2.8;
    cameraGoal.y = 2.5;
    cameraGoal.z = 5.55;
    cameraGoal.tx = 0.1;
    cameraGoal.ty = 1.16;
    cameraGoal.tz = 0;
    camera.fov = 27;
  }

  key.target.position.x = machine.group.position.x;

  camera.updateProjectionMatrix();
  camera.position.set(cameraGoal.x, cameraGoal.y, cameraGoal.z);
  camera.lookAt(cameraGoal.tx, cameraGoal.ty, cameraGoal.tz);
  camera.updateMatrixWorld(true);
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  layoutDragSurface(width, height);
}

window.addEventListener('resize', applyLayout);
window.addEventListener('load', applyLayout, { once: true });
document.fonts?.ready.then(applyLayout);

if (typeof ResizeObserver !== 'undefined') {
  const layoutObserver = new ResizeObserver(applyLayout);
  if (heroCopy) layoutObserver.observe(heroCopy);
  if (controls) layoutObserver.observe(controls);
}

applyLayout();

// -----------------------------------------------------------------------------
// Animation
// -----------------------------------------------------------------------------

const timer = new THREE.Timer();
let previousClawX = claw.x;
let previousClawZ = claw.z;
let dialogPaused = false;

function animate(timestamp) {
  timer.update(timestamp);
  const shouldPause = prizeDialog.open && clawSettled;
  if (!shouldPause) {
    dialogPaused = false;
  } else if (dialogPaused) {
    requestAnimationFrame(animate);
    return;
  }
  const dt = Math.min(timer.getDelta(), 0.05);

  if (state === 'ready') {
    claw.x = damp(claw.x, targetX, 9, dt);
    claw.z = damp(claw.z, targetZ, 9, dt);
  } else if (state === 'intro') {
    claw.x = damp(claw.x, 0.38, 5, dt);
    claw.z = damp(claw.z, -0.22, 5, dt);
  }

  machine.setClaw(claw.x, claw.z);
  machine.setCable(claw.cable);
  machine.setProngs(claw.open);

  const clawVX = dt > 0 ? (claw.x - previousClawX) / dt : 0;
  const clawVZ = dt > 0 ? (claw.z - previousClawZ) / dt : 0;
  previousClawX = claw.x;
  previousClawZ = claw.z;

  machine.setJoystick(
    state === 'ready'
      ? clamp((targetX - claw.x) * 2.2, -0.35, 0.35)
      : clamp(clawVX * 0.28, -0.35, 0.35),
    state === 'ready'
      ? clamp((targetZ - claw.z) * 2.2, -0.35, 0.35)
      : clamp(clawVZ * 0.28, -0.35, 0.35),
  );

  if (heldBody) {
    // Carry the prize on a stiff, slightly underdamped spring with velocity
    // feed-forward. It stays with the grip at steady speed, shows a small
    // amount of weight under acceleration, and never trails far behind.
    grip.set(claw.x, gantryY - claw.cable - 0.135, claw.z).add(heldOffset);
    if (dt > 0) {
      heldTargetVelInstant.subVectors(grip, heldTargetPrev).divideScalar(dt);
      if (heldTargetVelInstant.lengthSq() > 16) heldTargetVelInstant.setLength(4);
      heldTargetVel.lerp(heldTargetVelInstant, 1 - Math.exp(-22 * dt));
    }
    heldTargetPrev.copy(grip);

    heldDrift.subVectors(grip, heldBody.pos);
    heldAccel
      .copy(heldDrift)
      .multiplyScalar(HELD_SPRING)
      .addScaledVector(heldTargetVel, HELD_DAMPING)
      .addScaledVector(heldBody.vel, -HELD_DAMPING);
    heldBody.vel.addScaledVector(heldAccel, dt);
    heldBody.pos.addScaledVector(heldBody.vel, dt);

    heldDrift.subVectors(heldBody.pos, grip);
    const driftLength = heldDrift.length();
    if (driftLength > HELD_MAX_DRIFT) {
      heldBody.pos.copy(grip).addScaledVector(heldDrift, HELD_MAX_DRIFT / driftLength);
      const outward = heldBody.vel.dot(heldDrift);
      if (outward > 0) {
        heldBody.vel.addScaledVector(heldDrift, -outward / (driftLength * driftLength));
      }
    }

    heldBody.quat.slerp(heldQuat, 1 - Math.exp(-24 * dt));
    heldBody.angVel.set(0, 0, 0);
  }

  physics.step(dt);

  for (let i = 0; i < prizeEntries.length; i += 1) {
    const { body } = prizeEntries[i];
    const shadow = prizeShadows[i];
    if (body.removed || !body.mesh.visible) {
      shadow.visible = false;
      continue;
    }
    shadow.visible = true;
    const height = Math.max(0, body.pos.y - body.radius - 0.94);
    const closeness = clamp(1 - height / 0.5, 0.12, 1);
    shadow.position.x = body.pos.x;
    shadow.position.z = body.pos.z;
    shadow.material.opacity = 0.34 * closeness;
    const baseScale = 0.9 + body.radius * 1.4;
    shadow.scale.setScalar(baseScale * (1 + (1 - closeness) * 0.8));
  }

  const clawMoved =
    Math.abs(claw.x - reflectionClaw.x) > 0.0005 ||
    Math.abs(claw.z - reflectionClaw.z) > 0.0005 ||
    Math.abs(claw.cable - reflectionClaw.cable) > 0.0005 ||
    Math.abs(claw.open - reflectionClaw.open) > 0.001;
  const prizesMoving = prizeEntries.some(
    ({ body }) =>
      !body.removed && (body.held || !body.asleep || body.vel.lengthSq() > 0.0001),
  );

  reflectionClaw.x = claw.x;
  reflectionClaw.z = claw.z;
  reflectionClaw.cable = claw.cable;
  reflectionClaw.open = claw.open;

  if (clawMoved || prizesMoving || state !== 'ready') reflectionDirty = true;
  if (!prizeDialog.open) updateReflections(performance.now());

  const floatX = isMobile || reducedMotion || dragging ? 0 : pointer.x * 0.12;
  const floatY = isMobile || reducedMotion || dragging ? 0 : pointer.y * 0.06;
  camera.position.x += (cameraGoal.x + floatX - camera.position.x) * 0.035;
  camera.position.y += (cameraGoal.y - floatY - camera.position.y) * 0.035;
  camera.position.z += (cameraGoal.z - camera.position.z) * 0.035;
  camera.lookAt(cameraGoal.tx, cameraGoal.ty, cameraGoal.tz);

  const now = performance.now() * 0.001;
  if (machine.parts.beacon) {
    machine.parts.beacon.scale.setScalar(1 + Math.sin(now * 2.1) * 0.06);
  }
  if (machine.parts.interiorLight) {
    machine.parts.interiorLight.intensity = 4.5 + Math.sin(now * 1.7) * 0.04;
  }
  if (machine.parts.interiorFill) {
    machine.parts.interiorFill.intensity = 6 + Math.sin(now * 1.3) * 0.15;
  }

  // Keep hover feedback immediate while the pointer is over page chrome.
  if (!(chromeHover && state === 'ready')) {
    renderer.render(scene, camera);
  }
  if (shouldPause) dialogPaused = true;
  stats.sample(performance.now());
  requestAnimationFrame(animate);
}

renderDots();
updateCounter();
dropButton.disabled = true;

if (!reducedMotion) {
  gsap.from('.masthead, .hero__copy > *, .controls, .theme-toggle, .hero__foot', {
    y: 14,
    opacity: 0,
    duration: 0.9,
    stagger: 0.06,
    ease: 'power3.out',
    delay: 0.15,
  });
}

gsap.delayedCall(1.1, () => {
  state = 'ready';
  dropButton.disabled = false;
});

requestAnimationFrame(animate);

if (import.meta.env.DEV) {
  window.__claw = {
    get state() {
      return state;
    },
    get collected() {
      return [...collected];
    },
    get claw() {
      return { ...claw };
    },
    get bodies() {
      return prizeEntries.map(({ body }) => ({
        id: body.id,
        held: body.held,
        removed: body.removed,
        y: Number(body.pos.y.toFixed(2)),
      }));
    },
  };
}
