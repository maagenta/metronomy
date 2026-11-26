// 0.5.2 Group header: <mt-group-header label="Sound"></mt-group-header>
// The blue Lobster (0.0.10) title over a group of rows, in Menu.
//   label  the group's name.
//   style  added to the header's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-group-header{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-group-header">${css}</style>`);

  customElements.define("mt-group-header", class extends HTMLElement {
    static observedAttributes = ["label", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const more = this.getAttribute("style") ? ";" + this.getAttribute("style") : "";
      this.innerHTML = `<div style="padding:20px 20px 6px;font-family:'Lobster',cursive;font-size:24px;color:#6bb7d9${more}">${this.getAttribute("label") ?? ""}</div>`;
    }
  });
})();
