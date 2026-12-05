// 0.3.5 BPM strip, web: <mt-bpm-strip bpm="74"></mt-bpm-strip>
// The − BPM + of the web: in the bar of the Metronome and Pattern tabs (1, 2, 3), in the bar of the
// rhythm editor (2.1), and under Play in the preset editor (4.3 and those under it). The same strip as the mobile one (mobile/components/0.3.5-BPM.strip.js), its
// parts centred, but the number is a field the keys type into, so the web has no BPM entry (1.9):
// - A click on the number, or Tab to it, selects it; the digits typed replace it, three at most;
//   letters are not taken.
// - Enter, Tab or a click elsewhere applies it, kept between 1 and `max`; Esc puts the old one back.
// - While it has the focus, ↑ and ↓ move it by 1, Page Up and Page Down by 5.
// - − and + beside it move it by 1.
// Each new tempo is the `bpm` attribute and a `change` event that bubbles, with { bpm } as its
// detail, so the page can make the slider and the tempo marking follow. While the field has the
// focus only its text changes; the strip is drawn again once the focus has left it.
//   bpm     the tempo (default 74).
//   max     the highest tempo it takes: the Maximum BPM preference (default 300).
//   typing  draws the field as it is while being typed in, holding that text, framed in blue with
//           the cursor after it, as the mock's #typing of view 1 shows it.
//   style   added to the strip's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("../../shared/components/subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-bpm-strip{display:contents !important}
mt-bpm-strip #bpmlb{cursor:text;caret-color:#6bb7d9}
mt-bpm-strip #bpmlb:focus,mt-bpm-strip #bpmlb[data-typing]{outline:none;background:#282725;box-shadow:inset 0 0 0 3px #6bb7d9}
mt-bpm-strip #mnsgn:hover,mt-bpm-strip #plsgn:hover{color:#ffffff !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-bpm-strip">${css}</style>`);

  const STEPS = { ArrowUp: 1, ArrowDown: -1, PageUp: 5, PageDown: -5 };
  const part = "position: relative; font-size: 64px; font-weight: 300; line-height: 1; color: #f2f2f2; text-box: trim-both cap alphabetic; text-align: center";
  const sign = `${part}; padding: 0; background: none; border: 0; font-family: inherit; cursor: pointer`;

  customElements.define("mt-bpm-strip", class extends HTMLElement {
    static observedAttributes = ["bpm", "max", "typing", "style"];
    connectedCallback() {
      this.render();
      if (this.wired) return;
      this.wired = true;
      // The listeners sit on the tag, which stays when the strip is drawn again.
      this.addEventListener("click", e => {
        if (e.target.closest("#mnsgn")) this.set(this.bpm - 1);
        if (e.target.closest("#plsgn")) this.set(this.bpm + 1);
      });
      this.addEventListener("focusin", e => { if (e.target === this.field) getSelection().selectAllChildren(this.field); });
      this.addEventListener("beforeinput", e => {
        if (e.target !== this.field || !e.inputType.startsWith("insert")) return;
        const chosen = getSelection().toString().length;
        if (!/^[0-9]+$/.test(e.data ?? "") || this.field.textContent.length - chosen >= 3) e.preventDefault();
      });
      this.addEventListener("keydown", e => {
        if (e.target !== this.field) return;
        const step = STEPS[e.key];
        if (step) { e.preventDefault(); this.set((parseInt(this.field.textContent, 10) || this.bpm) + step); }
        else if (e.key === "Enter") { e.preventDefault(); this.field.blur(); }
        else if (e.key === "Escape") { this.field.textContent = this.bpm; this.field.blur(); }
      });
      this.addEventListener("focusout", e => {
        if (e.target !== this.field) return;
        const typed = parseInt(this.field.textContent, 10);
        setTimeout(() => this.set(Number.isNaN(typed) ? this.bpm : typed));   // once the focus has left
      });
    }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    get bpm() { return Number(this.getAttribute("bpm") ?? 74); }
    get max() { return Number(this.getAttribute("max") ?? 300); }
    get field() { return this.querySelector("#bpmlb"); }
    set(value) {
      const bpm = Math.min(this.max, Math.max(1, Math.round(value)));
      if (document.activeElement === this.field) {
        this.field.textContent = bpm;
        this.field.setAttribute("aria-valuenow", bpm);
        this.field.setAttribute("aria-valuetext", `${bpm} BPM, ${mt.tempoMarking(bpm)}`);
        getSelection().selectAllChildren(this.field);
      }
      const changed = bpm !== this.bpm;
      this.setAttribute("bpm", bpm);
      if (changed) this.dispatchEvent(new CustomEvent("change", { bubbles: true, detail: { bpm } }));
    }
    render() {
      // Not under the cursor: the field keeps what is being typed until the focus leaves it.
      if (this.field && document.activeElement === this.field) return;
      const bpm = this.bpm;
      const typing = this.getAttribute("typing");
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      const caret = `<span aria-hidden="true" style="display: inline-block; width: 4px; height: 0.74em; margin-left: 4px; background: #6bb7d9; vertical-align: baseline"></span>`;
      this.innerHTML = `<div id='tmpbr' style="position: relative; flex-shrink: 0; width: 390px; height: 94.444px; margin-top: 18.365px; background: #373633; z-index: 3; display: flex; align-items: center; justify-content: center${more}">
<button id='mnsgn' aria-label="Tempo down 1" style="${sign}; width: 126.404px">-</button>
<div id='bpmlb' contenteditable="true" role="spinbutton" tabindex="0" inputmode="numeric" aria-label="Tempo" aria-valuemin="1" aria-valuemax="${this.max}" aria-valuenow="${bpm}" aria-valuetext="${bpm} BPM, ${mt.tempoMarking(bpm)}"${typing != null ? " data-typing" : ""} style="${part}; width: 127.184px; padding: 14px 0; border-radius: 14px">${typing != null ? typing + caret : bpm}</div>
<button id='plsgn' aria-label="Tempo up 1" style="${sign}; width: 110.824px">+</button>
</div>`;
    }
  });
})();
