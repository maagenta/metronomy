// 0.2.5 Rhythm grid: <mt-rhythm-grid beats-per-bar="7" clicks-per-beat="3" row-a="1 7 13" playhead="4"></mt-rhythm-grid>
// The grid maximized, in the rhythm editor (UI-SPEC §4.1): the A/B/C labels,
// beat numbers and separators, one 39px square cell per slot, scrolling sideways.
// Rows A/B/C are the accent, beat and subdivision sounds; a sounding cell is
// filled in its colour. Slot s is click (s - 1) % clicks of its beat; the first
// click is the beat itself, so row C only uses the other slots (DOMAIN.md §5.1).
//   beats-per-bar, clicks-per-beat  1 to 16 each (default 4 and 1).
//   row-a, row-b, row-c             the slots that sound, by number from 1.
//   playhead                        the slot being played: outlined, 3px outside the cells.
//   style                           added to the grid's own style.
// For a screen reader and the keyboard (ADR-0053): each cell is a switch that says where it is and
// whether it sounds, "Beat 2, click 1, accent", on or off, in a grid of three rows. The grid is one
// stop of Tab; inside it the arrows move from cell to cell, and Enter or a click turns a cell on or
// off. A, B and C are buttons, "Play the accent sound". In the onboarding's pictures it is a picture.
//   --grid-surface                  CSS, set by what holds the grid when its background is not
//                                   the screen's (a window, a card): the pinned A, B and C take it.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-rhythm-grid{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-rhythm-grid">${css}</style>`);

  customElements.define("mt-rhythm-grid", class extends HTMLElement {
    static observedAttributes = ["beats-per-bar", "clicks-per-beat", "row-a", "row-b", "row-c", "playhead", "style"];
    connectedCallback() {
      this.render();
      if (this.wired) return;
      this.wired = true;
      // The listeners sit on the tag, which stays when the grid is drawn again.
      this.addEventListener("click", e => { const cell = e.target.closest('[role="switch"]'); if (cell) this.turn(cell); });
      this.addEventListener("keydown", e => {
        const cell = e.target.closest('[role="switch"]');
        if (!cell) return;
        if (e.key === "Enter") { e.preventDefault(); this.turn(cell); return; }
        const move = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
        if (!move) return;
        e.preventDefault();
        e.stopPropagation();
        const next = this.querySelector(`[data-row="${Number(cell.dataset.row) + move[0]}"][data-col="${Number(cell.dataset.col) + move[1]}"]`);
        if (next) { cell.tabIndex = -1; next.tabIndex = 0; next.focus(); }
      });
    }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    // A cell on or off, in place, so that the focus stays on it.
    turn(cell) {
      const on = cell.getAttribute("aria-checked") !== "true", colour = cell.dataset.colour;
      cell.setAttribute("aria-checked", on);
      cell.style.borderColor = on ? colour : "#d6d6d6";
      cell.style.background = on ? colour : "transparent";
      cell.style.boxShadow = on ? "inset 0 0 0 2px #fff" : "none";
    }
    render() {
      const n = Math.max(1, Math.min(16, Math.floor(Number(this.getAttribute("beats-per-bar") ?? 4))));
      const clicksPerBeat = Math.max(1, Math.min(16, Math.floor(Number(this.getAttribute("clicks-per-beat") ?? 1))));
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      const gridCols = n * clicksPerBeat;
      const rowColors = ['#f07a12', '#e3cf1a', '#4cc38a'];
      const slots = name => (this.getAttribute(name) ?? "").split(/[\s,]+/).filter(Boolean).map(s => Number(s) - 1);
      const active = [slots("row-a"), slots("row-b"), slots("row-c")];
      // Grid columns: 1 = row labels, then each beat's cells, with a 5px separator track
      // between beats (5px + the two 4px gaps = 13px between beats, line centred).
      const colOf = c => 2 + Math.floor(c / clicksPerBeat) * (clicksPerBeat + 1) + (c % clicksPerBeat);
      const colTemplate = Array.from({ length: n }, () => Array(clicksPerBeat).fill('39px').join(' ')).join(' 5px ');
      let beatNums = "";
      for (let b = 0; b < n; b++) {
        beatNums += `
<div id='gbnum' aria-hidden="true" style="grid-column: ${colOf(b * clicksPerBeat)}; grid-row: 1; align-self: end; justify-self: center; margin-bottom: 16px; font-size: 22px; color: #e8e8e8; text-box: trim-both cap alphabetic">${b + 1}</div>`;
      }
      let seps = "";
      for (let b = 0; b < n - 1; b++) {
        seps += `
<div id='gbsep' style="grid-column: ${colOf(b * clicksPerBeat) + clicksPerBeat}; grid-row: 2 / 5; justify-self: center; width: 1px; margin: -22px 0 -2px; background: #4d4b48"></div>`;
      }
      const picture = this.closest("#obart");
      const sounds = ["accent", "beat", "subdivision"];
      let cells = "";
      for (let r = 0; r < 3; r++) {
        let row = "";
        for (let c = 0; c < gridCols; c++) {
          const on = active[r].includes(c);
          const said = `Beat ${Math.floor(c / clicksPerBeat) + 1}, click ${c % clicksPerBeat + 1}, ${sounds[r]}`;
          const cell = `
<div id='gcell'${picture ? "" : ` role="switch" aria-checked="${on}" aria-label="${said}" tabindex="${r || c ? -1 : 0}" data-row="${r}" data-col="${c}" data-colour="${rowColors[r]}"`} style="grid-column: ${colOf(c)}; grid-row: ${r + 2}; box-sizing: border-box; border: 1px solid ${on ? rowColors[r] : '#d6d6d6'}; border-radius: 3px; background: ${on ? rowColors[r] : 'transparent'}; box-shadow: ${on ? 'inset 0 0 0 2px #fff' : 'none'}"></div>`;
          // The rows and cells are there for the screen reader alone: the grid places the cells.
          row += picture ? cell : `<div role="gridcell" style="display: contents">${cell}</div>`;
        }
        // A row's name is its sound, or it would be its cells' names one after another.
        cells += picture ? row : `<div role="row" aria-label="${sounds[r][0].toUpperCase() + sounds[r].slice(1)}" style="display: contents">${row}</div>`;
      }
      if (!picture) cells = `<div role="grid" aria-label="Pattern grid, ${n} ${n === 1 ? "beat" : "beats"}, ${clicksPerBeat} ${clicksPerBeat === 1 ? "click" : "clicks"} per beat" style="display: contents">${cells}</div>`;
      const label = (letter, sound) => picture ? "" : ` role="button" tabindex="0" aria-label="Play the ${sound} sound"`;
      // Playhead: outline 3px outside the current column.
      let playhead = "";
      if (this.hasAttribute("playhead")) {
        const slot = Math.max(1, Math.min(gridCols, Math.floor(Number(this.getAttribute("playhead")))));
        playhead = `
<div id='plhd' aria-hidden="true" style="grid-column: ${colOf(slot - 1)}; grid-row: 2 / 5; margin: -3px; border: 2px solid #f2f2f2; border-radius: 6px; pointer-events: none"></div>`;
      }
      // The scroll padding keeps the focused cell clear of the pinned A, B and C.
      this.innerHTML = `<div id='gscrl'${picture ? ' role="img" aria-label="Pattern grid"' : ""} style="position: relative; width: 390px; flex-shrink: 0; scrollbar-width: none; scroll-padding: 0 16px 0 36px${more}">
<div id='grdpt' style="display: grid; grid-template-columns: 27px ${colTemplate}; grid-template-rows: 30px 39px 39px 39px; gap: 4px; width: max-content; padding: 0 16px 0 1.5px">
<div id='glbls' style="grid-column: 1; grid-row: 1 / 5; display: grid; grid-template-rows: subgrid; position: sticky; left: 0; z-index: 2; background: var(--grid-surface, #282725); box-shadow: 4px 0 0 var(--grid-surface, #282725)">
<div id='glbla'${label("A", "accent")} style="grid-row: 2; align-self: center; justify-self: center; position: relative; left: -1.5px; font-size: 22px; color: #e8e8e8; text-box: trim-both cap alphabetic">A</div>
<div id='glblb'${label("B", "beat")} style="grid-row: 3; align-self: center; justify-self: center; position: relative; left: -1.5px; font-size: 22px; color: #e8e8e8; text-box: trim-both cap alphabetic">B</div>
<div id='glblc'${label("C", "subdivision")} style="grid-row: 4; align-self: center; justify-self: center; position: relative; left: -1.5px; font-size: 22px; color: #e8e8e8; text-box: trim-both cap alphabetic">C</div>
</div>${beatNums}${seps}${cells}${playhead}
</div>
</div>`;
    }
  });
})();
