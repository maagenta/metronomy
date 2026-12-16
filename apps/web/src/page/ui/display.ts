// The beat display (views.md §0.2): the lights, the mini-grid, the counters, the beat animation and
// the screen flash. They follow the clock, the visual render (ENGINE §7): each draws again only
// when what it shows changes, not at every frame.

import type { ReactiveController, ReactiveControllerHost } from "lit";
import { customElement, property } from "lit/decorators.js";
import { COLOURS, type Prefs } from "../../shared/model.js";
import { A, B, beatState, C, type Pattern } from "../../shared/pattern.js";
import { t } from "../../strings.js";
import { app } from "../app.js";
import type { Visual } from "../clock.js";
import { clock } from "../format.js";
import { store } from "../store.js";
import { html, MtElement, MtStoreElement, muteGlyph, nothing } from "./base.js";

/** Draws its host again when the part of the visual it shows changes. */
export class ClockController implements ReactiveController {
  private off: (() => void) | null = null;
  private last = "";
  constructor(private host: ReactiveControllerHost, private key: (v: Visual) => string) { host.addController(this); }
  hostConnected() {
    this.off = app.clock.subscribe(v => {
      const k = this.key(v);
      if (k !== this.last) { this.last = k; this.host.requestUpdate(); }
    });
  }
  hostDisconnected() { this.off?.(); this.off = null; }
}

export function soundColours(prefs: Prefs) {
  return [COLOURS[prefs.accent_color], COLOURS[prefs.beat_color], COLOURS[prefs.subdivision_color]];
}

// ---- 0.2.2 Beat lights ----

@customElement("mt-beat-lights")
export class MtBeatLights extends MtStoreElement {
  @property({ attribute: false }) pattern: Pattern = [[A], [B], [B], [B]];
  /** Lit by the beat being heard. */
  @property({ type: Boolean }) follow = false;
  /** A still frame: that beat, from 0, drawn as the one being played. */
  @property({ type: Number }) current = -1;
  /** At most that many lights a row, all of one size: full screen (1.15). */
  @property({ type: Number }) columns = 0;
  /** Only shown, as in live mode and full screen: a picture, not buttons. */
  @property({ type: Boolean }) picture = false;
  @property() lightsStyle = "";
  private clockCtl = new ClockController(this, v => (this.follow ? String(v.beat) : ""));

  protected override render() {
    void this.clockCtl;
    const n = this.pattern.length;
    const [accent, beat] = soundColours(store.s.prefs);
    const current = this.follow ? app.clock.v.beat : this.current;
    const compact = n >= 8;
    const lights = this.pattern.map((b, i) => {
      const state = beatState(b);
      const m = state === "muted";
      const bg = m ? "#7d7d7d" : state === "accent" ? accent.hex : beat.hex;
      const ring = m ? "#4d4d4d" : state === "accent" ? accent.ring : beat.ring;
      const on = current === i;
      const look = on
        // The light being played keeps its size and only gains the white ring, so it never covers its neighbours (ADR-0069).
        ? `background: ${bg}; box-shadow: 0 0 0 3px ${ring}, 0 0 0 ${compact ? 5 : 6}px #f2f2f2`
        : `background: ${bg}; box-shadow: 0 0 0 3px ${ring}`;
      const said = t("beat_light", { n: i + 1, state: t(m ? "beat_muted" : state === "accent" ? "beat_accented" : "beat_normal") });
      const glyph = html`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#333333" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display: ${m ? "flex" : "none"}"><path d="M4 9h4l5-4v14l-5-4H4z"></path><path d="M16 9l5 6M21 9l-5 6"></path></svg>`;
      return this.picture
        ? html`<div class="mt-light" role="img" aria-label=${said} style="width: 34px; height: 34px; border-radius: 50%; ${look}; display: flex; align-items: center; justify-content: center">${glyph}</div>`
        : html`<button type="button" class="mt-light" aria-label=${said} data-help="beat_light" @click=${() => app.cycleBeat(i)} style="padding: 0; border: 0; cursor: pointer; width: 34px; height: 34px; border-radius: 50%; ${look}; display: flex; align-items: center; justify-content: center">${glyph}</button>`;
    });
    const layout = this.columns > 0
      ? `display: grid; grid-template-columns: repeat(${Math.min(n, this.columns)}, 1fr); justify-items: center; row-gap: 18px; padding: 0`
      : compact
        ? "display: grid; grid-template-columns: repeat(8, 1fr); justify-items: center; row-gap: 24px; padding: 0 3px"
        : `display: flex; justify-content: ${n === 1 ? "center" : "space-between"}; padding: 0 32px`;
    return html`<div id="trckf" style="${layout}; margin: 30px 0; flex-shrink: 0; ${this.lightsStyle}">${lights}</div>`;
  }
}

