import * as THREE from 'three';
import gsap from 'gsap';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createMachine } from './machine.js';
import { PachinkoPhysics } from './physics.js';
import { PachinkoAudio } from './audio.js';
import { makeShadowTexture, makeSparkTexture } from './textures.js';
import { projects, totalProjects } from './projects.js';
import { BALL_RADIUS, LAUNCH, MACHINE } from './layout.js';
import './style.css';

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const damp = (current, target, lambda, dt) => THREE.MathUtils.lerp(
  current,
  target,
  1 - Math.exp(-lambda * dt),
);

const canvas = document.getElementById('scene');
const stageHit = document.getElementById('stage-hit');
const hint = document.getElementById('hint');
const fallback = document.getElementById('fallback');
const launchButton = document.getElementById('launch');
const launchText = launchButton.querySelector('.launch__text');
const meterFill = document.getElementById('meter-fill');
const soundButton = document.getElementById('sound');
const scoreValue = document.getElementById('score-value');
const ticket = document.getElementById('ticket');
const ticketEyebrow = document.getElementById('ticket-eyebrow');
const ticketTitle = document.getElementById('ticket-title');
const ticketBlurb = document.getElementById('ticket-blurb');
const ticketTags = document.getElementById('ticket-tags');
const ticketOpen = document.getElementById('ticket-open');
const ticketClose = document.getElementById('ticket-close');
const indexGrid = document.getElementById('index-grid');
const dialog = document.getElementById('project-dialog');
const projectNumber = document.getElementById('project-number');
const projectTitle = document.getElementById('project-title');
const projectBlurb = document.getElementById('project-blurb');
const projectTags = document.getElementById('project-tags');
const projectSwatch = document.getElementById('project-swatch');
const projectLink = document.getElementById('project-link');
const projectClose = document.getElementById('project-close');
const projectAgain = document.getElementById('project-again');

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarsePointer = window.matchMedia('(pointer: coarse)').matches;

// -----------------------------------------------------------------------------
// Renderer
// -----------------------------------------------------------------------------

let renderer;
try {
  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
} catch (error) {
  console.error(error);
  fallback.hidden = false;
  fallback.style.display = 'block';
  stageHit.setAttribute('aria-disabled', 'true');
  launchButton.disabled = true;
  const fallbackList = document.getElementById('index-fallback');
  if (fallbackList) fallbackList.hidden = false;
  throw error;
}

