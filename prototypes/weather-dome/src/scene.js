import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  makeDialTexture,
  makeGlowTexture,
  makePlaqueTexture,
  makeShadowTexture,
  makeSnowflakeTexture,
  makeStoneTexture,
  makeTableTexture,
  makeWindowTexture,
} from './textures.js';

const TAU = Math.PI * 2;
const DOME_RADIUS = 2.2;
const DOME_Y = 0.9;
const ISLAND_RADIUS = 2.05;

function mulberry32(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function islandHeight(x, z) {
  const r = Math.hypot(x, z);
  if (r >= ISLAND_RADIUS) return 0;

  const edge = THREE.MathUtils.smoothstep(ISLAND_RADIUS - r, 0, 0.4);
  const hill = 0.48 * Math.exp(-(((x + 0.62) ** 2 + (z + 0.2) ** 2) / 0.62));
  const shoulder = 0.18 * Math.exp(-(((x - 0.58) ** 2 + (z + 0.62) ** 2) / 0.42));
  const basin = 0.34 * Math.exp(-(((x - 0.54) ** 2 + (z - 0.4) ** 2) / 0.22));
  const ridge = 0.022 * Math.sin(x * 6.4 + 1.2) * Math.cos(z * 5.1 - 0.7);

  return Math.max(0, (hill + shoulder + ridge - basin + 0.015) * edge);
}

function makeTexture(canvas, colorSpace = true) {
  const texture = new THREE.CanvasTexture(canvas);
  if (colorSpace) texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function makeSoftTexture(canvas) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function makeSharedMaterials() {
  return {
    brass: new THREE.MeshStandardMaterial({
      color: 0xb78c50,
      metalness: 0.92,
      roughness: 0.28,
      envMapIntensity: 1.15,
    }),
    brassDark: new THREE.MeshStandardMaterial({
      color: 0x6f522e,
      metalness: 0.85,
      roughness: 0.4,
    }),
    darkWood: new THREE.MeshStandardMaterial({
      color: 0x33251b,
      roughness: 0.8,
      metalness: 0.05,
    }),
    plaster: new THREE.MeshStandardMaterial({
      color: 0xd8cbb1,
      roughness: 0.92,
    }),
    roof: new THREE.MeshStandardMaterial({
      color: 0x39433f,
      roughness: 0.82,
    }),
    stone: new THREE.MeshStandardMaterial({
      color: 0x5b5b51,
      roughness: 0.92,
      flatShading: true,
    }),
    soil: new THREE.MeshStandardMaterial({
      color: 0x3a2e21,
      roughness: 1,
    }),
    window: new THREE.MeshBasicMaterial({
      map: makeTexture(makeWindowTexture()),
      toneMapped: false,
    }),
  };
}

export function createWorld({ canvas, flashEl, onThunder, mobile, reduceMotion }) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 70);
  const cameraBase = new THREE.Vector3();
  const cameraTarget = new THREE.Vector3();

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  pmrem.dispose();

  const world = new THREE.Group();
  scene.add(world);

  const materials = makeSharedMaterials();
  const rng = mulberry32(20261202);

  // -------------------------------------------------------------------------
  // Table
  // -------------------------------------------------------------------------

  const tableTexture = makeTexture(makeTableTexture());
  tableTexture.anisotropy = 8;
  const table = new THREE.Mesh(
    new THREE.CircleGeometry(9, 96),
    new THREE.MeshStandardMaterial({
      map: tableTexture,
      roughness: 0.58,
      metalness: 0.16,
      color: 0xffffff,
    }),
  );
  table.rotation.x = -Math.PI / 2;
  table.position.y = -0.01;
  table.receiveShadow = true;
  scene.add(table);

  const shadowTexture = makeSoftTexture(makeShadowTexture());
  const contactShadow = new THREE.Mesh(
    new THREE.CircleGeometry(3.25, 64),
    new THREE.MeshBasicMaterial({
      map: shadowTexture,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    }),
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.002;
  scene.add(contactShadow);

  // -------------------------------------------------------------------------
  // Base plinth
  // -------------------------------------------------------------------------

  const stoneTexture = makeTexture(makeStoneTexture());
  stoneTexture.wrapS = THREE.RepeatWrapping;
  stoneTexture.repeat.set(3, 1);

  const profile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(2.48, 0),
    new THREE.Vector2(2.56, 0.03),
    new THREE.Vector2(2.6, 0.08),
    new THREE.Vector2(2.6, 0.13),
    new THREE.Vector2(2.54, 0.17),
    new THREE.Vector2(2.51, 0.22),
    new THREE.Vector2(2.51, 0.72),
    new THREE.Vector2(2.56, 0.77),
    new THREE.Vector2(2.6, 0.82),
    new THREE.Vector2(2.6, 0.86),
    new THREE.Vector2(2.54, 0.89),
    new THREE.Vector2(0, 0.89),
  ];

  const base = new THREE.Mesh(
    new THREE.LatheGeometry(profile, 96),
    new THREE.MeshStandardMaterial({
      map: stoneTexture,
      roughness: 0.54,
      metalness: 0.12,
      color: 0xffffff,
    }),
  );
  base.castShadow = true;
  base.receiveShadow = true;
  world.add(base);

  const footRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.58, 0.026, 16, 120),
    materials.brass,
  );
  footRing.rotation.x = Math.PI / 2;
  footRing.position.y = 0.105;
  world.add(footRing);

  const topRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.56, 0.032, 16, 120),
    materials.brass,
  );
  topRing.rotation.x = Math.PI / 2;
  topRing.position.y = 0.865;
  world.add(topRing);

  const midBand = new THREE.Mesh(
    new THREE.CylinderGeometry(2.518, 2.518, 0.014, 96, 1, true),
    materials.brassDark,
  );
  midBand.position.y = 0.46;
  world.add(midBand);

  const plaqueTexture = makeTexture(makePlaqueTexture());
  const plaque = new THREE.Mesh(
    new THREE.PlaneGeometry(0.82, 0.205),
    new THREE.MeshStandardMaterial({
      map: plaqueTexture,
      metalness: 0.75,
      roughness: 0.32,
      envMapIntensity: 1.1,
    }),
  );
  plaque.position.set(-1.16, 0.37, 2.24);
  plaque.rotation.y = Math.atan2(-1.16, 2.24);
  world.add(plaque);

  // -------------------------------------------------------------------------
  // Landscape
  // -------------------------------------------------------------------------

  const landscape = new THREE.Group();
  landscape.position.y = DOME_Y;
  world.add(landscape);

  const soil = new THREE.Mesh(
    new THREE.CylinderGeometry(2.06, 2.1, 0.14, 64),
    materials.soil,
  );
  soil.position.y = -0.07;
  soil.receiveShadow = true;
  landscape.add(soil);

  const terrainGeometry = new THREE.PlaneGeometry(4.16, 4.16, 128, 128);
  terrainGeometry.rotateX(-Math.PI / 2);
  const position = terrainGeometry.attributes.position;
  for (let i = 0; i < position.count; i += 1) {
    let x = position.getX(i);
    let z = position.getZ(i);
    const radius = Math.hypot(x, z);
    if (radius > ISLAND_RADIUS) {
      const scale = ISLAND_RADIUS / radius;
      x *= scale;
      z *= scale;
    }
    position.setXYZ(i, x, islandHeight(x, z), z);
  }
  position.needsUpdate = true;
  terrainGeometry.computeVertexNormals();

  const grass = new THREE.Color('#4d6742');
  const grassDark = new THREE.Color('#3a5136');
  const rock = new THREE.Color('#62625a');
  const sand = new THREE.Color('#8e7c5c');
  const snowColor = new THREE.Color('#e9f2f5');

  const colors = new Float32Array(position.count * 3);
  const baseColors = new Float32Array(position.count * 3);
  const snowBias = new Float32Array(position.count);
  const colorTmp = new THREE.Color();

  for (let i = 0; i < position.count; i += 1) {
    const x = position.getX(i);
    const z = position.getZ(i);
    const y = position.getY(i);
    const hx = islandHeight(x + 0.035, z) - islandHeight(x - 0.035, z);
    const hz = islandHeight(x, z + 0.035) - islandHeight(x, z - 0.035);
    const slope = Math.min(1, Math.hypot(hx, hz) / 0.07);
    const grain = 0.5 + 0.5 * Math.sin(x * 18.1 + z * 13.7 + Math.sin(x * 7.3) * 1.6);

    colorTmp.copy(grass).lerp(grassDark, grain * 0.55);
    if (y > 0.24) colorTmp.lerp(rock, THREE.MathUtils.smoothstep(y, 0.24, 0.46) * 0.7);
    if (y < 0.055) colorTmp.lerp(sand, THREE.MathUtils.smoothstep(0.055 - y, 0, 0.05) * 0.65);
    if (slope > 0.55) colorTmp.lerp(rock, (slope - 0.55) * 0.9);

    colors[i * 3] = colorTmp.r;
    colors[i * 3 + 1] = colorTmp.g;
    colors[i * 3 + 2] = colorTmp.b;
    baseColors[i * 3] = colorTmp.r;
    baseColors[i * 3 + 1] = colorTmp.g;
    baseColors[i * 3 + 2] = colorTmp.b;

    const heightBias = THREE.MathUtils.smoothstep(y, 0.03, 0.38);
    snowBias[i] = THREE.MathUtils.clamp((1 - slope * 0.7) * (0.3 + heightBias * 0.7), 0, 1);
  }

  terrainGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const terrainMaterial = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.95,
    metalness: 0,
  });
  const terrain = new THREE.Mesh(terrainGeometry, terrainMaterial);
  terrain.receiveShadow = true;
  landscape.add(terrain);

  // Water.
  const lakeGeometry = new THREE.CircleGeometry(0.7, 64);
  lakeGeometry.rotateX(-Math.PI / 2);
  const lakeUniforms = {
    uTime: { value: 0 },
    uRain: { value: 0 },
    uStorm: { value: 0 },
    uSnow: { value: 0 },
    uWind: { value: 0 },
    uSkyTop: { value: new THREE.Color('#2f6f8f') },
    uSkyHorizon: { value: new THREE.Color('#cfe2dd') },
    uSunColor: { value: new THREE.Color('#ffd9a0') },
    uSun: { value: 1 },
    uDeep: { value: new THREE.Color('#0d292d') },
  };
  const lake = new THREE.Mesh(
    lakeGeometry,
    new THREE.ShaderMaterial({
      uniforms: lakeUniforms,
      transparent: false,
      side: THREE.DoubleSide,
      vertexShader: `
        varying vec3 vWorld;
        varying vec3 vNormalW;
        void main() {
          vec4 worldPosition = modelMatrix * vec4(position, 1.0);
          vWorld = worldPosition.xyz;
          vNormalW = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * worldPosition;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uRain;
        uniform float uStorm;
        uniform float uSnow;
        uniform float uWind;
        uniform vec3 uSkyTop;
        uniform vec3 uSkyHorizon;
        uniform vec3 uSunColor;
        uniform float uSun;
        uniform vec3 uDeep;
        varying vec3 vWorld;
        varying vec3 vNormalW;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }

        void main() {
          vec2 p = vWorld.xz * 8.0;
          float t = uTime;
          float chop = 0.5 + uStorm * 1.6 + uWind * 0.6;
          float w1 = sin(p.x * 0.9 + t * 1.2) * sin(p.y * 1.1 - t * 0.9);
          float w2 = sin(p.x * 2.3 - t * 1.7 + p.y * 0.7) * 0.5;
          float ripple = (w1 + w2) * 0.06 * chop;

          vec3 normal = normalize(vec3(ripple, 1.0, ripple * 0.8));
          vec3 viewDir = normalize(cameraPosition - vWorld);
          float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 2.2);
          vec3 sky = mix(uSkyHorizon, uSkyTop, 0.55);
          vec3 color = mix(uDeep, sky, 0.32 + fresnel * 0.58);

          float spec = pow(max(dot(reflect(-normalize(vec3(0.35, 0.75, 0.45)), normal), viewDir), 0.0), 72.0);
          color += uSunColor * spec * uSun * 0.8;

          // Rain rings.
          float rings = 0.0;
          for (int i = 0; i < 5; i += 1) {
            float fi = float(i);
            vec2 c = vec2(hash(vec2(fi, 1.0)) * 3.0 - 1.5, hash(vec2(fi, 7.0)) * 3.0 - 1.5);
            float d = length(vWorld.xz - c);
            float phase = fract(t * (0.6 + fi * 0.12) + hash(vec2(fi, 3.0)));
            rings += smoothstep(0.02, 0.0, abs(d - phase * 0.8)) * (1.0 - phase);
          }
          color += vec3(0.6, 0.78, 0.8) * rings * uRain * 0.22;

          // Snow gives the lake a pale, matte edge.
          color = mix(color, vec3(0.72, 0.82, 0.84), uSnow * 0.22);

          gl_FragColor = vec4(color, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    }),
  );
  lake.position.set(0.54, 0.083, 0.4);
  landscape.add(lake);

  // -------------------------------------------------------------------------
  // House, trees, rocks, dock
  // -------------------------------------------------------------------------

  const house = new THREE.Group();
  const houseX = -0.62;
  const houseZ = -0.2;
  house.position.set(houseX, islandHeight(houseX, houseZ), houseZ);
  house.rotation.y = 0.28;
  landscape.add(house);

  const foundation = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.05, 0.38),
    new THREE.MeshStandardMaterial({ color: 0x56534a, roughness: 1 }),
  );
  foundation.position.y = 0.025;
  foundation.castShadow = true;
  foundation.receiveShadow = true;
  house.add(foundation);

  const houseBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.44, 0.27, 0.32),
    materials.plaster,
  );
  houseBody.position.y = 0.165;
  houseBody.castShadow = true;
  houseBody.receiveShadow = true;
  house.add(houseBody);

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(0.37, 0.23, 4),
    materials.roof,
  );
  roof.position.y = 0.405;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  roof.receiveShadow = true;
  house.add(roof);

  const chimney = new THREE.Mesh(
    new THREE.BoxGeometry(0.075, 0.19, 0.075),
    new THREE.MeshStandardMaterial({ color: 0x6d5547, roughness: 0.95 }),
  );
  chimney.position.set(0.12, 0.39, -0.07);
  chimney.castShadow = true;
  house.add(chimney);

  const windowMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.105, 0.135), materials.window);
  windowMesh.position.set(-0.02, 0.17, 0.161);
  house.add(windowMesh);

  const door = new THREE.Mesh(
    new THREE.PlaneGeometry(0.075, 0.14),
    new THREE.MeshStandardMaterial({ color: 0x3a2a1d, roughness: 0.9 }),
  );
  door.position.set(0.135, 0.1, 0.161);
  house.add(door);

  const windowGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: makeSoftTexture(makeGlowTexture()),
      color: 0xffb066,
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  windowGlow.position.set(-0.02, 0.17, 0.2);
  windowGlow.scale.set(0.36, 0.32, 1);
  house.add(windowGlow);

  const houseLight = new THREE.PointLight(0xffb066, 1.2, 2.4, 2);
  houseLight.position.set(-0.02, 0.2, 0.3);
  house.add(houseLight);

  // A weather vane.
  const vane = new THREE.Group();
  vane.position.set(0.02, 0.53, 0.02);
  house.add(vane);

  const vaneRod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.008, 0.008, 0.12, 6),
    materials.brassDark,
  );
  vaneRod.position.y = 0.02;
  vane.add(vaneRod);

  const vaneArrow = new THREE.Mesh(
    new THREE.ConeGeometry(0.026, 0.09, 4),
    materials.brass,
  );
  vaneArrow.rotation.z = -Math.PI / 2;
  vaneArrow.position.set(0.035, 0.075, 0);
  vane.add(vaneArrow);

  // Trees.
  const treePositions = [];
  let attempts = 0;
  while (treePositions.length < 28 && attempts < 800) {
    attempts += 1;
    const angle = rng() * TAU;
    const radius = 0.32 + rng() * 1.62;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    if (Math.hypot(x - 0.54, z - 0.4) < 0.82) continue;
    if (Math.hypot(x - houseX, z - houseZ) < 0.52) continue;
    const y = islandHeight(x, z);
    if (y < 0.075) continue;
    treePositions.push({
      x,
      z,
      y,
      scale: 0.72 + rng() * 0.6,
      phase: rng() * TAU,
    });
  }

  const trunkGeometry = new THREE.CylinderGeometry(0.011, 0.019, 0.13, 5);
  const lowerCone = new THREE.ConeGeometry(0.092, 0.2, 7);
  const upperCone = new THREE.ConeGeometry(0.062, 0.15, 7);

  const trunkMaterial = new THREE.MeshStandardMaterial({
    color: 0x3b2b1d,
    roughness: 1,
  });
  const foliageMaterial = new THREE.MeshStandardMaterial({
    color: 0x2f4a32,
    roughness: 0.95,
    flatShading: true,
  });

  const trunks = new THREE.InstancedMesh(trunkGeometry, trunkMaterial, treePositions.length);
  const lowerFoliage = new THREE.InstancedMesh(lowerCone, foliageMaterial, treePositions.length);
  const upperFoliage = new THREE.InstancedMesh(upperCone, foliageMaterial, treePositions.length);
  trunks.castShadow = true;
  lowerFoliage.castShadow = true;
  upperFoliage.castShadow = true;
  landscape.add(trunks, lowerFoliage, upperFoliage);

  const treeBase = new THREE.Matrix4();
  const treePart = new THREE.Matrix4();
  const treeDummy = new THREE.Object3D();

  function updateTrees(time, wind) {
    for (let i = 0; i < treePositions.length; i += 1) {
      const tree = treePositions[i];
      const lean = Math.sin(time * 1.7 + tree.phase) * wind * 0.11;
      treeDummy.position.set(tree.x, tree.y, tree.z);
      treeDummy.rotation.set(0, 0, lean);
      treeDummy.scale.setScalar(tree.scale);
      treeDummy.updateMatrix();
      treeBase.copy(treeDummy.matrix);

      treePart.makeTranslation(0, 0.065, 0);
      trunks.setMatrixAt(i, treeBase.clone().multiply(treePart));
      treePart.makeTranslation(0, 0.165, 0);
      lowerFoliage.setMatrixAt(i, treeBase.clone().multiply(treePart));
      treePart.makeTranslation(0, 0.285, 0);
      upperFoliage.setMatrixAt(i, treeBase.clone().multiply(treePart));
    }
    trunks.instanceMatrix.needsUpdate = true;
    lowerFoliage.instanceMatrix.needsUpdate = true;
    upperFoliage.instanceMatrix.needsUpdate = true;
  }

  updateTrees(0, 0);

  // Rocks.
  const rockGeometry = new THREE.IcosahedronGeometry(0.06, 0);
  const rockMaterial = new THREE.MeshStandardMaterial({
    color: 0x62625a,
    roughness: 0.95,
    flatShading: true,
  });
  const rocks = new THREE.InstancedMesh(rockGeometry, rockMaterial, 9);
  rocks.castShadow = true;
  rocks.receiveShadow = true;
  const rockDummy = new THREE.Object3D();
  for (let i = 0; i < 9; i += 1) {
    const angle = rng() * TAU;
    const radius = 0.35 + rng() * 1.6;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    if (Math.hypot(x - 0.54, z - 0.4) < 0.72) {
      i -= 1;
      continue;
    }
    const y = islandHeight(x, z);
    rockDummy.position.set(x, y + 0.018, z);
    rockDummy.rotation.set(rng() * 2, rng() * 2, rng() * 2);
    rockDummy.scale.set(0.5 + rng() * 0.9, 0.35 + rng() * 0.6, 0.5 + rng() * 0.8);
    rockDummy.updateMatrix();
    rocks.setMatrixAt(i, rockDummy.matrix);
  }
  landscape.add(rocks);

  // dock and boat
  const dock = new THREE.Group();
  dock.position.set(0.14, 0.095, 0.26);
  dock.rotation.y = -0.7;
  landscape.add(dock);

  const dockDeck = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.018, 0.1),
    materials.darkWood,
  );
  dockDeck.castShadow = true;
  dockDeck.receiveShadow = true;
  dock.add(dockDeck);

  for (const x of [-0.12, 0.12]) {
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.009, 0.009, 0.13, 5),
      materials.darkWood,
    );
    post.position.set(x, -0.06, 0.02);
    dock.add(post);
  }

  const boat = new THREE.Group();
  boat.position.set(0.55, 0.105, 0.43);
  boat.rotation.y = 0.45;
  boat.scale.setScalar(1.35);
  landscape.add(boat);

  const hull = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.025, 0.055),
    new THREE.MeshStandardMaterial({ color: 0x4a3a2a, roughness: 0.8 }),
  );
  hull.castShadow = true;
  boat.add(hull);

  const bow = new THREE.Mesh(
    new THREE.ConeGeometry(0.03, 0.07, 4),
    new THREE.MeshStandardMaterial({ color: 0x4a3a2a, roughness: 0.8 }),
  );
  bow.rotation.z = -Math.PI / 2;
  bow.rotation.y = Math.PI / 4;
  bow.position.x = 0.1;
  boat.add(bow);

  const mast = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0035, 0.0035, 0.16, 5),
    materials.brassDark,
  );
  mast.position.set(0.01, 0.09, 0);
  boat.add(mast);

  const sailGeometry = new THREE.BufferGeometry();
  sailGeometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      [0.01, 0.02, 0, 0.01, 0.16, 0, 0.09, 0.02, 0],
      3,
    ),
  );
  sailGeometry.computeVertexNormals();
  const sail = new THREE.Mesh(
    sailGeometry,
    new THREE.MeshStandardMaterial({
      color: 0xe6ddc8,
      roughness: 0.9,
      side: THREE.DoubleSide,
    }),
  );
  sail.castShadow = true;
  boat.add(sail);

  // -------------------------------------------------------------------------
  // Sky
  // -------------------------------------------------------------------------

  const skyUniforms = {
    uTop: { value: new THREE.Color('#2f6f8f') },
    uHorizon: { value: new THREE.Color('#cfe2dd') },
    uSunColor: { value: new THREE.Color('#ffd9a0') },
    uSunDir: { value: new THREE.Vector3(0.33, 0.76, 0.45).normalize() },
    uSun: { value: 1 },
    uStars: { value: 0 },
    uFlash: { value: 0 },
    uAurora: { value: 0 },
    uTime: { value: 0 },
  };

  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(2.17, 64, 40),
    new THREE.ShaderMaterial({
      uniforms: skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uTop;
        uniform vec3 uHorizon;
        uniform vec3 uSunColor;
        uniform vec3 uSunDir;
        uniform float uSun;
        uniform float uStars;
        uniform float uFlash;
        uniform float uAurora;
        uniform float uTime;
        varying vec3 vDir;

        float hash(vec3 p) {
          p = fract(p * 0.3183099 + 0.1);
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }

        float noise(vec3 p) {
          vec3 i = floor(p);
          vec3 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
            mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
            f.z
          );
        }

        void main() {
          vec3 dir = normalize(vDir);
          float h = pow(clamp(dir.y, 0.0, 1.0), 0.55);
          vec3 color = mix(uHorizon, uTop, h);

          float d = max(dot(dir, uSunDir), 0.0);
          float disc = smoothstep(0.9992, 0.9997, d);
          float halo = pow(d, 180.0) * 0.9 + pow(d, 14.0) * 0.12;
          color += uSunColor * (disc * 3.6 + halo) * uSun;

          float star = step(0.9984, hash(floor(dir * 460.0)));
          color += vec3(0.72, 0.83, 0.92) * star * uStars * (0.65 + 0.35 * sin(uTime * 1.8 + hash(floor(dir * 460.0)) * 20.0));

          // A faint aurora ribbon for the hidden fifth state.
          float band = smoothstep(0.18, 0.55, dir.y) * smoothstep(0.92, 0.55, dir.y);
          float ribbon = noise(vec3(dir.x * 3.0 + uTime * 0.06, dir.y * 5.0, dir.z * 3.0));
          vec3 aurora = mix(vec3(0.1, 0.8, 0.55), vec3(0.5, 0.2, 0.85), ribbon);
          color += aurora * band * ribbon * uAurora * 0.9;

          color += vec3(0.65, 0.76, 0.95) * uFlash * 0.4;
          gl_FragColor = vec4(color, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    }),
  );
  sky.position.y = DOME_Y;
  sky.renderOrder = -10;
  sky.frustumCulled = false;
  world.add(sky);

  // -------------------------------------------------------------------------
  // Clouds
  // -------------------------------------------------------------------------

  function makeCloudGeometry(seed) {
    const local = mulberry32(seed);
    const parts = [];
    const count = 6 + Math.floor(local() * 4);
    for (let i = 0; i < count; i += 1) {
      const geometry = new THREE.IcosahedronGeometry(0.16 + local() * 0.13, 1);
      geometry.scale(0.9 + local() * 0.7, 0.62 + local() * 0.4, 0.9 + local() * 0.6);
      geometry.translate(
        (local() - 0.5) * 0.52,
        (local() - 0.5) * 0.16,
        (local() - 0.5) * 0.34,
      );
      parts.push(geometry);
    }
    return mergeGeometries(parts, false);
  }

  const cloudMaterial = new THREE.MeshStandardMaterial({
    color: 0xf3f0e6,
    roughness: 1,
    metalness: 0,
    flatShading: true,
  });

  const cloudMeshes = [];
  for (let i = 0; i < 8; i += 1) {
    const mesh = new THREE.Mesh(makeCloudGeometry(1400 + i * 37), cloudMaterial);
    const angle = (i / 8) * TAU + rng() * 0.5;
    const radius = 0.62 + rng() * 0.55;
    mesh.userData = {
      baseX: Math.cos(angle) * radius,
      baseZ: Math.sin(angle) * radius,
      baseY: 2.14 + rng() * 0.18,
      phase: rng() * TAU,
      speed: 0.12 + rng() * 0.1,
      threshold: 0.12 + rng() * 0.68,
      scale: 0.62 + rng() * 0.42,
    };
    mesh.position.set(mesh.userData.baseX, mesh.userData.baseY, mesh.userData.baseZ);
    mesh.scale.setScalar(0.001);
    mesh.castShadow = true;
    mesh.visible = false;
    world.add(mesh);
    cloudMeshes.push(mesh);
  }

  // -------------------------------------------------------------------------
  // Rain, snow, smoke, birds, lightning
  // -------------------------------------------------------------------------

  const rainCount = mobile ? 360 : 720;
  const rainPositions = new Float32Array(rainCount * 6);
  const rainDrops = [];

  function randomDomePosition(yMin, yMax) {
    const angle = rng() * TAU;
    const radius = Math.sqrt(rng()) * 1.3;
    return {
      x: Math.cos(angle) * radius,
      y: yMin + rng() * (yMax - yMin),
      z: Math.sin(angle) * radius,
    };
  }

  for (let i = 0; i < rainCount; i += 1) {
    const spot = randomDomePosition(1.0, 2.45);
    rainDrops.push({
      x: spot.x,
      y: spot.y,
      z: spot.z,
      speed: 2.4 + rng() * 2.4,
      length: 0.1 + rng() * 0.16,
    });
  }
  const rainGeometry = new THREE.BufferGeometry();
  rainGeometry.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rainMaterial = new THREE.LineBasicMaterial({
    color: 0xb8d6df,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const rain = new THREE.LineSegments(rainGeometry, rainMaterial);
  rain.frustumCulled = false;
  world.add(rain);

  const snowCount = mobile ? 420 : 850;
  const snowPositions = new Float32Array(snowCount * 3);
  const snowFlakes = [];
  for (let i = 0; i < snowCount; i += 1) {
    const spot = randomDomePosition(1.0, 2.45);
    snowFlakes.push({
      x: spot.x,
      y: spot.y,
      z: spot.z,
      speed: 0.22 + rng() * 0.32,
      phase: rng() * TAU,
      drift: 0.02 + rng() * 0.05,
    });
  }
  const snowGeometry = new THREE.BufferGeometry();
  snowGeometry.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
  const snowMaterial = new THREE.PointsMaterial({
    color: 0xffffff,
    size: 0.036,
    map: makeSoftTexture(makeSnowflakeTexture()),
    transparent: true,
    opacity: 0,
    depthWrite: false,
    sizeAttenuation: true,
    alphaTest: 0.01,
  });
  const snow = new THREE.Points(snowGeometry, snowMaterial);
  snow.frustumCulled = false;
  world.add(snow);

  // Smoke from the chimney.
  const smokeCount = 14;
  const smokePositions = new Float32Array(smokeCount * 3);
  const smokeSeeds = [];
  for (let i = 0; i < smokeCount; i += 1) {
    smokeSeeds.push({
      phase: i / smokeCount,
      drift: rng() * TAU,
      speed: 0.16 + rng() * 0.08,
    });
    smokePositions[i * 3] = 0.12 + (rng() - 0.5) * 0.03;
    smokePositions[i * 3 + 1] = 0.5 + rng() * 0.4;
    smokePositions[i * 3 + 2] = -0.07 + (rng() - 0.5) * 0.03;
  }
  const smokeGeometry = new THREE.BufferGeometry();
  smokeGeometry.setAttribute('position', new THREE.BufferAttribute(smokePositions, 3));
  const smokeMaterial = new THREE.PointsMaterial({
    color: 0xa8b4ae,
    size: 0.035,
    map: makeSoftTexture(makeSnowflakeTexture()),
    transparent: true,
    opacity: 0,
    depthWrite: false,
    sizeAttenuation: true,
  });
  const smoke = new THREE.Points(smokeGeometry, smokeMaterial);
  smoke.frustumCulled = false;
  house.add(smoke);

  // Birds.
  const birdMeshes = [];
  const birdGeometry = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-0.07, 0.02, 0),
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.07, 0.02, 0),
  ]);
  const birdMaterial = new THREE.LineBasicMaterial({
    color: 0x17211f,
    transparent: true,
    opacity: 0,
  });
  for (let i = 0; i < 3; i += 1) {
    const bird = new THREE.Line(birdGeometry, birdMaterial.clone());
    bird.userData = { phase: (i / 3) * TAU, radius: 0.72 + i * 0.12, speed: 0.12 + i * 0.02 };
    bird.frustumCulled = false;
    landscape.add(bird);
    birdMeshes.push(bird);
  }

  // Lightning.
  const boltGeometry = new THREE.BufferGeometry();
  boltGeometry.setAttribute(
    'position',
    new THREE.BufferAttribute(new Float32Array(10 * 3), 3),
  );
  const boltMaterial = new THREE.LineBasicMaterial({
    color: 0xdbe8ff,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const bolt = new THREE.Line(boltGeometry, boltMaterial);
  bolt.frustumCulled = false;
  world.add(bolt);

  const boltLight = new THREE.PointLight(0xcfe0ff, 0, 4.5, 1.6);
  boltLight.position.set(0, 1.4, 0);
  world.add(boltLight);

  // -------------------------------------------------------------------------
  // Glass dome + weather layer
  // -------------------------------------------------------------------------

  const glassMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xdff0f2,
    transmission: mobile ? 0 : 1,
    thickness: 0.09,
    roughness: 0.035,
    ior: 1.45,
    metalness: 0,
    clearcoat: 0.35,
    clearcoatRoughness: 0.14,
    transparent: true,
    opacity: mobile ? 0.16 : 1,
    envMapIntensity: 0.05,
    depthWrite: false,
    attenuationColor: new THREE.Color(0x9fc4c4),
    attenuationDistance: 1.4,
  });

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(DOME_RADIUS, 64, 40, 0, TAU, 0, Math.PI / 2),
    glassMaterial,
  );
  dome.position.y = DOME_Y;
  dome.renderOrder = 20;
  world.add(dome);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(DOME_RADIUS, 0.026, 14, 120),
    materials.brass,
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = DOME_Y;
  world.add(rim);

  const finial = new THREE.Group();
  finial.position.y = DOME_Y + DOME_RADIUS - 0.01;
  world.add(finial);
  const finialKnob = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 18, 14),
    materials.brass,
  );
  finialKnob.scale.y = 0.8;
  finial.add(finialKnob);
  const finialSpike = new THREE.Mesh(
    new THREE.CylinderGeometry(0.006, 0.014, 0.1, 8),
    materials.brass,
  );
  finialSpike.position.y = 0.09;
  finial.add(finialSpike);

  const glassUniforms = {
    uTime: { value: 0 },
    uDroplet: { value: 0 },
    uFrost: { value: 0 },
    uStreak: { value: 0 },
  };

  const glassWeather = new THREE.Mesh(
    new THREE.SphereGeometry(DOME_RADIUS - 0.012, 64, 40, 0, TAU, 0, Math.PI / 2),
    new THREE.ShaderMaterial({
      uniforms: glassUniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.FrontSide,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uDroplet;
        uniform float uFrost;
        uniform float uStreak;
        varying vec2 vUv;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }

        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i), hash(i + vec2(1, 0)), f.x),
            mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x),
            f.y
          );
        }

        float fbm(vec2 p) {
          float value = 0.0;
          float amplitude = 0.5;
          for (int i = 0; i < 4; i += 1) {
            value += amplitude * noise(p);
            p *= 2.03;
            amplitude *= 0.5;
          }
          return value;
        }

        void main() {
          float low = smoothstep(0.85, 0.08, vUv.y);
          vec2 grid = vUv * vec2(96.0, 54.0);
          vec2 cell = floor(grid);
          vec2 f = fract(grid) - 0.5;
          float h = hash(cell);
          float dropShape = smoothstep(0.16, 0.04, length(f * vec2(1.0, 0.62)));
          float drop = dropShape * step(0.72, h) * uDroplet * low;
          float glint = smoothstep(0.065, 0.0, length(f - vec2(-0.06, 0.08))) * step(0.72, h) * uDroplet * low;

          float frostNoise = fbm(vUv * 11.0 + vec2(0.0, uTime * 0.01));
          float frost = smoothstep(0.38, 0.78, frostNoise + low * 0.55) * uFrost;

          float streakNoise = noise(vec2(vUv.x * 70.0, vUv.y * 2.4 + uTime * 0.12));
          float streak = smoothstep(0.72, 0.98, streakNoise) * uStreak * low;

          vec3 color = vec3(0.83, 0.92, 0.94);
          float alpha = drop * 0.26 + glint * 0.55 + frost * 0.28 + streak * 0.1;
          gl_FragColor = vec4(color, alpha);
        }
      `,
    }),
  );
  glassWeather.position.y = DOME_Y;
  glassWeather.renderOrder = 21;
  world.add(glassWeather);

  // -------------------------------------------------------------------------
  // Dial
  // -------------------------------------------------------------------------

  const dialGroup = new THREE.Group();
  dialGroup.position.set(0, 0.45, 2.575);
  dialGroup.rotation.x = -0.19;
  world.add(dialGroup);

  const dialFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.4, 64),
    new THREE.MeshBasicMaterial({
      map: makeTexture(makeDialTexture()),
      toneMapped: false,
    }),
  );
  dialFace.position.z = 0.02;
  dialGroup.add(dialFace);

  const dialBezel = new THREE.Mesh(
    new THREE.TorusGeometry(0.405, 0.026, 16, 80),
    materials.brass,
  );
  dialBezel.position.z = 0.026;
  dialGroup.add(dialBezel);

  const dialGlass = new THREE.Mesh(
    new THREE.CircleGeometry(0.39, 64),
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      metalness: 0,
      roughness: 0.03,
      transparent: true,
      opacity: 0.12,
      clearcoat: 1,
      envMapIntensity: 1,
      depthWrite: false,
    }),
  );
  dialGlass.position.z = 0.075;
  dialGroup.add(dialGlass);

  const needle = new THREE.Group();
  needle.position.z = 0.058;
  dialGroup.add(needle);

  const needleBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.014, 0.27, 0.012),
    materials.brass,
  );
  needleBody.position.y = 0.13;
  needle.add(needleBody);

  const needleTip = new THREE.Mesh(
    new THREE.ConeGeometry(0.026, 0.08, 4),
    new THREE.MeshStandardMaterial({
      color: 0xb44a32,
      metalness: 0.5,
      roughness: 0.35,
    }),
  );
  needleTip.position.y = 0.31;
  needle.add(needleTip);

  const needleCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.042, 0.026, 24),
    materials.brass,
  );
  needleCap.rotation.x = Math.PI / 2;
  needleCap.position.z = 0.01;
  needle.add(needleCap);

  const dialHit = new THREE.Mesh(
    new THREE.CircleGeometry(0.44, 32),
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    }),
  );
  dialHit.position.z = 0.08;
  dialGroup.add(dialHit);

  // -------------------------------------------------------------------------
  // Lights
  // -------------------------------------------------------------------------

  const sun = new THREE.DirectionalLight(0xffd9a0, 3);
  sun.position.set(3.5, 7.5, 4.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
  sun.shadow.camera.left = -4.2;
  sun.shadow.camera.right = 4.2;
  sun.shadow.camera.top = 5;
  sun.shadow.camera.bottom = -4;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 20;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  scene.add(sun);
  scene.add(sun.target);

  const hemisphere = new THREE.HemisphereLight(0x9fc4d4, 0x1a1a14, 0.8);
  scene.add(hemisphere);

  const fill = new THREE.DirectionalLight(0x7fb3c4, 0.3);
  fill.position.set(-4, 3.5, 5);
  scene.add(fill);
  scene.add(fill.target);

  const spot = new THREE.SpotLight(0xdfeef0, 2.2, 22, 0.5, 1, 1.2);
  spot.position.set(1.2, 7.5, 5);
  spot.target.position.set(1.2, 1.4, 0);
  scene.add(spot);
  scene.add(spot.target);

  // -------------------------------------------------------------------------
  // Update
  // -------------------------------------------------------------------------

  let elapsed = 0;
  let flash = 0;
  let stormWasActive = false;
  let stormTimer = 4.5;
  let lastSnow = -1;
  let lastWet = -1;

  const pointer = new THREE.Vector2();
  const pointerTarget = new THREE.Vector2();

  const tmpColor = new THREE.Color();
  const cloudWhite = new THREE.Color('#f4f1e8');
  const cloudDark = new THREE.Color('#3d444b');
  const treeGreen = new THREE.Color('#2f4a32');
  const roofColor = new THREE.Color('#39433f');

  function resize() {
    const width = canvas.clientWidth || window.innerWidth;
    const height = canvas.clientHeight || window.innerHeight;
    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, width / height > 1.12 ? 2 : 1.5),
    );
    renderer.setSize(width, height, false);

    const wide = width / height > 1.12;
    camera.aspect = width / height;
    camera.fov = wide ? 30 : 55;
    camera.updateProjectionMatrix();

    cameraBase.set(0, wide ? 3.0 : 3.2, wide ? 9.25 : 11.2);
    cameraTarget.set(wide ? 0.25 : 0, wide ? 1.38 : 2.4, 0);

    world.position.x = wide ? 1.15 : 0;
    contactShadow.position.x = wide ? 1.15 : 0;
    sun.target.position.set(wide ? 1.15 : 0, 0.9, 0);
    fill.target.position.set(wide ? 1.15 : 0, 0.9, 0);
    sun.target.updateMatrixWorld();
    fill.target.updateMatrixWorld();
  }

  function strikeLightning() {
    const impactX = (Math.random() - 0.5) * 1.9;
    const impactZ = (Math.random() - 0.5) * 1.9;
    const points = [];
    for (let i = 0; i < 10; i += 1) {
      const t = i / 9;
      const jitter = (1 - t) * 0.14;
      points.push(
        new THREE.Vector3(
          impactX + (Math.random() - 0.5) * jitter * 2,
          2.55 - t * 1.55,
          impactZ + (Math.random() - 0.5) * jitter * 2,
        ),
      );
    }
    bolt.geometry.setFromPoints(points);
    bolt.geometry.attributes.position.needsUpdate = true;
    boltMaterial.opacity = 1;
    boltLight.position.set(impactX, 1.15, impactZ);
    boltLight.intensity = 22;
    flash = 0.52;
    flashEl.style.opacity = '0.52';
    if (onThunder) {
      window.setTimeout(() => onThunder(), 550 + Math.random() * 900);
    }
  }

  function updateRain(dt, mix) {
    rain.visible = mix.rain > 0.01;
    rainMaterial.opacity = mix.rain * 0.58;
    if (!rain.visible) return;

    const array = rainGeometry.attributes.position.array;
    for (let i = 0; i < rainDrops.length; i += 1) {
      const drop = rainDrops[i];
      drop.y -= drop.speed * dt * (1 + mix.wind * 0.55);
      drop.x += mix.wind * dt * 0.5;
      drop.z += mix.wind * dt * 0.18;

      const ground = DOME_Y + islandHeight(drop.x, drop.z);
      if (drop.y < ground + 0.02) {
        const spot = randomDomePosition(1.0, 2.45);
        drop.x = spot.x;
        drop.y = spot.y;
        drop.z = spot.z;
      }

      const j = i * 6;
      array[j] = drop.x;
      array[j + 1] = drop.y + drop.length;
      array[j + 2] = drop.z;
      array[j + 3] = drop.x + mix.wind * 0.035;
      array[j + 4] = drop.y;
      array[j + 5] = drop.z + mix.wind * 0.012;
    }
    rainGeometry.attributes.position.needsUpdate = true;
  }

  function updateSnow(dt, mix, time) {
    snow.visible = mix.snow > 0.01;
    snowMaterial.opacity = mix.snow * 0.92;
    if (!snow.visible) return;

    const array = snowGeometry.attributes.position.array;
    for (let i = 0; i < snowFlakes.length; i += 1) {
      const flake = snowFlakes[i];
      flake.y -= flake.speed * dt * (1 + mix.wind * 0.35);
      flake.x += (Math.sin(time * 0.7 + flake.phase) * flake.drift + mix.wind * 0.06) * dt;
      flake.z += Math.cos(time * 0.6 + flake.phase * 1.3) * flake.drift * dt;

      const ground = DOME_Y + islandHeight(flake.x, flake.z);
      if (flake.y < ground + 0.02) {
        const spot = randomDomePosition(1.0, 2.45);
        flake.x = spot.x;
        flake.y = spot.y;
        flake.z = spot.z;
      }

      array[i * 3] = flake.x;
      array[i * 3 + 1] = flake.y;
      array[i * 3 + 2] = flake.z;
    }
    snowGeometry.attributes.position.needsUpdate = true;
  }

  function updateTerrain(mix) {
    if (Math.abs(mix.snowCover - lastSnow) > 0.003) {
      lastSnow = mix.snowCover;
      const attribute = terrainGeometry.attributes.color;
      const array = attribute.array;
      for (let i = 0; i < snowBias.length; i += 1) {
        const s = Math.min(1, mix.snowCover * snowBias[i]);
        array[i * 3] = baseColors[i * 3] * (1 - s) + snowColor.r * s;
        array[i * 3 + 1] = baseColors[i * 3 + 1] * (1 - s) + snowColor.g * s;
        array[i * 3 + 2] = baseColors[i * 3 + 2] * (1 - s) + snowColor.b * s;
      }
      attribute.needsUpdate = true;
    }

    if (Math.abs(mix.wet - lastWet) > 0.01) {
      lastWet = mix.wet;
      terrainMaterial.color.setScalar(1 - mix.wet * 0.24);
      terrainMaterial.roughness = 0.95 - mix.wet * 0.35;
    }
  }

  function update(dt, mix) {
    elapsed += dt;
    const time = elapsed;

    // Camera drift.
    if (!reduceMotion) {
      pointer.lerp(pointerTarget, 1 - Math.exp(-dt * 3.2));
      camera.position.set(
        cameraBase.x + pointer.x * 0.16,
        cameraBase.y - pointer.y * 0.07,
        cameraBase.z,
      );
      camera.lookAt(
        cameraTarget.x + pointer.x * 0.1,
        cameraTarget.y - pointer.y * 0.04,
        cameraTarget.z,
      );
      world.rotation.y = pointer.x * 0.012;
    } else {
      camera.position.copy(cameraBase);
      camera.lookAt(cameraTarget);
      world.rotation.y = 0;
    }

    // Sun and sky.
    sun.color.copy(mix.sunColor);
    sun.intensity = 0.15 + mix.sun * 3.3;
    hemisphere.color.copy(mix.skyTop);
    hemisphere.intensity = 0.18 + mix.ambient * 0.86;
    fill.color.copy(mix.skyHorizon);
    fill.intensity = 0.12 + mix.ambient * 0.22;
    spot.intensity = 0.25 + mix.sun * 0.25;
    renderer.toneMappingExposure = mix.exposure;

    skyUniforms.uTop.value.copy(mix.skyTop);
    skyUniforms.uHorizon.value.copy(mix.skyHorizon);
    skyUniforms.uSunColor.value.copy(mix.sunColor);
    skyUniforms.uSun.value = mix.sunIntensity;
    skyUniforms.uStars.value = mix.star;
    skyUniforms.uFlash.value = flash;
    skyUniforms.uAurora.value = mix.aurora;
    skyUniforms.uTime.value = time;

    lakeUniforms.uTime.value = time;
    lakeUniforms.uRain.value = mix.rain;
    lakeUniforms.uStorm.value = mix.storm;
    lakeUniforms.uSnow.value = mix.snowCover;
    lakeUniforms.uWind.value = mix.wind;
    lakeUniforms.uSkyTop.value.copy(mix.skyTop);
    lakeUniforms.uSkyHorizon.value.copy(mix.skyHorizon);
    lakeUniforms.uSunColor.value.copy(mix.sunColor);
    lakeUniforms.uSun.value = mix.sun;

    glassUniforms.uTime.value = time;
    glassUniforms.uDroplet.value = mix.droplet;
    glassUniforms.uFrost.value = mix.frost;
    glassUniforms.uStreak.value = mix.streak;

    // Clouds.
    cloudMaterial.color.copy(cloudWhite).lerp(cloudDark, mix.cloudDark);
    const cloudTime = reduceMotion ? 0 : time;
    for (const cloud of cloudMeshes) {
      const data = cloud.userData;
      const wanted = mix.cloud > data.threshold ? data.scale : 0.001;
      const smooth = 1 - Math.exp(-dt * 2.2);
      const scale = THREE.MathUtils.lerp(cloud.scale.x, wanted, smooth);
      cloud.scale.setScalar(scale);
      cloud.visible = scale > 0.012;
      cloud.position.x = data.baseX + Math.sin(cloudTime * data.speed + data.phase) * 0.12;
      cloud.position.z = data.baseZ + Math.cos(cloudTime * data.speed * 0.8 + data.phase) * 0.1;
      cloud.position.y = data.baseY + mix.cloudHeight;
    }

    // Landscape.
    updateTrees(reduceMotion ? 0 : time, reduceMotion ? 0 : mix.wind);
    foliageMaterial.color.copy(treeGreen).lerp(snowColor, mix.snowCover * 0.88);
    materials.roof.color.copy(roofColor).lerp(snowColor, mix.snowCover * 0.9);
    materials.plaster.color.setHex(0xd8cbb1).lerp(snowColor, mix.snowCover * 0.18);
    updateTerrain(mix);

    if (!reduceMotion) {
      boat.position.y = 0.105 + Math.sin(time * 1.2) * 0.004;
      boat.rotation.z = Math.sin(time * 0.9) * 0.03 + mix.lakeChop * 0.03;
      vane.rotation.y = Math.sin(time * 0.45) * 0.8 + mix.wind * 0.9;
    }

    houseLight.intensity = mix.houseGlow * 1.35;
    windowGlow.material.opacity = 0.24 + mix.houseGlow * 0.1;

    // Weather particles. Reduced motion keeps the weather, not the movement.
    if (!reduceMotion) {
      updateRain(dt, mix);
      updateSnow(dt, mix, time);
    } else {
      rain.visible = false;
      snow.visible = false;
    }

    // Smoke.
    smokeMaterial.opacity = reduceMotion ? 0 : mix.smoke * 0.28;
    const smokeArray = smokeGeometry.attributes.position.array;
    if (!reduceMotion) {
      for (let i = 0; i < smokeSeeds.length; i += 1) {
        const seed = smokeSeeds[i];
        const rise = (time * seed.speed + seed.phase) % 1;
        smokeArray[i * 3] = 0.12 + Math.sin(time * 0.8 + seed.drift) * 0.035 * rise;
        smokeArray[i * 3 + 1] = 0.47 + rise * 0.5;
        smokeArray[i * 3 + 2] = -0.07 + Math.cos(time * 0.7 + seed.drift) * 0.03 * rise;
      }
      smokeGeometry.attributes.position.needsUpdate = true;
    }

    // Birds.
    for (const bird of birdMeshes) {
      const data = bird.userData;
      const angle = time * data.speed + data.phase;
      if (!reduceMotion) {
        bird.position.set(
          Math.cos(angle) * data.radius,
          2.05 + Math.sin(time * 0.7 + data.phase) * 0.06,
          Math.sin(angle) * data.radius,
        );
        bird.rotation.y = -angle + Math.PI / 2;
        bird.rotation.z = Math.sin(time * 4 + data.phase) * 0.18;
      }
      bird.material.opacity = mix.bird * 0.55;
      bird.visible = !reduceMotion && mix.bird > 0.02;
    }

    // Storm.
    if (!reduceMotion && mix.storm > 0.62) {
      if (!stormWasActive) {
        stormWasActive = true;
        stormTimer = 1.3;
      }
      stormTimer -= dt;
      if (stormTimer <= 0) {
        strikeLightning();
        stormTimer = 4.8 + Math.random() * 5.5;
      }
    } else {
      stormWasActive = false;
      stormTimer = 4.8;
    }

    boltMaterial.opacity *= Math.exp(-dt * 6.5);
    boltLight.intensity *= Math.exp(-dt * 5.2);
    flash *= Math.exp(-dt * 7);
    flashEl.style.opacity = String(flash);

    renderer.render(scene, camera);
  }

  function setPointer(x, y) {
    pointerTarget.set(x, y);
  }

  function getDialHit(raycaster) {
    const hits = raycaster.intersectObject(dialHit, false);
    return hits[0] ?? null;
  }

  function screenToDialAngle(point) {
    const local = dialGroup.worldToLocal(point.clone());
    return Math.atan2(local.y, local.x);
  }

  resize();
  window.addEventListener('resize', resize);

  return {
    renderer,
    scene,
    camera,
    world,
    dialGroup,
    dialHit,
    needle,
    resize,
    update,
    setPointer,
    getDialHit,
    screenToDialAngle,
    strikeLightning,
  };
}
