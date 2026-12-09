// 0.4.10 Editor close: <mt-editor-close></mt-editor-close>
// The × at the top right of the rhythm editor (views.md 2.1): it closes the editor and goes back to
// the Pattern tab, as the small ∧ over Play does. Mixer (0.4.6) and Reset (0.4.8) sit together at
// the left, so the editor reads the same on the phone and on the web: its tools at the left, the way
// out at the right, where a window has its ×. The rhythm editor of a preset (4.3.1.1) has none: its
// ← goes back.
//   style  added to the button's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-editor-close{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-editor-close">${css}</style>`);

  customElements.define("mt-editor-close", class extends HTMLElement {
    static observedAttributes = ["style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      this.innerHTML = `<button id='clsbt' aria-label="Close the rhythm editor" style="position: absolute; top: 16px; right: 16px; z-index: 3; width: 48px; height: 48px; padding: 0; background: none; border: 0; color: #9a9a9a; display: flex; align-items: center; justify-content: center${more}"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"></path></svg></button>`;
    }
  });
})();
