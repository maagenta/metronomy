// What every screen is built from: the base class of the components (no shadow DOM, as the mockups
// draw them, ADR-0040 item 1), and the subcomponents of views.md §0.0, as functions that return
// Lit templates with the mockups' values.

import { html, LitElement, nothing, svg, type TemplateResult } from "lit";
import { StoreController } from "../store.js";

export { html, nothing, svg };
export type { TemplateResult };

/** A component with no shadow DOM: its CSS is the page's (styles.ts), as in the mockups. */
export class MtElement extends LitElement {
  protected override createRenderRoot() { return this; }
}

/** A component that draws again when the store changes. */
export class MtStoreElement extends MtElement {
  protected store = new StoreController(this);
}

export const emit = (el: HTMLElement, name: string, detail?: unknown) =>
  el.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }));

// ---- Icons (0.0.1, 0.0.2, 0.0.3, 0.0.17) ----

export const playIcon = html`<svg width="22" height="22" viewBox="0 0 22 22" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M4 1l17 10-17 10z"></path></svg>`;
export const stopIcon = html`<svg width="22" height="22" viewBox="0 0 22 22" fill="currentColor" aria-hidden="true"><rect x="0" y="0" width="22" height="22" rx="2"></rect></svg>`;
export const chevron = html`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#9a9a9a" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6"></path></svg>`;
export const pauseIcon = html`<svg width="36" height="36" viewBox="0 0 36 36" fill="currentColor" aria-hidden="true"><rect x="8" y="5" width="7" height="26" rx="1.5"></rect><rect x="21" y="5" width="7" height="26" rx="1.5"></rect></svg>`;
export const backIcon = html`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12H4M10 6l-6 6 6 6"></path></svg>`;
export const closeIcon = html`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"></path></svg>`;
export const muteGlyph = html`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#333333" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"></path><path d="M16 9l5 6M21 9l-5 6"></path></svg>`;
export const moreIcon = html`<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="2"></circle><circle cx="12" cy="12" r="2"></circle><circle cx="12" cy="19" r="2"></circle></svg>`;
export const resetIcon = (size = 36, width = 1.6) => html`<svg width=${size} height=${size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width=${width} stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7"></path><path d="M3 4v5h5"></path></svg>`;

// ---- Buttons (0.0.4 to 0.0.7) ----

/** `popup`: the button opens a window or a dialog (aria-haspopup), so a screen reader says so. */
export function iconButton(o: { label: string; icon: TemplateResult; name?: string; style?: string; onClick?: (e: Event) => void; id?: string; disabled?: boolean; help?: string; pressed?: boolean; popup?: boolean }) {
  const popup = o.popup ? "dialog" : nothing;
  if (o.name == null) {
    return html`<button type="button" id=${o.id ?? nothing} aria-label=${o.label} data-help=${o.help ?? nothing} aria-haspopup=${popup} ?disabled=${o.disabled} aria-pressed=${o.pressed == null ? nothing : String(o.pressed)} @click=${o.onClick} style="width: 48px; height: 48px; background: none; border: 0; color: #9a9a9a${o.style ? "; " + o.style : ""}">${o.icon}</button>`;
  }
  return html`<button type="button" id=${o.id ?? nothing} aria-label=${o.label} data-help=${o.help ?? nothing} aria-haspopup=${popup} ?disabled=${o.disabled} aria-pressed=${o.pressed == null ? nothing : String(o.pressed)} @click=${o.onClick} style="width: 64px; height: 56px; padding: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; background: none; border: 0; color: #b8b8b8${o.style ? "; " + o.style : ""}"><span style="width: 40px; height: 40px; display: flex; align-items: center; justify-content: center">${o.icon}</span><span style="font-size: 11px; line-height: 12px; opacity: 0.92">${o.name}</span></button>`;
}

export function playButton(o: { playing: boolean; label: string; onClick: () => void; id?: string; style?: string; accent?: string; help?: string }) {
  return html`<button type="button" id=${o.id ?? nothing} aria-label=${o.label} data-help=${o.help ?? nothing} @click=${o.onClick} style="width: 66px; height: 66px; border-radius: 14px; background: ${o.accent ?? "#ff5722"}; border: 0; color: #fff; display: flex; align-items: center; justify-content: center${o.style ? "; " + o.style : ""}">${o.playing ? stopIcon : playIcon}</button>`;
}

