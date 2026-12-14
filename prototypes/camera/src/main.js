import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import gsap from 'gsap';
import { createMaterials } from './materials.js';
import { buildCamera } from './build-camera.js';
import { buildDiorama } from './build-diorama.js';

const bgCanvas = document.querySelector('#bg-stage');
const fgCanvas = document.querySelector('#stage');
const cover = document.querySelector('#cover');
const focusInput = document.querySelector('#focus-range');
const focusMarker = document.querySelector('#focus-marker');
const focusValue = document.querySelector('#focus-value');
const shutterButton = document.querySelector('#shutter');
const soundButton = document.querySelector('#sound');
const soundLabel = document.querySelector('#sound-label');
const print = document.querySelector('#print');
const printImage = document.querySelector('#print-image');
const againButton = document.querySelector('#again');
const enterLink = document.querySelector('.print__enter');
const flash = document.querySelector('#flash');
const hint = document.querySelector('#hint');
const workSection = document.querySelector('#work');

const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const isCompact = () => window.innerWidth < 720;

const state = {
  focus: 0.32,
  targetFocus: 0.32,
  aperture: 1,
  shooting: false,
  sound: false,
  reducedMotion: reducedMotionQuery.matches,
  pointerX: 0,
  pointerY: 0,
  pointerTargetX: 0,
  pointerTargetY: 0,
};

const focusStops = [
  { at: 0, label: '0.8 m' },
  { at: 0.18, label: '1 m' },
  { at: 0.42, label: '1.5 m' },
  { at: 0.7, label: '3 m' },
  { at: 0.97, label: '∞' },
];

function clamp(value, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value));
}

function focusLabel(value) {
  let label = focusStops[0].label;
  for (const stop of focusStops) {
    if (value >= stop.at) label = stop.label;
  }
  return label;
}

function waitForFonts() {
  const timeout = new Promise((resolve) => setTimeout(resolve, 1200));
  return Promise.race([document.fonts.ready, timeout]);
}

function makeEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  return environment;
}

await waitForFonts();

const materials = createMaterials();
const diorama = buildDiorama(materials);
const cameraModel = buildCamera(materials);

// buildCamera models the lens on local -Z. A plain Object3D.lookAt points
// local +Z at the target, so the model is flipped inside a rig.
const cameraRig = new THREE.Group();
cameraModel.group.rotation.y = Math.PI;
cameraRig.add(cameraModel.group);

const bgRenderer = new THREE.WebGLRenderer({
  canvas: bgCanvas,
  antialias: true,
  alpha: false,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: true,
});

const fgRenderer = new THREE.WebGLRenderer({
  canvas: fgCanvas,
  antialias: true,
  alpha: true,
  powerPreference: 'high-performance',
});

const pixelRatio = Math.min(window.devicePixelRatio || 1, isCompact() ? 1.6 : 2);
bgRenderer.setPixelRatio(pixelRatio);
fgRenderer.setPixelRatio(pixelRatio);
bgRenderer.setClearColor(0x0b0a09, 1);
fgRenderer.setClearColor(0x000000, 0);

[bgRenderer, fgRenderer].forEach((renderer) => {
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
});

bgRenderer.toneMappingExposure = 1.08;
fgRenderer.toneMappingExposure = 1.18;
bgRenderer.shadowMap.enabled = true;
bgRenderer.shadowMap.type = THREE.PCFShadowMap;

const bgScene = diorama.scene;
const fgScene = new THREE.Scene();
fgScene.add(cameraRig);

bgScene.environment = makeEnvironment(bgRenderer);
fgScene.environment = makeEnvironment(fgRenderer);
bgScene.environmentIntensity = 0.34;
fgScene.environmentIntensity = 0.95;

const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 60);
const base = {
  x: 0,
  y: 0.25,
  z: 6.2,
  target: new THREE.Vector3(0, -0.35, 0),
};
camera.position.set(base.x, base.y, base.z);
camera.lookAt(base.target);

// The print is framed through the lens, not from the viewer's position.
const captureCamera = new THREE.PerspectiveCamera(30, 4 / 3, 0.1, 40);
captureCamera.position.set(-0.92, -0.32, 4.2);
captureCamera.lookAt(-0.92, -1.16, 0.92);

