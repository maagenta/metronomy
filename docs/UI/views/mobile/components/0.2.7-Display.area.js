// 0.2.7 Display area: <mt-display-area><mt-beat-lights beats-per-bar="4"></mt-beat-lights></mt-display-area>
// The top of the Metronome and Pattern tabs on the phone: the counters, the beat lights or the
// mini-grid, and the animation track, written inside it in that order. It has one height whatever it
// holds, so the tempo and the controls under it are at the same place in every view (ADR-0059).
//   - Without counters, what it holds is centred between the drawing of the full-screen button
//     (45 px from the top) and the tempo's numbers: as much room above as below.
//   - With counters, they take the button's line, and the rest is centred between them and the
//     numbers. The mini-grid is then 136 px high at most, not 150 (--grid-max, read by 0.2.4).
// The rule sets the margins of what it holds and of the tempo readout after it, over their own: the
// views give them none.
// The mockups are 390 × 844, where the area is 221 px high.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("../../shared/components/subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  // 49.5 = 45, the bottom of the button's drawing, + 4.5, the room the readout's box has over its
  // numbers: the centre of what is left is halfway between the two drawings.
  const css = `
mt-display-area{display:flex;flex-direction:column;justify-content:center;height:221px;flex-shrink:0;box-sizing:border-box;padding-top:49.5px}
mt-display-area > mt-beat-lights > *{margin:0 !important}
mt-display-area > mt-mini-grid > *{margin:0 auto !important}
mt-display-area > mt-animation-track > *{margin:20px 32px 0 !important}
mt-display-area:has(> mt-counters-row){justify-content:flex-start;padding-top:12px;--grid-max:136}
mt-display-area > mt-counters-row > *{margin:0 32px !important}
mt-display-area:has(> mt-counters-row) > mt-beat-lights > *{margin:auto 0 !important}
mt-display-area:has(> mt-counters-row) > mt-mini-grid > *{margin:auto !important}
mt-display-area:has(> mt-counters-row):has(> mt-animation-track) > mt-beat-lights > *{margin:auto 0 0 !important}
mt-display-area:has(> mt-counters-row) > mt-animation-track > *{margin:12px 32px auto !important}
mt-display-area + mt-bpm-readout > *{margin-top:0 !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-display-area">${css}</style>`);

  // Nothing to draw: it holds what is written inside it.
  customElements.define("mt-display-area", class extends HTMLElement {});
})();
