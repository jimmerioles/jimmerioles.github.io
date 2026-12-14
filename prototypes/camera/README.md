# The Camera

A portfolio cover you focus by hand. A camera sits on a studio table in front of
a small still life. Turn the focus ring, watch the still life come in, then press
the shutter. The camera takes the photo, the print develops, and the print is the
door into the work.

![The Camera](preview.webp)

## Run it

```bash
npm install
npm run dev
```

Open <http://localhost:4327/>.

```bash
npm run build
npm run preview
```

## The interaction

- Drag the focus ring on the lens, or drag the focus scale at the bottom left.
- Use the arrow keys on the focus scale for keyboard control.
- Press the shutter button, click the physical shutter on the camera, or press
  Space to take the photo.
- The shutter closes the aperture, flashes, captures the still life, and develops
  a print.
- "Enter the work" closes the print and scrolls to the contact sheet.
- Sound is off by default. Turn it on with the toggle in the top right.
- `prefers-reduced-motion` starts the cover in focus, skips the aperture and flash
  animation, and shows the print immediately.
- Without JavaScript, the page still reads, and a link skips to the work.

## How it works

**Two renderers, one camera.** The still life renders in a background WebGL
renderer; the camera model renders in a foreground renderer with a transparent
clear. The background canvas gets a CSS `blur()` driven by the focus value, so the
camera stays sharp while the still life racks in and out. Both scenes share the
same perspective camera, so the contact shadow and the objects stay aligned.

**A procedural camera.** The body, lens barrel, knurled focus ring, aperture,
dials, hot shoe, viewfinder, and strap lugs are built from three.js geometry. The
engravings and the focus scale are canvas textures. No external models, textures,
or HDRs are loaded.

**A shader aperture.** The iris is a circular mesh with a fragment shader that
draws a nine-sided polygon opening. `uOpen` closes the opening during the shutter
sequence, and `uRot` gives the blades a slight twist.

**The print.** A dedicated 4:3 camera frames the still life through the lens. On
shutter, the background renderer is temporarily resized to 1200x900, rendered from
that camera, and read with `toDataURL`. The contact shadow is hidden for the
capture, since the camera is not in its own photo. The renderer is then restored
to the viewport size.

**The sequence.** GSAP drives the aperture, the shutter button press, the flash,
and the print's develop animation. When the work section enters the viewport, an
IntersectionObserver hides and pauses both canvases.

## Files

- `index.html`: the cover, HUD, print overlay, and contact sheet.
- `styles.css`: the design system, layout, print card, and responsive rules.
- `src/main.js`: renderers, scenes, interaction, capture, and the animation loop.
- `src/build-camera.js`: the procedural camera model.
- `src/build-diorama.js`: the table, still life, lights, and dust.
- `src/materials.js`: shared materials and canvas textures.

## Performance

The production build is about 182 KB of gzipped JavaScript, 4 KB of gzipped CSS,
and no image assets. The scene is a few hundred kilobytes of procedural geometry.
Pixel ratio is capped at 2 on desktop and 1.6 on compact screens. The render loop
pauses when the contact sheet is in view.

For production, self-host the two fonts and add a static poster fallback for
devices without WebGL.

## Known limits

- The focus-distance engraving on the ring is subtle at this camera angle. The
  HUD scale is the reliable readout.
- The three project cards are placeholders, not real case studies.
- The capture briefly resizes the background renderer. On a slow phone this adds
  a small delay before the print appears.
- The shutter sound is synthesized with WebAudio, not recorded.
- The camera model is built for this one composition. A different lens or body
  would need its own proportions and decals.
