// 0.6.5 Dialog: <mt-dialog heading="Discard changes?" buttons="Cancel, Discard, Save" primary="Save">…</mt-dialog>
// A modal dialog over the view: the scrim, a card with its title, the text the tag holds and its
// buttons at the bottom right (UI-SPEC §8). It sits over the view's outer box, which needs
// position: relative. Back or a tap on the scrim closes it as its first button does.
//   heading  the title.
//   buttons  the text buttons, in order, separated by commas: the cancelling one first.
//   icon     warning: a triangle above the title, which is then centred. None by default.
//   primary  the button that does the main thing: bold and blue; the others are grey.
//   disabled a button that cannot be pressed yet, greyed out: Save while the name is taken (5.2.2.1).
//   style    added to the card's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-dialog{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-dialog">${css}</style>`);

  customElements.define("mt-dialog", class extends HTMLElement {
    static observedAttributes = ["heading", "buttons", "primary", "disabled", "icon", "style"];
    // The browser calls this at the opening tag, before it has read what the tag
    // holds, so the dialog is drawn once the page has been read.
    connectedCallback() {
      if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => this.render(), { once: true });
      else this.render();
    }
    attributeChangedCallback() { if (this.isConnected && document.readyState !== "loading") this.render(); }
    render() {
      const holder = this.querySelector(":scope > [data-dialog-content]");
      const content = [...(holder ?? this).childNodes];
      const heading = this.getAttribute("heading") ?? "";
      const primary = this.getAttribute("primary");
      const disabled = this.getAttribute("disabled");
      const buttons = (this.getAttribute("buttons") ?? "").split(",").map(b => b.trim()).filter(Boolean);
      const icon = this.getAttribute("icon") === "warning"
        ? `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#e3cf1a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display: block; margin: 0 auto 16px"><path d="M12 3.5L2.5 20h19z"></path><path d="M12 10v4.5M12 17.5h.01"></path></svg>` : "";
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      this.innerHTML = `<div style="position: absolute; inset: 0; z-index: 20; background: rgba(0, 0, 0, 0.5)"></div>
<div style="position: absolute; inset: 0; z-index: 21; display: flex; align-items: center; justify-content: center; padding: 24px; pointer-events: none">
<section role="alertdialog" aria-modal="true" aria-label="${heading}" style="width: 100%; max-width: 312px; box-sizing: border-box; padding: 24px 24px 12px; border-radius: 28px; background: #2f2e2c; pointer-events: auto${more}">
${icon}<h2 style="margin: 0 0 16px; font-size: 24px; font-weight: 400; color: #f2f2f2${icon ? "; text-align: center" : ""}">${heading}</h2>
<div data-dialog-content style="font-size: 16px; line-height: 1.45; color: #cfcfcf"></div>
<div style="display: flex; justify-content: flex-end; gap: 4px; margin: 20px -12px 0 0">${buttons.map(b => `<button ${b === disabled ? "disabled " : ""}style="min-width: 48px; height: 48px; padding: 0 14px; background: none; border: 0; border-radius: 24px; font-size: 16px; font-weight: ${b === primary ? 600 : 400}; color: ${b === disabled ? "#5f5d59" : b === primary ? "#6bb7d9" : "#bdbdbd"}">${b}</button>`).join("")}</div>
</section>
</div>`;
      this.querySelector("[data-dialog-content]").append(...content);
    }
  });
})();
