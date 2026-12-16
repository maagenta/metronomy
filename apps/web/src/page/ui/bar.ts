// The controls of the Metronome and Pattern tabs (views.md §0.3, §0.4), laid out in the web's bar
// across the foot (web 1, 2): the stats row, the transport row, the action row, the tempo % buttons,
// the web's BPM strip, the tempo slider and its marking, the editor's transport, the chevron and the
// full-screen button.

import { customElement, property, state } from "lit/decorators.js";
import { t } from "../../strings.js";
import { app } from "../app.js";
import { tempoMarking } from "../format.js";
import { store } from "../store.js";
import { ClockController } from "./display.js";
import { countdown, html, iconButton, MtElement, MtStoreElement, nothing, pauseIcon, playButton, playIcon, resetIcon } from "./base.js";
import "./controls.js";

const RANGE = Array.from({ length: 16 }, (_, i) => i + 1);
const labelStyle = "font-size: 12px; font-weight: 300; text-transform: uppercase; letter-spacing: 3px; padding-left: 3px; white-space: nowrap; color: #bdbdbd";

export const icons = {
  trainer: html`<svg width="40" height="40" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="20" cy="20" r="17"></circle><path d="M20 9V6M25.5 10.5L27 7.9M29.5 14.5L32.1 13M31 20H34M29.5 25.5L32.1 27M25.5 29.5L27 32.1M20 31V34M14.5 29.5L13 32.1M10.5 25.5L7.9 27M9 20H6M10.5 14.5L7.9 13M14.5 10.5L13 7.9"></path><path d="M20 20L28.7 15"></path><circle cx="20" cy="20" r="2" fill="currentColor"></circle></svg>`,
  timer: html`<svg width="36" height="40" viewBox="0 0 36 40" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" aria-hidden="true"><path d="M7 4h22L18 20z"></path><path d="M7 36h22L18 20z"></path><path d="M11.8 29h12.4L29 36H7z" fill="currentColor" stroke="none"></path></svg>`,
  glass: html`<svg width="13" height="14" viewBox="0 0 36 40" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" aria-hidden="true"><path d="M7 4h22L18 20z"></path><path d="M7 36h22L18 20z"></path><path d="M11.8 29h12.4L29 36H7z" fill="currentColor" stroke="none"></path></svg>`,
  save: html`<svg width="36" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M5 3h11l3 3v15H5z"></path><path d="M8 3v5h7V3"></path><circle cx="12" cy="15" r="2.5"></circle></svg>`,
  polyrhythm: html`<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><circle cx="12" cy="12" r="11"></circle><circle cx="12" cy="12" r="7.5"></circle><circle cx="12" cy="12" r="4"></circle><path d="M10.47 1.11A11 11 0 0 1 13.53 1.11L13.04 4.57A7.5 7.5 0 0 0 10.96 4.57ZM22.89 10.47A11 11 0 0 1 22.89 13.53L19.43 13.04A7.5 7.5 0 0 0 19.43 10.96ZM13.53 22.89A11 11 0 0 1 10.47 22.89L10.96 19.43A7.5 7.5 0 0 0 13.04 19.43ZM1.11 13.53A11 11 0 0 1 1.11 10.47L4.57 10.96A7.5 7.5 0 0 0 4.57 13.04ZM12.91 4.56A7.5 7.5 0 0 1 14.93 5.10L13.56 8.32A4 4 0 0 0 12.49 8.03ZM17.99 16.51A7.5 7.5 0 0 1 16.51 17.99L14.41 15.19A4 4 0 0 0 15.19 14.41ZM5.10 14.93A7.5 7.5 0 0 1 4.56 12.91L8.03 12.49A4 4 0 0 0 8.32 13.56Z" fill="currentColor" stroke="none"></path></svg>`,
  sound: html`<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"></path><path d="M16 9a4 4 0 010 6M18.5 6.5a7.5 7.5 0 010 11"></path></svg>`,
  muted: html`<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"></path><path d="M16 9l5 6M21 9l-5 6"></path></svg>`,
  tap: html`<svg width="40" height="32" viewBox="0 0 40 32" style="display: block; margin: 0 auto" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><ellipse cx="18" cy="14" rx="15" ry="7"></ellipse><path d="M3 14v10c0 4 7 7 15 7s15-3 15-7V14"></path><path d="M8 13l30-10M10 15l28-9"></path></svg>`,
  mixer: html`<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 3v18M12 3v18M18 3v18"></path><rect x="4" y="7" width="4" height="4" fill="#2f2e2c"></rect><rect x="10" y="14" width="4" height="4" fill="#2f2e2c"></rect><rect x="16" y="9" width="4" height="4" fill="#2f2e2c"></rect></svg>`,
  chevronDown: html`<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"></path></svg>`,
  chevronUp: html`<svg width="18" height="12" viewBox="0 0 18 12" fill="none" stroke="currentColor" stroke-width="2.33" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="16,9 9,2 2,9"></polyline></svg>`,
};

