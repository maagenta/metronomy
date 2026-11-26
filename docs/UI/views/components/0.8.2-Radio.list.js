// 0.8.2 Radio list: <mt-radio-list label="Audio buffer" options="Minimum, Low latency, Balanced, Stable" selected="Balanced"></mt-radio-list>
// The options of a single-choice dialog (5.2.8), one row each, with a round radio mark: the chosen one
// filled in blue. A tap on a row chooses it and closes the dialog. Scrolls when the list is long
// (MIDI channel: All and 1 to 16).
//   label     what is being chosen, read by screen readers.
//   options   the options, separated by commas, in order.
//   selected  the chosen option.
//   note      a line of small grey text under the list, when the choice needs one.
//   more      options, separated by commas, that end with a ⋮ (0.0.4) opening their row menu (0.5.9):
//             the user's own sound sets in 5.2.1.
//   style     added to the list's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-radio-list{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-radio-list">${css}</style>`);

  customElements.define("mt-radio-list", class extends HTMLElement {
    static observedAttributes = ["label", "options", "selected", "note", "more", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const options = (this.getAttribute("options") ?? "").split(",").map(o => o.trim()).filter(Boolean);
      const selected = this.getAttribute("selected") ?? options[0];
      const note = this.getAttribute("note");
      const more = (this.getAttribute("more") ?? "").split(",").map(o => o.trim()).filter(Boolean);
      const extra = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      const radio = on => `<span aria-hidden="true" style="width: 20px; height: 20px; box-sizing: border-box; flex-shrink: 0; border-radius: 50%; border: 2px solid ${on ? "#6bb7d9" : "#9a9a9a"}; display: flex; align-items: center; justify-content: center">${on ? `<span style="width: 10px; height: 10px; border-radius: 50%; background: #6bb7d9"></span>` : ""}</span>`;
      this.innerHTML = `<div role="radiogroup" aria-label="${this.getAttribute("label") ?? ""}" style="margin: 0 -24px; max-height: 336px; overflow-y: auto; scrollbar-width: none${extra}">${options.map(o => `
<div role="radio" aria-checked="${o === selected}" style="display: flex; align-items: center; gap: 16px; min-height: 48px; padding: 0 ${more.includes(o) ? 8 : 24}px 0 24px; box-sizing: border-box; font-size: 17px; color: ${o === selected ? "#f2f2f2" : "#cfcfcf"}">${radio(o === selected)}<span style="flex: 1; min-width: 0">${o}</span>${more.includes(o) ? mt.moreButton.replace('aria-label="More options"', `aria-label="More options for ${o}"`) : ""}</div>`).join("")}
</div>${note ? `<div style="margin-top: 12px; font-size: 13px; line-height: 1.4; color: #9a9a9a">${note}</div>` : ""}`;
    }
  });
})();
