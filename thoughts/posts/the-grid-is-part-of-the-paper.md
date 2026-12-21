---
title: The grid is part of the paper
type: note
deck: A 96px field grid in the background does more than fill empty space. It gives the cover a quiet coordinate system.
publishedAt: 2026-12-20
topics: [Typography, Interface]
---

The grid behind the cover is deliberately faint. At first glance it is almost not there. At a second glance it gives the page a structure that matches the machine's measured, physical feel.

It is two one-pixel gradients, one horizontal and one vertical:

```css
background-image:
  linear-gradient(to right, var(--grid-line) 1px, transparent 1px),
  linear-gradient(to bottom, var(--grid-line) 1px, transparent 1px);
background-size: 96px 96px;
```

The layer is masked with a centered radial gradient so it is strongest through the middle and fades toward the edges. The same fixed viewport layer is used on the interior pages, which keeps the background stable while content scrolls.

The useful detail is that the grid belongs to the page, not to any individual card or section. It never shifts when a layout changes. It simply gives everything else something to align against.
