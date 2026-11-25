// 0.2.1 Counters row: <mt-counters-row show="time bar beat" elapsed="0" bar="1" beat="1"></mt-counters-row>
// Time · Bar · Beat, above the beat lights or the mini-grid (UI-SPEC §2.2). In Live mode, also
// the setlist time beside the song time (UI-SPEC §6, TM-7).
//   show             which counters, in this order: any of time, setlist, bar, beat (default
//                    "bar beat"). Several share the row in equal columns; one alone is centred.
//   elapsed          the elapsed time in seconds, shown as mm:ss, or h:mm:ss from one hour.
//   time-label       the name over the elapsed time (default Time; Song in Live mode).
//   setlist-elapsed  Live mode's setlist time in seconds, shown as the elapsed time is, with its
//                    value in grey: it is the second of the two times.
//   bar, beat        the values (default 1).
//   count-in         Live mode's count-in: what is left of it in place of the beat's value, in
//                    yellow (#e3cf1a) under the label Count-in: 2.4 … 1.1 in bars, 4, 3, 2, 1 in
//                    beats (4.5.7). The longer it is, the smaller the type; the row keeps its height.
//   next-in          Live mode's pause between items: the whole seconds left of it in place of the
//                    beat's value, in blue (#6bb7d9, not the count-in's yellow) under the label
//                    Next in (4.5.8), always as mm:ss, 00:05 or 12:30, up to 59:59, at 55 % of the size
//                    of the values so that its five characters fit the column. It wins over count-in; the two
//                    never show together.
//   value-size       font size of the values (default 30px).
//   time-row         Time on its own row, above Bar and Beat.
//   style            added to the row's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-counters-row{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-counters-row">${css}</style>`);

  customElements.define("mt-counters-row", class extends HTMLElement {
    static observedAttributes = ["show", "elapsed", "time-label", "setlist-elapsed", "bar", "beat", "count-in", "next-in", "value-size", "time-row", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const show = (this.getAttribute("show") ?? "bar beat").split(/[\s,]+/);
      const size = this.getAttribute("value-size") ?? "30px";
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      const p2 = v => String(v).padStart(2, "0");
      // Seconds as mm:ss, or as h:mm:ss from one hour.
      const clock = seconds => {
        const el = Math.max(0, Math.floor(Number(seconds ?? 0)));
        return el >= 3600 ? Math.floor(el / 3600) + ":" + p2(Math.floor(el / 60) % 60) + ":" + p2(el % 60) : p2(Math.floor(el / 60)) + ":" + p2(el % 60);
      };
      const time = clock(this.getAttribute("elapsed"));
      const setlist = clock(this.getAttribute("setlist-elapsed"));
      const timeLabel = this.getAttribute("time-label") ?? "Time";
      const bar = Math.max(1, Math.floor(Number(this.getAttribute("bar") ?? 1)));
      const beat = Math.max(1, Math.floor(Number(this.getAttribute("beat") ?? 1)));
      // The count-in, when there is one, in the beat's cell: the smaller type sits in a line
      // of the full size, so the row does not move as the text grows or shrinks.
      const countIn = this.getAttribute("count-in");
      const nextIn = this.getAttribute("next-in");
      // The pause's seconds, always as mm:ss (up to 59:59): five characters, so 55 % of the size.
      const left = nextIn === null ? 0 : Math.max(0, Math.floor(Number(nextIn)));
      const leftText = `${p2(Math.floor(left / 60))}:${p2(left % 60)}`;
      const leftScale = 0.55;
      const beatCell = nextIn !== null
        ? `<div id='dzltl' style="font-size: 16px; color: #bdbdbd">Next in</div><div id='curql' role="timer" aria-label="Next item in ${left} seconds" style="font-size: ${size}; margin-top: 4px; color: #6bb7d9; white-space: nowrap; font-variant-numeric: tabular-nums"><span style="font-size: ${leftScale}em">${leftText}</span></div>`
        : countIn === null
        ?`<div id='dzltl' style="font-size: 16px; color: #bdbdbd">Beat</div><div id='curql' style="font-size: ${size}; margin-top: 4px">${beat}</div>`
        : (() => {
            const [b, k] = countIn.split(".");
            const label = k ? `Count-in, bar ${b}, beat ${k}` : `Count-in, ${countIn}`;
            const scale = countIn.length <= 3 ? 1 : countIn.length === 4 ? 0.75 : 0.6;
            return `<div id='dzltl' style="font-size: 16px; color: #bdbdbd">Count-in</div><div id='curql' role="timer" aria-label="${label}" style="font-size: ${size}; margin-top: 4px; color: #e3cf1a; white-space: nowrap; font-variant-numeric: tabular-nums"><span style="font-size: ${scale}em">${countIn}</span></div>`;
          })();
      // Each counter: its cell id, then its label and value.
      const counters = {
        time: ["tmcel", `<div id='tmlbl' style="font-size: 16px; color: #bdbdbd">${timeLabel}</div><div id='tmval' style="font-size: ${size}; margin-top: 4px; font-variant-numeric: tabular-nums">${time}</div>`],
        setlist: ["stcel", `<div id='stlbl' style="font-size: 16px; color: #bdbdbd">Setlist</div><div id='stval' style="font-size: ${size}; margin-top: 4px; font-variant-numeric: tabular-nums; color: #bdbdbd">${setlist}</div>`],
        bar: ["rwvvk", `<div id='mdafu' style="font-size: 16px; color: #bdbdbd">Bar</div><div id='utvnl' style="font-size: ${size}; margin-top: 4px">${bar}</div>`],
        beat: ["ajria", beatCell],
      };
      const on = ["time", "setlist", "bar", "beat"].filter(k => show.includes(k));
      if (on.length === 0) { this.innerHTML = ""; return; }
      if (on.length === 1) {
        this.innerHTML = `<div id='pyphq' style="text-align: center; margin: 30px 32px 0; flex-shrink: 0${more}">${counters[on[0]][1]}</div>`;
        return;
      }
      const ownRow = this.hasAttribute("time-row") && on[0] === "time";
      const columns = Array(on.length - (ownRow ? 1 : 0)).fill("1fr").join(" ");
      const cells = on.map(k => {
        const [id, inner] = counters[k];
        const cellStyle = k === "time" && ownRow ? ` style="grid-column: 1 / -1; margin-bottom: 16px"` : "";
        return `<div id='${id}'${cellStyle}>${inner}</div>`;
      }).join("");
      this.innerHTML = `<div id='pyphq' style="display: grid; grid-template-columns: ${columns}; text-align: center; margin: 30px 32px 0; flex-shrink: 0${more}">${cells}</div>`;
    }
  });
})();
