# Screen Print

A cover prototype. A screen-printing table fills the first screen. Drag the
squeegee down, watch the cobalt print appear behind the blade, then the frame
lifts and the sheet becomes the page.

## Run

```bash
cd prototypes/screen-print
python3 -m http.server 4173
```

Open `http://localhost:4173`.

There is no build step. Three.js and GSAP load from CDNs, and the two typefaces
load from Google Fonts. For a production build, vendor those dependencies.

## Interaction

- **Drag the squeegee down.** The print reveals behind the blade and the ink pool
  shrinks as it travels. Release past 82% for a full print. Release earlier for
  a misprint, which is a valid outcome.
- **Pull the squeegee.** A keyboard-accessible button that runs the full pull
  automatically.
- **Print again.** Resets the press and the print.
- **Sound off** by default. The toggle enables a synthesized squeegee and a thud
  when the frame lifts.
- **Enter the site.** Opens the handoff overlay, where the print becomes the
  page.

## Debug states

- `?printed=1` opens the frame with a full print.
- `?progress=0.55` opens the frame with a partial print, so you can inspect the
  reveal at any point.
- `window.__screenPrint` exposes `state`, `view`, `printUniforms`, `framePivot`,
  `squeegee`, `camera`, `renderer`, `phase`, `openFrame`, `resetPrint`,
  `autoPull`, and `showState`.

These are for development. Remove them for production if you do not want a state
bypass.

## How it works

- **three.js r187**, WebGL2, no framework.
- **One canvas**, one shadow-casting key light, a `RoomEnvironment` for
  reflections, and no post-processing.
- **The print** is a single-ink mask generated on a 1600x2200 canvas. A shader
  samples the mask's alpha, reveals it by world Z, adds an ink bleed and a
  paper-grain modulation, and outputs cobalt. The paper below stays visible, so
  the sheet keeps its texture and shadows.
- **The screen** is a translucent mesh plane with a ghost layer above it: the
  poster is visible as an emulsion image on the screen before the pull. The
  frame is an extruded shape hinged at the back. The mesh hides most of the
  print until the frame lifts.
- **The squeegee** is a rounded-box rig: rubber blade, aluminium holder and
  spine, walnut handle, two bolts. The ink pool is a shape geometry with a
  clearcoat material, a dark meniscus rim, and a soft highlight. It shrinks as it
  travels.
- **The set** is procedural: the cutting mat is a grid texture on a rounded box,
  the ink tin is a cylinder with a generated paper label, and the paper shadow is
  a blurred canvas texture.
- **GSAP** handles the frame lift, the camera move, and the HUD reveal. The drag
  is damped in the render loop, the squeegee tilts with velocity, and the print
  front lags slightly behind the blade.

## Tune

- `print-artwork.js`: the `PRINT` object holds the name, title, subtitle, and
  metadata on the sheet.
- `main.js`: `SCREEN_Z0`, `SCREEN_Z1`, `PRINT_Z0`, `PRINT_Z1`, and `FRAME_*`
  control the travel and the print front. `baseView()` holds the idle and printed
  camera framing. The ink color is `uInk`.
- `style.css`: `:root` holds the paper, ink, and cobalt. The HUD, hint, actions
  pill, and overlay are in this file.
- `textures.js`: paper, wood, mesh, mat, table, label, and shadow textures.

## Notes

- The 1600x2200 mask is about 14 MB of GPU memory. For production, reduce it or
  build the poster as SDF or vector geometry.
- The CDN imports are fine for a prototype. A production version should pin and
  vendor `three` and `gsap`.
- The sound is synthesized with WebAudio, not a recording. Replace `PressSound`
  with real foley if the cover ships.
- The handoff overlay is a placeholder for the real site transition.
- `prefers-reduced-motion` disables the camera drift and shortens the frame lift.
  The print still works.
- Tested in Chrome with WebGL2. The console is clean.
