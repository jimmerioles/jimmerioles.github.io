import * as THREE from 'three';
import gsap from 'gsap';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import WebGL from 'three/addons/capabilities/WebGL.js';
import { createZoetrope } from './zoetrope.js';
import { createReels } from './reels.js';
import {
  makeCounter,
  makeDustTexture,
  makeFloorTexture,
  makePlaqueTexture,
  makeWoodTexture,
} from './textures.js';
import { getProject } from './projects.js';

const TAU = Math.PI * 2;
const STEP = TAU / 24;

const canvas = document.getElementById('stage');
const loading = document.getElementById('loading');
const fallback = document.getElementById('fallback');
const dragSurface = document.getElementById('drag-surface');
const ticksEl = document.getElementById('ticks');
const frameValue = document.getElementById('frame-value');
const reelLabel = document.getElementById('reel-label');
const reelName = document.getElementById('reel-name');
const reelMeta = document.getElementById('reel-meta');
const spinButton = document.getElementById('spin');
const reelButton = document.getElementById('reel');
const drawButton = document.getElementById('draw');
const soundButton = document.getElementById('sound');
const dialog = document.getElementById('card');
const cardKicker = document.getElementById('card-kicker');
const cardTitle = document.getElementById('card-title');
const cardMeta = document.getElementById('card-meta');
const cardBlurb = document.getElementById('card-blurb');
const cardTags = document.getElementById('card-tags');
const cardLink = document.getElementById('card-link');
const cardClose = document.getElementById('card-close');
const cardBack = document.getElementById('card-back');
const controls = document.querySelector('.controls');

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let zoetrope = null;
let reels = [];
let currentReel = 0;

const ticks = [];
for (let i = 0; i < 24; i += 1) {
  const tick = document.createElement('span');
  tick.className = 'tick';
  ticksEl.appendChild(tick);
  ticks.push(tick);
}
ticks[0].classList.add('is-active');

window.addEventListener(
  'scroll',
  () => {
    controls.classList.toggle('is-hidden', window.scrollY > window.innerHeight * 0.85);
  },
  { passive: true },
);

class Sound {
  constructor() {
    this.ctx = null;
    this.on = false;
    this.nodes = [];
  }

  async toggle() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') await this.ctx.resume();
    this.on = !this.on;
    if (this.on) this.start();
    else this.stop();
    return this.on;
  }

  start() {
    const ctx = this.ctx;
    const master = ctx.createGain();
    master.gain.value = 0.045;
    master.connect(ctx.destination);

    const hum = ctx.createOscillator();
    hum.type = 'sine';
    hum.frequency.value = 57;
    const humGain = ctx.createGain();
    humGain.gain.value = 0.55;
    hum.connect(humGain);
    humGain.connect(master);
    hum.start();

    const air = ctx.createOscillator();
    air.type = 'triangle';
    air.frequency.value = 114;
    const airGain = ctx.createGain();
    airGain.gain.value = 0.08;
    air.connect(airGain);
    airGain.connect(master);
    air.start();

    this.nodes = [hum, air, humGain, airGain, master];
  }

  stop() {
    for (const node of this.nodes) {
      try {
        node.stop?.();
      } catch {
        // The gains do not have stop().
      }
      try {
        node.disconnect?.();
      } catch {
        // Already disconnected.
      }
    }
    this.nodes = [];
  }

  blip(frequency, duration, volume) {
    if (!this.on || !this.ctx) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  }

  click() {
    this.blip(420, 0.035, 0.03);
  }

  tick() {
    this.blip(1600, 0.018, 0.01);
  }

  open() {
    this.blip(180, 0.16, 0.028);
  }
}

const sound = new Sound();

function getFraming() {
  const aspect = window.innerWidth / window.innerHeight;
  if (aspect < 0.9) {
    return {
      pos: new THREE.Vector3(0, 3.2, 7.8),
      target: new THREE.Vector3(0, 2.28, 0),
    };
  }
  return {
    pos: new THREE.Vector3(-1.1, 2.3, 6.4),
    target: new THREE.Vector3(-1.1, 1.0, 0),
  };
}

async function loadFonts() {
  if (!document.fonts) return;
  const ready = Promise.all([
    document.fonts.load('600 62px "Bodoni Moda"'),
    document.fonts.load('500 16px "DM Mono"'),
    document.fonts.load('400 14px "Inter"'),
  ]).then(() => document.fonts.ready);

  await Promise.race([
    ready,
    new Promise((resolve) => {
      window.setTimeout(resolve, 2200);
    }),
  ]);
}