// ---- 0.2.4 Mini-grid ----

@customElement("mt-mini-grid")
export class MtMiniGrid extends MtStoreElement {
  @property({ attribute: false }) pattern: Pattern = [[A], [B], [B], [B]];
  @property({ type: Boolean }) follow = false;
  @property({ type: Boolean }) picture = false;
  @property({ type: Number }) maxHeight = 150;
  @property() gridStyle = "";
  private clockCtl = new ClockController(this, v => (this.follow ? String(v.column) : ""));

  private open = () => { if (!this.picture) this.dispatchEvent(new CustomEvent("open", { bubbles: true })); };

  protected override render() {
    void this.clockCtl;
    const cells = this.pattern.flat();
    const total = cells.length;
    const colours = soundColours(store.s.prefs).map(c => c.hex);
    // Blocks of whole beats, up to 32 columns each (ADR-0058).
    const blocks: number[][] = [];
    let block: number[] = [];
    let col = 0;
    for (const beat of this.pattern) {
      if (block.length && block.length + beat.length > 32) { blocks.push(block); block = []; }
      for (let i = 0; i < beat.length; i++) block.push(col++);
    }
    if (block.length) blocks.push(block);
    const per = Math.max(...blocks.map(b => b.length));
    const lines = blocks.length;
    const max = this.maxHeight;
    const low = lines * 49 + (lines - 1) * 10 > max;
    const between = low ? 4 : 10, rowGap = low ? 1 : 2;
    const rowH = low ? Math.max(2, Math.floor(((max - (lines - 1) * between) / lines - 2 * rowGap) / 3)) : 15;
    const playhead = this.follow ? app.clock.v.column : -1;
    const bits = [A, B, C];
    const beats = this.pattern.length, clicks = this.pattern[0]?.length ?? 1;
    const said = t("pattern_summary", { beats: t("n_beats", { n: beats }), clicks: t("n_clicks", { n: clicks }) });
    return html`<div id="grdpt" role=${this.picture ? "img" : "button"} tabindex=${this.picture ? nothing : 0} aria-label=${said} data-help=${this.picture ? nothing : "mini_grid"}
      @click=${this.open} @keydown=${(e: KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); this.open(); } }}
      style="position: relative; display: flex; flex-direction: column; gap: ${between}px; width: 284px; margin: 30px auto; flex-shrink: 0; cursor: ${this.picture ? "default" : "pointer"}; ${this.gridStyle}">
      ${blocks.map(b => {
        const cellW = (284 - 2 * (per - 1)) / per;
        const head = b.indexOf(playhead);
        return html`<div class="gblck" style="position: relative; display: grid; grid-template-columns: repeat(${per}, 1fr); grid-auto-rows: ${rowH}px; gap: ${rowGap}px 2px">
          ${[0, 1, 2].map(r => Array.from({ length: per }, (_, k) => k < b.length
            ? html`<div style="border-radius: ${Math.min(2, rowH / 2)}px; background: ${cells[b[k]] & bits[r] ? colours[r] : "#3a3a38"}"></div>`
            : html`<div></div>`))}
          ${head >= 0 ? html`<div aria-hidden="true" style="position: absolute; top: -3px; bottom: -3px; left: ${(head * (cellW + 2) - 3).toFixed(2)}px; width: ${(cellW + 6).toFixed(2)}px; box-sizing: border-box; border: 2px solid #f2f2f2; border-radius: 4px; pointer-events: none"></div>` : nothing}
        </div>`;
      })}
    </div>`;
    void total;
  }
}

// ---- 0.2.1 Counters row ----

