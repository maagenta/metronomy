// Onboarding (6, SE-4): four pages in a card over the Metronome tab, each a still picture made of
// the app's own parts, a title and two or three sentences. Skip on every page but the last, Done on
// the last; both end it for good (onboarding_completed). Next, the arrows and a click on a dot turn
// the page; Esc closes it. Help shows it again.

import { customElement } from "lit/decorators.js";
import { A, B, C, polyrhythm } from "../../shared/pattern.js";
import { t } from "../../strings.js";
import { app } from "../app.js";
import { store } from "../store.js";
import { html, MtStoreElement, nothing } from "./base.js";
import { icons } from "./bar.js";
import "./display.js";

const COUNT = 4;

@customElement("mt-onboarding")
export class MtOnboarding extends MtStoreElement {
  override connectedCallback() {
    super.connectedCallback();
    document.addEventListener("keydown", this.keys, true);
    this.updateComplete.then(() => this.querySelector<HTMLElement>("[data-next]")?.focus());
  }
  override disconnectedCallback() { super.disconnectedCallback(); document.removeEventListener("keydown", this.keys, true); }

  private keys = (e: KeyboardEvent) => {
    const page = store.s.ui.onboarding ?? 0;
    if (e.key === "Escape") { e.stopPropagation(); this.end(); }
    else if (e.key === "ArrowRight" && page < COUNT - 1) { e.stopPropagation(); this.turn(page + 1); }
    else if (e.key === "ArrowLeft" && page > 0) { e.stopPropagation(); this.turn(page - 1); }
  };

  private turn(page: number) { store.ui({ onboarding: page }); }
  private end() {
    store.ui({ onboarding: null });
    if (!store.s.prefs.onboarding_completed) app.setPrefs({ onboarding_completed: true });
  }

  private picture(page: number) {
    switch (page) {
      case 0: return html`<mt-beat-lights .pattern=${[[A], [B], [0], [B]]} picture></mt-beat-lights>`;
      case 1: return html`<div style="zoom: 0.62; --grid-surface: #282725"><mt-rhythm-grid .pattern=${[[A, 0, C], [B, 0, C], [B, 0, C], [B, 0, C]]} .follow=${false} .onToggle=${() => {}}></mt-rhythm-grid></div>`;
      case 2: return html`<mt-mini-grid .pattern=${polyrhythm(2, 3, null)} picture></mt-mini-grid>`;
      default: return html`<div style="display: flex; flex-wrap: wrap; justify-content: center; gap: 18px; color: #b8b8b8; padding: 24px">
        ${[[icons.trainer, t("trainer")], [icons.timer, t("timer")], [icons.save, t("save")], [icons.sound, t("volume")]].map(([i, n]) => html`<div style="width: 64px; display: flex; flex-direction: column; align-items: center; gap: 4px"><span style="width: 40px; height: 40px; display: flex; align-items: center; justify-content: center">${i}</span><span style="font-size: 11px">${n}</span></div>`)}
      </div>`;
    }
  }

  protected override render() {
    const page = store.s.ui.onboarding ?? 0;
    const last = page === COUNT - 1;
    const titles = [t("onboarding_1_title"), t("onboarding_2_title"), t("onboarding_3_title"), t("onboarding_4_title")];
    const texts = [t("onboarding_1_text"), t("onboarding_2_text"), t("onboarding_3_text"), t("onboarding_4_text")];
    return html`<div aria-hidden="true" style="position: absolute; inset: 0; z-index: 10; background: rgba(0, 0, 0, 0.5)"></div>
      <section id="obcrd" role="dialog" aria-modal="true" aria-label=${t("introduction")} data-dialog style="position: absolute; left: 50%; top: 50%; z-index: 11; width: 880px; height: 560px; max-width: calc(100% - 48px); box-sizing: border-box; border-radius: 28px; background: #2f2e2c; overflow: hidden; transform: translate(-50%, -50%); box-shadow: 0 24px 64px rgba(0, 0, 0, 0.45)">
        <div id="obart" style="position: absolute; left: 24px; top: 24px; bottom: 96px; width: 420px; border-radius: 20px; background: #282725; display: flex; flex-direction: column; justify-content: center; align-items: center; overflow: hidden"><div style="width: 100%">${this.picture(page)}</div></div>
        <div id="obtxt" style="position: absolute; left: 484px; right: 48px; top: 96px">
          <h1 style="margin: 0; font-family: 'Lobster', cursive; font-size: 36px; font-weight: 400; color: #6bb7d9">${titles[page]}</h1>
          <p style="margin: 14px 0 0; font-size: 18px; line-height: 1.5; color: #cfcfcf">${texts[page]}</p>
        </div>
        ${last ? nothing : html`<button type="button" @click=${() => this.end()} style="position: absolute; right: 8px; top: 8px; z-index: 2; height: 48px; padding: 0 16px; background: none; border: 0; color: #bdbdbd; font-size: 16px">${t("skip")}</button>`}
        <div style="position: absolute; left: 0; right: 0; bottom: 0; height: 96px; box-sizing: border-box; display: flex; align-items: center; justify-content: space-between; padding: 0 20px 8px 24px">
          <div role="group" aria-label=${t("page_of", { page: String(page + 1), count: String(COUNT) })} style="display: flex; gap: 8px">
            ${Array.from({ length: COUNT }, (_, i) => html`<button type="button" aria-label=${t("page_n", { n: i + 1 })} aria-current=${i === page ? "step" : nothing} @click=${() => this.turn(i)} style="width: ${i === page ? 22 : 8}px; height: 8px; padding: 0; border: 0; border-radius: 4px; background: ${i === page ? "#6bb7d9" : "#5a5853"}"></button>`)}
          </div>
          <button type="button" data-next @click=${() => (last ? this.end() : this.turn(page + 1))} style="height: 48px; padding: 0 28px; border: 0; border-radius: 24px; background: #6bb7d9; color: #1c1b1a; font-size: 16px; font-weight: 500">${last ? t("done") : t("next")}</button>
        </div>
      </section>`;
  }
}

declare global {
  interface HTMLElementTagNameMap { "mt-onboarding": MtOnboarding }
}
