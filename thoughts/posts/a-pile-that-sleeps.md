---
title: A pile that sleeps is a feature
type: realization
deck: The prize pile had the right collisions and the wrong temperament. It kept twitching long after the claw had gone home.
thesis: Good motion is not only what happens while something moves. It is also how cleanly it stops.
publishedAt: 2026-12-19
topics: [Physics, Craft]
---

The twelve prizes start as a small tower and settle into a heap. The first solver handled the collision math, but the pile never fully relaxed. A body would drift a fraction of a millimeter, wake a neighbor, and start the quiet fidgeting all over again.

The answer was not to pile on damping. It was to give the solver a better definition of rest:

- **Contact passes.** A few extra passes let the support chain settle in the same frame.
- **Overlap slop.** A tiny tolerated overlap prevents endless micro-corrections.
- **Support-aware sleeping.** A body that is supported, slow, and surrounded by resting neighbors can go to sleep.
- **Waking neighbors on grab.** The claw still wakes anything it disturbs.

> A pile should look alive because the claw touched it, not because the solver cannot let go.

The pile now settles in about four simulated seconds and stays still until the player moves the claw. Calm became part of the physics.