// ---- 0.4.2 Stats row ----

@customElement("mt-stats-row")
export class MtStatsRow extends MtStoreElement {
  protected override render() {
    const p = app.pattern();
    return html`<div id="ahugx" style="display: grid; grid-template-columns: 1fr 1fr 1fr; text-align: center; margin-top: 10px; flex-shrink: 0">
      <div id="olkmq" data-help="beats_per_bar"><div style=${labelStyle}>${t("beats_per_bar_label")}</div>
        <mt-dropdown .label=${t("beats_per_bar_name")} .options=${RANGE} .selected=${p.length} @change=${(e: CustomEvent) => app.setBeats(e.detail)}></mt-dropdown></div>
      <div id="crfxj" data-help="clicks_per_beat"><div style=${labelStyle}>${t("clicks_per_beat_label")}</div>
        <mt-dropdown .label=${t("clicks_per_beat_name")} .options=${RANGE} .selected=${p[0]?.length ?? 1} @change=${(e: CustomEvent) => app.setClicks(e.detail)}></mt-dropdown></div>
      <div id="oxetz"><div style=${labelStyle}>${t("tap_tempo")}</div>
        <button type="button" aria-label=${t("tap_tempo")} data-help="tap_tempo" @pointerdown=${(e: PointerEvent) => { if (e.button === 0) app.tap(); }} @keydown=${(e: KeyboardEvent) => { if (e.key === "Enter") { e.preventDefault(); app.tap(); } }}
          style="display: block; margin: 6px auto 0; padding: 0; width: 48px; height: 32px; background: none; border: 0; color: #9a9a9a">${icons.tap}</button>
      </div>
    </div>`;
  }
}

// ---- 0.4.3 Transport row ----

@customElement("mt-transport-row")
export class MtTransportRow extends MtStoreElement {
  private clockCtl = new ClockController(this, v => `${v.countIn}|${v.timerLeft}`);

  protected override render() {
    void this.clockCtl;
    const tr = store.s.transport;
    const playing = tr !== "idle";
    const v = app.clock.v;
    const trainer = app.trainerOn();
    const left = playing ? v.timerLeft : null;
    const withLeft = (button: unknown) => left == null ? button
      : html`<div style="position: relative">${button}<div role="timer" aria-label=${t("stop_after_left", { left })} style="position: absolute; left: 50%; top: 100%; transform: translateX(-50%); margin-top: 2px; display: flex; align-items: center; gap: 4px; font-size: 15px; color: #6bb7d9; white-space: nowrap; font-variant-numeric: tabular-nums"><span style="display: flex">${icons.glass}</span>${left}</div></div>`;
    let right;
    if (!playing) right = iconButton({ label: store.s.state.timer.enabled ? t("timer_on") : t("timer_off"), icon: icons.timer, name: t("timer"), help: "timer", popup: true, onClick: () => app.openWindow({ kind: "timer" }), style: store.s.state.timer.enabled ? "color: #6bb7d9" : "" });
    else if (v.countIn) {
      const [b, k] = v.countIn.split(".");
      right = withLeft(countdown(v.countIn, k ? t("count_in_bar_beat", { bar: b, beat: k }) : t("count_in_beats", { left: v.countIn })));
    } else if (tr === "paused") right = withLeft(iconButton({ label: t("resume"), icon: html`<span style="display: flex; transform: scale(1.15)">${playIcon}</span>`, name: t("resume"), help: "resume", onClick: () => app.pauseResume() }));
    else right = withLeft(iconButton({ label: t("pause"), icon: pauseIcon, name: t("pause"), help: "pause", onClick: () => app.pauseResume() }));
    return html`<div id="zayxs" style="display: grid; grid-template-columns: repeat(3, 1fr); justify-items: center; align-items: center; margin-top: 15px; flex-shrink: 0">
      ${iconButton({ label: trainer ? t("tempo_trainer_on") : t("tempo_trainer_off"), icon: icons.trainer, name: t("trainer"), help: "trainer", pressed: trainer, popup: true, onClick: () => app.openWindow({ kind: "trainer" }), style: trainer ? "color: #6bb7d9" : "" })}
      ${playButton({ playing, label: playing ? t("stop") : t("play"), help: playing ? "stop" : "play", onClick: () => app.playStop() })}
      ${right}
    </div>`;
  }
}

