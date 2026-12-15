// The Menu window (views web 5.1, 5.2 and every screen under them): General (Import, Export,
// Help, Keyboard shortcuts, About, Donate) and Preferences (the groups Sound, Visuals, Playback and
// Controls, and their screens and dialogs). One window, 640 px wide, for all of them.

import { customElement, state } from "lit/decorators.js";
import {
  ACTIONS, COLOURS, COLOUR_ORDER, defaultKeyMapping, uuid, type Action, type ColourName, type KeyInput, type MySet,
  type Prefs,
} from "../../shared/model.js";
import {
  BUILT_IN_SETS, BUILT_IN_SOUNDS, baseOf, customSpec, importedBase, noteName, pitchText, playableRange, playRole, ROLE_DEFAULT, SET_DEFAULT,
  SCALE_CENTS, SCALE_MAX_HZ, SCALE_MIN_HZ, scaleCents, scaleHz, setName, soundName, soundSpec, type SoundSpec,
} from "../../shared/sounds.js";
import { freeName, sameName } from "../../shared/validate.js";
import { t } from "../../strings.js";
import { app } from "../app.js";
import { keyId, listen } from "../keys.js";
import { midi } from "../midi.js";
import { store, type MenuScreen } from "../store.js";
import { checkboxMark, html, iconButton, moreButton, MtStoreElement, nothing, playIcon, segmented, swatch, type TemplateResult } from "./base.js";
import { linkRow } from "./editors.js";
import { dialog, windowFrame } from "./frame.js";
import { emptyState, matches, rowMenu } from "./library.js";
import { fieldRow, groupHeader, note, prefRow, textField } from "./rows.js";

const p = (text: string, style = "") => html`<p style="margin: 0 20px 12px; font-size: 15px; line-height: 1.45; color: #cfcfcf; ${style}">${text}</p>`;

const linkIcons = {
  import: html`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M4 19h16"></path></svg>`,
  export: html`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3M7 8l5-5 5 5M4 19h16"></path></svg>`,
  help: html`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17h.01"></path></svg>`,
  keyboard: html`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="2"></rect><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"></path></svg>`,
  about: html`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><path d="M12 11v6M12 7.5h.01"></path></svg>`,
  donate: html`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z"></path></svg>`,
  guide: html`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2z"></path><path d="M4 19V5"></path></svg>`,
  feedback: html`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"></rect><path d="M3 7l9 6 9-6"></path></svg>`,
  privacy: html`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"></path></svg>`,
  code: html`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 8l-4 4 4 4M16 8l4 4-4 4M14 5l-4 14"></path></svg>`,
  licences: html`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h9l3 3v15H6z"></path><path d="M9 11h6M9 15h6"></path></svg>`,
};

const KEY_NAMES: Record<string, string> = {
  Space: "Space", ArrowLeft: "←", ArrowRight: "→", ArrowUp: "↑", ArrowDown: "↓", PageUp: "Page Up", PageDown: "Page Down",
  Enter: "Enter", Escape: "Esc", Tab: "Tab",
};
export const keyName = (code: string) => KEY_NAMES[code] ?? code.replace(/^Key|^Digit/, "");
const keyLabel = (k: KeyInput) => (typeof k === "string" ? keyName(k) : `${k.shift ? "Shift + " : ""}${keyName(k.key)}`);
const actionName = (a: Action) => t(`action_${a.toLowerCase()}` as "action_play_stop");

type Dialog =
  | { kind: "choice"; title: string; options: { value: string; text: string }[]; selected: string; note?: string; set: (v: string) => void }
  | { kind: "slider"; title: string; value: number; min: number; max: number; step: number; maxLabel?: string; note?: string; set: (v: number) => void }
  | { kind: "number"; title: string; value: number; set: (v: number) => void }
  | { kind: "flash" } | { kind: "palette"; role: "accent_color" | "beat_color" | "subdivision_color" }
  | { kind: "rename"; set: MySet } | { kind: "saveSet" } | { kind: "listen"; action: Action }
  | { kind: "importing"; name: string } | { kind: "duplicates"; bytes: Uint8Array; name: string; presets: number; setlists: number }
  | { kind: "result"; presets: number; setlists: number; adjusted: number; renamed: number; newer: boolean }
  | { kind: "soundPitch"; id: string; cents: number }
  | { kind: "sounds"; role: "accent" | "beat" | "subdivision" } | { kind: "privacy" };

@customElement("mt-menu")
export class MtMenu extends MtStoreElement {
  @state() private dlg: Dialog | null = null;
  @state() private query = "";
  @state() private importError: { name: string; why: string } | null = null;
  @state() private exportTab: "presets" | "setlists" = "presets";
  @state() private exportSel = new Set<string>();
  @state() private menuAt: { id: string; x: number; y: number } | null = null;
  @state() private percentError: string | null = null;
  @state() private soundError: { name: string; why: string } | null = null;
  @state() private lengths: Record<string, number> = {};
  /** Custom sound: a pitch (cents) or a length (ms) being dragged, shown before it is let go. */
  @state() private dragged: Record<string, number> = {};
  private asked = new Set<string>();
  @state() private text = "";
  @state() private moved: string | null = null;

  override connectedCallback() {
    super.connectedCallback();
    document.addEventListener("mt-escape", this.escape);
    document.addEventListener("mt-import-file", this.importEvent as unknown as EventListener);
  }
  override disconnectedCallback() {
    super.disconnectedCallback();
    document.removeEventListener("mt-escape", this.escape);
    document.removeEventListener("mt-import-file", this.importEvent as unknown as EventListener);
    listen(null);
  }
  private escape = () => { if (this.dlg) { this.dlg = null; listen(null); midi.learn(null); } else if (this.menuAt) this.menuAt = null; };
  private importEvent = (e: CustomEvent<File>) => this.importFile(e.detail);

  private get win() { const w = store.s.ui.window; return w?.kind === "menu" ? w : { kind: "menu" as const, tab: "general" as const, screen: null }; }
  private go(screen: MenuScreen | null) { store.ui({ window: { ...this.win, screen } }); }
  private tab(tab: "general" | "preferences") {
    if (tab === "preferences" && app.playing) app.stop(); // opening Preferences stops playback (ADR-0023)
    store.ui({ window: { kind: "menu", tab, screen: null } });
  }
  private close = () => app.openWindow(null);
  private set(patch: Partial<Prefs>) { app.setPrefs(patch); }

  // ---- The frame ----

  protected override render() {
    const w = this.win;
    const screen = w.screen;
    let heading = t("menu"), body: unknown, back: (() => void) | undefined, action: { text: string; onClick: () => void; disabled?: boolean } | undefined;
    const height = screen === "shortcuts" ? undefined : "calc(100% - 96px)";
    if (screen) {
      back = () => this.go(null);
      ({ heading, body, action } = this.screen(screen));
      if (screen === "help" || screen === "about" || screen === "shortcuts" || screen === "export") back = () => store.ui({ window: { kind: "menu", tab: "general", screen: null } });
      if (screen === "about" && this.text === "licences") back = () => { this.text = ""; };
    } else {
      body = html`${this.tabs(w.tab)}${w.tab === "general" ? this.general() : this.preferences()}`;
    }
    return html`${windowFrame({ heading, onClose: this.close, back, action, width: 640, height, id: "mnwin" }, body)}
      ${this.dialogView()}
      ${this.menuAt ? this.mySetMenu() : nothing}
      <mt-snack-slot place="window"></mt-snack-slot>`;
  }

