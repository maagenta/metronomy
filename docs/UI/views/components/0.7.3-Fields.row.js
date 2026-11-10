// 0.7.3 Fields row: <mt-fields-row fields="Start BPM: 60, End BPM: 120, Step BPM: 5"></mt-fields-row>
// Number fields (0.0.12) side by side in equal columns, each with its name above it.
//   fields  the fields as name: value, separated by commas.
//   inline  one row per field, its name on the left and its field on the right.
//   off     draws nothing: the choice above it does not show these fields.
//   style   added to the row's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-fields-row{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-fields-row">${css}</style>`);

  customElements.define("mt-fields-row", class extends HTMLElement {
    static observedAttributes = ["fields", "off", "inline", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      if (this.hasAttribute("off")) { this.innerHTML = ""; return; }
      const fields = (this.getAttribute("fields") ?? "").split(",").map(f => f.split(":").map(p => p.trim())).filter(f => f[0]);
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      if (this.hasAttribute("inline")) {
        // One row per field: the name on the left, the field on the right.
        this.innerHTML = fields.map(([name, value]) => `<div style="display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 0 20px 12px${more}"><span aria-hidden="true" style="font-size: 16px">${name}</span>${mt.numberField({ label: name, value })}</div>`).join("");
        return;
      }
      this.innerHTML = `<div style="display: grid; grid-template-columns: repeat(${fields.length}, 1fr); gap: 12px; padding: 0 20px 12px${more}">${fields.map(([name, value]) => `
<div><div aria-hidden="true" style="margin-bottom: 6px; font-size: 14px; color: #9a9a9a">${name}</div>${mt.numberField({ label: name, value, style: "width: 100%" })}</div>`).join("")}
</div>`;
    }
  });
})();
