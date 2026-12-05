// 0.3.3 Tempo marking: <mt-tempo-marking bpm="74"></mt-tempo-marking>
// The Italian name of the tempo (Adagio, Allegro…), right-aligned, in Lobster
// (0.0.10; UI-SPEC §2.2).
//   bpm    the tempo (default 74).
//   style  added to the marking's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-tempo-marking{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-tempo-marking">${css}</style>`);

  const marks = [[20,'Larghissimo'],[40,'Grave'],[60,'Largo'],[66,'Larghetto'],[76,'Adagio'],[108,'Andante'],[120,'Moderato'],[156,'Allegro'],[176,'Vivace'],[200,'Presto'],[999,'Prestissimo']];

  // The name of a tempo, also for the screen reader's words of what shows it.
  mt.tempoMarking = bpm => (marks.find(m => bpm < m[0]) || marks[marks.length - 1])[1];

  customElements.define("mt-tempo-marking", class extends HTMLElement {
    static observedAttributes = ["bpm", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const bpm = Number(this.getAttribute("bpm") ?? 74);
      const marking = mt.tempoMarking(bpm);
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      // Not read on its own: it goes with the tempo (ADR-0053).
      this.innerHTML = `<span id='mqyaa' aria-hidden="true" style="display: block; text-align: right; padding: 0 16px; font-family: 'Lobster', cursive; -webkit-text-stroke: 0.6px #282725; font-size: 18px; margin-top: 0px; flex-shrink: 0${more}">${marking}</span>`;
    }
  });
})();
