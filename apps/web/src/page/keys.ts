// The keyboard and pedals (EX-1, EX-2, ADR-0053 items 6 to 10): the actions of Key mapping, under
// the switch Keyboard and pedals, on by default on the web, on the main screens and in live mode,
// never in a text field. The focused control comes first: the arrows go to the control that uses
// them; Space always plays and stops; Enter always presses the focused control. A held key acts
// once. And the web's own: 1, 2 and 3 open the tabs, ? lists the keys, Esc closes what is open.

import type { Action, KeyInput } from "../shared/model.js";
import { app } from "./app.js";
import { store } from "./store.js";

export const keyId = (k: KeyInput) => (typeof k === "string" ? k : `${k.shift ? "Shift+" : ""}${k.key}`);

export function actionFor(e: KeyboardEvent): Action | null {
  const id = `${e.shiftKey ? "Shift+" : ""}${e.code}`;
  const map = store.s.prefs.key_mapping;
  for (const [action, keys] of Object.entries(map) as [Action, KeyInput[]][]) {
    if (keys?.some(k => keyId(k) === id || (!e.shiftKey && k === e.code))) return action;
  }
  return null;
}

const typing = (el: Element | null) =>
  !!el && (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || (el as HTMLElement).isContentEditable);

/** Controls that use the arrows themselves while they have the focus. */
const usesArrows = (el: Element | null) =>
  !!el?.closest('[role="slider"], [role="spinbutton"], [role="listbox"], [role="grid"], [role="radiogroup"], [role="tablist"], [role="menu"], select');

/** Listening for a key to assign (5.2.6.1): the next key goes there instead. */
export let listener: ((e: KeyboardEvent) => void) | null = null;
export function listen(fn: ((e: KeyboardEvent) => void) | null) { listener = fn; }

export function installKeys() {
  document.addEventListener("keydown", e => {
    if (listener) { e.preventDefault(); e.stopPropagation(); listener(e); return; }
    const s = store.s;
    const ui = s.ui;
    if (e.key === "Escape") {
      if (document.querySelector("[data-dialog]")) { document.dispatchEvent(new CustomEvent("mt-escape")); return; }
      if (ui.window) { app.openWindow(null); return; }
      if (ui.fullScreen) { store.ui({ fullScreen: false }); return; }
      if (ui.slider) { store.ui({ slider: false }); return; }
      return;
    }
    if (typing(document.activeElement) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (store.s.ui.locked) return;
    const overlay = !!ui.window || !!document.querySelector("[data-dialog]") || ui.onboarding !== null || !s.ready;

    // The web's own keys.
    if (!overlay && !ui.live && !e.shiftKey && ["Digit1", "Digit2", "Digit3"].includes(e.code)) {
      app.setTab((["metronome", "pattern", "library"] as const)[Number(e.code.slice(5)) - 1]);
      e.preventDefault();
      return;
    }
    if ((e.key === "?" || (e.code === "Slash" && e.shiftKey)) && !overlay) {
      app.openWindow({ kind: "menu", tab: "general", screen: "shortcuts" });
      e.preventDefault();
      return;
    }

    if (!s.prefs.bluetooth_pedal_controls || overlay) return;
    const main = ui.live !== null || ui.tab !== "library";
    if (!main) return;
    const action = actionFor(e);
    if (!action) return;
    const arrow = e.code.startsWith("Arrow") || e.code === "PageUp" || e.code === "PageDown";
    if (arrow && !e.shiftKey && usesArrows(document.activeElement)) return;
    if (e.repeat) { e.preventDefault(); return; }
    const live = ui.live !== null;
    switch (action) {
      case "PLAY_STOP":
        e.preventDefault();
        if (live) { if (s.transport === "idle" || s.transport === "waiting") app.live.play(); else app.live.stop(); }
        else app.playStop();
        return;
      case "PREVIOUS_ITEM":
      case "NEXT_ITEM":
        if (!live) return; // the arrows alone keep their usual job outside live mode
        e.preventDefault();
        if (action === "PREVIOUS_ITEM") app.live.previous(); else app.live.next();
        return;
      case "TEMPO_UP_1": case "TEMPO_DOWN_1": case "TEMPO_UP_5": case "TEMPO_DOWN_5": {
        if (live) return;
        e.preventDefault();
        const by = { TEMPO_UP_1: 1, TEMPO_DOWN_1: -1, TEMPO_UP_5: 5, TEMPO_DOWN_5: -5 }[action];
        app.nudge(by, true);
        return;
      }
      case "TAP_TEMPO":
        if (live) return;
        e.preventDefault();
        app.tap();
        return;
      case "MUTE":
        e.preventDefault();
        app.setMuted(!s.state.muted);
        return;
    }
  }, true);
}
