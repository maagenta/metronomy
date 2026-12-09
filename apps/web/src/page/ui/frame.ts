// What opens over a view: the window (0.9.2), in place of a sheet or a screen that opens on top,
// and the dialog (0.6.5); and the long-press help (0.6.1), shown on hover after 0.7 s on the
// web, or while a control is held down by touch (SE-3, views.md §15).

import { customElement, state } from "lit/decorators.js";
import { hasText, t } from "../../strings.js";
import { backIcon, closeButton, html, iconButton, MtElement, nothing, type TemplateResult } from "./base.js";

export interface WindowOptions {
  heading: string;
  onClose: () => void;
  back?: () => void;
  action?: { text: string; onClick: () => void; disabled?: boolean };
  width?: number;
  height?: string;
  id?: string;
  style?: string;
}

/** 0.9.2 Window: a card in the middle over a scrim; Esc and a click on the scrim close it. */
export function windowFrame(o: WindowOptions, content: unknown): TemplateResult {
  return html`<div class="mt-scrim" @click=${o.onClose} style="position: absolute; inset: 0; z-index: 10"></div>
  <section class="mt-window" id=${o.id ?? nothing} role="dialog" aria-modal="true" aria-label=${o.heading} data-window
    style="position: absolute; left: 50%; top: 50%; z-index: 11; display: flex; flex-direction: column; box-sizing: border-box; width: ${o.width ?? 480}px; ${o.height ? `height: ${o.height};` : ""} max-height: calc(100% - 96px); overflow-y: auto; scrollbar-width: none; border-radius: 28px; background: #2f2e2c; --grid-surface: #2f2e2c; transform: translate(-50%, -50%); box-shadow: 0 0 0 100vmax rgba(0,0,0,.5), 0 24px 64px rgba(0,0,0,.45); ${o.style ?? ""}">
    <header style="position: sticky; top: 0; z-index: 3; flex-shrink: 0; display: flex; align-items: center; gap: 4px; height: 64px; box-sizing: border-box; padding: 0 12px 0 ${o.back ? 8 : 24}px; background: #2f2e2c">
      ${o.back ? iconButton({ label: t("back"), icon: backIcon, onClick: o.back, style: "flex-shrink: 0; color: #f2f2f2" }) : nothing}
      <h2 style="flex: 1; min-width: 0; margin: 0; font-size: 20px; font-weight: 500; color: #f2f2f2; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">${o.heading}</h2>
      ${o.action ? html`<button type="button" ?disabled=${o.action.disabled} @click=${o.action.onClick} style="flex-shrink: 0; height: 40px; margin-right: 4px; padding: 0 14px; background: none; border: 0; border-radius: 20px; color: ${o.action.disabled ? "#5f5d59" : "#6bb7d9"}; font-size: 16px; font-weight: 500">${o.action.text}</button>` : nothing}
      ${closeButton(t("close"), o.onClose)}
    </header>
    ${content}
  </section>`;
}

export interface DialogButton { text: string; onClick: () => void; primary?: boolean; disabled?: boolean }

/** 0.6.5 Dialog: a modal card over a scrim, the cancelling button first. */
export function dialog(o: { heading: string; buttons: DialogButton[]; icon?: "warning"; onCancel: () => void; width?: number }, content: unknown): TemplateResult {
  const icon = o.icon === "warning"
    ? html`<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#e3cf1a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display: block; margin: 0 auto 16px"><path d="M12 3.5L2.5 20h19z"></path><path d="M12 10v4.5M12 17.5h.01"></path></svg>` : nothing;
  return html`<div data-dialog style="position: absolute; inset: 0; z-index: 20">
    <div @click=${o.onCancel} style="position: absolute; inset: 0; background: rgba(0, 0, 0, 0.5)"></div>
    <div style="position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; padding: 24px; pointer-events: none">
      <section role="alertdialog" aria-modal="true" aria-label=${o.heading} style="width: 100%; max-width: ${o.width ?? 312}px; box-sizing: border-box; padding: 24px 24px 12px; border-radius: 28px; background: #2f2e2c; pointer-events: auto; max-height: calc(100% - 48px); overflow-y: auto">
        ${icon}<h2 style="margin: 0 0 16px; font-size: 24px; font-weight: 400; color: #f2f2f2${o.icon ? "; text-align: center" : ""}">${o.heading}</h2>
        <div style="font-size: 16px; line-height: 1.45; color: #cfcfcf">${content}</div>
        <div style="display: flex; justify-content: flex-end; gap: 4px; margin: 20px -12px 0 0; flex-wrap: wrap">
          ${o.buttons.map(b => html`<button type="button" ?disabled=${b.disabled} @click=${b.onClick} style="min-width: 48px; height: 48px; padding: 0 14px; background: none; border: 0; border-radius: 24px; font-size: 16px; font-weight: ${b.primary ? 600 : 400}; color: ${b.disabled ? "#5f5d59" : b.primary ? "#6bb7d9" : "#bdbdbd"}">${b.text}</button>`)}
        </div>
      </section>
    </div>
  </div>`;
}

/** Holds the keyboard inside the topmost window or dialog (ADR-0053 item 6): Tab goes round. */
export function trapTab(e: KeyboardEvent): boolean {
  if (e.key !== "Tab") return false;
  const all = [...document.querySelectorAll<HTMLElement>("[data-dialog], [data-window]")];
  const top = all[all.length - 1];
  if (!top) return false;
  const inside = [...top.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex], [contenteditable="true"]')]
    .filter(el => !(el as HTMLButtonElement).disabled && el.tabIndex >= 0 && el.getClientRects().length);
  if (!inside.length) return false;
  const first = inside[0], last = inside[inside.length - 1], at = document.activeElement;
  if (!top.contains(at) || at === (e.shiftKey ? first : last)) {
    e.preventDefault();
    (e.shiftKey ? last : first).focus();
    return true;
  }
  return false;
}

// ---- 0.6.1 Long-press help ----

const HELP = (key: string) => {
  const k = `help_${key}`;
  return hasText(k) ? t(k) : "";
};

/** A click or a tap anywhere closes the card, so it never stays over what a control opens; while
 *  what a control opened is open (`aria-expanded`), its card does not show again. */
@customElement("mt-help")
export class MtHelp extends MtElement {
  @state() private tip: { heading: string; text: string; x: number; y: number; below: boolean } | null = null;
  private timer = 0; // the half second before the card shows
  private linger = 0; // the 2.5 s it stays after the finger lets go
  private target: HTMLElement | null = null;
  private pressed = false;

  override connectedCallback() {
    super.connectedCallback();
    document.addEventListener("pointerover", this.over);
    document.addEventListener("pointerout", this.out);
    document.addEventListener("pointerdown", this.down, true);
    document.addEventListener("pointerup", this.up, true);
    document.addEventListener("click", this.swallow, true);
    document.addEventListener("keydown", this.hide);
  }

  private find(e: Event) { return (e.target as HTMLElement | null)?.closest?.<HTMLElement>("[data-help]") ?? null; }

  private show(el: HTMLElement) {
    const key = el.dataset.help!;
    const text = HELP(key);
    if (!text) return;
    const open = '[aria-haspopup][aria-expanded="true"]';
    if (el.matches(open) || el.querySelector(open)) return;
    clearTimeout(this.linger);
    const r = el.getBoundingClientRect();
    const heading = el.getAttribute("aria-label")?.split(",")[0] ?? "";
    const below = r.top < 200;
    this.tip = { heading: heading || HELP(`${key}_name`), text, x: r.left + r.width / 2, y: below ? r.bottom + 12 : r.top - 12, below };
  }

  private over = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const el = this.find(e);
    if (el === this.target) return;
    this.target = el;
    clearTimeout(this.timer);
    this.tip = null;
    if (el) this.timer = window.setTimeout(() => this.show(el), 700);
  };
  private out = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const el = this.find(e);
    const to = (e.relatedTarget as HTMLElement | null)?.closest?.("[data-help]");
    if (el && to !== el) { clearTimeout(this.timer); this.target = null; this.tip = null; }
  };
  /** By touch, or with the mouse held down: the help shows while the control is held, and the
   *  control's own action does not happen (Reset held still resets the tempo, 1.12.1). A card
   *  already shown goes at once, whatever is clicked or tapped. */
  private down = (e: PointerEvent) => {
    const el = this.find(e);
    this.pressed = false;
    this.hide();
    if (!el) return;
    this.timer = window.setTimeout(() => { this.pressed = el.dataset.help !== "reset"; this.show(el); }, 500);
  };
  private up = () => {
    clearTimeout(this.timer);
    if (this.tip && this.pressed) {
      clearTimeout(this.linger);
      this.linger = window.setTimeout(() => { this.tip = null; }, 2500);
    }
  };
  private swallow = (e: Event) => {
    if (this.pressed) {
      e.stopPropagation();
      e.preventDefault();
      this.pressed = false;
    }
  };
  private hide = () => { clearTimeout(this.timer); clearTimeout(this.linger); this.tip = null; };

  protected override render() {
    const tip = this.tip;
    if (!tip) return nothing;
    const width = Math.min(340, innerWidth - 32);
    const left = Math.max(16, Math.min(innerWidth - width - 16, tip.x - width / 2));
    const arrow = tip.x - left;
    return html`<div role="tooltip" style="position: fixed; left: ${left}px; width: ${width}px; box-sizing: border-box; ${tip.below ? `top: ${tip.y}px` : `bottom: ${innerHeight - tip.y}px`}; z-index: 40; padding: 14px 16px 16px; border-radius: 12px; background: #e6e3de; color: #1c1b1a; box-shadow: 0 6px 18px rgba(0,0,0,.5); pointer-events: none">
      <span aria-hidden="true" style="position: absolute; left: ${arrow - 9}px; ${tip.below ? "top: -9px" : "bottom: -9px"}; width: 18px; height: 18px; background: #e6e3de; transform: rotate(45deg)"></span>
      <div style="position: relative; font-size: 16px; font-weight: 600">${tip.heading}</div>
      <div style="position: relative; margin-top: 4px; font-size: 15px; line-height: 1.4">${tip.text}</div>
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap { "mt-help": MtHelp }
}
