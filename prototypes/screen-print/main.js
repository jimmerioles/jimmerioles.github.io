import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  createTableTexture,
  createMatTexture,
  createPaperTexture,
  createWoodTexture,
  createMeshTexture,
  createGlowTexture,
  createSoftShadowTexture,
  createLabelTexture,
} from './textures.js';
import { createArtworkTexture } from './print-artwork.js';

const PAPER_W = 5.6;
const PAPER_D = 7.6;
const FRAME_W = 6.6;
const FRAME_D = 8.6;
const FRAME_BORDER = 0.5;
const FRAME_Y = 0.45;
const FRAME_BACK = -FRAME_D / 2;

const SCREEN_Z0 = -3.9;
const SCREEN_Z1 = 3.9;
const PRINT_Z0 = -4.0;
const PRINT_Z1 = 3.8;

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isPortrait = () => window.innerWidth / window.innerHeight < 0.85;

const canvas = document.getElementById('stage');
const statusEl = document.getElementById('status');
const hintEl = document.getElementById('hint');
const meterFill = document.getElementById('meterFill');
const pullBtn = document.getElementById('pull');
const resetBtn = document.getElementById('reset');
const enterBtn = document.getElementById('enter');
const soundBtn = document.getElementById('sound');
const nextEl = document.getElementById('next');
const backBtn = document.getElementById('back');

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.02;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#c4bfb3');
scene.fog = new THREE.Fog('#c4bfb3', 19, 36);

const camera = new THREE.PerspectiveCamera(
  30,
  window.innerWidth / window.innerHeight,
  0.1,
  60,
);

const view = { x: 0, y: 10.5, z: 9.5, fov: 30, lookY: 0.2, lookZ: 0 };
const pointer = new THREE.Vector2();
const offset = new THREE.Vector2();
const lookTarget = new THREE.Vector3();

const state = { progress: 0, target: 0 };
let phase = 'idle';
let dragOffset = 0;

function baseView(mode = 'idle') {
  const portrait = isPortrait();
  if (mode === 'printed') {
    return portrait
      ? { x: 0, y: 13.5, z: 12.8, fov: 42, lookY: 0.2, lookZ: 0.4 }
      : { x: 0, y: 12.4, z: 10.8, fov: 30, lookY: 0.2, lookZ: 0.5 };
  }
  return portrait
    ? { x: 0, y: 16, z: 16, fov: 46, lookY: 0.4, lookZ: 0.5 }
    : { x: 0, y: 13.8, z: 12.8, fov: 31, lookY: 0.2, lookZ: 0.7 };
}

function resize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  Object.assign(view, baseView(phase === 'printed' ? 'printed' : 'idle'));
}

/* --------------------------------------------------------------------------
   Lights
   -------------------------------------------------------------------------- */

scene.add(new THREE.HemisphereLight('#fff6e8', '#8a7f6d', 0.82));

const key = new THREE.DirectionalLight('#fff0d6', 3.1);
key.position.set(-5.5, 11, 7);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.left = -8;
key.shadow.camera.right = 8;
key.shadow.camera.top = 9;
key.shadow.camera.bottom = -9;
key.shadow.camera.near = 1;
key.shadow.camera.far = 32;
key.shadow.bias = -0.0004;
key.shadow.normalBias = 0.025;
scene.add(key);

const rim = new THREE.DirectionalLight('#bfd2ff', 1.25);
rim.position.set(6, 5.5, -7);
scene.add(rim);

const fill = new THREE.DirectionalLight('#ffe6c9', 0.55);
fill.position.set(4, 4, 7);
scene.add(fill);

/* --------------------------------------------------------------------------
   Table, paper, print
   -------------------------------------------------------------------------- */

const tableTexture = createTableTexture(renderer);
const table = new THREE.Mesh(
  new THREE.PlaneGeometry(34, 34),
  new THREE.MeshStandardMaterial({
    map: tableTexture,
    roughness: 0.96,
    metalness: 0,
  }),
);
table.rotation.x = -Math.PI / 2;
table.receiveShadow = true;
scene.add(table);

const matTexture = createMatTexture(renderer);
const mat = new THREE.Mesh(
  new RoundedBoxGeometry(8.6, 0.06, 10.6, 3, 0.04),
  new THREE.MeshStandardMaterial({
    map: matTexture,
    roughness: 0.88,
    metalness: 0.02,
  }),
);
mat.position.y = 0.03;
mat.receiveShadow = true;
scene.add(mat);

