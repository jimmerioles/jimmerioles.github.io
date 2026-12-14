# The Weather Dome

A cover prototype: a glass cloche over a miniature landscape, a brass dial, and
four skies. Turn the dial, change the weather, and the work changes with it.

![The Weather Dome preview](./preview.webp)

## Run

```bash
npm install
npm run dev
```

Open [http://localhost:4326](http://localhost:4326).

```bash
npm run build
npm run preview
```

This is a standalone Vite prototype. It is not wired into the Astro site yet.

## Interaction

- **Drag the brass dial.** The needle follows the pointer, then snaps to the
  nearest of four weathers. The dial is raycast in 3D, not a DOM widget.
- **Choose a weather.** The report card has real buttons for Clear, Rain, Snow,
  and Storm.
- **Turn the dial.** The main button cycles the weathers in dial order.
- **Set this sky.** Each group in the forecast can set the weather and take you
  back to the dome.
- **Keyboard:** left and right arrows cycle, 1 to 4 jump, `S` toggles sound.
- **Sound** is off by default. The toggle adds synthesised rain, wind, snow hiss,
  thunder, and a mechanical detent click.
- **Project rows** open a native dialog with the title, year, blurb, tags, and a
  placeholder case-study link. Focus returns to the row when it closes.
- **Reduced motion** stills the dome. The weather, snow cover, glass, and report
  still change, but the particles, drifting clouds, camera, and lightning stop.
- **No WebGL** gets a styled fallback dome and the full forecast. Add
  `?fallback=1` to force it for testing.
- **Start in a weather:** `?weather=rain`, `?weather=snow`, `?weather=storm`.

## What is here

- A fully procedural instrument: a lathe-turned plinth, brass foot and top rings,
  an engraved plaque, a glass hemisphere with a brass rim and finial, and a
  three-dimensional dial with a printed face, brass bezel, glass cover, and a
  red-tipped needle.
- A miniature landscape: a 128 by 128 heightfield island, a lake with a custom
  water shader, 28 instanced pines, rocks, a cottage with a warm window and a
  weather vane, a dock, and a sailboat.
- Four weather states with smooth transitions: sun, sky gradient, clouds,
  rain, snow, snow cover, wet ground, wind, glass droplets, frost, streaks,
  lightning, and thunder.
- A paper weather report card, an eight-project forecast, a project dialog, an
  about section, and a colophon.
- A reduced-motion path, a WebGL fallback, keyboard controls, a live region, and
  focus return from the dialog.
- A debug API for previews and for jumping between states.

## Art direction

The dome is an instrument, not a toy. Dark green-black stone, aged brass, cream
paper, and one warm window. The palette is weather-coded: amber for clear, slate
for rain, ice for snow, violet for storm. The type is Newsreader for display,
IBM Plex Mono for the instrument and the report, and Inter for reading.

The cover is a single composition: headline on the left, instrument on the
right, a paper report card clipped to the base, and a brass dial at the bottom
centre. The forecast below is the opposite material: pale paper, a fine weather
chart grid, and editorial project rows.

## How it works

- three.js r187, WebGL2, vanilla. No React, no R3F, no models, no image assets.
  Every texture is drawn on a canvas at runtime.
- One canvas inside the cover. The scene is built from primitives and a
  heightfield. The lake and sky are custom shaders. Clouds are merged
  icosahedron clusters with real shadows. Rain is a `LineSegments` field confined
  to the dome volume. Snow is `Points`. Lightning is a regenerated line, a point
  light, and a CSS flash.
- The glass is `MeshPhysicalMaterial` transmission on desktop. On mobile it
  falls back to a transparent shell. A second sphere just inside the glass
  carries the droplet, frost, and streak shader.
- The dial is a canvas texture on a circle, a brass torus, a glass disc, and a
  needle group. A transparent circle catches the pointer. The hit point is
  converted to the dial's local angle, then to the needle rotation. On release
  the needle snaps to the nearest weather.
- Weather transitions are a damped lerp between state objects, with a GSAP
  needle tween. The scene reads `weather.current` every frame.
- Device tiers: pixel ratio capped at 2 on desktop and 1.5 on mobile, shadow maps
  at 2048 or 1024, rain at 720 or 360 drops, snow at 850 or 420 flakes, and
  transmission off on mobile.

## Performance

- Production build: about 185 KB gzipped JavaScript, 5.6 KB gzipped CSS, and
  2.9 KB gzipped HTML. Most of the JavaScript is three.js.
- No post-processing. One canvas. The scene is mostly instanced or merged, so
  draw calls stay low.
- The glass transmission is the expensive part. Mobile uses the simpler shell.
- The terrain colour attribute is only rebuilt when snow cover or wetness
  changes by a visible amount.
- Rain and snow update their buffers per frame; the counts are capped on mobile.

## Debug

`window.__weatherDome` exposes the world, weather, audio, current state, and two
setters. It is useful for previews and screenshots.

```js
window.__weatherDome.setImmediate('storm'); // jump, no transition
window.__weatherDome.setWeather('rain'); // normal transition
window.__weatherDome.state; // 'rain'
window.__weatherDome.world.scene; // the three.js scene
```

Query parameters: `?weather=rain|snow|storm` starts in that state, and
`?fallback=1` forces the no-WebGL path.

## Tune

- `src/weather.js`: the four state targets, colours, needle angles, and
  transition logic.
- `src/scene.js`: camera framing, materials, terrain, trees, house, lake, sky,
  clouds, rain, snow, lightning, and the dial.
- `src/textures.js`: the dial face, plaque, table, stone, window, and soft
  sprites.
- `src/style.css`: the cover layout, report card, forecast, about section, and
  responsive rules.
- `src/projects.js`: the eight placeholder projects and their weather grouping.

The projects are placeholders. Replace them in `src/projects.js` when this moves
into the real site.
