// 0.3.2 Tempo slider: <mt-tempo-slider bpm="74"></mt-tempo-slider>
// The track and its thumb, from 20 to 240 BPM (UI-SPEC §2.2).
//   bpm    the tempo the thumb sits on (default 74).
//   style  added to the slider's own style.
// For a screen reader it is "Tempo slider", with the tempo and its name; the arrows move it one at a
// time (ADR-0053).

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-tempo-slider{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-tempo-slider">${css}</style>`);

  customElements.define("mt-tempo-slider", class extends HTMLElement {
    static observedAttributes = ["bpm", "style"];
    connectedCallback() {
      this.render();
      if (this.wired) return;
      this.wired = true;
      this.addEventListener("keydown", e => {
        const step = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key];
        if (!step) return;
        e.preventDefault();
        const bpm = Math.min(300, Math.max(1, Number(this.getAttribute("bpm") ?? 74) + step));
        this.setAttribute("bpm", bpm);
        this.querySelector("#wwuoc").focus();
        document.querySelectorAll("mt-bpm-readout").forEach(el => el.show(bpm));
        document.querySelectorAll("mt-tempo-marking").forEach(el => el.setAttribute("bpm", bpm));
      });
    }
    attributeChangedCallback() {
      if (!this.isConnected) return;
      const focused = this.contains(document.activeElement);
      this.render();
      if (focused) this.querySelector("#wwuoc").focus();
    }
    render() {
      const bpm = Number(this.getAttribute("bpm") ?? 74);
      const pct = Math.max(0, Math.min(100, ((bpm - 20) / (240 - 20)) * 100));
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      const said = this.closest("#obart") ? "" : ` role="slider" tabindex="0" aria-label="Tempo slider" aria-valuemin="1" aria-valuemax="300" aria-valuenow="${bpm}" aria-valuetext="${bpm} BPM, ${mt.tempoMarking(bpm)}"`;
      this.innerHTML = `<div id='wwuoc'${said} style="position: relative; height: 24px; margin: 18px 18px 0; flex-shrink: 0${more}">
<div id='aefwd' style="position: absolute; left: 0; right: 0; top: 11px; height: 2px; background: #5a5a58"></div>
<div id='kglll' style="position: absolute; left: 0; width: ${pct}%; top: 11px; height: 2px; background: #6bb7d9"></div>
<div id='vduwd' style="position: absolute; left: ${pct}%; top: 5px; width: 14px; height: 14px; margin-left: -7px; border-radius: 50%; background: #6bb7d9"></div>
</div>`;
    }
  });
})();
