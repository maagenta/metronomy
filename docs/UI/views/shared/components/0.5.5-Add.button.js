// 0.5.5 Add button: <mt-add-button label="Add setlist"></mt-add-button>
// The round + button at the bottom right of a list, above the bottom bar.
//   label  what it adds, read by screen readers (default "Add").
//   style  added to the button's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-add-button{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-add-button">${css}</style>`);

  customElements.define("mt-add-button", class extends HTMLElement {
    static observedAttributes = ["label", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      this.innerHTML = `<button id='lbfab' aria-label="${this.getAttribute("label") ?? "Add"}" style="position: absolute; right: 16px; top: 688px; width: 56px; height: 56px; padding: 0; border: 0; border-radius: 16px; background: #6bb7d9; color: #1c1b1a; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 10px rgba(0,0,0,.4); z-index: 3${more}"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"></path></svg></button>`;
    }
  });
})();
