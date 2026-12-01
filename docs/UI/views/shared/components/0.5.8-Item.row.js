// 0.5.8 Item row: <mt-item-row position="2" name="Slow blues" bpm="74" current></mt-item-row>
// A row of the setlist sheet in Live mode (4.5.6): the item's place, its name and its tempo, the
// current one highlighted (UI-SPEC §6). Rows are numbered irow0, irow1… in the order of the list.
//   position  the item's place in the setlist.
//   name      the preset's name, on one line, cut with … when it does not fit.
//   bpm       its tempo.
//   current   the item the cursor is on: a blue ▶ before its place and a lighter row.
//   queued    a jump to this item waits for the next bar: its place is ringed in blue (4.5.1).
//   handle    the row of a setlist being edited (4.4): a drag handle ≡ at the right, to reorder, and no
//             ▶ column. Swiping the row deletes it.
//   style     added to the row's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-item-row{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-item-row">${css}</style>`);

  customElements.define("mt-item-row", class extends HTMLElement {
    static observedAttributes = ["position", "name", "bpm", "current", "queued", "handle", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const index = [...this.parentNode.children].filter(e => e.localName === this.localName).indexOf(this);
      const current = this.hasAttribute("current");
      const queued = this.hasAttribute("queued");
      const position = this.getAttribute("position") ?? index + 1;
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      const marker = current ? `<svg width="14" height="14" viewBox="0 0 24 24" fill="#6bb7d9" aria-hidden="true"><path d="M6 3.5v17L21 12z"></path></svg>` : "";
      const ring = queued ? "; box-shadow: 0 0 0 2px #6bb7d9" : "";
      const handle = this.hasAttribute("handle");
      const grip = handle ? `<span role="img" aria-label="Drag to reorder" style="width: 48px; height: 48px; margin-right: -12px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; color: #9a9a9a"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 8h16M4 12h16M4 16h16"></path></svg></span>` : "";
      this.innerHTML = `<div id='irow${index}'${current ? ' aria-current="true"' : ""} style="display: flex; align-items: center; gap: 10px; min-height: 56px; padding: 8px 20px; box-sizing: border-box${current ? "; background: #3a3a38" : ""}${more}">
${handle ? "" : `<span style="width: 14px; flex-shrink: 0; display: flex">${marker}</span>`}
<span style="width: 24px; flex-shrink: 0; text-align: center; font-size: 16px; color: ${current ? "#a4a4a4" : "#9a9a9a"}; font-variant-numeric: tabular-nums; border-radius: 6px${ring}">${position}</span>
<span style="flex: 1; min-width: 0; font-size: 20px; color: #f2f2f2; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${this.getAttribute("name") ?? ""}</span>
<span style="flex-shrink: 0; font-size: 16px; color: #bdbdbd; font-variant-numeric: tabular-nums">${this.getAttribute("bpm") ?? 74}</span>
${grip}</div>`;
    }
  });
})();
