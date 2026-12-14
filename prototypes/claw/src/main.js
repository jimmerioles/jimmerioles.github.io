import * as THREE from 'three';
import gsap from 'gsap';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createMachine } from './machine.js';
import { createPrize } from './prizes.js';
import { PrizePhysics } from './physics.js';
import { makeNoiseTexture, makeShadowTexture } from './textures.js';
import { projects, totalProjects } from './projects.js';
import './style.css';

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const damp = (current, target, lambda, dt) => THREE.MathUtils.lerp(
  current,
  target,
  1 - Math.exp(-lambda * dt),
);

const stage = document.getElementById('stage');
const dragSurface = document.getElementById('drag-surface');
const dropButton = document.getElementById('drop-button');
const counterValue = document.getElementById('counter-value');
const counterDots = document.getElementById('counter-dots');
const indexGrid = document.getElementById('index-grid');
const prizeDialog = document.getElementById('prize-dialog');
const prizeCard = prizeDialog.querySelector('.prize-card');
const prizeNumber = document.getElementById('prize-number');
const prizeTitle = document.getElementById('prize-title');
const prizeBlurb = document.getElementById('prize-blurb');
const prizeSwatch = document.getElementById('prize-swatch');
const prizeTags = document.getElementById('prize-tags');
const prizeLink = document.getElementById('prize-link');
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

const hemisphere = new THREE.HemisphereLight(0xfff6e8, 0x27251f, 0.4);
scene.add(hemisphere);

const key = new THREE.DirectionalLight(0xfff0dc, 2.4);
key.position.set(3.6, 6.2, 4.6);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.left = -3;
key.shadow.camera.right = 3;
key.shadow.camera.top = 4;
key.shadow.camera.bottom = -2;
key.shadow.camera.near = 0.5;
key.shadow.camera.far = 16;
key.shadow.bias = -0.0004;
key.shadow.normalBias = 0.02;
key.target.position.set(0.55, 1, 0);
scene.add(key, key.target);

const fill = new THREE.DirectionalLight(0xdfe8ff, 0.75);
fill.position.set(-4.5, 3.2, 3.4);
scene.add(fill);

const rim = new THREE.DirectionalLight(0xffd8ad, 1.15);
rim.position.set(0, 3.8, -4.5);
scene.add(rim);

const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(20, 20),
  new THREE.ShadowMaterial({ color: 0x171610, opacity: 0.27 }),
);
floor.rotation.x = -Math.PI / 2;
floor.position.y = 0.001;
floor.receiveShadow = true;
scene.add(floor);

const noiseTexture = makeNoiseTexture();
const shadowTexture = makeShadowTexture();

const machine = createMachine({ noiseTexture });
machine.group.position.set(0.55, 0, 0);
scene.add(machine.group);

