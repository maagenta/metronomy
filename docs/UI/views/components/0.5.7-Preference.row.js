// 0.5.7 Preference row: <mt-preference-row label="Sound set" detail="Woodblock" value="Woodblock"></mt-preference-row>
// A row of Preferences: a title, an optional subtitle, and on the right a value,
// a switch or › (UI-SPEC §9). Give it one of value, switch or link, or none of them
// for a title over other controls, as in a sheet.
//   label   the title.
//   detail  the subtitle, if any.
//   value   the current value, in blue.
//   switch  on | off: a switch (0.0.8) instead of a value.
//   link    a › (0.0.3) instead of a value: the row opens a screen.
//   icon    gap: an icon before the title, in blue: two blocks with a space between them, for the
//           pause between items of the setlist sheet (4.5.6). None by default.
//   style   added to the row's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-preference-row{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-preference-row">${css}</style>`);

  customElements.define("mt-preference-row", class extends HTMLElement {
    static observedAttributes = ["label", "detail", "value", "switch", "link", "icon", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const more = this.getAttribute("style") ? ";" + this.getAttribute("style") : "";
      const detail = this.hasAttribute("detail") ? `<div style="margin-top:4px;font-size:14px;color:#9a9a9a">${this.getAttribute("detail")}</div>` : "";
      const end = this.hasAttribute("switch") ? mt.switch({ on: this.getAttribute("switch") === "on" })
        : this.hasAttribute("link") ? mt.chevron
        : `<span style="flex-shrink:0;font-size:15px;color:#6bb7d9">${this.getAttribute("value") ?? ""}</span>`;
      const icon = this.getAttribute("icon") === "gap"
        ? `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#6bb7d9" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0"><rect x="2.5" y="6" width="5" height="12" rx="1.5"></rect><rect x="16.5" y="6" width="5" height="12" rx="1.5"></rect><path d="M10.5 12h3" stroke-dasharray="0.1 3"></path></svg>`
        : "";
      this.innerHTML = `<div style="display:flex;align-items:center;gap:12px;min-height:60px;padding:8px 20px;box-sizing:border-box${more}">${icon}<div style="flex:1;min-width:0"><div style="font-size:18px;color:#f2f2f2">${this.getAttribute("label") ?? ""}</div>${detail}</div>${end}</div>`;
    }
  });
})();
