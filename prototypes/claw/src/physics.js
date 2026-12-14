import * as THREE from 'three';

const _delta = new THREE.Vector3();
const _normal = new THREE.Vector3();
const _axis = new THREE.Vector3();
const _quat = new THREE.Quaternion();

/**
 * A deliberately small rigid-body-ish solver for a pile of roughly spherical
 * prizes. It is not a physics engine. It is enough to make the pile settle,
 * shove, and roll without shipping 3 MB of wasm for a single hero interaction.
 */
export class PrizePhysics {
  constructor(bounds) {
    this.bounds = bounds;
    this.bodies = [];
    this.accumulator = 0;
    this.fixedDt = 1 / 60;
    this.gravity = -5.2;
    this.restitution = 0.18;
    this.friction = 0.9;
  }

  add(body) {
    this.bodies.push(body);
  }

  step(dt) {
    this.accumulator = Math.min(this.accumulator + dt, 0.1);
    while (this.accumulator >= this.fixedDt) {
      this.simulate(this.fixedDt);
      this.accumulator -= this.fixedDt;
    }

    for (const body of this.bodies) {
      if (body.removed) continue;
      body.mesh.position.copy(body.pos);
      body.mesh.quaternion.copy(body.quat);
    }
  }

  simulate(dt) {
    const { minX, maxX, minZ, maxZ, floor } = this.bounds;

    for (const body of this.bodies) {
      if (body.held || body.removed || body.asleep) continue;

      body.vel.y += this.gravity * dt;
      body.vel.multiplyScalar(0.999);
      body.pos.addScaledVector(body.vel, dt);

      const floorY = floor + body.radius;
      if (body.pos.y <= floorY) {
        body.pos.y = floorY;
        if (body.vel.y < 0) body.vel.y *= -this.restitution;
        body.vel.x *= this.friction;
        body.vel.z *= this.friction;
        body.angVel.multiplyScalar(0.94);
        body.sleepTimer += dt;
      } else {
        body.sleepTimer = 0;
      }

      if (body.pos.x < minX + body.radius) {
        body.pos.x = minX + body.radius;
        body.vel.x = Math.abs(body.vel.x) * this.restitution;
      } else if (body.pos.x > maxX - body.radius) {
        body.pos.x = maxX - body.radius;
        body.vel.x = -Math.abs(body.vel.x) * this.restitution;
      }

      if (body.pos.z < minZ + body.radius) {
        body.pos.z = minZ + body.radius;
        body.vel.z = Math.abs(body.vel.z) * this.restitution;
      } else if (body.pos.z > maxZ - body.radius) {
        body.pos.z = maxZ - body.radius;
        body.vel.z = -Math.abs(body.vel.z) * this.restitution;
      }

      if (body.pos.y <= floorY + 0.002) {
        body.angVel.x = (body.vel.z / body.radius) * 0.65;
        body.angVel.z = (-body.vel.x / body.radius) * 0.65;
        body.angVel.y *= 0.98;
      }

      if (body.angVel.lengthSq() > 1e-7) {
        const angle = body.angVel.length() * dt;
        _axis.copy(body.angVel).normalize();
        _quat.setFromAxisAngle(_axis, angle);
        body.quat.premultiply(_quat).normalize();
      }

      if (body.vel.lengthSq() < 0.0006 && body.sleepTimer > 0.55) {
        body.asleep = true;
        body.vel.set(0, 0, 0);
        body.angVel.set(0, 0, 0);
      }
    }

    for (let pass = 0; pass < 2; pass += 1) {
      for (let i = 0; i < this.bodies.length; i += 1) {
        const a = this.bodies[i];
        if (a.removed) continue;

        for (let j = i + 1; j < this.bodies.length; j += 1) {
          const b = this.bodies[j];
          if (b.removed) continue;
          if (a.held && b.held) continue;

          _delta.subVectors(b.pos, a.pos);
          const distance = _delta.length();
          const minDistance = a.radius + b.radius;
          if (distance >= minDistance || distance < 1e-5) continue;

          _normal.copy(_delta).divideScalar(distance);
          const overlap = minDistance - distance;

          if (!a.held) {
            a.pos.addScaledVector(_normal, -overlap * 0.5);
            a.asleep = false;
            a.sleepTimer = 0;
          }
          if (!b.held) {
            b.pos.addScaledVector(_normal, overlap * 0.5);
            b.asleep = false;
            b.sleepTimer = 0;
          }

          const relative = b.vel.clone().sub(a.vel).dot(_normal);
          if (relative < 0) {
            const impulse = -(1 + this.restitution) * relative * 0.5;
            if (!a.held) a.vel.addScaledVector(_normal, -impulse);
            if (!b.held) b.vel.addScaledVector(_normal, impulse);
          }
        }
      }
    }
  }

  grab(x, z, y) {
    let best = null;
    let bestDistance = Infinity;

    for (const body of this.bodies) {
      if (body.removed || body.held) continue;
      if (body.pos.y > y + 0.4) continue;
      const dx = body.pos.x - x;
      const dz = body.pos.z - z;
      const distance = Math.hypot(dx, dz);
      if (distance < bestDistance) {
        best = body;
        bestDistance = distance;
      }
    }

    // Guaranteed win: if the claw is over empty floor, take the highest prize
    // anyway. A portfolio should not punish a curious visitor.
    if (!best || bestDistance > 0.34) {
      let highest = null;
      for (const body of this.bodies) {
        if (body.removed || body.held) continue;
        if (!highest || body.pos.y > highest.pos.y) highest = body;
      }
      best = highest;
    }

    if (best) {
      best.held = true;
      best.vel.set(0, 0, 0);
      best.angVel.set(0, 0, 0);
      best.asleep = false;
      best.sleepTimer = 0;
    }

    return best;
  }

  release(body, dropVelocity = -1.1) {
    if (!body) return;
    body.held = false;
    body.vel.set((Math.random() - 0.5) * 0.25, dropVelocity, (Math.random() - 0.5) * 0.25);
    body.angVel.set((Math.random() - 0.5) * 2.4, (Math.random() - 0.5) * 2.4, (Math.random() - 0.5) * 2.4);
    body.asleep = false;
    body.sleepTimer = 0;
  }

  remove(body) {
    if (!body) return;
    body.held = false;
    body.removed = true;
    body.mesh.visible = false;
  }
}
