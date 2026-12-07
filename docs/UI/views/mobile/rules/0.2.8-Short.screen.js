// 0.2.8 Short screen, a rule (views.md §16): nothing to write in a view. It draws nothing of its
// own: on a Metronome or Pattern view smaller than the mockups' 390 × 844, it makes it fit as the
// app does (ADR-0061), one step at a time and only as far as needed:
//   spaces   the gaps between the pieces;
//   numbers  the tempo's numbers, 64 to 48, those beside it 40 to 26, and the counters';
//   icons    the icons of the transport, the actions and the bottom bar; the buttons 48 high, Play
//            52, the bar 60;
//   reduced  the whole screen, until a 48 target is 44, the least;
//   scrolls  what is above the bottom bar scrolls, the bar staying.
// The steps are those the screen needs for 16 lights, with the counters and the animation line the
// view has, as Preferences turn them on, not for what it shows; the display area keeps the height it
// has then. So nothing moves with the beats per bar, the pattern or Play.
// A view that fits keeps its sizes. The steps taken are on the view's outer box, as data-short. The
// view says its size in the style of that box; it holds a display area (0.2.7).

// Imports the subcomponents (views.md §0.0), as the components do, used or not.
window.mt || document.write(`<script src="${new URL("../../shared/components/subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const step = (name, rules) => rules.map(([where, what]) =>
    where.split(", ").map(w => `#bmiyk[data-short~="${name}"] ${w}`).join(",") + `{${what}}`).join("\n");
  const css = [
    step("spaces", [
      ["mt-display-area", "height:auto !important;flex:1 1 0 !important;min-height:0 !important;padding-top:56px !important"],
      ["mt-display-area:has(> mt-counters-row)", "padding-top:6px !important"],
      ["mt-display-area > mt-beat-lights > *", "row-gap:14px !important"],   // 34 + 14: rows 48 apart, 44 reduced
      ["mt-display-area > mt-animation-track > *", "margin-top:4px !important"],
      ["#kzkwk", "row-gap:24px !important"],
      ["#loyhq", "margin:12px 0 !important"],
      ["mt-tempo-slider > *, mt-collapse-chevron #mlvsi", "margin-top:8px !important"],
      ["mt-stats-row > *, mt-tempo-percent-buttons > *", "margin-top:4px !important"],
      ["mt-transport-row > *, mt-action-row > *", "margin-top:6px !important"],
    ]),
    step("numbers", [
      ["#loyhq", "font-size:48px !important;margin:6px 0 !important"],
      ["#tbpka, #uhdsb", "font-size:26px !important"],
      ["#kzkwk", "row-gap:12px !important;margin-top:0 !important"],
      ["mt-counters-row #utvnl, mt-counters-row #curql, mt-counters-row #tmval", "font-size:22px !important"],
      ["mt-counters-row #mdafu, mt-counters-row #dzltl, mt-counters-row #tmlbl", "font-size:12px !important"],
    ]),
    step("icons", [
      ["mt-transport-row > *, mt-action-row > *", "margin-top:2px !important;align-items:center !important"],
      ["mt-transport-row button, mt-action-row button", "height:48px !important;gap:0 !important"],
      ["mt-transport-row button > span:first-child, mt-action-row button > span:first-child", "height:32px !important"],
      ["mt-transport-row svg, mt-action-row svg", "width:30px !important;height:30px !important"],
      ['mt-transport-row button[aria-label="Play"], mt-transport-row button[aria-label="Stop"]', "width:52px !important;height:52px !important"],
      ['mt-transport-row button[aria-label="Play"] svg, mt-transport-row button[aria-label="Stop"] svg', "width:20px !important;height:20px !important"],
      ["mt-bottom-bar nav", "height:60px !important"],
      ["mt-bottom-bar svg", "width:22px !important;height:22px !important"],
      ["mt-stats-row button", "font-size:24px !important;margin-top:4px !important"],
      ["mt-collapse-chevron #mlvsi", "margin-top:0 !important"],
      ["mt-tempo-slider > *", "margin-top:2px !important"],
    ]),
    step("scrolls", [
      ["#vcntr", "overflow-y:auto !important;scrollbar-width:none"],
      ["#vcntr > *", "flex-shrink:0"],
      ["mt-display-area", "flex:0 0 auto !important;padding-bottom:8px !important"],
      ["mt-display-area:not(:has(> mt-counters-row))", "padding-top:56px !important"],
      ["mt-display-area > mt-animation-track > *", "margin-bottom:0 !important"],
    ]),
  ].join("\n");
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-short-screen">${css}</style>`);

  const LEAST = 44;   // of a 48 target

  addEventListener("load", () => document.fonts.ready.then(() => {
    const screen = document.getElementById("bmiyk");
    const area = screen?.querySelector("mt-display-area");
    const width = parseFloat(screen?.style.width), height = parseFloat(screen?.style.height);
    if (!area || !(width < 390 || height < 844)) return;
    const box = e => e.getBoundingClientRect();
    const all = s => [...screen.querySelectorAll(s)].map(box).filter(b => b.width && b.height);
    let zoom = 1;

    // The display clear of the tempo and the full-screen button, the actions clear of the bar.
    const fits = () => {
      const readout = box(screen.querySelector("mt-bpm-readout > *"));
      const full = box(screen.querySelector("#fulbt"));
      const bar = box(screen.querySelector("mt-bottom-bar > *"));
      const hits = (b, o, by) => b.right > o.left + by && b.left < o.right - by && b.top < o.bottom - by && b.bottom > o.top + by;
      const words = [...screen.querySelectorAll("mt-counters-row #mdafu, mt-counters-row #utvnl, mt-counters-row #dzltl, mt-counters-row #curql")]
        .map(e => { const range = document.createRange(); range.selectNodeContents(e); return range.getBoundingClientRect(); });
      return all("mt-display-area > * > *").every(b => b.bottom <= readout.top + 4 * zoom && b.top >= box(screen).top - 1)
        && !all("#mdzia, #grdpt").some(b => hits(b, full, zoom))
        && !words.some(b => b.width && hits(b, full, 11 * zoom))
        && all("mt-action-row button").every(b => b.bottom <= bar.top + 1);
    };

    // Tried with 16 lights in place of what the view shows, and with the tempo % buttons of a playing
    // metronome in place of the stats row, the taller of the two; both go back afterwards.
    const swap = (old, next) => { old.replaceWith(next); return () => next.replaceWith(old); };
    const sixteen = document.createElement("mt-beat-lights");
    sixteen.setAttribute("beats-per-bar", "16");
    const undo = [swap(area.querySelector(":scope > mt-beat-lights, :scope > mt-mini-grid"), sixteen)];
    const stats = screen.querySelector("mt-stats-row");
    if (stats) {
      const percent = document.createElement("mt-tempo-percent-buttons");
      percent.setAttribute("percent", "100");
      undo.push(swap(stats, percent));
    }

    const steps = ["spaces", "numbers", "icons", "reduced", "scrolls"];
    for (let i = 0; !fits() && i < steps.length; i++) {
      const taken = steps.slice(0, i + 1);
      if (steps[i] === "reduced") {
        zoom = LEAST / 48;
        Object.assign(screen.style, { zoom, width: `${width / zoom}px`, height: `${height / zoom}px` });
      }
      screen.dataset.short = taken.join(" ");
      if (steps[i] === "scrolls") break;
    }
    const high = getComputedStyle(area).height;
    undo.forEach(back => back());
    if (!screen.dataset.short) return;

    // The area keeps that height whatever it holds; the mini-grid takes the room it has (0.2.4),
    // less the counters' row when the area shows it, and the 6 px under that row.
    area.style.setProperty("flex", "0 0 auto", "important");
    area.style.setProperty("height", high, "important");
    const counters = area.querySelector(":scope > mt-counters-row > *");
    const room = area.clientHeight - parseFloat(getComputedStyle(area).paddingTop) - 6
      - (counters ? counters.offsetHeight + 6 : 0);
    screen.querySelector("mt-mini-grid")?.setAttribute("max-height", Math.max(30, Math.floor(room)));
  }));
})();
