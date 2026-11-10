// 0.7.2 Length row: <mt-length-row label="Count-in length" value="1" units="Bars, Beats" unit="Bars"></mt-length-row>
// How long, under the switch row it belongs to: a number field (0.0.12) and the
// unit (0.0.13), in a sheet (UI-SPEC §4.2).
//   label    what the length is, read by screen readers.
//   value    the number, with any unit but Time (default 1).
//   units    the units to choose from, separated by commas.
//   unit     the chosen unit (default the first).
//   time     the time, with the unit Time (default 00:00).
//   off      draws nothing: the switch above it is off.
//   style    added to the row's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-length-row{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-length-row">${css}</style>`);

  customElements.define("mt-length-row", class extends HTMLElement {
    static observedAttributes = ["label", "value", "units", "unit", "time", "off", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      if (this.hasAttribute("off")) { this.innerHTML = ""; return; }
      const label = this.getAttribute("label") ?? "Length";
      const options = (this.getAttribute("units") ?? "").split(",").map(u => u.trim()).filter(Boolean);
      const unit = this.getAttribute("unit") ?? options[0];
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      const value = unit === "Time" ? this.getAttribute("time") ?? "00:00" : this.getAttribute("value") ?? 1;
      this.innerHTML = `<div style="display: flex; align-items: center; justify-content: space-between; padding: 0 20px 12px${more}">
${mt.numberField({ label: `${label}, ${unit.toLowerCase()}`, value })}
${mt.segmentedButtons({ label: `${label}, unit`, options, selected: unit, style: "width: 170px; flex-shrink: 0" })}
</div>`;
    }
  });
})();
