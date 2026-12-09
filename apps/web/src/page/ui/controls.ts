// The subcomponents that hold a value a person changes: the slider (0.0.15), the number field
// (0.0.12) and the dropdown (0.0.16), as Lit elements, so that a slider being dragged is not drawn
// again under the finger (ADR-0040 item 1).

import { customElement, property, state } from "lit/decorators.js";
import { html, MtElement, nothing } from "./base.js";

/** 0.0.15 Slider: a track with its thumb, filled up to the value. `input` while dragged, `change`
 *  when let go; the arrows move it by `step`, Page Up and Page Down by ten steps. */
@customElement("mt-slider")
export class MtSlider extends MtElement {
  @property() label = "";
  @property({ type: Number }) value = 0;
  @property({ type: Number }) min = 0;
  @property({ type: Number }) max = 100;
  @property({ type: Number }) step = 1;
  @property() color = "#6bb7d9";
  @property() valuetext = "";
  @property() trackStyle = "";
  /** A value the knob is caught on while dragged near it, the sound's base on the pitch slider
   *  (5.2.2): a mark across the track, and the knob glows while it sits there. */
  @property({ type: Number }) notch: number | null = null;
  /** How near the notch the pointer catches the knob: a mouse or a pen, and a finger. A semitone
   *  is about 3.4 dp on a phone's pitch slider, so a finger can still reach D4 and Bb3 (UI-SPEC §9). */
  @property({ type: Number }) notchPx = 3;
  @property({ type: Number }) notchTouchPx = 6;
  @property({ type: Boolean }) disabled = false;
  @state() private dragging = false;
  /** Where the pointer holds the knob: drawn at once, whether or not the screen answers `input`. */
  @state() private dragValue = 0;

  private toValue(clientX: number): number {
    const r = this.querySelector("[role=slider]")!.getBoundingClientRect();
    const f = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
    const raw = this.min + f * (this.max - this.min);
    return Math.min(this.max, Math.max(this.min, Math.round(raw / this.step) * this.step));
  }

  /** The value under the pointer, caught on the notch when it is near enough. The arrow keys
   *  are not caught: they move by `step`, so the values beside the notch can still be chosen. */
  private at(e: PointerEvent): number {
    const v = this.toValue(e.clientX);
    if (this.notch == null) return v;
    const r = this.querySelector("[role=slider]")!.getBoundingClientRect();
    const notchX = r.left + ((this.notch - this.min) / (this.max - this.min)) * r.width;
    const near = e.pointerType === "touch" ? this.notchTouchPx : this.notchPx;
    return Math.abs(e.clientX - notchX) < near ? this.notch : v;
  }

  /** Where the knob is dragged to; a short buzz on a phone as it is caught on the notch. */
  private drag(e: PointerEvent) {
    const v = this.at(e);
    if (v === this.notch && this.dragValue !== this.notch && e.pointerType === "touch") navigator.vibrate?.(10);
    this.dragValue = v;
    this.dispatchEvent(new CustomEvent("input", { detail: v }));
  }

  private down = (e: PointerEvent) => {
    if (this.disabled) return;
    const el = e.currentTarget as HTMLElement;
    try { el.setPointerCapture(e.pointerId); } catch { /* a pointer the browser no longer knows */ }
    el.focus();
    this.dragValue = this.value;
    this.dragging = true;
    this.drag(e);
  };
  private move = (e: PointerEvent) => {
    if (this.dragging) this.drag(e);
  };
  private up = (e: PointerEvent) => {
    if (!this.dragging) return;
    this.dragging = false;
    const v = this.at(e);
    this.dispatchEvent(new CustomEvent("change", { detail: v }));
  };
  private key = (e: KeyboardEvent) => {
    if (this.disabled) return;
    const big = Math.max(this.step, (this.max - this.min) / 10);
    const by: Record<string, number> = { ArrowUp: this.step, ArrowRight: this.step, ArrowDown: -this.step, ArrowLeft: -this.step, PageUp: big, PageDown: -big };
    let v: number | null = null;
    if (e.key in by) v = this.value + by[e.key];
    else if (e.key === "Home") v = this.min;
    else if (e.key === "End") v = this.max;
    if (v === null) return;
    e.preventDefault();
    e.stopPropagation();
    v = Math.min(this.max, Math.max(this.min, Math.round(v / this.step) * this.step));
    this.dispatchEvent(new CustomEvent("change", { detail: v }));
  };

