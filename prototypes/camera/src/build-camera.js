import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { makeFocusScaleTexture, makeTextTexture } from './materials.js';

function mesh(geometry, material, { position, rotation, name } = {}) {
  const object = new THREE.Mesh(geometry, material);
  if (position) object.position.set(...position);
  if (rotation) object.rotation.set(...rotation);
  if (name) object.name = name;
  return object;
}

function knurledRing(material, { radius, width, count = 96, thickness = 0.022 }) {
  const geometry = new THREE.BoxGeometry(thickness, thickness * 1.5, width * 0.82);
  const ring = new THREE.InstancedMesh(geometry, material, count);
  const dummy = new THREE.Object3D();

  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2;
    dummy.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, 0);
    dummy.rotation.set(0, 0, angle);
    dummy.updateMatrix();
    ring.setMatrixAt(i, dummy.matrix);
  }

  ring.instanceMatrix.needsUpdate = true;
  return ring;
}

function makeApertureMaterial(blades = 9) {
  return new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: true,
    uniforms: {
      uOpen: { value: 1 },
      uRot: { value: 0 },
      uBlades: { value: blades },
      uColor: { value: new THREE.Color(0x09090b) },
      uEdge: { value: new THREE.Color(0x8f8b83) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform float uOpen;
      uniform float uRot;
      uniform float uBlades;
      uniform vec3 uColor;
      uniform vec3 uEdge;

      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float radius = length(p);
        if (radius > 1.0) discard;

        float segment = 6.28318530718 / uBlades;
        float angle = atan(p.y, p.x) + uRot;
        float polygon = cos(segment * 0.5) / cos(mod(angle, segment) - segment * 0.5);
        float opening = mix(0.055, 0.66, uOpen) * polygon;

        if (radius < opening) discard;

        float depth = smoothstep(opening, opening + 0.22, radius);
        vec3 color = mix(uColor * 0.45, uColor, depth);

        float edge = smoothstep(opening, opening + 0.012, radius)
          - smoothstep(opening + 0.012, opening + 0.05, radius);
        color += uEdge * edge * 0.38;

        gl_FragColor = vec4(color, 1.0);
      }
    `,
  });
}

function makeCoatingTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(128, 128, 34, 128, 128, 128);
  gradient.addColorStop(0, 'rgba(58, 92, 160, 0)');
  gradient.addColorStop(0.62, 'rgba(74, 112, 210, 0.06)');
  gradient.addColorStop(0.86, 'rgba(132, 96, 214, 0.2)');
  gradient.addColorStop(0.97, 'rgba(226, 154, 86, 0.28)');
  gradient.addColorStop(1, 'rgba(226, 154, 86, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(canvas);
}

export function buildCamera(materials) {
  const group = new THREE.Group();
  const interactive = [];

  // Body
  const body = mesh(
    new RoundedBoxGeometry(2.2, 1.4, 0.72, 6, 0.1),
    materials.body,
    { name: 'body' },
  );
  group.add(body);

  const topPlate = mesh(
    new RoundedBoxGeometry(2.2, 0.16, 0.74, 5, 0.06),
    materials.brushed,
    { position: [0, 0.72, 0] },
  );
  group.add(topPlate);

  const bottomPlate = mesh(
    new RoundedBoxGeometry(2.2, 0.08, 0.74, 4, 0.04),
    materials.chrome,
    { position: [0, -0.72, 0] },
  );
  group.add(bottomPlate);

  const topStrip = mesh(
    new THREE.BoxGeometry(2.2, 0.02, 0.73),
    materials.body,
    { position: [0, 0.635, 0] },
  );
  group.add(topStrip);

  // Front leather
  const leather = mesh(
    new RoundedBoxGeometry(2.0, 1.16, 0.035, 4, 0.05),
    materials.leather,
    { position: [0, -0.02, -0.372] },
  );
  group.add(leather);

  // Grip
  const grip = mesh(
    new RoundedBoxGeometry(0.36, 1.12, 0.64, 5, 0.1),
    materials.leather,
    { position: [1.03, -0.1, 0.02] },
  );
  group.add(grip);

  // Lens mount
  const mountRing = mesh(
    new THREE.CylinderGeometry(0.63, 0.63, 0.07, 96),
    materials.chrome,
    { position: [0, 0, -0.405], rotation: [Math.PI / 2, 0, 0] },
  );
  group.add(mountRing);

  const mountInner = mesh(
    new THREE.CylinderGeometry(0.58, 0.58, 0.13, 96),
    materials.body,
    { position: [0, 0, -0.36], rotation: [Math.PI / 2, 0, 0] },
  );
  group.add(mountInner);

  // Barrel
  const barrel = mesh(
    new THREE.CylinderGeometry(0.5, 0.53, 0.92, 96, 1, true),
    materials.barrel,
    { position: [0, 0, -0.88], rotation: [Math.PI / 2, 0, 0] },
  );
  group.add(barrel);

  const barrelStep = mesh(
    new THREE.CylinderGeometry(0.53, 0.51, 0.16, 96, 1, true),
    materials.chrome,
    { position: [0, 0, -0.6], rotation: [Math.PI / 2, 0, 0] },
  );
  group.add(barrelStep);

  // Focus ring group
  const focusRing = new THREE.Group();
  focusRing.position.z = -0.76;
  group.add(focusRing);

  const ringBase = mesh(
    new THREE.CylinderGeometry(0.558, 0.558, 0.3, 96, 1, true),
    materials.barrel,
    { rotation: [Math.PI / 2, 0, 0] },
  );
  focusRing.add(ringBase);

  const scaleTexture = makeFocusScaleTexture();
  const scaleMaterial = new THREE.MeshStandardMaterial({
    map: scaleTexture,
    transparent: true,
    roughness: 0.45,
    metalness: 0.15,
    side: THREE.DoubleSide,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const scale = mesh(
    new THREE.CylinderGeometry(0.5595, 0.5595, 0.3, 144, 1, true),
    scaleMaterial,
    { rotation: [Math.PI / 2, 0, 0] },
  );
  scale.renderOrder = 2;
  focusRing.add(scale);

  const ridges = knurledRing(materials.chrome, {
    radius: 0.567,
    width: 0.26,
    count: 96,
    thickness: 0.018,
  });
  focusRing.add(ridges);

  const ringEdgeFront = mesh(
    new THREE.TorusGeometry(0.558, 0.012, 12, 96),
    materials.chrome,
    { position: [0, 0, -0.148] },
  );
  focusRing.add(ringEdgeFront);

  const ringEdgeBack = mesh(
    new THREE.TorusGeometry(0.558, 0.012, 12, 96),
    materials.chrome,
    { position: [0, 0, 0.148] },
  );
  focusRing.add(ringEdgeBack);

  // Aperture
  const apertureMaterial = makeApertureMaterial(9);
  const aperture = mesh(
    new THREE.CircleGeometry(0.44, 96),
    apertureMaterial,
    { position: [0, 0, -1.115] },
  );
  aperture.name = 'aperture';
  group.add(aperture);

  const apertureRim = mesh(
    new THREE.TorusGeometry(0.43, 0.012, 10, 96),
    materials.chrome,
    { position: [0, 0, -1.11] },
  );
  group.add(apertureRim);

  // Front ring and glass
  const frontRing = mesh(
    new THREE.CylinderGeometry(0.535, 0.535, 0.075, 96, 1, true),
    materials.chrome,
    { position: [0, 0, -1.315], rotation: [Math.PI / 2, 0, 0] },
  );
  group.add(frontRing);

  const hood = mesh(
    new THREE.CylinderGeometry(0.548, 0.548, 0.13, 96, 1, true),
    materials.barrel,
    { position: [0, 0, -1.39], rotation: [Math.PI / 2, 0, 0] },
  );
  group.add(hood);

  const glass = mesh(
    new THREE.CircleGeometry(0.455, 64),
    materials.glass,
    { position: [0, 0, -1.335] },
  );
  glass.renderOrder = 3;
  group.add(glass);

  const coating = mesh(
    new THREE.CircleGeometry(0.452, 64),
    new THREE.MeshBasicMaterial({
      map: makeCoatingTexture(),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    }),
    { position: [0, 0, -1.337] },
  );
  coating.renderOrder = 5;
  group.add(coating);

  const innerRing = mesh(
    new THREE.TorusGeometry(0.462, 0.008, 10, 64),
    materials.chrome,
    { position: [0, 0, -1.338] },
  );
  group.add(innerRing);

  const alignmentDot = mesh(
    new THREE.SphereGeometry(0.024, 16, 16),
    materials.red,
    { position: [0, 0.535, -1.3] },
  );
  group.add(alignmentDot);

  // Engraved barrel text
  const brandTexture = makeTextTexture('MERIDIAN', {
    width: 640,
    height: 128,
    font: '500 56px "IBM Plex Mono", monospace',
    color: '#cfc7b8',
    tracking: '0.28em',
  });
  const brandLabel = mesh(
    new THREE.PlaneGeometry(0.3, 0.072),
    new THREE.MeshBasicMaterial({
      map: brandTexture,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }),
    { position: [-0.82, 0.34, -0.397] },
  );
  brandLabel.renderOrder = 4;
  group.add(brandLabel);

  const specTexture = makeTextTexture('50MM  1:1.4', {
    width: 700,
    height: 110,
    font: '500 40px "IBM Plex Mono", monospace',
    color: '#b8b0a3',
    tracking: '0.18em',
  });
  const specLabel = mesh(
    new THREE.PlaneGeometry(0.28, 0.045),
    new THREE.MeshBasicMaterial({
      map: specTexture,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }),
    { position: [-0.82, 0.24, -0.397] },
  );
  specLabel.renderOrder = 4;
  group.add(specLabel);

  // Rangefinder window on the front, above the brand plate
  const finderFrame = mesh(
    new RoundedBoxGeometry(0.3, 0.19, 0.025, 4, 0.02),
    materials.body,
    { position: [-0.82, 0.48, -0.395] },
  );
  group.add(finderFrame);

  const finderGlass = mesh(
    new THREE.PlaneGeometry(0.24, 0.13),
    new THREE.MeshBasicMaterial({ color: 0x0b1419, toneMapped: false }),
    { position: [-0.82, 0.48, -0.409] },
  );
  group.add(finderGlass);

  const finderGlint = mesh(
    new THREE.PlaneGeometry(0.19, 0.012),
    new THREE.MeshBasicMaterial({
      color: 0x8fa6b0,
      transparent: true,
      opacity: 0.5,
      toneMapped: false,
    }),
    { position: [-0.84, 0.505, -0.41], rotation: [0, 0, -0.35] },
  );
  group.add(finderGlint);

  // Barrel top engraving
  const barrelTextTexture = makeTextTexture('MERIDIAN  50MM  1:1.4', {
    width: 1536,
    height: 128,
    font: '500 44px "IBM Plex Mono", monospace',
    color: '#bdb5a7',
    tracking: '0.18em',
  });
  const barrelText = mesh(
    new THREE.PlaneGeometry(0.66, 0.055),
    new THREE.MeshBasicMaterial({
      map: barrelTextTexture,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }),
    { position: [0, 0.505, -0.56], rotation: [-Math.PI / 2, 0, 0] },
  );
  barrelText.renderOrder = 4;
  group.add(barrelText);

  // Focus distance scale, fixed to the barrel. The red index mark moves
  // across it as the ring turns.
  const ringScaleTexture = makeTextTexture('0.8      1      1.5      3      ∞', {
    width: 1536,
    height: 128,
    font: '500 44px "IBM Plex Mono", monospace',
    color: '#d5cdbf',
    tracking: '0.08em',
  });
  const ringScale = mesh(
    new THREE.PlaneGeometry(0.46, 0.038),
    new THREE.MeshBasicMaterial({
      map: ringScaleTexture,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }),
    { position: [0, 0.586, -0.76], rotation: [-Math.PI / 2, 0, 0] },
  );
  ringScale.renderOrder = 4;
  group.add(ringScale);

  const focusMarker = mesh(
    new THREE.BoxGeometry(0.006, 0.002, 0.022),
    new THREE.MeshBasicMaterial({ color: 0xe5482f, toneMapped: false }),
    { position: [0, 0.589, -0.76] },
  );
  group.add(focusMarker);

  // Red badge
  const badge = mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 0.012, 32),
    materials.red,
    { position: [-0.82, 0.12, -0.395], rotation: [Math.PI / 2, 0, 0] },
  );
  group.add(badge);

  const badgeDot = mesh(
    new THREE.CircleGeometry(0.018, 24),
    new THREE.MeshBasicMaterial({ color: 0xf2ede3, toneMapped: false }),
    { position: [-0.82, 0.12, -0.403] },
  );
  group.add(badgeDot);

  // Shutter button
  const shutterGroup = new THREE.Group();
  shutterGroup.position.set(0.72, 0.8, -0.08);
  group.add(shutterGroup);

  const shutterCollar = mesh(
    new THREE.CylinderGeometry(0.145, 0.145, 0.03, 48),
    materials.chrome,
    { position: [0, 0, 0] },
  );
  shutterGroup.add(shutterCollar);

  const shutterButton = mesh(
    new THREE.CylinderGeometry(0.1, 0.1, 0.07, 48),
    materials.chrome,
    { position: [0, 0.045, 0], name: 'shutterButton' },
  );
  shutterGroup.add(shutterButton);
  interactive.push(shutterButton);

  const shutterTop = mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 0.016, 32),
    materials.red,
    { position: [0, 0.085, 0], name: 'shutterTop' },
  );
  shutterGroup.add(shutterTop);
  interactive.push(shutterTop);

  // Mode dial
  const dialGroup = new THREE.Group();
  dialGroup.position.set(-0.62, 0.8, -0.04);
  group.add(dialGroup);

  const dial = mesh(
    new THREE.CylinderGeometry(0.18, 0.18, 0.12, 48),
    materials.brushed,
    { position: [0, 0.06, 0] },
  );
  dialGroup.add(dial);

  const dialRidges = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.012, 0.1, 0.018),
    materials.chrome,
    48,
  );
  const dialDummy = new THREE.Object3D();
  for (let i = 0; i < 48; i += 1) {
    const angle = (i / 48) * Math.PI * 2;
    dialDummy.position.set(Math.cos(angle) * 0.185, 0.06, Math.sin(angle) * 0.185);
    dialDummy.rotation.set(0, -angle, 0);
    dialDummy.updateMatrix();
    dialRidges.setMatrixAt(i, dialDummy.matrix);
  }
  dialGroup.add(dialRidges);

  const dialMark = mesh(
    new THREE.BoxGeometry(0.012, 0.004, 0.08),
    new THREE.MeshBasicMaterial({ color: 0xf2ede3 }),
    { position: [0, 0.122, -0.09] },
  );
  dialGroup.add(dialMark);

  // Hot shoe
  const shoeBase = mesh(
    new THREE.BoxGeometry(0.34, 0.02, 0.2),
    materials.chrome,
    { position: [0.18, 0.795, 0.2] },
  );
  group.add(shoeBase);

  const shoeRailLeft = mesh(
    new THREE.BoxGeometry(0.035, 0.04, 0.18),
    materials.chrome,
    { position: [0.06, 0.82, 0.2] },
  );
  group.add(shoeRailLeft);

  const shoeRailRight = mesh(
    new THREE.BoxGeometry(0.035, 0.04, 0.18),
    materials.chrome,
    { position: [0.3, 0.82, 0.2] },
  );
  group.add(shoeRailRight);

  // Viewfinder eyepiece (back)
  const eyepiece = mesh(
    new RoundedBoxGeometry(0.5, 0.3, 0.06, 4, 0.03),
    materials.body,
    { position: [0, 0.48, 0.375] },
  );
  group.add(eyepiece);

  const eyepieceGlass = mesh(
    new THREE.PlaneGeometry(0.3, 0.15),
    new THREE.MeshBasicMaterial({ color: 0x0a1014, toneMapped: false }),
    { position: [0, 0.48, 0.408] },
  );
  group.add(eyepieceGlass);

  // Strap lugs and tripod socket
  [-1, 1].forEach((side) => {
    const lug = mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 0.09, 24),
      materials.chrome,
      { position: [side * 1.12, 0.28, 0.03], rotation: [0, 0, Math.PI / 2] },
    );
    group.add(lug);
  });

  const socket = mesh(
    new THREE.CylinderGeometry(0.09, 0.09, 0.022, 32),
    materials.chrome,
    { position: [0, -0.765, 0.02] },
  );
  group.add(socket);

  return {
    group,
    focusRing,
    focusMarker,
    apertureMaterial,
    shutterGroup,
    shutterButton,
    interactive,
  };
}
