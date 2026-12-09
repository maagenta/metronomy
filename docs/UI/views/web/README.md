# Web views

The views only the web app in a browser has: the tablet apps, which draw the views of
[`../web-tablet/`](../web-tablet/) ([ADR-0042](../../../adr/0042-tablets-use-the-web-app-native-apps-for-phones.md)),
will not draw these, as a native app has the system's own surface in their place.

- `7.6.1-System-loading.html`: the loader while the web app starts. A native app has the system's
  splash screen (7.6).
- `7.8-System-media.controls.html`: the browser's media controls for the page's Media Session. A
  native app has its notification (7.1) or Live Activity (7.7).

They are drawn as the views of `../web-tablet/`, at 1440 × 900, and load the same script, from
there:

```html
<script src="../web-tablet/components/components.js"></script>
```

In the tree of [views.md](../views.md) they take the web's mark, the second one, with — in the
mobile mark; `../shared/assets/build-index.py` looks for a web view in `../web-tablet/` first and
then here. A view that the tablet apps will draw too goes in `../web-tablet/`.
