// 0.4.6 Mixer button: <mt-mixer-button></mt-mixer-button>
// The Mixer button of the rhythm editor (views.md 2.1), at the top right; move it with style: beside
// Reset (0.4.8) in the Pattern tab's editor, style="right: auto; left: 72px", with × (0.4.10) at the
// right. A tap opens the Volume & mixer sheet (3.3) over the editor, as Volume in the action row does (N8).
//   style  added to the button's own style, e.g. style="right: 6px".

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-mixer-button{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-mixer-button">${css}</style>`);

  customElements.define("mt-mixer-button", class extends HTMLElement {
    static observedAttributes = ["style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      this.innerHTML = `<button id='mixbt' aria-label="Mixer" style="position: absolute; top: 16px; right: 16px; width: 48px; height: 48px; padding: 0; background: none; border: 0; color: #9a9a9a; display: flex; align-items: center; justify-content: center${more}"><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 3v18M12 3v18M18 3v18"></path><rect x="4" y="7" width="4" height="4" fill="#282725"></rect><rect x="10" y="14" width="4" height="4" fill="#282725"></rect><rect x="16" y="9" width="4" height="4" fill="#282725"></rect></svg></button>`;
    }
  });
})();
