// 0.5.11 Main switch: <mt-main-switch label="Use MIDI" switch="on"></mt-main-switch>
// The switch at the top of a screen that turns the whole feature on or off, as in Android's
// settings: a wide rounded bar, tinted blue while on (MIDI, 5.2.7). Off, what is under it is greyed
// out by the view.
//   label   what it turns on.
//   switch  on | off (default off).
//   style   added to the bar's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-main-switch{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-main-switch">${css}</style>`);

  customElements.define("mt-main-switch", class extends HTMLElement {
    static observedAttributes = ["label", "switch", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const on = this.getAttribute("switch") === "on";
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      this.innerHTML = `<div role="switch" aria-checked="${on}" style="flex-shrink: 0; display: flex; align-items: center; margin: 4px 16px 8px; padding: 16px 20px; border-radius: 24px; background: ${on ? "#3d4a52" : "#3a3936"}${more}"><span style="flex: 1; font-size: 18px">${this.getAttribute("label") ?? ""}</span>${mt.switch({ on })}</div>`;
    }
  });
})();
