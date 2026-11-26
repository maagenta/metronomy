// 0.5.4 Setlist row: <mt-setlist-row name="With the band"></mt-setlist-row>
// A row of the Setlists list: the name and ⋮ (0.0.4; UI-SPEC §5). Every second row of
// the list is a shade darker, as drawn.
//   name    the setlist's name.
//   detail  a grey line under the name: how many presets it holds, in Export (5.1.1).
//   select  on | off: a checkbox (0.0.14) before the name in place of ⋮, for choosing rows
//           (Export, 5.1.1). The row's own tap ticks it; a ticked row is a shade lighter.
//   style   added to the row's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-setlist-row{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-setlist-row">${css}</style>`);

  customElements.define("mt-setlist-row", class extends HTMLElement {
    static observedAttributes = ["name", "detail", "select", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const index = [...this.parentNode.children].filter(e => e.localName === this.localName).indexOf(this);
      const select = this.getAttribute("select");
      const detail = this.getAttribute("detail");
      const shade = select === "on" ? "; background: #33322f" : index % 2 === 1 && !select ? "; background: #2f2e2c" : "";
      const box = select ? `<span role="checkbox" aria-checked="${select === "on"}" aria-label="Select ${this.getAttribute("name") ?? ""}" style="display: flex; width: 48px; height: 48px; align-items: center; justify-content: center; margin: 0 8px 0 -12px; flex-shrink: 0">${mt.checkbox({ on: select === "on" })}</span>` : "";
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      this.innerHTML = `<div style="display: flex; align-items: center; min-height: 64px; padding: ${detail ? "10px" : "0"} ${select ? "20px" : "8px"} ${detail ? "10px" : "0"} ${select ? "20px" : "18px"}; box-sizing: border-box${shade}${more}">
${box}<div style="flex: 1; min-width: 0"><div style="font-size: 20px; color: #f2f2f2">${this.getAttribute("name") ?? ""}</div>${detail ? `<div style="margin-top: 6px; font-size: 16px; color: #bdbdbd">${detail}</div>` : ""}</div>
${select ? "" : mt.moreButton}
</div>`;
    }
  });
})();
