// The editors of Library, in windows (views web 4.3 to 4.4.1): the preset editor, which borrows
// the main screen's controls (app.beginDraft), the rhythm editor over it (4.3.1.1), the setlist
// editor with the pause between items, and the preset chooser. A name another preset or setlist
// has, or an empty one, cannot be saved (ADR-0034).

import { customElement, property, state } from "lit/decorators.js";
import { uuid, type Preset, type Setlist } from "../../shared/model.js";
import { formatPattern, parsePattern, standardPattern } from "../../shared/pattern.js";
import { freeName } from "../../shared/validate.js";
import { t } from "../../strings.js";
import { app } from "../app.js";
import { plural, short } from "../format.js";
import { store } from "../store.js";
import { backIcon, checkboxMark, chevron, closeIcon, html, iconButton, MtElement, MtStoreElement, nothing, segmented } from "./base.js";
import { dialog, windowFrame } from "./frame.js";
import { emptyState, itemRow, matches } from "./library.js";
import { fitAll } from "./responsive.js";
import { groupHeader, prefRow, REST_ICON, textField } from "./rows.js";
import "./bar.js";
import "./display.js";

/** What the setlist editor holds while a preset is made from it ("Create new preset"). */
let setlistDraft: { setlist: Setlist; isNew: boolean } | null = null;

// ---- 4.3 Preset editor ----

@customElement("mt-preset-editor")
export class MtPresetEditor extends MtStoreElement {
  @property({ attribute: false }) presetId: string | null = null;
  @property({ attribute: false }) fromSetlist: string | null = null;
  @state() private name = "";
  @state() private asking = false;
  private presetUuid = "";
  private isNew = true;

  override connectedCallback() {
    super.connectedCallback();
    const existing = this.presetId ? store.s.library.presets.find(p => p.id === this.presetId) : undefined;
    const p = existing ?? app.newPreset();
    this.isNew = !existing;
    this.presetUuid = p.id;
    this.name = p.name;
    app.beginDraft(p, this.isNew);
    if (this.isNew) this.updateComplete.then(() => { const i = this.querySelector<HTMLInputElement>(".mt-window input"); i?.focus(); i?.select(); });
    document.addEventListener("mt-escape", this.escape);
  }
  override disconnectedCallback() { super.disconnectedCallback(); document.removeEventListener("mt-escape", this.escape); }
  private escape = () => { if (this.asking) this.asking = false; };
  protected override updated() { fitAll(); }

  private error() {
    const n = this.name.trim();
    if (!n) return t("name_empty");
    if (app.nameTaken(n, this.presetUuid)) return t("name_taken_preset");
    return null;
  }

  private changed() { return this.isNew || app.draftChanged(this.name.trim(), this.presetUuid) || false; }

  private async save() {
    if (this.error()) return;
    const p = app.presetFromState(this.name.trim(), this.presetUuid);
    app.endDraft();
    await app.libraryCall("savePreset", p, null);
    app.keepData();
    this.back(p);
  }

  /** Back where it was: the setlist editor it was made from, with the new preset added, or the view. */
  private back(saved: Preset | null) {
    app.endDraft();
    if (setlistDraft) {
      if (saved) setlistDraft.setlist.presetIds.push(saved.id);
      store.ui({ window: { kind: "setlistEditor", setlistId: setlistDraft.isNew ? null : setlistDraft.setlist.id }, sub: null });
      return;
    }
    app.openWindow(null);
  }

  private close = () => {
    if (store.s.ui.sub) { app.openWindow(null); return; }
    if (this.changed() && !this.isNew) { this.asking = true; return; }
    this.back(null);
  };

