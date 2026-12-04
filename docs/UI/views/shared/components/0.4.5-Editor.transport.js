// 0.4.5 Editor transport: <mt-editor-transport beats-per-bar="7" clicks-per-beat="3" playing></mt-editor-transport>
// Beats/bar · Play (0.0.7) · Clicks/beat, under the grid in the rhythm editor (views.md 2.1).
//   beats-per-bar    1 to 16 (default 4).
//   clicks-per-beat  1 to 16 (default 1).
//   playing          Stop in place of Play.
//   accent           colour of the Play / Stop button (default #ff5722).
//   style            added to the row's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-editor-transport{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-editor-transport">${css}</style>`);

  customElements.define("mt-editor-transport", class extends HTMLElement {
    static observedAttributes = ["beats-per-bar", "clicks-per-beat", "playing", "accent", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const beatsPerBar = Math.max(1, Math.min(16, Math.floor(Number(this.getAttribute("beats-per-bar") ?? 4))));
      const clicksPerBeat = Math.max(1, Math.min(16, Math.floor(Number(this.getAttribute("clicks-per-beat") ?? 1))));
      const playing = this.hasAttribute("playing");
      const accent = this.getAttribute("accent") ?? '#ff5722';
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      this.innerHTML = `<div id='crow' style="position: relative; display: flex; align-items: flex-start; flex-shrink: 0; height: 66px; margin: 26.423px 14.024px 0 0${more}">
<div id='olkmq' style="position: relative; flex-shrink: 0; width: 120px; margin: 4.53px 0 0 0.153px; text-align: center">
<div id='ugbfs' style="font-size: 12px; font-weight: 300; text-transform: uppercase; letter-spacing: 3px; padding-left: 3px; white-space: nowrap; color: #bdbdbd; line-height: 1; text-box: trim-both cap alphabetic">Beats/bar</div>
<div id='dxdck' style="font-size: 30px; line-height: 1; color: #f2f2f2; text-box: trim-both cap alphabetic; margin-top: 21px">${beatsPerBar}</div>
</div>
${mt.playButton({ playing, accent, id: "zayxs", style: "position: relative; flex-shrink: 0; margin-left: 37.5px; padding: 0" })}
<div id='crfxj' style="position: relative; flex-shrink: 0; width: 120px; margin: 4.53px 0 0 auto; text-align: center">
<div id='clsne' style="font-size: 12px; font-weight: 300; text-transform: uppercase; letter-spacing: 3px; padding-left: 3px; white-space: nowrap; color: #bdbdbd; line-height: 1; text-box: trim-both cap alphabetic">Clicks/beat</div>
<div id='ixucc' style="font-size: 30px; line-height: 1; color: #f2f2f2; text-box: trim-both cap alphabetic; margin-top: 14.84px; position: relative; left: -6.576px">${clicksPerBeat}</div>
</div>
</div>`;
    }
  });
})();
