import * as THREE from 'three';

const _delta = new THREE.Vector3();
const _normal = new THREE.Vector3();
const _axis = new THREE.Vector3();
const _quat = new THREE.Quaternion();

const SOLVER_PASSES = 4;
const POSITION_CORRECTION = 0.8;
const CONTACT_SLOP = 0.0008;
const WAKE_SPEED = 0.08;
const SLEEP_SPEED_SQ = 0.0025;
const SLEEP_SPIN_SQ = 0.08;
const SLEEP_TIME = 0.5;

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
      body.supported = false;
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
        body.supported = true;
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
      body.angVel.multiplyScalar(1 - 1.4 * dt);
    }

    for (let pass = 0; pass < SOLVER_PASSES; pass += 1) {
      for (let i = 0; i < this.bodies.length; i += 1) {
        const a = this.bodies[i];
        if (a.removed) continue;

        for (let j = i + 1; j < this.bodies.length; j += 1) {
          const b = this.bodies[j];
          if (b.removed) continue;
          if (a.held && b.held) continue;
          if (a.asleep && b.asleep) continue;

          _delta.subVectors(b.pos, a.pos);
          const distance = _delta.length();
          const minDistance = a.radius + b.radius;
          if (distance >= minDistance || distance < 1e-5) continue;

          _normal.copy(_delta).divideScalar(distance);
          const overlap = minDistance - distance;
          const normalX = _normal.x;
          const normalY = _normal.y;
          const normalZ = _normal.z;
          const relative =
            (b.vel.x - a.vel.x) * normalX +
            (b.vel.y - a.vel.y) * normalY +
            (b.vel.z - a.vel.z) * normalZ;

          // Sleeping bodies are static until a real impact or the carried
          // prize pushes into them. Tiny settled overlaps never wake the pile.
          if (a.asleep && (b.held || relative < -WAKE_SPEED)) {
            a.asleep = false;
            a.sleepTimer = 0;
          }
          if (b.asleep && (a.held || relative < -WAKE_SPEED)) {
            b.asleep = false;
            b.sleepTimer = 0;
          }
          if (a.asleep && b.asleep) continue;

          const aDynamic = !a.held && !a.asleep;
          const bDynamic = !b.held && !b.asleep;
          if (!aDynamic && !bDynamic) continue;

          if (aDynamic) a.supported = true;
          if (bDynamic) b.supported = true;

          const correction = Math.max(overlap - CONTACT_SLOP, 0) * POSITION_CORRECTION;
          if (correction > 0) {
            if (aDynamic && bDynamic) {
              a.pos.addScaledVector(_normal, -correction * 0.5);
              b.pos.addScaledVector(_normal, correction * 0.5);
            } else if (aDynamic) {
              a.pos.addScaledVector(_normal, -correction);
            } else {
              b.pos.addScaledVector(_normal, correction);
            }
          }

          if (relative < 0) {
            if (aDynamic && bDynamic) {
              const impulse = -(1 + this.restitution) * relative * 0.5;
              a.vel.addScaledVector(_normal, -impulse);
              b.vel.addScaledVector(_normal, impulse);
            } else if (aDynamic) {
              const impulse = -(1 + this.restitution) * relative;
              a.vel.addScaledVector(_normal, -impulse);
            } else {
              const impulse = -(1 + this.restitution) * relative;
              b.vel.addScaledVector(_normal, impulse);
            }
          }
        }
      }
    }

    for (const body of this.bodies) {
      if (body.held || body.removed || body.asleep) continue;

      const floorY = floor + body.radius;
      if (body.pos.y < floorY) {
        body.pos.y = floorY;
        if (body.vel.y < 0) body.vel.y *= -this.restitution;
        body.supported = true;
      }
      if (body.pos.x < minX + body.radius) {
        body.pos.x = minX + body.radius;
        if (body.vel.x < 0) body.vel.x *= -this.restitution;
      } else if (body.pos.x > maxX - body.radius) {
        body.pos.x = maxX - body.radius;
        if (body.vel.x > 0) body.vel.x *= -this.restitution;
      }
      if (body.pos.z < minZ + body.radius) {
        body.pos.z = minZ + body.radius;
        if (body.vel.z < 0) body.vel.z *= -this.restitution;
      } else if (body.pos.z > maxZ - body.radius) {
        body.pos.z = maxZ - body.radius;
        if (body.vel.z > 0) body.vel.z *= -this.restitution;
      }

      if (
        body.supported &&
        body.vel.lengthSq() < SLEEP_SPEED_SQ &&
        body.angVel.lengthSq() < SLEEP_SPIN_SQ
      ) {
        body.sleepTimer += dt;
        if (body.sleepTimer > SLEEP_TIME) {
          body.asleep = true;
          body.sleepTimer = 0;
          body.vel.set(0, 0, 0);
          body.angVel.set(0, 0, 0);
        }
      } else {
        body.sleepTimer = 0;
      }
    }
  }

  grab(x, z, y) {
    let best = null;
    let bestDistance = Infinity;

    for (const body of this.bodies) {
      if (body.removed || body.held) continue;

      const dy = Math.abs(body.pos.y - y);
      if (dy > body.radius + 0.12) continue;

      const dx = body.pos.x - x;
      const dz = body.pos.z - z;
      const distance = Math.hypot(dx, dz);
      if (distance > 0.18) continue;

      if (distance < bestDistance) {
        best = body;
        bestDistance = distance;
      }
    }

    if (best) {
      // Removing a body can pull support out from neighbors; wake the pile so
      // it can resettle instead of leaving sleeping prizes suspended.
      for (const body of this.bodies) {
        if (body.removed || body === best) continue;
        body.asleep = false;
        body.sleepTimer = 0;
      }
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