// Foreground studio lights. The camera body is black, so most of its shape
// comes from the environment and a single hard key.
const key = new THREE.SpotLight(0xffdfb8, 240, 14, 0.62, 0.85, 1.6);
key.position.set(-2.8, 4.8, 4.2);
key.target.position.set(1.3, -0.9, 0.2);
fgScene.add(key);
fgScene.add(key.target);

const rim = new THREE.PointLight(0x9cb4ff, 34, 12, 2);
rim.position.set(4.0, 1.8, -2.4);
fgScene.add(rim);

const fill = new THREE.PointLight(0xffa878, 22, 12, 2);
fill.position.set(-4.0, 0.6, 2.0);
fgScene.add(fill);

const frontFill = new THREE.PointLight(0xffd7b0, 16, 9, 2);
frontFill.position.set(3.0, 1.4, 4.0);
fgScene.add(frontFill);

fgScene.add(new THREE.AmbientLight(0xffffff, 0.28));

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let drag = null;
let lastBlur = -1;
let lastMarker = -1;
let lastLabel = '';
let audioContext = null;

function layout() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const compact = isCompact();

  bgRenderer.setSize(width, height, false);
  fgRenderer.setSize(width, height, false);
  camera.aspect = width / height;

  if (compact) {
    camera.fov = 50;
    base.x = -0.28;
    base.y = 0.1;
    base.z = 6.8;
    base.target.set(0, -0.55, 0);
    cameraRig.position.set(0.5, -0.98, 0.12);
    cameraRig.scale.setScalar(0.72);
    cameraRig.lookAt(-1.45, -1.15, 1.15);
  } else {
    camera.fov = 38;
    base.x = 0;
    base.y = 0.25;
    base.z = 6.2;
    base.target.set(0, -0.35, 0);
    cameraRig.position.set(1.5, -0.8, 0.35);
    cameraRig.scale.setScalar(1);
    cameraRig.lookAt(-1.45, -1.12, 1.25);
  }

  camera.updateProjectionMatrix();
  camera.position.set(base.x, base.y, base.z);
  camera.lookAt(base.target);

  diorama.contactShadow.position.set(
    cameraRig.position.x,
    -1.49,
    cameraRig.position.z,
  );
  diorama.contactShadow.scale.setScalar(compact ? 0.78 : 1);
}

function updateHud() {
  const marker = state.focus * 100;
  if (Math.abs(marker - lastMarker) > 0.08) {
    focusMarker.style.left = `${marker}%`;
    lastMarker = marker;
  }

  const label = focusLabel(state.focus);
  if (label !== lastLabel) {
    focusValue.textContent = label;
    focusInput.setAttribute('aria-valuetext', label);
    lastLabel = label;
  }

  const blur = Math.pow(1 - state.focus, 1.5) * 20;
  if (Math.abs(blur - lastBlur) > 0.03) {
    bgCanvas.style.filter = `blur(${blur.toFixed(2)}px) saturate(${(0.86 + state.focus * 0.14).toFixed(3)})`;
    lastBlur = blur;
  }
}

function hitsAt(event) {
  const rect = fgCanvas.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  return raycaster.intersectObject(cameraRig, true);
}

function hitKind(object) {
  let node = object;
  while (node) {
    if (node === cameraModel.shutterButton || node.name === 'shutterTop') {
      return 'shutter';
    }
    if (node === cameraModel.focusRing) {
      return 'focus';
    }
    node = node.parent;
  }
  return null;
}

function dismissHint() {
  if (hint.style.opacity === '0') return;
  hint.style.opacity = '0';
}

function ensureAudio() {
  if (!audioContext) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    audioContext = new AudioCtx();
  }
  if (audioContext.state === 'suspended') audioContext.resume();
  return audioContext;
}

