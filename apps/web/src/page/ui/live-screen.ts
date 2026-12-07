// Live mode (views web 4.5 and its states): the whole view, with the screen header, the current
// item, the lights or the mini-grid, Bar and Beat large, the song and setlist times, and the five
// keys across the foot; the setlist as a panel beside the stage or under it (ADR-0054), or in its
// window (4.5.6) on a narrow landscape window.

import { customElement, state } from "lit/decorators.js";
import { parsePattern, standardPattern, tryParse } from "../../shared/pattern.js";
import { t } from "../../strings.js";
import { app } from "../app.js";
import { plural } from "../format.js";
import { store } from "../store.js";
import { backIcon, html, iconButton, MtStoreElement, nothing, pauseIcon, playIcon, stopIcon } from "./base.js";
import { ClockController } from "./display.js";
import { pauseRow } from "./editors.js";
import { windowFrame } from "./frame.js";
import { emptyState, itemRow } from "./library.js";
import { fitAll } from "./responsive.js";

const icons = {
  previous: html`<svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4.5" width="2.6" height="15" rx="0.8" stroke="none"></rect><path d="M19.5 5v14L9 12z"></path></svg>`,
  next: html`<svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 5v14L15 12z"></path><rect x="17.4" y="4.5" width="2.6" height="15" rx="0.8" stroke="none"></rect></svg>`,
  stopSetlist: html`<svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="3" y="4.5" width="2.6" height="15" rx="0.8"></rect><rect x="8.5" y="5.5" width="13" height="13" rx="1.5"></rect></svg>`,
  setlist: html`<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h13M3 11h13M3 16h7"></path><path d="M19 17.5V7l3-1"></path><circle cx="16.5" cy="17.5" r="2.5" fill="currentColor"></circle></svg>`,
};

/** The setlist: the pause between items, fixed at the top, and every item, the current one
 *  highlighted; a click on a row jumps to it, and that is all a row does (UI-SPEC §6). */
function setlistBody(editing: boolean, setEditing: (v: boolean) => void) {
  const live = store.s.ui.live;
  if (!live) return nothing;
  const s = app.live.setlist();
  const items = app.live.presets();
  return html`<div style="position: sticky; top: 0; z-index: 2; background: #2f2e2c; border-bottom: 1px solid #3a3a38">
      ${pauseRow(s?.pauseBetweenItemsSeconds ?? 0, editing, setEditing, async seconds => {
        if (!s) return;
        await app.libraryCall("setPause", s.id, seconds);
        app.live.pauseChanged(seconds);
      })}
    </div>
    ${items.map((p, i) => itemRow({ position: i + 1, name: p.name, bpm: Math.round(p.tempo / 1e6), current: i === live.index, queued: i === live.queued, onClick: () => app.live.go(i) }))}`;
}

@customElement("mt-live")
export class MtLive extends MtStoreElement {
  @state() private editing = false;
  private clockCtl = new ClockController(this, v => `${v.countIn !== null}|${v.preset}`);

  protected override updated() { fitAll(); }

  private key(o: { name: string; label: string; icon: unknown; fill?: string; off?: boolean; queued?: boolean; onClick: () => void }) {
    const color = o.off && !o.fill ? "#5e5d5a" : o.queued ? "#6bb7d9" : o.fill ? "#fff" : "#f2f2f2";
    return html`<button type="button" data-key=${o.name} aria-label=${o.label} ?disabled=${o.off} data-help=${`live_${o.name.replace("-", "_")}`} @click=${o.onClick}
      style="height: 72px; padding: 0; border: 0; border-radius: 16px; background: ${o.fill ?? "#3a3a38"}; color: ${color}; display: flex; align-items: center; justify-content: center${o.queued ? "; box-shadow: 0 0 0 3px #6bb7d9" : ""}${o.off ? `${o.fill ? "; opacity: 0.45" : ""}; cursor: default` : ""}">${o.icon}</button>`;
  }

