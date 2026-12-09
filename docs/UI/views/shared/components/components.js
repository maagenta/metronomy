// Loads every shared component, the ones both the mobile and the web views draw, and the rules both
// use (../rules/, views.md §16). A view does not load this file itself but its platform's loader,
// which loads this one first and then its own files: mobile/components/components.js or
// web-tablet/components/components.js.
// document.write() adds one <script src> per file right after this one, so every
// component is defined before the browser reads the body. That works when the
// page is opened straight from disk (file://): no fetch() and no ES modules.
// Each component imports the subcomponents itself (subcomponents/subcomponents.js,
// views.md §0.0), so this list has only the components and the shared rules.
// A new shared component or rule gets its line here, a component in the order of the map in
// views.md.
(() => {
  const files = [
    // A rule, not a component: the order a screen reader and Tab follow (ADR-0053).
    "../rules/reading.order.js",
    "0.1.2-Top.tabs.js",
    "0.1.3-Screen.header.js",
    "0.1.4-Selection.bar.js",
    "0.1.5-Pager.js",
    "0.2.1-Counters.row.js",
    "0.2.2-Beat.lights.js",
    "0.2.3-Animation.track.js",
    "0.2.4-Mini.grid.js",
    "0.2.5-Rhythm.grid.js",
    "0.2.6-Now.playing.js",
    "0.3.1-BPM.readout.js",
    "0.3.2-Tempo.slider.js",
    "0.3.3-Tempo.marking.js",
    "0.3.4-Tempo.percent.buttons.js",
    "0.4.1-Collapse.chevron.js",
    "0.4.2-Stats.row.js",
    "0.4.3-Transport.row.js",
    "0.4.4-Action.row.js",
    "0.4.5-Editor.transport.js",
    "0.4.6-Mixer.button.js",
    "0.4.7-Live.transport.js",
    "0.4.8-Editor.reset.js",
    "0.4.9-Full.screen.button.js",
    "0.4.10-Editor.close.js",
    "0.5.1-Search.field.js",
    "0.5.2-Group.header.js",
    "0.5.3-Preset.row.js",
    "0.5.4-Setlist.row.js",
    "0.5.5-Add.button.js",
    "0.5.6-Link.row.js",
    "0.5.7-Preference.row.js",
    "0.5.8-Item.row.js",
    "0.5.9-Row.menu.js",
    "0.5.10-Empty.state.js",
    "0.5.11-Main.switch.js",
    "0.6.1-Help.tip.js",
    "0.6.2-Snackbar.js",
    "0.6.4-Screen.flash.js",
    "0.6.5-Dialog.js",
    "0.6.6-Progress.bar.js",
    "0.7.2-Length.row.js",
    "0.7.3-Fields.row.js",
    "0.7.4-Choice.row.js",
    "0.7.5-Check.row.js",
    "0.7.6-Percent.slider.js",
    "0.7.7-Fader.row.js",
    "0.7.8-Dropdown.row.js",
    "0.8.1-Text.field.js",
    "0.8.2-Radio.list.js",
    "0.8.3-Slider.field.js",
    "0.8.4-Latency.control.js",
    "0.8.5-Colour.row.js",
    "0.8.6-Palette.js",
    "0.8.7-Input.row.js",
  ];
  const base = document.currentScript.src;
  for (const file of files) {
    document.write(`<script src="${new URL(file, base).href}"><\/script>`);
  }
})();