const paperTexture = createPaperTexture(renderer);

const tin = new THREE.Group();
tin.position.set(5.15, 0, -1.9);
tin.rotation.y = -0.28;
scene.add(tin);

const tinBody = new THREE.Mesh(
  new THREE.CylinderGeometry(0.46, 0.46, 0.34, 32),
  new THREE.MeshStandardMaterial({
    color: '#2b2b2b',
    metalness: 0.65,
    roughness: 0.38,
  }),
);
tinBody.position.y = 0.17;
tinBody.castShadow = true;
tin.add(tinBody);

const tinLid = new THREE.Mesh(
  new THREE.CylinderGeometry(0.48, 0.48, 0.05, 32),
  new THREE.MeshStandardMaterial({
    color: '#1d2ed6',
    metalness: 0.2,
    roughness: 0.3,
  }),
);
tinLid.position.y = 0.365;
tinLid.castShadow = true;
tin.add(tinLid);

const tinLabel = new THREE.Mesh(
  new THREE.PlaneGeometry(0.66, 0.2),
  new THREE.MeshBasicMaterial({ map: createLabelTexture(renderer) }),
);
tinLabel.rotation.x = -Math.PI / 2;
tinLabel.position.set(0, 0.393, 0.02);
tin.add(tinLabel);

const paper = new THREE.Mesh(
  new THREE.PlaneGeometry(PAPER_W, PAPER_D),
  new THREE.MeshStandardMaterial({
    map: paperTexture,
    color: '#ffffff',
    roughness: 0.92,
    metalness: 0,
  }),
);
paper.rotation.x = -Math.PI / 2;
paper.position.y = 0.07;
paper.receiveShadow = true;
scene.add(paper);

const paperShadow = new THREE.Mesh(
  new THREE.PlaneGeometry(PAPER_W + 0.5, PAPER_D + 0.5),
  new THREE.MeshBasicMaterial({
    map: createSoftShadowTexture(renderer),
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    color: '#000000',
  }),
);
paperShadow.rotation.x = -Math.PI / 2;
paperShadow.position.set(0.06, 0.066, 0.08);
scene.add(paperShadow);

const printUniforms = {
  uMask: { value: null },
  uPaper: { value: paperTexture },
  uInk: { value: new THREE.Color('#1d2ed6') },
  uPrintZ: { value: PRINT_Z0 },
  uOpacity: { value: 1 },
  uWet: { value: 0 },
};

