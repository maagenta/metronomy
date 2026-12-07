// Library (views web 4.1, 4.2 and their states): Presets and Setlists as two tabs at the top of a
// column 880 px wide; from 720 px wide the Setlists tab shows the chosen setlist beside the list
// (ADR-0054). A click loads a preset or chooses a setlist; ⋮ or a right-click opens a row's menu;
// Ctrl-click (⌘ on a Mac) or Shift-click selects rows, as a long press does by touch (UI-SPEC §5,
// views.md §15).

import { customElement, state } from "lit/decorators.js";
import { uuid, type Preset, type Setlist } from "../../shared/model.js";
import { tryParse } from "../../shared/pattern.js";
import { freeName } from "../../shared/validate.js";
import { t } from "../../strings.js";
import { app } from "../app.js";
import type { PresetUndo, SetlistUndo } from "../../worker/db.js";
import { plural, presetSummary, short } from "../format.js";
import { store } from "../store.js";
import { checkboxMark, html, iconButton, moreButton, MtStoreElement, nothing, type TemplateResult } from "./base.js";
import { dialog } from "./frame.js";
import "./editors.js";

const presetIcons = {
  pattern: html`<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="3" y="4" width="5" height="4"></rect><rect x="10" y="4" width="5" height="4"></rect><rect x="17" y="4" width="4" height="4" fill="none" stroke="currentColor"></rect><rect x="3" y="10" width="5" height="4" fill="none" stroke="currentColor"></rect><rect x="10" y="10" width="5" height="4"></rect><rect x="17" y="10" width="4" height="4"></rect><rect x="3" y="16" width="5" height="4"></rect><rect x="10" y="16" width="5" height="4" fill="none" stroke="currentColor"></rect><rect x="17" y="16" width="4" height="4"></rect></svg>`,
  metronome: html`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M9 3h6l4 18H5z"></path><path d="M12 16l5-11"></path></svg>`,
};
const emptyIcons = {
  presets: html`<svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" aria-hidden="true"><path d="M9 3h6l4 18H5z"></path><path d="M12 16l5-11"></path><path d="M7.2 15h9.6"></path></svg>`,
  setlists: html`<svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h13M3 11h13M3 16h7"></path><path d="M19 17.5V7l3-1"></path><circle cx="16.5" cy="17.5" r="2.5"></circle></svg>`,
  search: html`<svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"></circle><path d="M15.5 15.5L21 21"></path><path d="M8 8.5l5 4M13 8.5l-5 4"></path></svg>`,
};
const selIcons = {
  close: html`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"></path></svg>`,
  all: html`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"></rect><path d="M7.5 12.5l3 3 6-7"></path></svg>`,
  trash: html`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v6M14 11v6"></path></svg>`,
};

/** Matches the words typed, ignoring case and accents. */
export const matches = (text: string, query: string) => {
  const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase();
  const words = fold(query).split(/\s+/).filter(Boolean);
  const hay = fold(text);
  return words.every(w => hay.includes(w));
};

/** 0.5.10 Empty state. */
export function emptyState(icon: keyof typeof emptyIcons, heading: string, text: string, action?: { text: string; onClick: () => void }, style = "") {
  return html`<div style="display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; padding: 40px; box-sizing: border-box; text-align: center; flex: 1; ${style}">
    <div style="width: 112px; height: 112px; border-radius: 50%; background: #33322f; color: #8a8883; display: flex; align-items: center; justify-content: center; margin-bottom: 8px">${emptyIcons[icon]}</div>
    <div style="font-size: 20px; font-weight: 500; color: #f2f2f2">${heading}</div>
    <div style="font-size: 15px; line-height: 1.45; color: #9a9a9a">${text}</div>
    ${action ? html`<button type="button" @click=${action.onClick} style="margin-top: 12px; height: 48px; padding: 0 28px; border: 0; border-radius: 24px; background: #6bb7d9; color: #1c1b1a; font-size: 16px; font-weight: 500">${action.text}</button>` : nothing}
  </div>`;
}