  private tabs(selected: "general" | "preferences") {
    return html`<div role="tablist" style="position: relative; width: 100%; height: 56px; display: grid; grid-template-columns: 1fr 1fr; border-bottom: 1px solid #45433f; flex-shrink: 0">
      ${(["general", "preferences"] as const).map(k => {
        const on = k === selected;
        return html`<button type="button" role="tab" aria-selected=${String(on)} @click=${() => this.tab(k)} style="position: relative; background: none; border: 0; color: ${on ? "#f2f2f2" : "#bdbdbd"}; font-size: 17px; font-weight: 500">${t(k)}${on ? html`<span style="position: absolute; left: 0; right: 0; bottom: -1px; height: 3px; background: #6bb7d9"></span>` : nothing}</button>`;
      })}
    </div>`;
  }

  private screen(s: MenuScreen): { heading: string; body: unknown; action?: { text: string; onClick: () => void; disabled?: boolean } } {
    switch (s) {
      case "export": return this.exportScreen();
      case "help": return { heading: t("help"), body: this.help() };
      case "about": return this.text === "licences" ? { heading: t("open_source_licences"), body: this.licences() } : { heading: t("about"), body: this.about() };
      case "shortcuts": return { heading: t("keyboard_shortcuts"), body: this.shortcuts() };
      case "soundSet": return { heading: t("sound_set"), body: this.soundSet() };
      case "customSound": return { heading: t("custom_sound"), body: this.customSound(), action: { text: t("save_as_set"), onClick: () => { this.text = this.freeSetName(); this.dlg = { kind: "saveSet" }; } } };
      case "mySounds": return { heading: t("my_sounds"), body: this.mySounds() };
      case "latency": return { heading: t("audio_latency"), body: this.latency() };
      case "colours": return { heading: t("sound_colours"), body: this.colours() };
      case "percentages": return { heading: t("tempo_percentages"), body: this.percentages() };
      case "keys": return { heading: t("keyboard_and_pedals"), body: this.keys(), action: { text: t("reset"), onClick: () => this.set({ key_mapping: defaultKeyMapping() }) } };
      case "midi": return { heading: t("midi"), body: this.midi() };
    }
  }

  // ---- General (5.1) ----

  private general() {
    return html`<div style="flex-shrink: 0; padding-bottom: 8px">
      ${groupHeader(t("data"))}
      ${linkRow(linkIcons.import, t("import_label"), t("import_detail"), () => this.querySelector<HTMLInputElement>("#imfile")?.click())}
      <input id="imfile" type="file" accept=".metronomy,application/json,application/vnd.metronomy.beats+json" hidden @change=${(e: Event) => { const f = (e.target as HTMLInputElement).files?.[0]; (e.target as HTMLInputElement).value = ""; if (f) this.importFile(f); }}>
      ${this.importError ? this.inlineError(this.importError.name, this.importError.why, t("nothing_imported"), () => { this.importError = null; }) : nothing}
      ${linkRow(linkIcons.export, t("export"), t("export_detail"), () => this.go("export"))}
      ${groupHeader(t("app"))}
      ${linkRow(linkIcons.help, t("help"), t("help_detail"), () => this.go("help"))}
      ${linkRow(linkIcons.keyboard, t("keyboard_shortcuts"), t("keyboard_shortcuts_detail"), () => this.go("shortcuts"))}
      ${linkRow(linkIcons.about, t("about"), t("about_detail"), () => this.go("about"))}
      ${linkRow(linkIcons.donate, t("donate"), t("donate_detail"), () => window.open("https://forge.coko.uk/donate", "_blank", "noopener"), false, true)}
    </div>`;
  }

  /** 0.6.3 Inline error: under the row that started it, what failed and why, and × to close it. */
  private inlineError(name: string, why: string, after: string, onClose: () => void) {
    return html`<div role="alert" style="display: flex; gap: 12px; margin: 4px 16px 12px; padding: 12px 8px 12px 16px; border-radius: 8px; background: #3b2423; border-left: 4px solid #e5484d">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#e57373" stroke-width="2" stroke-linecap="round" aria-hidden="true" style="flex-shrink: 0; margin-top: 2px"><circle cx="12" cy="12" r="9"></circle><path d="M12 8v5M12 16h.01"></path></svg>
      <div style="flex: 1; min-width: 0; font-size: 15px; line-height: 1.45; color: #e6e3de"><b style="font-weight: 600; overflow-wrap: anywhere">${name}</b><div>${why}</div><div>${after}</div></div>
      ${iconButton({ label: t("close"), icon: html`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"></path></svg>`, onClick: onClose, style: "flex-shrink: 0; width: 36px; height: 36px; color: #cfcfcf" })}
    </div>`;
  }

  /** Import (DP-2, UI-SPEC §10): over 5 MB is refused before reading; an "Importing" dialog shows
   *  after 300 ms; duplicates ask Add copies or Merge; the result says what came in. */
  private async importFile(file: File) {
    this.importError = null;
    if (file.size > 5 * 1024 * 1024) { this.importError = { name: file.name, why: t("import_too_big") }; return; }
    const timer = window.setTimeout(() => { this.dlg = { kind: "importing", name: file.name }; }, 300);
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const check = await app.worker.call<any>("checkImport", bytes);
      clearTimeout(timer);
      if (check.error) { this.dlg = null; this.importError = { name: file.name, why: t(`import_${check.error}` as "import_not_metronomy") }; return; }
      if (check.duplicatePresets + check.duplicateSetlists > 0) {
        this.dlg = { kind: "duplicates", bytes, name: file.name, presets: check.duplicatePresets, setlists: check.duplicateSetlists };
        this.text = "copies";
        return;
      }
      await this.runImport(bytes, "copies", file.name);
    } catch {
      clearTimeout(timer);
      this.dlg = null;
      this.importError = { name: file.name, why: t("import_not_metronomy") };
    }
  }

  private async runImport(bytes: Uint8Array, mode: "copies" | "merge", name: string) {
    const r = await app.libraryCall<any>("runImport", bytes, mode);
    if (r.result.error) { this.dlg = null; this.importError = { name, why: t(`import_${r.result.error}` as "import_not_metronomy") }; return; }
    app.keepData();
    this.dlg = { kind: "result", ...r.result };
  }

  private exportScreen() {
    const lib = store.s.library;
    const sel = this.exportSel;
    const presets = this.exportTab === "presets";
    const list: { id: string; name: string; detail: string }[] = presets
      ? lib.presets.map(x => ({ id: x.id, name: x.name, detail: "" }))
      : lib.setlists.map(x => ({ id: x.id, name: x.name, detail: t("n_presets", { n: x.presetIds.length }) }));
    const all = list.length > 0 && list.every(x => sel.has(x.id));
    const chosenPresets = lib.presets.filter(x => sel.has(x.id));
    const chosenSetlists = lib.setlists.filter(x => sel.has(x.id));
    const inFile = new Set([...chosenPresets.map(x => x.id), ...chosenSetlists.flatMap(x => x.presetIds)]);
    const doExport = async () => {
      const r = await app.worker.call<{ text: string }>("exportFile", chosenPresets.map(x => x.id), chosenSetlists.map(x => x.id));
      const blob = new Blob([r.text], { type: "application/vnd.metronomy.beats+json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `metronomy-${new Date().toISOString().slice(0, 10)}.metronomy`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      app.snack(t("exported"));
    };
    const body = html`
      <div role="tablist" style="position: relative; width: 100%; height: 56px; display: grid; grid-template-columns: 1fr 1fr; border-bottom: 1px solid #45433f; flex-shrink: 0">
        ${(["presets", "setlists"] as const).map(k => html`<button type="button" role="tab" aria-selected=${String(k === this.exportTab)} @click=${() => { this.exportTab = k; }} style="position: relative; background: none; border: 0; color: ${k === this.exportTab ? "#f2f2f2" : "#bdbdbd"}; font-size: 17px; font-weight: 500">${t(k)}${k === this.exportTab ? html`<span style="position: absolute; left: 0; right: 0; bottom: -1px; height: 3px; background: #6bb7d9"></span>` : nothing}</button>`)}
      </div>
      ${list.length ? html`
        <button type="button" role="checkbox" aria-checked=${String(all)} @click=${() => { const s = new Set(sel); list.forEach(x => all ? s.delete(x.id) : s.add(x.id)); this.exportSel = s; }} style="display: flex; align-items: center; gap: 12px; min-height: 48px; padding: 0 20px; width: 100%; background: none; border: 0; color: inherit; font: inherit; text-align: left">${checkboxMark(all)}<span style="font-size: 17px">${t("select_all")}</span></button>
        <div style="flex: 1; min-height: 0">
          ${list.map(x => {
            const on = sel.has(x.id);
            return html`<button type="button" role="checkbox" aria-checked=${String(on)} class="mt-row" @click=${() => { const s = new Set(sel); if (on) s.delete(x.id); else s.add(x.id); this.exportSel = s; }}
              style="display: flex; align-items: center; width: 100%; padding: 10px 20px; background: ${on ? "#33322f" : "none"}; border: 0; color: inherit; font: inherit; text-align: left">
              <span style="display: flex; width: 48px; height: 48px; align-items: center; justify-content: center; margin: 0 8px 0 -12px">${checkboxMark(on)}</span>
              <span style="flex: 1; min-width: 0"><span style="display: block; font-size: 20px">${x.name}</span>${x.detail ? html`<span style="display: block; margin-top: 6px; font-size: 16px; color: #bdbdbd">${x.detail}</span>` : nothing}</span></button>`;
          })}
        </div>` : emptyState(presets ? "presets" : "setlists", presets ? t("no_presets") : t("no_setlists"), "")}
      <div style="position: sticky; bottom: 0; margin-top: auto; padding: 14px 20px; background: #33322f; border-top: 1px solid #45433f; font-size: 15px">
        <div>${t("export_chosen", { presets: t("n_presets", { n: chosenPresets.length }), setlists: t("n_setlists", { n: chosenSetlists.length }) })}</div>
        <div style="margin-top: 4px; color: #9a9a9a">${t("export_holds", { n: inFile.size })}</div>
      </div>`;
    return { heading: t("export"), body, action: { text: t("export"), disabled: sel.size === 0, onClick: doExport } };
  }

  private help() {
    const rows = [
      ["4/4, ♩ = 80", "in 4", 80, 4, 1], ["4/4, ♩ = 80", "in 4, quavers", 80, 4, 2], ["3/4, ♩ = 120", "in 3", 120, 3, 1],
      ["6/8, ♪ = 80", "in 6", 80, 6, 1], ["6/8, ♩. = 80", "in 2", 80, 2, 3], ["12/8, ♩. = 60", "in 4", 60, 4, 3],
      ["2/2, ♩ = 100", "in 2", 50, 2, 2], ["7/8 as 2+2+3, ♪ = 160", "accents on 1, 3, 5", 160, 7, 1],
    ] as const;
    const th = (s: string, right = true) => html`<th style="padding: 8px 6px; font-size: 12px; font-weight: 500; color: #9a9a9a; text-align: ${right ? "right" : "left"}">${s}</th>`;
    const td = (v: unknown) => html`<td style="padding: 9px 6px; border-top: 1px solid #3a3936; font-size: 15px; text-align: right; color: #6bb7d9">${v}</td>`;
    return html`<div style="padding-bottom: 20px">
      ${groupHeader(t("time_signatures"))}
      ${p(t("help_three_numbers"))}
      <table style="width: calc(100% - 28px); margin: 4px 14px 0; border-collapse: collapse">
        <tr>${th(t("written"), false)}${th("BPM")}${th(t("beats_per_bar_label"))}${th(t("clicks_per_beat_label"))}</tr>
        ${rows.map(r => html`<tr><td style="padding: 9px 6px; border-top: 1px solid #3a3936; font-size: 15px; text-align: left">${r[0]}<div style="margin-top: 2px; font-size: 13px; color: #9a9a9a">${r[1]}</div></td>${td(r[2])}${td(r[3])}${td(r[4])}</tr>`)}
      </table>
      ${p(t("help_beats_alone"), "margin-top: 14px; font-size: 14px; color: #9a9a9a")}
      ${groupHeader(t("tips"))}
      ${p(t("help_tip_hover"))}
      ${groupHeader(t("more"))}
      ${linkRow(linkIcons.help, t("show_introduction"), t("show_introduction_detail"), () => { app.openWindow(null); store.ui({ onboarding: 0 }); })}
    </div>`;
  }

  private about() {
    return html`<div style="padding-bottom: 16px">
      <div style="display: flex; flex-direction: column; align-items: center; text-align: center; padding: 16px 32px 20px">
        <img src="icons/app-logo.svg" alt="" style="display: block; height: 110px; width: auto">
        <div style="margin-top: 12px; font-family: 'Lobster', cursive; font-size: 32px">Metronomy</div>
        <div style="margin-top: 4px; font-size: 15px; color: #9a9a9a">${t("version", { version: "0.1.0" })}</div>
        <p style="margin: 16px 0 0; font-size: 15px; line-height: 1.45; color: #cfcfcf">${t("about_text")}</p>
      </div>
      ${linkRow(linkIcons.feedback, t("send_feedback"), t("send_feedback_detail"), () => { location.href = "mailto:contact@forge.coko.uk"; }, false, true)}
      ${linkRow(linkIcons.privacy, t("privacy_policy"), t("privacy_policy_detail"), () => { this.dlg = { kind: "privacy" }; })}
      ${linkRow(linkIcons.code, t("source_code"), t("source_code_detail"), () => window.open("https://github.com/maagenta/metronomy", "_blank", "noopener"), false, true)}
      ${linkRow(linkIcons.licences, t("open_source_licences"), t("open_source_licences_detail"), () => { this.text = "licences"; })}
    </div>`;
  }

  private licences() {
    const item = (name: string, licence: string, holder: string) => html`<div style="padding: 12px 20px; border-top: 1px solid #3a3936"><div style="font-size: 17px">${name}</div><div style="margin-top: 4px; font-size: 14px; color: #9a9a9a">${licence} · ${holder}</div></div>`;
    return html`<div style="padding-bottom: 16px">
      ${p(t("licences_text"))}
      ${item("tickwave", "Apache License 2.0", "Metronomy")}
      ${item("Lit 3.3", "BSD-3-Clause", "Copyright 2017 Google LLC")}
      ${item("SQLite 3.54 (WebAssembly)", "Public domain; Emscripten glue under MIT and NCSA", "sqlite.org")}
      ${item("Signalsmith Stretch", "MIT", "Copyright Geraint Luff / Signalsmith Audio")}
      ${item("stb_vorbis", "Public domain or MIT", "Sean Barrett")}
      ${item(t("drum_kit_sounds"), "MIT", "Fluid (R3) SoundFont, Copyright (c) 2000-2002, 2008 Frank Wen")}
      ${item("Rubik, Lobster", "SIL Open Font License 1.1", "The Rubik and Lobster Project Authors")}
    </div>`;
  }

  private shortcuts() {
    const on = store.s.prefs.bluetooth_pedal_controls;
    const map = store.s.prefs.key_mapping;
    const caps = (keys: KeyInput[]) => {
      const parts: TemplateResult[] = [];
      keys.forEach((k, i) => {
        if (i) parts.push(html`<i>${t("or")}</i>`);
        if (typeof k !== "string" && k.shift) parts.push(html`<kbd class="kc">Shift</kbd><i>+</i><kbd class="kc">${keyName(k.key)}</kbd>`);
        else parts.push(html`<kbd class="kc">${keyName(typeof k === "string" ? k : k.key)}</kbd>`);
      });
      return html`<div class="ks" aria-label=${keys.map(keyLabel).join(` ${t("or")} `)}>${parts}</div>`;
    };
    const row = (name: string, keys: KeyInput[]) => html`<div class="kr"><div><b>${name}</b></div>${caps(keys)}</div>`;
    const group = (title: string, actions: Action[]) => {
      const rows = actions.filter(a => map[a]?.length).map(a => row(actionName(a), map[a]!));
      return rows.length ? html`${groupHeader(title)}${rows}` : nothing;
    };
    return html`<style>.kc{display:inline-flex;align-items:center;justify-content:center;min-width:34px;height:32px;padding:0 9px;box-sizing:border-box;border:1px solid #55524d;border-bottom-width:3px;border-radius:7px;background:#3a3936;color:#f2f2f2;font-family:inherit;font-size:15px;font-weight:500;white-space:nowrap}.ks{display:flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:flex-end}.ks i{font-style:normal;color:#9a9a9a;font-size:14px}.kr{display:flex;align-items:center;gap:16px;min-height:56px;padding:6px 20px;box-sizing:border-box}.kr > div:first-child{flex:1;min-width:0}.kr b{display:block;font-size:18px;font-weight:400;color:#f2f2f2}</style>
      <div style="padding-bottom: 12px">
        ${on ? html`${group(t("playback"), ["PLAY_STOP", "TAP_TEMPO", "MUTE"])}${group(t("tempo"), ["TEMPO_UP_1", "TEMPO_DOWN_1", "TEMPO_UP_5", "TEMPO_DOWN_5"])}${group(t("live_mode"), ["PREVIOUS_ITEM", "NEXT_ITEM"])}` : nothing}
        ${groupHeader(t("everywhere"))}
        ${row(t("move_between_controls"), ["Tab", { key: "Tab", shift: true }])}
        ${row(t("press_focused"), on ? ["Enter"] : ["Enter", "Space"])}
        ${row(t("open_tabs"), ["Digit1", "Digit2", "Digit3"])}
        ${row(t("close_window"), ["Escape"])}
        ${row(t("show_this_list"), ["?"])}
        <div style="padding: 12px 20px 0; font-size: 14px; color: #9a9a9a">
          ${on ? nothing : html`<div>${t("shortcuts_off")} <button type="button" @click=${() => this.set({ bluetooth_pedal_controls: true })} style="background: none; border: 0; padding: 0; color: #6bb7d9; font-size: 14px">${t("turn_on")}</button></div>`}
          <div style="margin-top: 6px"><button type="button" @click=${() => store.ui({ window: { kind: "menu", tab: "preferences", screen: "keys" } })} style="background: none; border: 0; padding: 0; color: #6bb7d9; font-size: 14px">${t("change_keys")}</button></div>
        </div>
      </div>`;
  }

  // ---- Preferences (5.2) ----

  private preferences() {
    const pr = store.s.prefs;
    const colourName = (c: ColourName) => COLOURS[c].name;
    const percents = [...pr.tempo_percent_values].sort((a, b) => a - b).join(" · ");
    const keysOn = pr.bluetooth_pedal_controls;
    const rows: { group: string; label: string; detail?: string; row: TemplateResult }[] = [];
    const add = (group: string, label: string, detail: string | undefined, row: TemplateResult) => rows.push({ group, label, detail, row });
    const S = t("group_sound"), V = t("group_visuals"), P = t("group_playback"), C = t("group_controls");
    const panName = { CENTER: t("pan_center"), LEFT: t("pan_left"), RIGHT: t("pan_right") };
    const bufferName = { MINIMUM: t("buffer_minimum"), LOW_LATENCY: t("buffer_low"), BALANCED: t("buffer_balanced"), STABLE: t("buffer_stable") };
    add(S, t("sound_set"), setName(pr), prefRow({ label: t("sound_set"), detail: setName(pr), link: () => this.go("soundSet"), help: "pref_sound_set" }));
    add(S, t("custom_sound"), t("custom_sound_detail"), prefRow({ label: t("custom_sound"), detail: t("custom_sound_detail"), link: () => this.go("customSound") }));
    add(S, t("my_sounds"), t("my_sounds_detail"), prefRow({ label: t("my_sounds"), detail: t("my_sounds_detail"), link: () => this.go("mySounds") }));
    add(S, t("panning"), panName[pr.pan], prefRow({ label: t("panning"), detail: t("panning_detail"), value: panName[pr.pan], onClick: () => { this.dlg = { kind: "choice", title: t("panning"), selected: pr.pan, options: (["LEFT", "CENTER", "RIGHT"] as const).map(v => ({ value: v, text: panName[v] })), set: v => this.set({ pan: v as Prefs["pan"] }) }; } }));
    add(S, t("latency_offset"), t("latency_detail", { n: pr.latency_offset_web_ms }), prefRow({ label: t("latency_offset"), detail: t("latency_detail", { n: pr.latency_offset_web_ms }), link: () => this.go("latency") }));
    add(S, t("audio_buffer"), t("audio_buffer_detail"), prefRow({ label: t("audio_buffer"), detail: t("audio_buffer_detail"), value: bufferName[pr.audio_buffer_profile], onClick: () => { this.dlg = { kind: "choice", title: t("audio_buffer"), selected: pr.audio_buffer_profile, note: t("audio_buffer_note"), options: (["MINIMUM", "LOW_LATENCY", "BALANCED", "STABLE"] as const).map(v => ({ value: v, text: bufferName[v] })), set: v => this.set({ audio_buffer_profile: v as Prefs["audio_buffer_profile"] }) }; } }));
    add(V, t("beat_animation"), t("beat_animation_detail"), prefRow({ label: t("beat_animation"), detail: t("beat_animation_detail"), on: pr.beat_animation, onToggle: on => this.set({ beat_animation: on }) }));
    const cutoffNever = pr.hide_animation_above_bpm >= pr.max_bpm;
    add(V, t("animation_cutoff"), "", prefRow({ label: t("animation_cutoff"), detail: cutoffNever ? t("animation_cutoff_never") : t("animation_cutoff_detail", { n: pr.hide_animation_above_bpm }), value: cutoffNever ? t("never") : String(pr.hide_animation_above_bpm), disabled: !pr.beat_animation, onClick: () => { this.dlg = { kind: "slider", title: t("animation_cutoff"), value: Math.min(pr.hide_animation_above_bpm, pr.max_bpm), min: 30, max: pr.max_bpm, step: 10, maxLabel: t("never"), note: t("animation_cutoff_note"), set: v => this.set({ hide_animation_above_bpm: v }) }; } }));
    add(V, t("sound_colours"), "", prefRow({ label: t("sound_colours"), detail: t("sound_colours_detail", { accent: colourName(pr.accent_color), beat: colourName(pr.beat_color), subdivision: colourName(pr.subdivision_color) }), link: () => this.go("colours") }));
    add(V, t("screen_flash"), t("screen_flash_detail"), prefRow({ label: t("screen_flash"), detail: t("screen_flash_detail"), on: pr.flash_screen, onToggle: on => { if (on) this.dlg = { kind: "flash" }; else this.set({ flash_screen: false }); } }));
    add(V, t("flash_on_accent"), "", prefRow({ label: t("flash_on_accent"), on: pr.flash_on_accent, onToggle: on => this.set({ flash_on_accent: on }) }));
    add(V, t("flash_on_beat"), "", prefRow({ label: t("flash_on_beat"), on: pr.flash_on_beat, onToggle: on => this.set({ flash_on_beat: on }) }));
    add(V, t("flash_on_subdivision"), "", prefRow({ label: t("flash_on_subdivision"), on: pr.flash_on_subdivision, onToggle: on => this.set({ flash_on_subdivision: on }) }));
    add(V, t("beat_counter"), "", prefRow({ label: t("beat_counter"), on: pr.show_beat_counter, onToggle: on => this.set({ show_beat_counter: on }) }));
    add(V, t("bar_counter"), "", prefRow({ label: t("bar_counter"), on: pr.show_bar_counter, onToggle: on => this.set({ show_bar_counter: on }) }));
    add(V, t("reset_bar_counter"), t("reset_bar_counter_detail"), prefRow({ label: t("reset_bar_counter"), detail: t("reset_bar_counter_detail"), value: pr.bar_counter_reset_bars ? t("every_n_bars", { n: pr.bar_counter_reset_bars }) : t("never"), onClick: () => { this.dlg = { kind: "number", title: t("reset_bar_counter"), value: pr.bar_counter_reset_bars, set: v => this.set({ bar_counter_reset_bars: v }) }; } }));
    add(V, t("elapsed_time"), t("elapsed_time_detail"), prefRow({ label: t("elapsed_time"), detail: t("elapsed_time_detail"), on: pr.show_elapsed_time, onToggle: on => this.set({ show_elapsed_time: on }) }));
    add(V, t("keep_after_stop"), t("keep_after_stop_detail"), prefRow({ label: t("keep_after_stop"), detail: t("keep_after_stop_detail"), on: pr.keep_counters_after_stop, onToggle: on => this.set({ keep_counters_after_stop: on }) }));
    add(P, t("maximum_bpm"), "", prefRow({ label: t("maximum_bpm"), value: String(pr.max_bpm), onClick: () => { this.dlg = { kind: "slider", title: t("maximum_bpm"), value: pr.max_bpm, min: 300, max: 900, step: 10, note: t("maximum_bpm_note"), set: v => this.set({ max_bpm: v }) }; } }));
    add(P, t("start_on_tap_tempo"), t("start_on_tap_tempo_detail"), prefRow({ label: t("start_on_tap_tempo"), detail: t("start_on_tap_tempo_detail"), on: pr.start_on_tap_tempo, onToggle: on => this.set({ start_on_tap_tempo: on }) }));
    add(P, t("tempo_percentages"), percents, prefRow({ label: t("tempo_percentages"), detail: `${percents} %`, link: () => this.go("percentages") }));
    add(P, t("bpm_in_notification"), t("bpm_in_notification_detail"), prefRow({ label: t("bpm_in_notification"), detail: t("bpm_in_notification_detail"), on: pr.show_bpm_in_notification, onToggle: on => this.set({ show_bpm_in_notification: on }) }));
    add(C, t("keyboard_and_pedals"), t("keyboard_and_pedals_detail"), prefRow({ label: t("keyboard_and_pedals"), detail: t("keyboard_and_pedals_detail"), on: keysOn, onToggle: on => this.set({ bluetooth_pedal_controls: on }), link: () => this.go("keys") }));
    if (midi.supported) add(C, t("midi"), t("midi_detail"), prefRow({ label: t("midi"), detail: pr.midi_control ? t("midi_detail_on") : t("midi_detail"), on: pr.midi_control, onToggle: on => midi.enable(on), link: () => this.go("midi") }));

    const shown = rows.filter(r => matches(`${r.label} ${r.detail ?? ""}`, this.query));
    const groups = [S, V, P, C];
    return html`<label style="margin: 16px 16px 8px; flex-shrink: 0; height: 48px; box-sizing: border-box; border: ${this.query ? "2px solid #6bb7d9" : "1px solid #5a5853"}; border-radius: 24px; display: flex; align-items: center; gap: 10px; padding: 0 16px; color: #9a9a9a">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"></circle><path d="M15.5 15.5L21 21"></path></svg>
        <input type="search" placeholder=${t("search")} aria-label=${t("search_preferences")} .value=${this.query} @input=${(e: Event) => { this.query = (e.target as HTMLInputElement).value; }} @keydown=${(e: KeyboardEvent) => e.stopPropagation()} style="flex: 1; min-width: 0; background: none; border: 0; outline: none; color: #f2f2f2; font: inherit; font-size: 16px">
        ${this.query ? html`<button type="button" aria-label=${t("clear_search")} @click=${() => { this.query = ""; }} style="flex-shrink: 0; width: 36px; height: 36px; margin-right: -10px; padding: 0; background: none; border: 0; color: #cfcfcf"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"></path></svg></button>` : nothing}
      </label>
      <div style="position: relative; flex: 1; min-height: 0; padding-bottom: 16px">
        ${shown.length === 0 ? emptyState("search", t("no_results", { query: this.query }), t("prefs_no_results_text")) : groups.map(g => {
          const inGroup = shown.filter(r => r.group === g);
          return inGroup.length ? html`${groupHeader(g)}${inGroup.map(r => r.row)}` : nothing;
        })}
      </div>`;
  }

  // ---- Sound set (5.2.1) ----

  private soundSet() {
    const pr = store.s.prefs;
    const radio = (id: string, name: string, more?: MySet) => {
      const on = pr.sound_set === id;
      return html`<div style="display: flex; align-items: center">
        <button type="button" role="radio" aria-checked=${String(on)} class="mt-row" @click=${() => { this.set({ sound_set: id }); app.preview(soundSpec({ ...pr, sound_set: id }), "set"); }}
          style="flex: 1; display: flex; align-items: center; gap: 16px; min-height: 56px; padding: 0 20px; background: none; border: 0; color: inherit; font: inherit; text-align: left">
          <span aria-hidden="true" style="width: 20px; height: 20px; box-sizing: border-box; border-radius: 50%; border: 2px solid ${on ? "#6bb7d9" : "#9a9a9a"}; display: flex; align-items: center; justify-content: center">${on ? html`<span style="width: 10px; height: 10px; border-radius: 50%; background: #6bb7d9"></span>` : nothing}</span>
          <span style="font-size: 18px; color: ${on ? "#6bb7d9" : "#f2f2f2"}">${name}</span></button>
        ${more ? moreButton(t("more_options_for", { name }), (e: Event) => { const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); this.menuAt = { id: more.id, x: r.right - 200, y: r.bottom }; }) : nothing}
      </div>`;
    };
    return html`${p(t("sound_set_text"), "margin-top: 8px")}
      ${groupHeader(t("built_in"))}${BUILT_IN_SETS.map(s => radio(s.id, s.name))}
      ${groupHeader(t("my_sets"))}${pr.my_sets.map(s => radio(`set.${s.id}`, s.name, s))}${radio("custom", t("custom"))}
      ${note(pr.my_sets.length ? t("custom_note") : t("my_sets_empty"), "margin-top: 8px")}`;
  }

  private mySetMenu() {
    const m = this.menuAt!;
    const set = store.s.prefs.my_sets.find(s => s.id === m.id);
    if (!set) return nothing;
    const pr = store.s.prefs;
    return rowMenu([
      { text: t("rename"), onClick: () => { this.text = set.name; this.dlg = { kind: "rename", set }; } },
      { text: t("copy_to_custom"), onClick: () => {
        const before: Partial<Prefs> = { sound_set: pr.sound_set, custom_accent_sound: pr.custom_accent_sound, custom_beat_sound: pr.custom_beat_sound, custom_subdivision_sound: pr.custom_subdivision_sound, custom_accent_hz: pr.custom_accent_hz, custom_beat_hz: pr.custom_beat_hz, custom_subdivision_hz: pr.custom_subdivision_hz, custom_accent_length_ms: pr.custom_accent_length_ms, custom_beat_length_ms: pr.custom_beat_length_ms, custom_subdivision_length_ms: pr.custom_subdivision_length_ms };
        this.set({ ...rolesToCustom(set), sound_set: "custom" });
        this.go("customSound");
        app.snack(t("copied_to_custom"), t("undo"), () => this.set(before), set.name);
      } },
      { text: t("delete"), onClick: () => {
        const before = { my_sets: pr.my_sets, sound_set: pr.sound_set };
        this.set({ my_sets: pr.my_sets.filter(s => s.id !== set.id), sound_set: pr.sound_set === `set.${set.id}` ? SET_DEFAULT : pr.sound_set });
        app.snack(t("name_deleted"), t("undo"), () => this.set(before), set.name);
      } },
    ], m, () => { this.menuAt = null; });
  }

  private freeSetName() {
    const names = store.s.prefs.my_sets.map(s => s.name);
    let n = 1;
    while (names.some(x => sameName(x, `Set ${n}`))) n++;
    return `Set ${n}`;
  }

  // ---- Custom sound (5.2.2) ----

  private customSound() {
    const pr = store.s.prefs;
    const roles = [["accent", t("sound_accent")], ["beat", t("sound_beat")], ["subdivision", t("sound_subdivision")]] as const;
    // Each role in its sound colour (Sound colours): the bar in its field, its ▶ and its two sliders.
    const colours = [COLOURS[pr.accent_color].hex, COLOURS[pr.beat_color].hex, COLOURS[pr.subdivision_color].hex];
    return html`${p(t("custom_sound_text"), "margin-top: 8px")}
      ${roles.map(([role, label], i) => {
        const id = pr[`custom_${role}_sound`];
        const name = soundName(pr, id);
        const full = this.lengths[id];
        if (full === undefined && !this.asked.has(id)) {
          this.asked.add(id); // asked once, however often the screen is drawn meanwhile
          app.worker.call<number>("soundLength", id).then(n => { this.lengths = { ...this.lengths, [id]: n }; }).catch(() => this.asked.delete(id));
        }
        const top = Math.max(6, full ?? 100);
        // While a slider is dragged its value is shown, and kept only when let go: nothing is
        // prepared or sounds before (UI-SPEC §4.4).
        const pitchKey = `${role}_pitch`, lengthKey = `${role}_length`;
        // The slider runs over the same notes for every sound, C1 to C9. Its notch marks the sound's
        // base, where it plays as recorded; the knob moves within the playable range (ADR-0066).
        const base = baseOf(pr, id);
        const [lo, hi] = playableRange(base);
        const hzOf = (c: number) => Math.min(Math.max(scaleHz(c), lo), hi);
        const msOf = (v: number) => (v >= top ? 0 : v);
        const hz = pitchKey in this.dragged ? hzOf(this.dragged[pitchKey]) : playRole(pr, { sound: id, hz: pr[`custom_${role}_hz`], length_ms: 0 }).hz;
        const ms = lengthKey in this.dragged ? msOf(this.dragged[lengthKey]) : pr[`custom_${role}_length_ms`];
        const cents = scaleCents(hz);
        const recorded = cents === scaleCents(base) ? ` · ${t("as_recorded")}` : "";
        const lengthValue = ms === 0 || ms >= top ? top : ms;
        const drag = (key: string) => (e: CustomEvent) => { this.dragged = { ...this.dragged, [key]: e.detail }; };
        const letGo = (key: string, patch: Partial<Prefs>) => {
          const { [key]: _, ...rest } = this.dragged;
          this.dragged = rest;
          this.set({ ...patch, sound_set: "custom" });
        };
        return html`<div style="margin: 8px 16px 12px; padding: 14px 16px 6px; border-radius: 16px; background: #33322f; --grid-surface: #33322f">
          <div style="font-size: 16px; color: #bdbdbd; margin-bottom: 8px">${label}</div>
          <div style="display: flex; align-items: center; gap: 12px">
            <button type="button" class="mt-row" @click=${() => { this.dlg = { kind: "sounds", role }; }} style="flex: 1; min-width: 0; display: flex; align-items: center; gap: 12px; height: 56px; box-sizing: border-box; padding: 0 16px 0 12px; border: 1px solid #5a5853; border-radius: 6px; background: none; color: inherit; font: inherit; text-align: left">
              <span aria-hidden="true" style="flex-shrink: 0; width: 4px; height: 22px; border-radius: 2px; background: ${colours[i]}"></span>
              <span style="flex: 1; min-width: 0"><span style="display: block; font-size: 18px">${name.name}</span><span style="display: block; font-size: 13px; color: #9a9a9a">${name.group}</span></span>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#9a9a9a" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6"></path></svg>
            </button>
            <button type="button" aria-label=${t("play_role", { role: label })} @click=${() => app.preview(customSpec(pr), i as 0 | 1 | 2)} style="width: 48px; height: 48px; border-radius: 50%; border: 0; background: #3a3936; color: ${colours[i]}; display: flex; align-items: center; justify-content: center; padding-left: 4px; flex-shrink: 0"><span style="display: flex; transform: scale(0.8)">${playIcon}</span></button>
          </div>
          <div style="margin-top: 12px; display: flex; justify-content: space-between; font-size: 14px"><span style="color: #9a9a9a">${t("pitch")}</span><span style="color: #6bb7d9">${Math.round(hz)} Hz (${noteName(hz)})${recorded}</span></div>
          <div style="display: flex">
            <mt-slider .label=${t("pitch_of", { role: label })} .color=${colours[i]} .min=${0} .max=${SCALE_CENTS} .value=${cents} .notch=${scaleCents(base)} .valuetext=${`${Math.round(hz)} Hz, ${noteName(hz)}${recorded}`}
              @input=${drag(pitchKey)}
              @change=${(e: CustomEvent) => letGo(pitchKey, { [`custom_${role}_hz`]: e.detail === scaleCents(base) ? base : hzOf(e.detail) } as Partial<Prefs>)}></mt-slider>
          </div>
          <div style="display: flex; justify-content: space-between; font-size: 12px; color: #9a9a9a; margin-top: -4px"><span>${pitchText(SCALE_MIN_HZ)}</span><span>${pitchText(SCALE_MAX_HZ)}</span></div>
          <div style="font-size: 12px; color: #9a9a9a; margin-top: 4px">${t("pitch_recorded", { pitch: pitchText(base) })}</div>
          <div style="font-size: 12px; color: #9a9a9a; margin-top: 2px">${t("playable_range", { from: pitchText(lo), to: pitchText(hi) })}</div>
          <div style="margin-top: 12px; display: flex; justify-content: space-between; font-size: 14px"><span style="color: #9a9a9a">${t("length")}</span><span style="color: #6bb7d9">${ms === 0 || (full !== undefined && ms >= full) ? t("length_uncut", { n: full ?? 0 }) : `${ms} ms`}</span></div>
          <div style="display: flex"><mt-slider .label=${t("length_of", { role: label })} .color=${colours[i]} .min=${5} .max=${top} .value=${lengthValue} .valuetext=${ms === 0 ? t("length_uncut", { n: full ?? 0 }) : `${ms} ms`}
            @input=${drag(lengthKey)}
            @change=${(e: CustomEvent) => letGo(lengthKey, { [`custom_${role}_length_ms`]: msOf(e.detail) } as Partial<Prefs>)}></mt-slider></div>
          <div style="display: flex; justify-content: space-between; font-size: 12px; color: #9a9a9a; margin: -4px 0 6px"><span>5 ms</span><span>${t("length_uncut", { n: full ?? 0 })}</span></div>
        </div>`;
      })}`;
  }

  private soundsDialog(role: "accent" | "beat" | "subdivision") {
    const pr = store.s.prefs;
    const chosen = pr[`custom_${role}_sound`];
    const choose = (id: string) => {
      this.set({ [`custom_${role}_sound`]: id, [`custom_${role}_hz`]: baseOf(pr, id), sound_set: "custom" } as Partial<Prefs>);
      const spec = customSpec({ ...pr, [`custom_${role}_sound`]: id } as Prefs);
      app.preview(spec, (["accent", "beat", "subdivision"] as const).indexOf(role) as 0 | 1 | 2);
    };
    const row = (id: string, name: string) => html`<button type="button" class="mt-row" role="option" aria-selected=${String(id === chosen)} @click=${() => choose(id)} style="display: flex; align-items: center; width: 100%; min-height: 48px; padding: 0 20px; background: none; border: 0; font: inherit; font-size: 17px; text-align: left; color: ${id === chosen ? "#6bb7d9" : "#f2f2f2"}"><span style="flex: 1">${name}</span>${id === chosen ? "✓" : ""}</button>`;
    return windowFrame({ heading: t("role_sound", { role: t(`sound_${role}` as "sound_accent") }), onClose: () => { this.dlg = null; }, width: 480, height: "calc(100% - 96px)", style: "z-index: 13" }, html`
      ${p(t("sounds_sheet_text"), "margin-top: 8px")}
      ${groupHeader(t("my_sounds"))}${pr.my_sounds.map(s => row(`user.${s.id}`, s.name))}
      ${linkRow(html`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"></path></svg>`, t("my_sounds"), t("my_sounds_detail"), () => { this.dlg = null; this.go("mySounds"); })}
      ${groupHeader(t("group_metronome"))}${BUILT_IN_SOUNDS.filter(s => s.group === "metronome").map(s => row(s.id, s.name))}
      ${groupHeader(t("group_drum_kit"))}${BUILT_IN_SOUNDS.filter(s => s.group === "drums").map(s => row(s.id, s.name))}`);
  }

  // ---- My sounds (5.2.13) ----

  private mySounds() {
    const pr = store.s.prefs;
    const add = () => this.querySelector<HTMLInputElement>("#msfile")?.click();
    return html`${p(t("my_sounds_text"), "margin-top: 8px")}${p(t("my_sounds_limits"), "color: #9a9a9a; font-size: 14px")}
      <input id="msfile" type="file" accept=".ogg,.oga,audio/ogg" hidden @change=${(e: Event) => { const f = (e.target as HTMLInputElement).files?.[0]; (e.target as HTMLInputElement).value = ""; if (f) this.addSound(f); }}>
      ${this.soundError ? this.inlineError(this.soundError.name, this.soundError.why, t("nothing_added"), () => { this.soundError = null; }) : nothing}
      <div style="flex: 1; padding-bottom: 96px">
        ${pr.my_sounds.length === 0 ? emptyState("presets", t("no_sounds"), t("no_sounds_text"), undefined, "padding: 24px") : pr.my_sounds.map(s => html`<div style="display: flex; align-items: center; gap: 8px; min-height: 64px; padding: 0 8px 0 20px">
          <div style="flex: 1; min-width: 0"><div style="font-size: 18px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap">${s.name}</div><div style="font-size: 14px; color: #9a9a9a">${s.length_ms} ms · ${t("pitch_recorded", { pitch: pitchText(s.base_hz) })}</div></div>
          ${iconButton({ label: t("play_name", { name: s.name }), icon: playIcon, onClick: () => { const r = playRole(pr, { sound: `user.${s.id}`, hz: s.base_hz, length_ms: 0 }); app.preview({ accent: r, beat: r, subdivision: r }, 1); }, style: "color: #f2f2f2" })}
          ${iconButton({ label: t("set_pitch_name", { name: s.name }), icon: html`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 8h16M4 16h16"></path><circle cx="9" cy="8" r="2.2"></circle><circle cx="15" cy="16" r="2.2"></circle></svg>`, onClick: () => { this.dlg = { kind: "soundPitch", id: s.id, cents: scaleCents(s.base_hz) }; } })}
          ${iconButton({ label: t("delete_name", { name: s.name }), icon: html`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v6M14 11v6"></path></svg>`, onClick: () => this.deleteSound(s.id) })}
        </div>`)}
      </div>
      <button type="button" aria-label=${t("add_sound")} @click=${add} style="position: sticky; bottom: 24px; align-self: flex-end; margin: -80px 24px 24px 0; width: 56px; height: 56px; padding: 0; border: 0; border-radius: 16px; background: #6bb7d9; color: #1c1b1a; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 10px rgba(0,0,0,.4); z-index: 3"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"></path></svg></button>`;
  }

  private async addSound(file: File) {
    this.soundError = null;
    if (file.size > 1024 * 1024) { this.soundError = { name: file.name, why: t("sound_too_big") }; return; }
    const r = await app.worker.call<{ id: string; length_ms: number; detected_hz: number; flatness: number } | { error: string }>("addSound", new Uint8Array(await file.arrayBuffer()));
    if ("error" in r) { this.soundError = { name: file.name, why: t(`sound_${r.error}` as "sound_not_ogg") }; return; }
    const pr = store.s.prefs;
    const name = freeName(file.name.replace(/\.[^.]+$/, "") || "Sound", pr.my_sounds.map(s => s.name));
    this.set({ my_sounds: [...pr.my_sounds, { id: r.id, name, length_ms: r.length_ms, base_hz: importedBase(r.detected_hz, r.flatness) }] });
    app.keepData();
  }

  /** Delete, with Undo: a role that used it goes back to its default, in Custom and in My sets. */
  private deleteSound(id: string) {
    const pr = store.s.prefs;
    const uid = `user.${id}`;
    const before: Partial<Prefs> = { my_sounds: pr.my_sounds, my_sets: pr.my_sets, custom_accent_sound: pr.custom_accent_sound, custom_beat_sound: pr.custom_beat_sound, custom_subdivision_sound: pr.custom_subdivision_sound };
    const fix = (s: string) => (s === uid ? ROLE_DEFAULT : s);
    const name = pr.my_sounds.find(s => s.id === id)?.name;
    this.set({
      my_sounds: pr.my_sounds.filter(s => s.id !== id),
      custom_accent_sound: fix(pr.custom_accent_sound), custom_beat_sound: fix(pr.custom_beat_sound), custom_subdivision_sound: fix(pr.custom_subdivision_sound),
      my_sets: pr.my_sets.map(s => ({ ...s, accent: { ...s.accent, sound: fix(s.accent.sound) }, beat: { ...s.beat, sound: fix(s.beat.sound) }, subdivision: { ...s.subdivision, sound: fix(s.subdivision.sound) } })),
    });
    let undone = false;
    app.snack(t("name_deleted"), t("undo"), () => { undone = true; this.set(before); }, name);
    // The file stays while Undo is offered, then goes.
    setTimeout(() => { if (!undone && !store.s.prefs.my_sounds.some(s => s.id === id)) app.worker.call("deleteSoundFile", id).catch(() => {}); }, 7000);
  }

  // ---- Audio latency (5.2.3) ----

  private latency() {
    const pr = store.s.prefs;
    const playing = store.s.transport !== "idle";
    return html`<div style="padding: 16px 20px 8px">
        <div style="font-size: 15px; color: #9a9a9a">${t("one_value_every_output")}</div>
        <div style="margin: 8px 0 4px; font-size: 40px; color: #6bb7d9; font-variant-numeric: tabular-nums">${pr.latency_offset_web_ms > 0 ? "+" : ""}${pr.latency_offset_web_ms} ms</div>
        <div style="display: flex; align-items: center; gap: 16px">
          <mt-slider .label=${t("latency_offset")} .min=${-200} .max=${500} .step=${5} .value=${pr.latency_offset_web_ms} .valuetext=${`${pr.latency_offset_web_ms} ms`}
            @input=${(e: CustomEvent) => this.set({ latency_offset_web_ms: e.detail })} @change=${(e: CustomEvent) => this.set({ latency_offset_web_ms: e.detail })}></mt-slider>
          <button type="button" aria-label=${playing ? t("stop") : t("play")} @click=${() => app.playStop()} style="width: 66px; height: 66px; border-radius: 14px; background: #ff5722; border: 0; color: #fff; display: flex; align-items: center; justify-content: center; flex-shrink: 0">${playing ? html`<svg width="22" height="22" viewBox="0 0 22 22" fill="currentColor" aria-hidden="true"><rect width="22" height="22" rx="2"></rect></svg>` : playIcon}</button>
        </div>
        <div style="display: flex; justify-content: space-between; font-size: 12px; color: #9a9a9a; margin-top: -2px; padding-right: 82px"><span>−200 ms</span><span>+500 ms</span></div>
      </div>
      <div style="margin: 8px 16px; padding: 20px 0; border-radius: 16px; background: #33322f"><mt-beat-lights .pattern=${app.pattern()} follow picture lightsStyle="margin: 0"></mt-beat-lights></div>
      ${p(t("latency_text_a"))}${p(t("latency_text_b"), "color: #9a9a9a; font-size: 14px")}`;
  }

  // ---- Sound colours (5.2.4) ----

  private colours() {
    const pr = store.s.prefs;
    const row = (key: "accent_color" | "beat_color" | "subdivision_color", label: string) => html`<button type="button" class="mt-row" @click=${() => { this.dlg = { kind: "palette", role: key }; }} aria-label="${label}, ${COLOURS[pr[key]].name}"
      style="display: flex; align-items: center; gap: 12px; width: 100%; min-height: 60px; padding: 8px 20px; background: none; border: 0; color: inherit; font: inherit; text-align: left">
      <span style="flex: 1; font-size: 18px">${label}</span><span style="font-size: 15px; color: #bdbdbd">${COLOURS[pr[key]].name}</span>${swatch(COLOURS[pr[key]].hex)}</button>`;
    return html`${p(t("sound_colours_text"), "margin-top: 8px")}
      ${row("accent_color", t("sound_accent"))}${row("beat_color", t("sound_beat"))}${row("subdivision_color", t("sound_subdivision"))}
      <div style="margin: 12px 16px; padding: 16px 0 4px; border-radius: 16px; background: #33322f">
        <mt-beat-lights .pattern=${[[1], [2], [2], [2]]} picture lightsStyle="margin: 0 0 16px"></mt-beat-lights>
        <mt-mini-grid .pattern=${[[1, 4], [2, 4], [2, 4], [2, 4]]} picture gridStyle="margin: 0 auto 16px"></mt-mini-grid>
      </div>`;
  }

  // ---- Tempo percentages (5.2.5) ----

  private percentages() {
    const pr = store.s.prefs;
    const values = pr.tempo_percent_values;
    const check = (i: number) => (v: number) => v === 100 ? t("percent_not_100") : values.some((x, j) => j !== i && x === v) ? t("percent_repeated") : null;
    return html`${p(t("percentages_text"), "margin-top: 8px")}
      <div @reject=${(e: CustomEvent) => { this.percentError = e.detail ?? t("percent_range"); }}>
      ${values.map((v, i) => html`<div>${fieldRow({ label: t("button_n", { n: i + 1 }), value: v, min: 10, max: 200, check: check(i), onValue: nv => { this.percentError = null; const next = [...values]; next[i] = nv; this.set({ tempo_percent_values: next }); if (store.s.state.tempoPercent === v) app.setPercent(nv); } })}</div>`)}
      </div>
      ${prefRow({ label: t("full_tempo"), detail: t("always_there"), value: "100 %" })}
      ${this.percentError ? note(this.percentError, "color: #e57373") : nothing}`;
  }

  // ---- Keyboard and pedals (5.2.6) ----

  private keys() {
    const pr = store.s.prefs;
    const map = pr.key_mapping;
    const where: Partial<Record<Action, string>> = { PREVIOUS_ITEM: t("live_mode"), NEXT_ITEM: t("live_mode"), TEMPO_DOWN_5: t("outside_live"), TEMPO_DOWN_1: t("outside_live"), TEMPO_UP_1: t("outside_live"), TEMPO_UP_5: t("outside_live"), TAP_TEMPO: t("outside_live") };
    const order: Action[] = ["PLAY_STOP", "PREVIOUS_ITEM", "NEXT_ITEM", "TEMPO_DOWN_5", "TEMPO_DOWN_1", "TEMPO_UP_1", "TEMPO_UP_5", "TAP_TEMPO", "MUTE"];
    const remove = (a: Action, k: KeyInput) => this.set({ key_mapping: { ...map, [a]: (map[a] ?? []).filter(x => keyId(x) !== keyId(k)) } });
    return html`${pr.bluetooth_pedal_controls ? nothing : note(t("keys_off_note"), "margin-top: 12px")}
      ${order.map(a => inputRow(actionName(a), where[a], (map[a] ?? []).map(k => ({ text: keyLabel(k), remove: () => remove(a, k) })), t("add_key"), () => { this.dlg = { kind: "listen", action: a }; this.moved = null; listen(e => this.assignKey(a, e)); }))}
      ${this.moved ? note(this.moved, "color: #6bb7d9") : nothing}`;
  }

  private assignKey(action: Action, e: KeyboardEvent) {
    if (["ShiftLeft", "ShiftRight", "ControlLeft", "ControlRight", "AltLeft", "AltRight", "MetaLeft", "MetaRight"].includes(e.code)) return;
    if (e.code === "Escape") { listen(null); this.dlg = null; return; }
    if (e.code === "Tab") return; // the browser keeps it: it moves the focus
    listen(null);
    this.dlg = null;
    const input: KeyInput = e.shiftKey ? { key: e.code, shift: true } : e.code;
    const map = { ...store.s.prefs.key_mapping };
    let from: Action | null = null;
    for (const a of ACTIONS) {
      const list = map[a] ?? [];
      if (list.some(k => keyId(k) === keyId(input))) { if (a === action) return; from = a; map[a] = list.filter(k => keyId(k) !== keyId(input)); }
    }
    map[action] = [...(map[action] ?? []), input];
    this.set({ key_mapping: map });
    this.moved = from ? t("key_moved", { key: keyLabel(input), from: actionName(from) }) : null;
  }

  // ---- MIDI (5.2.7) ----

  private midi() {
    const pr = store.s.prefs;
    const off = !pr.midi_control;
    const order: Action[] = ["PLAY_STOP", "PREVIOUS_ITEM", "NEXT_ITEM", "TEMPO_DOWN_5", "TEMPO_DOWN_1", "TEMPO_UP_1", "TEMPO_UP_5", "TAP_TEMPO", "MUTE"];
    const map = pr.midi_mapping;
    const label = (m: { type: string; number: number }) => `${m.type === "NOTE" ? t("midi_note") : "CC"} ${m.number}`;
    return html`<button type="button" role="switch" aria-checked=${String(!off)} @click=${() => midi.enable(off)} style="flex-shrink: 0; display: flex; align-items: center; margin: 12px 16px 8px; padding: 16px 20px; border-radius: 24px; border: 0; color: inherit; font: inherit; text-align: left; background: ${off ? "#3a3936" : "#3d4a52"}"><span style="flex: 1; font-size: 18px">${t("use_midi")}</span>${html`<span aria-hidden="true" style="flex-shrink:0;width:40px;height:22px;border-radius:11px;background:${off ? "#4a4845" : "#6bb7d9"};position:relative"><span style="position:absolute;top:3px;${off ? "left" : "right"}:3px;width:16px;height:16px;border-radius:50%;background:${off ? "#bdbdbd" : "#1c1b1a"}"></span></span>`}</button>
      ${off ? note(t("midi_off_text")) : nothing}
      <div style=${off ? "opacity: 0.4; pointer-events: none" : ""} ?inert=${off}>
        ${prefRow({ label: t("midi_channel"), value: pr.midi_channel ? String(pr.midi_channel) : t("midi_all"), onClick: () => { this.dlg = { kind: "choice", title: t("midi_channel"), selected: String(pr.midi_channel), options: [{ value: "0", text: t("midi_all") }, ...Array.from({ length: 16 }, (_, i) => ({ value: String(i + 1), text: String(i + 1) }))], set: v => this.set({ midi_channel: Number(v) }) }; } })}
        ${groupHeader(t("midi_devices"))}
        ${midi.devices().length ? midi.devices().map(d => prefRow({ label: d })) : note(t("midi_no_devices"))}
        ${groupHeader(t("midi_actions"))}
        ${order.map(a => inputRow(actionName(a), undefined, (map[a] ?? []).map(m => ({ text: label(m), remove: () => this.set({ midi_mapping: { ...map, [a]: (map[a] ?? []).filter(x => !(x.type === m.type && x.number === m.number)) } }) })), midi.learning === a ? t("listening") : t("learn"), () => midi.learn(a)))}
      </div>`;
  }

  // ---- Dialogs ----

  private dialogView() {
    const d = this.dlg;
    if (!d) return nothing;
    const cancel = () => { this.dlg = null; listen(null); };
    switch (d.kind) {
      case "choice":
        return dialog({ heading: d.title, onCancel: cancel, buttons: [{ text: t("cancel"), onClick: cancel }] }, html`<div role="radiogroup" style="max-height: 340px; overflow-y: auto; margin: 0 -24px">
          ${d.options.map(o => html`<button type="button" role="radio" aria-checked=${String(o.value === d.selected)} class="mt-row" @click=${() => { d.set(o.value); cancel(); }} style="display: flex; align-items: center; gap: 16px; width: 100%; min-height: 48px; padding: 0 24px; background: none; border: 0; color: ${o.value === d.selected ? "#6bb7d9" : "#f2f2f2"}; font: inherit; font-size: 17px; text-align: left">
            <span aria-hidden="true" style="width: 20px; height: 20px; box-sizing: border-box; border-radius: 50%; border: 2px solid ${o.value === d.selected ? "#6bb7d9" : "#9a9a9a"}; display: flex; align-items: center; justify-content: center">${o.value === d.selected ? html`<span style="width: 10px; height: 10px; border-radius: 50%; background: #6bb7d9"></span>` : nothing}</span>${o.text}</button>`)}
        </div>${d.note ? html`<div style="margin-top: 12px; font-size: 14px; color: #9a9a9a">${d.note}</div>` : nothing}`);
      case "slider": {
        const shown = d.maxLabel && d.value >= d.max ? d.maxLabel : String(d.value);
        return dialog({ heading: d.title, onCancel: cancel, buttons: [{ text: t("done"), primary: true, onClick: cancel }] }, html`
          <div style="text-align: center; font-size: 36px; color: #6bb7d9">${shown}</div>
          <div style="display: flex"><mt-slider .label=${d.title} .min=${d.min} .max=${d.max} .step=${d.step} .value=${d.value} .valuetext=${shown}
            @input=${(e: CustomEvent) => { this.dlg = { ...d, value: e.detail }; d.set(e.detail); }} @change=${(e: CustomEvent) => { this.dlg = { ...d, value: e.detail }; d.set(e.detail); }}></mt-slider></div>
          <div style="display: flex; justify-content: space-between; font-size: 13px; color: #9a9a9a"><span>${d.min}</span><span>${d.maxLabel ?? d.max}</span></div>
          ${d.note ? html`<div style="margin-top: 12px; font-size: 14px; color: #9a9a9a">${d.note}</div>` : nothing}`);
      }
      case "number": {
        const ok = /^\d{1,3}$/.test(this.text) ? Number(this.text) : null;
        if (this.text === "" && ok === null && d.value !== undefined) { /* keeps the old value until a valid one */ }
        return dialog({ heading: d.title, onCancel: cancel, buttons: [{ text: t("cancel"), onClick: cancel }, { text: t("ok"), primary: true, disabled: ok === null, onClick: () => { if (ok !== null) d.set(ok); cancel(); } }] }, html`
          ${textField({ label: t("bars"), value: this.text || String(d.value), surface: "#2f2e2c", style: "margin: 8px 0 0", error: this.text && ok === null ? t("number_invalid") : null, helper: t("zero_means_never"), onInput: v => { this.text = v.trim(); }, onEnter: () => { if (ok !== null) { d.set(ok); cancel(); } } })}`);
      }
      case "flash":
        return dialog({ heading: t("flash_warning_title"), icon: "warning", width: 400, onCancel: cancel, buttons: [{ text: t("cancel"), onClick: cancel }, { text: t("turn_on"), primary: true, onClick: () => { this.set({ flash_screen: true }); cancel(); } }] }, html`<p style="margin: 0">${t("flash_warning_text")}</p><p style="margin: 12px 0 0">${t("flash_warning_text_2")}</p>`);
      case "palette": {
        const pr = store.s.prefs;
        return dialog({ heading: t(d.role === "accent_color" ? "sound_accent" : d.role === "beat_color" ? "sound_beat" : "sound_subdivision"), onCancel: cancel, buttons: [{ text: t("cancel"), onClick: cancel }] }, html`<div role="radiogroup" style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px 4px">
          ${COLOUR_ORDER.map(c => { const on = pr[d.role] === c; return html`<button type="button" role="radio" aria-checked=${String(on)} aria-label=${COLOURS[c].name} @click=${() => { this.set({ [d.role]: c } as Partial<Prefs>); cancel(); }} style="display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 4px; background: none; border: 0; color: #cfcfcf; font: inherit; font-size: 13px">
            <span style="position: relative; display: flex">${swatch(COLOURS[c].hex, 44, on ? "box-shadow: 0 0 0 3px #f2f2f2" : "")}${on ? html`<svg width="20" height="20" viewBox="0 0 16 16" fill="none" stroke="#1c1b1a" stroke-width="2.2" style="position: absolute; left: 12px; top: 12px"><path d="M3 8.5l3.2 3.2L13 4.8"></path></svg>` : nothing}</span>${COLOURS[c].name}</button>`; })}
        </div>`);
      }
      case "rename": case "saveSet": {
        const n = this.text.trim();
        const others = store.s.prefs.my_sets.filter(s => d.kind === "saveSet" || s.id !== d.set.id).map(s => s.name);
        const error = !n ? t("name_empty") : others.some(o => sameName(o, n)) ? t("name_taken_set") : null;
        const done = () => {
          if (error) return;
          const pr = store.s.prefs;
          if (d.kind === "rename") this.set({ my_sets: pr.my_sets.map(s => (s.id === d.set.id ? { ...s, name: n } : s)) });
          else {
            const set: MySet = { id: uuid(), name: n, ...customToRoles(pr) };
            this.set({ my_sets: [...pr.my_sets, set], sound_set: `set.${set.id}` });
            app.snack(t("set_saved"), undefined, undefined, n);
          }
          cancel();
        };
        return dialog({ heading: d.kind === "rename" ? t("rename_set") : t("save_as_set"), width: 400, onCancel: cancel, buttons: [{ text: t("cancel"), onClick: cancel }, { text: d.kind === "rename" ? t("rename") : t("save"), primary: true, disabled: !!error, onClick: done }] },
          textField({ label: t("name"), value: this.text, surface: "#2f2e2c", style: "margin: 8px 0 0", error: this.text ? error : null, helper: d.kind === "saveSet" ? t("save_set_helper") : undefined, onInput: v => { this.text = v; }, onEnter: done }));
      }
      case "soundPitch": {
        const hz = scaleHz(d.cents);
        const shown = pitchText(hz);
        const save = () => {
          this.set({ my_sounds: store.s.prefs.my_sounds.map(s => (s.id === d.id ? { ...s, base_hz: Math.round(hz * 100) / 100 } : s)) });
          cancel();
        };
        return dialog({ heading: t("recorded_pitch"), width: 400, onCancel: cancel, buttons: [{ text: t("cancel"), onClick: cancel }, { text: t("save"), primary: true, onClick: save }] }, html`
          <p style="margin: 8px 0 0; font-size: 14px; color: #9a9a9a">${t("recorded_pitch_text")}</p>
          <div style="text-align: center; font-size: 28px; color: #6bb7d9; margin-top: 12px">${shown}</div>
          <div style="display: flex"><mt-slider .label=${t("recorded_pitch")} .min=${0} .max=${SCALE_CENTS} .step=${1} .value=${d.cents} .valuetext=${shown}
            @input=${(e: CustomEvent) => { this.dlg = { ...d, cents: e.detail }; }} @change=${(e: CustomEvent) => { this.dlg = { ...d, cents: e.detail }; }}></mt-slider></div>
          <div style="display: flex; justify-content: space-between; font-size: 12px; color: #9a9a9a"><span>${pitchText(SCALE_MIN_HZ)}</span><span>${pitchText(SCALE_MAX_HZ)}</span></div>`);
      }
      case "listen":
        return dialog({ heading: t("press_a_key"), onCancel: cancel, buttons: [{ text: t("cancel"), onClick: cancel }] }, html`<p style="margin: 0">${pressKeyText(actionName(d.action))}</p>`);
      case "importing":
        return dialog({ heading: t("importing"), onCancel: () => {}, buttons: [] }, html`<div style="overflow-wrap: anywhere">${d.name}</div><div style="position: relative; height: 4px; margin-top: 16px; border-radius: 2px; background: #45433f; overflow: hidden"><div class="mt-anim" style="position: absolute; left: 0; width: 30%; height: 4px; background: #6bb7d9; animation: mtslide 1.2s linear infinite"></div></div><style>@keyframes mtslide{from{left:-30%}to{left:100%}}</style>`);
      case "duplicates":
        return dialog({ heading: t("already_in_library"), width: 400, onCancel: cancel, buttons: [{ text: t("cancel"), onClick: cancel }, { text: t("import_label"), primary: true, onClick: () => this.runImport(d.bytes, this.text === "merge" ? "merge" : "copies", d.name) }] }, html`
          <p style="margin: 0 0 12px">${t("duplicates_text", { presets: t("n_presets", { n: d.presets }), setlists: t("n_setlists", { n: d.setlists }) })}</p>
          ${segmented({ label: t("already_in_library"), options: [{ value: "copies", text: t("add_copies") }, { value: "merge", text: t("merge") }], selected: this.text === "merge" ? "merge" : "copies", onChange: v => { this.text = v; } })}
          <div style="margin-top: 10px; font-size: 14px; color: #9a9a9a">${this.text === "merge" ? t("merge_text") : t("add_copies_text")}</div>`);
      case "result":
        return dialog({ heading: t("import_done"), width: 400, onCancel: cancel, buttons: [{ text: t("close"), onClick: cancel }, { text: t("show_in_library"), primary: true, onClick: () => { cancel(); app.setTab("library"); } }] }, html`
          <p style="margin: 0">${t("imported_n", { presets: t("n_presets", { n: d.presets }), setlists: t("n_setlists", { n: d.setlists }) })}</p>
          ${d.adjusted ? html`<p style="margin: 8px 0 0">${t("values_adjusted", { n: d.adjusted })}</p>` : nothing}
          ${d.renamed ? html`<p style="margin: 8px 0 0">${t("names_renamed", { n: d.renamed })}</p>` : nothing}
          ${d.newer ? html`<p style="margin: 8px 0 0">${t("newer_version")}</p>` : nothing}`);
      case "sounds": return this.soundsDialog(d.role);
      case "privacy":
        return dialog({ heading: t("privacy_policy"), width: 440, onCancel: cancel, buttons: [{ text: t("close"), primary: true, onClick: cancel }] }, html`<p style="margin: 0">${t("privacy_text")}</p>`);
    }
  }
}

/** 0.8.7 Input row: an action, when it applies, its inputs as chips with ×, and a button that adds one. */
function inputRow(action: string, detail: string | undefined, inputs: { text: string; remove: () => void }[], button: string, onAdd: () => void) {
  return html`<div style="padding: 10px 20px; border-bottom: 1px solid #3a3936">
    <div style="display: flex; align-items: baseline; gap: 8px"><span style="font-size: 18px">${action}</span>${detail ? html`<span style="font-size: 14px; color: #9a9a9a">${detail}</span>` : nothing}</div>
    <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 8px">
      ${inputs.map(i => html`<span style="display: inline-flex; align-items: center; gap: 4px; height: 36px; padding: 0 4px 0 12px; border-radius: 18px; background: #3a3936; font-size: 15px">${i.text}<button type="button" aria-label=${t("remove_name", { name: i.text })} @click=${i.remove} style="width: 28px; height: 28px; padding: 0; border: 0; border-radius: 50%; background: none; color: #bdbdbd; display: flex; align-items: center; justify-content: center"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"></path></svg></button></span>`)}
      <button type="button" @click=${onAdd} style="height: 36px; padding: 0 14px; border: 1px solid #5a5853; border-radius: 18px; background: none; color: #6bb7d9; font-size: 15px">${button}</button>
    </div>
  </div>`;
}

function rolesToCustom(s: MySet): Partial<Prefs> {
  return {
    custom_accent_sound: s.accent.sound, custom_accent_hz: s.accent.hz, custom_accent_length_ms: s.accent.length_ms,
    custom_beat_sound: s.beat.sound, custom_beat_hz: s.beat.hz, custom_beat_length_ms: s.beat.length_ms,
    custom_subdivision_sound: s.subdivision.sound, custom_subdivision_hz: s.subdivision.hz, custom_subdivision_length_ms: s.subdivision.length_ms,
  };
}

function customToRoles(pr: Prefs): Pick<MySet, "accent" | "beat" | "subdivision"> {
  const c: SoundSpec = customSpec(pr);
  // A saved set keeps the three roles only: the base of each sound is read from its sound (ADR-0061).
  const plain = (r: { sound: string; hz: number; length_ms: number }) => ({ sound: r.sound, hz: r.hz, length_ms: r.length_ms });
  return { accent: plain(c.accent), beat: plain(c.beat), subdivision: plain(c.subdivision) };
}

declare global {
  interface HTMLElementTagNameMap { "mt-menu": MtMenu }
}

/** "Press the key or pedal button for Next item.": the action in white, as the mock (5.2.6.1). */
function pressKeyText(action: string) {
  const [before, after = ""] = t("press_a_key_text", { action: "\u0001" }).split("\u0001");
  return html`${before}<span style="color: #f2f2f2">${action}</span>${after}`;
}
