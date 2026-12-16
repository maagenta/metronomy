// 0.3.4 Tempo % buttons: <mt-tempo-percent-buttons percent="100"></mt-tempo-percent-buttons>
// While playing, five buttons take the place of the stats row; the active one
// is filled, with 10px corners, a 1px light on its top edge and a 1px shade on its bottom edge (UI-SPEC §2.2). A tap animates the tempo slider to the new tempo,
// which a static mockup cannot show.
//   percent  the active percentage (default 100).
//   values   the percentages, in order (default "50 75 85 95 100").
//   style    added to the row's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-tempo-percent-buttons{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-tempo-percent-buttons">${css}</style>`);

  customElements.define("mt-tempo-percent-buttons", class extends HTMLElement {
    static observedAttributes = ["percent", "values", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const percent = Number(this.getAttribute("percent") ?? 100);
      const values = (this.getAttribute("values") ?? "50 75 85 95 100").split(/[\s,]+/).filter(Boolean).map(Number);
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      const buttons = values.map(v => {
        const on = v === percent;
        return `
<button role="radio" aria-checked="${String(on)}" style="height: 52px; padding: 0; border: 0; background: ${on ? '#78bcd6' : 'transparent'}; border-radius: ${on ? '10px' : '0'}; box-shadow: ${on ? 'inset 0 1px 0 rgba(255,255,255,.4), inset 0 -1px 0 rgba(0,0,0,.15)' : 'none'}; color: ${on ? '#282725' : '#e6e6e6'}; font-size: 15px">${v}%</button>`;
      }).join("");
      this.innerHTML = `<div id='ahugx' role="radiogroup" aria-label="Tempo percentage" style="display: grid; grid-template-columns: repeat(${values.length}, 1fr); margin: 10px 12px 0 24px; border-top: 1px solid #444442; border-bottom: 1px solid #444442; flex-shrink: 0${more}">${buttons}
</div>`;
    }
  });
})();
