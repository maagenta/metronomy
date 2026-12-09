// The web app's outer box (#bmiyk): the top nav (0.9.1) in place of the bottom bar, the tab or
// screen shown, and what opens over it: windows, dialogs, the snackbar, the long-press help and
// the onboarding.

import { customElement, state } from "lit/decorators.js";
import { t } from "../../strings.js";
import { app } from "../app.js";
import { store, type Tab, type WindowKind } from "../store.js";
import { html, MtStoreElement, nothing } from "./base.js";
import { trapTab } from "./frame.js";
import { fitAll } from "./responsive.js";
import "./frame.js";
import "./main-tab.js";
import "./sheets.js";
import "./library.js";
import "./live-screen.js";
import "./menu.js";
import "./onboarding.js";

const navIcons = {
  metronome: html`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M9 3h6l4 18H5z"></path><path d="M12 16l5-11"></path></svg>`,
  pattern: html`<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="3" y="4" width="5" height="4"></rect><rect x="10" y="4" width="5" height="4"></rect><rect x="17" y="4" width="4" height="4" fill="none" stroke="currentColor"></rect><rect x="3" y="10" width="5" height="4" fill="none" stroke="currentColor"></rect><rect x="10" y="10" width="5" height="4"></rect><rect x="17" y="10" width="4" height="4"></rect><rect x="3" y="16" width="5" height="4"></rect><rect x="10" y="16" width="5" height="4" fill="none" stroke="currentColor"></rect><rect x="17" y="16" width="4" height="4"></rect></svg>`,
  library: html`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="4" height="16"></rect><rect x="9" y="4" width="4" height="16"></rect><path d="M16 5l4-1 2.5 15-4 1z"></path></svg>`,
  menu: html`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"></path></svg>`,
};

function topNav() {
  const ui = store.s.ui;
  const menuOn = ui.window?.kind === "menu";
  const tab = (key: Tab) => {
    const on = key === ui.tab && !menuOn;
    return html`<a href="#" data-tab=${key} aria-current=${on ? "page" : nothing} data-help=${`tab_${key}`} @click=${(e: Event) => { e.preventDefault(); app.setTab(key); }}
      style="position: relative; display: flex; align-items: center; gap: 10px; height: 44px; margin: auto 0; padding: 0 20px; border-radius: 22px; color: ${on ? "#6bb7d9" : "#eeeeee"}; font-size: 16px; text-decoration: none">${navIcons[key]}${t(`tab_${key}` as "tab_metronome")}${on ? html`<span aria-hidden="true" style="position: absolute; left: 20px; right: 20px; bottom: -10px; height: 3px; border-radius: 2px; background: #6bb7d9"></span>` : nothing}</a>`;
  };
  return html`<header id="tpnav" style="position: relative; z-index: 2; height: 64px; flex-shrink: 0; box-sizing: border-box; display: grid; grid-template-columns: 1fr auto 1fr; align-items: stretch; padding: 0 20px 0 24px; background: #232221">
    <div style="display: flex; align-items: center; gap: 12px"><img src="icons/app-logo.svg" alt="" style="display: block; height: 44px; width: auto"><span data-name style="font-family: 'Lobster', cursive; font-size: 26px; color: #f2f2f2">Metronomy</span></div>
    <nav aria-label=${t("tabs")} style="display: flex; gap: 4px">${tab("metronome")}${tab("pattern")}${tab("library")}</nav>
    <div style="display: flex; align-items: center; justify-content: flex-end">
      <button type="button" data-menu aria-label=${t("menu")} aria-haspopup="dialog" aria-current=${menuOn ? "true" : nothing} data-help="menu" @click=${() => app.openWindow(menuOn ? null : { kind: "menu", tab: "general", screen: null })}
        style="display: flex; align-items: center; gap: 10px; height: 44px; padding: 0 18px 0 14px; border: 0; border-radius: 22px; background: ${menuOn ? "#3a3936" : "none"}; color: ${menuOn ? "#6bb7d9" : "#eeeeee"}; font-size: 16px">${navIcons.menu}${t("menu")}</button>
    </div>
  </header>`;
}

