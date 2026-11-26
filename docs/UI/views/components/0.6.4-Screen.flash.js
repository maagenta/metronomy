// 0.6.4 Screen flash: <mt-screen-flash colour="orange"></mt-screen-flash>
// The screen's background in the colour of the sound that clicked, at the moment of the click (VI-4,
// PREFERENCES Screen flash). Only the background changes: the lights, the numbers, the buttons and the
// bottom bar stay on top of it exactly as they are, so nothing is hidden and every tap works. It fades
// within half the gap to the next flash or 150 ms, whichever is shorter; the mock draws it at its
// brightest. It goes in the view's outer box, which needs position: relative; it makes that box a
// stacking context of its own (isolation), so the colour sits above the box's background and under
// everything in it.
//   colour  red | orange | yellow | green | blue | purple | white (0.0.18): the sound's colour in
//           Sound colours (default orange, the accent's).
//   amount  how much of the colour, 0 to 1, at the start of the flash (default 0.6).
//   follow  the flash runs in time with the beat lights (0.2.2) of the same view, and takes from each
//           light its colour: the colour of that beat's state, accented or normal, wherever the beat is
//           in the bar. A muted light does not flash. Each beat flashes at its start and fades within
//           half a beat or 150 ms. When the lights are a still frame (their `current`), the flash is
//           still too, in the colour of that light, at its brightest (1.14). Without it, one still flash
//           in `colour`.
//   subdivision with follow and still lights: a subdivision click is sounding, between two beats, so the
//           flash is in the subdivision colour, green, whatever the light of the current beat shows
//           (the lights show beats only, not their clicks).
//   style   added to the layer's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-screen-flash{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-screen-flash">${css}</style>`);

  customElements.define("mt-screen-flash", class extends HTMLElement {
    static observedAttributes = ["colour", "amount", "follow", "subdivision", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const colour = (mt.colours[this.getAttribute("colour")] ?? mt.colours.orange).hex;
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      // Under the content: a negative layer inside the outer box's own stacking context.
      if (this.parentElement) this.parentElement.style.isolation = "isolate";
      const amount = Number(this.getAttribute("amount") ?? 0.6);
      // With follow: one entry per light, its colour, or null when it is muted (its mute icon shows).
      const lights = this.hasAttribute("follow") ? this.parentElement?.querySelector("mt-beat-lights") : null;
      const beats = lights ? [...lights.querySelectorAll("#mdzia")].map(l =>
        l.querySelector("svg")?.style.display === "flex" ? null : getComputedStyle(l).backgroundColor) : [];
      const layer = (bg, extra) => `<div aria-hidden="true" style="position: absolute; inset: 0; z-index: -1; pointer-events: none; background: ${bg}; ${extra}${more}"></div>`;
      const still = lights?.getAttribute("current");
      if (still) {
        const c = this.hasAttribute("subdivision") ? mt.colours.green.hex : beats[Number(still) - 1];
        this.innerHTML = c ? layer(c, `opacity: ${amount}`) : "";
        return;
      }
      if (!beats.length) {
        this.innerHTML = layer(colour, `opacity: ${amount}`);
        return;
      }
      // One layer per beat that flashes, each on the bar's cycle, started at its beat: at full colour at
      // the beat, gone after half a beat or 150 ms (PREFERENCES Screen flash).
      const beat = 60 / Math.max(1, Number(lights.getAttribute("bpm") ?? 74));
      const cycle = beat * beats.length;
      const fade = (100 * Math.min(beat / 2, 0.15) / cycle).toFixed(3);
      const name = `mt-flash-${beats.length}-${String(beat).replace(".", "_")}`;
      if (!document.querySelector(`style[data-flash="${name}"]`)) document.head.insertAdjacentHTML("beforeend",
        `<style data-flash="${name}">@keyframes ${name}{0%{opacity:${amount};animation-timing-function:ease-out}${fade}%,100%{opacity:0}}</style>`);
      this.innerHTML = beats.map((c, i) => c
        ? layer(c, `opacity: 0; animation: ${name} ${cycle.toFixed(3)}s ${(i * beat).toFixed(3)}s infinite`)
        : "").join("");
    }
  });
})();
