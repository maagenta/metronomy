// The rows of sheets, windows and Preferences (views.md §0.5, §0.7, §0.8), as Lit templates.

import { t } from "../../strings.js";
import { checkboxMark, chevron, html, nothing, segmented, switchMark, type TemplateResult } from "./base.js";
import "./controls.js";

export const REST_ICON = html`<svg width="24" height="24" viewBox="290 0 480 1190" fill="#6bb7d9" aria-hidden="true" style="flex-shrink:0"><path d="M502 19 C490 20 479 28 476 36 C473 46 479 62 485 75 L562 249 C570 270 575 284 572 296 C569 306 560 314 551 324 L344 523 C335 533 331 542 332 544 C332 551 335 555 535 822 C496 814 459 811 429 817 C391 824 359 841 335 870 C313 896 303 924 303 947 C303 975 314 1003 337 1032 C371 1077 421 1128 457 1160 C469 1170 480 1174 490 1170 C501 1166 506 1156 503 1145 C498 1125 476 1084 457 1044 C445 1017 440 993 443 970 C446 947 457 930 475 919 C492 909 514 907 539 911 C581 918 625 929 653 938 C671 944 684 953 697 949 C707 946 710 936 707 924 C704 911 692 888 680 863 L560 622 C553 604 550 588 555 572 C559 559 569 549 580 537 L745 375 C752 368 757 362 756 357 C755 350 750 344 744 337 L514 27 C509 21 505 19 502 19 Z"></path></svg>`;

/** 0.5.7 Preference row: a title, a subtitle, and a value, a switch, › or both (split, as MIDI's). */
export function prefRow(o: {
  label: string; detail?: string; value?: string; on?: boolean; link?: () => void; onToggle?: (on: boolean) => void;
  onClick?: () => void; icon?: TemplateResult; help?: string; disabled?: boolean; style?: string;
}): TemplateResult {
  const detail = o.detail ? html`<div style="margin-top:4px;font-size:14px;color:${o.disabled ? "#5f5d59" : "#9a9a9a"}">${o.detail}</div>` : nothing;
  const title = html`<div style="flex:1;min-width:0"><div style="font-size:18px;color:${o.disabled ? "#5f5d59" : "#f2f2f2"}">${o.label}</div>${detail}</div>`;
  const row = "display:flex;align-items:center;gap:12px;min-height:60px;padding:8px 20px;box-sizing:border-box;width:100%;text-align:left;background:none;border:0;color:inherit;font:inherit";
  if (o.onToggle && o.link) {
    // Split: the text opens the screen; the switch, behind a divider, turns it on or off.
    return html`<div style="display:flex;align-items:center;${o.style ?? ""}" data-help=${o.help ?? nothing}>
      <button type="button" class="mt-row" @click=${o.link} style="${row};flex:1;padding-right:8px">${o.icon ?? nothing}${title}</button>
      <span aria-hidden="true" style="flex-shrink:0;width:1px;height:32px;background:#4a4845;margin-right:4px"></span>
      <button type="button" role="switch" aria-checked=${String(!!o.on)} aria-label=${o.label} @click=${() => o.onToggle!(!o.on)} style="background:none;border:0;padding:14px 20px 14px 8px">${switchMark(!!o.on)}</button>
    </div>`;
  }
  if (o.onToggle) {
    return html`<button type="button" class="mt-row" role="switch" aria-checked=${String(!!o.on)} ?disabled=${o.disabled} data-help=${o.help ?? nothing} @click=${() => o.onToggle!(!o.on)} style="${row};${o.style ?? ""}">${o.icon ?? nothing}${title}${switchMark(!!o.on, o.disabled ? "opacity:.4" : "")}</button>`;
  }
  const action = o.link ?? o.onClick;
  const end = o.link ? chevron : o.value != null ? html`<span style="flex-shrink:0;font-size:15px;color:${o.disabled ? "#5f5d59" : "#6bb7d9"}">${o.value}</span>` : nothing;
  if (!action) return html`<div style="${row};${o.style ?? ""}" data-help=${o.help ?? nothing}>${o.icon ?? nothing}${title}${end}</div>`;
  return html`<button type="button" class="mt-row" ?disabled=${o.disabled} data-help=${o.help ?? nothing} @click=${action} style="${row};${o.style ?? ""}">${o.icon ?? nothing}${title}${end}</button>`;
}

