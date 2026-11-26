// 0.1.1 Bottom bar: <mt-bottom-bar active="metronome"></mt-bottom-bar>
// The four tabs, Metronome · Pattern · Library · Menu (UI-SPEC §2.2).
//   active  metronome | pattern | library | menu: the tab drawn in blue.
//   style   added to the bar's own style. In a view laid out with
//           position: absolute, pass the position:
//           style="position: absolute; left: 0; top: 760px; width: 390px; z-index: 2"

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("../../shared/components/subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-bottom-bar{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-bottom-bar">${css}</style>`);

  customElements.define("mt-bottom-bar", class extends HTMLElement {
    static observedAttributes = ["active", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const active = this.getAttribute("active") ?? "metronome";
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      const color = tab => tab === active ? '#6bb7d9' : '#eee';
      const current = tab => tab === active ? ' aria-current="page"' : '';
      this.innerHTML = `<nav style="margin-top: auto; height: 84px; background: #232221; display: grid; grid-template-columns: repeat(4, 1fr); flex-shrink: 0${more}">
<a href="#"${current("metronome")} style="text-decoration: none; color: ${color("metronome")}; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; font-size: 13px"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M9 3h6l4 18H5z"></path><path d="M12 16l5-11"></path></svg>Metronome</a>
<a href="#"${current("pattern")} style="text-decoration: none; color: ${color("pattern")}; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; font-size: 13px"><svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="3" y="4" width="5" height="4"></rect><rect x="10" y="4" width="5" height="4"></rect><rect x="17" y="4" width="4" height="4" fill="none" stroke="currentColor"></rect><rect x="3" y="10" width="5" height="4" fill="none" stroke="currentColor"></rect><rect x="10" y="10" width="5" height="4"></rect><rect x="17" y="10" width="4" height="4"></rect><rect x="3" y="16" width="5" height="4"></rect><rect x="10" y="16" width="5" height="4" fill="none" stroke="currentColor"></rect><rect x="17" y="16" width="4" height="4"></rect></svg>Pattern</a>
<a href="#"${current("library")} style="text-decoration: none; color: ${color("library")}; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; font-size: 13px"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="4" height="16"></rect><rect x="9" y="4" width="4" height="16"></rect><path d="M16 5l4-1 2.5 15-4 1z"></path></svg>Library</a>
<button aria-label="Menu"${current("menu")} style="background: none; border: 0; color: ${color("menu")}; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; font-size: 13px; cursor: pointer"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"></path></svg>Menu</button>
</nav>`;
    }
  });
})();
