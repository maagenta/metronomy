// Wide window, a rule (views.md §16): nothing to write in a view. It draws nothing of its own: on a
// view 600 px wide or more, a phone's large window such as an opened foldable, it marks the view's
// outer box data-wide and lays the controls out as the app does (ADR-0062, ADR-0063):
//   - the stats, transport and action rows become two rows of five columns:
//
//       Beats/bar   Clicks/beat   (Polyrhythm)   Trainer   Volume
//       Tap tempo   Timer         Play           Save      Reset
//
//     Play takes both rows of the middle column; on the Pattern tab Polyrhythm takes the upper one
//     and Play the lower one, so every other button is where it is on the Metronome tab;
//   - while playing nothing is hidden: the tempo % buttons are a row across the width above the two
//     rows, and the stats keep their places. A stopped view writes no tempo % buttons, and the rule
//     keeps their room empty, so nothing moves with Play (ADR-0059);
//   - the controls of the rhythm editor and of the hidden controls (0.4.5, 0.3.5) span the width:
//     Beats/bar at the left, Play in the middle at 115 %, Clicks/beat at the right, the small ∧
//     centred over them, and − BPM + across the width (ADR-0063).
//   - beat lights are never further apart than on a phone: 292 px between centres, as 2 lights are
//     on a 390 px screen, the row centred; and the row keeps 60 px free at each side, the
//     full-screen button's margin and touch target, so no light comes under the button; full
//     screen (columns) is left as it is (ADR-0063).
// Every other view fills the width by itself: its components take the width of the outer box.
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
#bmiyk[data-wide] mt-collapse-chevron[maximized] > button{margin-left:calc(50% - 23.5px) !important}
#bmiyk[data-wide] #crow{margin-right:0 !important;padding:0 14px;box-sizing:border-box;width:100%}
#bmiyk[data-wide] #crow > #zayxs{margin-left:auto !important;transform:scale(1.15)}
#bmiyk[data-wide] #crow > #crfxj{margin-left:auto !important}
#bmiyk[data-wide] #tmpbr{justify-content:center}
#bmiyk[data-wide] #tmpbr > :is(#mnsgn, #plsgn){width:200px !important}
`;
  // The widest a row of n beat lights gets: n - 1 gaps of 292 between centres, a 34 px light and
  // the room kept free at each side; from 8 the row has 8 columns between those two rooms.
  const SEPARATION = 292;
  const CLEAR = 60;   // the full-screen button's 12 px margin and its 48 px touch target
  const lights = Array.from({ length: 15 }, (_, i) => i + 2).map(n => {
    const widest = n < 8 ? (n - 1) * SEPARATION + 34 + 2 * CLEAR : 8 * SEPARATION + 2 * CLEAR;
    return `#bmiyk[data-wide] mt-beat-lights[beats-per-bar="${n}"]:not([columns]) > #trckf{width:100%;max-width:${widest}px;box-sizing:border-box;margin-left:auto !important;margin-right:auto !important;padding-left:${CLEAR}px !important;padding-right:${CLEAR}px !important}`;
  }).join("\n");
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-wide-window">${css}\n${lights}</style>`);

  addEventListener("DOMContentLoaded", () => {
    const screen = document.getElementById("bmiyk");
    const column = document.getElementById("vcntr");
    if (!(parseFloat(screen?.style.width) >= 600)) return;
    screen.dataset.wide = "";
    const transport = column?.querySelector(":scope > mt-transport-row");
    if (!transport) return;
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
