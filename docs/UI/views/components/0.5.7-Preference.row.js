// 0.5.7 Preference row: <mt-preference-row label="Sound set" detail="Woodblock" value="Woodblock"></mt-preference-row>
// A row of Preferences: a title, an optional subtitle, and on the right a value,
// a switch or › (UI-SPEC §9). Give it one of value, switch or link, or none of them
// for a title over other controls, as in a sheet.
//   label   the title.
//   detail  the subtitle, if any.
//   value   the current value, in blue.
//   switch  on | off: a switch (0.0.8) instead of a value.
//   link    a › (0.0.3) instead of a value: the row opens a screen.
//   style   added to the row's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-preference-row{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-preference-row">${css}</style>`);

  customElements.define("mt-preference-row", class extends HTMLElement {
    static observedAttributes = ["label", "detail", "value", "switch", "link", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const more = this.getAttribute("style") ? ";" + this.getAttribute("style") : "";
      const detail = this.hasAttribute("detail") ? `<div style="margin-top:4px;font-size:14px;color:#9a9a9a">${this.getAttribute("detail")}</div>` : "";
      const end = this.hasAttribute("switch") ? mt.switch({ on: this.getAttribute("switch") === "on" })
        : this.hasAttribute("link") ? mt.chevron
        : `<span style="flex-shrink:0;font-size:15px;color:#6bb7d9">${this.getAttribute("value") ?? ""}</span>`;
      this.innerHTML = `<div style="display:flex;align-items:center;gap:12px;min-height:60px;padding:8px 20px;box-sizing:border-box${more}"><div style="flex:1;min-width:0"><div style="font-size:18px;color:#f2f2f2">${this.getAttribute("label") ?? ""}</div>${detail}</div>${end}</div>`;
    }
  });
})();
