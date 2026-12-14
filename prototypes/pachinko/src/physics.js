import {
  BALL_RADIUS,
  LAUNCH,
  PINS,
  POCKETS,
  PLAYFIELD,
  SEGMENTS,
} from './layout.js';

const EPS = 1e-6;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

const closestOnSegment = (px, py, ax, ay, bx, by) => {
  const dx = bx - ax;
  const dy = by - ay;
  const lengthSq = dx * dx + dy * dy;
  if (lengthSq < EPS) return { x: ax, y: ay };
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / lengthSq, 0, 1);
  return { x: ax + dx * t, y: ay + dy * t };
};

/**
 * A 2D circle-in-a-machine solver. The ball is a circle, the pins are circles,
 * the walls are segments, and the playfield is one plane. That is the whole
 * physics problem, so there is no reason to ship a wasm engine for it.
 */
export class PachinkoPhysics {
  constructor() {
    this.radius = BALL_RADIUS;
    this.gravity = -6.6;
    this.restitution = 0.44;
    this.wallRestitution = 0.6;
    this.ball = this.makeBall();
    this.stuck = 0;
    this.nudges = 0;
    this.maxNudges = 3;
    this.onPocket = null;
    this.onHit = null;
    this.onNudge = null;
  }

  makeBall() {
    return {
      x: LAUNCH.x,
      y: LAUNCH.y,
      vx: 0,
      vy: 0,
      active: false,
      pocket: null,
      age: 0,
    };
  }

  reset() {
    this.ball = this.makeBall();
    this.stuck = 0;
    this.nudges = 0;
  }

  launch(power = 1) {
    if (this.ball.active) return false;
    const p = clamp(power, 0.2, 1);
    this.ball.x = LAUNCH.x;
    this.ball.y = LAUNCH.y;
    this.ball.vx = -0.55 - p * 0.15 + (Math.random() - 0.5) * 0.8;
    this.ball.vy = 8.8 + p * 1.6;
    this.ball.active = true;
    this.ball.pocket = null;
    this.ball.age = 0;
    this.stuck = 0;
    this.nudges = 0;
    return true;
  }

  nudge(direction) {
    if (!this.ball.active) return false;
    if (this.nudges >= this.maxNudges) return false;
    const dir = direction < 0 ? -1 : 1;
    this.nudges += 1;
    this.ball.vx += dir * 1.15;
    this.ball.vy += 0.32;
    this.stuck = 0;
    this.onNudge?.(dir, this.nudges);
    return true;
  }

  step(dt) {
    if (!this.ball.active) return;
    const steps = 4;
    for (let i = 0; i < steps; i += 1) {
      this.simulate(dt / steps);
      if (!this.ball.active) break;
    }
  }

