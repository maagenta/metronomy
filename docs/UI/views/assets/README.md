# Metronome — design reference

This is a design mockup created in a visual design tool, exported as a
standalone page. Treat it as a REFERENCE MOCKUP, not production code:
the markup and inline styles carry the design's precise values — colors,
font sizes, spacing, radii, shadows, layout — which an implementation
should replicate faithfully in its own components and styling system
rather than copy wholesale.

## Contents

- `../1-Main.html` and the other `*.html` files in `UI/views/` — one page per screen or state (`<x-dc>`
  template + a small logic class). The values to replicate live in its
  inline `style="…"` attributes and the `<helmet><style>` block.
- `assets/support.js`, `assets/vendor/react*.js` — the runtime that renders the
  component in a browser; not part of the design.
- `assets/*.ttf`, `assets/*.otf` — the fonts the pages use.

## Viewing

Serve the `UI/views/` folder, not `assets/` (e.g. `python3 -m http.server`), and open `1-Main.html`
(or any other page);
some browsers block the scripts over file://.
