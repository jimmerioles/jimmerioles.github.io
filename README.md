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
  and numbered hang tag, for the twelve cover projects: the six pinned GitHub
  repos plus `run`, `screen-print`, `kaiju-pinball`, `morph`, `papercoaster`,
  and `capture`.
- A small custom solver for the prize pile: gravity, floor and wall collisions,
  pairwise separation, rolling, sleep, and a held state for the claw.
- A complete grab sequence: aim, descend, close, lift, travel, release, prize
  door, project card.
- A media-led `<dialog>` prize card with a local project poster, lazy-loaded
  explainer video where available (eight of the twelve projects), title, blurb,
  tags, live demo, case study, and source links, plus a replay action.
- A keyboard path: arrow keys or WASD to aim, Space or Enter to drop.
- A reduced-motion path.
- A toggleable stats control (`~` or `?stats`) with frame pacing, renderer
  counters, page vitals, transfer weight, and device details. On larger
  landscape screens it stays as the right-edge vertical tab; on the stacked
  cover it becomes an icon button at the lower right, opposite the theme
  toggle beside the drop button.
- Light, Figma Jet Black (`#252525`) dark, and system themes with a compact
  icon-only toggle that remembers the choice. It sits to the right of the
  footer copyright on desktop and at the lower left beside the drop control on
  mobile.
- A balanced responsive cover: a centred split layout for landscape screens at
  960px and wider with quiet control instructions, and a stacked cover for
  portrait tablets and phones with a full-width bottom drop button. The machine
  is framed into its layout slot so copy, machine, controls, and footer stay
  centred with even margins from 320px phones to wide desktops.
- Three static interior pages: `/projects/` for selected work and lab
  experiments, `/thoughts/` for the writing journal, and `/about/` for profile,
  story, and proof. All share the cover's typography, themes, header, and
  footer.
  `/projects/` uses the Director's Cut layout: three featured editorial
  spreads, ten compact work cards with an open-source CTA, and an eight-card
  lab contact sheet, with subtle scroll reveals. The cover keeps its twelve
  prize projects; the work index holds the full catalogue of twenty-one.
  Video-enabled projects put a Play explainer video button on their poster;
  clicking swaps the poster for the local video with native controls and
  sound, and only one video plays at a time.
- `/thoughts/` is a living journal for case studies, essays, realizations,
  notes, and gists. A pinned lead thought sits above a filterable index with
  type counts, project-color markers, poster previews for case studies, and
  typographic tiles for text-only posts. Case studies link out to their
  interactive microsites; written thoughts are generated as local static
  pages at `/thoughts/<slug>/`.
- `/about/` is a scannable elevator-pitch one-pager built in the same paper,
  ink, hairline, grid, and type system as the home and projects pages. An
  outcome headline, short pitch, availability line, and Work with me actions
  sit beside a typographic at-a-glance masthead carrying the name, role,
  status, static monogram, and four facts: 10+ years, Upwork Top-Rated Plus
  in the top 3% for seven straight years (2018–2025), 21 public projects, and
  agentic engineering since Q1 2026. A short story and three outcome-led offers
  share a left-rail grid, with a compact Then and Now contrast below them.
  Four selected client outcomes pair editorial rows with serif result metrics,
  a How I Work section pairs the off-clock note with four working traits, and
  a closing spread pairs the steady-teammate invitation with availability,
  email, Upwork, and LinkedIn links. The page is static HTML and CSS with no
  3D badge or canvas.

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

## Writing a thought

New essays, realizations, notes, and gists live as Markdown files in
`thoughts/posts/`. Each file needs frontmatter:

```md
---
title: The title
type: note
deck: One sentence that sells the idea.
publishedAt: 2026-12-21
topics: [Craft, Systems]
---

Body copy in Markdown.
```

Supported `type` values are `essay`, `note`, `realization`, and `gist`. TILs and
working thoughts fit `note`, while short TLDRs and key takeaways fit `gist`.
Optional fields are `slug`, `featured`, `thesis`, `readingTime`, `cover`,
`project`, and `source` (which adds an "Original on X" link to the post). If
`slug` is omitted, the filename is used. `draft: true` skips a post.

