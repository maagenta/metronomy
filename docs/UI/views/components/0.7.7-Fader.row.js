// 0.7.7 Fader row: <mt-fader-row label="Accent" value="100" max="150"></mt-fader-row>
// A name on the left and a fader (0.0.15) on the right, filling the sheet. Used for the
// click types (accent, beat, subdivision) and for the master volume, and for the
// pattern voices (A, B, C) in Pattern mode: the same row, only the name changes.
//   label  the name, read by screen readers; tapping it plays that sound (UI-SPEC §4.2).
//   value  the level the fader sits on (default 100).
//   min    the lowest level (default 0).
//   max    the highest level (default 150).
//   color  the fader's colour: the sound's colour from the palette (default blue).
//   style  added to the row's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-fader-row{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-fader-row">${css}</style>`);

  customElements.define("mt-fader-row", class extends HTMLElement {
    static observedAttributes = ["label", "value", "min", "max", "color", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const label = this.getAttribute("label") ?? "";
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      this.innerHTML = `<div style="display: flex; align-items: center; gap: 12px; padding: 0 20px 12px${more}"><span style="width: 110px; flex-shrink: 0; font-size: 16px">${label}</span>${mt.slider({ label, value: Number(this.getAttribute("value") ?? 100), min: Number(this.getAttribute("min") ?? 0), max: Number(this.getAttribute("max") ?? 150), color: this.getAttribute("color") ?? "#6bb7d9" })}</div>`;
    }
  });
})();
