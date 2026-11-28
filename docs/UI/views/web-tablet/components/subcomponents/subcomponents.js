// Loads the subcomponents only the web views draw (views.md §0.0). They join the shared ones on the
// same global object, mt, which the shared subcomponents.js has made by then: web-tablet/components/
// components.js loads the shared components first, and the first of them loads the shared
// subcomponents. So this file adds to mt and never replaces it.
// A new web-only subcomponent gets its line here, in the order of the map in views.md.
(() => {
  const files = [
    "0.0.19-Close.button.js",
  ];
  const base = document.currentScript.src;
  for (const file of files) {
    document.write(`<script src="${new URL(file, base).href}"><\/script>`);
  }
})();
