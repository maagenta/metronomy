// 0.8.4 Latency control: <mt-latency-control output="Phone speaker" value="0"></mt-latency-control>
// The body of Audio latency (5.2.3): the name of the active output, the offset large, and under it a
// slider from −200 to +500 ms with a Play button beside it, to hear the click while adjusting
// (PREFERENCES Latency offset, UI-SPEC §4.5). The slider edits that output's offset only.
//   output   the active output: Phone speaker, Wired or USB, Bluetooth, or its name.
//   value    the offset in ms; positive shows each beat later (default 0).
//   playing  Stop in place of Play, and the click sounding.
//   style    added to the control's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-latency-control{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-latency-control">${css}</style>`);

  customElements.define("mt-latency-control", class extends HTMLElement {
    static observedAttributes = ["output", "value", "playing", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const value = Number(this.getAttribute("value") ?? 0);
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      const sign = value > 0 ? "+" : value < 0 ? "−" : "";
      this.innerHTML = `<div style="padding: 8px 20px 0${more}">
<div style="display: flex; align-items: center; gap: 10px; color: #bdbdbd; font-size: 15px"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#6bb7d9" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h4l5 4v-13l-5 4z"></path><path d="M16.5 9a4 4 0 0 1 0 6"></path></svg>Output <span style="color: #f2f2f2">${this.getAttribute("output") ?? "Phone speaker"}</span></div>
<div aria-live="polite" style="margin-top: 20px; text-align: center; font-size: 44px; font-weight: 500; color: #6bb7d9">${sign}${Math.abs(value)} ms</div>
<div style="display: flex; align-items: center; gap: 12px; margin-top: 12px">
${mt.playButton({ playing: this.hasAttribute("playing"), style: "width: 56px; height: 56px; flex-shrink: 0" })}
<div style="flex: 1; min-width: 0">${mt.slider({ label: "Latency offset", value, min: -200, max: 500, style: "flex: none; width: 100%" })}<div style="display: flex; justify-content: space-between; margin-top: -4px; font-size: 13px; color: #9a9a9a"><span>−200 ms</span><span>0</span><span>+500 ms</span></div></div>
</div>
</div>`;
    }
  });
})();