/** 0.5.8 Item row: a row of a setlist. */
export function itemRow(o: { position: number; name: string; bpm: number; current?: boolean; queued?: boolean; onClick?: () => void; handle?: unknown; style?: string }) {
  const marker = o.current ? html`<svg width="14" height="14" viewBox="0 0 24 24" fill="#6bb7d9" aria-hidden="true"><path d="M6 3.5v17L21 12z"></path></svg>` : nothing;
  const inner = html`${o.handle ? nothing : html`<span style="width: 14px; flex-shrink: 0; display: flex">${marker}</span>`}
    <span style="width: 24px; flex-shrink: 0; text-align: center; font-size: 16px; color: ${o.current ? "#a4a4a4" : "#9a9a9a"}; font-variant-numeric: tabular-nums; border-radius: 6px${o.queued ? "; box-shadow: 0 0 0 2px #6bb7d9" : ""}">${o.position}</span>
    <span style="flex: 1; min-width: 0; font-size: 20px; color: #f2f2f2; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${o.name}</span>
    <span style="flex-shrink: 0; font-size: 16px; color: #bdbdbd; font-variant-numeric: tabular-nums">${o.bpm}</span>${o.handle ?? nothing}`;
  const style = `display: flex; align-items: center; gap: 10px; min-height: 56px; padding: 8px 20px; box-sizing: border-box; width: 100%; ${o.current ? "background: #3a3a38;" : ""} ${o.style ?? ""}`;
  return o.onClick
    ? html`<button type="button" class="mt-row" aria-current=${o.current ? "true" : nothing} @click=${o.onClick} style="${style}; border: 0; color: inherit; font: inherit; text-align: left; background-color: ${o.current ? "#3a3a38" : "transparent"}">${inner}</button>`
    : html`<div aria-current=${o.current ? "true" : nothing} style=${style}>${inner}</div>`;
}

export function rowMenu(items: { text: string; onClick: () => void }[], at: { x: number; y: number }, onClose: () => void): TemplateResult {
  const left = Math.min(at.x, innerWidth - 220);
  const top = Math.min(at.y, innerHeight - items.length * 48 - 24);
  return html`<div @click=${onClose} @contextmenu=${(e: Event) => { e.preventDefault(); onClose(); }} style="position: fixed; inset: 0; z-index: 30"></div>
    <div role="menu" style="position: fixed; left: ${left}px; top: ${top}px; z-index: 31; min-width: 200px; padding: 8px 0; border-radius: 6px; background: #3a3936; box-shadow: 0 6px 16px rgba(0,0,0,.5)">
      ${items.map(i => html`<button type="button" role="menuitem" class="mt-row" @click=${() => { onClose(); i.onClick(); }} style="display: block; width: 100%; height: 48px; padding: 0 20px; background: none; border: 0; text-align: left; font-size: 16px; color: #f2f2f2">${i.text}</button>`)}
    </div>`;
}

/** Copies a preset or a setlist, right under the original, with " (2)" (UI-SPEC §5). */
export async function copyPreset(p: Preset) {
  const copy = { ...structuredClone(p), id: uuid(), name: freeName(p.name, app.s.library.presets.map(x => x.name)) };
  await app.libraryCall("savePreset", copy, p.id);
}
export async function copySetlist(s: Setlist) {
  const copy = { ...structuredClone(s), id: uuid(), name: freeName(s.name, app.s.library.setlists.map(x => x.name)) };
  await app.libraryCall("saveSetlist", copy, s.id);
}

/** Deletes presets at once with Undo; if setlists use them, asks first, once (ADR-0033). */
export async function deletePresets(ids: string[], confirm: (heading: string, body: TemplateResult) => Promise<boolean>) {
  const lib = app.s.library;
  const inUse = ids.map(id => ({ p: lib.presets.find(x => x.id === id)!, lists: lib.setlists.filter(s => s.presetIds.includes(id)) })).filter(x => x.p && x.lists.length);
  if (inUse.length) {
    const b = (s: string) => html`<b style="color: #f2f2f2; font-weight: 500">${s}</b>`;
    const names = (lists: Setlist[]) => lists.map(s => s.name);
    const join = (list: string[]) => list.length <= 1 ? list.map(b) : [...list.slice(0, -1).map((n, i) => html`${i ? ", " : ""}${b(n)}`), html` ${t("and")} `, b(list[list.length - 1])];
    const heading = inUse.length === 1 && ids.length === 1
      ? t("preset_in_setlists", { name: inUse[0].p.name, setlists: t("n_setlists", { n: inUse[0].lists.length }) })
      : t("presets_in_setlists", { n: inUse.length });
    const body = inUse.length === 1 && ids.length === 1
      ? html`${t("delete_takes_out")} ${join(names(inUse[0].lists))}.`
      : html`${t("delete_takes_them_out")}${inUse.map(x => html`<div style="margin-top: 8px">${b(x.p.name)}: ${names(x.lists).join(", ")}</div>`)}`;
    if (!(await confirm(heading, body))) return false;
  }
  const one = ids.length === 1 ? lib.presets.find(p => p.id === ids[0])?.name : undefined;
  const r = await app.libraryCall<{ undo: PresetUndo }>("deletePresets", ids);
  app.snack(one ? t("name_deleted") : t("n_deleted", { n: ids.length }), t("undo"), () => { app.libraryCall("restorePresets", r.undo); }, one);
  return true;
}

