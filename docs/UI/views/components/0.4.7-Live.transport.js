// 0.4.7 Live transport: <mt-live-transport></mt-live-transport>
// Live mode's controls, at the foot of the screen in place of the bottom bar (UI-SPEC §6,
// PR-4): Previous · Play/Pause · Stop · Stop setlist · Next, five equal keys across the screen,
// large enough to hit on stage. Play/Pause is in the accent colour, with the Play icon (0.0.1) or,
// while playing, the Pause icon (0.0.17). Stop has the Stop icon (0.0.2) and takes the current
// item back to its start; Stop setlist has a bar beside the square and takes the whole setlist
// back to its first item. Each key is named in its data-key: previous, play or pause, stop,
// stop-setlist, next.
//   playing  Pause in place of Play.
//   count-in with playing: a count-in is running, and there is no pause during one (UI-SPEC §3),
//            so Pause is dimmed and disabled until the item starts (4.5.7).
//   first    Previous greyed out and disabled: the current item is the first.
//   last     Next greyed out and disabled: the current item is the last.
//   queued   previous | next: the key of a jump that waits for the next bar, ringed in blue
//            until the item changes (4.5.1).
//   accent   colour of the Play/Pause key (default #ff5722).
//   style    added to the row's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  // The icons come in different sizes; each key sets its own, so the five look alike.
  const css = `
mt-live-transport{display:contents !important}
#lvtrn [data-key] svg{width:32px;height:32px}
#lvtrn [data-key=play] svg{width:26px;height:26px}
#lvtrn [data-key=pause] svg{width:34px;height:34px}
#lvtrn [data-key=stop] svg{width:22px;height:22px}
#lvtrn [data-key=stop-setlist] svg{width:30px;height:30px}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-live-transport">${css}</style>`);

  // Its own icons: Previous and Next, a bar beside a triangle; Stop setlist, a bar beside a square.
  const icons = {
    previous: `<svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4.5" width="2.6" height="15" rx="0.8" stroke="none"></rect><path d="M19.5 5v14L9 12z"></path></svg>`,
    next: `<svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 5v14L15 12z"></path><rect x="17.4" y="4.5" width="2.6" height="15" rx="0.8" stroke="none"></rect></svg>`,
    stopSetlist: `<svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="3" y="4.5" width="2.6" height="15" rx="0.8"></rect><rect x="8.5" y="5.5" width="13" height="13" rx="1.5"></rect></svg>`,
  };

  customElements.define("mt-live-transport", class extends HTMLElement {
    static observedAttributes = ["playing", "count-in", "first", "last", "queued", "accent", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const playing = this.hasAttribute("playing");
      const queued = this.getAttribute("queued");
      const accent = this.getAttribute("accent") ?? '#ff5722';
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      const countIn = playing && this.hasAttribute("count-in");
      // One key: grey with a light icon, or filled with the accent. Off, a grey key greys its
      // icon out and the accent key is dimmed.
      const key = ({ name, label, icon, fill, off = false }) => {
        const color = off && !fill ? '#5e5d5a' : queued === name ? '#6bb7d9' : fill ? '#fff' : '#f2f2f2';
        const ring = queued === name ? "; box-shadow: 0 0 0 3px #6bb7d9" : "";
        const dim = off ? `${fill ? "; opacity: 0.45" : ""}; cursor: default` : "";
        return `<button data-key="${name}" aria-label="${label}"${off ? " disabled" : ""} style="height: 72px; padding: 0; border: 0; border-radius: 16px; background: ${fill ?? '#3a3a38'}; color: ${color}; display: flex; align-items: center; justify-content: center${ring}${dim}">${icon}</button>`;
      };
      this.innerHTML = `<div id='lvtrn' style="display: grid; grid-template-columns: repeat(5, 1fr); gap: 10px; padding: 0 16px; margin: 28px 0 36px; flex-shrink: 0${more}">
${key({ name: "previous", label: "Previous item", icon: icons.previous, off: this.hasAttribute("first") })}
${key({ name: playing ? "pause" : "play", label: countIn ? "Pause, not during the count-in" : playing ? "Pause" : "Play", icon: playing ? mt.pauseIcon : mt.playIcon, fill: accent, off: countIn })}
${key({ name: "stop", label: "Stop, back to the start of the item", icon: mt.stopIcon })}
${key({ name: "stop-setlist", label: "Stop setlist, back to the first item", icon: icons.stopSetlist })}
${key({ name: "next", label: "Next item", icon: icons.next, off: this.hasAttribute("last") })}
</div>`;
    }
  });
})();
