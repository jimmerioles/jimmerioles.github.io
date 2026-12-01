# High-craft 3D landing pages

Research for a portfolio site held to the standard of Recent (the gallery formerly
known as Godly) and Shopify Editions. Written 1 December 2026.

The short version: the bar is not "uses three.js". It is art direction, authored
motion, a signature moment, and a performance budget that survives a phone. The
3D is the easy part to copy and the least important part to get right first.

## Scope and method

I looked at three things:

1. What the current curation bar actually contains. Recent's portfolio feed, the
   Awwwards portfolio and WebGL feeds, and the Sites of the Day for the last week
   of November 2026.
2. Teardowns of the sites that define the bar, using first-party write-ups where
   they exist: Shopify's own engineering threads, the Renaissance Edition
   breakdown, Andy Reff's "How it's built", and published measurements of twelve
   live three.js sites.
3. The current toolchain, verified against npm and official docs as of
   1 December 2026.

Where a claim comes from a secondary teardown I say so. Where it is my judgement,
I mark it as such.

## 1. What the bar is now

### Godly became Recent

`godly.website` now 301-redirects to [recent.design](https://recent.design). Recent
says plainly on its [Info page](https://recent.design/info) that it "takes the
place of Godly" with a broader feed: websites, launch videos, OG images, app
screenshots, app icons, tools. The web feed still works the way Godly did, with a
video preview of the scroll and hover before you click through. Godly's archive
was small and hand-picked, which is why its taste carried so much weight. Recent
keeps the "quality over quantity" rule and adds stack annotations to each entry.

That last part matters for research: Recent entries list framework, hosting,
styling, and libraries. You can filter the portfolio feed and see, at a glance,
that the current high-craft portfolio stack is usually three.js plus GSAP plus
Lenis, often driving three.js directly rather than through React Three Fiber,
even when the site is built in Next, Nuxt, or Webflow.

### The current portfolio canon

The portfolio filter on Recent, read on 1 December 2026, contains: Harry Atkins,
Cathy Dolle, Meech213, Belen Jones, Pacome Pertant, JP, Mike Matas, Daniel
Triendl, David Heckhoff, Jonnie Hallman, Simon Rogers, Miranda, George Thomas
Hatton, Shivam Sinha, Dries Bos, Claudio Guglieri, Eduardo del Fraile.

Not all of them are 3D, and that is the point. The feed rewards a point of view,
not a renderer. Harry Atkins is large type and a project index. Dries Bos is a
spreadsheet. Mike Matas is a chronological case-study list. The 3D sites sit
beside them as peers because they are judged on the same things: type, grid,
motion, and restraint.

The entries that are relevant to a 3D build, with the stacks Recent records:

| Site | Stack (as recorded by Recent) | What it is |
| --- | --- | --- |
| [Meech213](https://www.meech213.com/) | Webflow, Cloudflare, Tailwind, GSAP, Lenis, three.js, jQuery | Editorial images as floating print cards on a minimal canvas |
| [Cathy Dolle](https://www.cathydolle.com/) | Next.js, Vercel, Tailwind, GSAP, Lenis, three.js, Priority Hints | Stark image studies, experimental and minimal |
| [Pacome Pertant](https://pacomepertant.com/) | Nuxt, GSAP, Lenis, Howler, Lottie, three.js, PWA | Dark 3D showreel with an interactive project view |
| [David Heckhoff](https://david-hckh.com/) | three.js | Playful 3D illustrated hero, animated skills scanner, WebGL carousel |

Three of those four have the same motion stack. None of the four lists React
Three Fiber. That is not proof that R3F is wrong, but it is a strong signal about
what solo design-engineers reach for when they have to ship and then optimise.

### If you only study five

| Site | Study it for | What to steal |
| --- | --- | --- |
| [Shopify Renaissance](https://www.shopify.com/editions/winter2026) | The complete system: concept, chapters, shader transition, device tiers | The chapter timeline formula and the tiering, not the paintings |
| [Dominik Fojcik](https://www.fojcikdominik.com/) | One camera move as information architecture | Every section is a place on one path |
| [Andy Reff](https://andrewreff.com/) | Interaction as navigation, with real fallbacks | Keyboard, reduced motion, and no-script parity |
| [Lusion](https://lusion.co/) | Material economy | A matcap and a limited palette can beat a full light rig |
| [Bruno Simon](https://bruno-simon.com/) | The technical ceiling: WebGPU, Rapier, 7.5 MB | What is possible, not the scope |

Use Recent as a weekly calibration, not a target. The feed moves; the principles
in section 3 do not.

### Shopify Editions is the in-house ceiling

Shopify ships an Edition every six months: a product changelog turned into a
brand experience, designed and built by Shopify Design. The last three are a
compact history of what is technically possible on the open web right now.

| Edition | Date | Concept | Defining technique |
| --- | --- | --- | --- |
| [Winter '26, The Renaissance Edition](https://www.shopify.com/editions/winter2026) | 10 Dec 2025 | 150 updates as a scroll-driven gallery of 3D Renaissance oil paintings | Twelve three.js scenes on one canvas, chapter chunks, Theatre.js timelines, shader burn transitions |
| [Spring '26, The Everywhere Edition](https://www.shopify.com/editions/spring2026) | 17 Jun 2026 | "Everywhere", a particle forest with the word bending through it | 43 screens, 13 videos, 4.8 MB up front and 24.4 MB over the whole scroll |
| [Fall '26, The Exponential Edition](https://www.shopify.com/editions/fall2026) | 28 Oct 2026 | A force-directed graph of every update and its relationships | Remix 3, WebGPU graph with a Canvas2D fallback, HTML-in-Canvas "Expo Mode" |

The Renaissance Edition is the most useful teardown because the team documented
the engineering. A detailed [breakdown](https://rickcreates.com/r/2026-02-09-the-renaissance-edition)
records the architecture:

- Twelve chapters, twelve three.js scenes, one full-screen canvas fixed behind
  the DOM.
- React Three Fiber inside a Shopify Hydrogen (Remix) app.
- Each chapter is a separate code chunk. Only the current chapter and one on
  either side are mounted. Hovering a chapter in the contents pre-mounts it for
  three seconds.
- Camera, layers, and post effects are keyframed in Theatre.js by designers. The
  state is exported as JSON into the CMS and read chapter by chapter at runtime.
- Scroll position maps to timeline position with one formula: timeline position
  equals chapter progress times (chapter height plus one screen), divided by one
  screen. One timeline unit is exactly one screen of scrolling, so designers can
  plan motion in screens.
- The chapter change is a post-processing shader: two offscreen half-float
  targets, a wavering threshold line built from noise and a normal map, and
  `fwidth` to light up only the pixels whose brightness changes. The result reads
  as a burning line drawing that becomes the next painting.
- Painted materials are unlit. They show the texture's colour directly, so the
  brushwork stays exactly as painted while the camera moves. Metal props switch
  to lit materials.
- The Retail hall is a painted panorama wrapped inside a cylinder, with a second
  cylinder outside for the scenery through the arches. Two 2048px textures build
  a walkable room.
- Device tiers come from `detect-gpu`, mapped to high, medium, and low. All cap
  pixel ratio at 2; the canvas's longest side is capped at 3840, 1920, or 1280.
  Low caps at 30fps. Real frame rate is monitored and the tier steps down below
  45fps.
- Phones and zero-score GPUs get one pre-rendered image per chapter, with a
  portrait crop. No models at all. Safari is treated as low performance.
- The hidden golden key opens a real popup window, captures the main canvas with
  `canvas.captureStream`, sends it over WebRTC at 5 Mbps, and synchronises window
  position and scroll over BroadcastChannel. The popup is a second three.js app
  that lines the video plane up with the canvas behind it.

That last item is the clearest statement of the bar: the surprise is not a
particle effect, it is an idea that required custom engineering and could not be
bought.

The Fall '26 edition moved the technique forward again, per the lead developer's
[thread](https://x.com/Danetag/status/2115825386269585527):

- Remix 3 replaces React. The page renders as HTML; only interactive islands
  ship a `clientEntry`, their chunks, and scoped data.
- The hero graph is custom: data model, query layer, traversal, positioning, and
  renderer. WebGPU is the primary renderer, with Canvas2D as a real fallback that
  consumes the same simulation output. If WebGPU fails, the canvas remounts.
- Draco was swapped for meshopt. The decoder is 8 KB, and four hero products went
  from 434 KB to 150 KB, saving 188 KB overall.
- Rive remains, and Figma Motion became a production path: scenes compile to
  HTML and CSS keyframes in container units, with translatable text slots and a
  poster fallback.
- Expo Mode uses the new HTML-in-Canvas API to tilt the whole page into a 3D
  floor while the text stays real, selectable, focusable HTML. A hidden game lets
  you roll a ball down the page and collect words. Collected words are made
  transparent with the CSS Custom Highlight API, so they disappear from the
  texture while remaining in the document.

## 2. The portfolio teardowns worth studying

### Dominik Fojcik: Astro, three.js, one continuous camera move

[fojcikdominik.com](https://www.fojcikdominik.com/) was an Awwwards nominee on
25 November 2026 and an FWA winner. It is the closest reference to a solo
design-engineer portfolio that still clears the bar.

The structure, per [mesh3d](https://mesh3d.gallery/website/dominik-fojcik):

- Opens on his portrait built from voxel columns against a wireframe grid,
  flickering like a CRT feed.
- Scroll flies the camera past curved screens of client work, down a factory
  line of robot arms assembling circuit boards, through a blue canyon of stacked
  buildings, and into a red lantern-lit alley where the contact links sit.
- One continuous camera move, five sets.
- Three.js on Astro, Draco-compressed models, Lenis scrolling, 8.4 MB.
- He says it took a year, after five years of thinking about it.

The lesson is not "build five sets". It is that the camera move is the concept.
Every section is a place on one path, so the scroll never feels like a sequence
of unrelated hero blocks. The 8.4 MB is respectable because the geometry is
compressed and the scenes are built from a small number of repeated languages
(voxels, wireframe, screens, lanterns), not because the art is low effort.

### Andy Reff: a portfolio you can play

[andrewreff.com](https://andrewreff.com/) turns nine case studies into nine golf
holes. It won an Awwwards Honorable Mention and a GSAP Site of the Day. His own
[How it's built](https://andrewreff.com/how-its-built) is unusually honest:

- The hole is drawn on a single canvas in layers: rough, mown cuts, sand, trees,
  lines. Grass and sand are photographs over flat colour. Trees are clumps of
  leaves lit from the top left.
- The ball is a small shader, not a picture, so it stays sharp at any size and
  rolls consistently. The lake is a second shader with two ripple maps drifting
  across each other.
- GSAP eases scroll values so wheel steps come out as one move. It loads after
  first paint.
- A case opens by growing out of its card using the browser's View Transitions.
- With reduced motion on, everything holds still. With scripts off, the page
  still opens on the headline and reads top to bottom. The game is playable from
  the keyboard.
- Sound is off until you turn it on.

This is the best current example of interaction as content. The golf is not a
decorated hero, it is the navigation. It is also a warning: he shipped it solo
after building a previous award-winning portfolio, and the site has a caddie
backed by Claude, a Sanity CMS, a first-party analytics dashboard, and a
serverless AI proxy. The interaction is the product.

### Lusion: the ceiling, and how it hides the cost

[Lusion](https://lusion.co/) is the studio reference. It runs three.js r158 from
October 2023, loads 11.1 MB, and averages 85 draw calls per frame. Most of the
weight is images, 6.3 MB, plus an EXR matcap that bakes a whole lighting setup
into one texture. The scenes are shapes and materials, so a matcap replaces a
full light rig at a fraction of the cost. Their client work (Oryzo) runs a
patched r178 and a 3.1 MB Gaussian splat.

The lesson: choose a visual language that is cheap to render. Glossy primitives
with one matcap can look more expensive than a photoreal room with ten lights.

### The measured field

The most useful quantitative source is DappaSol's
[measurement of twelve live three.js sites](https://dappasol.com/guides/best-threejs-websites/),
captured in Chrome at 1440x900 on 10 November 2026. It is a studio's own
measurement, not an audit, but the method is stated and the numbers are
consistent with what the sites do.

| Site | three.js | On load | After full scroll | Draw calls | Phone |
| --- | --- | --- | --- | --- | --- |
| GitHub | r148 | 3.2 MB | 3.4 MB | 21 | 3D drawn |
| Shopify Spring '26 | r183 | 4.8 MB | 24.4 MB | 77 | No 3D in 9s |
| Cartier | r183 | 70.0 MB | 70.0 MB | 77 | 64.0 MB |
| Oryzo | r178 patched | 16.4 MB | 16.4 MB | 38 | 10.3 MB |
| Organimo | r151 | 24.4 MB | 24.5 MB | 15 | 24.4 MB |
| Lando Norris | r174 | 5.5 MB | 7.8 MB | 23 | 7.3 MB |
| Primland | r179 | 28.2 MB | 28.2 MB | 41 | 13.0 MB |
| NASA Eyes | r185 | 4.6 MB | 4.7 MB | 87 | 4.5 MB |
| Igloo Inc | r165 | 15.3 MB | 15.3 MB | 48 | 15.3 MB |
| Messenger | r180 | 5.9 MB | 5.9 MB | 25 | 3.6 MB |
| Lusion | r158 | 11.1 MB | 11.1 MB | 85 | 9.0 MB |
| Bruno Simon | r187 WebGPU | 7.5 MB | 7.5 MB | about 252 | 7.5 MB |

Across the twelve, the first eight seconds ranged from 3.2 MB to 70 MB, with a
median of 9.3 MB. Eight of the twelve run no front-end framework. Half of the
32 sites that exposed a version run r179 or newer. Only three of 32 use WebGPU.

The failure mode is never "the shader was too complex". It is one of these:

- Models: four Cartier models over 4.8 MB each, 36.2 MB total.
- Lighting maps: Organimo ships 13.8 MB of HDR environments.
- Textures: Primland ships two 10.5 MB terrain maps, both up front.
- Audio: Igloo downloads 3 MB of music while sound is off.
- A 7.8 MB animated GIF in Cartier's menu.
- Rendering at 2.25x the pixels the window needs.

The light sites do five things differently: they load as you go, compress
geometry and textures, skip assets nobody asked for, give phones a lighter cut,
and cap the render size.

## 3. The anatomy of the top one percent

These are the patterns that recur across Shopify, Dominik, Andy, Lusion, and the
Recent portfolio feed. Sections 3.1 to 3.9 are ordered by how much they affect
perceived quality per unit of effort. 3.10 is a reference shelf, and 3.11 is the
point.

### 3.1 One canvas, DOM on top

Every serious example uses a single fixed canvas as the visual layer and keeps
all text, links, and controls in the DOM. Shopify does it. Dominik does it.
Lusion does it. The exceptions are games (Bruno Simon, Andy Reff's hole), where
the canvas is the interface and the DOM is the fallback.

Why it matters: text rendered inside WebGL is blurry, unselectable, invisible to
search, and inaccessible. A DOM layer gives you real type, real focus, real
translation, and real SEO for free. The canvas only has to draw what a div cannot.

**Do this:** `<canvas>` fixed at `inset: 0; z-index: 0; pointer-events: none`,
content in a normal document flow above it, with `pointer-events` restored on
interactive elements. Let the canvas read scroll progress, not own the scroll.

### 3.2 Scroll is a timeline, not a trigger

The amateur pattern is a pile of `ScrollTrigger` animations that fire when a
section enters the viewport. The professional pattern is one continuous timeline
whose playhead is scroll position. Shopify's formula is the cleanest expression:
one screen of scroll equals one unit of timeline, so motion can be planned in
screens rather than seconds.

The second half is the glide. Shopify lerps the timeline toward its target by
half the remaining gap each frame, so the painting keeps moving for a moment
after the wheel stops. That small overshoot is a large part of why the site feels
expensive.

**Do this:** give each chapter a ScrollTrigger with `scrub`, but drive a single
GSAP timeline's `progress` from it. Add a damped follow (lerp around 0.08 to
0.12) between raw scroll and the value you feed the scene. Never bind camera
position directly to `scrollY`.

### 3.3 A signature transition

The most memorable thing about the Renaissance Edition is the chapter change: a
wet-brush front that turns the old painting into glowing line work and fills the
new one with colour. It is one shader, two render targets, noise, a normal map,
and `fwidth`. It cost real engineering and it is unmistakably that site.

Dominik's signature is the continuous camera path. Andy's is the golf swing.
Exponential's is the page tilting into a floor. None of them is "smooth scroll".

**Do this:** design one transition that only your concept could have, and spend
the engineering budget there. Reuse it between every chapter so it becomes
grammar rather than decoration.

### 3.4 Art direction that hides the budget

The best-looking scenes are not the most detailed. They are the most
deliberately limited:

- Renaissance: unlit painted textures, so lighting never has to be simulated.
- Lusion: glossy primitives and a matcap.
- Dominik: voxel columns, wireframe, flat neon sets.
- Igloo: one igloo, one snowfield, monospaced type.

A consistent material rule does more for perceived quality than another 2K
texture. It also makes the scene cheap to render and cheap to art-direct.

**Do this:** write a one-page material bible before modelling anything. Name the
two or three materials the whole site is allowed to use, and the one exception
that gets to be special.

### 3.5 Typography is most of the craft

Shopify's Renaissance Edition sets chapter titles directly on the paintings, and
positions each title separately because each composition is different. The paper
is `#F7F7EE`, the ink `#292919`, and the greys lean olive so the paper reads warm
next to the paintings. That is not decoration, it is the difference between
"3D demo" and "designed object".

Dominik uses one display face and one mono. Andy uses Big Shoulders Display,
Söhne, and DM Mono, with thirteen colours that each have one job. Recent's
non-3D portfolios are in the feed because their type is better than everyone
else's.

**Do this:** lock the type system before the scene. One display face, one text
face, one mono. A scale with at most six steps. A palette with named roles, not
a swatch grid. If the site looked good with the canvas hidden, the 3D has a
chance.

### 3.6 Compression and lazy chapters

Shopify ships KTX2 textures and mounts only three chapters at a time. Spring '26
loads 4.8 MB up front and 24.4 MB only if you scroll all 43 screens. The Fall
edition cut 188 KB by switching Draco for meshopt. Messenger's whole world is
just over 2 MB without audio because geometry is Draco and textures are Basis.

The published numbers make the target concrete: a first screen under 2 MB, a
full scroll under 12 MB, and no single asset over 2 MB unless it is the hero.

**Do this:** run every model through `gltf-transform` with meshopt, every texture
through KTX2 (ETC1S for colour, UASTC for normal maps), and every chapter behind
a dynamic import. Mount the current chapter and one on either side. Preload the
next chapter on hover or when it is one viewport away.

### 3.7 Device tiers and a real fallback

Shopify's tier system is the model: `detect-gpu` score to high, medium, or low;
pixel ratio capped at 2; canvas longest side capped at 3840, 1920, or 1280; 30fps
cap on low; frame rate monitored and tier stepped down below 45fps. Phones and
zero-score GPUs get pre-rendered chapter images and no models. Safari is treated
as low performance and gets stills instead of WebM.

That is not polish. It is the difference between a site that works on a mid-range
Android and one that does not.

**Do this:** build the static fallback first, then the medium tier, then the high
tier. Check `WebGL.isWebGL2Available()` from
`three/addons/capabilities/WebGL.js` before you construct the renderer. If the
static version is not beautiful, the 3D is hiding a weak design.

### 3.8 Sound, cursor, and hidden depth

Andy's sound is off until you turn it on. Shopify hides a shoppable beanie, a
golden key that opens a synced popup, and a CDIV 404. These details are not
required, but they are what people share.

The rule: every hidden detail must be optional, never block the main path, and
never be the only way to reach content.

### 3.9 Accessibility is part of the build

Shopify's Expo Mode keeps text as real HTML inside a canvas texture, so it stays
selectable and screen-reader accessible. That is the direction the platform is
moving. Until it is broadly supported, the safe pattern is the one Andy uses:
real DOM, reduced motion that stops everything, keyboard play, and a no-script
read.

Two WCAG 2.2 criteria apply directly. SC 2.2.2 Pause, Stop, Hide (A) covers
ambient motion that runs longer than five seconds, so give the visitor a way to
stop the scene. SC 2.5.7 Dragging Movements (AA) means a drag-to-rotate
interaction needs a non-drag alternative. Keep the canvas's fallback content
meaningful, because `aria-hidden` on the canvas hides that fallback too.

**Do this:** test with `prefers-reduced-motion: reduce`, keyboard only, 200% zoom,
and JavaScript disabled. If any of those loses the content, fix it before adding
another effect.

### 3.10 The technique shelf

Most of the visual vocabulary is a small set of techniques. Pick two or three,
not twelve.

| Technique | What it buys | Cost | Seen in |
| --- | --- | --- | --- |
| Matcap shading | Rich material response without lights or HDRs | Very low | Lusion |
| Unlit painted textures | Exact art direction, no lighting simulation | Low | Shopify Renaissance |
| SDF text in a shader | Crisp 3D type at any angle, extruded sides | Medium | Shopify Fall '26 chapter titles |
| Instanced meshes | Thousands of objects in one draw call | Low | Particles, grids, crowds |
| GPGPU position textures | Particles that react and flow without CPU work | Medium | Lusion, Dominik's experiments |
| Render targets and a full-screen shader | Transitions, refraction, bloom, line-work effects | Medium | Shopify Renaissance |
| Vertex displacement with noise | Organic motion without rigs or bones | Low | Lusion's cloth and tubes |
| Scroll-mapped camera path | A place-based narrative with no cuts | Medium | Dominik |
| Gaussian splats | A real object or space from photographs | Medium | Oryzo (3.1 MB) |
| Physics | Real collisions and throwing | High | Bruno Simon, Andy Reff |
| HTML-in-Canvas | Real DOM as a 3D texture | High risk | Shopify Expo Mode |

The rule: if a technique does not serve the concept, it is a demo. The best
sites use fewer techniques than you expect and repeat them until they become a
visual language.

### 3.11 The concept is the moat

Every site in this document that is worth remembering can be described in one
sentence that is not about technology:

- Shopify: the changelog is a Renaissance gallery.
- Dominik: my career is one flight through five places.
- Andy: my portfolio is a golf course you can play.
- Lusion: our shapes are the pitch.
- Bruno Simon: drive a car around my world.

No amount of three.js makes up for a missing sentence.

## 4. The current toolchain, verified

Versions checked against the npm registry on 1 December 2026, plus official docs.

| Package | Current | Licence | Note |
| --- | --- | --- | --- |
| [three](https://www.npmjs.com/package/three) | 0.187.0 | MIT | r187 released 30 Oct 2026. r188 is in development with a breaking `Float16BufferAttribute` change. Pin r187. |
| [@react-three/fiber](https://www.npmjs.com/package/@react-three/fiber) | 9.8.2 | MIT | Peer React `>=19 <19.4`; React 19.3 is current and there is no React 20. v10 is alpha only. |
| [@react-three/drei](https://www.npmjs.com/package/@react-three/drei) | 10.7.9 | MIT | Requires R3F 9 and React 19. |
| [gsap](https://www.npmjs.com/package/gsap) | 3.15.1 | Free | Free under the standard licence, including SplitText and ScrollTrigger. A portfolio qualifies. GSAP 4 is beta only. |
| [lenis](https://www.npmjs.com/package/lenis) | 1.3.29 | MIT | Wraps native scroll, so sticky and anchors keep working. |
| [postprocessing](https://www.npmjs.com/package/postprocessing) | 6.39.6 | Zlib | Peer `three >=0.168 <0.188`, so r187 is the last compatible release. |
| [@theatre/core](https://www.npmjs.com/package/@theatre/core) | 0.7.2 | Apache-2.0 | Used by Shopify, but no release since May 2024. Study it, do not depend on it. |
| [@dimforge/rapier3d-compat](https://www.npmjs.com/package/@dimforge/rapier3d-compat) | 0.21.0 | Apache-2.0 | 3.08 MB of wasm uncompressed plus 342 KB of JS. Skip unless collisions are the concept. |
| [detect-gpu](https://www.npmjs.com/package/detect-gpu) | 5.0.70 | MIT | GPU tiering. |
| [@gltf-transform/cli](https://www.npmjs.com/package/@gltf-transform/cli) | 4.5.1 | MIT | Compression and texture pipeline. |
| [astro](https://www.npmjs.com/package/astro) | 7.4.13 | MIT | The site's existing framework. |

### R3F or vanilla three.js?

For a one-canvas portfolio, vanilla three.js is the better default. Three reasons:

1. **The evidence.** Eight of the twelve measured sites use no front-end
   framework, and the Recent portfolio entries that do use Next or Nuxt still
   often drive three.js directly. The majority of this set ships no component
   framework at all.
2. **The cost.** R3F 9.8.2 pulls React 19 and a reconciler into a page that
   otherwise ships zero framework code. Astro can keep the whole site static and
   ship one script. That is a meaningful INP and bundle win.
3. **The control.** A portfolio's quality lives in the render loop, the post
   pipeline, and the asset lifecycle. Those are easier to reason about when you
   own the loop.

R3F is still the right call if you want a large declarative scene graph, heavy
reuse of drei helpers, or async renderer setup handled for you. Shopify's
Renaissance stack proves it scales. For a solo site with one scene and a handful
of chapters, it is mostly overhead.

**If you do choose R3F:** pin React 19.3, not a future 20. R3F 9.8.2 declares
`>=19 <19.4`, and R3F 10 is alpha only and makes WebGPU the default.

### WebGL2 or WebGPU?

Use WebGL2 for the first version. The three.js manual still calls `WebGPURenderer`
"experimental" and says there are "no plans to add larger new features" to
`WebGLRenderer`, so this is a stable-now versus invest-early decision, not a
performance one. WebGPU support is about 86.8% globally: Chrome desktop since
113, Safari since 26, and Firefox partial and platform-limited. The renderer
falls back to a WebGL 2 backend automatically, and the WebGPU build is roughly
twice the size of the WebGL build before compression. For a DOM-heavy editorial
scene, the visual difference is small.

WebGPU becomes worth it when you need compute, TSL for particle systems, or
large instanced scenes. If you go there, follow Shopify's pattern: one shared
frame contract, with a fallback renderer that consumes the same simulation
output, and a runtime check before enabling the mode. The real migration cost is
shading: `ShaderMaterial`, `RawShaderMaterial`, and `onBeforeCompile` do not work
with `WebGPURenderer`, so hand-written GLSL has to become TSL.

### HTML-in-Canvas

The API is real and now stable in Chrome 157, which shipped on 26 October 2026.
It lets real DOM elements be drawn into a canvas or a WebGPU texture while
remaining accessible, selectable, and clickable. Shopify's Expo Mode is the
flagship production use.

Do not build on it yet for a portfolio:

- Chrome only. Firefox and Safari do not support it.
- three.js r187 leaves `HTMLTexture` blank on Chrome 157 because the API was
  renamed during the origin trial. The fix is planned for r188. Babylon.js,
  PlayCanvas, and PixiJS have fixed releases.
- It is still a WHATWG proposal at stage 3.

If you want the effect, treat it as an optional mode with a strict support check
and a fallback, exactly as Shopify does. Do not make it the main path.

## 5. A stack that fits this site

The site is Astro 7, static, GitHub Pages, vanilla CSS, no client framework, and
already has a Canvas 2D language (the wave field, the signal mixer). The upgrade
path that preserves those strengths:

**Core**

- Astro 7.4 static output.
- three.js 0.187, vanilla, one fixed canvas.
- GSAP 3.15 with ScrollTrigger for the timeline, plus Flip for DOM-to-canvas
  transitions.
- Lenis 1.3.29 for smooth scroll, wired into the GSAP ticker exactly as the
  [Lenis docs](https://github.com/darkroomengineering/lenis) show:

```js
const lenis = new Lenis();
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((time) => lenis.raf(time * 1000));
gsap.ticker.lagSmoothing(0);
```

- `postprocessing` 6.39.6 for bloom, SMAA, and custom effects, pinned with three
  r187.

**Assets**

- Blender to glTF, then `gltf-transform`:
  - `inspect` first. It reports geometry, texture, and draw-call weight before
    you change anything.
  - `optimize` with meshopt for geometry.
  - `etc1s` for colour textures, `uastc` for normal maps, into KTX2.
  - `KTX2Loader` with the Basis transcoder, `MeshoptDecoder` for geometry.
- Budget the decoders: meshopt is about 29 KB, Draco about 245 KB, and the
  KTX2/Basis transcoder about 572 KB. Lazy-load the transcoder.
- Texture budget: 1K for anything that is not the hero, 2K for the hero, no 4K.
- No HDR environments over 1 MB. Bake lighting into a matcap or a small PMREM
  where possible.

**Tiers**

- `detect-gpu` at boot, with a 1.5 second timeout and a safe default of medium.
- High: DPR 2, post effects on, full model set.
- Medium: DPR 1.5, bloom only, simplified geometry.
- Low: DPR 1, no post, 30fps cap, static poster for the heaviest chapter.
- No WebGL, or `prefers-reduced-motion`: static art-directed hero, all content
  readable.

**Loading**

- Render the poster and the type immediately. The first screen should be
  beautiful before the scene arrives.
- Dynamic import the scene after first paint or on idle.
- Mount the current chapter plus one on either side.
- Preload the next chapter on pointer enter of its link, and abort on navigation.
- Decode and compile off the critical path. `renderer.compileAsync()` before
  revealing the scene keeps the first interaction from stalling.

**Hosting**

GitHub Pages has a recommended 1 GB repository and site limit, a soft 100 GB per
month bandwidth limit, and a soft 10 builds per hour limit unless you build with
a GitHub Actions workflow. It serves the site with `Cache-Control: max-age=600`
and exposes no way to add headers. Cloudflare can override the cache and add
headers, but only on a custom domain you control; you cannot proxy the
`github.io` hostname. If you stay on github.io, accept the 10 minute TTL and name
files by content hash. Keep each file under GitHub's 100 MiB per-file limit.
Avoid dependencies that require cross-origin isolation, since Pages cannot send
COOP/COEP; Rapier's compat build is single-threaded and does not need it.

## 6. The budget

Print this and tape it to the monitor.

| Metric | Target | Hard limit |
| --- | --- | --- |
| Initial HTML, CSS, fonts | 250 KB | 400 KB |
| Initial JS (three plus app, gzip) | 220 KB | 300 KB |
| First screen total | 1.5 MB | 2.5 MB |
| Full first visit, whole scroll | 8 MB | 12 MB |
| Single asset | 1.5 MB | 2.5 MB |
| Draw calls, desktop | 80 | 120 |
| Draw calls, mobile | 40 | 60 |
| LCP on 4G | 2.0 s | 2.5 s |
| INP | 150 ms | 200 ms |
| CLS | 0.05 | 0.1 |
| Desktop frame rate | 60 fps | 45 fps |
| Mobile frame rate | 30 fps | 24 fps |

Test on a real mid-range Android over throttled 4G, not just a desktop viewport.
Test with reduced motion, keyboard only, and JavaScript off. Test the first load
with an empty cache and a warm cache.

A full-bleed canvas is not an LCP candidate. Your LCP will be the H1 or the poster
image, which is good news: render those first and do not gate them on the 3D
bundle. Keep decode and shader compilation off the critical path, or INP will
suffer on the first interaction. Measure with `renderer.info`: `render.calls`,
`render.triangles`, `memory.textures`, and `programs`.

## 7. What this means for this site

The current site is warm paper, Fraunces, Instrument Sans, DM Mono, cobalt,
vermilion, chartreuse, and a Canvas 2D wave field. It reads as an editorial
edition, not a tech demo. That is an advantage: most 3D portfolios are dark
chrome and neon, so the print direction stands apart.

Three directions that would clear the bar without turning the site into someone
else's.

### A. The Fold (recommended)

One sheet of paper is the whole site. Scroll folds it: a flat printed cover
becomes a gatefold, then a booklet, then a receipt, then a map. Each fold state
is a chapter. The camera stays close and macro. Cursor drag lets you crease a
corner. A die-cut window reveals the work underneath.

Why it fits: paper is already the brand. It is procedural, so there are almost no
models. A paper shader (fibre, subtle translucency, printed ink) is a small,
high-craft technical problem. The fold itself is the signature transition, and it
is ownable.

Cost: medium. One sheet with a controllable crease graph, one paper shader, one
print texture pipeline, and a DOM layer for type. No character art, no
environment.

Risk: folding geometry can look like a tech demo if the creases are not
art-directed. Prototype the hero fold in week one and kill it early if it does
not feel physical.

### B. The Press

A printing press assembles the site as an edition. Sheets feed through rollers,
get stamped with cobalt ink, and come out as sections. The camera tracks a sheet
from feed to trim. Sound is mechanical and optional. Each case study is a printed
spread on the sheet.

Why it fits: "The Alive Edition" becomes literal, and the craft language (ink,
registration marks, trim, foil) is rich.

Cost: high. A press is a machine with many parts, and machines are hard to make
feel good without a modeller. It also risks reading as steampunk.

Risk: asset and animation scope. This is a two-month build, not a two-week one.

### C. The Signal

A live graph of projects, notes, skills, and clients. Scroll traverses it.
Hovering a node opens a DOM card. The layout re-solves around the cursor. The
graph is the index and the narrative at once, and it can degrade to a list.

Why it fits: it is the most honest expression of an agentic engineer, and it can
be built with instancing and a force simulation at a small asset cost.

Cost: low to medium on assets, high on interaction design.

Risk: Shopify's Fall '26 hero is now the reference for this, and graph
portfolios are becoming common. It also tends to hurt reading, which is the
opposite of an editorial site's strength.

### Recommendation

Build **The Fold**, with the graph as a secondary "index" mode for the work
section if the fold needs a fast way to scan nine projects. Do not build a world,
a game, or a press. The fold is the smallest concept that can still carry a
signature moment, and it keeps the site's existing editorial voice.

### A six-week shape

| Week | Deliverable |
| --- | --- |
| 1 | Art direction lock: type, palette, one hero frame, material bible, motion principles |
| 2 | Technical spine: canvas, Lenis, ScrollTrigger, tier system, static fallback |
| 3 | Hero fold: one crease system, paper shader, print texture, 60fps on medium |
| 4 | Three chapters: work, lab, notes, with the fold transition between each |
| 5 | Asset pass: KTX2, meshopt, draw calls, mobile tier, real-device test |
| 6 | Accessibility, SEO, analytics, polish, sound, hidden detail |

That is aggressive for a solo build. Dominik took a year. Andy built his on top of
a previous award-winning portfolio, with a CMS and an AI assistant behind it. The
difference between six weeks and a year is not the code, it is the number of
times you redraw the hero.

## 8. Traps

- **Starting with the scene.** Start with the sentence, the type, and the static
  frame. If the static frame is not good, 3D will not save it.
- **Building a world because Dominik did.** He had five sets and a year. A
  portfolio needs one unforgettable moment, not five.
- **Using React because the tutorial did.** R3F is excellent. It is also a
  runtime you may not need, and it currently pins React 19.
- **Shipping the desktop scene to phones.** Shopify's phone path downloads no
  models. That is the standard.
- **Confusing bloom with art direction.** Glow on a weak composition is still a
  weak composition.
- **Scroll-jacking.** Lenis wraps native scroll, so sticky, anchors, and keyboard
  keep working. Do not reimplement scrolling with transforms.
- **Text in the canvas.** Keep it in the DOM. Always.
- **HTML-in-Canvas as the main path.** Chrome only, and broken in three.js r187.
- **A custom cursor with no keyboard equivalent.** Every pointer interaction needs
  a focusable, labelled alternative.
- **Depending on Theatre.js.** It is a lovely tool with no release since May 2024
  and no commits since August 2024. Keyframe in GSAP, or build a small debug
  panel.
- **Adding physics for one collision.** Rapier is 3.08 MB of wasm. Spring damping
  and inertia cover most portfolio interactions at zero cost.
- **Autoplaying audio.** Off until asked, always.
- **One 4K texture.** Nobody will see the difference on a phone, and everybody
  will feel the load.

## 9. Sources

Primary:

- [three.js releases](https://github.com/mrdoob/three.js/releases), r187, 30 Oct 2026.
- [three.js WebGPURenderer manual](https://threejs.org/manual/#en/webgpurenderer),
  plus the post-processing and optimisation articles.
- [R3F installation docs](https://r3f.docs.pmnd.rs/getting-started/installation).
- [GSAP pricing: now free](https://gsap.com/pricing/) and the
  [standard licence](https://gsap.com/standard-license/).
- [Lenis README](https://github.com/darkroomengineering/lenis), v1.3.29, MIT,
  reduced-motion behaviour and ScrollTrigger integration.
- [GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)
  and the [100 MiB file limit](https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github).
- [glTF-Transform CLI](https://gltf-transform.dev/cli).
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/).
- [caniuse: WebGPU](https://caniuse.com/webgpu), 86.83% global support.
- [HTML-in-Canvas launch post](https://developer.chrome.com/blog/html-in-canvas),
  Chrome 157, 26 Oct 2026.
- [HTML-in-Canvas guide](https://developer.chrome.com/docs/web-platform/html-in-canvas)
  and the three.js `HTMLTexture` example.
- [Shopify Editions Fall '26](https://www.shopify.com/editions/fall2026),
  [Spring '26](https://www.shopify.com/editions/spring2026).
- [Shopify Fall '26 engineering thread](https://x.com/Danetag/status/2115825386269585527).
- [Andy Reff, How it's built](https://andrewreff.com/how-its-built).
- npm registry metadata for every package in section 4.

Secondary, used for teardown detail:

- [The Renaissance Edition, a scrolling 3D oil-painting book](https://rickcreates.com/r/2026-02-09-the-renaissance-edition).
- [Shopify Editions Fall '26 teardown](https://seosoyoung.eiaserinnys.me/digest/shopify-editions-fall-2026/).
- [Best three.js websites, twelve sites measured](https://dappasol.com/guides/best-threejs-websites/), 10 Nov 2026.
- [Dominik Fojcik on mesh3d](https://mesh3d.gallery/website/dominik-fojcik).
- [Lusion on mesh3d](https://mesh3d.gallery/website/lusion-realise-your-creative-ideas).
- [Recent Info](https://recent.design/info) and the [portfolio feed](https://recent.design/websites?category=portfolio).
- [Awwwards: The Exponential Edition](https://www.awwwards.com/sites/the-exponential-edition).
- [Awwwards: Dominik Fojcik portfolio](https://www.awwwards.com/sites/dominik-fojcik-portfolio).
- [Awwwards: Andy Reff](https://www.awwwards.com/sites/andy-reff-a-portfolio-you-can-play).
- [HTML-in-Canvas in Chrome 157: how it works](https://buildful.ai/blog/html-in-canvas), 5 Nov 2026.

A note on dates: Awwwards and Recent pages are live and change. The portfolio feed
and the Sites of the Day were read on 1 December 2026. Where a source says "five
months ago" or similar, I have not invented a precise date.