// ---- 0.4.4 Action row ----

@customElement("mt-action-row")
export class MtActionRow extends MtStoreElement {
  @property({ type: Boolean }) polyrhythm = false;
  @state() private ring = 0; // 0 to 1: Reset held (1.12.1)
  private holdStart = 0;
  private holdRaf = 0;
  private held = false;

  private resetDown = (e: PointerEvent) => {
    if (e.button !== 0) return;
    this.held = false;
    this.holdStart = performance.now();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const step = () => {
      const ms = performance.now() - this.holdStart;
      if (ms >= 500) { this.held = true; this.ring = Math.min(1, (ms - 500) / 1000); }
      if (ms >= 1500) {
        this.ring = 0;
        this.holdStart = 0;
        navigator.vibrate?.(40);
        app.reset(true);
        return;
      }
      this.holdRaf = requestAnimationFrame(step);
    };
    this.holdRaf = requestAnimationFrame(step);
  };
  private resetUp = () => {
    cancelAnimationFrame(this.holdRaf);
    const was = this.holdStart;
    this.holdStart = 0;
    this.ring = 0;
    // A tap resets the pattern; let go after the long-press began, nothing changes.
    if (was && !this.held) app.reset(false);
  };

  protected override render() {
    const st = store.s.state;
    const volume = iconButton({ label: st.muted ? t("volume_muted") : t("volume"), icon: st.muted ? icons.muted : icons.sound, name: t("volume"), help: "volume", popup: true, onClick: () => app.openWindow({ kind: "volume" }) });
    return html`<div id="gxcjt" style="display: grid; grid-template-columns: repeat(${this.polyrhythm ? 4 : 3}, 1fr); justify-items: center; align-items: center; margin-top: 15px; flex-shrink: 0">
      ${iconButton({ label: t("save_preset"), icon: icons.save, name: t("save"), help: "save", popup: true, onClick: () => openSave() })}
      <div style="position: relative" @pointerdown=${this.resetDown} @pointerup=${this.resetUp} @pointercancel=${this.resetUp} @keydown=${(e: KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); app.reset(false); } }}>
        <button type="button" aria-label=${t("reset")} data-help="reset" style="width: 64px; height: 56px; padding: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; background: none; border: 0; color: #b8b8b8"><span style="width: 40px; height: 40px; display: flex; align-items: center; justify-content: center">${resetIcon()}</span><span style="font-size: 11px; line-height: 12px; opacity: 0.92">${t("reset")}</span></button>
        ${this.ring > 0 ? html`<svg aria-hidden="true" width="60" height="60" viewBox="0 0 60 60" style="position: absolute; left: 2px; top: -2px; pointer-events: none; transform: rotate(-90deg)"><circle cx="30" cy="30" r="27" fill="none" stroke="#3a3936" stroke-width="3"></circle><circle cx="30" cy="30" r="27" fill="none" stroke="#6bb7d9" stroke-width="3" stroke-dasharray=${2 * Math.PI * 27} stroke-dashoffset=${2 * Math.PI * 27 * (1 - this.ring)}></circle></svg>` : nothing}
      </div>
      ${this.polyrhythm ? iconButton({ label: t("polyrhythm"), icon: icons.polyrhythm, name: t("polyrhythm"), help: "polyrhythm", popup: true, onClick: () => app.openWindow({ kind: "polyrhythm" }) }) : nothing}
      ${volume}
    </div>`;
  }
}

/** Save (PR-1): with a preset loaded and its name kept, it is replaced at once with Undo; else the
 *  dialog asks for a name (1.11). */
