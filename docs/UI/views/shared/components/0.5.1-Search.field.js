// 0.5.1 Search field: <mt-search-field label="Search presets"></mt-search-field>
// The rounded search field under the top tabs.
//   label        what the field searches, read by screen readers (default "Search").
//   placeholder  the grey text inside (default "Search").
//   value        what has been typed: the field then has a blue edge and × to clear it (4.1.6).
//   style        added to the field's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-search-field{display:contents !important}
mt-search-field input::placeholder{color:#9a9a9a;opacity:1}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-search-field">${css}</style>`);

  customElements.define("mt-search-field", class extends HTMLElement {
    static observedAttributes = ["label", "placeholder", "value", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const label = this.getAttribute("label") ?? "Search";
      const placeholder = this.getAttribute("placeholder") ?? "Search";
      const value = this.getAttribute("value");
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      const clear = value ? `<button aria-label="Clear the search" style="flex-shrink: 0; width: 36px; height: 36px; margin-right: -10px; padding: 0; background: none; border: 0; color: #cfcfcf; display: flex; align-items: center; justify-content: center"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"></path></svg></button>` : "";
      this.innerHTML = `<label id='lbsrc' style="position: absolute; left: 16px; top: 72px; width: calc(100% - 32px); height: 48px; box-sizing: border-box; border: ${value ? "2px solid #6bb7d9" : "1px solid #5a5853"}; border-radius: 24px; display: flex; align-items: center; gap: 10px; padding: 0 16px; color: #9a9a9a${more}">
<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"></circle><path d="M15.5 15.5L21 21"></path></svg>
<input type="search" placeholder="${placeholder}" value="${value ?? ""}" aria-label="${label}" style="flex: 1; min-width: 0; background: none; border: 0; outline: none; color: #f2f2f2; font: inherit; font-size: 16px">${clear}
</label>`;
    }
  });
})();