renderer.setPixelRatio(Math.min(window.devicePixelRatio, coarsePointer ? 1.6 : 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setClearColor(0x000000, 0);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.98;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(
  30,
  window.innerWidth / window.innerHeight,
  0.1,
  40,
);

const baseCamera = new THREE.Vector3(0, 1.85, 8.8);
const baseTarget = new THREE.Vector3(0, 1.58, 0);
camera.position.copy(baseCamera);
camera.lookAt(baseTarget);

const pmrem = new THREE.PMREMGenerator(renderer);
const environment = new RoomEnvironment();
const environmentMap = pmrem.fromScene(environment, 0.05).texture;
scene.environment = environmentMap;
scene.environmentIntensity = 0.45;
environment.dispose?.();
pmrem.dispose();

const hemisphere = new THREE.HemisphereLight(0xfff6e8, 0x2a241c, 0.35);
scene.add(hemisphere);

const key = new THREE.DirectionalLight(0xfff0dc, 2.1);
key.position.set(3.8, 6.4, 4.8);
key.castShadow = true;
key.shadow.mapSize.set(coarsePointer ? 1024 : 2048, coarsePointer ? 1024 : 2048);
key.shadow.camera.left = -3.2;
key.shadow.camera.right = 3.2;
key.shadow.camera.top = 5;
key.shadow.camera.bottom = -1.5;
key.shadow.camera.near = 0.5;
key.shadow.camera.far = 18;
key.shadow.bias = -0.0005;
key.shadow.normalBias = 0.02;
key.target.position.set(0.4, 1.4, 0);
scene.add(key, key.target);

const fill = new THREE.DirectionalLight(0xdfe8ff, 0.55);
fill.position.set(-4.5, 3.2, 3.6);
scene.add(fill);

const rim = new THREE.DirectionalLight(0xffd8ad, 1.1);
rim.position.set(0, 4, -4.6);
scene.add(rim);

const marqueeGlow = new THREE.PointLight(0xffb066, 2.4, 2.6, 2);
marqueeGlow.position.set(0.55, 3.1, 0.9);
scene.add(marqueeGlow);

const shadowTexture = makeShadowTexture();
const contactShadow = new THREE.Mesh(
  new THREE.PlaneGeometry(3.5, 1.5),
  new THREE.MeshBasicMaterial({
    map: shadowTexture,
    transparent: true,
    opacity: 0.6,
    depthWrite: false,
  }),
);
contactShadow.rotation.x = -Math.PI / 2;
contactShadow.position.set(0, 0.002, 0.06);
scene.add(contactShadow);

// -----------------------------------------------------------------------------
// Machine and ball
// -----------------------------------------------------------------------------

const machine = createMachine();
scene.add(machine.group);
machine.setCount(0, totalProjects);

const ball = new THREE.Mesh(
  new THREE.SphereGeometry(BALL_RADIUS, 40, 40),
  new THREE.MeshStandardMaterial({
    color: 0xf8f5ee,
    metalness: 1,
    roughness: 0.05,
    envMapIntensity: 1.6,
  }),
);
ball.position.set(LAUNCH.x, LAUNCH.y, MACHINE.ballZ);
ball.castShadow = true;
machine.group.add(ball);

const sparkTexture = makeSparkTexture();

const trail = [];
const trailPositions = Array.from({ length: 11 }, () => ({
  x: LAUNCH.x,
  y: LAUNCH.y,
}));
for (let i = 0; i < 11; i += 1) {
  const material = new THREE.SpriteMaterial({
    map: sparkTexture,
    color: 0xffdfa3,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.setScalar(0.11);
  sprite.visible = false;
  machine.group.add(sprite);
  trail.push(sprite);
}

const sparks = [];
for (let i = 0; i < 22; i += 1) {
  const material = new THREE.SpriteMaterial({
    map: sparkTexture,
    color: 0xffd28a,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.visible = false;
  machine.group.add(sprite);
  sparks.push({
    sprite,
    vx: 0,
    vy: 0,
    life: 0,
    maxLife: 0.4,
  });
}

const spawnSparks = (x, y, strength) => {
  if (reducedMotion) return;
  const count = strength > 2.6 ? 3 : 1;
  for (let i = 0; i < count; i += 1) {
    const spark = sparks.find((entry) => entry.life <= 0);
    if (!spark) return;
    spark.sprite.visible = true;
    spark.sprite.position.set(x, y, 0.12);
    spark.vx = (Math.random() - 0.5) * 1.8;
    spark.vy = (Math.random() - 0.35) * 1.4;
    spark.life = 0.28 + Math.random() * 0.28;
    spark.maxLife = spark.life;
    spark.sprite.material.opacity = 0.9;
    spark.sprite.scale.setScalar(0.06 + Math.random() * 0.06);
  }
};

const updateSparks = (dt) => {
  for (const spark of sparks) {
    if (spark.life <= 0) continue;
    spark.life -= dt;
    if (spark.life <= 0) {
      spark.sprite.visible = false;
      continue;
    }
    spark.vy -= 2.4 * dt;
    spark.sprite.position.x += spark.vx * dt;
    spark.sprite.position.y += spark.vy * dt;
    spark.sprite.material.opacity = clamp(spark.life / spark.maxLife, 0, 1) * 0.9;
  }
};

// -----------------------------------------------------------------------------
// Physics
// -----------------------------------------------------------------------------

const physics = new PachinkoPhysics();
const audio = new PachinkoAudio();

let lastHitSound = 0;
let collected = new Set();
let currentProject = null;
let state = 'idle';
let charging = false;
let keyCharging = false;
let pull = 0;
let dragStartY = 0;
let pointerId = null;
let lastFocus = null;
let autoTween = null;
let landToken = 0;
let firstLayout = true;

const setPullVisual = (value) => {
  pull = clamp(value, 0, 1);
  machine.setPull(pull);
  meterFill.style.width = `${pull * 100}%`;
  if (!physics.ball.active) {
    ball.position.y = LAUNCH.y - pull * 0.055;
  }
};

physics.onHit = (strength, x, y) => {
  if (strength < 0.7) return;
  const now = performance.now();
  if (now - lastHitSound > 34) {
    audio.click(clamp(strength / 2, 0.4, 2));
    lastHitSound = now;
  }
  if (strength > 1.9) spawnSparks(x, y, strength);
};

physics.onPocket = (pocket) => {
  const project = projects[pocket.index];
  if (!project) return;
  state = 'landed';
  currentProject = project;
  const token = ++landToken;
  machine.setPocketLit(pocket.index, true);
  audio.pocket();

  gsap.killTweensOf(ball.position);
  gsap.killTweensOf(ball.scale);
  gsap.to(ball.position, {
    x: pocket.x,
    y: 0.2,
    z: MACHINE.ballZ - 0.02,
    duration: 0.38,
    ease: 'power2.in',
  });
  gsap.to(ball.scale, {
    x: 0.35,
    y: 0.35,
    z: 0.35,
    duration: 0.38,
    ease: 'power2.in',
  });

  collected.add(project.id);
  updateScore();
  machine.setCount(collected.size, totalProjects);

  window.setTimeout(() => {
    if (token !== landToken) return;
    showTicket(project);
  }, 460);
};

physics.onNudge = () => {
  audio.nudge();
  gsap.fromTo(
    machine.group.rotation,
    { z: physics.ball.vx > 0 ? -0.015 : 0.015 },
    {
      z: 0,
      duration: reducedMotion ? 0.01 : 0.8,
      ease: 'elastic.out(1, 0.45)',
    },
  );
};

const updateScore = () => {
  scoreValue.textContent = String(collected.size).padStart(2, '0');
};

const resetBallVisual = () => {
  gsap.killTweensOf(ball.position);
  gsap.killTweensOf(ball.scale);
  ball.position.set(LAUNCH.x, LAUNCH.y, MACHINE.ballZ);
  ball.scale.setScalar(1);
  ball.visible = true;
  trail.forEach((sprite) => {
    sprite.visible = false;
    sprite.material.opacity = 0;
  });
  trailPositions.forEach((position) => {
    position.x = LAUNCH.x;
    position.y = LAUNCH.y;
  });
};

const resetForNext = () => {
  landToken += 1;
  hideTicket();
  physics.reset();
  resetBallVisual();
  state = 'idle';
  machine.setPull(0);
  pull = 0;
  meterFill.style.width = '0%';
  document.body.classList.remove('is-charging');
};

const launch = (power) => {
  if (physics.ball.active) return;
  landToken += 1;
  hideTicket();
  resetBallVisual();
  const launched = physics.launch(power);
  if (!launched) return;
  state = 'playing';
  charging = false;
  keyCharging = false;
  pull = 0;
  machine.setPull(0);
  meterFill.style.width = '0%';
  document.body.classList.remove('is-charging');
  document.body.classList.add('has-launched');
  hint.style.opacity = '0';
  launchText.textContent = 'Pull again';
  audio.launch();
  gsap.fromTo(
    machine.group.position,
    { y: machine.group.position.y - 0.008 },
    {
      y: machine.group.position.y,
      duration: 0.5,
      ease: 'elastic.out(1, 0.4)',
    },
  );
  if (autoTween) {
    autoTween.kill();
    autoTween = null;
  }
};

const nudge = (direction) => {
  if (physics.nudge(direction)) {
    hint.style.opacity = '0';
    return;
  }
  if (physics.ball.active && physics.nudges >= physics.maxNudges) {
    audio.tilt();
    gsap.fromTo(
      machine.group.position,
      { x: machine.group.position.x - 0.025 },
      {
        x: machine.group.position.x,
        duration: 0.45,
        ease: 'elastic.out(1, 0.35)',
      },
    );
  }
};

// -----------------------------------------------------------------------------
// Ticket and dialog
// -----------------------------------------------------------------------------

const setSwatch = (element, color) => {
  element.style.setProperty('--swatch', color);
};

const showTicket = (project) => {
  ticket.hidden = false;
  ticketEyebrow.textContent = collected.size >= totalProjects
    ? `All ${String(totalProjects).padStart(2, '0')} / The whole cabinet`
    : `Pocket ${project.number} / ${String(totalProjects).padStart(2, '0')}`;
  ticketTitle.textContent = project.title;
  ticketBlurb.textContent = project.blurb;
  ticketTags.textContent = project.tags.join(' / ');
  setSwatch(ticket, project.color);

  if (reducedMotion) {
    ticket.style.opacity = '1';
    return;
  }

  gsap.fromTo(
    ticket,
    { y: 26, opacity: 0, rotate: -1.8 },
    {
      y: 0,
      opacity: 1,
      rotate: -1,
      duration: 0.5,
      ease: 'power3.out',
    },
  );
};

const hideTicket = () => {
  if (ticket.hidden) return;
  gsap.killTweensOf(ticket);
  ticket.hidden = true;
  ticket.style.opacity = '';
  ticket.style.transform = '';
  currentProject = null;
};

const openProject = (project, trigger) => {
  lastFocus = trigger || document.activeElement;
  projectNumber.textContent = `${project.number} / ${String(totalProjects).padStart(2, '0')}`;
  projectTitle.textContent = project.title;
  projectBlurb.textContent = project.blurb;
  projectLink.href = project.link;
  projectSwatch.style.background = project.color;
  projectTags.innerHTML = '';
  for (const tag of project.tags) {
    const item = document.createElement('li');
    item.textContent = tag;
    projectTags.appendChild(item);
  }
  if (!dialog.open) dialog.showModal();
};

ticketOpen.addEventListener('click', () => {
  if (currentProject) openProject(currentProject, ticketOpen);
});

ticketClose.addEventListener('click', () => {
  hideTicket();
  resetForNext();
  stageHit.focus({ preventScroll: true });
});

projectClose.addEventListener('click', () => dialog.close());

projectAgain.addEventListener('click', () => {
  dialog.close();
  resetForNext();
  window.scrollTo({
    top: 0,
    behavior: reducedMotion ? 'auto' : 'smooth',
  });
  window.setTimeout(() => stageHit.focus({ preventScroll: true }), 450);
});

dialog.addEventListener('close', () => {
  if (lastFocus && typeof lastFocus.focus === 'function') {
    lastFocus.focus({ preventScroll: true });
  }
});

dialog.addEventListener('click', (event) => {
  if (event.target === dialog) dialog.close();
});

// -----------------------------------------------------------------------------
// Index
// -----------------------------------------------------------------------------

for (const project of projects) {
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'index__card';
  card.style.setProperty('--swatch', project.color);

  const number = document.createElement('span');
  number.className = 'index__number mono';
  number.textContent = project.number;

  const body = document.createElement('span');
  const title = document.createElement('span');
  title.className = 'index__title';
  title.textContent = project.title;
  const blurb = document.createElement('span');
  blurb.className = 'index__blurb';
  blurb.textContent = project.blurb;
  body.append(title, blurb);

  const tags = document.createElement('span');
  tags.className = 'index__tags mono';
  tags.textContent = project.tags.join(' / ');

  card.append(number, body, tags);
  card.addEventListener('click', () => openProject(project, card));
  indexGrid.appendChild(card);
}

// -----------------------------------------------------------------------------
// Input
// -----------------------------------------------------------------------------

const startPull = (clientY) => {
  if (physics.ball.active) return;
  if (!ticket.hidden) hideTicket();
  resetBallVisual();
  charging = true;
  dragStartY = clientY;
  pull = 0;
  machine.setPull(0);
  meterFill.style.width = '0%';
  document.body.classList.add('is-charging');
  hint.style.opacity = '0';
};

const endPull = () => {
  if (!charging) return;
  charging = false;
  document.body.classList.remove('is-charging');
  if (pull > 0.12) launch(pull);
  else {
    machine.setPull(0);
    meterFill.style.width = '0%';
    pull = 0;
  }
};

stageHit.addEventListener('pointerdown', (event) => {
  if (event.button !== 0 && event.pointerType === 'mouse') return;
  if (physics.ball.active) return;
  pointerId = event.pointerId;
  stageHit.setPointerCapture(event.pointerId);
  startPull(event.clientY);
  event.preventDefault();
});

stageHit.addEventListener('pointermove', (event) => {
  if (!charging || event.pointerId !== pointerId) return;
  const distance = event.clientY - dragStartY;
  setPullVisual(clamp(distance / 170, 0, 1));
});

stageHit.addEventListener('pointerup', (event) => {
  if (event.pointerId !== pointerId) return;
  pointerId = null;
  endPull();
  event.preventDefault();
});

stageHit.addEventListener('pointercancel', () => {
  pointerId = null;
  endPull();
});

stageHit.addEventListener('keydown', (event) => {
  if (event.key === ' ' || event.key === 'Spacebar') {
    event.preventDefault();
    if (event.repeat || charging || physics.ball.active) return;
    keyCharging = true;
    charging = true;
    pull = 0;
    machine.setPull(0);
    document.body.classList.add('is-charging');
    hint.style.opacity = '0';
    return;
  }

  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    nudge(event.key === 'ArrowLeft' ? -1 : 1);
  }
});

stageHit.addEventListener('keyup', (event) => {
  if (event.key !== ' ' && event.key !== 'Spacebar') return;
  if (!keyCharging) return;
  event.preventDefault();
  keyCharging = false;
  charging = false;
  document.body.classList.remove('is-charging');
  launch(pull > 0.12 ? pull : 1);
});

stageHit.addEventListener('focus', () => {
  if (!document.body.classList.contains('has-launched')) hint.style.opacity = '1';
});

const autoPull = () => {
  if (physics.ball.active) return;
  hideTicket();
  resetBallVisual();
  if (autoTween) autoTween.kill();
  const proxy = { value: 0 };
  document.body.classList.add('is-charging');
  autoTween = gsap.to(proxy, {
    value: 1,
    duration: reducedMotion ? 0.01 : 0.5,
    ease: 'power2.inOut',
    onUpdate: () => {
      setPullVisual(proxy.value);
    },
    onComplete: () => {
      document.body.classList.remove('is-charging');
      machine.setPull(0);
      launch(1);
    },
  });
};

launchButton.addEventListener('click', autoPull);

soundButton.addEventListener('click', async () => {
  const enabled = await audio.toggle();
  soundButton.textContent = enabled ? 'Sound on' : 'Sound off';
  soundButton.setAttribute('aria-pressed', String(enabled));
});

window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !ticket.hidden) {
    hideTicket();
    resetForNext();
  }
});

// -----------------------------------------------------------------------------
// Camera and resize
// -----------------------------------------------------------------------------

const pointer = { x: 0, y: 0 };

window.addEventListener('pointermove', (event) => {
  pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
  pointer.y = (event.clientY / window.innerHeight) * 2 - 1;
});

const layout = () => {
  const mobile = window.innerWidth <= 960;
  const width = window.innerWidth;
  const height = window.innerHeight;

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, coarsePointer ? 1.6 : 2));
  renderer.setSize(width, height);
  camera.aspect = width / height;
  camera.fov = mobile ? 32 : 30;
  camera.updateProjectionMatrix();

  if (mobile) {
    machine.group.scale.setScalar(0.7);
    machine.group.position.x = 0;
    machine.group.position.y = 0;
    baseCamera.set(0, 2.45, 10.5);
    baseTarget.set(0, 2.2, 0);
  } else {
    machine.group.scale.setScalar(1);
    machine.group.position.x = 0.62;
    machine.group.position.y = 0;
    baseCamera.set(0, 1.85, 8.8);
    baseTarget.set(0, 1.58, 0);
  }

  const scale = machine.group.scale.x;
  contactShadow.position.x = machine.group.position.x;
  contactShadow.position.y = 0.002;
  contactShadow.scale.setScalar(scale);
  marqueeGlow.position.set(
    machine.group.position.x,
    3.1 * scale,
    0.9 * scale,
  );
  camera.position.copy(baseCamera);
  camera.lookAt(baseTarget);

  if (firstLayout && !reducedMotion) {
    firstLayout = false;
    gsap.fromTo(
      machine.group.position,
      { y: machine.group.position.y - 0.06 },
      {
        y: machine.group.position.y,
        duration: 0.9,
        ease: 'power3.out',
      },
    );
  }
};

