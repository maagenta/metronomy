// 0.4.3 Transport row: <mt-transport-row playing></mt-transport-row>
// Tempo trainer · Play · Timer (UI-SPEC §2.2): grey icon buttons (0.0.6) beside
// the Play button (0.0.7).
//   playing    Stop in place of Play, and Pause in place of the timer.
//   paused     with playing: ▶, Resume, in Pause's place; Stop stays in the centre (N1).
//   count-in   with playing: what is left of the count-in (0.0.11) in place of
//              Pause, e.g. count-in="3" or count-in="4.4".
//   timer-left with playing: what is left of Stop after, under Pause (or ▶, or the
//              count-in), in blue after a small hourglass: "1:30", or "12 bars". A tap on
//              it does nothing; to change the timer, stop first (N10). Without it, nothing
//              is under Pause (1.2, 1.2.1).
//   collapsed  the collapsed view (1.5): only Play or Stop, centred in the space left.
//   accent     colour of the Play / Stop button (default #ff5722).
//   style      added to the row's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-transport-row{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-transport-row">${css}</style>`);

  // The icons of its grey buttons (0.0.6). Pause is a subcomponent (0.0.17), as Live
  // mode's transport draws it too.
  const icons = {
    trainer: `<svg width="40" height="40" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="20" cy="20" r="17"></circle><path d="M20 9V6M25.5 10.5L27 7.9M29.5 14.5L32.1 13M31 20H34M29.5 25.5L32.1 27M25.5 29.5L27 32.1M20 31V34M14.5 29.5L13 32.1M10.5 25.5L7.9 27M9 20H6M10.5 14.5L7.9 13M14.5 10.5L13 7.9"></path><path d="M20 20L28.7 15"></path><circle cx="20" cy="20" r="2" fill="currentColor"></circle></svg>`,
    timer: `<svg width="36" height="40" viewBox="0 0 36 40" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" aria-hidden="true"><path d="M7 4h22L18 20z"></path><path d="M7 36h22L18 20z"></path><path d="M11.8 29h12.4L29 36H7z" fill="currentColor" stroke="none"></path></svg>`,
  };

  // ▶ in grey, as large as Pause, for Resume.
  icons.resume = `<span style="display: flex; transform: scale(1.15)">${mt.playIcon}</span>`;
  // What is left of Stop after, under the button, so the row keeps its height and the
  // buttons do not move.
  const glass = `<svg width="13" height="14" viewBox="0 0 36 40" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" aria-hidden="true"><path d="M7 4h22L18 20z"></path><path d="M7 36h22L18 20z"></path><path d="M11.8 29h12.4L29 36H7z" fill="currentColor" stroke="none"></path></svg>`;
  const withLeft = (button, left) => left == null ? button
    : `<div style="position: relative">${button}<div role="timer" aria-label="Stop after, ${left} left" style="position: absolute; left: 50%; top: 100%; transform: translateX(-50%); margin-top: 2px; display: flex; align-items: center; gap: 4px; font-size: 15px; color: #6bb7d9; white-space: nowrap; font-variant-numeric: tabular-nums"><span style="display: flex">${glass}</span>${left}</div></div>`;

  customElements.define("mt-transport-row", class extends HTMLElement {
    static observedAttributes = ["playing", "paused", "count-in", "timer-left", "collapsed", "accent", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const playing = this.hasAttribute("playing");
      const accent = this.getAttribute("accent") ?? '#ff5722';
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      if (this.hasAttribute("collapsed")) {
        this.innerHTML = `<div id='zayxs' style="flex: 1; position: relative${more}">
${mt.playButton({ playing, accent, style: "position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%)" })}
</div>`;
        return;
      }
      this.innerHTML = `<div id='zayxs' style="display: flex; align-items: center; justify-content: space-between; padding: 0 44px; margin-top: 15px; flex-shrink: 0${more}">
${mt.iconButton({ label: "Tempo trainer off", icon: icons.trainer })}
${mt.playButton({ playing, accent })}
${playing ? withLeft(this.hasAttribute("count-in") ? mt.countdown({ value: this.getAttribute("count-in") })
  : this.hasAttribute("paused") ? mt.iconButton({ label: "Resume", icon: icons.resume })
  : mt.iconButton({ label: "Pause", icon: mt.pauseIcon }), this.getAttribute("timer-left")) : mt.iconButton({ label: "Timer off", icon: icons.timer })}
</div>`;
    }
  });
})();