  protected override render() {
    const st = store.s.state;
    const error = this.name.trim() ? this.error() : null;
    const advanced = st.mode === "Advanced";
    const pattern = app.pattern();
    const sub = store.s.ui.sub;
    return html`${windowFrame({
      heading: this.isNew ? t("new_preset") : t("edit_preset"), onClose: this.close, width: 560, height: "calc(100% - 96px)",
      action: { text: t("save"), disabled: !!this.error(), onClick: () => this.save() },
    }, html`
      ${textField({ label: t("name"), value: this.name, error, surface: "#2f2e2c", onInput: v => { this.name = v; }, onEnter: () => this.save() })}
      <div style="padding: 16px 16px 0; flex-shrink: 0">${segmented({
        label: t("mode"), options: [{ value: "Standard", text: t("tab_metronome") }, { value: "Advanced", text: t("tab_pattern") }], selected: st.mode,
        onChange: mode => { if (mode === "Advanced" && st.advanced === null) app.setState({ advanced: st.standard }); app.setState({ mode }); app.pushAll(); },
      })}</div>
      <div id="vcntr" style="flex: 1; min-height: 0; display: flex; flex-direction: column; justify-content: center">
        ${advanced
          ? html`<mt-mini-grid .pattern=${pattern} follow @open=${() => store.ui({ sub: { kind: "rhythm" } })}></mt-mini-grid>`
          : html`<mt-beat-lights .pattern=${pattern} follow></mt-beat-lights>`}
        <mt-stats-row></mt-stats-row>
        <mt-transport-row style="display: block; margin-bottom: 16px"></mt-transport-row>
        <div id="edtmp" style="display: flex; justify-content: center; margin: 32px 0 24px; flex-shrink: 0">
          <div style="zoom: 0.9"><mt-bpm-strip stripStyle="width: 364px; height: 80px; margin-top: 0; border-radius: 40px; align-items: center"></mt-bpm-strip></div>
        </div>
      </div>`)}
    ${sub?.kind === "rhythm" ? this.rhythm() : sub ? html`<mt-sheet .kind=${sub.kind as "trainer"}></mt-sheet>` : nothing}
    ${this.asking ? dialog({
      heading: t("save_changes"), width: 400, onCancel: () => { this.asking = false; },
      buttons: [
        { text: t("cancel"), onClick: () => { this.asking = false; } },
        { text: t("discard"), onClick: () => { this.asking = false; this.back(null); } },
        { text: t("save"), primary: true, disabled: !!this.error(), onClick: () => { this.asking = false; this.save(); } },
      ],
    }, html`<p style="margin: 0">${t("save_changes_text_a")} <span style="color: #f2f2f2">${this.name}</span>. ${t("save_changes_text_b")}</p>`) : nothing}`;
  }

  /** 4.3.1.1: the rhythm editor over the preset editor, full screen, with ← and the preset's name. */
  private rhythm() {
    return html`<div style="position: absolute; inset: 0; z-index: 12; display: flex; flex-direction: column; background: #282725">
      <header style="flex-shrink: 0; height: 64px; display: flex; align-items: center; gap: 8px; padding: 0 12px; background: #232221">
        ${iconButton({ label: t("back"), icon: backIcon, onClick: () => store.ui({ sub: null }), style: "color: #f2f2f2" })}
        <h2 style="margin: 0; font-size: 20px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${this.name}</h2>
      </header>
      <mt-rhythm-editor .inEditor=${true}></mt-rhythm-editor>
    </div>`;
  }
}

// ---- 4.4 Setlist editor ----

@customElement("mt-setlist-editor")
export class MtSetlistEditor extends MtStoreElement {
  @property({ attribute: false }) setlistId: string | null = null;
  @state() private draft: Setlist = { id: "", name: "", presetIds: [], pauseBetweenItemsSeconds: 0 };
  @state() private editingPause = false;
  @state() private asking = false;
  @state() private dragging: number | null = null;
  private isNew = true;
  private original = "";

  override connectedCallback() {
    super.connectedCallback();
    if (setlistDraft) {
      this.draft = setlistDraft.setlist;
      this.isNew = setlistDraft.isNew;
      setlistDraft = null;
    } else {
      const existing = this.setlistId ? store.s.library.setlists.find(s => s.id === this.setlistId) : undefined;
      this.isNew = !existing;
      this.draft = existing ? structuredClone(existing) : { id: uuid(), name: "", presetIds: [], pauseBetweenItemsSeconds: 0 };
    }
    this.original = JSON.stringify(this.isNew ? null : store.s.library.setlists.find(s => s.id === this.draft.id));
    if (this.isNew) this.updateComplete.then(() => this.querySelector<HTMLInputElement>(".mt-window input")?.focus());
  }

