// 0.9.3 Responsive: what makes a web view fill the browser window, whatever its size. It draws
// nothing: it adds a stylesheet and a script to every web view, which loads it with the other
// components (components.js). The rules, and the table that shows them, are in ../../responsive/.
//
// - The view (#bmiyk) fills the window. A window is "wide" when it is landscape and at least
//   1280 px wide; then the view is at least 1280 × 640. Otherwise it is "upright" (portrait, or
//   narrower than 1280), and the view is at least 720 px wide. Below those sizes the page scrolls.
// - The bar of the Metronome and Pattern tabs (#mnbar): one row when wide, with Play in the middle
//   of the view from 1440 px up and in the row, between the trainer and the timer, below that.
//   Upright, two rows: Beats/bar, Clicks/beat, the tempo and Tap tempo centred above; Save, Reset
//   and Volume at the left, the trainer and the timer at the right, and Play in the middle, below.
// - The rhythm editor's bar (#rgctl): upright, two rows: Beats/bar, Play and Clicks/beat above;
//   Mixer and Reset at the left and the tempo at the right, below.
// - The stage (#stage): the lights keep the size they have at 1440 × 900 against the window, and
//   grow and shrink with it; the mini-grid fills the stage, up to 88 % of its width or 70 % of
//   its height, whichever comes first.
// - Full screen (#fsstg): the lights or the mini-grid, alone in the window, always in its middle,
//   as large as 92 % of the window's width (84 % for the lights, as the one sounding grows) or
//   80 % of its height allow, whichever comes first. The lights keep the width they are drawn at,
//   which sets how they sit in their rows.
// - The rhythm editor's grid (#pgrid) fills the space above the bar, up to 94 % of its width or
//   80 % of its height. Upright, the beats are split over the number of lines that gives the
//   largest cells, each line keeping the beat numbers of the bar.
// - A window (0.9.2) and the Library column (#lbcol) leave 24 px at each side of a narrow view.