export function closeButton(label: string, onClick: () => void, style = "") {
  return html`<button type="button" class="mt-close" aria-label=${label} title=${label} @click=${onClick} style="flex-shrink: 0; width: 40px; height: 40px; padding: 0; border: 0; border-radius: 50%; background: none; color: #bdbdbd; display: flex; align-items: center; justify-content: center${style ? "; " + style : ""}">${closeIcon}</button>`;
}

export function moreButton(label: string, onClick: (e: Event) => void) {
  return html`<button type="button" aria-label=${label} aria-haspopup="menu" @click=${(e: Event) => { e.stopPropagation(); onClick(e); }} style="width: 44px; height: 44px; padding: 0; background: none; border: 0; color: #f2f2f2; display: flex; align-items: center; justify-content: center; flex-shrink: 0">${moreIcon}</button>`;
}

// ---- Controls (0.0.8, 0.0.12 to 0.0.15) ----

export function switchMark(on: boolean, style = "") {
  return on
    ? html`<span aria-hidden="true" style="flex-shrink:0;width:40px;height:22px;border-radius:11px;background:#6bb7d9;position:relative;${style}"><span style="position:absolute;top:3px;right:3px;width:16px;height:16px;border-radius:50%;background:#1c1b1a"></span></span>`
    : html`<span aria-hidden="true" style="flex-shrink:0;width:40px;height:22px;border-radius:11px;background:#4a4845;position:relative;${style}"><span style="position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:50%;background:#bdbdbd"></span></span>`;
}

export function checkboxMark(on: boolean) {
  return html`<span aria-hidden="true" style="width: 22px; height: 22px; box-sizing: border-box; flex-shrink: 0; display: flex; align-items: center; justify-content: center; border-radius: 3px; ${on ? "background: #6bb7d9" : "border: 2px solid #9a9a9a"}">${on ? html`<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#1c1b1a" stroke-width="2.2"><path d="M3 8.5l3.2 3.2L13 4.8"></path></svg>` : nothing}</span>`;
}

export function segmented<T extends string>(o: { label: string; options: { value: T; text: string }[]; selected: T; onChange: (v: T) => void; style?: string }) {
  return html`<div role="radiogroup" aria-label=${o.label} style="display: grid; grid-template-columns: repeat(${o.options.length}, 1fr); height: 48px; box-sizing: border-box; border: 1px solid #5a5853; border-radius: 24px; overflow: hidden${o.style ? "; " + o.style : ""}">${o.options.map((opt, i) => {
    const on = opt.value === o.selected;
    return html`<button type="button" role="radio" aria-checked=${String(on)} @click=${() => o.onChange(opt.value)} style="padding: 0; border: 0; ${i ? "border-left: 1px solid #5a5853; " : ""}background: ${on ? "#6bb7d9" : "transparent"}; color: ${on ? "#1c1b1a" : "#e6e6e6"}; font-size: 15px">${opt.text}</button>`;
  })}</div>`;
}

export function swatch(hex: string, size = 28, style = "") {
  return html`<span aria-hidden="true" style="width: ${size}px; height: ${size}px; box-sizing: border-box; flex-shrink: 0; border-radius: 50%; background: ${hex}; border: 2px solid rgba(255,255,255,.25)${style ? "; " + style : ""}"></span>`;
}

/** 0.0.11: what is left of the count-in, in Pause's place. */
export function countdown(value: string, label: string) {
  const size = ({ 1: 34, 2: 34, 3: 30, 4: 22 } as Record<number, number>)[value.length] ?? 17;
  return html`<div role="timer" aria-label=${label} style="width: 48px; height: 48px; display: flex; align-items: center; justify-content: center; font-size: ${size}px; font-weight: 500; line-height: 1; white-space: nowrap; color: #ff5722; font-variant-numeric: tabular-nums">${value}</div>`;
}

export const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export const coarse = () => matchMedia("(pointer: coarse)").matches;
