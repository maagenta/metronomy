// 0.5.3 Preset row: <mt-preset-row name="Funk groove" bpm="96" beats-per-bar="4" mode="pattern"></mt-preset-row>
// A row of the Presets list: the name, the mode icon, "96 bpm, 4 beats per bar"
// and ⋮ (0.0.4; UI-SPEC §5). Rows are numbered lrow0, lrow1… in the order of the list.
//   name           the preset's name.
//   bpm            its tempo.
//   beats-per-bar  its beats per bar.
//   mode           metronome | pattern: the icon before the tempo (default metronome).
//   select         on | off: a checkbox (0.0.14) before the name in place of ⋮, for choosing rows
//                  (the preset chooser, 4.4.1). The row's own tap ticks it.
//   style          added to the row's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-preset-row{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-preset-row">${css}</style>`);

  const icons = {
    pattern: `<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-label="Pattern preset"><rect x="3" y="4" width="5" height="4"></rect><rect x="10" y="4" width="5" height="4"></rect><rect x="17" y="4" width="4" height="4" fill="none" stroke="currentColor"></rect><rect x="3" y="10" width="5" height="4" fill="none" stroke="currentColor"></rect><rect x="10" y="10" width="5" height="4"></rect><rect x="17" y="10" width="4" height="4"></rect><rect x="3" y="16" width="5" height="4"></rect><rect x="10" y="16" width="5" height="4" fill="none" stroke="currentColor"></rect><rect x="17" y="16" width="4" height="4"></rect></svg>`,
    metronome: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-label="Metronome preset"><path d="M9 3h6l4 18H5z"></path><path d="M12 16l5-11"></path></svg>`,
  };

  customElements.define("mt-preset-row", class extends HTMLElement {
    static observedAttributes = ["name", "bpm", "beats-per-bar", "mode", "select", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const index = [...this.parentNode.children].filter(e => e.localName === this.localName).indexOf(this);
      const beats = Number(this.getAttribute("beats-per-bar") ?? 4);
      const detail = `${this.getAttribute("bpm") ?? 74} bpm, ${beats} ${beats === 1 ? "beat" : "beats"} per bar`;
      const icon = icons[this.getAttribute("mode")] ?? icons.metronome;
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      const select = this.getAttribute("select");
      const box = select ? `<span role="checkbox" aria-checked="${select === "on"}" aria-label="Select ${this.getAttribute("name") ?? ""}" style="display: flex; width: 48px; height: 48px; align-items: center; justify-content: center; margin: 0 8px 0 -12px; flex-shrink: 0">${mt.checkbox({ on: select === "on" })}</span>` : "";
      this.innerHTML = `<div id='lrow${index}' style="display: flex; align-items: center; padding: 10px ${select ? "20px" : "8px"} 10px 20px${select === "on" ? "; background: #33322f" : ""}${more}">
${box}<div style="flex: 1; min-width: 0">
<div style="font-size: 20px; color: #f2f2f2">${this.getAttribute("name") ?? ""}</div>
<div style="display: flex; align-items: center; gap: 14px; margin-top: 6px; font-size: 16px; color: #bdbdbd"><span style="display: flex; color: #bdbdbd">${icon}</span>${detail}</div>
</div>
${select ? "" : mt.moreButton}
</div>`;
    }
  });
})();