(() => {
  const UPRIGHT = "(orientation: portrait), (max-width: 1279px)";
  const css = `
#bmiyk{min-width:1280px;min-height:640px}
mt-window{max-width:calc(100% - 48px)}
#lbcol{max-width:calc(100% - 48px)}
@media (orientation: landscape) and (min-width: 1280px) and (max-width: 1439px){
#mnbar #zayxs > :nth-child(2){position:static !important;transform:none !important;margin-left:16px}
}
@media ${UPRIGHT}{
#bmiyk{min-width:720px}
#mnbar{height:auto !important;flex-wrap:wrap;row-gap:12px;padding:14px 32px 22px !important}
#mnbar > span[style*="flex: 1"]{display:none}
#mnbar #olkmq{order:1;margin-left:auto !important}
#mnbar #crfxj{order:2}
#mnbar #mntmp{order:3}
#mnbar #oxetz{order:4;margin-right:auto}
#mnbar::after{content:"";order:5;flex-basis:calc(100% + 64px);height:1px;margin:0 -32px;background:#3a3936}
#mnbar #gxcjt{order:6}
#mnbar > span[aria-hidden]{order:7}
#mnbar #zayxs{order:8;margin-left:auto;min-height:66px}
#mnbar #zayxs > :nth-child(2){top:auto !important;bottom:51px;transform:translate(-50%,50%) !important}
#rgctl{height:auto !important;grid-template-columns:1fr 1fr !important;grid-template-areas:"mid mid" "left right";row-gap:12px;padding:14px 24px 16px !important}
#rgctl > div:nth-of-type(2){grid-area:left}
#rgctl > div:nth-of-type(3){grid-area:mid;justify-self:center}
#rgctl > div:nth-of-type(4){grid-area:right}
#rgctl::after{content:"";grid-row:1;grid-column:1/3;align-self:end;height:1px;margin:0 -24px -7px;background:#3a3936}
}
@media (max-width: 899px){
#mnbar{padding-left:20px !important;padding-right:20px !important}
#mnbar::after{flex-basis:calc(100% + 40px);margin:0 -20px}
#mnbar #olkmq{width:108px !important}
#mnbar #crfxj{width:124px !important;margin-right:10px !important}
#mnbar #oxetz{margin-left:8px !important;padding-left:12px !important}
}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-responsive">${css}</style>`);

  const upright = () => matchMedia(UPRIGHT).matches;

  // The box around everything an element draws, at zoom 1, in px.
  function measure(el) {
    el.style.zoom = 1;
    el.style.width = "auto";
    let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
    for (const child of el.querySelectorAll("*")) {
      const b = child.getBoundingClientRect();
      if (!b.width || !b.height) continue;
      left = Math.min(left, b.left); right = Math.max(right, b.right);
      top = Math.min(top, b.top); bottom = Math.max(bottom, b.bottom);
    }
    return { width: right - left, height: bottom - top };
  }

  // The stage: the lights scale with the window; the mini-grid fills it.
  let stageZoom = null;
  function fitStage() {
    const stage = document.getElementById("stage");
    if (!stage) return;
    if (stageZoom === null) stageZoom = Number(stage.style.zoom) || 1;
    const main = stage.parentElement;
    if (stage.querySelector("mt-mini-grid")) {
      const size = measure(stage);
      stage.style.width = `${size.width}px`;
      stage.style.zoom = Math.min((main.clientWidth - 48) * 0.88 / size.width, main.clientHeight * 0.7 / size.height).toFixed(3);
      return;
    }
    const w = Math.max(innerWidth, upright() ? 720 : 1280), h = Math.max(innerHeight, 640);
    stage.style.zoom = (upright()
      ? Math.min(stageZoom * w / 1280, stageZoom * h / 900)
      : stageZoom * Math.min(w / 1440, h / 900)).toFixed(3);
  }

  // Full screen: the lights or the mini-grid in the middle of the window, as large as it allows.
  function fitFullScreen() {
    const stage = document.getElementById("fsstg");
    if (!stage) return;
    let size, wide = 0.92;
    if (stage.querySelector("mt-mini-grid")) {
      size = measure(stage);
      stage.style.width = `${size.width}px`;
    } else {
      wide = 0.84;
      stage.style.zoom = 1;
      const box = stage.getBoundingClientRect();
      size = { width: box.width, height: box.height };
    }
    stage.style.zoom = Math.min(innerWidth * wide / size.width, innerHeight * 0.8 / size.height).toFixed(3);
  }

  // The rhythm editor: the grid fills the space; upright, the beats go over several lines.
  let original = null;
  const slots = s => (s ?? "").trim() ? s.trim().split(/\s+/).map(Number) : [];
  function lines(box, k) {
    box.innerHTML = "";
    const n = Number(original.getAttribute("beats-per-bar")), c = Number(original.getAttribute("clicks-per-beat"));
    const per = Math.ceil(n / k);
    for (let b0 = 0; b0 < n; b0 += per) {
      const b1 = Math.min(n, b0 + per);
      const grid = document.createElement("mt-rhythm-grid");
      grid.setAttribute("beats-per-bar", b1 - b0);
      grid.setAttribute("clicks-per-beat", c);
      for (const row of ["row-a", "row-b", "row-c"]) {
        grid.setAttribute(row, slots(original.getAttribute(row)).filter(i => i > b0 * c && i <= b1 * c).map(i => i - b0 * c).join(" "));
      }
      const playhead = Number(original.getAttribute("playhead"));
      if (playhead > b0 * c && playhead <= b1 * c) grid.setAttribute("playhead", playhead - b0 * c);
      grid.setAttribute("style", k > 1 ? "width: max-content; margin: 0 0 18px 0" : original.getAttribute("style") ?? "");
      box.appendChild(grid);
      if (b0 > 0) {
        // Each line keeps the bar's beat numbers: the second line of 7 beats reads 5, 6, 7.
        const walk = document.createTreeWalker(grid, NodeFilter.SHOW_TEXT);
        for (let t; (t = walk.nextNode());) {
          if (/^\s*\d+\s*$/.test(t.nodeValue) && Number(t.nodeValue) <= b1 - b0) t.nodeValue = String(Number(t.nodeValue) + b0);
        }
      }
    }
  }
  function fitEditor() {
    const box = document.getElementById("pgrid");
    if (!box) return;
    original ??= box.querySelector("mt-rhythm-grid")?.cloneNode(true);
    if (!original) return;
    const main = box.parentElement;
    const n = Number(original.getAttribute("beats-per-bar"));
    let best = null;
    for (let k = 1; k <= (upright() ? n : 1); k++) {
      lines(box, k);
      const size = measure(box);
      const zoom = Math.min((main.clientWidth - 48) * 0.94 / size.width, main.clientHeight * 0.8 / size.height);
      if (!best || zoom > best.zoom + 0.001) best = { k, zoom, width: size.width };
    }
    lines(box, best.k);
    box.style.width = `${best.width}px`;
    box.style.zoom = best.zoom.toFixed(3);
  }

  function fit() { fitStage(); fitFullScreen(); fitEditor(); }
  addEventListener("load", fit);
  addEventListener("resize", fit);
})();
