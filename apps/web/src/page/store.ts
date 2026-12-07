// One source of truth for the page (UI-SPEC §8, State): the preferences, the current state, the
// library and what is open. Screens read it and call the app's actions; a change notifies them.
// What moves with the sound (lights, counters) is not here but in the clock (clock.ts).

import type { ReactiveController, ReactiveControllerHost } from "lit";
import { defaultPrefs, defaultState, type CurrentState, type Prefs, type Preset, type Setlist } from "../shared/model.js";

export type Tab = "metronome" | "pattern" | "library";
export type Transport = "idle" | "playing" | "paused" | "waiting";

export interface Snack {
  id: number;
  message: string;
  name?: string;
  action?: string;
  onAction?: () => void;
}

/** A window over the view (0.9.2), in place of a sheet or a screen that opens on top. */
export type WindowKind =
  | { kind: "trainer" } | { kind: "timer" } | { kind: "volume" } | { kind: "polyrhythm" }
  | { kind: "menu"; tab: "general" | "preferences"; screen: MenuScreen | null }
  | { kind: "presetEditor"; presetId: string | null; fromSetlist?: string | null }
  | { kind: "setlistEditor"; setlistId: string | null }
  | { kind: "chooser"; setlistId: string | null }
  | { kind: "liveSetlist" }
  | { kind: "rhythm" }
  | { kind: "shortcuts" };

export type MenuScreen =
  | "export" | "help" | "about" | "shortcuts" | "soundSet" | "customSound" | "mySounds" | "latency"
  | "colours" | "percentages" | "keys" | "midi";

export interface Live {
  setlistId: string;
  index: number; // the cursor: the item highlighted
  queued: number | null; // a jump made while playing, waiting for the bar
  waitLeft: number; // seconds left of the pause between items, in WAITING
  setlistSeconds: number; // the setlist time kept across runs and stops
}

export interface Ui {
  tab: Tab;
  window: WindowKind | null;
  /** A window opened over another: a sheet over the preset editor, the chooser over the setlist
   *  editor, the rhythm editor over the preset editor (4.3.1.1). */
  sub: WindowKind | null;
  /** The rhythm editor (2.1), a state of the Pattern tab. */
  editor: boolean;
  collapsed: boolean;
  fullScreen: boolean;
  slider: boolean;
  libraryTab: "presets" | "setlists";
  librarySearch: string;
  chosenSetlist: string | null;
  live: Live | null;
  onboarding: number | null; // the page shown, 0 to 3
  snack: Snack | null;
  locked: boolean; // open in another tab
}

export interface Library { presets: Preset[]; setlists: Setlist[]; unreadable: number }

export interface S {
  ready: boolean;
  prefs: Prefs;
  state: CurrentState;
  library: Library;
  ui: Ui;
  transport: Transport;
  storage: "opfs" | "memory";
  soundReady: boolean;
  error: string | null;
}

type Listener = () => void;

class Store {
  s: S = {
    ready: false,
    prefs: defaultPrefs(),
    state: defaultState(),
    library: { presets: [], setlists: [], unreadable: 0 },
    ui: {
      tab: "metronome", window: null, sub: null, editor: false, collapsed: false, fullScreen: false, slider: false,
      libraryTab: "presets", librarySearch: "", chosenSetlist: null, live: null, onboarding: null, snack: null,
      locked: false,
    },
    transport: "idle",
    storage: "opfs",
    soundReady: false,
    error: null,
  };
  private listeners = new Set<Listener>();
  private queued = false;

  subscribe(fn: Listener) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  /** Changes the state and tells every screen once, at the next microtask. */
  set(patch: Partial<S>) {
    this.s = { ...this.s, ...patch };
    this.notify();
  }
  ui(patch: Partial<Ui>) {
    this.s = { ...this.s, ui: { ...this.s.ui, ...patch } };
    this.notify();
  }

  private notify() {
    if (this.queued) return;
    this.queued = true;
    queueMicrotask(() => {
      this.queued = false;
      for (const fn of this.listeners) fn();
    });
  }
}

export const store = new Store();

/** A Lit controller that draws its element again whenever the store changes. */
export class StoreController implements ReactiveController {
  private off: (() => void) | null = null;
  constructor(private host: ReactiveControllerHost) { host.addController(this); }
  hostConnected() { this.off = store.subscribe(() => this.host.requestUpdate()); }
  hostDisconnected() { this.off?.(); this.off = null; }
}