layout();
window.addEventListener('resize', layout);

// -----------------------------------------------------------------------------
// Render loop
// -----------------------------------------------------------------------------

let lastTime = performance.now();

const updateTrail = () => {
  const active = physics.ball.active;
  if (!active) {
    for (const sprite of trail) {
      sprite.material.opacity *= 0.86;
      if (sprite.material.opacity < 0.01) sprite.visible = false;
    }
    return;
  }

  trailPositions.pop();
  trailPositions.unshift({ x: ball.position.x, y: ball.position.y });
  trail.forEach((sprite, index) => {
    const position = trailPositions[index];
    sprite.visible = true;
    sprite.position.set(position.x, position.y, MACHINE.ballZ + 0.02);
    sprite.material.opacity = (1 - index / trail.length) * 0.22;
    sprite.scale.setScalar(0.1 - index * 0.005);
  });
};

const frame = (time) => {
  const dt = Math.min((time - lastTime) / 1000, 0.05);
  lastTime = time;

  if (document.hidden) return;

  if (keyCharging) {
    setPullVisual(Math.min(1, pull + dt * 1.55));
  }

  physics.step(dt);

  if (physics.ball.active) {
    ball.position.x = physics.ball.x;
    ball.position.y = physics.ball.y;
    ball.position.z = MACHINE.ballZ;
    ball.rotation.x += physics.ball.vy * dt * 2.1;
    ball.rotation.y += physics.ball.vx * dt * 2.1;
  }

  updateTrail();
  updateSparks(dt);
  machine.update(time / 1000, reducedMotion);

  if (!reducedMotion) {
    camera.position.x = damp(camera.position.x, baseCamera.x + pointer.x * 0.07, 3.2, dt);
    camera.position.y = damp(camera.position.y, baseCamera.y - pointer.y * 0.045, 3.2, dt);
    camera.position.z = damp(camera.position.z, baseCamera.z, 3.2, dt);
    camera.lookAt(baseTarget);
  }

  renderer.render(scene, camera);
};

renderer.setAnimationLoop(frame);

// Regenerate the printed textures once the display and mono faces are ready.
if (document.fonts?.ready) {
  document.fonts.ready.then(() => {
    machine.refitTextures();
    machine.setCount(collected.size, totalProjects);
  });
}

// Debug handle for the prototype. Remove for production.
window.__pachinko = {
  physics,
  machine,
  launch,
  resetForNext,
  setPullVisual,
  get collected() {
    return [...collected];
  },
  get state() {
    return state;
  },
};

// Pause the loop when the tab is hidden, and pick up cleanly when it returns.
document.addEventListener('visibilitychange', () => {
  lastTime = performance.now();
});