@customElement("mt-app")
export class MtApp extends MtStoreElement {
  @state() private saving = false;

  override connectedCallback() {
    super.connectedCallback();
    this.addEventListener("save-dialog", () => { this.saving = true; });
    document.addEventListener("keydown", e => {
      if (e.key === "Tab") trapTab(e);
    });
  }

  protected override updated() { fitAll(); }

  private windowView(w: WindowKind) {
    switch (w.kind) {
      case "trainer": case "timer": case "volume": case "polyrhythm":
        return html`<mt-sheet .kind=${w.kind}></mt-sheet>`;
      case "menu": return html`<mt-menu></mt-menu>`;
      case "presetEditor": return html`<mt-preset-editor .presetId=${w.presetId} .fromSetlist=${w.fromSetlist ?? null}></mt-preset-editor>`;
      case "setlistEditor": return html`<mt-setlist-editor .setlistId=${w.setlistId}></mt-setlist-editor>`;
      case "liveSetlist": return html`<mt-live-sheet></mt-live-sheet>`;
      default: return nothing;
    }
  }

  protected override render() {
    const s = store.s;
    const ui = s.ui;
    if (ui.locked) return this.locked();
    if (s.error) return html`<div id="bmiyk" style="position: relative; width: 100vw; height: 100vh; display: flex; align-items: center; justify-content: center; background: #282725; color: #f2f2f2; font-family: 'Rubik', system-ui, sans-serif; text-align: center; padding: 24px; box-sizing: border-box"><div><h1 style="font-family: 'Lobster', cursive; font-weight: 400">Metronomy</h1><p>${t("start_failed")}</p><p style="color: #9a9a9a; font-size: 14px">${s.error}</p></div></div>`;
    const live = ui.live !== null;
    const behind = !!ui.window || this.saving || ui.onboarding !== null;
    let body;
    if (!s.ready) body = html`<main id="wmain" style="flex: 1; display: flex; align-items: center; justify-content: center; color: #9a9a9a">${t("loading")}</main>`;
    else if (live) body = html`<mt-live></mt-live>`;
    else if (ui.tab === "library") body = html`<mt-library></mt-library>`;
    else body = html`<mt-main-tab></mt-main-tab>`;
    return html`<div id="bmiyk" style="position: relative; width: 100vw; height: 100vh; box-sizing: border-box; background: #282725; color: #f2f2f2; font-family: 'Rubik', system-ui, sans-serif; display: flex; flex-direction: column; overflow: hidden">
      <mt-screen-flash></mt-screen-flash>
      <div style="display: contents" ?inert=${behind}>
        ${live || ui.fullScreen ? nothing : topNav()}
        ${body}
      </div>
      ${ui.window && s.ready ? this.windowView(ui.window) : nothing}
      ${this.saving ? html`<mt-save-dialog .onClose=${() => { this.saving = false; }}></mt-save-dialog>` : nothing}
      ${ui.onboarding !== null && s.ready ? html`<mt-onboarding></mt-onboarding>` : nothing}
      ${!ui.window && ui.tab === "library" && !live ? html`<mt-snack-slot place="view"></mt-snack-slot>` : nothing}
      <mt-help></mt-help>
    </div>`;
  }

  private locked() {
    return html`<div id="bmiyk" style="position: relative; width: 100vw; height: 100vh; display: flex; align-items: center; justify-content: center; background: #282725; color: #f2f2f2; font-family: 'Rubik', system-ui, sans-serif; text-align: center; padding: 24px; box-sizing: border-box">
      <div style="max-width: 480px"><img src="icons/app-logo.svg" alt="" style="height: 80px"><h1 style="font-family: 'Lobster', cursive; font-weight: 400; font-size: 36px">Metronomy</h1>
      <p style="font-size: 17px; line-height: 1.5; color: #d6d6d6">${t("open_in_another_tab")}</p>
      <button type="button" @click=${() => document.dispatchEvent(new CustomEvent("mt-take-over"))} style="height: 48px; padding: 0 24px; border: 0; border-radius: 24px; background: #6bb7d9; color: #1c1b1a; font-size: 16px">${t("use_here")}</button></div>
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap { "mt-app": MtApp }
}
