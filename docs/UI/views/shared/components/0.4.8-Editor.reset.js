// 0.4.8 Editor reset: <mt-editor-reset></mt-editor-reset>
// Reset at the top left of the rhythm editor (views.md 2.1), with Mixer (0.4.6) beside it:
// the action row's Reset icon. A tap returns the grid to the standard pattern at once,
// with Undo in a snackbar (2.1.1), as the action row's Reset does (N8).
//   style  added to the button's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-editor-reset{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-editor-reset">${css}</style>`);

  customElements.define("mt-editor-reset", class extends HTMLElement {
    static observedAttributes = ["style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      this.innerHTML = `<button id='rstbt' aria-label="Reset" style="position: absolute; top: 16px; left: 16px; width: 48px; height: 48px; padding: 0; background: none; border: 0; color: #9a9a9a; display: flex; align-items: center; justify-content: center${more}"><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7"></path><path d="M3 4v5h5"></path></svg></button>`;
    }
  });
})();
