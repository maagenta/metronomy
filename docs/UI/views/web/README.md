# Web views

The views of the web app in a wide browser window, used with a mouse and the keyboard. None is
drawn yet.

- **Artboard**: 1440 × 900, dark theme. A starting value, to be settled with the web app's ADR.
- **Narrow windows**: the web app in a narrow window, as on a phone's browser, shows the mobile
  views in [`../mobile/`](../mobile/). These files are for the wide window only.
- **Names**: a view keeps the ID and file name it has in `mobile/`: `1-Main.html` here is view 1,
  the Metronome tab, drawn for the web. A view only the web has gets a row of its own in the tree
  of [views.md](../views.md), with — in the mobile mark.
- **Marks**: once a file is drawn, its row in the tree of views.md changes its second mark from ·
  to ✓, and `python3 docs/UI/views/shared/assets/build-index.py` adds it to the index.
- **Components**: a page loads the shared ones as a mobile page does:

  ```html
  <script src="../shared/components/components.js"></script>
  ```

  A component the web draws differently, as the bottom sheet may become a dialog, gets its own
  file in `web/components/`, with the same row and name ([views.md](../views.md), *Platforms and
  folders*).

## Still to decide, in the web app's ADR

- Which views the web has no use for. Marked — for now: 1.8 vibration only, 4.1.3 and 4.2.3 swipe
  to delete, 7.1 the Android notification.
- The navigation of a wide window: whether the bottom bar becomes a side bar or a top bar.
- How tickwave plays in the browser.