export function openSave() {
  document.querySelector("mt-app")?.dispatchEvent(new CustomEvent("save-dialog"));
}

// ---- 0.3.4 Tempo % buttons ----

@customElement("mt-tempo-percent-buttons")
export class MtTempoPercentButtons extends MtStoreElement {
  @property() rowStyle = "";
  protected override render() {
    const values = [...store.s.prefs.tempo_percent_values, 100].sort((a, b) => a - b);
    const percent = store.s.state.tempoPercent;
    return html`<div id="ahugx" role="radiogroup" aria-label=${t("tempo_percentage")} style="display: grid; grid-template-columns: repeat(${values.length}, 1fr); margin: 10px 12px 0 24px; border-top: 1px solid #444442; border-bottom: 1px solid #444442; flex-shrink: 0; ${this.rowStyle}">
      ${values.map(v => {
        const on = v === percent;
        return html`<button type="button" role="radio" aria-checked=${String(on)} data-help="tempo_percent" @click=${() => { app.setPercent(v); }} style="height: 52px; padding: 0; border: 0; background: ${on ? "#78bcd6" : "transparent"}; border-radius: ${on ? "10px" : "0"}; box-shadow: ${on ? "inset 0 1px 0 rgba(255,255,255,.4), inset 0 -1px 0 rgba(0,0,0,.15)" : "none"}; color: ${on ? "#282725" : "#e6e6e6"}; font-size: 15px">${v}%</button>`;
      })}
    </div>`;
  }
}

// ---- 0.3.5 BPM strip, web ----

/** − 74 +: the number is a field the keys type into (web 1, 0.3.5). Enter applies it, kept
 *  between 1 and the Maximum BPM; Esc puts the old one back; ↑ ↓ and Page Up / Down move it. */
@customElement("mt-bpm-strip")
export class MtBpmStrip extends MtStoreElement {
  @property() stripStyle = "";
  private get field() { return this.querySelector<HTMLElement>("#bpmlb"); }

  private set(value: number) {
    const max = app.maxBpm();
    const bpm = Math.min(max, Math.max(1, Math.round(value)));
    const focused = document.activeElement === this.field;
    app.setTempo(bpm, { shown: true, announce: !focused });
    if (focused && this.field) {
      this.field.textContent = String(app.shownBpm());
      getSelection()?.selectAllChildren(this.field);
    }
  }

  private keydown = (e: KeyboardEvent) => {
    const steps: Record<string, number> = { ArrowUp: 1, ArrowDown: -1, PageUp: 5, PageDown: -5 };
    const f = this.field!;
    e.stopPropagation();
    if (e.key in steps) { e.preventDefault(); this.set((parseInt(f.textContent ?? "", 10) || app.shownBpm()) + steps[e.key]); }
    else if (e.key === "Enter") { e.preventDefault(); f.blur(); }
    else if (e.key === "Escape") { f.textContent = String(app.shownBpm()); this.cancel = true; f.blur(); }
  };
  private cancel = false;
  private beforeinput = (e: InputEvent) => {
    if (!e.inputType.startsWith("insert")) return;
    const chosen = getSelection()?.toString().length ?? 0;
    if (!/^[0-9]+$/.test(e.data ?? "") || (this.field!.textContent ?? "").length - chosen >= 3) e.preventDefault();
  };
  private focusout = () => {
    const typed = parseInt(this.field!.textContent ?? "", 10);
    const cancel = this.cancel;
    this.cancel = false;
    if (!cancel && !Number.isNaN(typed)) this.set(typed);
    this.requestUpdate();
  };

  protected override shouldUpdate() {
    return document.activeElement !== this.field;
  }

  protected override render() {
    const bpm = app.shownBpm();
    const part = "position: relative; font-size: 64px; font-weight: 300; line-height: 1; color: #f2f2f2; text-box: trim-both cap alphabetic; text-align: center";
    const sign = `${part}; padding: 0; background: none; border: 0; font-family: inherit; cursor: pointer`;
    return html`<div id="tmpbr" style="position: relative; flex-shrink: 0; width: 390px; height: 94.444px; margin-top: 18.365px; background: #373633; z-index: 3; display: flex; align-items: center; justify-content: center; ${this.stripStyle}">
      <button type="button" id="mnsgn" aria-label=${t("tempo_down", { n: 1 })} data-help="tempo_down" @click=${() => this.set(app.shownBpm() - 1)} style="${sign}; width: 126.404px">-</button>
      <div id="bpmlb" contenteditable="true" role="spinbutton" tabindex="0" inputmode="numeric" data-help="tempo" aria-label=${t("tempo")} aria-valuemin="1" aria-valuemax=${app.maxBpm()} aria-valuenow=${bpm} aria-valuetext="${bpm} BPM, ${tempoMarking(bpm)}"
        @focusin=${() => getSelection()?.selectAllChildren(this.field!)} @beforeinput=${this.beforeinput} @keydown=${this.keydown} @focusout=${this.focusout}
        style="${part}; width: 127.184px; padding: 14px 0; border-radius: 14px">${bpm}</div>
      <button type="button" id="plsgn" aria-label=${t("tempo_up", { n: 1 })} data-help="tempo_up" @click=${() => this.set(app.shownBpm() + 1)} style="${sign}; width: 110.824px">+</button>
    </div>`;
  }
}

// ---- 0.3.2 Tempo slider and 0.3.3 Tempo marking ----

@customElement("mt-tempo-slider")
export class MtTempoSlider extends MtStoreElement {
  @state() private dragging: number | null = null;
  private animated = 0;
  private shown = 0;
  private raf = 0;

  /** A tempo % tap animates the slider from the old position to the new one; visual only, and
   *  not with reduced motion (UI-SPEC §2.2, §8). */
  protected override willUpdate() {
    const target = app.shownBpm();
    if (this.shown === 0 || this.dragging !== null || matchMedia("(prefers-reduced-motion: reduce)").matches) { this.shown = target; this.animated = target; return; }
    if (target !== this.shown) {
      const from = this.animated, start = performance.now();
      this.shown = target;
      cancelAnimationFrame(this.raf);
      const step = () => {
        const f = Math.min(1, (performance.now() - start) / 250);
        this.animated = from + (target - from) * (1 - (1 - f) ** 3);
        this.querySelector<HTMLElement>("mt-slider")?.setAttribute("value", String(this.animated));
        if (f < 1) this.raf = requestAnimationFrame(step);
      };
      this.raf = requestAnimationFrame(step);
    }
  }

  protected override render() {
    const max = app.maxBpm();
    const bpm = this.dragging ?? app.shownBpm();
    return html`<div style="position: relative; height: 40px; margin: 10px 18px 0; display: flex; flex-shrink: 0" data-help="tempo_slider">
      <mt-slider .label=${t("tempo_slider")} .min=${1} .max=${max} .value=${this.dragging ?? this.animated} .valuetext=${`${bpm} BPM, ${tempoMarking(bpm)}`}
        @input=${(e: CustomEvent) => { this.dragging = e.detail; app.setTempo(e.detail, { shown: true }); }}
        @change=${(e: CustomEvent) => { this.dragging = null; app.setTempo(e.detail, { shown: true }); }}></mt-slider>
    </div>`;
  }
}

@customElement("mt-tempo-marking")
export class MtTempoMarking extends MtStoreElement {
  @property() markStyle = "";
  protected override render() {
    return html`<span aria-hidden="true" style="display: block; text-align: right; padding: 0 16px; font-family: 'Lobster', cursive; -webkit-text-stroke: 0.6px #282725; font-size: 18px; flex-shrink: 0; ${this.markStyle}">${tempoMarking(app.shownBpm())}</span>`;
  }
}

// ---- 0.4.5 Editor transport ----

@customElement("mt-editor-transport")
export class MtEditorTransport extends MtStoreElement {
  @property() rowStyle = "";
  protected override render() {
    const p = app.pattern();
    const playing = store.s.transport !== "idle";
    return html`<div id="crow" style="position: relative; display: flex; align-items: center; justify-content: center; gap: 56px; flex-shrink: 0; ${this.rowStyle}">
      <div id="olkmq" data-help="beats_per_bar" style="position: relative; flex-shrink: 0; width: 120px; text-align: center">
        <div style="${labelStyle}; line-height: 1">${t("beats_per_bar_label")}</div>
        <mt-dropdown .label=${t("beats_per_bar_name")} .options=${RANGE} .selected=${p.length} @change=${(e: CustomEvent) => app.setBeats(e.detail)}></mt-dropdown>
      </div>
      ${playButton({ playing, label: playing ? t("stop") : t("play"), id: "zayxs", help: playing ? "stop" : "play", onClick: () => app.playStop(), style: "position: relative; flex-shrink: 0; padding: 0" })}
      <div id="crfxj" data-help="clicks_per_beat" style="position: relative; flex-shrink: 0; width: 120px; text-align: center">
        <div style="${labelStyle}; line-height: 1">${t("clicks_per_beat_label")}</div>
        <mt-dropdown .label=${t("clicks_per_beat_name")} .options=${RANGE} .selected=${p[0]?.length ?? 1} @change=${(e: CustomEvent) => app.setClicks(e.detail)}></mt-dropdown>
      </div>
    </div>`;
  }
}

// ---- 0.4.9 Full-screen button ----

@customElement("mt-full-screen-button")
export class MtFullScreenButton extends MtElement {
  @property({ type: Boolean }) exit = false;
  @property() buttonStyle = "";
  protected override render() {
    const label = this.exit ? t("exit_full_screen") : t("full_screen");
    const d = this.exit ? "M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" : "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5";
    return html`<button type="button" id="fulbt" title=${label} aria-label=${label} data-help="full_screen" @click=${() => setFullScreen(!this.exit)}
      style="width: 48px; height: 48px; background: none; border: 0; color: #9a9a9a; position: absolute; top: 12px; right: 12px; z-index: 3; padding: 0; border-radius: 50%; display: flex; align-items: center; justify-content: center; ${this.buttonStyle}">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d=${d}></path></svg></button>`;
  }
}

/** Full screen (VI-9): the beat display alone; the browser goes full screen too, and Esc leaves. */
export function setFullScreen(on: boolean) {
  store.ui({ fullScreen: on, slider: false });
  if (on) document.documentElement.requestFullscreen?.().catch(() => {});
  else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
}
document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement && store.s.ui.fullScreen) store.ui({ fullScreen: false }); });

// ---- 0.4.1 Collapse chevron, 0.4.6 Mixer button, 0.4.8 Editor reset ----

export function chevronButton(o: { label: string; up: boolean; small?: boolean; onClick: () => void }) {
  return html`<button type="button" id="nnugn" aria-label=${o.label} title=${o.label} data-help="chevron" @click=${o.onClick}
    style="width: 56px; height: 28px; display: flex; align-items: center; justify-content: center; padding: 0; border: 0; background: none; color: #9a9a9a; cursor: pointer">
    ${o.small ? icons.chevronUp : html`<span style="display: flex; transform: rotate(${o.up ? 180 : 0}deg)">${icons.chevronDown}</span>`}</button>`;
}

export function mixerButton() {
  return iconButton({ label: t("mixer"), icon: icons.mixer, help: "mixer", popup: true, onClick: () => app.openWindow({ kind: "volume" }), style: "display: flex; align-items: center; justify-content: center; padding: 0" });
}

/** 0.4.10 Editor close: × at the top right of the rhythm editor, back to the Pattern tab as ∧ is. */
export function editorCloseButton(onClick: () => void) {
  const icon = html`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"></path></svg>`;
  return iconButton({ label: t("close_rhythm_editor"), icon, help: "editor_close", onClick, style: "position: absolute; top: 76px; right: 24px; z-index: 3; display: flex; align-items: center; justify-content: center; padding: 0" });
}

export function editorResetButton() {
  return iconButton({ label: t("reset"), icon: resetIcon(32), help: "editor_reset", onClick: () => app.reset(false), style: "display: flex; align-items: center; justify-content: center; padding: 0" });
}

declare global {
  interface HTMLElementTagNameMap {
    "mt-stats-row": MtStatsRow;
    "mt-transport-row": MtTransportRow;
    "mt-action-row": MtActionRow;
    "mt-tempo-percent-buttons": MtTempoPercentButtons;
    "mt-bpm-strip": MtBpmStrip;
    "mt-tempo-slider": MtTempoSlider;
    "mt-tempo-marking": MtTempoMarking;
    "mt-editor-transport": MtEditorTransport;
    "mt-full-screen-button": MtFullScreenButton;
  }
}
