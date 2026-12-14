# The Pachinko

A working cover-page prototype: a precision-built pachinko machine for a
portfolio. Eight pockets, eight projects. Pull the plunger, let go, and whatever
the ball finds is yours.

![The Pachinko preview](./preview.webp)

## Run

```bash
npm install
npm run dev
```

Open [http://localhost:4325](http://localhost:4325).

```bash
npm run build
npm run preview
```

This is a standalone prototype. It is not wired into the Astro site yet.

## What is here

- A fully procedural machine: bone cabinet, vermilion and cobalt side wings,
  brass rails, chrome pins, clear glass, a plunger with a real spring, a marquee
  with chasing bulbs, eight pocket lights, a counter, and a ticket tray.
- A printed playfield generated on a canvas: a vermilion sun, rays, a measuring
  grid, cobalt waves, pocket labels, registration marks, and a serial.
- A custom 2D solver for the ball: gravity, circle-vs-pin and circle-vs-segment
  collisions, restitution, friction, pocket capture, a stuck-ball rescue, and a
  5.2 second lifetime cap.
- A complete loop: pull, launch, bounce, land, light the pocket, slide out a
  ticket, open the project dialog, count the collection, replay.
- Eight placeholder projects with a complete index below the fold.
- Synthesised sound, off by default: pin clicks, launch, pocket chime, nudge,
  tilt.
- Keyboard: Space to charge and release, arrow keys to nudge, Escape to dismiss
  the ticket.
- A reduced-motion path, a no-WebGL fallback, real buttons, a live region for the
  ticket, and focus return from the dialog.

## Art direction

The machine is furniture, not a carnival prop. Warm bone cabinet, ink frame,
vermilion and cobalt side wings, brass rails, one chrome ball. The printed
playfield is the only place where the machine raises its voice: a vermilion sun,
cobalt waves, a fine grid, and pocket labels that read like tickets.

The page is a poster: Anton for the headline, Instrument Serif for the italic
turn, DM Mono for the machine's small print, Inter for reading. The machine is
the only object with weight.

## How the interaction works

1. **Pull.** Drag down over the machine or hold Space. The plunger compresses,
   the spring stretches, the power meter fills, and the ball sinks into the
   chute.
2. **Launch.** Release. The ball rides the right lane, meets the quarter-circle
   rail at the top, and is turned into the pin field.
3. **Nudge.** Arrow keys or the on-screen controls. Three nudges per ball. The
   fourth attempt shakes the cabinet and buzzes.
4. **Land.** The ball is caught by a pocket. The pocket lights, the machine
   counter ticks, and the ticket slides out of the tray.
5. **Open.** The ticket opens a native dialog with the project, tags, and a link.
   "Play again" closes it, resets the ball, and returns to the top.
6. **Collect.** Eight unique projects. The score tracks unique pockets. A
   repeated pocket still opens its card.

## Physics notes

- The playfield is 2D (x, y) with a fixed camera. The ball is a circle, the pins
  are circles, the walls are segments. Rendering is 3D; collision is not.
- The solver runs four substeps per frame with a capped speed. It is tuned for
  feel, not accuracy: restitution 0.44, wall restitution 0.6, air drag, and
  tangential friction.
- A ball that finds a quiet spot is nudged loose. Below 1.35 units it is given to
  the nearest pocket. A 5.2 second lifetime cap guarantees every launch resolves.
- Pockets are 0.222 wide with 0.016 dividers. The ball is 0.104 across. The
  entrance is forgiving.
- The launch lane is a real wall; the quarter-circle at the top is 16 segments.
  The large arc above the field is decorative.
- Twenty-four test launches landed across all eight pockets in the current
  tuning. The distribution is not uniform, and should not be: a pachinko machine
  with a uniform distribution is a menu.

## Rendering notes

- three.js r187, vanilla, one canvas. No React, no R3F.
- GSAP for the plunger, ticket, tilt, and camera settle.
- Procedural geometry only. No GLB, no KTX2, no external textures.
- Canvas textures for the playfield, marquee, counter, pocket labels, and print
  registration. Fonts load from Google Fonts; the textures are redrawn after
  `document.fonts.ready`.
- One directional key light with a 2048 shadow map, one cool fill, one warm rim,
  a marquee point light, and a `RoomEnvironment` for the chrome and brass.
- The glass is a single transparent plane with a clearcoat highlight, not a
  transmission material. It keeps the playfield crisp and the frame cheap.
- Pixel ratio is capped at 2 (1.6 on coarse pointers). The scene is small: 42
  instanced pins, one ball, one machine.
- The production build is about 180 KB of gzipped JavaScript and 3.7 KB of
  gzipped CSS.

## What the next pass needs

- Real project content, case-study links, and an OG image.
- A device tier: drop shadows and the marquee point light on low-end mobile, cap
  at 30fps, and swap to a still poster if WebGL is unavailable.
- Sound design. The synth is deliberately dry. A real ball clack, a wooden
  cabinet resonance, and a room hum would lift it.
- More launch tuning. The right pockets are harder to hit than the left. That is
  fine, but the distribution should be measured over 200 launches, not 24.
- A "collected" shelf in the index, with the tickets kept across the session.
- A jackpot state when all eight are collected.
- Mobile QA on iOS Safari and Android Chrome. The drag surface is 62vh tall and
  uses `touch-action: none`; verify the page still scrolls above and below it.
- A proper reduced-motion pass for the ball trail and the marquee chase.
- A production accessibility pass: live-region copy for each landing, focus
  return from the ticket, and a visible "skip the machine" link above the fold.

## Files

```
index.html          page structure, copy, ticket, dialog, index
src/main.js         renderer, scene, camera, input, sequence, UI wiring
src/machine.js      the machine model and its moving parts
src/physics.js      the 2D ball solver
src/layout.js       the playfield: pins, segments, pockets, launch point
src/textures.js     canvas textures: playfield, marquee, counter, labels
src/projects.js     placeholder project data
src/style.css       layout, type, ticket, dialog, responsive rules
```

## Debug

`window.__pachinko` exposes `physics`, `machine`, `launch`, `resetForNext`,
`setPullVisual`, `collected`, and `state`. To inspect a launch without waiting
for the render loop:

```js
const p = window.__pachinko.physics;
p.reset();
p.launch(1);
while (p.ball.active) p.step(1 / 60);
p.ball.pocket; // the pocket that caught it
```

Remove the handle for production.
