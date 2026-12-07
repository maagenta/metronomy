// The sheets of the mobile views, as windows on the web (views 2.2, 3.1, 3.2, 3.3) and the Save
// dialog (1.11). Settings apply on change, not on a confirm button (UI-SPEC §4.2); the polyrhythm
// generator is the exception: nothing changes until Generate.

import { customElement, state } from "lit/decorators.js";
import { clone, COLOURS, type CountIn, type MuteSpec, type RandomMute, type SpeedTrainerSpec, type TimerSpec } from "../../shared/model.js";
import { polyClicks, polyFits } from "../../shared/pattern.js";
import { t } from "../../strings.js";
import { app } from "../app.js";
import { store } from "../store.js";
import { html, MtElement, MtStoreElement, nothing } from "./base.js";
import { dialog, windowFrame } from "./frame.js";
import { checkRow, choiceRow, faderRow, fieldRow, fieldsRow, lengthRow, note, prefRow, textField, wideButton } from "./rows.js";

const close = () => app.openWindow(null);

/** The count-in rows: the same setting in the timer and the tempo trainer (TM-5). */
export function countInRows(c: CountIn, set: (c: CountIn) => void) {
  return html`${prefRow({ label: t("count_in"), on: c.enabled, help: "count_in", onToggle: on => set({ ...c, enabled: on }) })}
    ${c.enabled ? lengthRow({
      label: t("count_in_length"), value: c.n, min: 1, max: 99,
      units: [{ value: "Bars", text: t("bars") }, { value: "Beats", text: t("beats") }], unit: c.unit,
      onValue: n => set({ ...c, n }), onUnit: unit => set({ ...c, unit }),
    }) : nothing}`;
}

export function timerRows(timer: TimerSpec, set: (t: TimerSpec) => void) {
  return html`${prefRow({ label: t("stop_after"), on: timer.enabled, help: "stop_after", onToggle: on => set({ ...timer, enabled: on }) })}
    ${timer.enabled ? lengthRow({
      label: t("stop_after"), value: timer.unit === "Time" ? timer.seconds : timer.bars,
      min: timer.unit === "Time" ? 0 : 1, max: timer.unit === "Time" ? 5999 : 9999, time: timer.unit === "Time",
      units: [{ value: "Bars", text: t("bars") }, { value: "Time", text: t("time") }], unit: timer.unit,
      onValue: v => set(timer.unit === "Time" ? { ...timer, seconds: v } : { ...timer, bars: v }),
      onUnit: unit => set({ ...timer, unit }),
    }) : nothing}`;
}

const OVER: { value: string; text: string }[] = [
  { value: "0", text: "Off" }, { value: "30", text: "30s" }, { value: "60", text: "1m" }, { value: "120", text: "2m" }, { value: "300", text: "5m" },
];

function randomRows(label: string, r: RandomMute, set: (r: RandomMute) => void) {
  return html`${checkRow({ label, on: r.enabled, percent: r.enabled ? r.percent : undefined, onToggle: on => set({ ...r, enabled: on }) })}
    ${r.enabled ? html`<div style="display: flex; padding: 0 20px">
        <mt-slider .label=${t("percentage_of", { name: label })} .value=${r.percent} .min=${5} .max=${95} .step=${5} .valuetext=${`${r.percent} %`}
          @input=${(e: CustomEvent) => set({ ...r, percent: e.detail })} @change=${(e: CustomEvent) => set({ ...r, percent: e.detail })}></mt-slider></div>
      ${choiceRow({ label: t("increase_over_of", { name: label }), name: t("increase_over"), options: OVER.map(o => ({ ...o, text: o.value === "0" ? t("off") : o.text })), selected: String(r.increaseOverSeconds), onChange: v => set({ ...r, increaseOverSeconds: Number(v) }) })}` : nothing}`;
}

