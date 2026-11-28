// 0.3.5 BPM strip: <mt-bpm-strip bpm="74"></mt-bpm-strip>
// The − BPM + strip across the bottom of the rhythm editor (views.md 2.1). Mobile only: the web has its
// own (web-tablet/components/0.3.5-BPM.strip.js), whose number is a field the keys type into.
//   bpm    the tempo (default 74).
//   style  added to the strip's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("../../shared/components/subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-bpm-strip{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-bpm-strip">${css}</style>`);

  customElements.define("mt-bpm-strip", class extends HTMLElement {
    static observedAttributes = ["bpm", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const bpm = Number(this.getAttribute("bpm") ?? 74);
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      this.innerHTML = `<div id='tmpbr' style="position: relative; flex-shrink: 0; width: 390px; height: 94.444px; margin-top: 18.365px; background: #373633; z-index: 3; display: flex; align-items: flex-start${more}">
<div id='mnsgn' style="position: relative; width: 126.404px; margin-top: 22.516px; font-size: 64px; font-weight: 300; line-height: 1; color: #f2f2f2; text-box: trim-both cap alphabetic; text-align: center; ">-</div>
<div id='bpmlb' style="position: relative; width: 127.184px; margin-top: 22.516px; font-size: 64px; font-weight: 300; line-height: 1; color: #f2f2f2; text-box: trim-both cap alphabetic; text-align: center; ">${bpm}</div>
<div id='plsgn' style="position: relative; width: 110.824px; margin-top: 19.696px; font-size: 64px; font-weight: 300; line-height: 1; color: #f2f2f2; text-box: trim-both cap alphabetic; text-align: center; ">+</div>
</div>`;
    }
  });
})();
