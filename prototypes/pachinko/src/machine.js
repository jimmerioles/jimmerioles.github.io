import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { MACHINE, PINS, POCKETS, PLAYFIELD } from './layout.js';
import {
  drawCounter,
  makeCounterTexture,
  makeMarqueeTexture,
  makePlayfieldTexture,
} from './textures.js';

const CREAM = 0xe8dcc4;
const CREAM_DEEP = 0xd8c8ab;
const INK = 0x17140f;
const VERMILION = 0xe63b23;
const COBALT = 0x1d3fd1;
const BRASS = 0xc59a52;

class HelixCurve extends THREE.Curve {
  constructor(radius, height, turns) {
    super();
    this.radius = radius;
    this.height = height;
    this.turns = turns;
  }

  getPoint(t, target = new THREE.Vector3()) {
    const angle = this.turns * Math.PI * 2 * t;
    return target.set(
      Math.cos(angle) * this.radius,
      this.height * t,
      Math.sin(angle) * this.radius,
    );
  }
}

const standard = (color, options = {}) => new THREE.MeshStandardMaterial({
  color,
  roughness: 0.58,
  metalness: 0.04,
  ...options,
});

export function createMachine() {
  const group = new THREE.Group();
  group.name = 'pachinko-machine';

  const cream = standard(CREAM, { roughness: 0.62 });
  const creamDeep = standard(CREAM_DEEP, { roughness: 0.7 });
  const ink = standard(INK, { roughness: 0.42, metalness: 0.35 });
  const vermilion = standard(VERMILION, { roughness: 0.4, metalness: 0.08 });
  const cobalt = standard(COBALT, { roughness: 0.44, metalness: 0.08 });
  const brass = standard(BRASS, { roughness: 0.26, metalness: 0.9 });
  const chrome = new THREE.MeshStandardMaterial({
    color: 0x9a9c96,
    roughness: 0.16,
    metalness: 1,
  });
  const blackMetal = standard(0x1a1814, { roughness: 0.35, metalness: 0.6 });

  // ---------------------------------------------------------------------------
  // Plinth and cabinet
  // ---------------------------------------------------------------------------

  const plinth = new THREE.Mesh(
    new RoundedBoxGeometry(2.34, 0.12, 0.9, 4, 0.035),
    ink,
  );
  plinth.position.set(0, 0.06, 0.02);
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  const back = new THREE.Mesh(
    new RoundedBoxGeometry(2.18, 3.4, 0.16, 4, 0.04),
    creamDeep,
  );
  back.position.set(0, 1.76, -0.28);
  back.castShadow = true;
  back.receiveShadow = true;
  group.add(back);

  const playfieldTexture = makePlayfieldTexture();
  const playfield = new THREE.Mesh(
    new THREE.PlaneGeometry(PLAYFIELD.width, PLAYFIELD.height),
    new THREE.MeshStandardMaterial({
      map: playfieldTexture,
      roughness: 0.48,
      metalness: 0.02,
    }),
  );
  playfield.position.set(0, PLAYFIELD.centerY, MACHINE.playfieldZ);
  playfield.receiveShadow = true;
  group.add(playfield);

  // Frame posts.
  const postGeometry = new RoundedBoxGeometry(0.16, 3.34, 0.56, 4, 0.035);
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(postGeometry, cream);
    post.position.set(side * 1.02, 1.79, 0.02);
    post.castShadow = true;
    post.receiveShadow = true;
    group.add(post);

    const wing = new THREE.Mesh(
      new RoundedBoxGeometry(0.1, 3.0, 0.64, 4, 0.03),
      side < 0 ? vermilion : cobalt,
    );
    wing.position.set(side * 1.15, 1.78, 0.02);
    wing.castShadow = true;
    wing.receiveShadow = true;
    group.add(wing);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.018, 2.94, 0.03), brass);
    trim.position.set(side * 1.2, 1.78, 0.3);
    group.add(trim);

    const foot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.09, 0.06, 20),
      brass,
    );
    foot.position.set(side * 0.96, 0.045, 0.32);
    group.add(foot);
  }

  // Top rail and bottom rail.
  const topRail = new THREE.Mesh(
    new RoundedBoxGeometry(2.34, 0.14, 0.58, 4, 0.03),
    cream,
  );
  topRail.position.set(0, 3.09, 0.02);
  topRail.castShadow = true;
  group.add(topRail);

  const bottomRail = new THREE.Mesh(
    new RoundedBoxGeometry(2.34, 0.26, 0.62, 4, 0.04),
    cream,
  );
  bottomRail.position.set(0, 0.16, 0.04);
  bottomRail.castShadow = true;
  bottomRail.receiveShadow = true;
  group.add(bottomRail);

  // ---------------------------------------------------------------------------
  // Marquee
  // ---------------------------------------------------------------------------

  const marqueeBody = new THREE.Mesh(
    new RoundedBoxGeometry(2.3, 0.46, 0.4, 4, 0.04),
    ink,
  );
  marqueeBody.position.set(0, 3.3, 0.03);
  marqueeBody.castShadow = true;
  group.add(marqueeBody);

  const marqueeTexture = makeMarqueeTexture();
  const marqueeFace = new THREE.Mesh(
    new THREE.PlaneGeometry(2.16, 0.38),
    new THREE.MeshBasicMaterial({ map: marqueeTexture, toneMapped: false }),
  );
  marqueeFace.position.set(0, 3.3, 0.235);
  group.add(marqueeFace);

  const brassCap = new THREE.Mesh(
    new RoundedBoxGeometry(2.34, 0.045, 0.42, 3, 0.015),
    brass,
  );
  brassCap.position.set(0, 3.545, 0.03);
  group.add(brassCap);

  // ---------------------------------------------------------------------------
  // Glass and frame
  // ---------------------------------------------------------------------------

  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(1.98, 2.98),
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      metalness: 0,
      roughness: 0.04,
      transparent: true,
      opacity: 0.08,
      clearcoat: 1,
      clearcoatRoughness: 0.02,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  glass.position.set(0, 1.59, MACHINE.glassZ);
  glass.renderOrder = 4;
  group.add(glass);

  const glassTop = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.025, 0.025), chrome);
  glassTop.position.set(0, 3.08, MACHINE.glassZ);
  group.add(glassTop);

  const glassBottom = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.025, 0.025), chrome);
  glassBottom.position.set(0, 0.1, MACHINE.glassZ);
  group.add(glassBottom);

  // ---------------------------------------------------------------------------
  // Pins
  // ---------------------------------------------------------------------------

  const pinGeometry = new THREE.CylinderGeometry(1, 1, 1, 14);
  pinGeometry.rotateX(Math.PI / 2);
  const plainPins = PINS.filter((pin) => !pin.feature);
  const pinMesh = new THREE.InstancedMesh(pinGeometry, chrome, plainPins.length);
  pinMesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  const dummy = new THREE.Object3D();
  plainPins.forEach((pin, index) => {
    dummy.position.set(pin.x, pin.y, 0.028);
    dummy.scale.set(pin.r, pin.r, 0.055);
    dummy.updateMatrix();
    pinMesh.setMatrixAt(index, dummy.matrix);
  });
  pinMesh.instanceMatrix.needsUpdate = true;
  pinMesh.castShadow = false;
  pinMesh.receiveShadow = false;
  group.add(pinMesh);

  for (const pin of PINS.filter((entry) => entry.feature)) {
    const isSun = pin.feature === 'sun';
    const material = isSun ? brass : brass;
    const peg = new THREE.Mesh(
      new THREE.CylinderGeometry(pin.r, pin.r, isSun ? 0.06 : 0.07, 28),
      material,
    );
    peg.geometry.rotateX(Math.PI / 2);
    peg.position.set(pin.x, pin.y, isSun ? 0.035 : 0.038);
    peg.castShadow = true;
    group.add(peg);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(pin.r + 0.012, isSun ? 0.008 : 0.006, 8, 32),
      brass,
    );
    ring.position.set(pin.x, pin.y, 0.068);
    group.add(ring);

    if (isSun) {
      const gem = new THREE.Mesh(
        new THREE.SphereGeometry(0.032, 20, 20),
        new THREE.MeshStandardMaterial({
          color: VERMILION,
          roughness: 0.18,
          metalness: 0.2,
        }),
      );
      gem.position.set(pin.x, pin.y, 0.078);
      group.add(gem);
    }
  }

  // A brass rail along the top arc, so the boundary reads as a real rail.
  const arcPoints = [];
  for (let i = 0; i <= 64; i += 1) {
    const angle = (i / 64) * Math.PI;
    arcPoints.push(new THREE.Vector3(
      Math.cos(angle) * 0.94,
      2.1 + Math.sin(angle) * 0.94,
      0.035,
    ));
  }
  const arcCurve = new THREE.CatmullRomCurve3(arcPoints);
  const arcRail = new THREE.Mesh(
    new THREE.TubeGeometry(arcCurve, 120, 0.012, 8, false),
    brass,
  );
  group.add(arcRail);

  // The launch lane is printed on the playfield and edged with a brass rail.
  const launchRail = new THREE.Mesh(
    new THREE.BoxGeometry(0.014, 1.66, 0.02),
    brass,
  );
  launchRail.position.set(0.72, 1.17, 0.04);
  group.add(launchRail);

  const launchCurvePoints = [];
  for (let i = 0; i <= 16; i += 1) {
    const angle = (i / 16) * (Math.PI / 2);
    launchCurvePoints.push(new THREE.Vector3(
      0.72 + Math.cos(angle) * 0.22,
      2.0 + Math.sin(angle) * 0.22,
      0.04,
    ));
  }
  const launchCurveRail = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(launchCurvePoints),
      32,
      0.012,
      8,
      false,
    ),
    brass,
  );
  group.add(launchCurveRail);

  // ---------------------------------------------------------------------------
  // Pocket lights
  // ---------------------------------------------------------------------------

  const pocketLights = POCKETS.map((pocket) => {
    const material = new THREE.MeshBasicMaterial({
      color: 0xff6b45,
      transparent: true,
      opacity: 0.1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const light = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.055), material);
    light.position.set(pocket.x, 0.82, 0.09);
    light.renderOrder = 3;
    light.userData.target = 0.1;
    group.add(light);
    return light;
  });

  // ---------------------------------------------------------------------------
  // Tray and counter
  // ---------------------------------------------------------------------------

  const tray = new THREE.Mesh(
    new RoundedBoxGeometry(1.42, 0.12, 0.46, 4, 0.03),
    blackMetal,
  );
  tray.position.set(0, 0.22, 0.38);
  tray.castShadow = true;
  group.add(tray);

  const trayLip = new THREE.Mesh(
    new RoundedBoxGeometry(1.42, 0.025, 0.05, 3, 0.012),
    chrome,
  );
  trayLip.position.set(0, 0.285, 0.605);
  group.add(trayLip);

  const traySlot = new THREE.Mesh(
    new THREE.BoxGeometry(1.18, 0.03, 0.02),
    ink,
  );
  traySlot.position.set(0, 0.255, 0.61);
  group.add(traySlot);

  const counter = makeCounterTexture();
  let lastCount = 0;
  let lastTotal = 8;
  const counterMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.36, 0.16),
    new THREE.MeshBasicMaterial({ map: counter.texture, toneMapped: false }),
  );
  counterMesh.position.set(0.86, 0.16, 0.38);
  group.add(counterMesh);

  // ---------------------------------------------------------------------------
  // Plunger
  // ---------------------------------------------------------------------------

  const plunger = new THREE.Group();
  plunger.position.set(1, 0, 0.38);
  group.add(plunger);

  const rod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, 1.12, 14),
    chrome,
  );
  rod.position.set(0, 1.15, 0);
  rod.castShadow = true;
  plunger.add(rod);

  const knob = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 28, 28),
    vermilion,
  );
  knob.position.set(0, 0.58, 0);
  knob.scale.set(1, 0.82, 1);
  knob.castShadow = true;
  plunger.add(knob);

  const knobCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.052, 0.052, 0.025, 20),
    brass,
  );
  knobCollar.position.set(0, 0.63, 0);
  plunger.add(knobCollar);

  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 0.07, 20),
    brass,
  );
  collar.position.set(0, 1.74, 0);
  plunger.add(collar);

  const springCurve = new HelixCurve(0.055, 0.8, 7);
  const spring = new THREE.Mesh(
    new THREE.TubeGeometry(springCurve, 160, 0.0075, 6, false),
    chrome,
  );
  spring.position.set(0, 0.7, 0);
  plunger.add(spring);

  const setPull = (pull) => {
    const amount = THREE.MathUtils.clamp(pull, 0, 1);
    rod.position.y = 1.15 - amount * 0.18;
    knob.position.y = 0.58 - amount * 0.18;
    knobCollar.position.y = 0.63 - amount * 0.18;
    spring.position.y = 0.7 - amount * 0.18;
    spring.scale.y = 1 + amount * 0.225;
  };

  // ---------------------------------------------------------------------------
  // Marquee bulbs
  // ---------------------------------------------------------------------------

  const bulbs = [];
  const bulbGeometry = new THREE.SphereGeometry(0.026, 14, 14);
  const bulbPositions = [];
  for (let i = 0; i < 8; i += 1) {
    bulbPositions.push([-1.0 + (i / 7) * 2.0, 3.53, 0.24]);
  }
  for (const side of [-1, 1]) {
    bulbPositions.push([side * 1.17, 3.38, 0.24]);
    bulbPositions.push([side * 1.17, 3.2, 0.24]);
  }
  for (const [x, y, z] of bulbPositions) {
    const material = new THREE.MeshStandardMaterial({
      color: 0x3a2a16,
      emissive: 0xffc26b,
      emissiveIntensity: 0.45,
      roughness: 0.28,
      metalness: 0.1,
    });
    const bulb = new THREE.Mesh(bulbGeometry, material);
    bulb.position.set(x, y, z);
    group.add(bulb);
    bulbs.push(bulb);
  }

  // ---------------------------------------------------------------------------
  // Counter
  // ---------------------------------------------------------------------------

  const setCount = (count, total) => {
    lastCount = count;
    lastTotal = total;
    drawCounter(counter.ctx, counter.canvas, count, total);
    counter.texture.needsUpdate = true;
  };

  const setPocketLit = (index, lit) => {
    const light = pocketLights[index];
    if (!light) return;
    light.userData.target = lit ? 0.95 : 0.1;
  };

  const update = (time, reducedMotion) => {
    pocketLights.forEach((light) => {
      const target = light.userData.target ?? 0.1;
      light.material.opacity = THREE.MathUtils.lerp(
        light.material.opacity,
        target,
        0.12,
      );
    });

    if (reducedMotion) {
      bulbs.forEach((bulb) => {
        bulb.material.emissiveIntensity = 0.9;
      });
      return;
    }

    const chase = Math.floor(time * 3.2) % bulbs.length;
    bulbs.forEach((bulb, index) => {
      const active = index === chase;
      bulb.material.emissiveIntensity = active ? 2.4 : 0.35;
      const pulse = active ? 1.18 : 1;
      bulb.scale.setScalar(THREE.MathUtils.lerp(bulb.scale.x, pulse, 0.18));
    });
  };

  return {
    group,
    playfield,
    glass,
    pins: pinMesh,
    plunger,
    setPull,
    setCount,
    setPocketLit,
    pocketLights,
    bulbs,
    update,
    marqueeTexture,
    playfieldTexture,
    marqueeFace,
    counterMesh,
    refitTextures() {
      const nextPlayfield = makePlayfieldTexture();
      playfield.material.map.dispose();
      playfield.material.map = nextPlayfield;
      playfield.material.needsUpdate = true;

      const nextMarquee = makeMarqueeTexture();
      marqueeFace.material.map.dispose();
      marqueeFace.material.map = nextMarquee;
      marqueeFace.material.needsUpdate = true;

      drawCounter(counter.ctx, counter.canvas, lastCount, lastTotal);
      counter.texture.needsUpdate = true;
    },
  };
}
