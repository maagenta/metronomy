// 0.5.9 Row menu: <mt-row-menu items="Rename, Copy to Custom, Delete" top="300"></mt-row-menu>
// The menu that the ⋮ of a row opens (0.0.4), just under it at the right of the view: one line per
// action. A tap on an action does it and closes the menu; a tap anywhere else closes it with nothing
// done. It sits in the view's outer box, which needs position: relative. First drawn for the user's
// own sound sets (5.2.1); later the rows of Library (4.1.1, 4.2.1).
//   items  the actions, in order, separated by commas.
//   top    how far from the top of the view the menu starts, in px: under the ⋮ that opened it.
//   style  added to the menu's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-row-menu{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-row-menu">${css}</style>`);

  customElements.define("mt-row-menu", class extends HTMLElement {
    static observedAttributes = ["items", "top", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const items = (this.getAttribute("items") ?? "").split(",").map(i => i.trim()).filter(Boolean);
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      this.innerHTML = `<div role="menu" style="position: absolute; right: 12px; top: ${this.getAttribute("top") ?? 0}px; z-index: 10; min-width: 200px; padding: 8px 0; border-radius: 6px; background: #3a3936; box-shadow: 0 6px 16px rgba(0,0,0,.5)${more}">${items.map(i => `
<button role="menuitem" style="display: block; width: 100%; height: 48px; padding: 0 20px; background: none; border: 0; text-align: left; font-size: 16px; color: #f2f2f2">${i}</button>`).join("")}
</div>`;
    }
  });
})();
