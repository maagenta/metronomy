// 0.4.9 Full-screen button: <mt-full-screen-button></mt-full-screen-button>
// The button at the top right of the Metronome and Pattern tabs that shows the beat display alone,
// full screen: the lights in the Metronome tab, the mini-grid in the Pattern tab (views.md 1.15,
// 2.4). In full screen the same button, in the same place, shows the way out, with its own icon
// and label; Back on the phone and Esc in the browser leave it too.
// It is placed absolutely, so the view that holds it is `position: relative`; each platform puts
// it in its own corner with `style`: 12 px from the top and the right on the phone, under the top
// nav on the web.
//   exit   the button that leaves full screen.
//   style  added to the button's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-full-screen-button{display:contents !important}
mt-full-screen-button #fulbt:hover{color:#f2f2f2 !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-full-screen-button">${css}</style>`);

  // Four corners pointing out, to enter; pointing in, to leave.
  const ENTER = "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5";
  const EXIT = "M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5";

  customElements.define("mt-full-screen-button", class extends HTMLElement {
    static observedAttributes = ["exit", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const exit = this.hasAttribute("exit");
      const label = exit ? "Exit full screen" : "Full screen";
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      const icon = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${exit ? EXIT : ENTER}"></path></svg>`;
      this.innerHTML = mt.iconButton({ label, icon, style: `position: absolute; top: 12px; right: 12px; z-index: 3; padding: 0; border-radius: 50%; display: flex; align-items: center; justify-content: center${more}` })
        .replace("<button ", `<button id='fulbt' title="${label}" `);
    }
  });
})();
