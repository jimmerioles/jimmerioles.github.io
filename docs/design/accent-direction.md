# Accent color direction: Option B

Status: Accepted
Date: 2026-12-19
Scope: Portfolio visual direction

## Decision

Option B is the accent direction for the portfolio:

- Accent: `#D37520`
- Paper: `#FFFFFF`
- Secondary light surface: `#F7F7F7`
- Deep black / ink: `#171610`
- Dark panel: `#111111`

Use `#D37520` as the single accent color for emphasis, interactive states, logo fill, and brand moments across both light and dark modes. Keep the surrounding interface in the existing white and deep black system.

## Why Option B

- Option A `#CC7722` and Option B `#D37520` are very close, so this is a signature choice rather than a large contrast change.
- `#D37520` is slightly brighter and warmer, which reads more clearly against deep black.
- It keeps continuity with the Sergeant Stubby accent `#D37520`.
- Both options have nearly identical contrast on white. The choice is about tone and consistency, not an accessibility gain for Option A.

Rejected: Option A `#CC7722`. It is slightly earthier and deeper, with no meaningful practical advantage over Option B.

## Reference

The archived interactive study lives at `docs/design/accent-study/index.html`. Open it in a browser. It includes:

- Option A and Option B mockups with independent Light / Dark switches
- Bare logo marks filled with each accent on white and deep black
- Logo sizes: 16, 32, 48, 64, 128, 144 (marquee), 180, 192, 256, and 512 px
- Contrast references for both accents

## Design rules

### Color usage

- Accent fill: primary buttons, link text, logo fill, active indicators, focus rings, and key highlights.
- On white, `#D37520` is 3.31:1. Use it for large text, icons, borders, and other non-text UI. Avoid it for small body links.
- On `#171610`, `#D37520` is 5.47:1. It passes AA for normal text on deep black.
- Text on an accent fill uses `#171610` (5.47:1), not white (3.31:1).
- For small orange text links on white, use `#A85C12` (4.99:1) or darker. Treat this as a derived accessibility shade, not the primary accent.
- Light mode: base `#FFFFFF`, secondary surface `#F7F7F7`, text `#171610`, accent `#D37520`.
- Dark mode: base `#171610`, secondary surface `#111111`, text `#FFFFFF`, accent `#D37520`.

### Logo usage

- Use the bare mark. Do not place a square tile or container behind it.
- Fill the mark with the accent color on both white and deep black.
- Keep the existing mark geometry from `public/logo-v1-2.svg` and `public/favicon.svg`.
- Favicon and app icon sizes use the same bare accent-filled mark.
- The marquee keeps the 144 px mark size, with an accent-filled mark, white `JIM MERIOLES`, and the muted role line on `#111111`.

### Implementation map

- Canonical tokens for future work: `--paper: #ffffff`, `--paper-2: #f7f7f7`, `--ink: #171610`, `--accent: #d37520`, `--accent-on-light: #a85c12`.
- Current production `src/style.css` still uses the red accent tokens (`--red: #d8442a`, `--red-deep: #a42c18`). Migrating production to `#d37520` is a separate implementation change.
- The current production logo asset is a white-filled SVG. For accent-filled usage, render it with `currentColor` as in the archived study, or generate accent-colored variants during the migration.
- Update the theme color meta tag and favicon assets during the migration pass.

## Change log

- 2026-12-19: Accepted Option B `#D37520` after light and dark mock comparison and bare-logo review.
