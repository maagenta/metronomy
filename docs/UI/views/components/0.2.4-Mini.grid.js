// 0.2.4 Mini-grid: <mt-mini-grid beats-per-bar="7" clicks-per-beat="3" row-a="1 7 13" row-b="4 10" row-c="17 18"></mt-mini-grid>
// The pattern in place of the beat lights, in the Pattern tab (UI-SPEC §2.2).
// One column per slot = beats × clicks per beat. Rows A/B/C are the accent,
// beat and subdivision sounds, in their colours. Slot s is click (s - 1) % clicks
// of its beat; the first click is the beat itself, so row C (subdivision) only
// uses the other slots (DOMAIN.md §5.1).
//   beats-per-bar, clicks-per-beat  1 to 8 each (default 4 and 1).
//   row-a, row-b, row-c             the slots that sound, by number from 1.
//   playhead                        the slot being played: outlined, 3px outside the cells.
//   style                           added to the grid's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-mini-grid{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-mini-grid">${css}</style>`);

  customElements.define("mt-mini-grid", class extends HTMLElement {
    static observedAttributes = ["beats-per-bar", "clicks-per-beat", "row-a", "row-b", "row-c", "playhead", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const n = Math.max(1, Math.min(8, Math.floor(Number(this.getAttribute("beats-per-bar") ?? 4))));
      const clicksPerBeat = Math.max(1, Math.min(8, Math.floor(Number(this.getAttribute("clicks-per-beat") ?? 1))));
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      const gridCols = n * clicksPerBeat;
      const rowColors = ['#f07a12', '#e3cf1a', '#6bb7d9'];
      const slots = name => (this.getAttribute(name) ?? "").split(/[\s,]+/).filter(Boolean).map(s => Number(s) - 1);
      const active = [slots("row-a"), slots("row-b"), slots("row-c")];
      let cells = "";
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < gridCols; c++) {
          cells += `
<div id='gcell' style="background: ${active[r].includes(c) ? rowColors[r] : '#3a3a38'}"></div>`;
        }
      }
      // Playhead: outline around the current column, 3px outside the cells.
      // The grid is 284px wide with 2px gaps (keep in sync with #grdpt).
      let playhead = "";
      if (this.hasAttribute("playhead")) {
        const slot = Math.max(1, Math.min(gridCols, Math.floor(Number(this.getAttribute("playhead")))));
        const cellW = (284 - 2 * (gridCols - 1)) / gridCols;
        const playLeft = ((slot - 1) * (cellW + 2) - 3).toFixed(2);
        const playWidth = (cellW + 6).toFixed(2);
        playhead = `
<div id='plhd' aria-hidden="true" style="position: absolute; top: -3px; bottom: -3px; left: ${playLeft}px; width: ${playWidth}px; box-sizing: border-box; border: 2px solid #f2f2f2; border-radius: 3px; pointer-events: none"></div>`;
      }
      this.innerHTML = `<div id='grdpt' role="img" aria-label="Pattern grid" style="position: relative; display: grid; grid-template-columns: repeat(${gridCols}, 1fr); grid-auto-rows: 15px; gap: 2px; width: 284px; margin: 30px auto; flex-shrink: 0${more}">${cells}${playhead}
</div>`;
    }
  });
})();