function playShutter() {
  if (!state.sound) return;
  const ctx = ensureAudio();
  if (!ctx) return;

  const now = ctx.currentTime;
  const length = Math.floor(ctx.sampleRate * 0.09);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);

  for (let i = 0; i < length; i += 1) {
    const t = i / length;
    data[i] = (Math.random() * 2 - 1) * Math.exp(-t * 13) * 0.62;
  }

  const source = ctx.createBufferSource();
  source.buffer = buffer;

  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = 2100;
  band.Q.value = 1.15;

  const gain = ctx.createGain();
  gain.gain.value = 0.2;

  source.connect(band).connect(gain).connect(ctx.destination);
  source.start(now);

  const clack = ctx.createOscillator();
  clack.type = 'triangle';
  clack.frequency.setValueAtTime(170, now);
  clack.frequency.exponentialRampToValueAtTime(64, now + 0.075);

  const clackGain = ctx.createGain();
  clackGain.gain.setValueAtTime(0.11, now);
  clackGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);

  clack.connect(clackGain).connect(ctx.destination);
  clack.start(now);
  clack.stop(now + 0.11);
}

function flashScreen() {
  if (state.reducedMotion) return;
  gsap.fromTo(
    flash,
    { opacity: 0 },
    {
      opacity: 0.9,
      duration: 0.055,
      ease: 'power2.in',
      onComplete: () => {
        gsap.to(flash, { opacity: 0, duration: 0.55, ease: 'power2.out' });
      },
    },
  );
}

function captureFrame() {
  const size = bgRenderer.getSize(new THREE.Vector2());
  const pixelRatio = bgRenderer.getPixelRatio();
  const shadowVisible = diorama.contactShadow.visible;

  diorama.contactShadow.visible = false;
  bgRenderer.setPixelRatio(1);
  bgRenderer.setSize(1200, 900, false);
  bgRenderer.render(bgScene, captureCamera);
  const image = bgRenderer.domElement.toDataURL('image/jpeg', 0.92);

  bgRenderer.setPixelRatio(pixelRatio);
  bgRenderer.setSize(size.x, size.y, false);
  diorama.contactShadow.visible = shadowVisible;

  return image;
}

async function shoot() {
  if (state.shooting) return;
  state.shooting = true;
  dismissHint();

  if (state.sound) playShutter();

  gsap.to(cameraModel.shutterGroup.position, {
    y: 0.775,
    duration: 0.07,
    yoyo: true,
    repeat: 1,
    ease: 'power2.inOut',
  });

  await gsap.to(state, {
    aperture: 0,
    duration: state.reducedMotion ? 0 : 0.3,
    ease: 'power2.in',
  });

  flashScreen();
  const image = captureFrame();

  await gsap.to(state, {
    aperture: 1,
    duration: state.reducedMotion ? 0 : 0.62,
    delay: state.reducedMotion ? 0 : 0.08,
    ease: 'power2.out',
  });

  printImage.src = image;
  print.hidden = false;
  print.classList.remove('is-visible');
  void print.offsetWidth;
  print.classList.add('is-visible');
  enterLink.focus({ preventScroll: true });
  state.shooting = false;
}

function closePrint() {
  print.classList.remove('is-visible');
  print.hidden = true;
  shutterButton.focus({ preventScroll: true });
}

focusInput.addEventListener('input', () => {
  state.targetFocus = Number(focusInput.value) / 100;
  if (state.reducedMotion) state.focus = state.targetFocus;
  dismissHint();
});

shutterButton.addEventListener('click', shoot);

soundButton.addEventListener('click', () => {
  state.sound = !state.sound;
  soundButton.setAttribute('aria-pressed', String(state.sound));
  soundLabel.textContent = state.sound ? 'ON' : 'OFF';
  if (state.sound) ensureAudio();
});

againButton.addEventListener('click', closePrint);
enterLink.addEventListener('click', closePrint);

cover.addEventListener('pointerdown', (event) => {
  if (event.button !== 0) return;
  if (event.target.closest('button, a, input, label')) return;

  const hits = hitsAt(event);
  let kind = null;
  for (const hit of hits) {
    kind = hitKind(hit.object);
    if (kind) break;
  }

  if (kind === 'shutter') {
    shoot();
    return;
  }

  if (kind === 'focus') {
    drag = {
      startX: event.clientX,
      startFocus: state.targetFocus,
      pointerId: event.pointerId,
    };
    cover.setPointerCapture(event.pointerId);
    cover.style.cursor = 'ew-resize';
    dismissHint();
  }
});

