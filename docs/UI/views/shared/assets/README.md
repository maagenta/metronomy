# Metronome — design reference

These are design mockups, first drawn in a visual design tool and now built from shared
components. Treat them as REFERENCE MOCKUPS, not production code: the markup and inline styles
carry the design's precise values — colors, font sizes, spacing, radii, shadows, layout — which
an implementation should replicate faithfully in its own components and styling system rather
than copy wholesale.

What each view, component and subcomponent is and does in the app is in [views.md](../../views.md).
This file is about the mockups' own code: how the pages are put together, so they can be read and
changed.

## Contents

- `../../mobile/` — one page per mobile screen or state (phones and tablets, 390 × 844), numbered
  by its row in views.md. A page lays out the screen and places the components on it, each set by
  its attributes.
- `../../web-tablet/` — the same for the web app, and later the tablet apps (drawn at 1440 × 900, filling the window), with the same row and
  file name as the mobile page of the same view. See its README.
- `../../web/` — the views only the web app in a browser has, which the tablet apps will not draw
  (7.6.1 Loading, 7.8 Media controls). See its README.
- `../../index.html` — every view and its hash variants in a grid, by platform and by section, in
  the order of the tree in views.md. `build-index.py` builds it from that tree and its mobile and
  web marks; run it again after adding a view:
  `python3 docs/UI/views/shared/assets/build-index.py`.
- `../components/` — the pieces the pages of both platforms share, one custom element per file,
  numbered by its row in views.md §0. Its `components.js` loads them all. The values to replicate
  live in the inline `style="…"` attributes inside each component and in the CSS at the top of
  its file.
- `../components/subcomponents/` — the pieces that more than one component draws inside itself,
  one per file, numbered by its row in views.md §0.0. `subcomponents.js` loads them all.
- `../../mobile/components/` and `../../web-tablet/components/` — the components only one platform
  draws (views.md, Platforms and folders), and each platform's `components.js`, the only script
  its pages need: it loads the shared components, then its own. The web's own subcomponents are
  in `../../web-tablet/components/subcomponents/`.
- `../rules/`, `../../mobile/rules/` and `../../web-tablet/rules/` — the rules (views.md §16):
  scripts that draw nothing and act on a whole view. A page writes no tag for them; its loader
  brings them in with the components. `../rules/reading.order.js`, in every view, puts what a screen
  reader and Tab meet on the Metronome and Pattern tabs in the order of ADR-0053, leaving each
  thing where it is seen. A view's file keeps the order it is seen in: a change in the layout of
  those tabs is made in this script too.
- `assets/*.ttf`, `assets/*.otf` — the font files. Subcomponents 0.0.9 and 0.0.10 declare them;
  a page only names Rubik, with `font-family: 'Rubik'` on its outer box.
- `assets/app-logo.svg` — the app's logo: `design/logo/metronome-isometric.svg` cut to the drawing.
  The views show it alone, with no tile: in the web top nav (0.9.1) and on About (5.4).
  `assets/app-logo-silhouette.svg` is its outline in white, with the pendulum's window cut out:
  the one-colour icon in Android's notification (7.1).
- `assets/live.mode.js` — mock only: makes the Live mode pages (views.md 4.5 and its states)
  work, through a sample setlist. Those pages draw their view with the reference values and
  include it last in the body; with `data-play` on its tag, the page starts playing as it opens.
- `assets/support.js`, `assets/vendor/` — the runtime of the design tool the pages were exported
  from. No page uses it any more.

## Viewing

Open any page straight from disk, e.g. `mobile/1-Main.html` or `web-tablet/1-Main.html`. Everything loads
with plain `<script src>` tags, so no server is needed.

## Components

A page loads every component, and its rules, with one script in its `<head>`, its platform's
loader, then places the tags and sets each one with the attributes that the comment at the top of
its file lists:

```html
<script src="components/components.js"></script>
…
<mt-beat-lights beats-per-bar="4" muted="3" playing bpm="74"></mt-beat-lights>
```

- Each `components.js` adds one `<script src>` per file with `document.write()`, right after
  itself, so every component is defined before the browser reads the body. A platform's loader
  writes the shared loader first, which writes its own files in its place, so the shared
  components come first. That works from disk (`file://`), where `fetch()` and ES modules would
  need a server.
- A component adds its CSS to the `<head>` once, as `<style data-component="mt-…">`, and draws its
  markup inside its tag, with no shadow DOM, when the tag is placed and again when an attribute
  changes.
- The tag itself takes no space (`display: contents`), so it never changes the layout.
- `style` on a tag is added to the component's own outer style, so a page can move or resize it
  without changing the component: `<mt-collapse-chevron style="margin-top: 0px">`.
- The tag is `mt-` and the words of the file's name in lower case, joined by `-`:
  `0.2.2-Beat.lights.js` defines `<mt-beat-lights>`.
- A component that holds content, as Bottom sheet does, is drawn once the page has been read: the
  browser calls it at the opening tag, before it has read what the tag holds. It then moves that
  content into place. The web's Window (0.9.2) does not move it: the tag is the card itself, and
  its title goes in first, before what it holds.
- A new component is a file in `shared/components/`, or in `mobile/components/` or
  `web-tablet/components/` when only that platform draws it, named after its row in views.md §0, and a
  line in the `components.js` of its folder, in the order of the map. Its file starts by importing
  the subcomponents, by their path from its own folder.

## Subcomponents

They go on one global object, `mt`, and a component writes them into its markup:

```js
this.innerHTML = `<div id='kzkwk' style="…">
${mt.stepButton({ label: "-1" })}
…`;
```

- In the mockups a subcomponent is one of three things, chosen by what the JavaScript needs. This
  is how the mockup is built, not what the piece is in the app, which views.md §0.0 gives.
  - A **constant**: markup that is always the same, as `mt.chevron`.
  - A **function**: it takes its variant as parameters and returns the markup, as
    `mt.playButton({ playing: true })`. `style` is added to its own style, as on a component.
  - **CSS** that its file adds to the page once, as the `@font-face` of Lobster and of Rubik.
- Every component imports `subcomponents.js` in its first line, whether it uses a subcomponent or
  not:

  ```js
  window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);
  ```

  The first component to run loads it, and the others find `mt` and skip it.
- That first component runs before the subcomponents have loaded, so a component uses `mt` only
  in `render()`, never at the top of its file. They are all in place before the body is drawn.
- A subcomponent's name on `mt` is the words of its file's name in camelCase:
  `0.0.5-Step.button.js` defines `mt.stepButton`.
- A new subcomponent is a file in `shared/components/subcomponents/`, or in
  `web-tablet/components/subcomponents/` when only the web draws it, named after its row in views.md
  §0.0, and a line in the `subcomponents.js` of its folder. The web's `subcomponents.js` adds to
  `mt` and never makes it again: the shared one has made it by then.
