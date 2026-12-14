# The Zoetrope

A cover prototype: a walnut-and-brass zoetrope for a portfolio. Twenty-four
slats, twenty-four frames, three reels. Spin the drum, catch a frame, and draw a
card from the plinth.

![The Zoetrope preview](./preview.webp)

## Run

```bash
npm install
npm run dev
```

Open [http://localhost:4324](http://localhost:4324).

```bash
npm run build
npm run preview
```

## Interaction

- **Drag the drum** left or right. It keeps its momentum.
- **Arrow keys** spin it. **Enter** or **Space** draws a card. **R** changes the
  reel.
- **Spin the drum** gives it a nudge.
- **Change reel** cycles The Runner, The Work, and The Word.
- **Draw a card** opens the plinth drawer and the case-study card.
- **Sound** is off by default. The toggle adds a low motor hum and soft frame
  ticks.
- **The index** below the fold carries all six projects, so the work is never
  trapped in the canvas.
- **`prefers-reduced-motion`** disables the auto-spin and turns the arrow keys
  into single-frame steps.

## The three reels

- **The Runner**: a 24-frame motion study, drawn from a simple skeleton.
- **The Work**: six project posters, each with four variants, cycling through the
  drum.
- **The Word**: 24 frames that assemble "WORK" from scattered letters.

## What is here

- A fully procedural machine: walnut plinth, aged brass rings, blackened steel
  slats, brass spindle, drawer, lever, plaque, and a mechanical frame counter.
- 24 slats and 24 frame cards. The cards rotate with the drum, so the front slit
  reveals a new frame as the drum turns.
- Three reels, each 24 canvas textures.
- A drawer that slides out and a card that tilts up when you draw.
- A native `<dialog>` case-study card with tags, a link to the index, and focus
  return.
- A full index below the fold, with six projects and an about note.
- Keyboard controls, reduced-motion behaviour, and a WebGL fallback.

## How it works

- three.js r187, WebGL2, vanilla. No React, no R3F, no models.
- One canvas, one spotlight, one rim light, one point fill, and a
  `RoomEnvironment` for the brass reflections.
- The drum is a group of 24 thin steel boxes with gaps, plus a top and bottom
  brass ring. The frame cards are 24 planes inside the drum, rotating with it.
- The frame index is `round(-drumAngle / (2π / 24))`. One full drum revolution is
  one loop of the reel.
- The frame cards use `MeshBasicMaterial` so they stay bright inside the dark
  drum. The wood, brass, and steel use standard materials.
- Canvas textures generate the runner frames, the work posters, the word frames,
  the wood grain, the floor pool, the plaque, the counter, the drawer label, and
  the case-study card.
- The drum is spun by drag or velocity, with exponential damping. The camera
  drifts with the pointer.
- GSAP handles the drawer, the card tilt, the lever, and the reel fade.
- Pixel ratio is capped at 2. Shadows are 2048. There is no post-processing.
- The 24 frame textures per reel are 256x320, about 8 MB per reel. That is the
  first thing to reduce for mobile.
- The production build is about 173 KB of gzipped JavaScript and 4 KB of gzipped
  CSS. Most of the JavaScript is three.js.

## Debug

`window.__zoetrope` exposes `state`, `setAngle(value)`, `setReel(index)`,
`openCard()`, and the `scene`, `camera`, `renderer`, and `zoetrope` objects. It
is useful for previews and for jumping to a specific frame.

```js
const step = (Math.PI * 2) / 24;
window.__zoetrope.setAngle(-6 * step); // frame 07
window.__zoetrope.setReel(1); // The Work
```

## Tune

- `src/textures.js`: the runner skeleton, the work poster layout, the word
  assembly, the wood, the floor, the plaque, the counter, and the card.
- `src/reels.js`: the three reels and their frame counts.
- `src/zoetrope.js`: the machine dimensions, materials, slats, cards, drawer,
  lever, and counter.
- `src/main.js`: the camera framing, lights, drag physics, frame mapping, and UI
  wiring.
- `src/style.css`: the type, palette, layout, controls, dialog, and index.

## Notes for the next pass

- Replace the placeholder projects with the real work and links.
- Add sound design: a low motor hum, a soft frame tick, a drawer slide, a lever
  click. The current toggle has a simple synthesized hum and blips.
- Add a device tier: lower the frame textures to 128x160 on mobile, drop the
  shadow map to 1024, cap at 30fps, and swap to a still poster if WebGL is
  unavailable.
- Test drag and scroll together on iOS Safari and Android Chrome.
- Consider making the skip link visible on touch devices; it is currently
  focus-only.
- Add a poster image and a `noscript` static version of the cover.
- Reduce the frame texture memory with an atlas or a compressed texture.
- Replace the 24 individual planes with an instanced mesh if draw calls become
  the bottleneck.
- The drawer card is a nice physical detail, but it is a second copy of the
  dialog content. In production, either make it the real card or remove it.

## Files

```
index.html          page structure, copy, dialog, index, noscript
src/main.js         renderer, camera, lights, drag, loop, UI
src/zoetrope.js     the machine, drum, frame cards, drawer, lever, counter
src/reels.js        the three 24-frame reels
src/textures.js     canvas textures: runner, work, word, wood, floor, card
src/projects.js     placeholder project data and study cards
src/style.css       layout, type, dialog, controls, responsive rules
```