  private error() {
    const n = this.draft.name.trim();
    if (!n) return t("name_empty");
    if (app.nameTaken(n, this.draft.id, "setlist")) return t("name_taken_setlist");
    return null;
  }

  private async save() {
    if (this.error()) return;
    const s = { ...this.draft, name: this.draft.name.trim() };
    await app.libraryCall("saveSetlist", s, null);
    app.keepData();
    if (store.s.ui.live?.setlistId === s.id) app.live.pauseChanged(s.pauseBetweenItemsSeconds);
    store.ui({ chosenSetlist: s.id });
    app.openWindow(null);
  }

  private close = () => {
    if (store.s.ui.sub) { app.openWindow(null); return; }
    const changed = this.isNew ? this.draft.name.trim() !== "" || this.draft.presetIds.length > 0 : JSON.stringify(this.draft) !== this.original;
    if (changed) { this.asking = true; return; }
    app.openWindow(null);
  };

  private set(patch: Partial<Setlist>) { this.draft = { ...this.draft, ...patch }; }

  private createPreset() {
    setlistDraft = { setlist: this.draft, isNew: this.isNew };
    store.ui({ window: { kind: "presetEditor", presetId: null, fromSetlist: this.draft.id }, sub: null });
  }

  private move(from: number, to: number) {
    const ids = [...this.draft.presetIds];
    const [x] = ids.splice(from, 1);
    ids.splice(Math.max(0, Math.min(ids.length, to)), 0, x);
    this.set({ presetIds: ids });
  }

  private grip(i: number) {
    return html`<span role="button" tabindex="0" aria-label=${t("drag_to_reorder")} data-help="reorder"
      @pointerdown=${(e: PointerEvent) => { (e.target as HTMLElement).setPointerCapture(e.pointerId); this.dragging = i; }}
      @pointermove=${(e: PointerEvent) => {
        if (this.dragging === null) return;
        const rows = [...this.querySelectorAll<HTMLElement>("[data-item]")];
        const over = rows.findIndex(r => { const b = r.getBoundingClientRect(); return e.clientY >= b.top && e.clientY < b.bottom; });
        if (over >= 0 && over !== this.dragging) { this.move(this.dragging, over); this.dragging = over; }
      }}
      @pointerup=${() => { this.dragging = null; }}
      @keydown=${(e: KeyboardEvent) => { if (e.key === "ArrowUp" || e.key === "ArrowDown") { e.preventDefault(); e.stopPropagation(); this.move(i, i + (e.key === "ArrowUp" ? -1 : 1)); } }}
      style="width: 48px; height: 48px; margin-right: -12px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; color: #9a9a9a; cursor: grab; touch-action: none">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 8h16M4 12h16M4 16h16"></path></svg></span>`;
  }