@customElement("mt-counters-row")
export class MtCountersRow extends MtElement {
  /** Any of time, setlist, bar, beat. */
  @property() show = "bar beat";
  @property() timeLabel = "";
  /** Live mode's setlist time before this run: the runs before a pause, and before a Stop. */
  @property({ type: Number }) setlistSeconds = 0;
  /** Seconds left of the pause between items: Next in, in place of Beat (4.5.8). */
  @property({ type: Number }) nextIn: number | null = null;
  @property() valueSize = "30px";
  @property({ type: Boolean }) timeRow = false;
  @property({ type: Boolean }) live = false;
  @property() rowStyle = "";
  private clockCtl = new ClockController(this, v => `${v.bar}|${v.beatNo}|${v.elapsed}|${v.runElapsed}|${v.countIn}`);

  protected override render() {
    void this.clockCtl;
    const v = app.clock.v;
    const show = this.show.split(/\s+/);
    const size = this.valueSize;
    const label = (s: string) => html`<div style="font-size: 16px; color: #bdbdbd">${s}</div>`;
    const value = (s: string | number, extra = "") => html`<div style="font-size: ${size}; margin-top: 4px; font-variant-numeric: tabular-nums; ${extra}">${s}</div>`;
    const countIn = this.live ? v.countIn : null;
    let beatCell;
    if (this.nextIn !== null) {
      const p2 = (n: number) => String(n).padStart(2, "0");
      const left = Math.max(0, this.nextIn);
      beatCell = html`${label(t("next_in"))}<div role="timer" aria-label=${t("next_item_in", { n: left })} style="font-size: ${size}; margin-top: 4px; color: #6bb7d9; white-space: nowrap; font-variant-numeric: tabular-nums"><span style="font-size: 0.55em">${p2(Math.floor(left / 60))}:${p2(left % 60)}</span></div>`;
    } else if (countIn !== null) {
      const scale = countIn.length <= 3 ? 1 : countIn.length === 4 ? 0.75 : 0.6;
      const [b, k] = countIn.split(".");
      beatCell = html`${label(t("count_in"))}<div role="timer" aria-label=${k ? t("count_in_bar_beat", { bar: b, beat: k }) : t("count_in_beats", { left: countIn })} style="font-size: ${size}; margin-top: 4px; color: #e3cf1a; white-space: nowrap; font-variant-numeric: tabular-nums"><span style="font-size: ${scale}em">${countIn}</span></div>`;
    } else beatCell = html`${label(t("beat"))}${value(this.nextIn !== null ? 1 : v.beatNo)}`;
    const elapsed = this.nextIn !== null ? 0 : v.elapsed;
    const cells: Record<string, unknown> = {
      time: html`${label(this.timeLabel || t("time"))}${value(clock(elapsed))}`,
      setlist: html`${label(t("setlist"))}${value(clock(this.setlistSeconds + (v.active && this.nextIn === null ? v.runElapsed : 0)), "color: #bdbdbd")}`,
      bar: html`${label(t("bar"))}${value(this.nextIn !== null ? 1 : v.bar)}`,
      beat: beatCell,
    };
    const on = ["time", "setlist", "bar", "beat"].filter(k => show.includes(k));
    if (on.length === 0) return nothing;
    if (on.length === 1) return html`<div id="pyphq" style="text-align: center; margin: 30px 32px 0; flex-shrink: 0; ${this.rowStyle}">${cells[on[0]]}</div>`;
    const ownRow = this.timeRow && on[0] === "time";
    const columns = Array(on.length - (ownRow ? 1 : 0)).fill("1fr").join(" ");
    return html`<div id="pyphq" style="display: grid; grid-template-columns: ${columns}; text-align: center; margin: 30px 32px 0; flex-shrink: 0; ${this.rowStyle}">
      ${on.map(k => html`<div style=${k === "time" && ownRow ? "grid-column: 1 / -1; margin-bottom: 16px" : ""}>${cells[k]}</div>`)}
    </div>`;
  }
}

// ---- 0.2.3 Animation track ----

@customElement("mt-animation-track")
export class MtAnimationTrack extends MtElement {
  @property() trackStyle = "";
  private ball: HTMLElement | null = null;
  private off: (() => void) | null = null;

