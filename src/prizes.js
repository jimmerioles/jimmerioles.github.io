import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { makeTagTexture } from './textures.js';

function makeMaterial(project, noiseTexture) {
  const color = new THREE.Color(project.color);

  if (project.shape === 'sphere') {
    return new THREE.MeshStandardMaterial({
      color: 0xc6ced8,
      metalness: 1,
      roughness: 0.14,
      envMapIntensity: 1.2,
    });
  }

  if (project.shape === 'torus') {
    return new THREE.MeshPhysicalMaterial({
      color,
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

  if (project.shape === 'dodecahedron') {
    return new THREE.MeshPhysicalMaterial({
      color,
      metalness: 0.18,
      roughness: 0.3,
      clearcoat: 0.78,
      clearcoatRoughness: 0.2,
      envMapIntensity: 1.1,
    });
  }

  if (project.shape === 'octahedron') {
    return new THREE.MeshPhysicalMaterial({
      color,
      metalness: 0.35,
      roughness: 0.2,
      clearcoat: 0.65,
      clearcoatRoughness: 0.16,
      envMapIntensity: 1.2,
    });
  }

  if (project.shape === 'tetrahedron') {
    return new THREE.MeshPhysicalMaterial({
      color,
      metalness: 0.12,
      roughness: 0.24,
      clearcoat: 0.8,
      clearcoatRoughness: 0.18,
      envMapIntensity: 1.1,
    });
  }

  if (project.shape === 'orb') {
    return new THREE.MeshPhysicalMaterial({
      color,
      metalness: 0.05,
      roughness: 0.44,
      clearcoat: 0.38,
      clearcoatRoughness: 0.3,
      envMapIntensity: 0.75,
    });
  }

  if (project.shape === 'drum') {
    return new THREE.MeshPhysicalMaterial({
      color,
      metalness: 0.12,
      roughness: 0.5,
      clearcoat: 0.2,
      clearcoatRoughness: 0.4,
      envMapIntensity: 0.75,
    });
  }

  if (project.shape === 'lens') {
    return new THREE.MeshPhysicalMaterial({
      color,
      metalness: 0.5,
      roughness: 0.3,
      clearcoat: 0.4,
      clearcoatRoughness: 0.2,
      envMapIntensity: 1.1,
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
    case 'dodecahedron':
      return new THREE.DodecahedronGeometry(0.115, 0);
    case 'octahedron':
      return new THREE.OctahedronGeometry(0.12, 0);
    case 'knot':
      return new THREE.TorusKnotGeometry(0.075, 0.026, 96, 14, 2, 3);
    case 'tetrahedron':
      return new THREE.TetrahedronGeometry(0.135, 0);
    case 'orb':
      return new THREE.SphereGeometry(0.1, 48, 32);
    case 'drum':
      return new THREE.CylinderGeometry(0.1, 0.1, 0.14, 32);
    case 'lens':
      return new THREE.CylinderGeometry(0.1, 0.1, 0.072, 40);
    case 'cube':
    default:
      return new RoundedBoxGeometry(0.19, 0.19, 0.19, 5, 0.05);
  }
}

function addDetails(group, project) {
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

  if (project.shape === 'dodecahedron') {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.128, 0.006, 10, 64), cream);
    ring.rotation.x = Math.PI * 0.46;
    ring.rotation.y = Math.PI * 0.16;
    ring.castShadow = true;
    group.add(ring);
  }

  if (project.shape === 'octahedron') {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.138, 0.0045, 10, 64), dark);
    ring.rotation.x = Math.PI * 0.43;
    ring.rotation.y = Math.PI * 0.14;
    ring.castShadow = true;
    group.add(ring);
  }

  if (project.shape === 'orb') {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.128, 0.0045, 10, 64), dark);
    ring.rotation.x = Math.PI * 0.46;
    ring.rotation.y = Math.PI * 0.1;
    ring.castShadow = true;
    group.add(ring);
  }

  if (project.shape === 'drum') {
    for (const y of [-0.056, 0.056]) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.101, 0.006, 10, 48), dark);
      band.rotation.x = Math.PI / 2;
      band.position.y = y;
      band.castShadow = true;
      group.add(band);
    }
    const inlay = new THREE.Mesh(new THREE.TorusGeometry(0.102, 0.0025, 8, 48), cream);
    inlay.rotation.x = Math.PI / 2;
    inlay.castShadow = false;
    group.add(inlay);
  }

  if (project.shape === 'lens') {
    for (const y of [-0.036, 0.036]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.006, 12, 48), cream);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = y;
      ring.castShadow = true;
      group.add(ring);

      const glass = new THREE.Mesh(new THREE.CircleGeometry(0.061, 36), dark);
      glass.rotation.x = y > 0 ? -Math.PI / 2 : Math.PI / 2;
      glass.position.y = y > 0 ? y + 0.001 : y - 0.001;
      group.add(glass);
    }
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

}

export function createPrize(project, { noiseTexture }) {
  const group = new THREE.Group();
  const material = makeMaterial(project, noiseTexture);
  const geometry = makeGeometry(project.shape);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  addDetails(group, project);

  let radius = 0.12;
  if (project.shape === 'cube') radius = 0.135;
  if (project.shape === 'box') radius = 0.125;
  if (project.shape === 'sphere') radius = 0.12;
  if (project.shape === 'torus') radius = 0.125;
  if (project.shape === 'dodecahedron') radius = 0.12;
  if (project.shape === 'octahedron') radius = 0.125;
  if (project.shape === 'knot') radius = 0.13;
  if (project.shape === 'tetrahedron') radius = 0.135;
  if (project.shape === 'orb') radius = 0.12;
  if (project.shape === 'drum') radius = 0.12;
  if (project.shape === 'lens') radius = 0.12;

  return { group, radius, project };
}