  protected override render() {
    const s = this.draft;
    const byId = new Map(store.s.library.presets.map(p => [p.id, p]));
    const error = s.name.trim() ? this.error() : null;
    const sub = store.s.ui.sub;
    return html`${windowFrame({
      heading: this.isNew ? t("new_setlist") : t("edit_setlist"), onClose: this.close, width: 560, height: "calc(100% - 96px)",
      action: { text: t("save"), disabled: !!this.error(), onClick: () => this.save() },
    }, html`
      ${textField({ label: t("name"), value: s.name, error, surface: "#2f2e2c", placeholder: t("name_your_setlist"), onInput: v => this.set({ name: v }), onEnter: () => this.save() })}
      ${pauseRow(s.pauseBetweenItemsSeconds, this.editingPause, v => { this.editingPause = v; }, seconds => this.set({ pauseBetweenItemsSeconds: seconds }), "flex-shrink: 0; margin-top: 8px")}
      <div style="flex-shrink: 0; margin-top: 8px">
        ${linkRow(selectIcon, t("select_presets"), t("select_presets_detail"), () => store.ui({ sub: { kind: "chooser", setlistId: s.id } }))}
        ${linkRow(addIcon, t("create_new_preset"), t("create_new_preset_detail"), () => this.createPreset(), true)}
        ${groupHeader(t("items"))}
      </div>
      <div style="flex: 1; min-height: 0">
        ${s.presetIds.length === 0
          ? html`<div style="padding: 40px 32px; text-align: center; color: #9a9a9a"><div style="font-size: 18px; color: #f2f2f2">${t("no_presets_yet")}</div><div style="margin-top: 8px; font-size: 14px; line-height: 1.4">${t("setlist_editor_empty")}</div></div>`
          : s.presetIds.map((id, i) => {
              const p = byId.get(id);
              if (!p) return nothing;
              return html`<div data-item style="display: flex; align-items: center; ${this.dragging === i ? "background: #3a3a38" : ""}">
                ${itemRow({ position: i + 1, name: p.name, bpm: Math.round(p.tempo / 1e6), handle: this.grip(i), style: "flex: 1; min-width: 0; padding-right: 8px" })}
                ${iconButton({ label: t("remove_name", { name: p.name }), icon: closeIcon, onClick: () => this.set({ presetIds: s.presetIds.filter((_, j) => j !== i) }), style: "flex-shrink: 0; margin-right: 8px" })}
              </div>`;
            })}
      </div>`)}
    ${sub?.kind === "chooser" ? html`<mt-chooser .onAdd=${(ids: string[]) => { this.set({ presetIds: [...s.presetIds, ...ids] }); store.ui({ sub: null }); }}></mt-chooser>` : nothing}
    ${this.asking ? dialog({
      heading: t("save_changes"), width: 400, onCancel: () => { this.asking = false; },
      buttons: [
        { text: t("cancel"), onClick: () => { this.asking = false; } },
        { text: t("discard"), onClick: () => { this.asking = false; app.openWindow(null); } },
        { text: t("save"), primary: true, disabled: !!this.error(), onClick: () => { this.asking = false; this.save(); } },
      ],
    }, html`<p style="margin: 0">${t("save_changes_text_a")} <span style="color: #f2f2f2">${s.name || t("this_setlist")}</span>. ${t("save_changes_text_b")}</p>`) : nothing}`;
  }
}

const selectIcon = html`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"></rect><path d="M7.5 12.5l3 3 6-7"></path></svg>`;
const addIcon = html`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"></path></svg>`;

/** 0.5.6 Link row: an icon, a title, a subtitle and ›; `plain` acts in place, with no ›. */
export function linkRow(icon: unknown, label: string, detail: string, onClick: () => void, plain = false, external = false) {
  const ext = html`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#9a9a9a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"></path></svg>`;
  return html`<button type="button" class="mt-row" @click=${onClick} style="display: flex; align-items: center; gap: 16px; width: 100%; min-height: 64px; padding: 8px 20px; box-sizing: border-box; background: none; border: 0; color: inherit; font: inherit; text-align: left">
    <span style="width: 40px; height: 40px; border-radius: 50%; background: #3a3936; color: #cfcfcf; display: flex; align-items: center; justify-content: center; flex-shrink: 0">${icon}</span>
    <span style="flex: 1; min-width: 0"><span style="display: block; font-size: 18px; color: #f2f2f2">${label}</span>${detail ? html`<span style="display: block; margin-top: 4px; font-size: 14px; color: #9a9a9a">${detail}</span>` : nothing}</span>
    ${plain ? nothing : external ? ext : chevron}
  </button>`;
}

/** The pause between items (TM-10): the quarter rest, its name and its value as m:ss, or Off; a
 *  click opens an mm:ss field, saved when confirmed with Enter or a click outside it. */
