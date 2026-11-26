// 0.7.5 Check row: <mt-check-row label="Random bars" on percent="20"></mt-check-row>
// A checkbox (0.0.14) with its name and, on the right, the percentage it mutes.
//   label    the name.
//   on       ticked.
//   percent  the percentage, if it has one.
//   style    added to the row's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-check-row{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-check-row">${css}</style>`);

  customElements.define("mt-check-row", class extends HTMLElement {
    static observedAttributes = ["label", "on", "percent", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const on = this.hasAttribute("on");
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      const percent = this.hasAttribute("percent") ? `<span style="flex-shrink: 0; font-size: 14px; color: #9a9a9a">Up to <span style="font-size: 18px; color: #6bb7d9">${this.getAttribute("percent")}%</span> of time</span>` : "";
      this.innerHTML = `<div role="checkbox" aria-checked="${on}" style="display: flex; align-items: center; gap: 12px; min-height: 48px; padding: 0 20px; box-sizing: border-box${more}">${mt.checkbox({ on })}<span style="flex: 1; min-width: 0; font-size: 17px; color: #f2f2f2">${this.getAttribute("label") ?? ""}</span>${percent}</div>`;
    }
  });
})();
