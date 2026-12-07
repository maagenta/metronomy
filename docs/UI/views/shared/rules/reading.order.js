// The order in which a screen reader and Tab go through the Metronome and Pattern tabs (ADR-0053,
// item 3): the lights or the mini-grid, the tempo, the metre, the transport, the actions, then the
// view's options (hide the controls, full screen). The tabs are read where they are seen: first on
// the web, at the top, and last on the phone, at the bottom.
//
// The views write their elements as they are seen, so this moves them, once the page is read, into
// the order they are read, and the CSS puts each back where it is seen. A change in the layout of the
// bar (web) or of the column (phone) has to be made here too, or something moves without a word.
// Whoever copies a view to write the app takes the order from here, not from the view's file.

addEventListener("DOMContentLoaded", () => {
  const screen = document.getElementById("bmiyk");
  if (!screen) return;
  const css = document.createElement("style");
  css.dataset.mock = "reading-order";
  css.textContent = `
/* Phone, the column of the two tabs, the one with the chevron: it stays between the tempo marking and
   the rows it hides. */
#vcntr:has(> mt-collapse-chevron) > mt-collapse-chevron > #mlvsi{order:1}
#vcntr:has(> mt-collapse-chevron) > :is(mt-stats-row, mt-tempo-percent-buttons, mt-transport-row, mt-action-row) > *{order:2}
/* Phone, a wide window: the two rows of the rule wide.window.js (mobile/rules/), read as the rows are
   written, the tempo % buttons first while playing. */
#vcntr:has(> mt-collapse-chevron) > #wdrws{order:2}
/* Web, the bar in one row: the actions, the transport, the metre, the tempo, Tap tempo. Upright, 0.9.3
   places each of them itself. */
@media (orientation: landscape) and (min-width: 1280px){
#mnbar > mt-action-row > *{order:1}
#mnbar > span[style*="width: 1px"]{order:2}
#mnbar > mt-transport-row > *{order:3}
#mnbar > span[style*="flex: 1"]{order:4}
#mnbar #olkmq, #mnbar #crfxj, #mnbar > div:has(mt-tempo-percent-buttons){order:5}
#mnbar > #mntmp{order:6}
#mnbar #oxetz{order:7 !important}
}
@media (max-width: 719px){
/* The tempo % buttons keep the row over the tempo's. */
#mnbar > div:has(mt-tempo-percent-buttons){order:-1}
}`;
  document.head.appendChild(css);

  const bar = document.getElementById("mnbar");
  if (bar) {
    const child = s => bar.querySelector(":scope > " + s);
    for (const el of [child("#mntmp"), child("mt-stats-row") ?? child("div:has(mt-tempo-percent-buttons)"), child("mt-transport-row"), child("mt-action-row"), child("#mntab")])
      if (el) bar.appendChild(el);
  }
  const column = document.getElementById("vcntr");
  const chevron = column?.querySelector(":scope > mt-collapse-chevron");
  if (chevron) column.appendChild(chevron);
  // Full screen last: after the bar on the web, before the tabs on the phone.
  const full = screen.querySelector(":scope > mt-full-screen-button");
  if (full) screen.insertBefore(full, screen.querySelector(":scope > mt-bottom-bar"));
});
