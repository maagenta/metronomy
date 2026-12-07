// Wide window, a rule (views.md §16): nothing to write in a view. It draws nothing of its own: on a
// Metronome or Pattern view 600 px wide or more, a phone's large window such as an opened foldable,
// it lays the controls out as the app does (ADR-0062):
//   - the stats, transport and action rows become two rows of five columns:
//
//       Beats/bar   Clicks/beat   (Polyrhythm)   Trainer   Volume
//       Tap tempo   Timer         Play           Save      Reset
//
//     Play takes both rows of the middle column; on the Pattern tab Polyrhythm takes the upper one
//     and Play the lower one, so every other button is where it is on the Metronome tab;
//   - while playing nothing is hidden: the tempo % buttons are a row across the width above the two
//     rows, and the stats keep their places. A stopped view writes no tempo % buttons, and the rule
//     keeps their room empty, so nothing moves with Play (ADR-0059).
// A narrower view keeps the phone's three rows. The view says its size in the style of its outer
// box (#bmiyk) and writes its rows as a phone view does; the rule puts them in a grid of its own,
// #wdrws, after the reading order (shared/rules/reading.order.js) has put the chevron last.

(() => {
  const css = `
#bmiyk[data-wide] #wdrws{display:grid;grid-template-columns:repeat(5,1fr);justify-items:center;align-items:center;row-gap:14px;margin-top:5px;text-align:center;flex-shrink:0}
#bmiyk[data-wide] #wdrws > :is(mt-stats-row, mt-transport-row, mt-action-row) > *{display:contents !important}
#bmiyk[data-wide] #wdrws > mt-tempo-percent-buttons > *{grid-column:1 / -1;justify-self:stretch}
#bmiyk[data-wide] #wdrws #olkmq{grid-area:2 / 1}
#bmiyk[data-wide] #wdrws #crfxj{grid-area:2 / 2}
#bmiyk[data-wide] #wdrws #oxetz{grid-area:3 / 1}
#bmiyk[data-wide] #wdrws > mt-transport-row > * > :nth-child(1){grid-area:2 / 4}
#bmiyk[data-wide] #wdrws > mt-transport-row > * > :nth-child(2){grid-area:2 / 3 / 4 / 4;transform:scale(1.15)}
#bmiyk[data-wide] #wdrws > mt-transport-row > * > :nth-child(3){grid-area:3 / 2}
#bmiyk[data-wide] #wdrws > mt-action-row > * > :nth-child(1){grid-area:3 / 4}
#bmiyk[data-wide] #wdrws > mt-action-row > * > :nth-child(2){grid-area:3 / 5}
#bmiyk[data-wide] #wdrws > mt-action-row > * > :last-child{grid-area:2 / 5}
#bmiyk[data-wide] #wdrws:has([aria-label="Polyrhythm"]) > mt-action-row > * > :nth-child(3){grid-area:2 / 3}
#bmiyk[data-wide] #wdrws:has([aria-label="Polyrhythm"]) > mt-transport-row > * > :nth-child(2){grid-area:3 / 3;transform:none}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-wide-window">${css}</style>`);

  addEventListener("DOMContentLoaded", () => {
    const screen = document.getElementById("bmiyk");
    const column = document.getElementById("vcntr");
    const transport = column?.querySelector(":scope > mt-transport-row");
    if (!transport || !(parseFloat(screen.style.width) >= 600)) return;
    screen.dataset.wide = "";
    const rows = document.createElement("div");
    rows.id = "wdrws";
    column.insertBefore(rows, column.querySelector(":scope > :is(mt-tempo-percent-buttons, mt-stats-row)") ?? transport);
    let percent = column.querySelector(":scope > mt-tempo-percent-buttons");
    if (!percent) {
      // Stopped: the room of the tempo % buttons, kept empty.
      percent = document.createElement("mt-tempo-percent-buttons");
      percent.setAttribute("style", "visibility: hidden");
      percent.inert = true;
    }
    for (const el of [percent, ...column.querySelectorAll(":scope > :is(mt-stats-row, mt-transport-row, mt-action-row)")])
      rows.appendChild(el);
  });
})();
