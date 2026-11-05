// 0.2.1 Counters row: <mt-counters-row show="time bar beat" elapsed="0" bar="1" beat="1"></mt-counters-row>
// Time · Bar · Beat, above the beat lights or the mini-grid (UI-SPEC §2.2).
//   show        which counters, in this order: any of time, bar, beat (default "bar beat").
//               Several share the row in equal columns; one alone is centred.
//   elapsed     the elapsed time in seconds, shown as mm:ss, or h:mm:ss from one hour.
//   bar, beat   the values (default 1).
//   value-size  font size of the values (default 30px).
//   time-row    Time on its own row, above Bar and Beat.
//   style       added to the row's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-counters-row{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-counters-row">${css}</style>`);

  customElements.define("mt-counters-row", class extends HTMLElement {
    static observedAttributes = ["show", "elapsed", "bar", "beat", "value-size", "time-row", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const show = (this.getAttribute("show") ?? "bar beat").split(/[\s,]+/);
      const size = this.getAttribute("value-size") ?? "30px";
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      const el = Math.max(0, Math.floor(Number(this.getAttribute("elapsed") ?? 0)));
      const p2 = v => String(v).padStart(2, "0");
      const time = el >= 3600 ? Math.floor(el / 3600) + ":" + p2(Math.floor(el / 60) % 60) + ":" + p2(el % 60) : p2(Math.floor(el / 60)) + ":" + p2(el % 60);
      const bar = Math.max(1, Math.floor(Number(this.getAttribute("bar") ?? 1)));
      const beat = Math.max(1, Math.floor(Number(this.getAttribute("beat") ?? 1)));
      // Each counter: its cell id, then its label and value.
      const counters = {
        time: ["tmcel", `<div id='tmlbl' style="font-size: 16px; color: #bdbdbd">Time</div><div id='tmval' style="font-size: ${size}; margin-top: 4px; font-variant-numeric: tabular-nums">${time}</div>`],
        bar: ["rwvvk", `<div id='mdafu' style="font-size: 16px; color: #bdbdbd">Bar</div><div id='utvnl' style="font-size: ${size}; margin-top: 4px">${bar}</div>`],
        beat: ["ajria", `<div id='dzltl' style="font-size: 16px; color: #bdbdbd">Beat</div><div id='curql' style="font-size: ${size}; margin-top: 4px">${beat}</div>`],
      };
      const on = ["time", "bar", "beat"].filter(k => show.includes(k));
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
