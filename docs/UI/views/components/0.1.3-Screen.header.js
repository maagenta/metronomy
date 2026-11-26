// 0.1.3 Screen header: <mt-screen-header heading="With the band" action="setlist"></mt-screen-header>
// The top of a screen that opens over the tabs, which has no bottom bar to go back with:
// ← Back, the heading, and the screen's own action at the right (views.md §10).
//   heading  the title, on one line, cut with … when it does not fit.
//   action   setlist: Live mode's Setlist button, which opens the setlist sheet (4.5.6).
//            Without it, the right of the header stays empty.
//   action-text      a text button in blue instead, with that word: Save in the editors (4.3, 4.4),
//                    Add 3 in the preset chooser (4.4.1).
//   action-disabled  with action-text: the button greyed out, as when there is nothing to save.
//   style    added to the header's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-screen-header{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-screen-header">${css}</style>`);

  // Back, and the actions a screen can put at the right, each an icon button (0.0.6)
  // with its TalkBack label.
  const back = `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12H4M10 6l-6 6 6 6"></path></svg>`;
  const actions = {
    setlist: { label: "Setlist", icon: `<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h13M3 11h13M3 16h7"></path><path d="M19 17.5V7l3-1"></path><circle cx="16.5" cy="17.5" r="2.5" fill="currentColor"></circle></svg>` },
  };

  customElements.define("mt-screen-header", class extends HTMLElement {
    static observedAttributes = ["heading", "action", "action-text", "action-disabled", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const heading = this.getAttribute("heading") ?? "";
      const action = actions[this.getAttribute("action")];
      const text = this.getAttribute("action-text");
      const off = this.hasAttribute("action-disabled");
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      this.innerHTML = `<header id='schdr' style="display: flex; align-items: center; gap: 4px; height: 56px; padding: 4px 4px 0; flex-shrink: 0${more}">
${mt.iconButton({ label: "Back", icon: back, style: "flex-shrink: 0; color: #f2f2f2" })}
<h1 id='schdg' style="flex: 1; min-width: 0; margin: 0; font-size: 20px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${heading}</h1>
${text ? `<button ${off ? 'disabled ' : ''}style="flex-shrink: 0; min-width: 48px; height: 48px; margin-right: 8px; padding: 0 12px; background: none; border: 0; font-size: 17px; font-weight: 500; color: ${off ? "#5f5d59" : "#6bb7d9"}">${text}</button>` : action ? mt.iconButton({ label: action.label, icon: action.icon, style: "flex-shrink: 0; color: #f2f2f2" }) : ""}
</header>`;
    }
  });
})();
