// 0.9.3 Responsive: what makes a web view fill the browser window, whatever its size. It draws
// nothing: it adds a stylesheet and a script to every web view, which loads it with the other
// components (components.js). The rules, and the table that shows them, are in ../../responsive/.
//
// - The view (#bmiyk) fills the window. A window is "wide" when it is landscape and at least
//   1280 px wide; then the view is at least 1280 × 640. Otherwise it is "upright" (portrait, or
//   narrower than 1280), and the view is at least 600 px wide: the 7" tablet upright. Below those sizes
//   the page scrolls.
// - The bar of the Metronome and Pattern tabs (#mnbar): one row when wide, with Play in the middle
//   of the view from 1440 px up and in the row, between the trainer and the timer, below that.
//   Upright, two rows: Beats/bar, Clicks/beat, the tempo and Tap tempo centred above; Save, Reset
//   and Volume at the left, the trainer and the timer at the right, and Play in the middle, below.
// - The rhythm editor's bar (#rgctl): upright, two rows: Beats/bar, Play and Clicks/beat above;
//   Mixer and Reset at the left and the tempo at the right, below.
// - Under 720 px wide (the 7" tablet upright, 600 px): the logo loses its name, the tempo takes a
//   row of its own above Beats/bar, Clicks/beat and Tap tempo, Play joins the row between the
//   trainer and the timer, and the rhythm editor's tempo is smaller.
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
// - Live mode (4.5): the setlist is a panel at the right of the stage, landscape from 1000 px
//   wide, or under it, a third of the view at most, when upright; the stage and the keys fit the
//   room left, and the panel keeps the current item in view. Landscape and narrower, the Setlist
//   button opens the window, as drawn.
// - Library, the Setlists tab (4.2): from 720 px wide, the list at the left (a third of the width,
//   320 to 480 px) and the chosen setlist at the right, with Edit and Start live; narrower, the
//   list alone, a tap on a row opening Live mode. With no setlist, or in multi-select, the list
//   is alone and centred at any width.
// - Onboarding (6): under 928 px wide, where the card of 880 would not keep 24 px at each side,
//   it is 468 px wide and stacked: the picture above, the text below.
// - A short window, as the browser's zoom makes it (ADR-0052): on the Metronome and Pattern tabs
//   the tabs and the bar stay in place, and the middle (#wmain) holds the rest. Below 640 px high
//   the stage first shrinks to the middle; what still does not fit scrolls in the middle. The
//   middle keeps its foot clear for the chevron's tab, and the mini-grid drops its margins. Below
//   380 px high the whole page scrolls. Other views keep 640 px.
// - At any size, no light or cell of the rhythm editor gets smaller than the least target, 24 px,
//   or 44 px on a touch screen (ADR-0042); at that size the editor's beats go over more lines
//   rather than past the width.