function openDialog(project) {
  if (!project || dialog.open) return;

  const isStudy = project.no.startsWith('S');
  cardKicker.textContent = `${isStudy ? 'Study' : 'Case study'} / ${project.no}`;
  cardTitle.textContent = project.title;
  cardMeta.textContent = `${project.year} / ${project.discipline}`;
  cardBlurb.textContent = project.blurb;
  cardTags.innerHTML = project.tags.map((tag) => `<li>${tag}</li>`).join('');
  cardLink.href = isStudy ? '#index' : `#project-${project.id}`;
  cardLink.firstChild.textContent = isStudy ? 'Back to the index ' : 'View in the index ';

  dialog.showModal();
}

function updateReelUI(index) {
  const reel = reels[index];
  reelLabel.textContent = `Reel ${String(index + 1).padStart(2, '0')}`;
  reelName.textContent = reel.name;
  reelMeta.textContent = reel.meta;
}

async function boot() {
  if (!WebGL.isWebGL2Available()) {
    fallback.hidden = false;
    loading.classList.add('is-hidden');
    return;
  }

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0d0b09);
  scene.fog = new THREE.Fog(0x0d0b09, 8.5, 18);

  let framing = getFraming();
  const camera = new THREE.PerspectiveCamera(
    30,
    window.innerWidth / window.innerHeight,
    0.1,
    60,
  );
  camera.position.copy(framing.pos);
  camera.lookAt(framing.target);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const env = pmrem.fromScene(room, 0.04);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.32;

  const hemi = new THREE.HemisphereLight(0x8a7458, 0x0a0908, 0.34);
  scene.add(hemi);

  const spot = new THREE.SpotLight(0xffd6a0, 220, 16, Math.PI / 7, 0.5, 1.6);
  spot.position.set(2, 5.6, 3);
  spot.target.position.set(0, 1.1, 0);
  spot.castShadow = true;
  spot.shadow.mapSize.set(2048, 2048);
  spot.shadow.bias = -0.0006;
  spot.shadow.normalBias = 0.02;
  spot.shadow.camera.near = 0.5;
  spot.shadow.camera.far = 16;
  scene.add(spot, spot.target);

  const rim = new THREE.DirectionalLight(0x8fb4ff, 1.3);
  rim.position.set(-3.5, 3.2, -2.5);
  scene.add(rim);

  const fill = new THREE.PointLight(0xffc98a, 8, 4.5, 2);
  fill.position.set(1.5, 1.8, 2.6);
  scene.add(fill);

  const floorTexture = makeFloorTexture();
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(10, 96),
    new THREE.MeshStandardMaterial({
      map: floorTexture,
      roughness: 0.95,
      metalness: 0.04,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const dustGeometry = new THREE.BufferGeometry();
  const positions = new Float32Array(420 * 3);
  for (let i = 0; i < 420; i += 1) {
    positions[i * 3] = (Math.random() - 0.5) * 7;
    positions[i * 3 + 1] = Math.random() * 3.5 + 0.2;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 4;
  }
  dustGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const dust = new THREE.Points(
    dustGeometry,
    new THREE.PointsMaterial({
      map: makeDustTexture(),
      size: 0.028,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      color: 0xffd9a0,
    }),
  );
  scene.add(dust);

  await loadFonts();

  const woodTexture = makeWoodTexture();
  const plaqueTexture = makePlaqueTexture();
  const counter = makeCounter();
  reels = createReels();

  zoetrope = createZoetrope({
    woodTexture,
    plaqueTexture,
    counter,
    reels,
  });
  scene.add(zoetrope.group);

  updateReelUI(0);

  let angle = 0;
  let velocity = 0;
  let dragging = false;
  let lastX = 0;
  let hasInteracted = false;
  let autoSpin = !reduceMotion;
  let currentFrame = 0;
  let lastTick = 0;

  const pointer = new THREE.Vector2(0, 0);
  window.addEventListener('pointermove', (event) => {
    pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (event.clientY / window.innerHeight) * 2 - 1;
  });

  function spin() {
    hasInteracted = true;
    autoSpin = false;
    velocity += 4.2;
    sound.click();
    dragSurface.focus();
  }

  function changeReel() {
    if (!zoetrope) return;
    hasInteracted = true;
    autoSpin = false;
    currentReel = (currentReel + 1) % reels.length;
    zoetrope.setReel(currentReel);
    updateReelUI(currentReel);
    velocity += 0.7;
    sound.click();
  }

  function drawCard() {
    if (!zoetrope) return;
    hasInteracted = true;
    autoSpin = false;
    const { frameIndex } = zoetrope.getState();
    const project = zoetrope.getCard(frameIndex);
    zoetrope.openDrawer(project, frameIndex);
    sound.open();
    window.setTimeout(() => openDialog(project), 360);
  }

  spinButton.addEventListener('click', spin);
  reelButton.addEventListener('click', changeReel);
  drawButton.addEventListener('click', drawCard);

  soundButton.addEventListener('click', async () => {
    const on = await sound.toggle();
    soundButton.textContent = on ? 'Sound on' : 'Sound off';
    soundButton.setAttribute('aria-pressed', String(on));
  });

  dragSurface.addEventListener('pointerdown', (event) => {
    dragging = true;
    hasInteracted = true;
    autoSpin = false;
    lastX = event.clientX;
    dragSurface.setPointerCapture(event.pointerId);
    dragSurface.focus();
  });

  dragSurface.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const dx = event.clientX - lastX;
    lastX = event.clientX;
    angle += dx * 0.008;
    velocity = THREE.MathUtils.clamp(dx * 0.35, -9, 9);
  });

  const endDrag = (event) => {
    dragging = false;
    if (event?.pointerId !== undefined) {
      try {
        dragSurface.releasePointerCapture(event.pointerId);
      } catch {
        // The pointer was already released.
      }
    }
  };

  dragSurface.addEventListener('pointerup', endDrag);
  dragSurface.addEventListener('pointercancel', endDrag);

  dragSurface.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();

    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      hasInteracted = true;
      autoSpin = false;

      if (reduceMotion) {
        angle += event.key === 'ArrowLeft' ? STEP : -STEP;
        velocity = 0;
      } else {
        velocity += event.key === 'ArrowLeft' ? -1.7 : 1.7;
      }
    }

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      drawCard();
    }

    if (key === 'r') {
      event.preventDefault();
      changeReel();
    }
  });

  cardClose.addEventListener('click', () => dialog.close());
  cardBack.addEventListener('click', () => dialog.close());
  cardLink.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => zoetrope?.closeDrawer());

  document.querySelectorAll('[data-project]').forEach((button) => {
    button.addEventListener('click', () => {
      openDialog(getProject(button.dataset.project));
    });
  });

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    framing = getFraming();
  });

  const timer = new THREE.Timer();

  function animate(timestamp) {
    timer.update(timestamp);
    const dt = Math.min(timer.getDelta(), 0.05);
    const time = timer.getElapsed();

    if (autoSpin && !hasInteracted && !dragging) {
      velocity += (0.7 - velocity) * Math.min(1, dt * 1.6);
    }

    if (!dragging) {
      angle += velocity * dt;
      velocity *= Math.exp(-0.5 * dt);
      if (Math.abs(velocity) < 0.012) velocity = 0;
    }

    zoetrope.drum.rotation.y = angle;

    const frame = ((Math.round(-angle / STEP) % 24) + 24) % 24;
    if (frame !== currentFrame) {
      ticks[currentFrame]?.classList.remove('is-active');
      currentFrame = frame;
      ticks[currentFrame].classList.add('is-active');
      frameValue.textContent = String(frame + 1).padStart(2, '0');
      zoetrope.setFrame(frame);

      if (sound.on && Math.abs(velocity) < 2 && time - lastTick > 0.06) {
        sound.tick();
        lastTick = time;
      }
    }

    const targetX = framing.pos.x + pointer.x * 0.14;
    const targetY = framing.pos.y - pointer.y * 0.07;
    camera.position.x += (targetX - camera.position.x) * Math.min(1, dt * 4);
    camera.position.y += (targetY - camera.position.y) * Math.min(1, dt * 4);
    camera.lookAt(framing.target);

    dust.rotation.y += dt * 0.008;

    renderer.render(scene, camera);
  }

  window.__zoetrope = {
    scene,
    camera,
    renderer,
    zoetrope,
    get state() {
      return zoetrope.getState();
    },
    setAngle(value) {
      angle = value;
      velocity = 0;
      hasInteracted = true;
      autoSpin = false;
    },
    setReel(index) {
      currentReel = ((index % reels.length) + reels.length) % reels.length;
      zoetrope.setReel(currentReel);
      updateReelUI(currentReel);
    },
    openCard: drawCard,
  };

  renderer.setAnimationLoop(animate);

  window.requestAnimationFrame(() => {
    loading.classList.add('is-hidden');
  });
}

boot().catch((error) => {
  console.error(error);
  fallback.hidden = false;
  loading.classList.add('is-hidden');
});
