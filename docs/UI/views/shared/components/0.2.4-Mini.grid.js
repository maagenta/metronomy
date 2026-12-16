// 0.2.4 Mini-grid: <mt-mini-grid beats-per-bar="7" clicks-per-beat="3" row-a="1 7 13" row-b="4 10" row-c="17 18"></mt-mini-grid>
// The pattern in place of the beat lights, in the Pattern tab (UI-SPEC §2.2). It is a button that
// opens the rhythm editor and sums up the pattern, "Pattern, 7 beats, 3 clicks per beat"
// (ADR-0053); in full screen and in the onboarding's pictures, a picture with those words.
// One column per slot = beats × clicks per beat. Rows A/B/C are the accent,
// beat and subdivision sounds, in their colours. Slot s is click (s - 1) % clicks
// of its beat; the first click is the beat itself, so row C (subdivision) only
// uses the other slots (DOMAIN.md §5.1).
// A bar of more than 32 columns goes in blocks of up to 32, one under another, cut between beats,
// each with its rows A, B and C (ADR-0058). Rows are 15 px high; when the blocks do not fit in
// max-height, the rows and the gaps shrink until they do: rows down to 2 px, 1 px between them and
// 4 px between blocks, so that 16 × 16, 8 blocks, is 92 px at the least.
//   beats-per-bar, clicks-per-beat  1 to 16 each (default 4 and 1).
//   row-a, row-b, row-c             the slots that sound, by number from 1.
//   playhead                        the slot being played: outlined, 3px outside the cells, corners 4px.
//   max-height                      the height the rows shrink to fit, in px (default 150, or the
//                                   --grid-max of what holds it: 0.2.7 with counters).
//   style                           added to the grid's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-mini-grid{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-mini-grid">${css}</style>`);

  customElements.define("mt-mini-grid", class extends HTMLElement {
    static observedAttributes = ["beats-per-bar", "clicks-per-beat", "row-a", "row-b", "row-c", "playhead", "max-height", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const n = Math.max(1, Math.min(16, Math.floor(Number(this.getAttribute("beats-per-bar") ?? 4))));
      const clicksPerBeat = Math.max(1, Math.min(16, Math.floor(Number(this.getAttribute("clicks-per-beat") ?? 1))));
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      const gridCols = n * clicksPerBeat;
      const rowColors = ['#f07a12', '#e3cf1a', '#4cc38a'];
      const slots = name => (this.getAttribute(name) ?? "").split(/[\s,]+/).filter(Boolean).map(s => Number(s) - 1);
      const active = [slots("row-a"), slots("row-b"), slots("row-c")];
      // The blocks: whole beats, up to 32 columns each.
      const per = gridCols <= 32 ? gridCols : Math.floor(32 / clicksPerBeat) * clicksPerBeat;
      const lines = Math.ceil(gridCols / per);
      const max = Number(this.getAttribute("max-height") ?? (parseInt(getComputedStyle(this).getPropertyValue("--grid-max"), 10) || 150));
      const low = lines * 49 + (lines - 1) * 10 > max;
      const between = low ? 4 : 10, rowGap = low ? 1 : 2;
      const rowH = low ? Math.max(2, Math.floor(((max - (lines - 1) * between) / lines - 2 * rowGap) / 3)) : 15;
      const playhead = this.hasAttribute("playhead") ? Math.max(1, Math.min(gridCols, Math.floor(Number(this.getAttribute("playhead"))))) - 1 : -1;
      let blocks = "";
      for (let l = 0; l < lines; l++) {
        let cells = "";
        for (let r = 0; r < 3; r++) {
          for (let k = 0; k < per; k++) {
            const c = l * per + k;
            // Past the end of the bar, an empty place keeps the last block's cells as wide as the others'.
            cells += c < gridCols
              ? `
<div id='gcell' style="border-radius: ${Math.min(2, rowH / 2)}px; background: ${active[r].includes(c) ? rowColors[r] : '#3a3a38'}"></div>`
              : `<div></div>`;
          }
        }
        // Playhead: outline around the current column, 3px outside the cells, in its block.
        // The grid is 284px wide with 2px gaps (keep in sync with #grdpt).
        if (playhead >= l * per && playhead < (l + 1) * per) {
          const cellW = (284 - 2 * (per - 1)) / per;
          const playLeft = ((playhead - l * per) * (cellW + 2) - 3).toFixed(2);
          const playWidth = (cellW + 6).toFixed(2);
          cells += `
<div id='plhd' aria-hidden="true" style="position: absolute; top: -3px; bottom: -3px; left: ${playLeft}px; width: ${playWidth}px; box-sizing: border-box; border: 2px solid #f2f2f2; border-radius: 4px; pointer-events: none"></div>`;
        }
        blocks += `
<div id='gblck' style="position: relative; display: grid; grid-template-columns: repeat(${per}, 1fr); grid-auto-rows: ${rowH}px; gap: ${rowGap}px 2px">${cells}</div>`;
      }
      const count = (k, word) => `${k} ${word}${k === 1 ? "" : "s"}`;
      const said = `Pattern, ${count(n, "beat")}, ${count(clicksPerBeat, "click")} per beat`;
      const opens = !document.querySelector("mt-full-screen-button[exit]") && !this.closest("#obart");
      this.innerHTML = `<div id='grdpt' role="${opens ? "button" : "img"}"${opens ? ' tabindex="0"' : ""} aria-label="${said}" style="position: relative; display: flex; flex-direction: column; gap: ${between}px; width: 284px; margin: 30px auto; flex-shrink: 0${more}">${blocks}
</div>`;
    }
  });
})();
