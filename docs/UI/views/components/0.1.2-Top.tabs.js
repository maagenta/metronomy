// 0.1.2 Top tabs: <mt-top-tabs tabs="Presets, Setlists" selected="Presets"></mt-top-tabs>
// The tabs across the top of Library and Menu.
//   tabs      the tab names, separated by commas.
//   selected  the tab drawn as selected, underlined in blue (default: the first).
//   style     added to the tab row's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-top-tabs{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-top-tabs">${css}</style>`);

  customElements.define("mt-top-tabs", class extends HTMLElement {
    static observedAttributes = ["tabs", "selected", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const tabs = (this.getAttribute("tabs") ?? "").split(",").map(t => t.trim()).filter(Boolean);
      const selected = this.getAttribute("selected") ?? tabs[0];
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      const buttons = tabs.map(t => t === selected
        ? `<button role="tab" aria-selected="true" style="position: relative; background: none; border: 0; color: #f2f2f2; font-size: 17px; font-weight: 500">${t}<span style="position: absolute; left: 0; right: 0; bottom: -1px; height: 3px; background: #6bb7d9"></span></button>`
        : `<button role="tab" aria-selected="false" style="background: none; border: 0; color: #bdbdbd; font-size: 17px; font-weight: 500">${t}</button>`).join("\n");
      this.innerHTML = `<div id='lbtab' role="tablist" style="position: absolute; left: 0; top: 0; width: 390px; height: 56px; display: grid; grid-template-columns: ${tabs.map(() => "1fr").join(" ")}; border-bottom: 1px solid #45433f${more}">
${buttons}
</div>`;
    }
  });
})();
