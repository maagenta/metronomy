// The Metronome and Pattern tabs of the web (views web 1, 2 and their states): the stage in the
// middle, with the beat display alone, and every control in a bar across the foot (#mnbar); the
// rhythm editor (2.1) with its own bar (#rgctl); the controls hidden (1.5); full screen (1.15,
// 2.4). The DOM and its ids are the mockups', so the rule 0.9.3 Responsive applies as drawn
// (styles.ts, responsive.ts).

import { customElement, state } from "lit/decorators.js";
import { A, B, C, type Pattern } from "../../shared/pattern.js";
import { t } from "../../strings.js";
import { app } from "../app.js";
import { store } from "../store.js";
import { chevronButton, editorCloseButton, editorResetButton, mixerButton } from "./bar.js";
import { html, MtElement, MtStoreElement, nothing } from "./base.js";
import { ClockController, soundColours } from "./display.js";
import { fitAll } from "./responsive.js";
import "./bar.js";
import "./display.js";

const tabStyle = "position: absolute; left: 50%; bottom: 100%; width: 72px; height: 28px; margin-bottom: 1px; transform: translateX(-50%); border-radius: 14px 14px 0 0; background: #2f2e2c; box-shadow: 0 -1px 0 #3a3936, 1px 0 0 #3a3936, -1px 0 0 #3a3936; display: flex; align-items: center; justify-content: center";
const barStyle = "position: relative; flex-shrink: 0; height: 112px; box-sizing: border-box; display: flex; align-items: center; padding: 0 24px 0 32px; background: #2f2e2c; border-top: 1px solid #3a3936";

@customElement("mt-main-tab")
export class MtMainTab extends MtStoreElement {
  protected override updated() { fitAll(); }

  private stage() {
    const s = store.s;
    const p = s.prefs;
    const pattern = app.pattern();
    const pattern_tab = s.ui.tab === "pattern";
    const show = [p.show_elapsed_time ? "time" : "", p.show_bar_counter ? "bar" : "", p.show_beat_counter ? "beat" : ""].filter(Boolean).join(" ");
    const animation = !pattern_tab && p.beat_animation && app.shownBpm() <= p.hide_animation_above_bpm || (!pattern_tab && p.beat_animation && p.hide_animation_above_bpm >= p.max_bpm);
    return html`<div id="stage" style="width: 440px; zoom: 2.2; flex-shrink: 0; display: flex; flex-direction: column">
      ${show ? html`<mt-counters-row .show=${show} .timeRow=${s.ui.collapsed && show.split(" ").length === 3}></mt-counters-row>` : nothing}
      ${pattern_tab
        ? html`<mt-mini-grid .pattern=${pattern} follow @open=${() => store.ui({ editor: true })}></mt-mini-grid>`
        : html`<mt-beat-lights .pattern=${pattern} follow .lightsStyle=${show || animation ? "margin-bottom: 0" : ""}></mt-beat-lights>`}
      ${animation ? html`<mt-animation-track></mt-animation-track>` : nothing}
    </div>`;
  }

