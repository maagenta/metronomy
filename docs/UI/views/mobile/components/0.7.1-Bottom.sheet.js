// 0.7.1 Bottom sheet: <mt-bottom-sheet heading="Timer">…</mt-bottom-sheet>
// A modal bottom sheet over the view: the scrim, the sheet with its drag handle
// and its title in Lobster (0.0.10), and whatever the tag holds (UI-SPEC §4.2).
// It sits at the bottom of the view's outer box, which needs position: relative,
// and scrolls when its content does not fit.
//   heading  the sheet's title.
//   style    added to the sheet's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("../../shared/components/subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-bottom-sheet{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-bottom-sheet">${css}</style>`);

  customElements.define("mt-bottom-sheet", class extends HTMLElement {
    static observedAttributes = ["heading", "style"];
    // The browser calls this at the opening tag, before it has read what the tag
    // holds, so the sheet is drawn once the page has been read.
    connectedCallback() {
      if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => this.render(), { once: true });
      else this.render();
    }
    attributeChangedCallback() { if (this.isConnected && document.readyState !== "loading") this.render(); }
    render() {
      const holder = this.querySelector(":scope > section > [data-sheet-content]");
      const content = [...(holder ?? this).childNodes];
      const heading = this.getAttribute("heading") ?? "";
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      this.innerHTML = `<div style="position: absolute; inset: 0; z-index: 10; background: rgba(0, 0, 0, 0.5)"></div>
<section role="dialog" aria-modal="true" aria-label="${heading}" style="position: absolute; left: 0; right: 0; bottom: 0; z-index: 11; max-height: calc(100% - 48px); overflow-y: auto; box-sizing: border-box; padding-bottom: 24px; border-radius: 28px 28px 0 0; background: #2f2e2c${more}">
<div aria-hidden="true" style="width: 32px; height: 4px; margin: 16px auto 0; border-radius: 2px; background: #9a9a9a"></div>
<h2 style="margin: 0; padding: 14px 20px 6px; font-family: 'Lobster', cursive; font-size: 24px; font-weight: 400; color: #6bb7d9">${heading}</h2>
<div data-sheet-content></div>
</section>`;
      this.querySelector(":scope > section > [data-sheet-content]").append(...content);
    }
  });
})();