const printMaterial = new THREE.ShaderMaterial({
  uniforms: printUniforms,
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    varying vec3 vWorld;

    void main() {
      vUv = uv;
      vec4 world = modelMatrix * vec4(position, 1.0);
      vWorld = world.xyz;
      gl_Position = projectionMatrix * viewMatrix * world;
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D uMask;
    uniform sampler2D uPaper;
    uniform vec3 uInk;
    uniform float uPrintZ;
    uniform float uOpacity;
    uniform float uWet;

    varying vec2 vUv;
    varying vec3 vWorld;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
    }

    void main() {
      float ink = texture2D(uMask, vUv).a;

      float n = hash(floor(vWorld.xz * 60.0));
      ink = smoothstep(0.32, 0.68, ink + (n - 0.5) * 0.16);

      float feather = 0.035;
      float reveal = 1.0 - smoothstep(uPrintZ - feather, uPrintZ + feather, vWorld.z);

      float edge =
        smoothstep(uPrintZ - 0.16, uPrintZ - 0.02, vWorld.z) *
        (1.0 - smoothstep(uPrintZ - 0.02, uPrintZ + 0.01, vWorld.z));

      vec3 col = mix(uInk, vec3(0.46, 0.55, 1.0), edge * uWet * 0.6);

      float grain = texture2D(uPaper, vUv * vec2(2.0, 3.0)).r;
      col *= 0.94 + grain * 0.08;

      float alpha = ink * reveal * uOpacity;
      if (alpha < 0.002) discard;

      gl_FragColor = vec4(col, alpha);
      #include <colorspace_fragment>
    }
  `,
  transparent: true,
  depthWrite: false,
  polygonOffset: true,
  polygonOffsetFactor: -2,
  polygonOffsetUnits: -2,
});

const print = new THREE.Mesh(new THREE.PlaneGeometry(PAPER_W, PAPER_D), printMaterial);
print.rotation.x = -Math.PI / 2;
print.position.y = 0.081;
scene.add(print);

/* --------------------------------------------------------------------------
   Screen frame
   -------------------------------------------------------------------------- */

function createFrameGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(-FRAME_W / 2, -FRAME_D / 2);
  shape.lineTo(FRAME_W / 2, -FRAME_D / 2);
  shape.lineTo(FRAME_W / 2, FRAME_D / 2);
  shape.lineTo(-FRAME_W / 2, FRAME_D / 2);
  shape.closePath();

  const innerW = FRAME_W / 2 - FRAME_BORDER;
  const innerD = FRAME_D / 2 - FRAME_BORDER;

  const hole = new THREE.Path();
  hole.moveTo(-innerW, -innerD);
  hole.lineTo(innerW, -innerD);
  hole.lineTo(innerW, innerD);
  hole.lineTo(-innerW, innerD);
  hole.closePath();
  shape.holes.push(hole);

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.18,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.035,
    bevelThickness: 0.035,
    curveSegments: 8,
  });
  geometry.rotateX(-Math.PI / 2);
  return geometry;
}

const framePivot = new THREE.Group();
framePivot.position.set(0, FRAME_Y, FRAME_BACK);
scene.add(framePivot);

const frameWood = createWoodTexture(renderer, '#9c7b55');
frameWood.repeat.set(0.5, 0.5);

const frame = new THREE.Mesh(
  createFrameGeometry(),
  new THREE.MeshStandardMaterial({
    map: frameWood,
    roughness: 0.62,
    metalness: 0,
  }),
);
frame.position.z = FRAME_D / 2;
frame.castShadow = true;
frame.receiveShadow = true;
framePivot.add(frame);

const meshTexture = createMeshTexture(renderer);
const screen = new THREE.Mesh(
  new THREE.PlaneGeometry(FRAME_W - FRAME_BORDER * 2, FRAME_D - FRAME_BORDER * 2),
  new THREE.MeshStandardMaterial({
    map: meshTexture,
    color: '#cfc7b6',
    roughness: 0.78,
    metalness: 0.03,
    transparent: true,
    opacity: 0.9,
    depthWrite: true,
  }),
);
screen.rotation.x = -Math.PI / 2;
screen.position.set(0, 0.09, FRAME_D / 2);
screen.castShadow = false;
screen.receiveShadow = true;
framePivot.add(screen);

const ghostUniforms = {
  uMask: { value: null },
  uInk: { value: new THREE.Color('#1d2ed6') },
  uOpacity: { value: 0.16 },
};

const ghost = new THREE.Mesh(
  new THREE.PlaneGeometry(FRAME_W - FRAME_BORDER * 2, FRAME_D - FRAME_BORDER * 2),
  new THREE.ShaderMaterial({
    uniforms: ghostUniforms,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMask;
      uniform vec3 uInk;
      uniform float uOpacity;
      varying vec2 vUv;

      void main() {
        float a = texture2D(uMask, vUv).a;
        a = smoothstep(0.35, 0.65, a) * uOpacity;
        if (a < 0.001) discard;
        gl_FragColor = vec4(uInk, a);
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  }),
);
ghost.rotation.x = -Math.PI / 2;
ghost.position.set(0, 0.096, FRAME_D / 2);
framePivot.add(ghost);

const hingeMaterial = new THREE.MeshStandardMaterial({
  color: '#ac8a55',
  metalness: 0.88,
  roughness: 0.38,
});

const hinge = new THREE.Mesh(
  new THREE.CylinderGeometry(0.055, 0.055, 6.2, 20),
  hingeMaterial,
);
hinge.rotation.z = Math.PI / 2;
hinge.position.set(0, FRAME_Y, FRAME_BACK - 0.02);
hinge.castShadow = true;
scene.add(hinge);

for (const x of [-2.75, 2.75]) {
  const bracket = new THREE.Mesh(
    new RoundedBoxGeometry(0.3, 0.24, 0.42, 3, 0.04),
    hingeMaterial,
  );
  bracket.position.set(x, FRAME_Y - 0.06, FRAME_BACK - 0.02);
  bracket.castShadow = true;
  scene.add(bracket);
}

/* --------------------------------------------------------------------------
   Squeegee
   -------------------------------------------------------------------------- */

const squeegee = new THREE.Group();
squeegee.position.set(0, 0.22, SCREEN_Z0 - FRAME_BACK);
framePivot.add(squeegee);

const rubberMaterial = new THREE.MeshStandardMaterial({
  color: '#171717',
  roughness: 0.92,
  metalness: 0,
});

const aluminiumMaterial = new THREE.MeshStandardMaterial({
  color: '#d3d3d3',
  roughness: 0.24,
  metalness: 0.94,
});

const handleWood = createWoodTexture(renderer, '#4a3222');
const handleMaterial = new THREE.MeshStandardMaterial({
  map: handleWood,
  roughness: 0.48,
  metalness: 0,
});

const blade = new THREE.Mesh(
  new RoundedBoxGeometry(5.8, 0.2, 0.48, 4, 0.05),
  rubberMaterial,
);
blade.castShadow = true;
squeegee.add(blade);

const holder = new THREE.Mesh(
  new RoundedBoxGeometry(5.9, 0.14, 0.6, 4, 0.045),
  aluminiumMaterial,
);
holder.position.y = 0.14;
holder.castShadow = true;
squeegee.add(holder);

const spine = new THREE.Mesh(
  new RoundedBoxGeometry(5.5, 0.06, 0.58, 3, 0.02),
  aluminiumMaterial,
);
spine.position.y = 0.25;
spine.castShadow = true;
squeegee.add(spine);

const handle = new THREE.Mesh(
  new RoundedBoxGeometry(5.2, 0.3, 0.56, 5, 0.11),
  handleMaterial,
);
handle.position.y = 0.4;
handle.castShadow = true;
squeegee.add(handle);

for (const x of [-2.45, 2.45]) {
  const bolt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 0.06, 12),
    aluminiumMaterial,
  );
  bolt.rotation.x = Math.PI / 2;
  bolt.position.set(x, 0.3, 0.3);
  squeegee.add(bolt);
}

const hitArea = new THREE.Mesh(
  new THREE.BoxGeometry(6.4, 1.5, 1.6),
  new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
    colorWrite: false,
  }),
);
hitArea.position.y = 0.35;
squeegee.add(hitArea);

/* --------------------------------------------------------------------------
   Ink pool
   -------------------------------------------------------------------------- */

function createInkGeometry() {
  const shape = new THREE.Shape();
  const half = 2.3;
  const steps = 48;
  const frontY = (u, i) =>
    -(0.55 + Math.sin(u * Math.PI) * 0.95 + Math.sin(i * 0.7) * 0.04);

  shape.moveTo(-half, frontY(0, 0));
  for (let i = 1; i <= steps; i += 1) {
    const u = i / steps;
    shape.lineTo(-half + u * half * 2, frontY(u, i));
  }
  shape.lineTo(half, 0.14);
  shape.lineTo(-half, 0.14);
  shape.closePath();

  const geometry = new THREE.ShapeGeometry(shape, 48);
  geometry.rotateX(-Math.PI / 2);
  return geometry;
}

const inkMaterial = new THREE.MeshPhysicalMaterial({
  color: '#1826c4',
  roughness: 0.08,
  metalness: 0.02,
  clearcoat: 1,
  clearcoatRoughness: 0.04,
  envMapIntensity: 1.8,
});

const inkGroup = new THREE.Group();
inkGroup.position.set(0, 0.1, SCREEN_Z0 - FRAME_BACK + 0.35);
framePivot.add(inkGroup);

const inkGeometry = createInkGeometry();

const inkRim = new THREE.Mesh(
  inkGeometry,
  new THREE.MeshBasicMaterial({
    color: '#0a1470',
    transparent: true,
    opacity: 0.85,
  }),
);
inkRim.position.y = -0.004;
inkRim.scale.set(1.015, 1, 1.02);
inkGroup.add(inkRim);

const inkPool = new THREE.Mesh(inkGeometry, inkMaterial);
inkPool.castShadow = true;
inkGroup.add(inkPool);

const glow = new THREE.Mesh(
  new THREE.PlaneGeometry(3.2, 0.42),
  new THREE.MeshBasicMaterial({
    map: createGlowTexture(renderer),
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    opacity: 0.3,
  }),
);
glow.rotation.x = -Math.PI / 2;
glow.position.set(0.1, 0.006, 0.55);
inkGroup.add(glow);

/* --------------------------------------------------------------------------
   Sound
   -------------------------------------------------------------------------- */

class PressSound {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.source = null;
    this.gain = null;
    this.filter = null;
  }

  async enable() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();
      const length = this.ctx.sampleRate * 2;
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;

      this.source = this.ctx.createBufferSource();
      this.source.buffer = buffer;
      this.source.loop = true;

      this.filter = this.ctx.createBiquadFilter();
      this.filter.type = 'bandpass';
      this.filter.frequency.value = 1100;
      this.filter.Q.value = 0.7;

      this.gain = this.ctx.createGain();
      this.gain.gain.value = 0;

      this.source.connect(this.filter).connect(this.gain).connect(this.ctx.destination);
      this.source.start();
    }
    await this.ctx.resume();
    this.enabled = true;
    return true;
  }

  start() {
    if (!this.enabled || !this.ctx) return;
    this.gain.gain.setTargetAtTime(0.035, this.ctx.currentTime, 0.08);
  }

  setVelocity(velocity) {
    if (!this.enabled || !this.ctx) return;
    const speed = Math.min(Math.abs(velocity) * 0.7, 0.1);
    this.gain.gain.setTargetAtTime(0.018 + speed, this.ctx.currentTime, 0.06);
    this.filter.frequency.setTargetAtTime(
      760 + speed * 8000,
      this.ctx.currentTime,
      0.1,
    );
  }

  stop() {
    if (!this.enabled || !this.ctx) return;
    this.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
  }

  thud() {
    if (!this.enabled || !this.ctx) return;
    const t = this.ctx.currentTime;
    const oscillator = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(95, t);
    oscillator.frequency.exponentialRampToValueAtTime(42, t + 0.22);
    gain.gain.setValueAtTime(0.16, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    oscillator.connect(gain).connect(this.ctx.destination);
    oscillator.start(t);
    oscillator.stop(t + 0.32);
  }
}

const sound = new PressSound();

/* --------------------------------------------------------------------------
   Interaction
   -------------------------------------------------------------------------- */

const raycaster = new THREE.Raycaster();
const dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.02);
const hitPoint = new THREE.Vector3();

function updatePointer(event) {
  pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(event.clientY / window.innerHeight) * 2 + 1;
}

function pointerZ() {
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.ray.intersectPlane(dragPlane, hitPoint);
  return hit ? hit.z : null;
}

function squeegeeWorldZ() {
  return squeegee.position.z + FRAME_BACK;
}

function setStatus(text, mode) {
  statusEl.textContent = text;
  statusEl.dataset.state = mode;
}

function openFrame() {
  if (phase === 'printed') return;
  const hadFocus = document.activeElement === pullBtn;
  phase = 'printed';
  const full = state.target > 0.82;

  setStatus(full ? 'Printed. Nice pull.' : 'A little short. Print again.', 'printed');
  document.body.classList.add('is-printed');
  hintEl.style.opacity = '0';
  pullBtn.hidden = true;
  resetBtn.hidden = false;
  enterBtn.hidden = false;

  if (full) {
    gsap.to(state, {
      target: 1,
      duration: reduceMotion ? 0.2 : 0.45,
      ease: 'power2.out',
    });
  }

  gsap.to(framePivot.rotation, {
    x: -1.47,
    duration: reduceMotion ? 0.35 : 1.1,
    ease: 'power3.inOut',
    delay: 0.12,
  });

  gsap.to(view, {
    ...baseView('printed'),
    duration: reduceMotion ? 0.35 : 1.4,
    ease: 'power3.inOut',
    delay: 0.12,
  });

  gsap.fromTo(
    [resetBtn, enterBtn],
    { y: 8, opacity: 0 },
    {
      y: 0,
      opacity: 1,
      duration: 0.5,
      stagger: 0.08,
      ease: 'power2.out',
      delay: reduceMotion ? 0.1 : 0.7,
    },
  );

  if (hadFocus) resetBtn.focus();

  if (sound.enabled) sound.thud();
}

function resetPrint() {
  if (phase === 'resetting' || phase === 'idle') return;
  const hadFocus = document.activeElement === resetBtn;
  phase = 'resetting';
  document.body.classList.remove('is-printed');

  gsap.to(framePivot.rotation, {
    x: 0,
    duration: reduceMotion ? 0.3 : 0.95,
    ease: 'power3.inOut',
  });

  gsap.to(state, {
    target: 0,
    duration: reduceMotion ? 0.3 : 0.7,
    ease: 'power2.inOut',
  });

  gsap.to(view, {
    ...baseView('idle'),
    duration: reduceMotion ? 0.3 : 1,
    ease: 'power3.inOut',
    onComplete: () => {
      phase = 'idle';
      setStatus('Ready to pull', 'idle');
      hintEl.style.opacity = '1';
      pullBtn.hidden = false;
      resetBtn.hidden = true;
      enterBtn.hidden = true;
      if (hadFocus) pullBtn.focus();
    },
  });
}

function autoPull() {
  if (phase !== 'idle') return;
  phase = 'pulling';
  setStatus('Pulling', 'dragging');
  hintEl.style.opacity = '0';
  if (sound.enabled) sound.start();

  gsap.to(state, {
    target: 1,
    duration: reduceMotion ? 0.55 : 1.45,
    ease: 'power2.inOut',
    onComplete: () => {
      if (sound.enabled) sound.stop();
      openFrame();
    },
  });
}

function onPointerDown(event) {
  if (phase !== 'idle') return;
  updatePointer(event);
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObject(hitArea, false);
  if (hits.length === 0) return;

  const pz = pointerZ();
  if (pz === null) return;

  event.preventDefault();
  phase = 'dragging';
  dragOffset = squeegeeWorldZ() - pz;
  canvas.setPointerCapture(event.pointerId);
  hintEl.style.opacity = '0';
  setStatus('Pulling', 'dragging');
  if (sound.enabled) sound.start();
}

function onPointerMove(event) {
  updatePointer(event);
  if (phase !== 'dragging') return;
  const pz = pointerZ();
  if (pz === null) return;
  const world = pz + dragOffset;
  state.target = THREE.MathUtils.clamp(
    (world - SCREEN_Z0) / (SCREEN_Z1 - SCREEN_Z0),
    0,
    1,
  );
  event.preventDefault();
}

function onPointerUp(event) {
  if (phase !== 'dragging') return;
  if (canvas.hasPointerCapture(event.pointerId)) {
    canvas.releasePointerCapture(event.pointerId);
  }
  if (sound.enabled) sound.stop();
  openFrame();
}

canvas.addEventListener('pointerdown', onPointerDown);
canvas.addEventListener('pointermove', onPointerMove);
canvas.addEventListener('pointerup', onPointerUp);
canvas.addEventListener('pointercancel', onPointerUp);
canvas.addEventListener('pointerleave', () => {
  if (phase !== 'dragging') pointer.set(0, 0);
});

pullBtn.addEventListener('click', autoPull);
resetBtn.addEventListener('click', resetPrint);

soundBtn.addEventListener('click', async () => {
  if (!sound.enabled) {
    const ok = await sound.enable();
    if (!ok) return;
    soundBtn.textContent = 'Sound on';
    soundBtn.setAttribute('aria-pressed', 'true');
  } else {
    sound.enabled = false;
    sound.stop();
    soundBtn.textContent = 'Sound off';
    soundBtn.setAttribute('aria-pressed', 'false');
  }
});

enterBtn.addEventListener('click', () => {
  nextEl.classList.add('is-open');
  nextEl.setAttribute('aria-hidden', 'false');
  window.setTimeout(() => backBtn.focus(), 60);
});

backBtn.addEventListener('click', () => {
  nextEl.classList.remove('is-open');
  nextEl.setAttribute('aria-hidden', 'true');
  enterBtn.focus();
});

window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && nextEl.classList.contains('is-open')) {
    nextEl.classList.remove('is-open');
    nextEl.setAttribute('aria-hidden', 'true');
    enterBtn.focus();
  }
});

window.addEventListener('resize', resize);

/* --------------------------------------------------------------------------
   Loop
   -------------------------------------------------------------------------- */

const timer = new THREE.Timer();

function animate(timestamp) {
  timer.update(timestamp);
  const dt = Math.min(timer.getDelta(), 0.04);
  const time = timer.getElapsed();

  const before = state.progress;
  state.progress = THREE.MathUtils.damp(state.progress, state.target, 16, dt);
  const velocity = (state.progress - before) / Math.max(dt, 0.001);

  const squeegeeZ = THREE.MathUtils.lerp(SCREEN_Z0, SCREEN_Z1, state.progress);
  squeegee.position.z = squeegeeZ - FRAME_BACK;

  const printZ = THREE.MathUtils.lerp(PRINT_Z0, PRINT_Z1, state.progress);
  printUniforms.uPrintZ.value = printZ;
  printUniforms.uWet.value = Math.min(1, Math.abs(velocity) * 0.8);

  inkGroup.position.z = squeegee.position.z + 0.35;
  inkGroup.scale.set(
    1 - state.progress * 0.12,
    1,
    1 - state.progress * 0.52,
  );

  const tilt = THREE.MathUtils.clamp(-velocity * 0.012, -0.055, 0.055);
  squeegee.rotation.x = THREE.MathUtils.damp(squeegee.rotation.x, tilt, 10, dt);

  if (phase === 'dragging' && sound.enabled) sound.setVelocity(velocity);

  meterFill.style.transform = `scaleY(${state.progress.toFixed(4)})`;

  const parallax = phase === 'dragging' ? 0.22 : 1;
  const targetX = reduceMotion ? 0 : pointer.x * 0.26 * parallax;
  const targetY = reduceMotion ? 0 : pointer.y * 0.12 * parallax;
  offset.x = THREE.MathUtils.damp(offset.x, targetX, 3.2, dt);
  offset.y = THREE.MathUtils.damp(offset.y, targetY, 3.2, dt);

  const driftX = reduceMotion ? 0 : Math.sin(time * 0.24) * 0.035;
  const driftY = reduceMotion ? 0 : Math.sin(time * 0.19 + 1.2) * 0.018;

  camera.position.set(view.x + offset.x + driftX, view.y + offset.y + driftY, view.z);
  if (Math.abs(camera.fov - view.fov) > 0.001) {
    camera.fov = view.fov;
    camera.updateProjectionMatrix();
  }
  lookTarget.set(view.x + offset.x * 0.35, view.lookY, view.lookZ);
  camera.lookAt(lookTarget);

  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

/* --------------------------------------------------------------------------
   Init
   -------------------------------------------------------------------------- */

async function init() {
  const environment = new RoomEnvironment();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const renderTarget = pmrem.fromScene(environment, 0.04);
  scene.environment = renderTarget.texture;
  scene.environmentIntensity = 0.55;
  pmrem.dispose();
  environment.dispose();

  const artwork = await createArtworkTexture(renderer);
  printUniforms.uMask.value = artwork;
  ghostUniforms.uMask.value = artwork;

  Object.assign(view, baseView('idle'));
  resize();

  window.__screenPrint = {
    state,
    view,
    printUniforms,
    framePivot,
    squeegee,
    camera,
    renderer,
    get phase() {
      return phase;
    },
    openFrame,
    resetPrint,
    autoPull,
    showState,
  };

  const params = new URLSearchParams(window.location.search);
  if (params.has('printed') || params.has('progress')) {
    const requested = params.has('progress') ? Number(params.get('progress')) : 1;
    showState(Number.isFinite(requested) ? requested : 1);
  }

  renderer.render(scene, camera);
  document.body.classList.add('is-ready');
  animate();
}

function showState(progress) {
  const value = THREE.MathUtils.clamp(progress, 0, 1);
  state.progress = value;
  state.target = value;
  printUniforms.uPrintZ.value = THREE.MathUtils.lerp(PRINT_Z0, PRINT_Z1, value);
  framePivot.rotation.x = -1.47;
  Object.assign(view, baseView('printed'));
  phase = 'printed';
  setStatus(value > 0.82 ? 'Printed. Nice pull.' : 'A little short. Print again.', 'printed');
  document.body.classList.add('is-printed');
  hintEl.style.opacity = '0';
  pullBtn.hidden = true;
  resetBtn.hidden = false;
  enterBtn.hidden = false;
}

init().catch((error) => {
  console.error(error);
  document.body.classList.add('is-error');
  setStatus('WebGL is unavailable', 'idle');
});