const contactShadow = new THREE.Mesh(
  new THREE.PlaneGeometry(2.9, 2.15),
  new THREE.MeshBasicMaterial({
    map: shadowTexture,
    transparent: true,
    opacity: 0.52,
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
  const angle = (index / totalProjects) * Math.PI * 2;
  const radius = 0.16 + (index % 3) * 0.06;
  const home = new THREE.Vector3(
    Math.cos(angle) * radius,
    1.26 + index * 0.055,
    Math.sin(angle) * radius * 0.62,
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

// Soft contact shadows under the pile. The directional light cannot reach most
// of the interior, so these do the grounding work.
const prizeShadowGeometry = new THREE.PlaneGeometry(0.5, 0.5);
const prizeShadows = prizeEntries.map(({ body }) => {
  const material = new THREE.MeshBasicMaterial({
    map: shadowTexture,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    toneMapped: false,
  });
  const mesh = new THREE.Mesh(prizeShadowGeometry, material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(body.pos.x, 0.947, body.pos.z);
  machine.group.add(mesh);
  return mesh;
});

// -----------------------------------------------------------------------------
// Claw state
// -----------------------------------------------------------------------------

const claw = { x: 0.38, z: -0.22, cable: 0.34, open: 1 };
let targetX = 0;
let targetZ = 0;
let state = 'intro';
let heldBody = null;
const collected = new Set();
const pointer = new THREE.Vector2();
const gantryY = 1.7;
const grip = new THREE.Vector3();
const heldQuat = new THREE.Quaternion().setFromEuler(
  new THREE.Euler(0.08, 0.5, -0.08),
);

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

function renderIndex() {
  for (const project of projects) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'project-card';
    card.setAttribute('aria-label', `Open ${project.title} case study`);
    card.innerHTML = `
      <span class="project-card__top">
        <span class="project-card__number">${project.number} / ${project.tags[0]}</span>
        <span class="project-card__swatch" style="background:${project.color}"></span>
      </span>
      <span class="project-card__title">${project.title}</span>
      <span class="project-card__blurb">${project.blurb}</span>
      <span class="project-card__tags">
        ${project.tags.map((tag) => `<span class="tag">${tag}</span>`).join('')}
      </span>
    `;
    card.addEventListener('click', () => {
      if (state === 'dropping') return;
      showPrize(project);
    });
    indexGrid.appendChild(card);
  }
}

function showPrize(project) {
  prizeNumber.textContent = `Prize ${project.number} / ${String(totalProjects).padStart(2, '0')}`;
  prizeTitle.textContent = project.title;
  prizeBlurb.textContent = project.blurb;
  prizeSwatch.style.background = project.color;
  prizeLink.href = project.link;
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
prizeDialog.addEventListener('cancel', (event) => {
  event.preventDefault();
  closePrize();
});
prizeDialog.addEventListener('close', () => {
  if (state === 'reveal') {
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
  state = 'ready';
  dropButton.disabled = false;
  updateCounter();
  machine.openFlap(false);
}

function deliverPrize(body) {
  if (!body) {
    machine.openFlap(true);
    gsap.delayedCall(0.5, () => machine.openFlap(false));
    gsap.delayedCall(0.35, () => {
      state = 'ready';
      dropButton.disabled = false;
    });
    return;
  }

  const project = body.project;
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
  dropButton.disabled = true;
  dragSurface.classList.add('has-played');

  machine.pressButton(true);
  gsap.delayedCall(0.18, () => machine.pressButton(false));

  const downCable = 0.47;
  const liftCable = 0.22;
  const travelCable = 0.3;

  const timeline = gsap.timeline();

  timeline.to(claw, {
    cable: downCable,
    duration: 0.8,
    ease: 'power2.in',
  }, 0);

  timeline.call(() => {
    heldBody = physics.grab(claw.x, claw.z, gantryY - claw.cable);
    if (heldBody) {
      heldBody.vel.set(0, 0, 0);
      heldBody.angVel.set(0, 0, 0);
    }
  }, null, 0.82);

  timeline.to(claw, {
    open: 0,
    duration: 0.34,
    ease: 'power2.out',
  }, 0.8);

  timeline.to(claw, {
    cable: liftCable,
    duration: 0.72,
    ease: 'power2.out',
  }, 1.18);

  timeline.to(claw, {
    x: -0.38,
    z: 0.24,
    duration: 0.92,
    ease: 'power2.inOut',
  }, 1.38);

  timeline.to(claw, {
    cable: travelCable,
    duration: 0.3,
    ease: 'power1.inOut',
  }, 2.3);

  timeline.to(claw, {
    open: 1,
    duration: 0.3,
    ease: 'power2.out',
  }, 2.58);

  timeline.call(() => {
    deliverPrize(heldBody);
  }, null, 2.72);

  timeline.to(claw, {
    cable: 0.34,
    duration: 0.7,
    ease: 'power2.inOut',
  }, 3.0);

  timeline.to(claw, {
    x: 0,
    z: 0,
    duration: 0.9,
    ease: 'power2.inOut',
  }, 3.0);
}

// -----------------------------------------------------------------------------
// Input
// -----------------------------------------------------------------------------

let dragging = false;

function setTargetFromEvent(event) {
  const rect = dragSurface.getBoundingClientRect();
  const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;

  targetX = clamp(nx * 0.58, -0.45, 0.45);
  if (event.pointerType === 'touch' || coarsePointer) {
    targetZ = 0;
  } else {
    targetZ = clamp(ny * 0.42, -0.27, 0.27);
  }
}

dragSurface.addEventListener('pointerdown', (event) => {
  if (state !== 'ready') return;
  dragging = true;
  dragSurface.setPointerCapture(event.pointerId);
  dragSurface.classList.add('is-dragging');
  setTargetFromEvent(event);
});

dragSurface.addEventListener('pointermove', (event) => {
  if (!dragging || state !== 'ready') return;
  setTargetFromEvent(event);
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

window.addEventListener('pointermove', (event) => {
  pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
  pointer.y = (event.clientY / window.innerHeight) * 2 - 1;
});

// -----------------------------------------------------------------------------
// Layout
// -----------------------------------------------------------------------------

let isMobile = false;

function applyLayout() {
  const width = window.innerWidth;
  isMobile = width <= 820;
  const isTablet = width > 820 && width <= 1100;

  if (isMobile) {
    machine.group.position.x = 0;
    contactShadow.position.x = 0;
    cameraGoal.x = 1.55;
    cameraGoal.y = 2.7;
    cameraGoal.z = 8.9;
    cameraGoal.tx = 0;
    cameraGoal.ty = 1.78;
    cameraGoal.tz = 0;
    camera.fov = 30;
  } else if (isTablet) {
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

  camera.aspect = width / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(width, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
}

window.addEventListener('resize', applyLayout);
applyLayout();

// -----------------------------------------------------------------------------
// Animation
// -----------------------------------------------------------------------------

const timer = new THREE.Timer();

function animate(timestamp) {
  timer.update(timestamp);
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
  machine.setJoystick(
    clamp((targetX - claw.x) * 2.2, -0.35, 0.35),
    clamp((targetZ - claw.z) * 2.2, -0.35, 0.35),
  );

  if (heldBody) {
    grip.set(claw.x, gantryY - claw.cable - 0.135, claw.z);
    heldBody.pos.lerp(grip, 1 - Math.exp(-14 * dt));
    heldBody.quat.slerp(heldQuat, 1 - Math.exp(-8 * dt));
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
    const height = Math.max(0, body.pos.y - 0.94);
    const closeness = clamp(1 - height / 0.55, 0.08, 1);
    shadow.position.x = body.pos.x;
    shadow.position.z = body.pos.z;
    shadow.material.opacity = 0.4 * closeness;
    shadow.scale.setScalar(0.8 + (1 - closeness) * 1.6);
  }

  const floatX = isMobile || reducedMotion ? 0 : pointer.x * 0.12;
  const floatY = isMobile || reducedMotion ? 0 : pointer.y * 0.06;
  camera.position.x += (cameraGoal.x + floatX - camera.position.x) * 0.035;
  camera.position.y += (cameraGoal.y - floatY - camera.position.y) * 0.035;
  camera.position.z += (cameraGoal.z - camera.position.z) * 0.035;
  camera.lookAt(cameraGoal.tx, cameraGoal.ty, cameraGoal.tz);

  const now = performance.now() * 0.001;
  if (machine.parts.beacon) {
    machine.parts.beacon.scale.setScalar(1 + Math.sin(now * 2.1) * 0.06);
  }
  if (machine.parts.interiorLight) {
    machine.parts.interiorLight.intensity = 5.2 + Math.sin(now * 1.7) * 0.1;
  }
  if (machine.parts.marqueeLight) {
    machine.parts.marqueeLight.intensity = 2.2 + Math.sin(now * 1.3) * 0.05;
  }

  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

renderDots();
renderIndex();
updateCounter();
dropButton.disabled = true;

if (!reducedMotion) {
  gsap.from('.masthead, .hero__copy > *, .controls, .hero__foot', {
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
