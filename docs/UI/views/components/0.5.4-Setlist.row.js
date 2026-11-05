// 0.5.4 Setlist row: <mt-setlist-row name="With the band"></mt-setlist-row>
// A row of the Setlists list: the name and ⋮ (0.0.4; UI-SPEC §5). Every second row of
// the list is a shade darker, as drawn.
//   name   the setlist's name.
//   style  added to the row's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-setlist-row{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-setlist-row">${css}</style>`);

  customElements.define("mt-setlist-row", class extends HTMLElement {
    static observedAttributes = ["name", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const index = [...this.parentNode.children].filter(e => e.localName === this.localName).indexOf(this);
      const shade = index % 2 === 1 ? "; background: #2f2e2c" : "";
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      this.innerHTML = `<div style="display: flex; align-items: center; height: 64px; padding: 0 8px 0 18px${shade}${more}">
<div style="flex: 1; min-width: 0; font-size: 20px; color: #f2f2f2">${this.getAttribute("name") ?? ""}</div>
${mt.moreButton}
</div>`;
    }
  });
})();
