// Loads every subcomponent: the constants, functions and CSS that the components
// draw with (views.md §0.0). They go on one global object, mt: mt.playIcon,
// mt.stepButton({ label: "-1" }).
// Every component imports this file in its first line, whether it uses a
// subcomponent or not:
//   window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);
// The first component to run loads it, and the others find mt and skip it. As in
// components.js, document.write() adds one <script src> per file right after this
// one, so every subcomponent is in place before the browser reads the body, and
// the page still opens straight from disk (file://).
// The first component runs before the subcomponents have loaded, so a component
// uses mt only in render(), never at the top of its file.
// A new subcomponent gets its line here, in the order of the map in views.md.
(() => {
  window.mt = {};
  const files = [
    "0.0.1-Play.icon.js",
    "0.0.2-Stop.icon.js",
    "0.0.3-Chevron.js",
    "0.0.4-More.button.js",
    "0.0.5-Step.button.js",
    "0.0.6-Icon.button.js",
    "0.0.7-Play.button.js",
    "0.0.8-Switch.js",
    "0.0.9-Rubik.font.js",
    "0.0.10-Lobster.font.js",
    "0.0.11-Countdown.js",
    "0.0.12-Number.field.js",
    "0.0.13-Segmented.buttons.js",
    "0.0.14-Checkbox.js",
    "0.0.15-Slider.js",
    "0.0.16-Dropdown.js",
    "0.0.17-Pause.icon.js",
    "0.0.18-Colours.js",
  ];
  const base = document.currentScript.src;
  for (const file of files) {
    document.write(`<script src="${new URL(file, base).href}"><\/script>`);
  }
})();
