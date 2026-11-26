// 0.8.3 Slider field: <mt-slider-field label="Maximum BPM" value="300" min="300" max="900" unit="BPM"></mt-slider-field>
// The content of a slider dialog (5.2.9): the value large and in blue, a slider (0.0.15) under it
// and the lowest and highest value at its ends. The slider moves in steps (10 for Maximum BPM and
// Animation cutoff), and the value changes as it is dragged.
//   label      what the slider sets, read by screen readers.
//   value      the value the thumb sits on.
//   min, max   the ends of the slider.
//   unit       written after the value and the ends (BPM).
//   max-label  what the top of the slider reads instead of its number: Never for Animation cutoff.
//              At the top, the value reads the same.
//   note       a line of small grey text under the slider.
//   style      added to the field's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-slider-field{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-slider-field">${css}</style>`);

  customElements.define("mt-slider-field", class extends HTMLElement {
    static observedAttributes = ["label", "value", "min", "max", "unit", "max-label", "note", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const value = Number(this.getAttribute("value") ?? 0);
      const min = Number(this.getAttribute("min") ?? 0);
      const max = Number(this.getAttribute("max") ?? 100);
      const unit = this.getAttribute("unit") ? " " + this.getAttribute("unit") : "";
      const top = this.getAttribute("max-label");
      const shown = top && value >= max ? top : value + unit;
      const note = this.getAttribute("note");
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      this.innerHTML = `<div style="${more.slice(2)}">
<div aria-live="polite" style="text-align: center; font-size: 32px; font-weight: 500; color: #6bb7d9">${shown}</div>
<div style="display: flex; margin: 8px 0 0">${mt.slider({ label: this.getAttribute("label") ?? "", value, min, max })}</div>
<div style="display: flex; justify-content: space-between; margin-top: -4px; font-size: 13px; color: #9a9a9a"><span>${min}${unit}</span><span>${top ?? max + unit}</span></div>
${note ? `<div style="margin-top: 14px; font-size: 13px; line-height: 1.4; color: #9a9a9a">${note}</div>` : ""}
</div>`;
    }
  });
})();
