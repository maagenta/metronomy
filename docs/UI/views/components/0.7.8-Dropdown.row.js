// 0.7.8 Dropdown row: <mt-dropdown-row label="Pulse, beats per bar" options="1, 2, 3, 4" value="4"></mt-dropdown-row>
// A name on the left and, on the right, a dropdown (0.0.16) with the chosen value. A tap
// opens its options as a grid; choosing one closes it. A grid that would cross an edge of the
// screen shrinks to fit and scrolls inside, horizontally and vertically as needed.
//   label    the name, read by screen readers, and the name shown on the left.
//   options  the options, separated by commas.
//   value    the chosen option (default the first).
//   style    added to the row's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-dropdown-row{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-dropdown-row">${css}</style>`);

  customElements.define("mt-dropdown-row", class extends HTMLElement {
    static observedAttributes = ["label", "options", "value", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const label = this.getAttribute("label") ?? "";
      const options = (this.getAttribute("options") ?? "").split(",").map(o => o.trim()).filter(Boolean);
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      this.innerHTML = `<div style="display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 0 20px 12px${more}"><span style="font-size: 16px">${label}</span>${mt.dropdown({ label, options, selected: this.getAttribute("value") ?? options[0] })}</div>`;
    }
  });
})();
