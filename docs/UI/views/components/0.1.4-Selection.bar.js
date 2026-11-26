// 0.1.4 Selection bar: <mt-selection-bar count="2"></mt-selection-bar>
// The top of a Library list while rows are being selected (4.1.2, 4.2.2), in place of the top tabs:
// × to leave the selection, how many rows are selected, Select all and Delete (UI-SPEC §5).
// A long-press on a row starts the selection with that row; leaving it unticks every row.
//   count  how many rows are selected.
//   style  added to the bar's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-selection-bar{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-selection-bar">${css}</style>`);

  const close = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"></path></svg>`;
  const all = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"></rect><path d="M7.5 12.5l3 3 6-7"></path></svg>`;
  const trash = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v6M14 11v6"></path></svg>`;

  customElements.define("mt-selection-bar", class extends HTMLElement {
    static observedAttributes = ["count", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const count = Number(this.getAttribute("count") ?? 0);
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      this.innerHTML = `<div role="toolbar" aria-label="Selection" style="position: absolute; left: 0; top: 0; width: 390px; height: 56px; box-sizing: border-box; display: flex; align-items: center; gap: 4px; padding: 0 4px; background: #33322f; border-bottom: 1px solid #45433f; z-index: 2${more}">
${mt.iconButton({ label: "Leave the selection", icon: close, style: "flex-shrink: 0; color: #f2f2f2" })}
<div aria-live="polite" style="flex: 1; min-width: 0; font-size: 20px; font-weight: 500">${count} selected</div>
${mt.iconButton({ label: "Select all", icon: all, style: "flex-shrink: 0; color: #f2f2f2" })}
${mt.iconButton({ label: `Delete ${count}`, icon: trash, style: `flex-shrink: 0; color: ${count ? "#f2f2f2" : "#5f5d59"}` })}
</div>`;
    }
  });
})();
