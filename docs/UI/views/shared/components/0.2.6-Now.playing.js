// 0.2.6 Now playing: <mt-now-playing position="2" count="5" name="Slow blues" bpm="74" beats-per-bar="4"></mt-now-playing>
// Live mode's current item, over the beat display (UI-SPEC §6): its place in the setlist,
// its name, large, and its tempo and beats per bar, worded as the preset row words them (0.5.3).
//   position, count  the item's place and the number of items, drawn as 2 / 5.
//   name             the preset's name, on one line of fixed height, so a name never moves the
//                    lights: the longer it is, the smaller the type, from 32 down to 22 px, as
//                    the countdown does (0.0.11); past that it is cut with ….
//   bpm              its tempo (default 74).
//   beats-per-bar    its beats per bar (default 4).
//   style            added to the block's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-now-playing{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-now-playing">${css}</style>`);

  customElements.define("mt-now-playing", class extends HTMLElement {
    static observedAttributes = ["position", "count", "name", "bpm", "beats-per-bar", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const position = this.getAttribute("position") ?? 1;
      const count = this.getAttribute("count") ?? 1;
      const name = this.getAttribute("name") ?? "";
      const size = name.length <= 18 ? 32 : name.length <= 21 ? 28 : name.length <= 25 ? 24 : 22;
      const beats = Number(this.getAttribute("beats-per-bar") ?? 4);
      const detail = `${this.getAttribute("bpm") ?? 74} bpm, ${beats} ${beats === 1 ? "beat" : "beats"} per bar`;
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      this.innerHTML = `<div id='nwply' style="text-align: center; padding: 0 24px; margin-top: 16px; flex-shrink: 0${more}">
<div id='nwpos' aria-label="Item ${position} of ${count}" style="font-size: 16px; color: #9a9a9a; font-variant-numeric: tabular-nums">${position} / ${count}</div>
<div id='nwnam' style="height: 38px; margin-top: 6px; font-size: ${size}px; font-weight: 500; line-height: 38px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${name}</div>
<div id='nwdet' style="margin-top: 6px; font-size: 18px; color: #bdbdbd">${detail}</div>
</div>`;
    }
  });
})();