  private bar() {
    const s = store.s;
    const playing = s.transport !== "idle";
    const pattern_tab = s.ui.tab === "pattern";
    return html`<div id="mnbar" style=${barStyle}>
      <div id="mntab" title=${pattern_tab ? t("open_rhythm_editor") : t("hide_controls")} style=${tabStyle}>
        ${chevronButton({ label: pattern_tab ? t("open_rhythm_editor") : t("hide_controls"), up: false, onClick: () => pattern_tab ? store.ui({ editor: true }) : store.ui({ collapsed: true }) })}
      </div>
      <mt-action-row ?polyrhythm=${pattern_tab} style="display: contents"></mt-action-row>
      <span aria-hidden="true" style="width: 1px; height: 48px; margin: 0 16px; background: #3a3936"></span>
      <mt-transport-row style="display: contents"></mt-transport-row>
      <span style="flex: 1"></span>
      ${playing
        ? html`<div style="width: 300px; margin-right: 16px; padding-right: 16px; border-right: 1px solid #3a3936"><mt-tempo-percent-buttons rowStyle="margin: 0"></mt-tempo-percent-buttons></div>`
        : html`<mt-stats-row style="display: contents"></mt-stats-row>`}
      <div id="mntmp" style="display: flex; justify-content: flex-end; align-items: center; gap: 8px">
        <div style="zoom: 0.65"><mt-bpm-strip stripStyle="width: 364px; height: 80px; margin-top: 0; border-radius: 40px; align-items: center"></mt-bpm-strip></div>
        <button type="button" id="tmarw" aria-label=${s.ui.slider ? t("hide_tempo_slider") : t("show_tempo_slider")} aria-haspopup="dialog" aria-expanded=${String(s.ui.slider)} title=${t("tempo_slider")} data-help="slider_arrow"
          @click=${() => store.ui({ slider: !s.ui.slider })}
          style="width: 44px; height: 44px; padding: 0; border: 0; border-radius: 50%; background: ${s.ui.slider ? "#3a3936" : "none"}; color: ${s.ui.slider ? "#6bb7d9" : "#9a9a9a"}; display: flex; align-items: center; justify-content: center">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d=${s.ui.slider ? "M6 9l6 6 6-6" : "M6 15l6-6 6 6"}></path></svg></button>
      </div>
      ${s.ui.slider ? html`<div id="tmpop" role="dialog" aria-label=${t("tempo_slider")} style="position: absolute; right: 160px; bottom: calc(100% + 12px); width: 520px; box-sizing: border-box; padding: 4px 8px 14px; border-radius: 20px; background: #2f2e2c; border: 1px solid #3a3936; box-shadow: 0 12px 32px rgba(0, 0, 0, 0.4); z-index: 5">
        <mt-tempo-slider></mt-tempo-slider><mt-tempo-marking markStyle="margin-top: 6px"></mt-tempo-marking></div>` : nothing}
      <mt-snack-slot place="bar"></mt-snack-slot>
    </div>`;
  }

  protected override render() {
    const ui = store.s.ui;
    if (ui.fullScreen) return this.fullScreen();
    if (ui.tab === "pattern" && ui.editor) return html`<mt-rhythm-editor></mt-rhythm-editor>`;
    const collapsed = ui.collapsed;
    return html`
      <mt-full-screen-button buttonStyle="top: 80px; right: 24px"></mt-full-screen-button>
      <main id="wmain" style="flex: 1; min-height: 0; display: flex; align-items: center; justify-content: center; padding: 0 64px">${this.stage()}</main>
      ${collapsed
        ? html`<div id="mnfoot" style="position: relative; flex-shrink: 0; height: 0">
            <div id="mntab" title=${t("show_controls")} style=${tabStyle}>${chevronButton({ label: t("show_controls"), up: true, onClick: () => store.ui({ collapsed: false }) })}</div>
            <mt-snack-slot place="foot"></mt-snack-slot></div>`
        : this.bar()}`;
  }

  private fullScreen() {
    const pattern = app.pattern();
    return html`<div id="fsview" style="position: absolute; inset: 0; z-index: 8; display: flex; align-items: center; justify-content: center; background: #282725">
      <mt-full-screen-button exit buttonStyle="top: 16px; right: 24px"></mt-full-screen-button>
      ${store.s.ui.tab === "pattern"
        ? html`<div id="fsstg"><mt-mini-grid .pattern=${pattern} follow picture .maxHeight=${400} gridStyle="margin: 0"></mt-mini-grid></div>`
        : html`<div id="fsstg" style="width: ${Math.min(pattern.length, 8) * 52}px"><mt-beat-lights .pattern=${pattern} follow picture .columns=${8} lightsStyle="margin: 0"></mt-beat-lights></div>`}
    </div>`;
  }
}

// ---- 0.2.5 Rhythm grid and the rhythm editor (2.1) ----

@customElement("mt-rhythm-grid")
export class MtRhythmGrid extends MtStoreElement {
  /** The pattern, and where a change goes: the main screen's by default, or the preset editor's. */
  pattern: Pattern | null = null;
  onToggle: ((beat: number, cell: number, bit: number) => void) | null = null;
  /** Follows the playhead (UI-SPEC §4.1). */
  follow = true;
  @state() private focusAt = { r: 0, c: 0 };
  private userScrolled = false;
  private lastBeat = -1;
  private clockCtl = new ClockController(this, v => (this.follow ? String(v.column) : ""));

  private cells() {
    const p = this.pattern ?? app.pattern();
    const list: { beat: number; cell: number; col: number }[] = [];
    let col = 0;
    p.forEach((b, beat) => b.forEach((_, cell) => list.push({ beat, cell, col: col++ })));
    return { p, list };
  }

