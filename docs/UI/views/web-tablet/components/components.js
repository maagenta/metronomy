// Loads every component a web view draws, and its rules. It is the only script a web view needs,
// in its <head>:
//   <script src="components/components.js"></script>
// First the shared components (../../shared/components/components.js), which bring the shared
// subcomponents with them; then the web's own subcomponents (subcomponents/subcomponents.js),
// which join them on mt; then the components only the web views draw, which are in this folder,
// and the web's rules, in ../rules/ (views.md, Platforms and folders, and §16).
// document.write() adds one <script src> per file right after this one, in this order, and each
// loader does the same with its own files, so everything is defined before the browser reads the
// body. That works when the page is opened straight from disk (file://).
// A new web-only component or rule gets its line here, a component in the order of the map in
// views.md.
(() => {
  const files = [
    "../../shared/components/components.js",
    "subcomponents/subcomponents.js",
    "0.3.5-BPM.strip.js",
    "0.9.1-Top.nav.js",
    "0.9.2-Window.js",
    "../rules/0.9.3-Responsive.js",
  ];
  const base = document.currentScript.src;
  for (const file of files) {
    document.write(`<script src="${new URL(file, base).href}"><\/script>`);
  }
})();
