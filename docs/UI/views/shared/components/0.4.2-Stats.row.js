// 0.4.2 Stats row: <mt-stats-row beats-per-bar="4" clicks-per-beat="1"></mt-stats-row>
// Beats/bar · Clicks/beat · Tap tempo, while stopped (UI-SPEC §2.2). Beats/bar and
// Clicks/beat are dropdowns (0.0.16), each listing 1 to 16: the 16 is set here.
// The labels are small light capitals, 12 px, 3 px apart; as the spacing also follows the last
// letter, the same padding on the left keeps each word centred over its number.
//   beats-per-bar    the chosen beats per bar, 1 to 16 (default 4).
//   clicks-per-beat  the chosen clicks per beat, 1 to 16 (default 1).
//   style            added to the row's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-stats-row{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-stats-row">${css}</style>`);

  customElements.define("mt-stats-row", class extends HTMLElement {
    static observedAttributes = ["beats-per-bar", "clicks-per-beat", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      // The component defines the range: 1 to 16 is the most beats or clicks there can be.
      const range = Array.from({ length: 16 }, (_, i) => i + 1);
      const beatsPerBar = Math.max(1, Math.min(16, Math.floor(Number(this.getAttribute("beats-per-bar") ?? 4))));
      const clicksPerBeat = Math.max(1, Math.min(16, Math.floor(Number(this.getAttribute("clicks-per-beat") ?? 1))));
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      this.innerHTML = `<div id='ahugx' style="display: grid; grid-template-columns: 1fr 1fr 1fr; text-align: center; margin-top: 10px; flex-shrink: 0${more}">
<div id='olkmq'><div id='ugbfs' style="font-size: 12px; font-weight: 300; text-transform: uppercase; letter-spacing: 3px; padding-left: 3px; white-space: nowrap; color: #bdbdbd">Beats/bar</div>${mt.dropdown({ label: "Beats per bar", options: range, selected: beatsPerBar })}</div>
<div id='crfxj'><div id='clsne' style="font-size: 12px; font-weight: 300; text-transform: uppercase; letter-spacing: 3px; padding-left: 3px; white-space: nowrap; color: #bdbdbd">Clicks/beat</div>${mt.dropdown({ label: "Clicks per beat", options: range, selected: clicksPerBeat })}</div>
<div id='oxetz'><div id='qtfjw' style="font-size: 12px; font-weight: 300; text-transform: uppercase; letter-spacing: 3px; padding-left: 3px; white-space: nowrap; color: #bdbdbd">Tap tempo</div>
<button aria-label="Tap tempo" style="display: block; margin: 6px auto 0; padding: 0; width: 48px; height: 32px; background: none; border: 0; color: #9a9a9a"><svg width="40" height="32" viewBox="0 0 40 32" style="display: block; margin: 0 auto" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><ellipse cx="18" cy="14" rx="15" ry="7"></ellipse><path d="M3 14v10c0 4 7 7 15 7s15-3 15-7V14"></path><path d="M8 13l30-10M10 15l28-9"></path></svg></button>
</div>
</div>`;
    }
  });
})();