  private toggle(beat: number, cell: number, bit: number) {
    if (this.onToggle) this.onToggle(beat, cell, bit);
    else app.toggleCell(beat, cell, bit);
  }

  private keydown = (e: KeyboardEvent) => {
    const cell = (e.target as HTMLElement).closest<HTMLElement>('[role="switch"]');
    if (!cell) return;
    const { list } = this.cells();
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      e.stopPropagation();
      const at = list[Number(cell.dataset.col)];
      this.toggle(at.beat, at.cell, [A, B, C][Number(cell.dataset.row)]);
      return;
    }
    const move: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
    const m = move[e.key];
    if (!m) return;
    e.preventDefault();
    e.stopPropagation();
    const r = Math.max(0, Math.min(2, Number(cell.dataset.row) + m[0]));
    const c = Math.max(0, Math.min(list.length - 1, Number(cell.dataset.col) + m[1]));
    this.focusAt = { r, c };
    this.updateComplete.then(() => this.querySelector<HTMLElement>(`[data-row="${r}"][data-col="${c}"]`)?.focus());
  };

  protected override updated() {
    if (!this.follow) return;
    // While playing, the grid scrolls by itself, a beat group at a time, so the playhead never
    // leaves the screen; scrolled by hand, following stops until the playhead is seen again.
    const scroller = this.querySelector<HTMLElement>("#gscrl");
    const col = app.clock.v.column;
    if (!scroller || col < 0) { this.lastBeat = -1; return; }
    const { list } = this.cells();
    const at = list[col];
    if (!at || at.beat === this.lastBeat) return;
    this.lastBeat = at.beat;
    const head = this.querySelector<HTMLElement>(`[data-beat-start="${at.beat}"]`);
    if (!head) return;
    const left = head.offsetLeft - 36;
    const visible = head.offsetLeft >= scroller.scrollLeft + 30 && head.offsetLeft + head.offsetWidth <= scroller.scrollLeft + scroller.clientWidth;
    if (this.userScrolled && !visible) return;
    this.userScrolled = false;
    const nextBeat = this.querySelector<HTMLElement>(`[data-beat-start="${at.beat + 1}"]`);
    const end = nextBeat ? nextBeat.offsetLeft : scroller.scrollWidth;
    if (at.beat === 0) scroller.scrollTo({ left: 0, behavior: "smooth" });
    else if (end > scroller.scrollLeft + scroller.clientWidth || head.offsetLeft < scroller.scrollLeft) scroller.scrollTo({ left, behavior: "smooth" });
  }

  protected override render() {
    void this.clockCtl;
    const { p, list } = this.cells();
    const colours = soundColours(store.s.prefs).map(c => c.hex);
    const sounds = ["accent", "beat", "subdivision"] as const;
    const bits = [A, B, C];
    // Grid columns: the labels, then each beat's cells, with a 5 px separator between beats.
    const colOf = (i: number) => {
      const at = list[i];
      let n = 2;
      for (let b = 0; b < at.beat; b++) n += p[b].length + 1;
      return n + at.cell;
    };
    const template = p.map(b => b.map(() => "39px").join(" ")).join(" 5px ");
    const head = this.follow ? app.clock.v.column : -1;
    let starts = 0;
    const beatNums = p.map((b, i) => { const c = starts; starts += b.length; return { i, c }; });
    const label = (r: number, letter: string) => html`<div role="button" tabindex="0" aria-label=${t(`play_sound_${sounds[r]}` as "play_sound_accent")} data-help="row_label"
      @click=${() => app.preview(app.soundSpec(), r as 0 | 1 | 2)} @keydown=${(e: KeyboardEvent) => { if (e.key === "Enter") app.preview(app.soundSpec(), r as 0 | 1 | 2); }}
      style="grid-row: ${r + 2}; align-self: center; justify-self: center; position: relative; left: -1.5px; font-size: 22px; color: #e8e8e8; text-box: trim-both cap alphabetic; cursor: pointer">${letter}</div>`;
    return html`<div id="gscrl" @scroll=${() => { if (app.clock.v.column >= 0) this.userScrolled = true; }} @keydown=${this.keydown}
      style="position: relative; width: 100%; flex-shrink: 0; scrollbar-width: none; scroll-padding: 0 16px 0 36px">
      <div id="grdpt" style="display: grid; grid-template-columns: 27px ${template}; grid-template-rows: 30px 39px 39px 39px; gap: 4px; width: max-content; padding: 0 16px 0 1.5px">
        <div style="grid-column: 1; grid-row: 1 / 5; display: grid; grid-template-rows: subgrid; position: sticky; left: 0; z-index: 2; background: var(--grid-surface, #282725); box-shadow: 4px 0 0 var(--grid-surface, #282725)">
          ${label(0, "A")}${label(1, "B")}${label(2, "C")}
        </div>
        ${beatNums.map(({ i, c }) => html`<div aria-hidden="true" data-beat-start=${i} style="grid-column: ${colOf(c)}; grid-row: 1; align-self: end; justify-self: start; margin: 0 0 16px 10px; font-size: 22px; color: #e8e8e8; text-box: trim-both cap alphabetic">${i + 1}</div>`)}
        ${beatNums.slice(0, -1).map(({ c, i }) => html`<div style="grid-column: ${colOf(c) + p[i].length}; grid-row: 2 / 5; justify-self: center; width: 1px; margin: -22px 0 -2px; background: #4d4b48"></div>`)}
        <div role="grid" aria-label=${t("pattern_grid", { beats: t("n_beats", { n: p.length }), clicks: t("n_clicks", { n: p[0]?.length ?? 1 }) })} style="display: contents">
          ${[0, 1, 2].map(r => html`<div role="row" aria-label=${t(`sound_${sounds[r]}` as "sound_accent")} style="display: contents">
            ${list.map((at, i) => {
              const on = (p[at.beat][at.cell] & bits[r]) !== 0;
              const focus = this.focusAt.r === r && this.focusAt.c === i;
              return html`<div role="gridcell" style="display: contents"><div role="switch" aria-checked=${String(on)} tabindex=${focus ? 0 : -1} data-row=${r} data-col=${i}
                aria-label=${t("grid_cell", { beat: String(at.beat + 1), click: String(at.cell + 1), sound: t(`sound_${sounds[r]}_lower` as "sound_accent_lower") })}
                @click=${() => { this.focusAt = { r, c: i }; this.toggle(at.beat, at.cell, bits[r]); }}
                style="grid-column: ${colOf(i)}; grid-row: ${r + 2}; box-sizing: border-box; border: 1px solid ${on ? colours[r] : "#d6d6d6"}; border-radius: 3px; background: ${on ? colours[r] : "transparent"}; box-shadow: ${on ? "inset 0 0 0 2px #fff" : "none"}; cursor: pointer"></div></div>`;
            })}
          </div>`)}
        </div>
        ${head >= 0 && head < list.length ? html`<div aria-hidden="true" style="grid-column: ${colOf(head)}; grid-row: 2 / 5; margin: -3px; border: 2px solid #f2f2f2; border-radius: 6px; pointer-events: none"></div>` : nothing}
      </div>
    </div>`;
  }
}