  protected override render() {
    const v = this.dragging ? this.dragValue : this.value;
    const pct = Math.max(0, Math.min(100, ((v - this.min) / (this.max - this.min || 1)) * 100));
    const color = this.disabled ? "#5f5d59" : this.color;
    const caught = this.notch != null && v === this.notch;
    const notchPct = this.notch == null ? 0 : ((this.notch - this.min) / (this.max - this.min || 1)) * 100;
    return html`<div role="slider" tabindex=${this.disabled ? -1 : 0} aria-label=${this.label} aria-valuemin=${this.min} aria-valuemax=${this.max} aria-valuenow=${v} aria-valuetext=${this.valuetext || nothing} aria-disabled=${this.disabled ? "true" : nothing}
      @pointerdown=${this.down} @pointermove=${this.move} @pointerup=${this.up} @pointercancel=${this.up} @keydown=${this.key}
      style="position: relative; height: 40px; flex: 1; min-width: 0; touch-action: none; cursor: ${this.disabled ? "default" : "pointer"}; ${this.trackStyle}">
      <div style="position: absolute; left: 0; right: 0; top: 18px; height: 4px; border-radius: 2px; background: #5a5853"></div>
      <div style="position: absolute; left: 0; width: ${pct}%; top: 18px; height: 4px; border-radius: 2px; background: ${color}"></div>
      ${this.notch == null ? nothing : html`<div aria-hidden="true" style="position: absolute; left: ${notchPct}%; top: 13px; width: 2px; height: 14px; margin-left: -1px; background: ${caught ? color : "#9a9a9a"}; pointer-events: none"></div>`}
      <div style="position: absolute; left: ${pct}%; top: 11px; width: 18px; height: 18px; margin-left: -9px; border-radius: 50%; background: ${color}; box-shadow: ${caught ? `0 0 0 5px color-mix(in srgb, ${color} 35%, transparent)` : "none"}"></div>
    </div>`;
  }
}

/** 0.0.12 Number field: a whole number, or a time as 00:00 with `time`. An empty or invalid
 *  entry is rejected and the old value kept (UI-SPEC §4.2); `change` with the new value. */
@customElement("mt-number-field")
export class MtNumberField extends MtElement {
  @property() label = "";
  @property({ type: Number }) value = 0;
  @property({ type: Number }) min = 0;
  @property({ type: Number }) max = 999;
  @property({ type: Boolean }) time = false;
  @property() fieldStyle = "";
  @property({ type: Boolean }) disabled = false;
  /** Validates beyond the range: returns an error to show, or null. */
  @property({ attribute: false }) check: ((v: number) => string | null) | null = null;
  @state() private error: string | null = null;

  private text(v: number) {
    if (!this.time) return String(v);
    const p2 = (n: number) => String(n).padStart(2, "0");
    return `${p2(Math.floor(v / 60))}:${p2(v % 60)}`;
  }

  private parse(s: string): number | null {
    const t = s.trim();
    if (this.time) {
      const m = /^(\d{1,2}):(\d{1,2})$/.exec(t);
      let v: number;
      if (m) { if (Number(m[2]) > 59) return null; v = Number(m[1]) * 60 + Number(m[2]); }
      else if (/^\d{1,4}$/.test(t)) v = Number(t);
      else return null;
      return v >= this.min && v <= this.max ? v : null;
    }
    if (!/^\d+$/.test(t)) return null;
    const v = Number(t);
    return v >= this.min && v <= this.max ? v : null;
  }

  private commit = (e: Event) => {
    // The input's own change event stops here: the field's is the one with the value.
    e.stopPropagation();
    const input = e.target as HTMLInputElement;
    const v = this.parse(input.value);
    const problem = v === null ? "range" : this.check?.(v) ?? null;
    if (v === null || problem) {
      this.error = problem;
      input.value = this.text(this.value);
      this.dispatchEvent(new CustomEvent("reject", { detail: problem, bubbles: true }));
      return;
    }
    this.error = null;
    input.value = this.text(v);
    if (v !== this.value) this.dispatchEvent(new CustomEvent("change", { detail: v }));
  };

  /** Focuses the field and selects what it holds. */
  override focus() { const i = this.querySelector("input"); i?.focus(); i?.select(); }

  protected override render() {
    return html`<label style="width: 78px; height: 48px; box-sizing: border-box; border: 1px solid ${this.error ? "#e5484d" : "#5a5853"}; border-radius: 4px; display: flex; align-items: center; justify-content: center; padding: 0 8px; flex-shrink: 0; ${this.fieldStyle}">
      <input type="text" inputmode="numeric" .value=${this.text(this.value)} aria-label=${this.label} ?disabled=${this.disabled}
        @change=${this.commit} @keydown=${(e: KeyboardEvent) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); e.stopPropagation(); }}
        @focus=${(e: Event) => (e.target as HTMLInputElement).select()}
        style="flex: 1; min-width: 0; width: 100%; padding: 0; background: none; border: 0; outline: none; color: ${this.disabled ? "#5f5d59" : "#f2f2f2"}; font: inherit; font-size: 20px; text-align: center"></label>`;
  }
}

/** 0.0.16 Dropdown: the chosen value; a click opens its options as a grid of four columns. Past
 *  the bottom of the screen it opens above the whole column, when there is more room there. */
@customElement("mt-dropdown")
export class MtDropdown extends MtElement {
  @property() label = "";
  @property({ type: Array }) options: (number | string)[] = [];
  @property() selected: number | string = 1;
  @property() buttonStyle = "";
  @property({ type: Boolean }) disabled = false;
  @state() private open = false;
  static width = 190;

