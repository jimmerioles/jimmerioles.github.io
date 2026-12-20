# The Claw

The project base for the portfolio cover: a precision-built claw machine.
Twelve objects, twelve projects. Drag to aim, press to drop, and whatever comes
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
- Twelve procedural prize objects, each with its own material, shape, colour,
  and numbered hang tag, one for each real project: the six pinned GitHub repos
  plus `run`, `screen-print`, `kaiju-pinball`, `morph`, `papercoaster`, and
  `capture`.
- A small custom solver for the prize pile: gravity, floor and wall collisions,
  pairwise separation, rolling, sleep, and a held state for the claw.
- A complete grab sequence: aim, descend, close, lift, travel, release, prize
  door, project card.
- A media-led `<dialog>` prize card with a local project poster, lazy-loaded
  explainer video where available (eight of the twelve projects), title, blurb,
  tags, live demo, case study, and source links, plus a replay action.
- A keyboard path: arrow keys or WASD to aim, Space or Enter to drop.
- A reduced-motion path.
- A toggleable right-edge stats rail (`~` or `?stats`) with frame pacing,
  renderer counters, page vitals, transfer weight, and device details.
- Light, Figma Jet Black (`#252525`) dark, and system themes with a compact
  icon-only toggle that remembers the choice. It sits to the right of the
  footer copyright on desktop and at the lower left beside the drop control on
  mobile.
- A responsive layout: two-column poster on desktop with quiet control
  instructions, stacked cover on mobile with a bottom drop button.
- A scroll-driven "Project Edition" at `/projects/`: a draggable 3D poster
  deck on the cover, twelve full-screen chapters split into Selected work and
  The lab, an expanding Edition index overlay, and a filterable editorial
  archive with pointer-following film previews. Plus `/thoughts/` for
  case-study writing and `/about/` for profile and focus. All share the
  cover's typography, themes, header, and footer.

## Art direction

The machine is treated as a piece of furniture, not a carnival prop. Clean white
cabinet, matte powder-coat black frame, brushed aluminium, clear neutral glass,
and one orange accent (`#D37520`). The marquee and the printed front are the only
places where the machine raises its voice. The marquee carries the Jim Merioles
v1.2 monogram filled in the accent orange, with the white DM Mono wordmark and
muted role line on a matte charcoal face, crowned by an accent pilot lamp in a
metal collar with a soft halo. Flat accent details use an unlit exact accent,
while the joystick knob and physical drop button use a tuned lit plastic so
their midtones still read as the accent under tone mapping. The prizes are
collectible, glossy, matte, and translucent objects in a colour-coded set.

The cover is designed as a poster: large editorial serif on the left, the object
on the right, quiet control instructions underneath, and a hairline grid over
clean white by default or Figma Jet Black (`#252525`) at night. The machine is
the only thing with weight.

The accepted accent direction is recorded in
[`docs/design/accent-direction.md`](./docs/design/accent-direction.md), with the
interactive reference in
[`docs/design/accent-study/index.html`](./docs/design/accent-study/index.html).
The night theme now uses Figma Jet Black for its base instead of the original
warm `#171610` ink.

## How the interaction works

1. **Aim.** Drag anywhere over the machine. The pointer maps to the claw's X and
   Z inside the case. Arrow keys and WASD move the same target.
2. **Drop.** Press the physical button in the scene, Space or Enter, or the
   mobile bottom button.
3. **Grab.** The claw descends and closes around a prize only if the prongs are
   within reach. Over empty floor it comes up empty, so aiming matters.
4. **Deliver.** The claw lifts the prize clear, keeps it subtly weighted under
   acceleration, traverses slowly to the prize door, lowers, opens, and releases
   it over the chute. The door pops and the card appears.
5. **Keep.** The prize is removed from the pile, the counter updates on the
   machine and in the page, and the card presents the project media and its
   available live, case study, and source links.
6. **Reset.** After all twelve are collected, the drop action becomes reset and
   the pile returns to its starting positions.

## The Project Edition (`/projects/`)

The projects page is built as an editorial issue inspired by the pacing and
craft of Shopify Editions, translated into the site's own type, palette, and
themes.

1. **Cover deck.** Twelve posters sit on a 3D ring inside a dark starfield
   panel. Drag to spin with inertia, use the arrow keys or prev and next
   buttons, click a side card to bring it forward, or click the front card to
   jump into its chapter. The deck auto-rotates every few seconds with a
   visible pause and play control, pauses on hover or keyboard focus, and shows
   the active project's accent colour in the glow and tick rail.
2. **Chapter stages.** Each collection is a sticky 100svh stage driven by
   scroll position. Every step crossfades the ambient colour, advances a tick
   rail, and animates the copy and media. Titles reveal word by word, screens
   take a pointer-driven 3D tilt, and the media parallaxes through the chapter.
   The stage is fully keyboard operable and the chrome orbit button opens the
   index overlay.