export function pauseRow(seconds: number, editing: boolean, setEditing: (v: boolean) => void, onChange: (s: number) => void, style = "") {
  const value = seconds > 0 ? short(seconds) : t("off");
  if (!editing) return prefRow({ label: t("pause_between_items"), value, icon: REST_ICON, help: "pause_between_items", onClick: () => { setEditing(true); requestAnimationFrame(() => document.querySelector<HTMLElement>("mt-number-field[data-pause]")?.focus()); }, style });
  return html`<div style="display: flex; align-items: center; gap: 12px; min-height: 60px; padding: 8px 20px; box-sizing: border-box; ${style}">
    ${REST_ICON}<div style="flex: 1; font-size: 18px">${t("pause_between_items")}</div>
    <mt-number-field data-pause .label=${t("pause_between_items")} .value=${seconds} .min=${0} .max=${3599} time
      @change=${(e: CustomEvent) => { onChange(e.detail); setEditing(false); }} @reject=${() => setEditing(false)}
      @focusout=${() => setTimeout(() => setEditing(false), 0)}></mt-number-field>
  </div>`;
}

// ---- 4.4.1 Preset chooser ----

@customElement("mt-chooser")
export class MtChooser extends MtStoreElement {
  onAdd: (ids: string[]) => void = () => {};
  @state() private chosen: string[] = [];
  @state() private query = "";

  private toggle(id: string) {
    this.chosen = this.chosen.includes(id) ? this.chosen.filter(x => x !== id) : [...this.chosen, id];
  }

  protected override render() {
    const presets = store.s.library.presets.filter(p => matches(p.name, this.query));
    const n = this.chosen.length;
    return windowFrame({
      heading: t("select_presets"), onClose: () => store.ui({ sub: null }), back: () => store.ui({ sub: null }), width: 560, height: "calc(100% - 96px)",
      action: { text: n ? t("add_n", { n }) : t("add"), disabled: n === 0, onClick: () => this.onAdd(this.chosen) }, style: "z-index: 13",
    }, html`
      <label style="margin: 8px 16px; flex-shrink: 0; height: 48px; box-sizing: border-box; border: ${this.query ? "2px solid #6bb7d9" : "1px solid #5a5853"}; border-radius: 24px; display: flex; align-items: center; gap: 10px; padding: 0 16px; color: #9a9a9a">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"></circle><path d="M15.5 15.5L21 21"></path></svg>
        <input type="search" placeholder=${t("search")} aria-label=${t("search_presets")} .value=${this.query} @input=${(e: Event) => { this.query = (e.target as HTMLInputElement).value; }} @keydown=${(e: KeyboardEvent) => e.stopPropagation()} style="flex: 1; min-width: 0; background: none; border: 0; outline: none; color: #f2f2f2; font: inherit; font-size: 16px">
      </label>
      ${store.s.library.presets.length === 0 ? emptyState("presets", t("no_presets"), t("no_presets_text"))
        : presets.length === 0 ? emptyState("search", t("no_results", { query: this.query }), t("no_results_text"))
        : presets.map(p => {
          const on = this.chosen.includes(p.id);
          const beats = parsePattern(p.pattern).length;
          return html`<button type="button" role="checkbox" aria-checked=${String(on)} class="mt-row" @click=${() => this.toggle(p.id)}
            style="display: flex; align-items: center; width: 100%; padding: 10px 20px; background: ${on ? "#33322f" : "none"}; border: 0; color: inherit; font: inherit; text-align: left">
            <span style="display: flex; width: 48px; height: 48px; align-items: center; justify-content: center; margin: 0 8px 0 -12px; flex-shrink: 0">${checkboxMark(on)}</span>
            <span style="flex: 1; min-width: 0"><span style="display: block; font-size: 20px; color: #f2f2f2">${p.name}</span>
            <span style="display: block; margin-top: 6px; font-size: 16px; color: #bdbdbd">${Math.round(p.tempo / 1e6)} bpm, ${plural(beats, t("beat_word"))} ${t("per_bar")}</span></span>
          </button>`;
        })}`);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "mt-preset-editor": MtPresetEditor;
    "mt-setlist-editor": MtSetlistEditor;
    "mt-chooser": MtChooser;
  }
}

export { formatPattern, freeName, MtElement, standardPattern };