export async function deleteSetlists(ids: string[]) {
  const one = ids.length === 1 ? app.s.library.setlists.find(s => s.id === ids[0])?.name : undefined;
  const r = await app.libraryCall<{ undo: SetlistUndo }>("deleteSetlists", ids);
  if (ids.includes(store.s.ui.chosenSetlist ?? "")) store.ui({ chosenSetlist: null });
  app.snack(one ? t("name_deleted") : t("n_deleted", { n: ids.length }), t("undo"), () => { app.libraryCall("restoreSetlists", r.undo); }, one);
}

@customElement("mt-library")
export class MtLibrary extends MtStoreElement {
  @state() private selecting: Set<string> | null = null;
  @state() private menu: { id: string; x: number; y: number } | null = null;
  @state() private ask: { heading: string; body: TemplateResult; resolve: (ok: boolean) => void } | null = null;
  @state() private wide = matchMedia("(min-width: 720px)").matches;
  private press = 0;

  override connectedCallback() {
    super.connectedCallback();
    matchMedia("(min-width: 720px)").addEventListener("change", e => { this.wide = e.matches; });
    document.addEventListener("mt-escape", this.escape);
  }
  override disconnectedCallback() { super.disconnectedCallback(); document.removeEventListener("mt-escape", this.escape); }
  private escape = () => { if (this.ask) this.answer(false); else if (this.menu) this.menu = null; else this.selecting = null; };

  private confirm = (heading: string, body: TemplateResult) => new Promise<boolean>(resolve => { this.ask = { heading, body, resolve }; });
  private answer(ok: boolean) { this.ask?.resolve(ok); this.ask = null; }

  private get tab() { return store.s.ui.libraryTab; }

  private toggleSelect(id: string) {
    const sel = new Set(this.selecting ?? []);
    if (sel.has(id)) sel.delete(id); else sel.add(id);
    this.selecting = sel;
  }

  /** A row's click: selects with Ctrl, ⌘ or Shift, or while selecting; else its own action. */
  private rowClick(e: MouseEvent, id: string, open: () => void) {
    if (this.selecting || e.ctrlKey || e.metaKey || e.shiftKey) { e.preventDefault(); this.toggleSelect(id); return; }
    open();
  }
  private rowDown(e: PointerEvent, id: string) {
    if (e.pointerType !== "touch") return;
    clearTimeout(this.press);
    this.press = window.setTimeout(() => { this.toggleSelect(id); this.press = -1; }, 500);
  }
  private rowUp(e: Event) { if (this.press === -1) { e.preventDefault(); } clearTimeout(this.press); }