  protected override render() {
    void this.clockCtl;
    const s = store.s;
    const live = s.ui.live;
    if (!live) return nothing; // left: the app draws the view it goes back to
    const setlist = app.live.setlist();
    const items = app.live.presets();
    const p = items[live.index];
    const tr = s.transport;
    const playing = tr === "playing" || tr === "waiting";
    const countIn = tr === "playing" && app.clock.v.countIn !== null;
    const waitLeft = app.live.waitLeft();
    const header = html`<header id="schdr" style="display: flex; align-items: center; gap: 4px; height: 64px; padding: 4px 16px 0; flex-shrink: 0; background: #232221">
      ${iconButton({ label: t("back"), icon: backIcon, onClick: () => app.live.close(), style: "flex-shrink: 0; color: #f2f2f2" })}
      <h1 style="flex: 1; min-width: 0; margin: 0; font-size: 20px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${setlist?.name ?? ""}</h1>
      ${items.length ? html`<button type="button" data-setlist aria-label=${t("setlist")} @click=${() => app.openWindow({ kind: "liveSetlist" })} style="width: 48px; height: 48px; background: none; border: 0; color: #f2f2f2; flex-shrink: 0">${icons.setlist}</button>` : nothing}
    </header>`;
    if (!p) {
      return html`${header}<main style="flex: 1; display: flex">${emptyState("setlists", t("setlist_no_presets"), t("setlist_no_presets_text"), { text: t("add_presets"), onClick: () => app.openWindow({ kind: "setlistEditor", setlistId: live.setlistId }) })}</main>`;
    }
    const pattern = tryParse(p.pattern) ?? standardPattern();
    const bpm = Math.round(((p.tempo / 1e6) * s.state.tempoPercent) / 100);
    const name = p.name;
    const size = name.length <= 18 ? 32 : name.length <= 21 ? 28 : name.length <= 25 ? 24 : 22;
    const setlistSeconds = live.setlistSeconds;
    return html`${header}
      <div id="lvbody" style="flex: 1; min-height: 0; display: flex">
        <main id="lvmain" style="flex: 1; min-width: 0; min-height: 0; display: flex; flex-direction: column; align-items: center; padding: 0 0 24px">
          <div id="lvstg" style="width: 480px; zoom: 1.4; flex: 1; min-height: 0; display: flex; flex-direction: column">
            <div style="text-align: center; padding: 0 24px; margin-top: 16px; flex-shrink: 0">
              <div aria-label=${t("item_of", { position: String(live.index + 1), count: String(items.length) })} style="font-size: 16px; color: #9a9a9a; font-variant-numeric: tabular-nums">${live.index + 1} / ${items.length}</div>
              <div style="height: 38px; margin-top: 6px; font-size: ${size}px; font-weight: 500; line-height: 38px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${name}</div>
              <div style="margin-top: 6px; font-size: 18px; color: #bdbdbd">${bpm} bpm, ${plural(pattern.length, t("beat_word"))} ${t("per_bar")}</div>
            </div>
            ${p.mode === "Advanced"
              ? html`<mt-mini-grid .pattern=${pattern} follow picture .maxHeight=${120}></mt-mini-grid>`
              : html`<mt-beat-lights .pattern=${pattern} follow picture></mt-beat-lights>`}
            <div style="flex: 1"></div>
            <mt-counters-row show="bar beat" live .nextIn=${waitLeft} valueSize="90px" rowStyle="margin-top: 0"></mt-counters-row>
            <div style="flex: 1"></div>
            <mt-counters-row show="time setlist" live .timeLabel=${t("song")} .setlistSeconds=${setlistSeconds} .nextIn=${null} valueSize="40px" rowStyle="margin-top: 0"></mt-counters-row>
          </div>
          <div id="lvkey" style="width: 760px; flex-shrink: 0; margin-top: 8px">
            <div id="lvtrn" style="display: grid; grid-template-columns: repeat(5, 1fr); gap: 10px; padding: 0 16px; margin: 28px 0 36px; flex-shrink: 0">
              ${this.key({ name: "previous", label: t("previous_item"), icon: icons.previous, off: live.index === 0, queued: live.queued !== null && live.queued < live.index, onClick: () => app.live.previous() })}
              ${this.key({ name: playing ? "pause" : "play", label: countIn ? t("pause_not_in_count_in") : playing ? t("pause") : t("play"), icon: playing ? pauseIcon : playIcon, fill: "#ff5722", off: countIn, onClick: () => app.live.pauseResume() })}
              ${this.key({ name: "stop", label: t("stop_item"), icon: stopIcon, onClick: () => app.live.stop() })}
              ${this.key({ name: "stop-setlist", label: t("stop_setlist"), icon: icons.stopSetlist, onClick: () => app.live.stopSetlist() })}
              ${this.key({ name: "next", label: t("next_item"), icon: icons.next, off: live.index >= items.length - 1, queued: live.queued !== null && live.queued > live.index, onClick: () => app.live.next() })}
            </div>
          </div>
        </main>
        <aside id="lvpnl" aria-label=${t("setlist")}>${setlistBody(this.editing, v => { this.editing = v; })}</aside>
      </div>`;
  }
}

/** 4.5.6 Setlist, in its window: on a landscape window narrower than 1000 px. */
@customElement("mt-live-sheet")
export class MtLiveSheet extends MtStoreElement {
  @state() private editing = false;
  protected override render() {
    if (!store.s.ui.live) return nothing;
    return html`<div id="lvsheet" style="display: contents">${windowFrame({ heading: t("setlist"), onClose: () => app.openWindow(null), width: 480 }, setlistBody(this.editing, v => { this.editing = v; }))}</div>`;
  }
}

export { parsePattern };

declare global {
  interface HTMLElementTagNameMap { "mt-live": MtLive; "mt-live-sheet": MtLiveSheet }
}
