# Web and tablet views

The views of the web app in the browser of a computer, used with a mouse and the keyboard, or of a
tablet, used by touch; later, the native apps on a tablet draw these same views, in Compose and
SwiftUI ([ADR-0042](../../../adr/0042-tablets-use-the-web-app-native-apps-for-phones.md)). Every view
of [`../mobile/`](../mobile/) but four: three a browser has no use for, 1.8 vibration only, 4.1.3
swipe to delete and 7.1 the Android notification, and 1.9 BPM entry, as the web types the tempo
in its field in the bar. How they differ from the mobile views, in
short, is in [views.md](../views.md) §15; each file's comment says it for its view.

The views only the web app in a browser has, and the tablet apps will not draw, are not here but in
[`../web/`](../web/): the loader (7.6.1) and the browser's media controls (7.8).

- **Size**: drawn at 1440 × 900, dark theme, and filling the browser window: wide (landscape,
  1280 px or more) down to 1280 × 640, upright (portrait, or narrower) down to 600 px wide
  (0.9.3 Responsive). [`../responsive/`](../responsive/) shows every view at every size.
- **Computers and tablets** open the web views, a tablet by touch; **phones** do not: a screen
  whose short side is under 600 px gets the page to get the phone app
  ([ADR-0042](../../../adr/0042-tablets-use-the-web-app-native-apps-for-phones.md)).
- **Names**: a view keeps the ID and file name it has in `mobile/`: `1-Main.html` here is view 1,
  the Metronome tab, drawn for the web. A view only the web has gets a row of its own in the tree
  of views.md, with — in the mobile mark.
- **Marks**: a drawn file has ✓ as the second mark of its row in the tree of views.md, and
  `python3 docs/UI/views/shared/assets/build-index.py` adds it to the index.

## How a page is put together

Each page loads one script, which loads the shared components and then the web's own:

```html
<script src="components/components.js"></script>
```

Its outer box is the view, `#bmiyk`, the size of the window, with `position: relative`. In it:

- **The top nav** (`<mt-top-nav active="metronome">`, 0.9.1), in place of the bottom bar.
- **The content**, made of the shared components, laid out for the width:
  - Metronome and Pattern: `#stage`, the beat display at `zoom: 2.2`, and `#mnbar`, the bar of
    controls across the foot, laid out by the CSS in the page's head; the rhythm editor has its
    own bar, `#rgctl`.
  - Library: `#lbcol`, a column 880 px wide.
  - Live mode: the screen header, `#lvstg` at `zoom: 1.4`, and the keys, 760 px wide.
- **What opens over it**: a window (`<mt-window heading="…">`, 0.9.2) for the Menu, the sheets and
  the editors, holding the same components as the mobile screen it replaces; dialogs (0.6.5),
  snackbars (0.6.2) at the foot in the middle, just above the bar of controls where there is one, and
  help cards (0.6.1).

A shared component placed where the mobile view placed it differently gets the change in its
`style` attribute, which is added to its own: the search field, for one, is drawn absolutely
positioned on mobile and in the flow on the web. The components themselves do not change.

## Components of the web only

In [`components/`](components/), numbered in views.md §0.3, §0.9 and §0.0:

- `0.3.5-BPM.strip.js`: the − 74 + of the bars, whose number is a field the keys type into. The
  mobile one, which is not, is in `../mobile/components/`.
- `0.9.1-Top.nav.js`: the top nav.
- `0.9.2-Window.js`: the window, with its title, ← back, an action and ×.
- `subcomponents/0.0.19-Close.button.js`: the × of the window.

## Rules of the web only

In [`rules/`](rules/), listed in views.md §16:

- `0.9.3-Responsive.js`: draws nothing: what makes a view fill the window, the bars in two rows
  when it is upright, and the beat display and the rhythm editor's grid fit to the space.

## Still to decide, in the web app's ADR

- How tickwave plays in the browser: settled by
  [ADR-0040](../../../adr/0040-web-app-lit-typescript-tickwave-in-audioworklet.md).
- Whether Library and Live mode should use the width differently, as a setlist panel beside the
  stage in Live mode.
- The preferences left out of the web, and the texts changed for it (About, Help, Key mapping),
  are listed in views.md §15.
