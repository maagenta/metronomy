// 0.2.2 Beat lights: <mt-beat-lights beats-per-bar="4" muted="3" playing bpm="74"></mt-beat-lights>
// One light per beat (UI-SPEC §2.2). Each is a button that says its number and state, "Beat 1,
// accented" (ADR-0053); where the lights only show, as in Live mode, it is a picture with those
// words, and in the onboarding's pictures nothing.
//   beats-per-bar  1 to 16 (default 4). Up to 7 share one row; one light is centred.
//                  From 8 the row is compact: 8 columns across the full width,
//                  and 9 to 16 wrap to a second row 24 px below.
//   accents        the accented beats, by number (default "1": a new pattern accents beat 1, ME-5).
//                  A light's colour is its beat's state, wherever it is: accented in the accent
//                  colour, orange; normal in the beat colour, yellow; muted grey (Sound colours).
//   muted          the muted beats, by number: "3", or "2 4".
//   playing        the current beat grows and gets a white ring, one beat after
//                  another at bpm; with one beat per bar it pulses.
//   bpm            the tempo of that animation (default 74).
//   current        a still frame: that beat, by number, drawn as the one being played, grown with its
//                  white ring, with no animation (1.14).
//   columns        at most that many lights a row, in as many rows as it takes, all of one size, the
//                  last row starting at the left; for full screen (1.15): 4 on the phone, 8 on the
//                  web. Without it, the rows above.
//   style          added to the row's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-beat-lights{display:contents !important}
/* Current-beat highlight: beat-hl-N is on for the first 1/N of an N-beat cycle. */
/* One beat per bar: the light is on for the first half of every beat, so it pulses. */
@keyframes beat-hl-1{0%,49.99%{transform:scale(1.2);box-shadow:0 0 0 3px var(--ring),0 0 0 6px #f2f2f2}50.00%,100%{transform:scale(1);box-shadow:0 0 0 3px var(--ring)}}
@keyframes beat-hl-2{0%,49.99%{transform:scale(1.2);box-shadow:0 0 0 3px var(--ring),0 0 0 6px #f2f2f2}50.00%,100%{transform:scale(1);box-shadow:0 0 0 3px var(--ring)}}
@keyframes beat-hl-3{0%,33.32%{transform:scale(1.2);box-shadow:0 0 0 3px var(--ring),0 0 0 6px #f2f2f2}33.33%,100%{transform:scale(1);box-shadow:0 0 0 3px var(--ring)}}
@keyframes beat-hl-4{0%,24.99%{transform:scale(1.2);box-shadow:0 0 0 3px var(--ring),0 0 0 6px #f2f2f2}25.00%,100%{transform:scale(1);box-shadow:0 0 0 3px var(--ring)}}
@keyframes beat-hl-5{0%,19.99%{transform:scale(1.2);box-shadow:0 0 0 3px var(--ring),0 0 0 6px #f2f2f2}20.00%,100%{transform:scale(1);box-shadow:0 0 0 3px var(--ring)}}
@keyframes beat-hl-6{0%,16.66%{transform:scale(1.2);box-shadow:0 0 0 3px var(--ring),0 0 0 6px #f2f2f2}16.67%,100%{transform:scale(1);box-shadow:0 0 0 3px var(--ring)}}
@keyframes beat-hl-7{0%,14.28%{transform:scale(1.2);box-shadow:0 0 0 3px var(--ring),0 0 0 6px #f2f2f2}14.29%,100%{transform:scale(1);box-shadow:0 0 0 3px var(--ring)}}
/* Compact rows, from 8 beats: the current beat grows 15 % with a 2 px ring. */
@keyframes beat-hl-8{0%,12.49%{transform:scale(1.15);box-shadow:0 0 0 3px var(--ring),0 0 0 5px #f2f2f2}12.50%,100%{transform:scale(1);box-shadow:0 0 0 3px var(--ring)}}
@keyframes beat-hl-9{0%,11.10%{transform:scale(1.15);box-shadow:0 0 0 3px var(--ring),0 0 0 5px #f2f2f2}11.11%,100%{transform:scale(1);box-shadow:0 0 0 3px var(--ring)}}
@keyframes beat-hl-10{0%,9.99%{transform:scale(1.15);box-shadow:0 0 0 3px var(--ring),0 0 0 5px #f2f2f2}10.00%,100%{transform:scale(1);box-shadow:0 0 0 3px var(--ring)}}
@keyframes beat-hl-11{0%,9.08%{transform:scale(1.15);box-shadow:0 0 0 3px var(--ring),0 0 0 5px #f2f2f2}9.09%,100%{transform:scale(1);box-shadow:0 0 0 3px var(--ring)}}
@keyframes beat-hl-12{0%,8.32%{transform:scale(1.15);box-shadow:0 0 0 3px var(--ring),0 0 0 5px #f2f2f2}8.33%,100%{transform:scale(1);box-shadow:0 0 0 3px var(--ring)}}
@keyframes beat-hl-13{0%,7.68%{transform:scale(1.15);box-shadow:0 0 0 3px var(--ring),0 0 0 5px #f2f2f2}7.69%,100%{transform:scale(1);box-shadow:0 0 0 3px var(--ring)}}
@keyframes beat-hl-14{0%,7.13%{transform:scale(1.15);box-shadow:0 0 0 3px var(--ring),0 0 0 5px #f2f2f2}7.14%,100%{transform:scale(1);box-shadow:0 0 0 3px var(--ring)}}
@keyframes beat-hl-15{0%,6.66%{transform:scale(1.15);box-shadow:0 0 0 3px var(--ring),0 0 0 5px #f2f2f2}6.67%,100%{transform:scale(1);box-shadow:0 0 0 3px var(--ring)}}
@keyframes beat-hl-16{0%,6.24%{transform:scale(1.15);box-shadow:0 0 0 3px var(--ring),0 0 0 5px #f2f2f2}6.25%,100%{transform:scale(1);box-shadow:0 0 0 3px var(--ring)}}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-beat-lights">${css}</style>`);

  customElements.define("mt-beat-lights", class extends HTMLElement {
    static observedAttributes = ["beats-per-bar", "accents", "muted", "playing", "bpm", "current", "columns", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const bpm = Number(this.getAttribute("bpm") ?? 74);
      const n = Math.max(1, Math.min(16, Math.floor(Number(this.getAttribute("beats-per-bar") ?? 4))));
      const muted = (this.getAttribute("muted") ?? "").split(/[\s,]+/).filter(Boolean).map(Number);
      const accents = (this.getAttribute("accents") ?? "1").split(/[\s,]+/).filter(Boolean).map(Number);
      const playing = this.hasAttribute("playing");
      const current = Number(this.getAttribute("current") ?? 0);
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      // Each beat lights up in turn, once per beat at the current bpm (see @keyframes beat-hl-N).
      const beatSecN = 60 / Math.max(1, bpm);
      const cycleSec = (n * beatSecN).toFixed(3);
      let lights = "";
      for (let i = 0; i < n; i++) {
        const a = accents.includes(i + 1);
        const m = muted.includes(i + 1);
        const bg = m ? '#7d7d7d' : (a ? '#f07a12' : '#e3cf1a');
        const ring = m ? '#4d4d4d' : (a ? '#8a3a06' : '#7a6a08');
        const delay = (i * beatSecN).toFixed(3);
        const look = playing
          ? `background: ${bg}; --ring: ${ring}; box-shadow: 0 0 0 3px var(--ring); animation: beat-hl-${n} ${cycleSec}s linear ${delay}s infinite`
          : current === i + 1
          ? `background: ${bg}; transform: scale(${n >= 8 ? 1.15 : 1.2}); box-shadow: 0 0 0 3px ${ring}, 0 0 0 ${n >= 8 ? 5 : 6}px #f2f2f2`
          : `background: ${bg}; box-shadow: 0 0 0 3px ${ring}`;
        const said = `Beat ${i + 1}, ${m ? "muted" : a ? "accented" : "normal"}`;
        const [tag, role, reset] = this.closest("#obart") ? ["div", "", ""]
          : document.querySelector("mt-now-playing") ? ["div", ` role="img" aria-label="${said}"`, ""]
          : ["button", ` type="button" aria-label="${said}"`, "padding: 0; border: 0; cursor: pointer; "];
        lights += `
<${tag} id='mdzia'${role} style="${reset}width: 34px; height: 34px; border-radius: 50%; ${look}; display: flex; align-items: center; justify-content: center"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#333333" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display: ${m ? 'flex' : 'none'}"><path d="M4 9h4l5-4v14l-5-4H4z"></path><path d="M16 9l5 6M21 9l-5 6"></path></svg></${tag}>`;
      }
      const columns = Number(this.getAttribute("columns") ?? 0);
      const layout = columns > 0
        ? `display: grid; grid-template-columns: repeat(${Math.min(n, columns)}, 1fr); justify-items: center; row-gap: 18px; padding: 0`
        : n >= 8
        ? "display: grid; grid-template-columns: repeat(8, 1fr); justify-items: center; row-gap: 24px; padding: 0 3px"
        : `display: flex; justify-content: ${n === 1 ? "center" : "space-between"}; padding: 0 32px`;
      this.innerHTML = `<div id='trckf' style="${layout}; margin: 30px 0; flex-shrink: 0${more}">${lights}
</div>`;
    }
  });
})();
