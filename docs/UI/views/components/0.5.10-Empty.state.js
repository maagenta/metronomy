// 0.5.10 Empty state: <mt-empty-state icon="presets" heading="No presets yet" text="…"></mt-empty-state>
// What a list shows when it has nothing to show (UI-SPEC §5): a large grey icon in a circle, a heading
// and a line that says how to fill it, centred in the space under the tabs. The same design for both
// lists of Library (4.1.5, 4.2.4) and for a search that finds nothing (4.1.6).
//   icon     presets | setlists | search.
//   heading  what is missing, in one short line.
//   text     what to do about it.
//   action   a filled blue button under the text, with that word, when the way out is one tap away:
//            Add presets in an empty setlist (4.5.5).
//   top      where the block starts, in px from the top of the view (default 132: under the search).
//   bottom   where it ends, in px from the bottom of the view (default 84: above the bottom bar).
//   style    added to the block's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-empty-state{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-empty-state">${css}</style>`);

  const icons = {
    presets: `<svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" aria-hidden="true"><path d="M9 3h6l4 18H5z"></path><path d="M12 16l5-11"></path><path d="M7.2 15h9.6"></path></svg>`,
    setlists: `<svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h13M3 11h13M3 16h7"></path><path d="M19 17.5V7l3-1"></path><circle cx="16.5" cy="17.5" r="2.5"></circle></svg>`,
    search: `<svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"></circle><path d="M15.5 15.5L21 21"></path><path d="M8 8.5l5 4M13 8.5l-5 4"></path></svg>`,
  };

  customElements.define("mt-empty-state", class extends HTMLElement {
    static observedAttributes = ["icon", "heading", "text", "action", "top", "bottom", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      this.innerHTML = `<div style="position: absolute; left: 0; right: 0; top: ${this.getAttribute("top") ?? 132}px; bottom: ${this.getAttribute("bottom") ?? 84}px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; padding: 0 40px 40px; box-sizing: border-box; text-align: center${more}">
<div style="width: 112px; height: 112px; border-radius: 50%; background: #33322f; color: #8a8883; display: flex; align-items: center; justify-content: center; margin-bottom: 8px">${icons[this.getAttribute("icon")] ?? icons.presets}</div>
<div style="font-size: 20px; font-weight: 500; color: #f2f2f2">${this.getAttribute("heading") ?? ""}</div>
<div style="font-size: 15px; line-height: 1.45; color: #9a9a9a">${this.getAttribute("text") ?? ""}</div>${this.getAttribute("action") ? `
<button style="margin-top: 12px; height: 48px; padding: 0 28px; border: 0; border-radius: 24px; background: #6bb7d9; color: #1c1b1a; font-size: 16px; font-weight: 500">${this.getAttribute("action")}</button>` : ""}
</div>`;
    }
  });
})();
