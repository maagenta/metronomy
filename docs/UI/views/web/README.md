# Web views

The views of the web app in a wide browser window, used with a mouse and the keyboard: every view
of [`../mobile/`](../mobile/) but four: three a browser has no use for, 1.8 vibration only, 4.1.3
swipe to delete and 7.1 the Android notification, and 1.9 BPM entry, as the web types the tempo
in its field in the bar. How they differ from the mobile views, in
short, is in [views.md](../views.md) §15; each file's comment says it for its view.

- **Artboard**: 1440 × 900, dark theme. A starting value, to be settled with the web app's ADR.
- **Narrow windows**: the web app in a narrow window, as on a phone's browser, shows the mobile
  views. These files are for the wide window only.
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

Its outer box is the 1440 × 900 view, `#bmiyk`, with `position: relative`. In it:

- **The top nav** (`<mt-top-nav active="metronome">`, 0.9.1), in place of the bottom bar.
- **The content**, made of the shared components, laid out for the width:
  - Metronome and Pattern: `#stage`, the beat display at `zoom: 2.2`, and `#mnbar`, the bar of
    controls across the foot, laid out by the CSS in the page's head; the rhythm editor has its
    own bar, `#rgctl`.
  - Library: `#lbcol`, a column 880 px wide.
  - Live mode: the screen header, `#lvstg` at `zoom: 1.4`, and the keys, 760 px wide.
- **What opens over it**: a window (`<mt-window heading="…">`, 0.9.2) for the Menu, the sheets and
  the editors, holding the same components as the mobile screen it replaces; dialogs (0.6.5),
  snackbars (0.6.2) at the foot in the middle, and help cards (0.6.1).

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

## Still to decide, in the web app's ADR

- The artboard, and how the layout grows or shrinks with the window between the phone's width
  and 1440 px.
- How tickwave plays in the browser.
- Whether Library and Live mode should use the width differently, as a setlist panel beside the
  stage in Live mode.
- The preferences left out of the web, and the texts changed for it (About, Help, Key mapping),
  are listed in views.md §15.
