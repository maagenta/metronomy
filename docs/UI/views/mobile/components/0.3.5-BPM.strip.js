// 0.3.5 BPM strip: <mt-bpm-strip bpm="74"></mt-bpm-strip>
// The − BPM + strip across the bottom of the rhythm editor (views.md 2.1). Mobile only: the web has its
// own (web-tablet/components/0.3.5-BPM.strip.js), whose number is a field the keys type into.
//   bpm    the tempo (default 74).
//   style  added to the strip's own style.
// − and + are buttons, "Tempo down 1" and "Tempo up 1", and the number is the tempo, moved with the
// arrows or a swipe (ADR-0053). A tap, Enter or an arrow changes the number in the mock.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("../../shared/components/subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-bpm-strip{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-bpm-strip">${css}</style>`);

  customElements.define("mt-bpm-strip", class extends HTMLElement {
    static observedAttributes = ["bpm", "style"];
    connectedCallback() {
      this.render();
      if (this.wired) return;
      this.wired = true;
      const by = target => target.closest("#mnsgn") ? -1 : target.closest("#plsgn") ? 1 : 0;
      this.addEventListener("click", e => { if (by(e.target)) this.step(by(e.target)); });
      this.addEventListener("keydown", e => {
        const arrow = e.target.closest("#bpmlb") ? { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key] : 0;
        const step = arrow || (e.key === "Enter" ? by(e.target) : 0);
        if (step) { e.preventDefault(); this.step(step); }
      });
    }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    // In place, so that the focus stays.
    step(by) {
      const field = this.querySelector("#bpmlb");
      const bpm = Math.min(300, Math.max(1, Number(field.textContent) + by));
      field.textContent = bpm;
      field.setAttribute("aria-valuenow", bpm);
      field.setAttribute("aria-valuetext", `${bpm} BPM, ${mt.tempoMarking(bpm)}`);
    }
    render() {
      const bpm = Number(this.getAttribute("bpm") ?? 74);
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      this.innerHTML = `<div id='tmpbr' style="position: relative; flex-shrink: 0; width: 390px; height: 94.444px; margin-top: 18.365px; background: #373633; z-index: 3; display: flex; align-items: flex-start${more}">
<div id='mnsgn' role="button" tabindex="0" aria-label="Tempo down 1" style="position: relative; width: 126.404px; margin-top: 22.516px; font-size: 64px; font-weight: 300; line-height: 1; color: #f2f2f2; text-box: trim-both cap alphabetic; text-align: center; ">-</div>
<div id='bpmlb' role="spinbutton" tabindex="0" aria-label="Tempo" aria-valuemin="1" aria-valuemax="300" aria-valuenow="${bpm}" aria-valuetext="${bpm} BPM, ${mt.tempoMarking(bpm)}" style="position: relative; width: 127.184px; margin-top: 22.516px; font-size: 64px; font-weight: 300; line-height: 1; color: #f2f2f2; text-box: trim-both cap alphabetic; text-align: center; ">${bpm}</div>
<div id='plsgn' role="button" tabindex="0" aria-label="Tempo up 1" style="position: relative; width: 110.824px; margin-top: 19.696px; font-size: 64px; font-weight: 300; line-height: 1; color: #f2f2f2; text-box: trim-both cap alphabetic; text-align: center; ">+</div>
</div>`;
    }
  });
})();
