import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  makeBeaconGlowTexture,
  makeBeaconHighlightTexture,
  makeDisplayTexture,
  makeFrontGraphicTexture,
  makeLabelTexture,
  makeMarqueeTexture,
  makeStickerTexture,
} from './textures.js';

const TAU = Math.PI * 2;

function box(width, height, depth, material) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function rounded(width, height, depth, radius, material) {
  const mesh = new THREE.Mesh(
    new RoundedBoxGeometry(width, height, depth, 4, radius),
    material,
  );
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function cylinder(radiusTop, radiusBottom, height, segments, material) {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments),
    material,
  );
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function plane(width, height, material) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
  mesh.receiveShadow = true;
  return mesh;
}

function capsuleBetween(start, end, radius, material) {
  const direction = new THREE.Vector3().subVectors(end, start);
  const distance = direction.length();
  const capsule = new THREE.Mesh(
    new THREE.CapsuleGeometry(radius, Math.max(0.001, distance - radius * 2), 6, 16),
    material,
  );
  capsule.position.copy(start).add(end).multiplyScalar(0.5);
  capsule.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    direction.normalize(),
  );
  capsule.castShadow = true;
  capsule.receiveShadow = true;
  return capsule;
}

function frame(width, height, thickness, depth, material) {
  const group = new THREE.Group();
  const top = box(width, thickness, depth, material);
  top.position.y = height / 2 - thickness / 2;
  const bottom = box(width, thickness, depth, material);
  bottom.position.y = -height / 2 + thickness / 2;
  const left = box(thickness, height - thickness * 2, depth, material);
  left.position.x = -width / 2 + thickness / 2;
  const right = box(thickness, height - thickness * 2, depth, material);
  right.position.x = width / 2 - thickness / 2;
  group.add(top, bottom, left, right);
  return group;
}

function flatFrame(width, depth, bar, height, material) {
  const group = new THREE.Group();
  const front = box(width, height, bar, material);
  front.position.z = depth / 2 - bar / 2;
  const back = box(width, height, bar, material);
  back.position.z = -depth / 2 + bar / 2;
  const left = box(bar, height, depth - bar * 2, material);
  left.position.x = -width / 2 + bar / 2;
  const right = box(bar, height, depth - bar * 2, material);
  right.position.x = width / 2 - bar / 2;
  group.add(front, back, left, right);
  return group;
}

