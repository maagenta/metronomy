// 0.9.1 Top nav: <mt-top-nav active="metronome"></mt-top-nav>
// The bar across the top of every web view but Live mode, in place of the mobile bottom bar (0.1.1):
// the app's name at the left; Metronome · Pattern · Library in the middle, the active one in blue and
// underlined; and Menu at the right, which opens the Menu window (5.1, 5.2) over the view. The
// number keys 1, 2 and 3 open the three tabs, as a click does.
//   active  metronome | pattern | library: the tab drawn in blue.
//           menu: the Menu window is open over the view; Menu is drawn in blue, on a dark pill.
//   style   added to the bar's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("../../shared/components/subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-top-nav{display:contents !important}
mt-top-nav a[data-tab]:not([aria-current]):hover{color:#ffffff !important;background:#2c2b29 !important}
mt-top-nav button[aria-label="Menu"]:not([aria-current]):hover{background:#2c2b29 !important;color:#ffffff !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-top-nav">${css}</style>`);

  // The bottom bar's icons (0.1.1), so a tab looks the same on both platforms.
  const icons = {
    metronome: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M9 3h6l4 18H5z"></path><path d="M12 16l5-11"></path></svg>`,
    pattern: `<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="3" y="4" width="5" height="4"></rect><rect x="10" y="4" width="5" height="4"></rect><rect x="17" y="4" width="4" height="4" fill="none" stroke="currentColor"></rect><rect x="3" y="10" width="5" height="4" fill="none" stroke="currentColor"></rect><rect x="10" y="10" width="5" height="4"></rect><rect x="17" y="10" width="4" height="4"></rect><rect x="3" y="16" width="5" height="4"></rect><rect x="10" y="16" width="5" height="4" fill="none" stroke="currentColor"></rect><rect x="17" y="16" width="4" height="4"></rect></svg>`,
    library: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="4" height="16"></rect><rect x="9" y="4" width="4" height="16"></rect><path d="M16 5l4-1 2.5 15-4 1z"></path></svg>`,
    menu: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"></path></svg>`,
  };
  const names = { metronome: "Metronome", pattern: "Pattern", library: "Library" };

  customElements.define("mt-top-nav", class extends HTMLElement {
    static observedAttributes = ["active", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const active = this.getAttribute("active") ?? "metronome";
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      const tab = key => {
        const on = key === active;
        return `<a href="#" data-tab="${key}"${on ? ' aria-current="page"' : ""} style="position: relative; display: flex; align-items: center; gap: 10px; height: 44px; margin: auto 0; padding: 0 20px; border-radius: 22px; color: ${on ? "#6bb7d9" : "#eeeeee"}; font-size: 16px; text-decoration: none">${icons[key]}${names[key]}${on ? `<span aria-hidden="true" style="position: absolute; left: 20px; right: 20px; bottom: -10px; height: 3px; border-radius: 2px; background: #6bb7d9"></span>` : ""}</a>`;
      };
      const menuOn = active === "menu";
      this.innerHTML = `<header id='tpnav' style="position: relative; z-index: 2; height: 64px; flex-shrink: 0; box-sizing: border-box; display: grid; grid-template-columns: 1fr auto 1fr; align-items: stretch; padding: 0 20px 0 24px; background: #232221${more}">
<div style="display: flex; align-items: center; gap: 12px">
<span aria-hidden="true" style="width: 36px; height: 36px; border-radius: 10px; background: #ff5722; display: flex; align-items: center; justify-content: center"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"><path d="M9 3h6l4 18H5z"></path><path d="M12 16l5-11"></path><path d="M7.2 15h9.6"></path></svg></span>
<span style="font-family: 'Lobster', cursive; font-size: 26px; color: #f2f2f2">Metronomy</span>
</div>
<nav aria-label="Tabs" style="display: flex; gap: 4px">${tab("metronome")}${tab("pattern")}${tab("library")}</nav>
<div style="display: flex; align-items: center; justify-content: flex-end">
<button aria-label="Menu"${menuOn ? ' aria-current="true"' : ""} style="display: flex; align-items: center; gap: 10px; height: 44px; padding: 0 18px 0 14px; border: 0; border-radius: 22px; background: ${menuOn ? "#3a3936" : "none"}; color: ${menuOn ? "#6bb7d9" : "#eeeeee"}; font-size: 16px">${icons.menu}Menu</button>
</div>
</header>`;
    }
  });
})();