/** The tempo trainer's rows (3.1), also for the preset editor. */
export function trainerRows(o: { trainer: SpeedTrainerSpec; mute: MuteSpec; countIn: CountIn; maxBpm: number; setTrainer: (s: SpeedTrainerSpec) => void; setMute: (m: MuteSpec) => void; setCountIn: (c: CountIn) => void }) {
  const s = o.trainer, m = o.mute;
  return html`
    ${prefRow({ label: t("speed_trainer"), on: s.enabled, help: "speed_trainer", onToggle: on => o.setTrainer({ ...s, enabled: on }) })}
    ${s.enabled ? html`
      ${fieldRow({ label: t("step_bpm"), value: s.stepBpm, min: 1, max: o.maxBpm, onValue: v => o.setTrainer({ ...s, stepBpm: v }) })}
      ${prefRow({ label: t("step_every") })}
      ${lengthRow({
        label: t("step_every"), value: s.trigger.unit === "Bars" ? s.trigger.bars : s.trigger.seconds, min: 1, max: s.trigger.unit === "Bars" ? 99 : 600,
        units: [{ value: "Bars", text: t("bars") }, { value: "Seconds", text: t("seconds") }], unit: s.trigger.unit,
        onValue: v => o.setTrainer({ ...s, trigger: s.trigger.unit === "Bars" ? { ...s.trigger, bars: v } : { ...s.trigger, seconds: v } }),
        onUnit: unit => o.setTrainer({ ...s, trigger: { ...s.trigger, unit } }),
      })}
      ${prefRow({ label: t("maximum_tempo"), detail: t("maximum_tempo_detail"), on: s.maximumTempoOn, onToggle: on => o.setTrainer({ ...s, maximumTempoOn: on }) })}
      ${s.maximumTempoOn ? fieldRow({ label: t("maximum_bpm"), value: s.maximumBpm, min: 1, max: o.maxBpm, onValue: v => o.setTrainer({ ...s, maximumBpm: v }) }) : nothing}
      ${prefRow({ label: t("shape") })}
      ${choiceRow({ label: t("shape"), options: [{ value: "Up", text: t("shape_up") }, { value: "Down", text: t("shape_down") }, { value: "UpThenDown", text: t("shape_up_then_down") }], selected: s.shape, onChange: shape => o.setTrainer({ ...s, shape }) })}
    ` : nothing}
    ${prefRow({ label: t("mute_bars_beats"), on: m.enabled, help: "mute_bars_beats", onToggle: on => o.setMute({ ...m, enabled: on }) })}
    ${m.enabled ? html`
      ${checkRow({ label: t("regular_bars"), on: m.regularBars.enabled, onToggle: on => o.setMute({ ...m, regularBars: { ...m.regularBars, enabled: on } }) })}
      ${m.regularBars.enabled ? fieldsRow([
        { label: t("play_bars"), value: m.regularBars.playBars, min: 1, max: 99, onValue: v => o.setMute({ ...m, regularBars: { ...m.regularBars, playBars: v } }) },
        { label: t("mute_bars"), value: m.regularBars.muteBars, min: 1, max: 99, onValue: v => o.setMute({ ...m, regularBars: { ...m.regularBars, muteBars: v } }) },
      ]) : nothing}
      ${randomRows(t("random_bars"), m.randomBars, r => o.setMute({ ...m, randomBars: r }))}
      ${randomRows(t("random_beats"), m.randomBeats, r => o.setMute({ ...m, randomBeats: r }))}
    ` : nothing}
    ${countInRows(o.countIn, o.setCountIn)}
    <div style="height: 12px"></div>`;
}

@customElement("mt-sheet")
export class MtSheet extends MtStoreElement {
  kind: "trainer" | "timer" | "volume" | "polyrhythm" = "trainer";
  @state() private poly = { a: 4, b: 3, c: null as number | null };

  override connectedCallback() {
    super.connectedCallback();
    const p = app.pattern();
    this.poly = { a: p.length, b: 3, c: null };
    if (!polyFits(this.poly.a, this.poly.b, null)) this.poly.b = this.poly.a;
  }

  protected override render() {
    const st = store.s.state;
    switch (this.kind) {
      case "trainer":
        return windowFrame({ heading: t("tempo_trainer"), onClose: close }, trainerRows({
          trainer: st.speedTrainer, mute: st.mute, countIn: st.countIn, maxBpm: app.maxBpm(),
          setTrainer: s => app.setSpeedTrainer(s), setMute: m => app.setMute(m), setCountIn: c => app.setCountIn(c),
        }));
      case "timer":
        return windowFrame({ heading: t("timer"), onClose: close }, html`${countInRows(st.countIn, c => app.setCountIn(c))}${timerRows(st.timer, tm => app.setTimer(tm))}<div style="height: 12px"></div>`);
      case "volume": return this.volume();
      case "polyrhythm": return this.polyrhythm();
    }
  }

  private volume() {
    const st = store.s.state;
    const pattern = st.mode === "Advanced";
    const c = [COLOURS[store.s.prefs.accent_color].hex, COLOURS[store.s.prefs.beat_color].hex, COLOURS[store.s.prefs.subdivision_color].hex];
    const names = pattern ? ["A", "B", "C"] : [t("sound_accent"), t("sound_beat"), t("sound_subdivision")];
    const keys = ["accent", "beat", "subdivision"] as const;
    const flat = st.mixer.accent === 100 && st.mixer.beat === 100 && st.mixer.subdivision === 100;
    return html`<div style="display: contents">${windowFrame({ heading: t("volume_and_mixer"), onClose: close, id: "volwin" }, html`
      <button type="button" aria-label=${t("restore_mixer")} title=${t("restore_mixer")} data-help="restore_mixer" ?disabled=${flat} @click=${() => app.restoreMixer()}
        style="position: absolute; top: 12px; right: 56px; z-index: 4; width: 40px; height: 40px; padding: 0; display: flex; align-items: center; justify-content: center; background: none; border: none; color: ${flat ? "#5f5d59" : "#f2f2f2"}"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg></button>
      ${prefRow({ label: t("mute"), on: st.muted, help: "mute", onToggle: on => app.setMuted(on) })}
      ${keys.map((k, i) => faderRow({
        label: names[i], value: st.mixer[k], color: c[i], onValue: v => app.setFader(k, v),
        nameLabel: t(`play_sound_${k}` as "play_sound_accent"),
        onName: () => app.preview(app.soundSpec(), i as 0 | 1 | 2),
      }))}
      ${faderRow({ label: t("master"), value: st.masterVolume, color: "#f2f2f2", onValue: v => app.setVolume(v) })}
      <div style="height: 8px"></div>
      <mt-snack-slot place="window"></mt-snack-slot>`)}</div>`;
  }

