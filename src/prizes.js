import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { makeTagTexture } from './textures.js';

function makeMaterial(project, noiseTexture) {
  const color = new THREE.Color(project.color);

  if (project.shape === 'sphere') {
    return new THREE.MeshStandardMaterial({
      color: 0xffffff,
      metalness: 1,
      roughness: 0.1,
      envMapIntensity: 1.5,
    });
  }

  if (project.shape === 'torus') {
    return new THREE.MeshPhysicalMaterial({
      color: 0x121212,
      metalness: 0.35,
      roughness: 0.24,
      clearcoat: 0.7,
      clearcoatRoughness: 0.18,
      envMapIntensity: 1.1,
    });
  }

  if (project.shape === 'icosahedron') {
    return new THREE.MeshPhysicalMaterial({
      color,
      metalness: 0,
      roughness: 0.12,
      transmission: 0.55,
      thickness: 0.18,
      ior: 1.5,
      transparent: true,
      envMapIntensity: 1.3,
    });
  }

  return new THREE.MeshPhysicalMaterial({
    color,
    metalness: 0.02,
    roughness: 0.78,
    clearcoat: 0.08,
    clearcoatRoughness: 0.6,
    sheen: 0.9,
    sheenRoughness: 0.85,
    sheenColor: color.clone().lerp(new THREE.Color(0xffffff), 0.55),
    bumpMap: noiseTexture,
    bumpScale: 0.006,
    envMapIntensity: 0.85,
  });
}

function makeGeometry(shape) {
  switch (shape) {
    case 'sphere':
      return new THREE.SphereGeometry(0.115, 48, 32);
    case 'capsule':
      return new THREE.CapsuleGeometry(0.07, 0.12, 8, 24);
    case 'torus':
      return new THREE.TorusGeometry(0.1, 0.038, 24, 48);
    case 'box':
      return new RoundedBoxGeometry(0.22, 0.15, 0.15, 5, 0.035);
    case 'cylinder':
      return new THREE.CylinderGeometry(0.085, 0.085, 0.2, 32);
    case 'icosahedron':
      return new THREE.IcosahedronGeometry(0.115, 0);
    case 'cone':
      return new THREE.ConeGeometry(0.11, 0.2, 32);
    case 'cube':
    default:
      return new RoundedBoxGeometry(0.19, 0.19, 0.19, 5, 0.05);
  }
}

function addDetails(group, project, material) {
  const cream = new THREE.MeshStandardMaterial({
    color: 0xf5f5f5,
    roughness: 0.7,
    metalness: 0,
  });
  const dark = new THREE.MeshStandardMaterial({
    color: 0x141414,
    roughness: 0.5,
    metalness: 0.1,
  });

  if (project.shape === 'sphere') {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.15, 0.006, 10, 64),
      dark,
    );
    ring.rotation.x = Math.PI * 0.42;
    ring.rotation.y = Math.PI * 0.1;
    ring.castShadow = true;
    group.add(ring);
  }

  if (project.shape === 'capsule') {
    const seam = new THREE.Mesh(
      new THREE.TorusGeometry(0.0715, 0.0035, 8, 32),
      dark,
    );
    seam.rotation.x = Math.PI / 2;
    seam.castShadow = true;
    group.add(seam);
  }

  if (project.shape === 'cylinder') {
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0875, 0.0875, 0.026, 32, 1, true),
      cream,
    );
    band.position.y = 0.025;
    band.castShadow = true;
    group.add(band);
  }

  if (project.shape === 'cone') {
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.028, 20, 16), cream);
    tip.position.y = 0.1;
    tip.castShadow = true;
    group.add(tip);
  }

  if (project.shape === 'cube' || project.shape === 'box') {
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.037, 32), cream);
    face.position.z = project.shape === 'cube' ? 0.096 : 0.076;
    face.castShadow = false;
    group.add(face);

    const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.009, 20), dark);
    pupil.position.set(0.012, 0.008, face.position.z + 0.001);
    group.add(pupil);
  }

  if (project.shape === 'torus') {
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.022, 16, 12), cream);
    bead.position.set(0, 0.135, 0);
    bead.castShadow = true;
    group.add(bead);
  }

  if (project.shape === 'icosahedron') {
    const core = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.042, 0),
      new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.4 }),
    );
    core.castShadow = true;
    group.add(core);
  }

  // A tiny hang tag. Sprites always face the camera, which keeps the number
  // readable while the prize tumbles.
  const tagTexture = makeTagTexture(project.number);
  const tag = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: tagTexture,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  tag.scale.set(0.062, 0.078, 1);
  tag.position.set(0.09, 0.085, 0.072);
  group.add(tag);

  const string = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0012, 0.0012, 0.06, 4),
    dark,
  );
  string.position.set(0.068, 0.068, 0.052);
  string.rotation.z = -0.7;
  string.rotation.x = 0.4;
  group.add(string);

  // Give every prize a soft contact ring so the pile reads even in shadow.
  const halo = new THREE.Mesh(
    new THREE.CircleGeometry(0.14, 24),
    new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.06,
      depthWrite: false,
    }),
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = -0.12;
  group.add(halo);

  return material;
}

export function createPrize(project, { noiseTexture }) {
  const group = new THREE.Group();
  const material = makeMaterial(project, noiseTexture);
  const geometry = makeGeometry(project.shape);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  addDetails(group, project, material);

  let radius = 0.12;
  if (project.shape === 'cube') radius = 0.135;
  if (project.shape === 'box') radius = 0.125;
  if (project.shape === 'sphere') radius = 0.12;
  if (project.shape === 'torus') radius = 0.125;

  return { group, radius, project };
}