/** 0.5.2 Group header: the blue Lobster title over a group of rows. */
export const groupHeader = (text: string) =>
  html`<h3 style="margin: 0; padding: 20px 20px 6px; font-family: 'Lobster', cursive; font-weight: 400; font-size: 22px; color: #6bb7d9">${text}</h3>`;

/** 0.7.2 Length row: a number field and its units. */
export function lengthRow<U extends string>(o: {
  label: string; value: number; min: number; max: number; time?: boolean; units: { value: U; text: string }[]; unit: U;
  onValue: (v: number) => void; onUnit: (u: U) => void;
}) {
  return html`<div style="display: flex; align-items: center; justify-content: space-between; padding: 0 20px 12px">
    <mt-number-field .label=${o.label} .value=${o.value} .min=${o.min} .max=${o.max} .time=${!!o.time} @change=${(e: CustomEvent) => o.onValue(e.detail)}></mt-number-field>
    ${segmented({ label: t("unit_of", { name: o.label }), options: o.units, selected: o.unit, onChange: o.onUnit, style: "width: 170px; flex-shrink: 0" })}
  </div>`;
}

/** 0.7.3 Fields row, inline: the name at the left and the field at the right. */
export function fieldRow(o: { label: string; value: number; min: number; max: number; onValue: (v: number) => void; check?: (v: number) => string | null }) {
  return html`<div style="display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 0 20px 12px"><span aria-hidden="true" style="font-size: 16px">${o.label}</span>
    <mt-number-field .label=${o.label} .value=${o.value} .min=${o.min} .max=${o.max} .check=${o.check ?? null} @change=${(e: CustomEvent) => o.onValue(e.detail)}></mt-number-field></div>`;
}

/** 0.7.3 Fields row: fields side by side, each with its name above it. */
export function fieldsRow(fields: { label: string; value: number; min: number; max: number; onValue: (v: number) => void }[]) {
  return html`<div style="display: grid; grid-template-columns: repeat(${fields.length}, 1fr); gap: 12px; padding: 0 20px 12px">
    ${fields.map(f => html`<div><div aria-hidden="true" style="margin-bottom: 6px; font-size: 14px; color: #9a9a9a">${f.label}</div>
      <mt-number-field .label=${f.label} .value=${f.value} .min=${f.min} .max=${f.max} fieldStyle="width: 100%" @change=${(e: CustomEvent) => f.onValue(e.detail)}></mt-number-field></div>`)}
  </div>`;
}

/** 0.7.4 Choice row. */
export function choiceRow<U extends string>(o: { label: string; name?: string; options: { value: U; text: string }[]; selected: U; onChange: (u: U) => void }) {
  return html`<div style="display: flex; align-items: center; gap: 12px; padding: 0 20px 12px">
    ${o.name ? html`<span aria-hidden="true" style="flex-shrink: 0; font-size: 14px; color: #9a9a9a">${o.name}</span>` : nothing}
    ${segmented({ label: o.label, options: o.options, selected: o.selected, onChange: o.onChange, style: "flex: 1; min-width: 0" })}
  </div>`;
}

/** 0.7.5 Check row, with the percentage it mutes at the right. */
export function checkRow(o: { label: string; on: boolean; percent?: number; onToggle: (on: boolean) => void }) {
  return html`<button type="button" role="checkbox" aria-checked=${String(o.on)} @click=${() => o.onToggle(!o.on)} style="display: flex; align-items: center; gap: 12px; min-height: 48px; padding: 0 20px; box-sizing: border-box; width: 100%; background: none; border: 0; color: inherit; font: inherit; text-align: left">
    ${checkboxMark(o.on)}<span style="flex: 1; min-width: 0; font-size: 17px; color: #f2f2f2">${o.label}</span>
    ${o.percent != null ? html`<span style="flex-shrink: 0; font-size: 14px; color: #9a9a9a">${t("up_to")} <span style="font-size: 18px; color: #6bb7d9">${o.percent}%</span> ${t("of_time")}</span>` : nothing}
  </button>`;
}