cover.addEventListener('pointermove', (event) => {
  if (!drag) return;
  const delta = (event.clientX - drag.startX) / 340;
  state.targetFocus = clamp(drag.startFocus + delta);
  focusInput.value = String(Math.round(state.targetFocus * 100));
});

function endDrag(event) {
  if (!drag) return;
  if (cover.hasPointerCapture?.(event.pointerId)) {
    cover.releasePointerCapture(event.pointerId);
  }
  drag = null;
  cover.style.cursor = '';
}

cover.addEventListener('pointerup', endDrag);
cover.addEventListener('pointercancel', endDrag);

window.addEventListener('pointermove', (event) => {
  state.pointerTargetX = (event.clientX / window.innerWidth - 0.5) * 2;
  state.pointerTargetY = (event.clientY / window.innerHeight - 0.5) * 2;
});

window.addEventListener('keydown', (event) => {
  if (event.code !== 'Space') return;
  const tag = document.activeElement?.tagName;
  if (tag === 'INPUT' || tag === 'BUTTON' || tag === 'A' || tag === 'TEXTAREA') {
    return;
  }
  event.preventDefault();
  shoot();
});

reducedMotionQuery.addEventListener('change', (event) => {
  state.reducedMotion = event.matches;
  if (event.matches) {
    state.focus = 1;
    state.targetFocus = 1;
    focusInput.value = '100';
  }
});

const workObserver = new IntersectionObserver(
  ([entry]) => {
    document.body.classList.toggle('is-work', entry.isIntersecting);
  },
  { rootMargin: '0px 0px -15% 0px', threshold: 0 },
);
workObserver.observe(workSection);

window.addEventListener('resize', layout);

layout();

if (state.reducedMotion) {
  state.focus = 1;
  state.targetFocus = 1;
  focusInput.value = '100';
  bgCanvas.style.filter = 'none';
  lastBlur = 0;
}

const clock = { last: performance.now() };
let firstFrame = true;

function frame(now) {
  const delta = Math.min((now - clock.last) / 1000, 0.05);
  clock.last = now;
  const ease = 1 - Math.exp(-7 * delta);

  state.focus += (state.targetFocus - state.focus) * ease;
  state.pointerX += (state.pointerTargetX - state.pointerX) * ease;
  state.pointerY += (state.pointerTargetY - state.pointerY) * ease;

  camera.position.x = base.x + state.pointerX * 0.12;
  camera.position.y = base.y - state.pointerY * 0.08;
  camera.lookAt(base.target);

  cameraModel.focusRing.rotation.z = -0.5 + state.focus * 2.2;
  cameraModel.focusMarker.position.x = THREE.MathUtils.lerp(-0.21, 0.21, state.focus);
  cameraModel.apertureMaterial.uniforms.uOpen.value = state.aperture;
  cameraModel.apertureMaterial.uniforms.uRot.value = (1 - state.aperture) * 0.45;

  updateHud();
  diorama.update(delta);

  if (!document.body.classList.contains('is-work')) {
    bgRenderer.render(bgScene, camera);
    fgRenderer.render(fgScene, camera);
  }

  if (firstFrame) {
    firstFrame = false;
    document.body.classList.add('is-ready');
    cover.classList.add('is-ready');
    if (!state.reducedMotion) {
      const restY = cameraRig.position.y;
      gsap.from(cameraRig.position, {
        y: restY - 0.28,
        duration: 1.5,
        ease: 'power3.out',
        delay: 0.1,
      });
    }
  }

  requestAnimationFrame(frame);
}

if (import.meta.env.DEV) {
  window.__cameraDebug = {
    state,
    cameraModel,
    cameraRig,
    camera,
    diorama,
    hitAt: (x, y) => {
      const rect = fgCanvas.getBoundingClientRect();
      pointer.x = ((x - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((y - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      return raycaster
        .intersectObject(cameraRig, true)
        .slice(0, 6)
        .map((hit) => ({
          name: hit.object.name,
          type: hit.object.type,
          kind: hitKind(hit.object),
          distance: Number(hit.distance.toFixed(3)),
        }));
    },
  };
}

requestAnimationFrame(frame);
