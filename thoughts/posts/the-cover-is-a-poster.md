---
title: The cover is a poster, not a dashboard
type: essay
deck: Balancing the claw machine meant treating the headline, controls, and footer as one composition, not three separate widgets.
thesis: A cover works when the eye can find the machine, the promise, and the next move without hunting for them.
publishedAt: 2026-12-18
topics: [Design, Composition]
---

The first version of the cover had everything in the right place and still felt wrong. The headline sat on the left, the machine sat on the right, and the controls lived somewhere underneath. Each piece looked fine on its own. Together they leaned left and left a long empty margin on the right.

The fix was not another decoration. It was a shared container. The masthead, main composition, and footer now use the same width limit and gutter logic, while the camera frames the machine into a dedicated slot instead of a hardcoded position.

## What changed

- One width rule for the header, main composition, and footer.
- A split layout for landscape screens and a stacked layout for portrait screens.
- The camera solved into its available slot on resize, keeping the drag surface aligned with the machine.
- A fluid headline scale so the copy never crowds the glass on shorter displays.

The useful realization was simple: a poster is composed as one image. A dashboard is assembled from modules. The cover needed to behave like the poster.
