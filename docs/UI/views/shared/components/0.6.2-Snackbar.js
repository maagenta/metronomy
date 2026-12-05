// 0.6.2 Snackbar: <mt-snackbar message="Pattern reset" action="Undo"></mt-snackbar>
// A short message with one action, at the foot of the view. Where there is a bottom bar it is centred
// on it, over the tabs, so that it covers no control (UI-SPEC §2.2). It has the same room inside with
// one line, 48 px high, or two, 68 px, and never more than two, so it stays within the bar.
// It sits in the view's outer box, which needs position: relative. It goes away by itself after a few
// seconds, and a new one replaces it. What it offers: Undo after a Reset (1.12, 2.1.1, 3.3), after a
// swipe or a delete (4.1.3), after a deleted sound (5.2.13).
//   message  what happened. {name} in it stands for `name`.
//   name     a name the user wrote, as a preset's: when the message does not fit in two lines, the
//            name is cut with … and the rest stays.
//   action   the word on the right, in blue (default none).
//   style    added to the snackbar's own style. With a `bottom` it sits there instead of on the bar:
//            style="bottom: 16px" where there is none; the web places each of its own, and where it has a
//            bar of controls puts the snackbar inside it, with style="bottom: calc(100% + 41px)", so that
//            it is above the bar whatever its height.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-snackbar{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-snackbar">${css}</style>`);

  // Two lines of 20 px and the 14 px above and below them.
  const TWO_LINES = 68;

  customElements.define("mt-snackbar", class extends HTMLElement {
    static observedAttributes = ["message", "name", "action", "style"];
    connectedCallback() { this.render(); }
    disconnectedCallback() { this.sizes?.disconnect(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const action = this.getAttribute("action");
      const style = this.getAttribute("style") ?? "";
      const more = style ? "; " + style : "";
      // On the bottom bar, 84 px high: the middle of the snackbar at the middle of the bar. A view
      // that gives a bottom of its own keeps it.
      const centred = /(^|;)\s*bottom\s*:/.test(style) ? "" : "; translate: 0 50%";
      this.innerHTML = `<div role="status" style="position: absolute; left: 8px; right: 8px; bottom: 42px${centred}; z-index: 5; min-height: 48px; box-sizing: border-box; display: flex; align-items: center; gap: 8px; padding: 0 4px 0 16px; border-radius: 6px; background: #e6e3de; color: #1c1b1a; box-shadow: 0 4px 12px rgba(0,0,0,.45)${more}">
<span style="flex: 1; min-width: 0; padding: 14px 0; font-size: 15px; line-height: 20px; overflow-wrap: anywhere"></span>
${action ? `<button style="flex-shrink: 0; min-width: 48px; height: 48px; padding: 0 12px; background: none; border: 0; font-size: 15px; font-weight: 600; color: #1c6c91">${action}</button>` : ""}
</div>`;
      const text = this.querySelector("span");
      const message = this.getAttribute("message") ?? "";
      const name = this.getAttribute("name") ?? "";
      const write = n => { text.textContent = message.replace("{name}", () => n); };
      // The name is cut until the text takes two lines at most; again when the size changes, as when
      // the font comes in.
      const fit = () => {
        write(name);
        for (let n = name.length - 1; n > 0 && text.offsetHeight > TWO_LINES; n--) write(name.slice(0, n).trimEnd() + "…");
      };
      fit();
      this.sizes?.disconnect();
      this.sizes = new ResizeObserver(fit);
      this.sizes.observe(text);
    }
  });
})();
