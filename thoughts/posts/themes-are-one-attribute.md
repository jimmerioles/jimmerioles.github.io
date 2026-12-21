---
title: Themes are one attribute
type: gist
deck: Light, Jet Black, and system mode share one token set. One data attribute does the switching.
publishedAt: 2026-12-21
topics: [CSS, Systems]
---

Every color on the site resolves from custom properties on `:root`. The dark theme does not fork components or override selectors. It replaces the token values:

```css
:root {
  --paper: #ffffff;
  --paper-2: #f7f7f7;
  --ink: #171610;
  --grid-line: rgba(0, 0, 0, 0.035);
}

:root[data-theme='dark'] {
  --paper: #252525;
  --paper-2: #1d1d1d;
  --ink: #ffffff;
  --grid-line: rgba(255, 255, 255, 0.035);
}
```

An inline script in each page head resolves `system`, `light`, or `dark` before CSS paints. The choice lives in `localStorage` under `jm-theme-mode`, and `theme.js` keeps the toggle icon, label, and system listener in sync.

Three modes, one component tree, no flash.
