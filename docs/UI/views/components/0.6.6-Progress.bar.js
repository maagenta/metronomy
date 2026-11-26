// 0.6.6 Progress bar: <mt-progress-bar label="Importing" value="40"></mt-progress-bar>
// A thin blue bar that fills from left to right as work is done, over a grey track (UI-SPEC §10).
// It takes the width of its row.
//   label  what is in progress, read by screen readers.
//   value  how much is done, 0 to 100. Without it, the bar does not know: a short stretch of blue
//          slides along the track instead.
//   style  added to the bar's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-progress-bar{display:contents !important}
@keyframes mt-progress-slide{from{left:-35%}to{left:100%}}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-progress-bar">${css}</style>`);

  customElements.define("mt-progress-bar", class extends HTMLElement {
    static observedAttributes = ["label", "value", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const value = this.getAttribute("value");
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      const fill = value == null
        ? `<div style="position: absolute; top: 0; bottom: 0; width: 35%; border-radius: 2px; background: #6bb7d9; animation: mt-progress-slide 1.4s ease-in-out infinite"></div>`
        : `<div style="position: absolute; left: 0; top: 0; bottom: 0; width: ${Math.min(100, Math.max(0, Number(value)))}%; border-radius: 2px; background: #6bb7d9"></div>`;
      this.innerHTML = `<div role="progressbar" aria-label="${this.getAttribute("label") ?? ""}"${value == null ? "" : ` aria-valuemin="0" aria-valuemax="100" aria-valuenow="${value}"`} style="position: relative; height: 4px; border-radius: 2px; background: #4a4844; overflow: hidden${more}">${fill}</div>`;
    }
  });
})();