@customElement("mt-rhythm-editor")
export class MtRhythmEditor extends MtStoreElement {
  /** Over the preset editor (4.3.1.1): ∧ goes back to it, and there is no ×: its ← goes back too. */
  inEditor = false;
  protected override updated() { fitAll(); }
  protected override render() {
    const show = [store.s.prefs.show_elapsed_time ? "time" : "", store.s.prefs.show_bar_counter ? "bar" : "", store.s.prefs.show_beat_counter ? "beat" : ""].filter(Boolean).join(" ");
    return html`
      <main id="wmain" style="position: relative; flex: 1; min-height: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 32px; padding: 0 64px">
        ${this.inEditor ? nothing : editorCloseButton(() => store.ui({ editor: false }))}
        ${show ? html`<div style="width: 440px; zoom: 1.4; flex-shrink: 0"><mt-counters-row .show=${show} rowStyle="margin-top: 0"></mt-counters-row></div>` : nothing}
        <div id="pgrid" style="width: 1120px; zoom: 1.2; flex-shrink: 0"><mt-rhythm-grid></mt-rhythm-grid></div>
      </main>
      <div id="rgctl" style="position: relative; flex-shrink: 0; height: 112px; box-sizing: border-box; display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; padding: 0 40px; background: #2f2e2c; border-top: 1px solid #3a3936">
        <div id="rgtab" title=${t("back_to_pattern")} style=${tabStyle}>${chevronButton({ label: t("back_to_pattern"), up: true, small: true, onClick: () => (this.inEditor ? store.ui({ sub: null }) : store.ui({ editor: false })) })}</div>
        <div id="rgtls" style="display: flex; align-items: center; gap: 8px">${mixerButton()}${editorResetButton()}</div>
        <div style="width: 420px"><mt-editor-transport></mt-editor-transport></div>
        <div style="display: flex; justify-content: flex-end"><mt-bpm-strip stripStyle="width: 364px; height: 80px; margin-top: 0; border-radius: 40px; align-items: center"></mt-bpm-strip></div>
        <mt-snack-slot place="bar"></mt-snack-slot>
      </div>`;
  }
}