/** 0.7.7 Fader row: a name at the left, which plays its sound, and a fader. */
export function faderRow(o: { label: string; value: number; color: string; onValue: (v: number) => void; onName?: () => void; nameLabel?: string }) {
  return html`<div style="display: flex; align-items: center; gap: 12px; padding: 0 20px 12px">
    ${o.onName ? html`<button type="button" aria-label=${o.nameLabel ?? o.label} @click=${o.onName} style="width: 110px; flex-shrink: 0; font-size: 16px; text-align: left; padding: 0; background: none; border: 0; color: inherit">${o.label}</button>`
      : html`<span style="width: 110px; flex-shrink: 0; font-size: 16px">${o.label}</span>`}
    <mt-slider .label=${o.label} .value=${o.value} .min=${0} .max=${150} .color=${o.color} .valuetext=${`${o.value} %`} @input=${(e: CustomEvent) => o.onValue(e.detail)} @change=${(e: CustomEvent) => o.onValue(e.detail)}></mt-slider>
  </div>`;
}

/** 0.8.1 Text field: the label on the top edge, a helper or an error under it. */
export function textField(o: { label: string; value: string; error?: string | null; helper?: string; surface?: string; placeholder?: string; onInput: (v: string) => void; onEnter?: () => void; autofocus?: boolean; style?: string; id?: string }) {
  const edge = o.error ? "#e57373" : "#5a5853";
  const tint = o.error ? "#e57373" : "#9a9a9a";
  const note = o.error ?? o.helper;
  return html`<div style="margin: 14px 16px 0; flex-shrink: 0; ${o.style ?? ""}">
    <label class="mt-field" style="position: relative; display: flex; align-items: center; height: 56px; box-sizing: border-box; border: 1px solid ${edge}; border-radius: 6px; padding: 0 16px">
      <span style="position: absolute; top: -9px; left: 12px; padding: 0 4px; background: ${o.surface ?? "#282725"}; font-size: 13px; color: ${tint}">${o.label}</span>
      <input type="text" id=${o.id ?? nothing} .value=${o.value} placeholder=${o.placeholder ?? ""} aria-label=${o.label} aria-invalid=${o.error ? "true" : "false"} ?autofocus=${o.autofocus}
        @input=${(e: Event) => o.onInput((e.target as HTMLInputElement).value)}
        @keydown=${(e: KeyboardEvent) => { e.stopPropagation(); if (e.key === "Enter") o.onEnter?.(); }}
        style="flex: 1; min-width: 0; padding: 0; background: none; border: 0; outline: none; color: #f2f2f2; font: inherit; font-size: 18px">
    </label>
    ${note ? html`<div style="margin: 6px 16px 0; font-size: 13px; color: ${o.error ? "#e57373" : "#9a9a9a"}">${note}</div>` : nothing}
  </div>`;
}

/** A filled blue button across the window, as Generate (2.2). */
export const wideButton = (text: string, onClick: () => void, disabled = false) =>
  html`<div style="padding: 0 20px 20px"><button type="button" ?disabled=${disabled} @click=${onClick} style="width: 100%; height: 48px; border: 0; border-radius: 24px; background: ${disabled ? "#4a4845" : "#6bb7d9"}; color: #1c1b1a; font: inherit; font-size: 16px; cursor: pointer">${text}</button></div>`;

export const note = (text: string, style = "") => html`<div style="padding: 0 20px 12px; font-size: 14px; color: #9a9a9a; line-height: 1.45; ${style}">${text}</div>`;