  private toggle = (e: Event) => {
    e.stopPropagation();
    if (this.disabled) return;
    document.querySelectorAll("mt-dropdown").forEach(d => { if (d !== this) (d as MtDropdown).close(); });
    this.open = !this.open;
    if (this.open) {
      this.updateComplete.then(() => this.fit());
      setTimeout(() => document.addEventListener("click", this.outside), 0);
    }
  };
  private outside = (e: Event) => { if (!this.contains(e.target as Node)) this.close(); };
  close() { this.open = false; document.removeEventListener("click", this.outside); }

  private choose(o: number | string) {
    this.close();
    this.dispatchEvent(new CustomEvent("change", { detail: o }));
    this.querySelector("button")?.focus();
  }

  private keys = (e: KeyboardEvent) => {
    if (!this.open) return;
    const items = [...this.querySelectorAll<HTMLElement>("li")];
    const at = items.indexOf(document.activeElement as HTMLElement);
    const by: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 4, ArrowUp: -4 };
    if (e.key === "Escape") { e.stopPropagation(); this.close(); this.querySelector("button")?.focus(); return; }
    if (e.key in by) {
      e.preventDefault();
      e.stopPropagation();
      const next = items[Math.max(0, Math.min(items.length - 1, (at < 0 ? this.options.indexOf(this.selected) : at) + by[e.key]))];
      next?.focus({ preventScroll: true });
    }
  };

  /** Fits an open list in what the screen shows (0.0.16): under its button, or above the whole
   *  column the button sits in when there is more room there; fixed to the window, so a window
   *  that scrolls (0.9.2) does not cut it. A list that still does not fit shrinks and scrolls. */
  private fit() {
    const list = this.querySelector<HTMLElement>("[role=listbox]");
    if (!list) return;
    const margin = 8, smallest = 48, gap = 12;
    const button = this.querySelector("button")!.getBoundingClientRect();
    const column = (this.parentElement ?? this).getBoundingClientRect();
    const vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight;
    list.style.position = "fixed";
    list.style.maxHeight = "";
    list.style.bottom = "auto";
    const width = Math.min(MtDropdown.width, vw - 2 * margin);
    list.style.width = `${width}px`;
    list.style.left = `${Math.max(margin, Math.min(vw - margin - width, button.left + button.width / 2 - width / 2))}px`;
    const height = list.getBoundingClientRect().height;
    const below = vh - margin - (button.bottom + 4);
    const above = column.top - gap - margin;
    if (height <= below || below >= above) {
      list.style.top = `${button.bottom + 4}px`;
      if (height > below) list.style.maxHeight = `${Math.max(smallest, below)}px`;
    } else {
      const h = Math.min(height, above);
      list.style.top = `${column.top - gap - h}px`;
      if (height > above) list.style.maxHeight = `${Math.max(smallest, above)}px`;
    }
    // A transformed ancestor (the window, 0.9.2) is what `fixed` is placed against: correct by it.
    const want = { left: parseFloat(list.style.left), top: parseFloat(list.style.top) };
    const got = list.getBoundingClientRect();
    list.style.left = `${want.left - (got.left - want.left)}px`;
    list.style.top = `${want.top - (got.top - want.top)}px`;
    (list.querySelector('[aria-selected="true"]') as HTMLElement | null)?.focus({ preventScroll: true });
  }

  override disconnectedCallback() { super.disconnectedCallback(); document.removeEventListener("click", this.outside); }

  protected override render() {
    return html`<div style="position: relative; display: flex; justify-content: center" @keydown=${this.keys}>
      <button type="button" aria-haspopup="listbox" aria-expanded=${String(this.open)} aria-label="${this.label}, ${this.selected}" ?disabled=${this.disabled} @click=${this.toggle}
        style="padding: 0; background: none; border: 0; color: ${this.disabled ? "#5f5d59" : "#f2f2f2"}; font: inherit; font-size: 30px; margin-top: 10px; text-box: trim-end cap alphabetic; cursor: pointer; ${this.buttonStyle}">${this.selected}</button>
      ${this.open ? html`<ul role="listbox" aria-label=${this.label} style="display: grid; position: absolute; top: 46px; left: 0; box-sizing: border-box; width: ${MtDropdown.width}px; overflow: auto; grid-template-columns: repeat(4, 41px); gap: 0 4px; margin: 0; padding: 6px; list-style: none; background: #2f2e2c; border: 1px solid #5a5853; border-radius: 4px; z-index: 30">
        ${this.options.map(o => {
          const on = o === this.selected;
          return html`<li role="option" tabindex="-1" aria-selected=${String(on)} @click=${(e: Event) => { e.stopPropagation(); this.choose(o); }} @keydown=${(e: KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); this.choose(o); } }}
            style="box-sizing: border-box; padding: 8px 0; text-align: center; font-size: 18px; border-radius: 8px; border: 1px solid ${on ? "#6bb7d9" : "transparent"}; color: ${on ? "#6bb7d9" : "#f2f2f2"}; cursor: pointer">${o}</li>`;
        })}
      </ul>` : nothing}
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "mt-slider": MtSlider;
    "mt-number-field": MtNumberField;
    "mt-dropdown": MtDropdown;
  }
}
