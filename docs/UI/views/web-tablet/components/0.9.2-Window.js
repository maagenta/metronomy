// 0.9.2 Window: <mt-window heading="Tempo trainer"> … </mt-window>
// What opens over a web view: the Menu (5.1, 5.2) and every screen under it, the sheets of the
// mobile views (3.1, 3.2, 3.3, 1.9, 2.2, 4.5.6), and the editors (4.3, 4.4). A card in the middle of
// the view over a dark scrim, its title at the top left and the close button (0.0.19) at the top
// right; Esc and a click on the scrim close it too. Its content is whatever the tag holds, drawn in
// a column as on the mobile screen; it scrolls under the title when it does not fit. Dialogs
// (0.6.5) open over it.
// The tag is the card itself: it sits in the view's outer box, which needs position: relative, and
// holds what it is given where it is, so a page can place or measure it at once. It is also the
// box that what it holds is placed in: a row menu (0.5.9) or a snackbar (0.6.2) put inside it sits
// over the card.
//   heading          the title, on one line, cut with … when it does not fit.
//   back             a screen opened from another one in the same window (Help from General, Sound
//                    set from Preferences): ← before the title goes back to it.
//   action-text      a text button in blue left of ×, with that word: Save in the editors, Export.
//   action-disabled  with action-text: the button greyed out, as when there is nothing to save.
//   width            the card's width in px (default 480).
//   height           the card's height, any CSS length: the Menu keeps one size for all its screens.
//                    Without it the card is as tall as its content, up to 48 px from the view's edges.
//   style            added to the card's own style.
// It holds the keyboard and the screen reader while it is open (ADR-0053): what is behind it is
// inert, Tab goes round inside it, and Esc closes it, the focus going back where it was. A dialog
// over it takes the keys.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("../../shared/components/subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-window{position:absolute;left:50%;top:50%;z-index:11;display:flex;flex-direction:column;box-sizing:border-box;max-height:calc(100% - 96px);overflow-y:auto;scrollbar-width:none;border-radius:28px;background:#2f2e2c;--grid-surface:#2f2e2c;transform:translate(-50%,-50%);box-shadow:0 0 0 100vmax rgba(0,0,0,.5),0 24px 64px rgba(0,0,0,.45)}
mt-window > header[data-window-header] + *{margin-top:0}
mt-window[hidden]{display:none}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-window">${css}</style>`);

  const back = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12H4M10 6l-6 6 6 6"></path></svg>`;

  customElements.define("mt-window", class extends HTMLElement {
    // Not style: render() sets the size on the tag's own style, and the page's style stays there.
    static observedAttributes = ["heading", "back", "action-text", "action-disabled", "width", "height"];
    // The browser calls this at the opening tag, before it has read what the tag holds: the title
    // goes in first, and what the tag holds follows it, where it is.
    connectedCallback() {
      this.render();
      this.opener = document.activeElement;
      // What is behind: what is written before the window, and the full-screen button, which the
      // reading order puts last. Once the page is read, as the order is then in place.
      const hold = () => {
        if (!this.isConnected || this.hidden) return;
        this.held = [...this.parentElement.children].filter(el => el !== this && !el.inert
          && (this.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_PRECEDING || el.tagName === "MT-FULL-SCREEN-BUTTON"));
        this.held.forEach(el => { el.inert = true; });
      };
      if (document.readyState === "loading") addEventListener("DOMContentLoaded", hold, { once: true }); else queueMicrotask(hold);
      this.keys = e => {
        const top = [...document.querySelectorAll("mt-window")].filter(w => !w.hidden).at(-1);
        if (top !== this || document.querySelector("mt-dialog, mt-palette")) return;
        if (e.key === "Escape" && !e.target.closest?.("[contenteditable=true]")) { this.close(); return; }
        if (e.key !== "Tab") return;
        const inside = [...this.querySelectorAll('button, [href], input, select, textarea, [tabindex], [contenteditable="true"]')]
          .filter(el => !el.disabled && el.tabIndex >= 0 && el.getClientRects().length);
        if (!inside.length) return;
        const first = inside[0], last = inside.at(-1), at = document.activeElement;
        if (!this.contains(at) || at === (e.shiftKey ? first : last)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
      };
      document.addEventListener("keydown", this.keys);
    }
    disconnectedCallback() { this.release(); document.removeEventListener("keydown", this.keys); }
    release() { this.held?.forEach(el => { el.inert = false; }); this.held = null; }
    close() { this.hidden = true; this.release(); this.opener?.focus?.(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const heading = this.getAttribute("heading") ?? "";
      const text = this.getAttribute("action-text");
      const off = this.hasAttribute("action-disabled");
      const height = this.getAttribute("height");
      this.setAttribute("role", "dialog");
      this.setAttribute("aria-modal", "true");
      this.setAttribute("aria-label", heading);
      // The card's size goes on the tag itself, before what the page adds with style.
      this.style.width = `${Number(this.getAttribute("width") ?? 480)}px`;
      this.style.height = height ?? "";
      const header = `<header data-window-header style="position: sticky; top: 0; z-index: 3; flex-shrink: 0; display: flex; align-items: center; gap: 4px; height: 64px; box-sizing: border-box; padding: 0 12px 0 ${this.hasAttribute("back") ? 8 : 24}px; background: #2f2e2c">
${this.hasAttribute("back") ? mt.iconButton({ label: "Back", icon: back, style: "flex-shrink: 0; color: #f2f2f2" }) : ""}
<h2 style="flex: 1; min-width: 0; margin: 0; font-size: 20px; font-weight: 500; color: #f2f2f2; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${heading}</h2>
${text ? `<button ${off ? "disabled " : ""}style="flex-shrink: 0; height: 40px; margin-right: 4px; padding: 0 14px; background: none; border: 0; border-radius: 20px; color: ${off ? "#5f5d59" : "#6bb7d9"}; font-size: 16px; font-weight: 500">${text}</button>` : ""}
${mt.closeButton()}
</header>`;
      const old = this.querySelector(":scope > header[data-window-header]");
      if (old) old.outerHTML = header;
      else this.insertAdjacentHTML("afterbegin", header);
    }
  });
})();
