// 0.8.5 Colour row: <mt-colour-row label="Accent" colour="orange"></mt-colour-row>
// A row of Sound colours (5.2.4): what the colour is for, and at the right the chosen colour as a
// swatch (0.0.18) with its name. A tap opens the palette (5.2.4.1).
//   label   which sound: Accent, Beat or Subdivision.
//   colour  red | orange | yellow | green | blue | purple | white.
//   style   added to the row's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-colour-row{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-colour-row">${css}</style>`);

  customElements.define("mt-colour-row", class extends HTMLElement {
    static observedAttributes = ["label", "colour", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const colour = this.getAttribute("colour") ?? "orange";
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      this.innerHTML = `<button style="display: flex; align-items: center; gap: 14px; width: 100%; min-height: 64px; padding: 8px 20px; box-sizing: border-box; background: none; border: 0; text-align: left; color: inherit${more}">
<span style="flex: 1; min-width: 0; font-size: 18px; color: #f2f2f2">${this.getAttribute("label") ?? ""}</span>
<span style="font-size: 15px; color: #bdbdbd">${mt.colours[colour].name}</span>${mt.swatch({ colour })}
</button>`;
    }
  });
})();