3. **Lazy explainer films.** The eight projects with explainer videos load and
   play only while their chapter is engaged and on screen. A per-screen motion
   button pauses or resumes the film. With `prefers-reduced-motion`, films
   never autoplay and can still be started explicitly.
4. **Edition index overlay.** One dialog lists all twelve projects, grouped by
   collection, with a live preview that plays the hovered or focused project's
   film. It traps focus, marks the current chapter, closes on Escape or
   backdrop click, and jumps straight to the chosen chapter, restoring focus
   to its heading.
5. **Archive index.** A compact contents table with collection filters, row
   hover states, and a pointer-following preview card that plays each film on
   hover. Rows open their chapter; direct links stay available per row.
6. **Theme aware.** The cover, ticker, set headings, archive, and outro follow
   the site's light, dark, and system themes. The chapter stages stay dark and
   the fixed header switches colour and surface as it crosses them.
7. **Deep links.** Open `/projects/#wave` or any project id to land directly on
   that chapter. `#work`, `#lab`, and `#archive` work as section anchors.

## Technical notes

- three.js r187, vanilla, one canvas. No React and no R3F.
- GSAP for the grab timeline and the card entrance.
- Custom physics, not Rapier. Twelve bodies in a box do not justify 3 MB of wasm.
  The fixed-step solver uses four contact passes, overlap slop, support-aware
  sleeping, and a spring-damped carry for the held prize.
- Machine and prize geometry is procedural. No GLB and no KTX2. Model surfaces
  use canvas textures and a small noise map; the project dialog adds local WebP
  posters and compressed explainer videos.
- Reflective prizes sample a live 128px or 256px cube probe of the actual case,
  refreshed only while the claw or prize pile is moving.
- Canvas textures for the marquee, prize tags, front print, label, sticker,
  seven-segment display, and beacon glow and highlight.
- One shared lightweight transparent glass material across all four case
  panels, with restrained clearcoat reflections so the glass stays clear over
  both light and dark backgrounds.
- Pixel ratio capped at 2. A top strip `RectAreaLight` lights the case, with a
  1024 shadow-casting spotlight for grounding. Soft floor contact shadows sit
  under the prizes, and the cabinet uses one studio contact shadow instead of a
  page-length cast shadow.
- `prefers-reduced-motion` disables the camera float and shortens transitions.
- Idle scene rendering pauses while the pointer is over page chrome, so link
  hover states paint immediately even when WebGL is busy.
- Native `<dialog>`, real buttons, and real links so the content is never trapped
  in the canvas. Explainer videos load only after a click and reset when the
  dialog closes.
- Theme choice persists in `localStorage`, defaults to System, and is applied
  before CSS paint to avoid a theme flash.
- The Project Edition uses GSAP for cover deck motion, chapter transitions,
  filter changes, overlay entrance, and the velocity-reactive ticker. Scroll
  progress is computed in one shared ticker pass only when scroll position or
  width changes. The starfields are small 2D canvases that pause offscreen and
  under reduced motion. Project page code and CSS load as a separate chunk
  only on `/projects/`.

## What the next pass needs

- A site-level Open Graph image and social card metadata.
- Sound design, off by default: motor, cable, grip, chute thud, marquee hum.
- A proper device tier: drop cube-probe reflections and shadow detail on low-end
  mobile, cap at 30fps, and swap to a still poster if WebGL is unavailable.
- Mobile drag QA on iOS Safari and Android Chrome. The current touch path maps
  horizontal drag to X and vertical drag to Z, with `touch-action: none` on the
  drag surface.
- A collectible shelf or a "your prizes" strip that persists across the session.
- A small intro: coin drop, marquee flicker, prizes settling.
- A production accessibility pass: live region for the prize reveal, focus return
  after the dialog, and a visible "skip the machine" link at the top.

## Files

```
index.html          claw cover, page structure, copy, dialog
projects/index.html Project Edition cover, sections, overlay, footer
thoughts/index.html case-study writing index
about/index.html    profile and focus
vite.config.js      multi-page build entries
src/main.js         renderer, scene, camera, input, sequence, UI wiring
src/machine.js      the machine model and its moving parts
src/prizes.js       the twelve prize objects
src/physics.js      the small pile solver
src/textures.js     canvas textures: marquee, tags, display, print
src/projects.js     real project data, links, posters, and explainer videos
src/thoughts.js     case-study thought index data
src/pages.js        interior page entry: thoughts rendering, projects loader
src/projects-page.js Project Edition deck, chapters, archive, overlay, ticker
src/projects.css    Project Edition styles (loaded only on /projects/)
src/stars.js        shared 2D starfield canvas for the deck and stages
src/style.css       layout, type, dialog, interior pages, responsive rules
src/stats.js        live frame, render, page, and device diagnostics
src/theme.js        system, light, and dark theme switching and persistence
public/media/       project posters and compressed explainer videos
```
