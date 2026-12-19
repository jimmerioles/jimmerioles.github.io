# The Claw

The project base for the portfolio cover: a precision-built claw machine.
Fifteen objects, fifteen projects. Drag to aim, press to drop, and whatever comes
out is yours.

![The Claw preview](./preview.webp)

## Run

```bash
npm install
npm run dev
```

Open [http://localhost:4322](http://localhost:4322).

```bash
npm run build
npm run preview
```

## What is here

It began as a prototype built to answer one question: does the claw machine feel
good enough to carry a cover? It now lives at the repository root as the base
for the site, and the research lives in `docs/research/3d-landing-pages.md`.

It includes:

- A fully modelled machine built from primitives: powder-coated cabinet, glass
  case, printed marquee, chrome gantry, articulated three-prong claw with capsule
  links and hinge pins, joystick, prize door, coin slot, seven-segment counter.
- Fifteen procedural prize objects, each with its own material, shape, colour,
  and numbered hang tag, one for each real project: the six pinned GitHub repos
  plus `run`, `screen-print`, `kaiju-pinball`, `morph`, `papercoaster`,
  `capture`, `hush`, `zoetrope`, and `camera`.
- A small custom solver for the prize pile: gravity, floor and wall collisions,
  pairwise separation, rolling, sleep, and a held state for the claw.
- A complete grab sequence: aim, descend, close, lift, travel, release, prize
  door, project card.
- A media-led `<dialog>` prize card with a project poster, optional local
  explainer video, title, blurb, tags, live demo, case study, and source links,
  and a replay action.
- A keyboard path: arrow keys or WASD to aim, Space or Enter to drop.
- A reduced-motion path.
- A toggleable right-edge stats rail (`~` or `?stats`) with frame pacing,
  renderer counters, page vitals, transfer weight, and device details.
- Light, deep-black, and system themes with a minimal lower-left icon toggle
  that remembers the choice.
- A responsive layout: two-column poster on desktop, stacked cover on mobile
  with a bottom drop control.

## Art direction

The machine is treated as a piece of furniture, not a carnival prop. Clean white
cabinet, black frame, brushed aluminium, clear neutral glass, one orange accent
(`#D37520`). The marquee and the printed front are the only places where the
machine raises its voice. The marquee carries the Jim Merioles v1.2 monogram
filled in the accent orange, with the white wordmark and muted role line on
black, crowned by an accent pilot lamp in a metal collar with a soft halo.
Flat accent details use an unlit exact accent, while the joystick knob and drop
button use a tuned lit plastic so their midtones still read as the accent under
tone mapping. The prizes are soft, collectible, and colour-coded so the pile
reads as a set.

The cover is designed as a poster: large editorial serif on the left, the object
on the right, a compact control strip underneath, and a hairline grid over clean
white. The machine is the only thing with weight.

The accepted direction is recorded in
[`docs/design/accent-direction.md`](./docs/design/accent-direction.md), with the
interactive reference in
[`docs/design/accent-study/index.html`](./docs/design/accent-study/index.html).

## How the interaction works

1. **Aim.** Drag anywhere over the machine. The pointer maps to the claw's X and
   Z inside the case. Arrow keys and WASD move the same target.
2. **Drop.** Press the physical button in the scene, Space or Enter, or the
   mobile bottom button.
3. **Grab.** The claw descends and closes around a prize only if the prongs are
   within reach. Over empty floor it comes up empty, so aiming matters.
4. **Deliver.** The gantry travels to the prize door, the claw opens, the prize
   falls through the floor chute, the door pops, and the card appears.
5. **Keep.** The prize is removed from the pile, the counter updates on the
   machine and in the page, and the card links to the case study.
6. **Reset.** After all fifteen are collected, the button becomes a reset and the
   pile drops back in.

## Technical notes

- three.js r187, vanilla, one canvas. No React and no R3F.
- GSAP for the grab timeline and the card entrance.
- Custom physics, not Rapier. Fifteen bodies in a box do not justify 3 MB of wasm.
- Procedural geometry only. No GLB, no KTX2, no external textures. The next pass
  should introduce those only if real models earn their place.
- Reflective prizes sample a live 128px or 256px cube probe of the actual case,
  refreshed only while the claw or prize pile is moving.
- Canvas textures for the marquee, prize tags, front print, label, sticker, and
  seven-segment display.
- One shared lightweight transparent glass material across all four case
  panels, with restrained clearcoat reflections so the glass stays clear over
  both light and dark backgrounds.
- Pixel ratio capped at 2. A top strip `RectAreaLight` lights the case, with a
  1024 shadow-casting spotlight for grounding. Soft floor contact shadows sit
  under the prizes, and the cabinet uses one studio contact shadow instead of a
  page-length cast shadow.
- `prefers-reduced-motion` disables the camera float and shortens transitions.
- Native `<dialog>`, real buttons, and real links so the content is never trapped
  in the canvas.

## What the next pass needs

- An OG image and richer project case-study pages.
- Sound design, off by default: motor, cable, grip, chute thud, marquee hum.
- A proper device tier: drop transmission and shadows on low-end mobile, cap at
  30fps, and swap to a still poster if WebGL is unavailable.
- Mobile drag QA on iOS Safari and Android Chrome. The current touch path maps
  horizontal drag to X and vertical drag to Z, with `touch-action: none` on the
  drag surface.
- A collectible shelf or a "your prizes" strip that persists across the session.
- A small intro: coin drop, marquee flicker, prizes settling.
- A production accessibility pass: live region for the prize reveal, focus return
  after the dialog, and a visible "skip the machine" link at the top.

## Files

```
index.html          page structure, copy, dialog
src/main.js         renderer, scene, camera, input, sequence, UI wiring
src/machine.js      the machine model and its moving parts
src/prizes.js       the fifteen prize objects
src/physics.js      the small pile solver
src/textures.js     canvas textures: marquee, tags, display, print
src/projects.js     real project data, links, posters, and explainer videos
src/style.css       layout, type, dialog, responsive rules
src/stats.js        live frame, render, page, and device diagnostics
public/media/       project posters and compressed explainer videos
```
