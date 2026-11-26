// 0.6.2 Snackbar: <mt-snackbar message="Pattern reset" action="Undo"></mt-snackbar>
// A short message with one action, over the foot of the view, above the bottom bar (UI-SPEC §5, §8).
// It sits in the view's outer box, which needs position: relative. It goes away by itself after a few
// seconds, and a new one replaces it. What it offers: Undo after a Reset (1.12, 2.1.1, 3.3), after a
// swipe or a delete (4.1.3), after a deleted sound (5.2.13).
//   message  what happened, on one line.
//   action   the word on the right, in blue (default none).
//   style    added to the snackbar's own style, e.g. style="bottom: 16px" where there is no bottom bar.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-snackbar{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-snackbar">${css}</style>`);

  customElements.define("mt-snackbar", class extends HTMLElement {
    static observedAttributes = ["message", "action", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const action = this.getAttribute("action");
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      this.innerHTML = `<div role="status" style="position: absolute; left: 8px; right: 8px; bottom: 92px; z-index: 5; min-height: 48px; box-sizing: border-box; display: flex; align-items: center; gap: 8px; padding: 0 4px 0 16px; border-radius: 6px; background: #e6e3de; color: #1c1b1a; box-shadow: 0 4px 12px rgba(0,0,0,.45)${more}">
<span style="flex: 1; min-width: 0; font-size: 15px">${this.getAttribute("message") ?? ""}</span>
${action ? `<button style="flex-shrink: 0; min-width: 48px; height: 48px; padding: 0 12px; background: none; border: 0; font-size: 15px; font-weight: 600; color: #1d6f96">${action}</button>` : ""}
</div>`;
    }
  });
})();
