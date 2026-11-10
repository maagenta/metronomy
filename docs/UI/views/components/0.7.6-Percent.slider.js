// 0.7.6 Percent slider: <mt-percent-slider label="Random bars percentage" percent="20"></mt-percent-slider>
// A slider for the percentage that the check row above it (0.7.5) shows, from 0 to 100.
//   label    what the percentage is, read by screen readers.
//   percent  the value, 0 to 100.
//   style    added to the row's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-percent-slider{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-percent-slider">${css}</style>`);

  customElements.define("mt-percent-slider", class extends HTMLElement {
    static observedAttributes = ["label", "percent", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      this.innerHTML = `<div style="display: flex; padding: 0 20px${more}">${mt.slider({ label: this.getAttribute("label") ?? "", value: Number(this.getAttribute("percent") ?? 0), max: 100 })}</div>`;
    }
  });
})();