  private polyrhythm() {
    const { a, b, c } = this.poly;
    const RANGE = Array.from({ length: 16 }, (_, i) => i + 1);
    const colours = [COLOURS[store.s.prefs.accent_color].hex, COLOURS[store.s.prefs.beat_color].hex, COLOURS[store.s.prefs.subdivision_color].hex];
    // Only combinations that fit the grid are offered (DOMAIN §5.3).
    const fitsB = RANGE.filter(v => polyFits(a, v, c));
    const fitsC = ["-", ...RANGE.filter(v => polyFits(a, b, v))];
    const fitsA = RANGE.filter(v => polyFits(v, b, c));
    const picker = (label: string, options: (number | string)[], value: number | string, colour: string, set: (v: number | string) => void) => html`
      <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; text-align: center">
        <span style="font-size: 16px">${label}</span>
        <mt-dropdown .label=${label} .options=${options} .selected=${value} .buttonStyle=${`color: ${colour}`} @change=${(e: CustomEvent) => set(e.detail)}></mt-dropdown>
      </div>`;
    const caption = c == null ? t("poly_two", { b: String(b), a: String(a) }) : t("poly_three", { b: String(b), c: String(c), a: String(a) });
    return windowFrame({ heading: t("polyrhythm"), onClose: close }, html`
      <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; align-items: start; justify-items: center; padding: 12px 20px 20px">
        ${picker(t("voice_a"), fitsA, a, colours[0], v => { this.poly = { ...this.poly, a: Number(v) }; this.fix(); })}
        ${picker(t("voice_b"), fitsB, b, colours[1], v => { this.poly = { ...this.poly, b: Number(v) }; this.fix(); })}
        ${picker(t("voice_c"), fitsC, c ?? "-", colours[2], v => { this.poly = { ...this.poly, c: v === "-" ? null : Number(v) }; this.fix(); })}
      </div>
      <div style="padding: 4px 20px 4px; font-size: 18px; text-align: center">${caption}</div>
      <div style="padding: 0 20px 12px; font-size: 14px; color: #9a9a9a; text-align: center">${t("n_clicks_per_beat", { n: polyClicks(a, b, c) })}</div>
      <div style="padding: 0 20px 16px; font-size: 14px; color: #9a9a9a; text-align: center">${t("poly_replaces")}</div>
      ${wideButton(t("generate"), () => { app.generatePolyrhythm(a, b, c); close(); }, !polyFits(a, b, c))}`);
  }

  /** A change to one picker can leave another out of the grid: it is brought back in. */
  private fix() {
    let { a, b, c } = this.poly;
    if (!polyFits(a, b, null)) b = [1, 2, 3, 4, 6, 8].find(v => polyFits(a, v, null)) ?? a;
    if (c != null && !polyFits(a, b, c)) c = null;
    this.poly = { a, b, c };
  }
}

/** 1.11 Save preset: a name, filled in; a taken name cannot be saved (ADR-0034). */
@customElement("mt-save-dialog")
export class MtSaveDialog extends MtElement {
  onClose: () => void = () => {};
  @state() private name = "";
  private loadedId: string | null = null;

  override connectedCallback() {
    super.connectedCallback();
    const { name, loaded } = app.saveName();
    this.name = name;
    this.loadedId = loaded?.id ?? null;
    this.updateComplete.then(() => { const i = this.querySelector("input"); i?.focus(); i?.select(); });
  }

  private error() {
    const n = this.name.trim();
    if (!n) return t("name_empty");
    if (app.nameTaken(n, this.loadedId)) return t("name_taken_preset");
    return null;
  }

  private save = async () => {
    if (this.error()) return;
    this.onClose();
    await app.savePreset(this.name);
  };

  protected override render() {
    const error = this.error();
    return dialog({
      heading: t("save_preset"), width: 400, onCancel: () => this.onClose(),
      buttons: [{ text: t("cancel"), onClick: () => this.onClose() }, { text: t("save"), primary: true, disabled: !!error, onClick: this.save }],
    }, textField({ label: t("name"), value: this.name, error: this.name.trim() ? error : null, helper: t("save_helper"), surface: "#2f2e2c", style: "margin: 8px 0 0", onInput: v => { this.name = v; }, onEnter: this.save }));
  }
}

declare global {
  interface HTMLElementTagNameMap { "mt-sheet": MtSheet; "mt-save-dialog": MtSaveDialog }
}

export { clone, note };
