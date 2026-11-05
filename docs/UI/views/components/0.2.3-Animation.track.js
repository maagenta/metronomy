// 0.2.3 Animation track: <mt-animation-track playing bpm="74"></mt-animation-track>
// The line under the beat lights; while playing, a ball crosses it once per beat.
//   playing  show the ball, swinging left → right → left …
//   bpm      the tempo of the swing (default 74).
//   style    added to the track's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-animation-track{display:contents !important}
@keyframes metro-zig{from{left:0}to{left:calc(100% - 34px)}}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-animation-track">${css}</style>`);

  customElements.define("mt-animation-track", class extends HTMLElement {
    static observedAttributes = ["playing", "bpm", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const bpm = Number(this.getAttribute("bpm") ?? 74);
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      // One beat = one swing across the track (left → right → left …).
      const beatSec = (60 / Math.max(1, bpm)).toFixed(3);
      const ball = this.hasAttribute("playing")
        ? `
<div id='idzrd' style="position: absolute; left: 0; top: 0; width: 34px; height: 34px; box-sizing: border-box; border-radius: 50%; background: rgb(216, 23, 13); border: 3px solid rgba(78, 18, 15, 0.45); animation: metro-zig ${beatSec}s linear infinite alternate"></div>`
        : "";
      this.innerHTML = `<div id='nrbzg' style="position: relative; height: 34px; margin: 40px 32px 0; flex-shrink: 0${more}">
<div id='byezh' style="position: absolute; left: 0; right: 0; top: 16px; height: 2px; background: #3a3a38"></div>${ball}
</div>`;
    }
  });
})();
