// Loads every component a mobile view draws, and its rules. It is the only script a mobile view
// needs, in its <head>:
//   <script src="components/components.js"></script>
// First the shared components (../../shared/components/components.js), then the ones only the
// mobile views draw, which are in this folder, and the mobile rules, in ../rules/ (views.md,
// Platforms and folders, and §16).
// document.write() adds one <script src> per file right after this one, in this order, and each
// loader does the same with its own files, so everything is defined before the browser reads the
// body. That works when the page is opened straight from disk (file://).
// A new mobile-only component or rule gets its line here, a component in the order of the map in
// views.md.
(() => {
  const files = [
    "../../shared/components/components.js",
    "0.1.1-Bottom.bar.js",
    "0.2.7-Display.area.js",
    "../rules/0.2.8-Short.screen.js",
    "../rules/wide.window.js",
    "0.3.5-BPM.strip.js",
    "0.7.1-Bottom.sheet.js",
  ];
  const base = document.currentScript.src;
  for (const file of files) {
    document.write(`<script src="${new URL(file, base).href}"><\/script>`);
  }
})();
