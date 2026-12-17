// The script half of the rule 0.9.3 Responsive (web-tablet/rules/0.9.3-Responsive.js): the
// stage, full screen, the rhythm editor's grid and live mode fitted to the window. Its CSS half is
// in styles.ts. Called after a screen draws and when the window changes size.

const UPRIGHT = "(orientation: portrait), (max-width: 1279px)";
const upright = () => matchMedia(UPRIGHT).matches;
// The least size of a light or a cell: 24 px, WCAG 2.2's AA minimum, or 44 px by touch
// (ADR-0042 item 2, ADR-0052). A light is 34 px and a cell 39 px at zoom 1.
const least = () => (matchMedia("(pointer: coarse)").matches ? 44 : 24);
const LIGHT = 34, CELL = 39;
/** The web app asked for on a phone, upright (index.html): all that is there must fit its width. */
const phone = () => "phone" in document.documentElement.dataset && innerWidth < 600;
const STAGE_ZOOM = 2.2;

const inner = (main: HTMLElement) => main.clientHeight - parseFloat(getComputedStyle(main).paddingBottom);

function scrollIfNeeded(main: HTMLElement) {
  main.classList.remove("mt-scrolls");
  if (main.scrollHeight > main.clientHeight + 1) main.classList.add("mt-scrolls");
}

/** The box around everything an element draws, at zoom 1. */
function measure(el: HTMLElement) {
  el.style.zoom = "1";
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

function fitStage() {
  const stage = document.getElementById("stage");
  if (!stage) return;
  const main = stage.parentElement!;
  if (stage.querySelector("mt-mini-grid")) {
    const size = measure(stage);
    if (!size.width || !Number.isFinite(size.width)) return;
    stage.style.width = `${size.width}px`;
    stage.style.zoom = Math.min(((main.clientWidth - 48) * 0.88) / size.width, Math.min(main.clientHeight * 0.7, inner(main)) / size.height).toFixed(3);
    scrollIfNeeded(main);
    return;
  }
  stage.style.width = "440px";
  const w = Math.max(innerWidth, upright() ? 600 : 1280), h = Math.max(innerHeight, 640);
  let zoom = upright() ? Math.min((STAGE_ZOOM * w) / 1280, (STAGE_ZOOM * h) / 900) : STAGE_ZOOM * Math.min(w / 1440, h / 900);
  const across = (main.clientWidth - 16) / 440;
  const floor = phone() ? Math.min(least() / LIGHT, across) : least() / LIGHT;
  zoom = Math.max(zoom, floor);
  if (phone()) zoom = Math.min(zoom, across);
  stage.style.zoom = "1";
  const tall = stage.getBoundingClientRect().height, room = inner(main);
  if (tall * zoom > room) zoom = Math.max(room / tall, floor);
  stage.style.zoom = zoom.toFixed(3);
  scrollIfNeeded(main);
}

function fitFullScreen() {
  const stage = document.getElementById("fsstg");
  if (!stage) return;
  let size: { width: number; height: number }, wide = 0.92;
  if (stage.querySelector("mt-mini-grid")) {
    size = measure(stage);
    stage.style.width = `${size.width}px`;
  } else {
    wide = 0.84;
    stage.style.zoom = "1";
    const box = stage.getBoundingClientRect();
    size = { width: box.width, height: box.height };
  }
  if (!size.width || !size.height) return;
  stage.style.zoom = Math.min((innerWidth * wide) / size.width, (innerHeight * 0.8) / size.height).toFixed(3);
}

const EDITOR_CELL = 0.06;
function fitEditor() {
  for (const box of document.querySelectorAll<HTMLElement>("#pgrid")) {
    const grid = box.querySelector<HTMLElement>("#gscrl");
    if (!grid) continue;
    const main = box.parentElement!;
    const zoom = Math.max(least(), Math.round(Math.min(innerWidth, innerHeight) * EDITOR_CELL)) / CELL;
    box.style.zoom = String(zoom);
    box.style.width = `${(main.clientWidth - 32) / zoom}px`;
    box.style.flexShrink = "0";
    Object.assign(grid.style, { width: "max-content", maxWidth: "100%", margin: "0 auto", overflowX: "auto", overflowY: "hidden", scrollbarWidth: "thin", scrollbarColor: "#6b6964 transparent", padding: "6px 0 10px" });
    if (!grid.dataset.wheel) {
      grid.dataset.wheel = "1";
      grid.addEventListener("wheel", e => {
        if (Math.abs(e.deltaY) <= Math.abs(e.deltaX) || grid.scrollWidth <= grid.clientWidth || main.scrollHeight > main.clientHeight + 1) return;
        grid.scrollLeft += e.deltaY;
        e.preventDefault();
      }, { passive: false });
    }
    if (main.id === "wmain") scrollIfNeeded(main);
  }
}

function fitLive() {
  const stage = document.getElementById("lvstg");
  if (!stage) return;
  const main = document.getElementById("lvmain")!, keys = document.getElementById("lvkey")!;
  stage.style.zoom = "1";
  stage.style.flex = "none";
  const natural = stage.getBoundingClientRect().height + 24;
  const room = main.clientHeight - keys.getBoundingClientRect().height - 40;
  const zoom = Math.min(1.4, (main.clientWidth - 32) / 480, room / natural);
  stage.style.flex = "";
  stage.style.zoom = Math.max(zoom, 0.6).toFixed(3);
  keys.style.width = `${Math.min(760, main.clientWidth - 32)}px`;
  const panel = document.getElementById("lvpnl"), current = panel?.querySelector<HTMLElement>("[aria-current]");
  if (panel) panel.scrollTop = current && current.offsetTop + current.offsetHeight > panel.clientHeight ? current.offsetTop - panel.clientHeight / 3 : 0;
}

let queued = false;
/** Fits what is on screen, once per frame however many screens ask. */
export function fitAll() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => {
    queued = false;
    fitStage();
    fitFullScreen();
    fitEditor();
    fitLive();
  });
}

addEventListener("resize", fitAll);
document.fonts?.ready.then(fitAll);