/** Where the snackbar sits: just above the bar of controls, or at the foot (UI-SPEC §2.2). */
@customElement("mt-snack-slot")
export class MtSnackSlot extends MtStoreElement {
  place: "bar" | "foot" | "window" | "view" = "view";
  override connectedCallback() {
    super.connectedCallback();
    this.place = (this.getAttribute("place") as MtSnackSlot["place"]) ?? "view";
  }
  protected override render() {
    const snack = store.s.ui.snack;
    if (!snack) return nothing;
    // Only the innermost slot that is shown draws it.
    const slots = [...document.querySelectorAll("mt-snack-slot")];
    if (slots[slots.length - 1] !== this) return nothing;
    const where = this.place === "bar" ? "left: 50%; right: auto; width: 480px; margin-left: -240px; bottom: calc(100% + 41px)"
      : this.place === "foot" ? "left: 50%; right: auto; width: 480px; margin-left: -240px; bottom: 44px"
      : this.place === "window" ? "left: 16px; right: 16px; bottom: 16px"
      : "left: 50%; right: auto; width: 480px; margin-left: -240px; bottom: 24px";
    return html`<mt-snackbar .snack=${snack} .placeStyle=${where}></mt-snackbar>`;
  }
}

@customElement("mt-snackbar")
export class MtSnackbar extends MtElement {
  snack: { message: string; name?: string; action?: string; onAction?: () => void } | null = null;
  placeStyle = "";
  private ro: ResizeObserver | null = null;

  protected override updated() {
    const text = this.querySelector<HTMLElement>(".mt-snack-text");
    if (!text || !this.snack) return;
    const { message, name = "" } = this.snack;
    const write = (n: string) => { text.textContent = message.replace("{name}", () => n); };
    // A long name is cut with … so the text keeps two lines at most (UI-SPEC §2.2).
    const fit = () => {
      write(name);
      for (let n = name.length - 1; n > 0 && text.offsetHeight > 68; n--) write(name.slice(0, n).trimEnd() + "…");
    };
    fit();
    this.ro?.disconnect();
    this.ro = new ResizeObserver(fit);
    this.ro.observe(text);
  }
  override disconnectedCallback() { super.disconnectedCallback(); this.ro?.disconnect(); }

  protected override render() {
    const s = this.snack;
    if (!s) return nothing;
    return html`<div role="status" style="position: absolute; z-index: 15; min-height: 48px; box-sizing: border-box; display: flex; align-items: center; gap: 8px; padding: 0 4px 0 16px; border-radius: 6px; background: #e6e3de; color: #1c1b1a; box-shadow: 0 4px 12px rgba(0,0,0,.45); ${this.placeStyle}">
      <span class="mt-snack-text" style="flex: 1; min-width: 0; padding: 14px 0; font-size: 15px; line-height: 20px; overflow-wrap: anywhere"></span>
      ${s.action ? html`<button type="button" @click=${() => { s.onAction?.(); app.dismissSnack(); }} style="flex-shrink: 0; min-width: 48px; height: 48px; padding: 0 12px; background: none; border: 0; font-size: 15px; font-weight: 600; color: #1c6c91">${s.action}</button>` : nothing}
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "mt-main-tab": MtMainTab;
    "mt-rhythm-grid": MtRhythmGrid;
    "mt-rhythm-editor": MtRhythmEditor;
    "mt-snack-slot": MtSnackSlot;
    "mt-snackbar": MtSnackbar;
  }
}