export function createMachine({ noiseTexture }) {
  const group = new THREE.Group();

  const cabinetMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xf4f5f5,
    roughness: 0.48,
    metalness: 0.02,
    clearcoat: 0.32,
    clearcoatRoughness: 0.3,
    envMapIntensity: 0.85,
  });

  const cabinetDark = new THREE.MeshPhysicalMaterial({
    color: 0x151515,
    roughness: 0.4,
    metalness: 0.16,
    clearcoat: 0.35,
    clearcoatRoughness: 0.32,
    envMapIntensity: 0.9,
  });

  // Lower cabinet panels sit in softer light and side panels face the key
  // light directly, so each gets a matched powder-coat value.
  const baseDark = cabinetDark.clone();
  baseDark.color.setHex(0x1d1d1d);
  const sideDark = new THREE.MeshPhysicalMaterial({
    color: 0x111111,
    roughness: 0.62,
    metalness: 0.05,
    clearcoat: 0.12,
    clearcoatRoughness: 0.5,
    envMapIntensity: 0.45,
  });

  const trim = new THREE.MeshStandardMaterial({
    color: 0xb8bcc0,
    roughness: 0.3,
    metalness: 0.92,
    envMapIntensity: 1.2,
  });

  const chrome = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.06,
    metalness: 1,
    envMapIntensity: 1.5,
  });

  const rubber = new THREE.MeshStandardMaterial({
    color: 0x0d0d0d,
    roughness: 0.92,
    metalness: 0,
  });

  const accentFlat = new THREE.MeshBasicMaterial({
    color: 0xd37520,
    toneMapped: false,
  });

  // Lit accent plastic: a deeper base with restrained clearcoat reflections
  // keeps the knob and button close to the accent while retaining a soft gloss.
  const accentPlastic = new THREE.MeshPhysicalMaterial({
    color: 0x8b4004,
    roughness: 0.56,
    metalness: 0,
    specularIntensity: 0.3,
    clearcoat: 0.28,
    clearcoatRoughness: 0.35,
    envMapIntensity: 0.24,
  });

  const cream = new THREE.MeshStandardMaterial({
    color: 0xf8f8f8,
    roughness: 0.7,
    metalness: 0,
  });

  const interior = new THREE.MeshStandardMaterial({
    color: 0xeef0f2,
    roughness: 0.9,
    metalness: 0,
  });

  const glass = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: 0,
    roughness: 0.05,
    transparent: true,
    opacity: 0.035,
    clearcoat: 0.5,
    clearcoatRoughness: 0.05,
    envMapIntensity: 0.25,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const led = new THREE.MeshBasicMaterial({ color: 0xd37520, toneMapped: false });
  const lightStripMaterial = new THREE.MeshBasicMaterial({ color: 0xf1f5ff, toneMapped: false });

  // -------------------------------------------------------------------------
  // Base and cabinet
  // -------------------------------------------------------------------------

  const plinth = rounded(1.5, 0.08, 1.1, 0.015, baseDark);
  plinth.position.y = 0.04;
  group.add(plinth);

  const cabinet = rounded(1.4, 0.84, 1.0, 0.025, cabinetMaterial);
  cabinet.position.y = 0.5;
  group.add(cabinet);

  const frontPanel = rounded(1.34, 0.72, 0.02, 0.008, cabinetMaterial);
  frontPanel.position.set(0, 0.52, 0.501);
  group.add(frontPanel);

  const kick = box(1.36, 0.1, 0.012, baseDark);
  kick.position.set(0, 0.13, 0.512);
  group.add(kick);

  const topCap = box(1.44, 0.028, 1.04, cabinetDark);
  topCap.position.y = 0.924;
  group.add(topCap);

  // Side reveal lines.
  for (const side of [-1, 1]) {
    const seam = box(0.008, 0.64, 0.86, sideDark);
    seam.position.set(side * 0.701, 0.53, 0);
    group.add(seam);
  }

  // -------------------------------------------------------------------------
  // Chute, tray, coin slot, display, sticker
  // -------------------------------------------------------------------------

  const chute = rounded(0.4, 0.27, 0.03, 0.01, baseDark);
  chute.position.set(-0.38, 0.4, 0.508);
  group.add(chute);

  const chuteRim = frame(0.43, 0.3, 0.012, 0.035, trim);
  chuteRim.position.set(-0.38, 0.4, 0.515);
  group.add(chuteRim);

  const chuteRing = frame(0.49, 0.36, 0.012, 0.008, accentFlat);
  chuteRing.position.set(-0.38, 0.4, 0.513);
  group.add(chuteRing);

  const flapPivot = new THREE.Group();
  flapPivot.position.set(-0.38, 0.525, 0.522);
  group.add(flapPivot);

  const flap = box(0.365, 0.235, 0.012, new THREE.MeshPhysicalMaterial({
    color: 0x222222,
    roughness: 0.12,
    metalness: 0.2,
    clearcoat: 1,
    transparent: true,
    opacity: 0.72,
  }));
  flap.position.y = -0.1175;
  flapPivot.add(flap);

  const tray = box(0.44, 0.018, 0.16, trim);
  tray.position.set(-0.38, 0.255, 0.57);
  group.add(tray);

  const trayLip = box(0.44, 0.035, 0.012, trim);
  trayLip.position.set(-0.38, 0.268, 0.65);
  group.add(trayLip);

  const handle = box(0.12, 0.014, 0.016, chrome);
  handle.position.set(-0.38, 0.315, 0.546);
  group.add(handle);

  for (const x of [-0.428, -0.332]) {
    const post = box(0.012, 0.03, 0.012, chrome);
    post.position.set(x, 0.329, 0.539);
    group.add(post);
  }

  const coinBezel = rounded(0.13, 0.19, 0.012, 0.008, trim);
  coinBezel.position.set(0.44, 0.64, 0.512);
  group.add(coinBezel);

  const coinSlot = rounded(0.07, 0.13, 0.014, 0.005, rubber);
  coinSlot.position.set(0.44, 0.64, 0.52);
  group.add(coinSlot);

  const coinLed = new THREE.Mesh(new THREE.SphereGeometry(0.008, 12, 8), led);
  coinLed.position.set(0.44, 0.735, 0.522);
  group.add(coinLed);

  const displayBezel = rounded(0.24, 0.14, 0.012, 0.006, cabinetDark);
  displayBezel.position.set(0.44, 0.47, 0.512);
  group.add(displayBezel);

  const displayMaterial = new THREE.MeshBasicMaterial({
    map: makeDisplayTexture(0),
    toneMapped: false,
  });
  const display = plane(0.21, 0.105, displayMaterial);
  display.position.set(0.44, 0.47, 0.52);
  group.add(display);

  const label = plane(
    0.37,
    0.092,
    new THREE.MeshBasicMaterial({
      map: makeLabelTexture(['DRAG TO AIM', 'PRESS TO DROP']),
      toneMapped: false,
    }),
  );
  label.position.set(-0.38, 0.68, 0.515);
  group.add(label);

  const stickerMaterial = new THREE.MeshBasicMaterial({
    map: makeStickerTexture(),
    transparent: true,
    toneMapped: false,
    depthWrite: false,
  });
  const sticker = new THREE.Mesh(new THREE.CircleGeometry(0.072, 40), stickerMaterial);
  sticker.position.set(0.59, 0.79, 0.516);
  group.add(sticker);

  const frontGraphic = plane(
    0.34,
    0.34,
    new THREE.MeshBasicMaterial({
      map: makeFrontGraphicTexture(),
      transparent: true,
      toneMapped: false,
      depthWrite: false,
    }),
  );
  frontGraphic.position.set(0.06, 0.52, 0.515);
  group.add(frontGraphic);

  // -------------------------------------------------------------------------
  // Control panel
  // -------------------------------------------------------------------------

  const panel = rounded(0.92, 0.05, 0.3, 0.015, cabinetMaterial);
  panel.position.set(0, 0.895, 0.55);
  panel.rotation.x = -0.24;
  group.add(panel);

  const panelLip = box(0.92, 0.018, 0.014, trim);
  panelLip.position.set(0, 0.875, 0.7);
  panelLip.rotation.x = -0.24;
  group.add(panelLip);

  const joystickBase = cylinder(0.07, 0.078, 0.035, 32, cabinetDark);
  joystickBase.position.set(-0.22, 0.93, 0.55);
  group.add(joystickBase);

  const joystick = new THREE.Group();
  joystick.position.set(-0.22, 0.945, 0.55);
  group.add(joystick);

  const shaft = cylinder(0.008, 0.011, 0.13, 12, chrome);
  shaft.position.y = 0.065;
  joystick.add(shaft);

  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.042, 24, 18), accentPlastic);
  knob.position.y = 0.145;
  knob.castShadow = true;
  joystick.add(knob);

  const buttonBase = cylinder(0.085, 0.09, 0.035, 32, trim);
  buttonBase.position.set(0.22, 0.93, 0.55);
  group.add(buttonBase);

  const buttonGroup = new THREE.Group();
  buttonGroup.position.set(0.22, 0.95, 0.55);
  group.add(buttonGroup);

  const buttonCap = cylinder(0.06, 0.062, 0.035, 32, accentPlastic);
  buttonCap.position.y = 0.018;
  buttonGroup.add(buttonCap);

  const buttonTop = new THREE.Mesh(new THREE.SphereGeometry(0.058, 24, 12), accentPlastic);
  buttonTop.scale.y = 0.32;
  buttonTop.position.y = 0.038;
  buttonTop.castShadow = true;
  buttonGroup.add(buttonTop);

  const buttonRing = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.005, 10, 40), chrome);
  buttonRing.rotation.x = Math.PI / 2;
  buttonRing.position.y = 0.03;
  buttonGroup.add(buttonRing);

  // Invisible tap target so the scene button is comfortable to press, especially
  // on touch screens where the visible cap is only a few pixels wide.
  const buttonHitArea = new THREE.Mesh(
    new THREE.SphereGeometry(0.105, 12, 8),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  buttonHitArea.position.set(0.22, 0.99, 0.55);
  group.add(buttonHitArea);

  // -------------------------------------------------------------------------
  // Glass case
  // -------------------------------------------------------------------------

  const glassBottom = 0.938;
  const glassTop = 1.826;

  const baseFrame = flatFrame(1.34, 0.98, 0.035, 0.04, cabinetDark);
  baseFrame.position.set(0, glassBottom, 0);
  group.add(baseFrame);

  const topFrame = flatFrame(1.34, 0.98, 0.035, 0.04, cabinetDark);
  topFrame.position.set(0, glassTop, 0);
  group.add(topFrame);

  for (const x of [-0.672, 0.672]) {
    for (const z of [-0.452, 0.452]) {
      const post = box(0.032, glassTop - glassBottom, 0.032, cabinetDark);
      post.position.set(x, (glassTop + glassBottom) / 2, z);
      group.add(post);
    }
  }

  const frontGlass = plane(1.3, glassTop - glassBottom, glass);
  frontGlass.position.set(0, (glassTop + glassBottom) / 2, 0.464);
  frontGlass.castShadow = false;
  group.add(frontGlass);

  const backGlass = plane(1.3, glassTop - glassBottom, glass);
  backGlass.position.set(0, (glassTop + glassBottom) / 2, -0.464);
  backGlass.rotation.y = Math.PI;
  group.add(backGlass);

  const glassPanels = [frontGlass, backGlass];

  for (const side of [-1, 1]) {
    const sidePanel = plane(0.9, glassTop - glassBottom, glass);
    sidePanel.position.set(side * 0.665, (glassTop + glassBottom) / 2, 0);
    sidePanel.rotation.y = (side * Math.PI) / 2;
    group.add(sidePanel);
    glassPanels.push(sidePanel);
  }

  // No opaque back panel: the case stays transparent so the page grid and
  // background show through the glass.
  const interiorFloor = plane(1.3, 0.9, interior);
  interiorFloor.rotation.x = -Math.PI / 2;
  interiorFloor.position.set(0, glassBottom + 0.001, 0);
  interiorFloor.receiveShadow = true;
  group.add(interiorFloor);

  const hole = rounded(0.26, 0.006, 0.2, 0.02, rubber);
  hole.position.set(-0.38, glassBottom + 0.004, 0.24);
  group.add(hole);

  const holeRim = flatFrame(0.3, 0.24, 0.008, 0.012, trim);
  holeRim.position.set(-0.38, glassBottom + 0.009, 0.24);
  group.add(holeRim);

  const pitRing = new THREE.Mesh(
    new THREE.RingGeometry(0.36, 0.373, 80),
    new THREE.MeshBasicMaterial({
      color: 0xd37520,
      transparent: true,
      opacity: 0.3,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  pitRing.rotation.x = -Math.PI / 2;
  pitRing.position.set(0, glassBottom + 0.003, 0);
  group.add(pitRing);

  const topPanel = rounded(1.38, 0.035, 0.98, 0.012, cabinetMaterial);
  topPanel.position.y = 1.85;
  group.add(topPanel);

  const lightStrip = box(1.0, 0.012, 0.03, lightStripMaterial);
  lightStrip.position.set(0, 1.82, 0.22);
  group.add(lightStrip);

  // The case is lit by a diffused strip along the top, like a real cabinet.
  // The wider soft source produces long, believable reflections on the prizes
  // instead of a single pinpoint highlight.
  const interiorFill = new THREE.RectAreaLight(0xf8fbff, 6, 1.05, 0.2);
  interiorFill.position.set(0, 1.81, 0.2);
  interiorFill.lookAt(0, glassBottom, 0.1);
  group.add(interiorFill);

  // A shadow-casting spot with enough intensity to show contact shadows. It is
  // kept broad and soft so the strip light still leads the reflections.
  const interiorLight = new THREE.SpotLight(
    0xf7faff,
    4.5,
    2.4,
    Math.PI / 2.6,
    0.9,
    2,
  );
  interiorLight.position.set(0, 1.76, 0.16);
  interiorLight.target.position.set(0, glassBottom, 0);
  interiorLight.castShadow = true;
  interiorLight.shadow.mapSize.set(1024, 1024);
  interiorLight.shadow.camera.near = 0.2;
  interiorLight.shadow.camera.far = 2.4;
  interiorLight.shadow.bias = -0.0004;
  interiorLight.shadow.normalBias = 0.01;
  group.add(interiorLight, interiorLight.target);

  // -------------------------------------------------------------------------
  // Gantry and claw
  // -------------------------------------------------------------------------

  const gantryY = 1.76;

  for (const z of [-0.3, 0.3]) {
    const rail = box(1.22, 0.022, 0.022, trim);
    rail.position.set(0, gantryY, z);
    group.add(rail);
  }

  const bridgeGroup = new THREE.Group();
  bridgeGroup.position.set(0, gantryY, 0);
  group.add(bridgeGroup);

  const bridge = box(0.03, 0.03, 0.68, trim);
  bridgeGroup.add(bridge);

  for (const z of [-0.34, 0.34]) {
    const end = box(0.05, 0.045, 0.05, cabinetDark);
    end.position.set(0, 0, z);
    bridgeGroup.add(end);
  }

  const carriage = new THREE.Group();
  carriage.position.set(0, -0.02, 0);
  bridgeGroup.add(carriage);

  const carriageBody = rounded(0.12, 0.07, 0.12, 0.015, cabinetDark);
  carriage.add(carriageBody);

  const carriageLed = new THREE.Mesh(new THREE.SphereGeometry(0.009, 12, 8), led);
  carriageLed.position.set(0, 0.01, 0.062);
  carriage.add(carriageLed);

  const cableGroup = new THREE.Group();
  cableGroup.position.set(0, -0.04, 0);
  carriage.add(cableGroup);

  const cableMaterial = new THREE.MeshStandardMaterial({
    color: 0x2a2a2a,
    roughness: 0.55,
    metalness: 0.7,
  });
  const cableMesh = cylinder(0.008, 0.008, 1, 8, cableMaterial);
  cableMesh.castShadow = true;
  cableMesh.position.y = -0.5;
  cableGroup.add(cableMesh);

  const clawGroup = new THREE.Group();
  cableGroup.add(clawGroup);

  const hub = cylinder(0.068, 0.058, 0.058, 28, chrome);
  hub.position.y = 0.028;
  hub.castShadow = true;
  clawGroup.add(hub);

  const hubRing = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.005, 10, 40), trim);
  hubRing.rotation.x = Math.PI / 2;
  hubRing.position.y = 0.01;
  hubRing.castShadow = true;
  clawGroup.add(hubRing);

  const collar = cylinder(0.038, 0.042, 0.035, 20, trim);
  collar.position.y = 0.065;
  collar.castShadow = true;
  clawGroup.add(collar);

  const clawLed = new THREE.Mesh(new THREE.SphereGeometry(0.011, 16, 12), led);
  clawLed.position.set(0, 0.085, 0.028);
  clawGroup.add(clawLed);

  const prongs = [];
  const shoulder = new THREE.Vector3(0.004, -0.004, 0);
  const elbow = new THREE.Vector3(0.06, -0.064, 0);
  const tip = new THREE.Vector3(0.032, -0.174, 0);

  for (let i = 0; i < 3; i += 1) {
    const arm = new THREE.Group();
    arm.rotation.y = (i / 3) * TAU;
    clawGroup.add(arm);

    const pivot = new THREE.Group();
    pivot.position.set(0.052, 0, 0);
    arm.add(pivot);
    prongs.push(pivot);

    const shoulderPin = cylinder(0.013, 0.013, 0.044, 16, trim);
    shoulderPin.rotation.x = Math.PI / 2;
    pivot.add(shoulderPin);

    const upperLink = capsuleBetween(shoulder, elbow, 0.0115, chrome);
    pivot.add(upperLink);

    const elbowPin = cylinder(0.011, 0.011, 0.038, 16, trim);
    elbowPin.rotation.x = Math.PI / 2;
    elbowPin.position.copy(elbow);
    pivot.add(elbowPin);

    const lowerLink = capsuleBetween(elbow, tip, 0.009, chrome);
    pivot.add(lowerLink);

    for (const z of [-0.023, 0.023]) {
      const bolt = new THREE.Mesh(new THREE.SphereGeometry(0.006, 12, 8), cabinetDark);
      bolt.position.set(elbow.x, elbow.y, z);
      pivot.add(bolt);
    }

    const pad = new THREE.Mesh(new THREE.SphereGeometry(0.012, 16, 12), rubber);
    pad.position.set(tip.x - 0.004, tip.y - 0.007, 0);
    pad.scale.set(1, 1.15, 0.9);
    pad.castShadow = true;
    pivot.add(pad);
  }

  // -------------------------------------------------------------------------
  // Marquee
  // -------------------------------------------------------------------------

  const marqueeCase = rounded(1.38, 0.28, 0.16, 0.02, cabinetDark);
  marqueeCase.position.set(0, 2.0, 0.06);
  group.add(marqueeCase);

  const marqueeFrame = frame(1.34, 0.24, 0.012, 0.02, trim);
  marqueeFrame.position.set(0, 2.0, 0.142);
  group.add(marqueeFrame);

  const marqueeMaterial = new THREE.MeshBasicMaterial({
    map: makeMarqueeTexture(),
    toneMapped: false,
  });
  const marquee = plane(1.3, 0.2, marqueeMaterial);
  marquee.position.set(0, 2.0, 0.143);
  group.add(marquee);

  for (const x of [-0.58, 0.58]) {
    const bracket = box(0.03, 0.06, 0.06, trim);
    bracket.position.set(x, 1.89, 0.06);
    group.add(bracket);
  }

  // Marquee pilot lamp: a low accent dome seated in a machined collar, with a
  // soft halo so it reads as a glowing indicator rather than a loose ball.
  const beaconSeat = cylinder(0.032, 0.036, 0.014, 28, trim);
  beaconSeat.position.set(0.62, 2.147, 0.06);
  group.add(beaconSeat);

  const beaconBezel = new THREE.Mesh(
    new THREE.TorusGeometry(0.029, 0.0035, 10, 32),
    chrome,
  );
  beaconBezel.rotation.x = Math.PI / 2;
  beaconBezel.position.set(0.62, 2.154, 0.06);
  group.add(beaconBezel);

  const beacon = new THREE.Group();
  beacon.position.set(0.62, 2.154, 0.06);
  group.add(beacon);

  const beaconLensMaterial = new THREE.MeshBasicMaterial({
    color: 0xd37520,
    toneMapped: false,
  });
  const beaconLens = new THREE.Mesh(
    new THREE.SphereGeometry(0.026, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    beaconLensMaterial,
  );
  beaconLens.scale.y = 0.82;
  beaconLens.castShadow = true;
  beacon.add(beaconLens);

  const beaconGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: makeBeaconGlowTexture(),
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    opacity: 0.85,
  }));
  beaconGlow.scale.set(0.16, 0.16, 1);
  beaconGlow.position.y = 0.01;
  beaconGlow.renderOrder = 3;
  beacon.add(beaconGlow);

  const beaconHighlight = new THREE.Sprite(new THREE.SpriteMaterial({
    map: makeBeaconHighlightTexture(),
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    opacity: 0.85,
  }));
  beaconHighlight.scale.set(0.018, 0.018, 1);
  beaconHighlight.position.set(-0.007, 0.017, 0.032);
  beaconHighlight.renderOrder = 4;
  beacon.add(beaconHighlight);

  // -------------------------------------------------------------------------
  // API
  // -------------------------------------------------------------------------

  let displayTexture = displayMaterial.map;

  return {
    group,
    parts: {
      bridgeGroup,
      carriage,
      cableMesh,
      clawGroup,
      prongs,
      joystick,
      buttonGroup,
      buttonTargets: [buttonBase, buttonCap, buttonTop, buttonRing, buttonHitArea],
      flapPivot,
      displayMaterial,
      interiorLight,
      interiorFill,
      glassPanels,
      beacon,
    },
    setClaw(x, z) {
      bridgeGroup.position.x = x;
      carriage.position.z = z;
    },
    setCable(length) {
      const clamped = Math.max(0.12, length);
      cableMesh.scale.y = clamped;
      cableMesh.position.y = -clamped / 2;
      clawGroup.position.y = -clamped;
    },
    setProngs(openness) {
      // Positive Z leans the finger outward. Closed brings the three tips
      // together at the centre; open spreads them into a gripper.
      const rotation = THREE.MathUtils.lerp(-0.18, 0.12, openness);
      for (const prong of prongs) {
        prong.rotation.z = rotation;
      }
    },
    setJoystick(x, z) {
      // Positive rotation around Z leans the stick toward -X, so invert the
      // horizontal offset to make it lean in the claw's travel direction.
      joystick.rotation.z = THREE.MathUtils.lerp(joystick.rotation.z, -x, 0.15);
      joystick.rotation.x = THREE.MathUtils.lerp(joystick.rotation.x, z, 0.15);
    },
    pressButton(down) {
      buttonGroup.position.y = down ? 0.936 : 0.95;
    },
    openFlap(open) {
      flapPivot.rotation.x = open ? -0.95 : 0;
    },
    setDisplay(value) {
      const next = makeDisplayTexture(value);
      displayMaterial.map = next;
      displayMaterial.needsUpdate = true;
      displayTexture?.dispose();
      displayTexture = next;
    },
    setPower(on) {
      interiorLight.intensity = on ? 4.5 : 0;
      interiorFill.intensity = on ? 6 : 0;
    },
    floorY: glassBottom + 0.001,
  };
}