  private topTabs() {
    const tabs: ["presets" | "setlists", string][] = [["presets", t("presets")], ["setlists", t("setlists")]];
    if (this.selecting) {
      const n = this.selecting.size;
      const all = this.tab === "presets" ? this.visiblePresets().map(p => p.id) : this.visibleSetlists().map(s => s.id);
      return html`<div role="toolbar" aria-label=${t("selection")} style="position: relative; width: 100%; height: 56px; box-sizing: border-box; display: flex; align-items: center; gap: 4px; padding: 0 4px; background: #33322f; border-bottom: 1px solid #45433f; border-radius: 12px; flex-shrink: 0">
        ${iconButton({ label: t("leave_selection"), icon: selIcons.close, onClick: () => { this.selecting = null; }, style: "flex-shrink: 0; color: #f2f2f2" })}
        <div aria-live="polite" style="flex: 1; min-width: 0; font-size: 20px; font-weight: 500">${t("n_selected", { n })}</div>
        ${iconButton({ label: t("select_all"), icon: selIcons.all, onClick: () => { this.selecting = new Set(all); }, style: "flex-shrink: 0; color: #f2f2f2" })}
        ${iconButton({ label: t("delete_n", { n }), icon: selIcons.trash, disabled: n === 0, onClick: () => this.deleteSelected(), style: `flex-shrink: 0; color: ${n ? "#f2f2f2" : "#5f5d59"}` })}
      </div>`;
    }
    return html`<div role="tablist" style="position: relative; width: 100%; height: 56px; display: grid; grid-template-columns: 1fr 1fr; border-bottom: 1px solid #45433f; flex-shrink: 0">
      ${tabs.map(([k, label]) => {
        const on = k === this.tab;
        return html`<button type="button" role="tab" aria-selected=${String(on)} @click=${() => store.ui({ libraryTab: k, librarySearch: "" })} style="position: relative; background: none; border: 0; color: ${on ? "#f2f2f2" : "#bdbdbd"}; font-size: 17px; font-weight: 500">${label}${on ? html`<span style="position: absolute; left: 0; right: 0; bottom: -1px; height: 3px; background: #6bb7d9"></span>` : nothing}</button>`;
      })}
    </div>`;
  }

  private async deleteSelected() {
    const ids = [...(this.selecting ?? [])];
    if (!ids.length) return;
    if (this.tab === "presets") { if (await deletePresets(ids, this.confirm)) this.selecting = null; }
    else { await deleteSetlists(ids); this.selecting = null; }
  }

  private search() {
    const value = store.s.ui.librarySearch;
    const label = this.tab === "presets" ? t("search_presets") : t("search_setlists");
    return html`<label style="position: relative; width: 100%; margin: 16px 0 8px; flex-shrink: 0; height: 48px; box-sizing: border-box; border: ${value ? "2px solid #6bb7d9" : "1px solid #5a5853"}; border-radius: 24px; display: flex; align-items: center; gap: 10px; padding: 0 16px; color: #9a9a9a">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"></circle><path d="M15.5 15.5L21 21"></path></svg>
      <input type="search" placeholder=${t("search")} .value=${value} aria-label=${label} @input=${(e: Event) => store.ui({ librarySearch: (e.target as HTMLInputElement).value })} @keydown=${(e: KeyboardEvent) => e.stopPropagation()}
        style="flex: 1; min-width: 0; background: none; border: 0; outline: none; color: #f2f2f2; font: inherit; font-size: 16px">
      ${value ? html`<button type="button" aria-label=${t("clear_search")} @click=${() => store.ui({ librarySearch: "" })} style="flex-shrink: 0; width: 36px; height: 36px; margin-right: -10px; padding: 0; background: none; border: 0; color: #cfcfcf; display: flex; align-items: center; justify-content: center"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"></path></svg></button>` : nothing}
    </label>`;
  }

  private visiblePresets() { return store.s.library.presets.filter(p => matches(p.name, store.s.ui.librarySearch)); }
  private visibleSetlists() { return store.s.library.setlists.filter(s => matches(s.name, store.s.ui.librarySearch)); }

  private presetRow(p: Preset) {
    const sel = this.selecting?.has(p.id);
    const beats = tryParse(p.pattern)?.length ?? 4;
    const detail = `${Math.round(p.tempo / 1e6)} bpm, ${plural(beats, t("beat_word"))} ${t("per_bar")}`;
    return html`<div class="mt-row" data-selected=${sel ? "" : nothing} @click=${(e: MouseEvent) => this.rowClick(e, p.id, () => app.loadPreset(p.id))}
      @pointerdown=${(e: PointerEvent) => this.rowDown(e, p.id)} @pointerup=${(e: Event) => this.rowUp(e)} @contextmenu=${(e: MouseEvent) => { e.preventDefault(); this.menu = { id: p.id, x: e.clientX, y: e.clientY }; }}
      style="display: flex; align-items: center; padding: 10px ${this.selecting ? "20px" : "8px"} 10px 20px; cursor: pointer; ${sel ? "background: #33322f" : ""}">
      ${this.selecting ? html`<span role="checkbox" aria-checked=${String(!!sel)} aria-label=${t("select_name", { name: p.name })} style="display: flex; width: 48px; height: 48px; align-items: center; justify-content: center; margin: 0 8px 0 -12px; flex-shrink: 0">${checkboxMark(!!sel)}</span>` : nothing}
      <button type="button" aria-label="${p.name}, ${detail}" style="flex: 1; min-width: 0; text-align: left; background: none; border: 0; padding: 0; color: inherit; font: inherit" @click=${(e: Event) => { e.stopPropagation(); this.rowClick(e as MouseEvent, p.id, () => app.loadPreset(p.id)); }}>
        <div style="font-size: 20px; color: #f2f2f2; overflow: hidden; text-overflow: ellipsis; white-space: nowrap">${p.name}</div>
        <div style="display: flex; align-items: center; gap: 14px; margin-top: 6px; font-size: 16px; color: #bdbdbd"><span style="display: flex" aria-hidden="true">${p.mode === "Advanced" ? presetIcons.pattern : presetIcons.metronome}</span>${detail}</div>
      </button>
      ${this.selecting ? nothing : moreButton(t("more_options_for", { name: p.name }), (e: Event) => { const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); this.menu = { id: p.id, x: r.right - 200, y: r.bottom }; })}
    </div>`;
  }

  private setlistRow(s: Setlist, i: number) {
    const sel = this.selecting?.has(s.id);
    const chosen = this.wide && store.s.ui.chosenSetlist === s.id && !this.selecting;
    const open = () => this.wide ? store.ui({ chosenSetlist: s.id }) : app.live.open(s.id);
    return html`<div class="mt-row" data-selected=${chosen ? "" : nothing} @click=${(e: MouseEvent) => this.rowClick(e, s.id, open)}
      @pointerdown=${(e: PointerEvent) => this.rowDown(e, s.id)} @pointerup=${(e: Event) => this.rowUp(e)} @contextmenu=${(e: MouseEvent) => { e.preventDefault(); this.menu = { id: s.id, x: e.clientX, y: e.clientY }; }}
      style="display: flex; align-items: center; min-height: 64px; padding: 0 ${this.selecting ? "20px" : "8px"} 0 ${this.selecting ? "20px" : "18px"}; box-sizing: border-box; cursor: pointer; ${sel ? "background: #33322f" : i % 2 === 1 && !this.selecting && !chosen ? "background: #2f2e2c" : ""}">
      ${this.selecting ? html`<span role="checkbox" aria-checked=${String(!!sel)} aria-label=${t("select_name", { name: s.name })} style="display: flex; width: 48px; height: 48px; align-items: center; justify-content: center; margin: 0 8px 0 -12px; flex-shrink: 0">${checkboxMark(!!sel)}</span>` : nothing}
      <button type="button" aria-label=${s.name} @click=${(e: Event) => { e.stopPropagation(); this.rowClick(e as MouseEvent, s.id, open); }} style="flex: 1; min-width: 0; text-align: left; background: none; border: 0; padding: 0; color: #f2f2f2; font: inherit; font-size: 20px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap">${s.name}</button>
      ${this.selecting ? nothing : moreButton(t("more_options_for", { name: s.name }), (e: Event) => { const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); this.menu = { id: s.id, x: r.right - 200, y: r.bottom }; })}
    </div>`;
  }

  private menuView() {
    const m = this.menu;
    if (!m) return nothing;
    const close = () => { this.menu = null; };
    if (this.tab === "presets") {
      const p = store.s.library.presets.find(x => x.id === m.id);
      if (!p) return nothing;
      return rowMenu([
        { text: t("edit"), onClick: () => app.openWindow({ kind: "presetEditor", presetId: p.id }) },
        { text: t("copy"), onClick: () => copyPreset(p) },
        { text: t("delete"), onClick: () => deletePresets([p.id], this.confirm) },
      ], m, close);
    }
    const s = store.s.library.setlists.find(x => x.id === m.id);
    if (!s) return nothing;
    return rowMenu([
      { text: t("edit"), onClick: () => app.openWindow({ kind: "setlistEditor", setlistId: s.id }) },
      { text: t("copy"), onClick: () => copySetlist(s) },
      { text: t("delete"), onClick: () => deleteSetlists([s.id]) },
    ], m, close);
  }

  private detail() {
    const lib = store.s.library;
    const s = lib.setlists.find(x => x.id === store.s.ui.chosenSetlist);
    if (!s) return nothing;
    const byId = new Map(lib.presets.map(p => [p.id, p]));
    const items = s.presetIds.map(id => byId.get(id)).filter((p): p is Preset => !!p);
    const pause = s.pauseBetweenItemsSeconds ? t("pause_value", { value: short(s.pauseBetweenItemsSeconds) }) : t("no_pause");
    return html`<section id="lbdet" aria-label=${s.name}>
      <div id="lbdhd">
        <div style="min-width: 0"><h2 id="lbdtt">${s.name}</h2><div id="lbdsb">${t("n_items", { n: items.length })} · ${pause}</div></div>
        <div id="lbdbt"><button type="button" id="lbded" @click=${() => app.openWindow({ kind: "setlistEditor", setlistId: s.id })}>${t("edit")}</button><button type="button" id="lbdgo" @click=${() => app.live.open(s.id)}>&#9654; ${t("start_live")}</button></div>
      </div>
      ${items.length ? items.map((p, i) => itemRow({ position: i + 1, name: p.name, bpm: Math.round(p.tempo / 1e6) })) : emptyState("setlists", t("setlist_empty"), t("setlist_empty_text"), { text: t("add_presets"), onClick: () => app.openWindow({ kind: "setlistEditor", setlistId: s.id }) }, "padding: 24px")}
    </section>`;
  }

  protected override render() {
    const lib = store.s.library;
    const presets = this.tab === "presets";
    const query = store.s.ui.librarySearch;
    const all = presets ? lib.presets : lib.setlists;
    const list = presets ? this.visiblePresets() : this.visibleSetlists();
    // With no setlist, or in multi-select, the list alone and centred (ADR-0054).
    let chosen = store.s.ui.chosenSetlist;
    if (!presets && this.wide && !chosen && lib.setlists.length) chosen = lib.setlists[0].id;
    if (chosen !== store.s.ui.chosenSetlist) queueMicrotask(() => store.ui({ chosenSetlist: chosen }));
    const split = !presets && this.wide && !this.selecting && !!chosen && lib.setlists.some(s => s.id === chosen);
    let body;
    if (all.length === 0) {
      body = presets ? emptyState("presets", t("no_presets"), t("no_presets_text")) : emptyState("setlists", t("no_setlists"), t("no_setlists_text"));
    } else if (list.length === 0) {
      body = emptyState("search", t("no_results", { query }), t("no_results_text"), { text: t("clear_search"), onClick: () => store.ui({ librarySearch: "" }) });
    } else {
      body = html`<div id="lblst" style="flex: 1; min-height: 0; overflow-y: auto; scrollbar-width: none; padding-bottom: 104px">
        ${presets ? (list as Preset[]).map(p => this.presetRow(p)) : (list as Setlist[]).map((s, i) => this.setlistRow(s, i))}</div>`;
    }
    return html`<main id="lbmain" ?data-split=${split} style="flex: 1; min-height: 0; display: flex; justify-content: center; padding-top: 8px">
      <div id="lbcol" style="position: relative; width: 880px; display: flex; flex-direction: column">
        ${this.topTabs()}
        ${all.length ? this.search() : nothing}
        ${body}
        ${this.selecting ? nothing : html`<button type="button" id="lbfab" aria-label=${presets ? t("add_preset") : t("add_setlist")} @click=${() => app.openWindow(presets ? { kind: "presetEditor", presetId: null } : { kind: "setlistEditor", setlistId: null })}
          style="position: absolute; right: 0; bottom: 32px; width: 56px; height: 56px; padding: 0; border: 0; border-radius: 16px; background: #6bb7d9; color: #1c1b1a; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 10px rgba(0,0,0,.4); z-index: 3"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"></path></svg></button>`}
      </div>
      ${split ? this.detail() : nothing}
    </main>
    ${this.menuView()}
    ${this.ask ? dialog({ heading: this.ask.heading, icon: "warning", width: 400, onCancel: () => this.answer(false), buttons: [{ text: t("cancel"), onClick: () => this.answer(false) }, { text: t("delete"), primary: true, onClick: () => this.answer(true) }] }, this.ask.body) : nothing}`;
  }
}

export { presetSummary };

declare global {
  interface HTMLElementTagNameMap { "mt-library": MtLibrary }
}
