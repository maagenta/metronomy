// 0.3.1 BPM readout: <mt-bpm-readout bpm="74"></mt-bpm-readout>
// The tempo, large, with the -1 / +1 and -5 / +5 buttons (0.0.5) on either side
// (UI-SPEC §2.2). The tempo stands alone between them; there are no neighbouring
// tempos beside it.
//   bpm             the tempo (default 74).
//   bpm-size        font size of the tempo (default 64px).
//   style           added to the block's own style.
// For a screen reader the tempo is one thing, "Tempo, 74 BPM, Adagio", moved one at a time with the
// arrows or a swipe (ADR-0053).

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-bpm-readout{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-bpm-readout">${css}</style>`);

  customElements.define("mt-bpm-readout", class extends HTMLElement {
    static observedAttributes = ["bpm", "bpm-size", "style"];
    connectedCallback() {
      this.render();
      if (this.wired) return;
      this.wired = true;
      this.addEventListener("keydown", e => {
        const step = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key];
        if (!step || !e.target.closest('[role="spinbutton"]')) return;
        e.preventDefault();
        this.show(Math.min(300, Math.max(1, this.shown + step)));
      });
    }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    // A tempo written in place, so that the focus stays, with the slider and the marking following.
    show(bpm) {
      this.shown = bpm;
      const at = id => this.querySelector(id);
      at("#loyhq").textContent = bpm;
      const tempo = at("#zjiwk");
      tempo.setAttribute("aria-valuenow", bpm);
      tempo.setAttribute("aria-valuetext", `${bpm} BPM, ${mt.tempoMarking(bpm)}`);
      document.querySelectorAll("mt-tempo-slider, mt-tempo-marking").forEach(el => el.setAttribute("bpm", bpm));
    }
    render() {
      const bpm = Number(this.getAttribute("bpm") ?? 74);
      const big = this.getAttribute("bpm-size") ?? "64px";
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      this.shown = bpm;
      const tempo = this.closest("#obart") ? "" : ` role="spinbutton" tabindex="0" aria-label="Tempo" aria-valuemin="1" aria-valuemax="300" aria-valuenow="${bpm}" aria-valuetext="${bpm} BPM, ${mt.tempoMarking(bpm)}"`;
      this.innerHTML = `<div id='kzkwk' style="display: grid; grid-template-columns: 60px 1fr 60px; column-gap: 40px; row-gap: 40px; align-items: center; width: 280px; margin: 24px auto 0; flex-shrink: 0${more}">
${mt.stepButton({ label: "-1" })}
<div id='zjiwk'${tempo} style="grid-row: span 2; text-align: center; display: flex; flex-direction: column; align-items: center; justify-content: center; line-height: 1">
<div id='loyhq' aria-hidden="true" style="font-size: ${big}; font-weight: 300">${bpm}</div>
</div>
${mt.stepButton({ label: "+1" })}
${mt.stepButton({ label: "-5" })}
${mt.stepButton({ label: "+5" })}
</div>`;
    }
  });
})();