  override connectedCallback() {
    super.connectedCallback();
    // The ball moves at every frame: set straight on its style, not drawn again.
    this.off = app.clock.subscribe(v => {
      this.ball ??= this.querySelector(".mt-ball");
      if (!this.ball) return;
      const show = v.active && v.pos?.state !== 2;
      this.ball.style.display = show ? "block" : "none";
      this.ball.style.left = `calc((100% - 34px) * ${v.ball.toFixed(4)})`;
    });
  }
  override disconnectedCallback() { super.disconnectedCallback(); this.off?.(); }

  protected override render() {
    return html`<div style="position: relative; height: 34px; margin: 40px 32px 0; flex-shrink: 0; ${this.trackStyle}" aria-hidden="true">
      <div style="position: absolute; left: 0; right: 0; top: 16px; height: 2px; background: #3a3a38"></div>
      <div class="mt-ball" style="display: none; position: absolute; left: 0; top: 0; width: 34px; height: 34px; box-sizing: border-box; border-radius: 50%; background: rgb(216, 23, 13); border: 3px solid rgba(78, 18, 15, 0.45)"></div>
    </div>`;
  }
}

// ---- 0.6.4 Screen flash ----

/** The view's background in the colour of the sound that clicked, under everything (VI-4). A
 *  muted beat, an empty cell and a silenced bar never flash. It fades within half the gap to the
 *  next flash or 150 ms. */
@customElement("mt-screen-flash")
export class MtScreenFlash extends MtElement {
  private off: (() => void) | null = null;
  private layer: HTMLElement | null = null;

  override connectedCallback() {
    super.connectedCallback();
    if (this.parentElement) this.parentElement.style.isolation = "isolate";
    this.off = app.clock.subscribe(v => this.onVisual(v));
  }
  override disconnectedCallback() { super.disconnectedCallback(); this.off?.(); }

  private onVisual(v: Visual) {
    const c = v.click;
    const prefs = store.s.prefs;
    if (!c || !prefs.flash_screen || c.muted || c.sounds === 0) return;
    const [accent, beat, sub] = soundColours(prefs);
    const pattern = app.patternPlaying();
    let colour: string | null = null;
    if (c.bar < 0) {
      // The count-in: an accent at the head of each of its bars, beats otherwise.
      colour = c.sounds & A ? (prefs.flash_on_accent ? accent.hex : null) : prefs.flash_on_beat ? beat.hex : null;
    } else if (store.s.state.mode === "Standard" && !store.s.ui.live) {
      // Standard mode mirrors the lights: the colour is the beat's state, wherever it is.
      const state = beatState(pattern[c.beat] ?? [B]);
      if (c.cell === 0) colour = state === "accent" ? (prefs.flash_on_accent ? accent.hex : null) : prefs.flash_on_beat ? beat.hex : null;
      else colour = prefs.flash_on_subdivision && c.sounds & C ? sub.hex : null;
    } else {
      // Advanced: a cell with several chosen sounds flashes once, in the first's colour.
      if (c.sounds & A && prefs.flash_on_accent) colour = accent.hex;
      else if (c.sounds & B && prefs.flash_on_beat) colour = beat.hex;
      else if (c.sounds & C && prefs.flash_on_subdivision) colour = sub.hex;
    }
    if (!colour) return;
    const layer = (this.layer ??= this.querySelector(".mt-flash"));
    if (!layer) return;
    const bpm = (v.microBpm || 120e6) / 1e6;
    const clicks = Math.max(1, (pattern[Math.max(0, c.beat)] ?? [0]).length);
    const gap = 60000 / bpm / clicks;
    const fade = Math.min(150, gap / 2);
    layer.getAnimations().forEach(a => a.cancel());
    layer.style.background = colour;
    layer.animate([{ opacity: 0.6 }, { opacity: 0 }], { duration: fade, easing: "ease-out", fill: "forwards" });
  }

  protected override render() {
    return html`<div class="mt-flash" aria-hidden="true" style="position: absolute; inset: 0; z-index: -1; pointer-events: none; opacity: 0"></div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "mt-beat-lights": MtBeatLights;
    "mt-mini-grid": MtMiniGrid;
    "mt-counters-row": MtCountersRow;
    "mt-animation-track": MtAnimationTrack;
    "mt-screen-flash": MtScreenFlash;
  }
}

export { muteGlyph };