(() => {
  const UPRIGHT = "(orientation: portrait), (max-width: 1279px)";
  const css = `
#bmiyk{min-width:1280px;min-height:640px}
#bmiyk:has(#wmain){min-height:380px}
@media (max-height: 639px){#wmain{padding-bottom:28px !important}#stage #grdpt{margin-block:0 !important}}
#wmain.mt-scrolls{overflow-y:auto;padding-left:0 !important;padding-right:0 !important;padding-bottom:28px !important;justify-content:flex-start !important}
#wmain.mt-scrolls[style*="flex-direction: column"]{align-items:flex-start !important}
#wmain.mt-scrolls > *{margin-left:auto;margin-right:auto}
#wmain:not([style*="flex-direction: column"]){align-items:flex-start !important}
#wmain[style*="flex-direction: column"]{justify-content:flex-start !important}
#wmain > :first-child{margin-top:auto}
#wmain > :last-child{margin-bottom:auto}
mt-window{max-width:calc(100% - 48px)}
#lbcol{max-width:calc(100% - 48px)}
@media (orientation: landscape) and (min-width: 1280px) and (max-width: 1439px){
#mnbar #zayxs > :nth-child(2){position:static !important;transform:none !important;margin-left:16px}
}
/* Live mode (4.5): the setlist is a panel, #lvpnl. Landscape from 1000 px wide: at the right of the stage. Upright: under it, a third of the view at most. Landscape and narrower: the window of Setlist, as drawn. */
#lvpnl{display:none;position:relative;box-sizing:border-box;background:#2f2e2c;overflow-y:auto;scrollbar-width:none}
@media (orientation: landscape) and (min-width: 1000px){
#lvpnl{display:block;flex:none;width:clamp(300px,28vw,420px);margin:12px 16px 16px 0;border-radius:14px}
#lvbody ~ mt-window{display:none !important}
#schdr button[aria-label="Setlist"]{display:none}
}
@media (orientation: portrait){
#lvbody{flex-direction:column !important}
#lvpnl{display:block;flex:none;max-height:33%;border-top:1px solid #3a3936}
#lvbody ~ mt-window{display:none !important}
#schdr button[aria-label="Setlist"]{display:none}
}
/* Library (4.2): from 720 px wide, the setlists at the left and the chosen one at the right. */
#lbdet{display:none}
@media (min-width: 720px){
#lbmain[data-split]{justify-content:flex-start !important;gap:20px;padding:8px 24px 24px !important}
#lbmain[data-split] #lbcol{width:clamp(320px,36vw,480px) !important;max-width:none;flex:none}
#lbmain[data-split] mt-setlist-row[data-selected] > div{background:#3a3a38 !important}
#lbdet{display:block;flex:1;min-width:0;overflow-y:auto;scrollbar-width:none;background:#2f2e2c;border-radius:14px;padding-top:20px}
#lbdhd{display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:0 22px 16px}
#lbdtt{margin:0;font-size:26px;font-weight:600}
#lbdsb{margin-top:4px;font-size:15px;color:#bdbdbd}
#lbdbt{display:flex;gap:10px;margin-left:auto}
#lbdbt button{height:48px;min-width:48px;padding:0 20px;border:0;border-radius:10px;font:600 16px Rubik,system-ui,sans-serif;white-space:nowrap}
#lbded{background:#3a3936;color:#f2f2f2}
#lbdgo{background:#ff5a1f;color:#1e1d1b}
}
@media ${UPRIGHT}{
#bmiyk{min-width:600px}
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
@media (max-width: 719px){
#tpnav span[style*="Lobster"]{display:none}
#mnbar #mntmp{order:0;flex-basis:100%;justify-content:center !important}
#mnbar #olkmq{margin-left:auto !important}
#mnbar #zayxs > :nth-child(2){position:static !important;transform:none !important}
#mnbar #zayxs{gap:4px}
#rgctl > div:nth-of-type(4){zoom:.78;justify-self:end}
}
/* Onboarding (6): under 928 px the card is stacked, the picture above and the text below. */
@media (max-width: 927px){
#obcrd{width:468px !important;height:min(660px, 100% - 16px) !important}
#obart{right:24px;width:auto !important;bottom:auto !important;height:min(260px, 40%)}
#obtxt{left:24px !important;right:24px !important;top:calc(min(260px, 40%) + 44px) !important;bottom:96px;overflow-y:auto}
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

  // The least size of a light or a cell: 24 px, WCAG 2.2's AA minimum, or 44 px on a touch screen
  // (ADR-0042 item 2). A light is 34 px and a cell 39 px at zoom 1.
  const least = () => matchMedia("(pointer: coarse)").matches ? 44 : 24;
  const LIGHT = 34, CELL = 39;

  // The middle's height for the stage: below 640 px its foot is kept for the chevron's tab.
  const inner = main => main.clientHeight - parseFloat(getComputedStyle(main).paddingBottom);

  // The middle scrolls only when the stage does not fit (.mt-scrolls). It then keeps its foot for
  // the chevron's tab, which sits over it, and drops its side padding, against which the rhythm
  // grid's labels would stick.
  function scrollIfNeeded(main) {
    main.classList.remove("mt-scrolls");
    if (main.scrollHeight > main.clientHeight + 1) main.classList.add("mt-scrolls");
  }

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
      stage.style.zoom = Math.min((main.clientWidth - 48) * 0.88 / size.width, Math.min(main.clientHeight * 0.7, inner(main)) / size.height).toFixed(3);
      scrollIfNeeded(main);
      return;
    }
    const w = Math.max(innerWidth, upright() ? 600 : 1280), h = Math.max(innerHeight, 640);
    let zoom = upright()
      ? Math.min(stageZoom * w / 1280, stageZoom * h / 900)
      : stageZoom * Math.min(w / 1440, h / 900);
    // No light below the least target, at any size; shorter than the stage, it shrinks to the
    // middle, down to that least size.
    const floor = least() / LIGHT;
    zoom = Math.max(zoom, floor);
    stage.style.zoom = 1;
    const tall = stage.getBoundingClientRect().height, room = inner(main);
    if (tall * zoom > room) zoom = Math.max(room / tall, floor);
    stage.style.zoom = zoom.toFixed(3);
    scrollIfNeeded(main);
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
    const floor = least() / CELL, across = (main.clientWidth - 48) * 0.94;
    let best = null, narrow = null;
    for (let k = 1; k <= (upright() ? n : 1); k++) {
      lines(box, k);
      const size = measure(box);
      const zoom = Math.min(across / size.width, Math.min(main.clientHeight * 0.8, inner(main)) / size.height);
      if (!best || zoom > best.zoom + 0.001) best = { k, zoom, width: size.width };
      if (!narrow && size.width * floor <= across) narrow = { k, zoom, width: size.width };
    }
    // No cell below the least target. When the largest cells are smaller than that, the fewest
    // lines that fit the width at the least size, and what then does not fit scrolls down.
    if (best.zoom < floor && narrow) best = narrow;
    lines(box, best.k);
    box.style.width = `${best.width}px`;
    // The beat numbers sit above the grid's box: what they need, at zoom 1.
    box.style.marginTop = "";
    let above = 0;
    for (const el of box.querySelectorAll("*")) {
      const b = el.getBoundingClientRect();
      if (b.height) above = Math.max(above, box.getBoundingClientRect().top - b.top);
    }
    box.style.zoom = Math.max(best.zoom, floor).toFixed(3);
    scrollIfNeeded(main);
    // Scrolled from its top, the middle would cut them: room above the grid.
    if (main.classList.contains("mt-scrolls") && above > 0) box.style.marginTop = `${above}px`;
  }


  // Live mode: the stage fits the width it has, and the panel shows the current item.
  function fitLive() {
    const stage = document.getElementById("lvstg");
    if (!stage) return;
    const main = document.getElementById("lvmain"), keys = document.getElementById("lvkey");
    stage.style.zoom = 1;
    stage.style.flex = "none";
    const natural = stage.getBoundingClientRect().height + 24;
    const room = main.clientHeight - keys.getBoundingClientRect().height - 40;
    const zoom = Math.min(1.4, (main.clientWidth - 32) / 480, room / natural);
    stage.style.flex = "";
    stage.style.zoom = Math.max(zoom, 0.6).toFixed(3);
    keys.style.width = `${Math.min(760, main.clientWidth - 32)}px`;
    const panel = document.getElementById("lvpnl"), current = panel?.querySelector("[aria-current]");
    panel.scrollTop = current && current.offsetTop + current.offsetHeight > panel.clientHeight ? current.offsetTop - panel.clientHeight / 3 : 0;
  }
  function fit() { fitStage(); fitFullScreen(); fitEditor(); fitLive(); }
  addEventListener("load", fit);
  addEventListener("resize", fit);
})();