  simulate(dt) {
    const ball = this.ball;
    if (!ball.active) return;

    ball.age += dt;
    ball.vy += this.gravity * dt;
    ball.vx *= 1 - 0.06 * dt;
    ball.vy *= 1 - 0.015 * dt;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;

    // Pins.
    for (const pin of PINS) {
      const dx = ball.x - pin.x;
      const dy = ball.y - pin.y;
      const min = this.radius + pin.r;
      const dist = Math.hypot(dx, dy);
      if (dist >= min) continue;

      const nx = dist > EPS ? dx / dist : 1;
      const ny = dist > EPS ? dy / dist : 0;
      ball.x = pin.x + nx * min;
      ball.y = pin.y + ny * min;

      const vn = ball.vx * nx + ball.vy * ny;
      if (vn < 0) {
        ball.vx -= (1 + this.restitution) * vn * nx;
        ball.vy -= (1 + this.restitution) * vn * ny;
        ball.vx *= 0.988;
        ball.vy *= 0.988;
        this.onHit?.(Math.abs(vn), ball.x - nx * this.radius, ball.y - ny * this.radius);
      }
    }

    // Segments.
    for (const segment of SEGMENTS) {
      const closest = closestOnSegment(
        ball.x,
        ball.y,
        segment.ax,
        segment.ay,
        segment.bx,
        segment.by,
      );
      const dx = ball.x - closest.x;
      const dy = ball.y - closest.y;
      const dist = Math.hypot(dx, dy);
      if (dist >= this.radius) continue;

      let nx;
      let ny;
      if (dist > EPS) {
        nx = dx / dist;
        ny = dy / dist;
      } else {
        const sx = segment.bx - segment.ax;
        const sy = segment.by - segment.ay;
        const length = Math.hypot(sx, sy) || 1;
        nx = -sy / length;
        ny = sx / length;
      }

      ball.x = closest.x + nx * this.radius;
      ball.y = closest.y + ny * this.radius;

      const vn = ball.vx * nx + ball.vy * ny;
      if (vn < 0) {
        ball.vx -= (1 + this.wallRestitution) * vn * nx;
        ball.vy -= (1 + this.wallRestitution) * vn * ny;
        ball.vx *= 0.994;
        ball.vy *= 0.994;
        this.onHit?.(Math.abs(vn) * 0.75, closest.x, closest.y);
      }
    }

    // Pocket capture. The ball is caught before it reaches the floor.
    if (ball.y < 0.5 && ball.vy < 0.35) {
      const pocket = POCKETS.find(
        (entry) => Math.abs(ball.x - entry.x) < entry.width / 2 - 0.01,
      );
      if (pocket) {
        this.capture(pocket);
        return;
      }
    }

    // Outer bounds, in case a segment is missed at high speed.
    if (ball.x < PLAYFIELD.minX + this.radius) {
      ball.x = PLAYFIELD.minX + this.radius;
      ball.vx = Math.abs(ball.vx) * this.wallRestitution;
    } else if (ball.x > PLAYFIELD.maxX - this.radius) {
      ball.x = PLAYFIELD.maxX - this.radius;
      ball.vx = -Math.abs(ball.vx) * this.wallRestitution;
    }

    if (ball.y < PLAYFIELD.minY + this.radius) {
      ball.y = PLAYFIELD.minY + this.radius;
      ball.vy = Math.abs(ball.vy) * this.wallRestitution;
      ball.vx *= 0.98;
    }

    if (ball.y > PLAYFIELD.maxY - this.radius) {
      ball.y = PLAYFIELD.maxY - this.radius;
      ball.vy = -Math.abs(ball.vy) * this.wallRestitution;
    }

    // No ball should take more than a few seconds. If it is still wandering,
    // give it to the nearest pocket.
    if (ball.age > 5.2) {
      const nearest = POCKETS.reduce((best, pocket) => {
        const distance = Math.abs(pocket.x - ball.x);
        return distance < best.distance ? { pocket, distance } : best;
      }, { pocket: POCKETS[0], distance: Infinity }).pocket;
      this.capture(nearest);
      return;
    }

    // If the ball finds a quiet pocket in the field, nudge it loose or drop it.
    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed < 0.34) this.stuck += dt;
    else this.stuck = 0;

    if (this.stuck > 1.1) {
      if (ball.y < 1.35) {
        const nearest = POCKETS.reduce((best, pocket) => {
          const distance = Math.abs(pocket.x - ball.x);
          return distance < best.distance ? { pocket, distance } : best;
        }, { pocket: POCKETS[0], distance: Infinity }).pocket;
        this.capture(nearest);
      } else if (ball.y > 2.2) {
        // The apex of the arc is a stable point. Push the ball back into the
        // field instead of letting it balance there.
        ball.vx -= 1.9;
        ball.vy -= 0.5;
        this.stuck = 0;
      } else {
        ball.vx += (Math.random() - 0.5) * 2.2;
        ball.vy += 0.9;
        this.stuck = 0;
      }
    }
  }

  capture(pocket) {
    const ball = this.ball;
    ball.active = false;
    ball.pocket = pocket;
    ball.vx = 0;
    ball.vy = 0;
    ball.x = pocket.x;
    ball.y = 0.42;
    this.onPocket?.(pocket, ball);
  }
}