`npm run thoughts` regenerates `src/thoughts-posts.js` and the static pages at
`thoughts/<slug>/index.html`. The `predev` and `prebuild` scripts run it
automatically. Markdown supports headings, paragraphs, ordered and unordered
lists, blockquotes, fenced code blocks, inline code, bold, italic, links, and
horizontal rules.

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
- `/about/` has no WebGL or canvas. It is static HTML and CSS with a tiny
  entry script for theme handling and the live public project count.
- The camera solves the machine's projected bounds into a dedicated layout slot
  on every resize and orientation change, keeping drag aiming aligned with the
  visible machine at all breakpoints.
- Idle scene rendering pauses while the pointer is over page chrome, so link
  hover states paint immediately even when WebGL is busy.
- Native `<dialog>`, real buttons, and real links so the content is never trapped
  in the canvas. Explainer videos load only after a click and reset when the
  dialog closes.
- Theme choice persists in `localStorage`, defaults to System, and is applied
  before CSS paint to avoid a theme flash.
- The canonical origin is `https://jimmerioles.com`, defined once in
  `src/site.js`. Project links, case-study links, canonical tags, and social
  metadata build from it.
- Every entry page and generated thought page carries canonical, Open Graph,
  and Twitter card metadata. The default 1200x630 share image is
  `public/og-image.jpg`; the thought generator rewrites the metadata block per
  post, including published time and topic tags.
- `scripts/build-sitemap.mjs` runs as `postbuild` and writes `dist/sitemap.xml`
  with the four static routes, every generated thought, and the indexable
  project and case-study URLs under `jimmerioles.com`. `public/robots.txt`
  points crawlers to it.
- `src/page-markup.js` owns the pure markup for the project and thought lists.
  The Vite `seo-static-enhancements` plugin in `vite.config.js` prerenders both
  lists into the exported HTML at build time, so crawlers and no-JS visitors
  see every card, heading, and link. `src/pages.js` keeps the interactive
  filtering, video reveal, and scroll-reveal bindings.
- `src/site-schema.js` builds JSON-LD for the home page (`WebSite` and
  `Person`), About (`ProfilePage`), Projects (`CollectionPage` and `ItemList`),
  Thoughts (`Blog`), and each generated thought (`BlogPosting` and
  `BreadcrumbList`). Thought pages also carry a visible byline to About and
  two related-thought links for internal discovery.
- The home page entrance animation keeps `.hero__copy` at full opacity so the
  headline paints immediately for LCP; the hero copy moves only on the Y axis
  while the chrome and controls use the full fade.
- The site is published on GitHub Pages with the custom domain
  `jimmerioles.com`, configured in repository settings rather than a `CNAME`
  file because deployment uses a GitHub Actions workflow. The user-site custom
  domain also serves the account's project sites at
  `jimmerioles.com/<project>/`.

## What the next pass needs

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
projects/index.html combined work and lab project index
thoughts/index.html thoughts journal index
about/index.html    about page: hero, story, offers, metrics, how I work, contact
vite.config.js      multi-page build entries, static list prerender, and JSON-LD injection
src/main.js         renderer, scene, camera, input, sequence, UI wiring
src/machine.js      the machine model and its moving parts
src/prizes.js       the twelve prize objects
src/physics.js      the small pile solver
src/textures.js     canvas textures: marquee, tags, display, print
src/projects.js     all project data, cover flags, links, posters, and videos
src/thoughts.js     case-study thought index data
src/thoughts-posts.js generated metadata for local Markdown thoughts
src/thought-detail.js entry script for generated thought pages
src/pages.js        interior page interactions: video reveal, scroll reveal, thought filters
src/page-markup.js  pure project and thought markup shared by the build and browser
src/about.js        about page entry: theme and live project count
src/about.css       about page layout, masthead, metrics, how I work, responsive rules
src/style.css       layout, type, dialog, interior pages, responsive rules
src/site.js         canonical origin and absolute URL helper
src/site-schema.js  JSON-LD builders for pages, projects, thoughts, and posts
scripts/build-thoughts.mjs  Markdown parser and static thought page generator
scripts/build-sitemap.mjs   post-build sitemap generator
thoughts/posts/     Markdown source files for essays, notes, and gists
thoughts/<slug>/    generated local thought pages
src/stats.js        live frame, render, page, and device diagnostics
src/theme.js        system, light, and dark theme switching and persistence
public/og-image.jpg 1200x630 social share image
public/robots.txt   crawler policy and sitemap pointer
public/media/       project posters and compressed explainer videos
```
