// 0.8.6 Palette: <mt-palette selected="red"></mt-palette>
// The seven named colours (0.0.18) as a grid of swatches with their names, the chosen one ringed in
// white with a ✓: the content of the palette dialog (5.2.4.1). A tap chooses a colour and closes the
// dialog. Two sounds may share a colour.
//   selected  the chosen colour.
//   style     added to the grid's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-palette{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-palette">${css}</style>`);

  customElements.define("mt-palette", class extends HTMLElement {
    static observedAttributes = ["selected", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const selected = this.getAttribute("selected");
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      this.innerHTML = `<div role="radiogroup" aria-label="Colour" style="display: grid; grid-template-columns: repeat(4, 1fr); row-gap: 14px; margin: 0 -8px${more}">${Object.entries(mt.colours).map(([key, c]) => {
        const on = key === selected;
        const check = on ? `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#1c1b1a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="position: absolute; inset: 0; margin: auto"><path d="M5 12.5l4.5 4.5L19 7.5"></path></svg>` : "";
        return `<div role="radio" aria-checked="${on}" aria-label="${c.name}" style="display: flex; flex-direction: column; align-items: center; gap: 6px; min-height: 48px">
<span style="position: relative; display: block; width: 44px; height: 44px; box-sizing: border-box; border-radius: 50%; background: ${c.hex}; ${on ? "box-shadow: 0 0 0 3px #2f2e2c, 0 0 0 5px #f2f2f2" : "border: 2px solid rgba(255,255,255,.2)"}">${check}</span>
<span style="font-size: 13px; color: ${on ? "#f2f2f2" : "#bdbdbd"}">${c.name}</span></div>`;
      }).join("")}</div>`;
    }
  });
})();
