// 0.6.1 Long-press help: <mt-help-tip heading="Tap tempo" text="…" top="520" arrow="324"></mt-help-tip>
// What a long-press on any control, icon or preference row shows (SE-3): a card with the control's name
// and what it does, over the screen, with a small arrow pointing at the control. It stays while the finger
// is down and for a few seconds after, and a tap anywhere closes it, so it never stays over what a control
// opens; the long-press does nothing else, so a control can be explored without being used. TalkBack
// users get the same text as the control's hint.
// It sits in the view's outer box, which needs position: relative.
//   heading  the control's name, as its label says it.
//   text     what it does, in one or two short sentences.
//   top      where the card starts, in px from the top of the view.
//   arrow    where the control is across the view, in px: the arrow points at it, under the card
//            (or above it with `below`).
//   below    the card sits under the control, the arrow on its top edge.
//   style    added to the card's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-help-tip{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-help-tip">${css}</style>`);

  customElements.define("mt-help-tip", class extends HTMLElement {
    static observedAttributes = ["heading", "text", "top", "arrow", "below", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const below = this.hasAttribute("below");
      const arrow = Math.min(358, Math.max(32, Number(this.getAttribute("arrow") ?? 195)));
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      const point = `<span aria-hidden="true" style="position: absolute; left: ${arrow - 16 - 9}px; ${below ? "top: -9px" : "bottom: -9px"}; width: 18px; height: 18px; background: #e6e3de; transform: rotate(45deg)"></span>`;
      this.innerHTML = `<div role="tooltip" style="position: absolute; left: 16px; right: 16px; top: ${this.getAttribute("top") ?? 0}px; z-index: 25; padding: 14px 16px 16px; border-radius: 12px; background: #e6e3de; color: #1c1b1a; box-shadow: 0 6px 18px rgba(0,0,0,.5)${more}">${point}
<div style="position: relative; font-size: 16px; font-weight: 600">${this.getAttribute("heading") ?? ""}</div>
<div style="position: relative; margin-top: 4px; font-size: 15px; line-height: 1.4">${this.getAttribute("text") ?? ""}</div>
</div>`;
    }
  });
})();
