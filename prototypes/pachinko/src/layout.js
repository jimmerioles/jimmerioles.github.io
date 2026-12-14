// The playfield is a 2D world. It is rendered in 3D, but the ball never leaves
// this plane, so collision stays simple and deterministic.

export const PLAYFIELD = {
  minX: -0.94,
  maxX: 0.94,
  minY: 0.14,
  maxY: 3.02,
  width: 1.88,
  height: 2.88,
  centerY: 1.58,
};

export const BALL_RADIUS = 0.052;

export const LAUNCH = {
  x: 0.83,
  y: 0.95,
};

// Eight pockets, centred under the pin field. The numbers are the project
// numbers, so a pocket is always a specific piece of work.
const POCKET_WIDTH = 0.222;
const POCKET_GAP = 0.016;
const POCKET_COUNT = 8;
const POCKET_SPAN = POCKET_COUNT * POCKET_WIDTH + (POCKET_COUNT - 1) * POCKET_GAP;
const POCKET_START = -POCKET_SPAN / 2 + POCKET_WIDTH / 2;

export const POCKETS = Array.from({ length: POCKET_COUNT }, (_, index) => ({
  index,
  number: String(index + 1).padStart(2, '0'),
  x: POCKET_START + index * (POCKET_WIDTH + POCKET_GAP),
  width: POCKET_WIDTH,
  top: 0.56,
  floor: 0.16,
}));

export const POCKET_DIVIDERS = Array.from(
  { length: POCKET_COUNT - 1 },
  (_, index) => POCKETS[index].x + POCKET_WIDTH / 2 + POCKET_GAP / 2,
);

// A diamond lattice of pins, with a clear central lane for the sun.
const PIN_ROWS = [1.95, 1.77, 1.59, 1.41, 1.23, 1.05, 0.87];
const PINS = [];

PIN_ROWS.forEach((y, row) => {
  const offset = row % 2 === 0 ? 0 : 0.14;
  for (let x = -0.84 + offset; x <= 0.85; x += 0.28) {
    const px = Math.round(x * 1000) / 1000;
    if (px > 0.7) continue;
    if (Math.abs(px) < 0.12 && y > 1.1 && y < 1.8) continue;
    if (Math.hypot(px, y - 1.4) < 0.23) continue;
    PINS.push({ x: px, y, r: 0.023 });
  }
});

// Three feature pegs: two brass shoulders and the sun at the centre.
PINS.push({ x: -0.5, y: 1.7, r: 0.044, feature: 'brass' });
PINS.push({ x: 0.5, y: 1.7, r: 0.044, feature: 'brass' });
PINS.push({ x: 0, y: 1.4, r: 0.115, feature: 'sun' });
PINS.push({ x: 0, y: 2.96, r: 0.032, feature: 'brass' });

export { PINS };

export const SEGMENTS = [];

// Cabinet walls.
SEGMENTS.push({ ax: -0.94, ay: 0.14, bx: -0.94, by: 2.1, wall: true });
SEGMENTS.push({ ax: 0.94, ay: 0.14, bx: 0.94, by: 2.1, wall: true });
SEGMENTS.push({ ax: -0.94, ay: 0.14, bx: 0.94, by: 0.14, wall: true });

// The launch lane. The ball rides up the right side, meets a quarter-circle
// rail at the top, and is turned left into the field.
SEGMENTS.push({ ax: 0.94, ay: 0.14, bx: 0.94, by: 2.1, wall: true });
SEGMENTS.push({ ax: 0.72, ay: 0.34, bx: 0.72, by: 2.0, wall: true });

const LAUNCH_CURVE = { cx: 0.72, cy: 2.0, r: 0.22, steps: 16 };
for (let i = 0; i < LAUNCH_CURVE.steps; i += 1) {
  const a0 = (i / LAUNCH_CURVE.steps) * (Math.PI / 2);
  const a1 = ((i + 1) / LAUNCH_CURVE.steps) * (Math.PI / 2);
  SEGMENTS.push({
    ax: LAUNCH_CURVE.cx + Math.cos(a0) * LAUNCH_CURVE.r,
    ay: LAUNCH_CURVE.cy + Math.sin(a0) * LAUNCH_CURVE.r,
    bx: LAUNCH_CURVE.cx + Math.cos(a1) * LAUNCH_CURVE.r,
    by: LAUNCH_CURVE.cy + Math.sin(a1) * LAUNCH_CURVE.r,
    wall: true,
  });
}

// Pocket dividers.
for (const x of POCKET_DIVIDERS) {
  SEGMENTS.push({ ax: x, ay: 0.16, bx: x, by: 0.56, wall: true });
}

export const MACHINE = {
  width: 2.18,
  height: 3.48,
  depth: 0.72,
  baseY: 0,
  glassZ: 0.17,
  playfieldZ: 0,
  ballZ: 0.075,
  frame: 0.11,
};
