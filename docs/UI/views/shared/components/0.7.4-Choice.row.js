// 0.7.4 Choice row: <mt-choice-row label="Shape" options="Up, Down, Up then down" selected="Up"></mt-choice-row>
// Options across the sheet (0.0.13), under the row that names them.
//   label     what is being chosen, read by screen readers.
//   options   the options, separated by commas.
//   selected  the chosen option (default the first).
//   name      its name, beside the options, for a row with no title above it.
//   off       draws nothing: the switch above it is off.
//   style     added to the row's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-choice-row{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-choice-row">${css}</style>`);

  customElements.define("mt-choice-row", class extends HTMLElement {
    static observedAttributes = ["label", "options", "selected", "name", "off", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      if (this.hasAttribute("off")) { this.innerHTML = ""; return; }
      const options = (this.getAttribute("options") ?? "").split(",").map(o => o.trim()).filter(Boolean);
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      const name = this.hasAttribute("name") ? `<span aria-hidden="true" style="flex-shrink: 0; font-size: 14px; color: #9a9a9a">${this.getAttribute("name")}</span>` : "";
      this.innerHTML = `<div style="display: flex; align-items: center; gap: 12px; padding: 0 20px 12px${more}">${name}${mt.segmentedButtons({ label: this.getAttribute("label") ?? "", options, selected: this.getAttribute("selected") ?? options[0], style: "flex: 1; min-width: 0" })}</div>`;
    }
  });
})();
