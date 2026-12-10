// The app's actions: what the screens call. It keeps the store, tells tickwave through its
// setters (DOMAIN §6), persists the current state and the preferences, and follows the run: the
// transport state (UI-SPEC §3), the timer's end, the speed trainer (ADR-0022) and live mode
// (ADR-0020, in live.ts).

import type { EnginePreset } from "../shared/messages.js";
import {
  bpmOf, clamp, clone, defaultCountIn, defaultMixer, defaultMute, defaultSpeedTrainer, defaultState,
  defaultTimer, MICRO, uuid, type CountIn, type CurrentState, type Mixer, type Mode, type MuteSpec,
  type Prefs, type Preset, type SpeedTrainerSpec, type TimerSpec,
} from "../shared/model.js";
import {
  cycleBeat, formatPattern, parsePattern, polyrhythm, resetPattern, setBeats, setClicks, standardPattern,
  toggleCell, tryParse, type Pattern,
} from "../shared/pattern.js";
import { readPrefs, readState } from "../shared/prefs.js";
import { customSpec, soundSpec, type SoundSpec } from "../shared/sounds.js";
import { freeName, sameName } from "../shared/validate.js";
import { t } from "../strings.js";
import { announce } from "./announce.js";
import { Clock, type Visual } from "./clock.js";
import { Engine, type Position } from "./engine.js";
import { bpmText, presetSummary } from "./format.js";
import { Live } from "./live.js";
import { Media } from "./media.js";
import { store, type Library, type Snack, type Tab, type WindowKind } from "./store.js";
import { Trainer } from "./trainer.js";
import { WorkerClient } from "./worker-client.js";

const URLS = { tickwave: new URL("tickwave.wasm", location.href).href, sqlite: new URL("sqlite3.wasm", location.href).href, sounds: new URL("sounds/", location.href).href };

export class App {
  readonly engine = new Engine();
  readonly worker = new WorkerClient();
  readonly clock = new Clock(this.engine);
  readonly trainer = new Trainer(this);
  readonly live = new Live(this);
  readonly media = new Media(this);
  /** The app called stop(): an Ended mark is then the app's, not the timer's (UI-SPEC §3.1). */
  private stopping = false;
  /** A timer ended the run at this frame; the screen stops when it is heard. */
  private endFrame: number | null = null;
  private soundWaiters: (() => void)[] = [];
  private saveTimer = 0;
  private prefsTimer = 0;
  private snackTimer = 0;
  private snackId = 0;
  private keepAsked = false;

  get s() { return store.s; }
  get prefs() { return store.s.prefs; }
  get state() { return store.s.state; }

  // ---- Start ----

  async boot() {
    try {
      const channel = new MessageChannel();
      this.worker.givePort(channel.port1);
      const init = await this.worker.call<{ prefs: unknown; state: unknown; library: Library; storage: "opfs" | "memory" }>("init", URLS, 48000);
      window.__mtLoader?.step(55, 80); // the database is open; the sound engine next
      const prefs = readPrefs(init.prefs);
      const state = readState(init.state);
      if (state.loadedPresetId && !init.library.presets.some(p => p.id === state.loadedPresetId)) state.loadedPresetId = null;
      store.set({ prefs, state, library: init.library, storage: init.storage });
      store.ui({ tab: state.mode === "Advanced" ? "pattern" : "metronome" });
      this.engine.latencyOffsetMs = prefs.latency_offset_web_ms;
      this.engine.onMarks = () => this.onMarks();
      this.engine.onSound = (kind, code) => {
        if (kind === "set") {
          store.set({ soundReady: true });
          this.soundWaiters.splice(0).forEach(fn => fn());
        } else if (code === 2) console.warn("A preview could not play");
      };
      await this.engine.init(prefs.audio_buffer_profile, channel.port2);
      window.__mtLoader?.step(80, 92);
      await this.worker.call("rate", this.engine.sampleRate);
      this.clock.pattern = () => this.patternPlaying();
      this.clock.onFrame = frame => this.onFrame(frame);
      this.pushAll();
      this.applySound();
      store.set({ ready: true });
      // The loader goes once the sound is ready too, so the first Play is heard at once; at most
      // 1.5 s after, as Play waits for it (UI-SPEC §8, Loading).
      window.__mtLoader?.step(92, 99);
      this.waitForSound().then(() => window.__mtLoader?.done());
      if (!prefs.onboarding_completed) store.ui({ onboarding: 0 });
      if (init.library.unreadable > 0) this.snack(t("presets_unreadable", { n: init.library.unreadable }));
      if (init.storage === "memory") this.snack(t("storage_memory"));
      this.media.init();
      if (prefs.midi_control) import("./midi.js").then(m => m.midi.open());
    } catch (err) {
      window.__mtLoader?.hide();
      const message = String((err as Error)?.message ?? err);
      if (message === "locked") store.ui({ locked: true });
      else store.set({ error: message });
      console.error(err);
    }
  }

  // ---- What tickwave is told (DOMAIN §6) ----

  /** The active mode's pattern on the main screen. */
  pattern(): Pattern {
    const st = this.state;
    return parsePattern(st.mode === "Advanced" ? st.advanced ?? st.standard : st.standard);
  }

  /** What is sounding: live mode's item, or the main screen's pattern. */
  patternPlaying(): Pattern {
    return this.live.patternPlaying() ?? this.pattern();
  }

  pushAll() {
    const st = this.state, e = this.engine;
    if (this.s.ui.live) return;
    e.send({ t: "tempo", micro: st.tempo });
    e.send({ t: "percent", v: st.tempoPercent });
    e.send({ t: "pattern", text: formatPattern(this.pattern()) });
    e.send({ t: "countIn", ...st.countIn });
    e.send({ t: "timer", timer: st.timer });
    e.send({ t: "mute", mute: st.mute.enabled ? st.mute : null });
    this.pushMix();
    e.send({ t: "pan", pan: this.prefs.pan });
  }

  pushMix() {
    const st = this.state, e = this.engine;
    e.send({ t: "volume", v: st.muted ? 0 : st.masterVolume });
    e.send({ t: "fader", type: 0, v: st.mixer.accent });
    e.send({ t: "fader", type: 1, v: st.mixer.beat });
    e.send({ t: "fader", type: 2, v: st.mixer.subdivision });
  }

  soundSpec(): SoundSpec {
    return soundSpec(this.prefs);
  }

  /** The sound for the next run: prepared by the Worker and sent to the worklet (ADR-0057). */
  applySound() {
    store.set({ soundReady: false });
    this.worker.call("setSound", this.soundSpec()).catch(err => {
      console.error(err);
      store.set({ soundReady: true });
    });
  }

  private waitForSound(): Promise<void> {
    if (this.s.soundReady) return Promise.resolve();
    return new Promise(resolve => {
      this.soundWaiters.push(resolve);
      setTimeout(resolve, 1500);
    });
  }

  preview(spec: SoundSpec, type: 0 | 1 | 2 | "set") {
    if (this.s.transport !== "idle") return; // only while stopped (ADR-0023)
    this.engine.start().catch(() => {});
    this.worker.call("preview", spec, type).catch(() => {});
  }

  /** The current state changed: kept continuously (DP-6). */
  setState(patch: Partial<CurrentState>, persist = true) {
    store.set({ state: { ...this.state, ...patch } });
    if (persist && !this.draft) {
      clearTimeout(this.saveTimer);
      this.saveTimer = window.setTimeout(() => this.worker.call("kvSet", "state", this.state).catch(() => {}), 300);
    }
  }

  setPrefs(patch: Partial<Prefs>) {
    const before = this.prefs;
    const prefs = { ...before, ...patch };
    store.set({ prefs });
    clearTimeout(this.prefsTimer);
    this.prefsTimer = window.setTimeout(() => this.worker.call("kvSet", "prefs", this.prefs).catch(() => {}), 100);
    if ("pan" in patch) this.engine.send({ t: "pan", pan: prefs.pan });
    if ("latency_offset_web_ms" in patch) this.engine.latencyOffsetMs = prefs.latency_offset_web_ms;
    if ("max_bpm" in patch && this.state.tempo > prefs.max_bpm * MICRO) this.setTempo(prefs.max_bpm);
    const soundKeys: (keyof Prefs)[] = ["sound_set", "custom_accent_sound", "custom_beat_sound", "custom_subdivision_sound", "custom_accent_hz", "custom_beat_hz", "custom_subdivision_hz", "custom_accent_length_ms", "custom_beat_length_ms", "custom_subdivision_length_ms", "my_sets", "my_sounds"];
    if (soundKeys.some(k => k in patch) && JSON.stringify(soundSpec(before)) !== JSON.stringify(soundSpec(prefs))) this.applySound();
  }

  // ---- Transport (UI-SPEC §3) ----

  get playing() { return this.s.transport !== "idle"; }

  async play() {
    if (this.s.ui.live) return this.live.play();
    await this.engine.start();
    if (await this.reopenIfNeeded()) this.pushAll();
    await this.waitForSound();
    this.pushAll();
    this.startRun();
    this.trainer.start();
  }

  /** Starts a run that is already set up in the engine. */
  startRun() {
    this.stopping = false;
    this.endFrame = null;
    this.engine.clearMarks();
    this.engine.send({ t: "play" });
    store.set({ transport: "playing" });
    this.clock.start();
    this.media.playing();
  }

  stop() {
    if (this.s.ui.live) return this.live.stop();
    this.endRun(false);
  }

  /** Back to IDLE: the counters and the elapsed time to 1 and 00:00, or kept (TM-9). */
  endRun(byTimer: boolean, keepOverride?: boolean) {
    if (!byTimer) {
      this.stopping = true;
      this.engine.send({ t: "stop" });
    }
    this.trainer.stop();
    const keep = keepOverride ?? (!this.s.ui.live && this.prefs.keep_counters_after_stop);
    let kept: Visual | null = null;
    if (keep) {
      const ended = this.engine.all().reverse().find(m => m.state === 2);
      kept = ended ? this.clock.compute(ended.markFrame) : this.clock.v;
    }
    this.clock.stop(kept);
    store.set({ transport: "idle" });
    this.endFrame = null;
    this.media.stopped();
  }

  pauseResume() {
    if (this.s.ui.live) return this.live.pauseResume();
    const tr = this.s.transport;
    if (tr === "playing") {
      if (this.clock.v.countIn) return; // no pause during a count-in (UI-SPEC §3)
      this.engine.send({ t: "pause" });
      store.set({ transport: "paused" });
      this.media.paused();
    } else if (tr === "paused") {
      this.engine.send({ t: "resume" });
      store.set({ transport: "playing" });
      this.media.playing();
    }
  }

  playStop() {
    if (this.playing && this.s.transport !== "waiting") this.stop();
    else this.play();
  }

  /** The Audio buffer applies at the next start: the context is made again while stopped. */
  private async reopenIfNeeded(): Promise<boolean> {
    const profile = this.prefs.audio_buffer_profile;
    // Only when the profile changed: the Worker takes the port it is given at once, so a port given
    // and then closed would leave it sending every new sound nowhere.
    if (!this.engine.ctx || profile === this.engine.bufferProfile) return false;
    const channel = new MessageChannel();
    this.worker.givePort(channel.port1);
    await this.engine.reopen(profile, channel.port2);
    await this.worker.call("rate", this.engine.sampleRate);
    this.applySound();
    await this.engine.start();
    return true;
  }

  /** A new mark: what reacts to it reads the newest, without waiting to hear it (ENGINE §7). */
  private onMarks() {
    if (this.s.transport === "idle" || this.stopping) return;
    const newest = this.engine.newest();
    if (!newest) return;
    if (newest.state === 2 && this.endFrame === null) this.endFrame = newest.markFrame;
    this.trainer.onMark(newest);
    this.live.onMark(newest);
  }

  private onFrame(frame: number) {
    this.live.onFrame(this.clock.v);
    if (this.endFrame !== null && frame >= this.endFrame) {
      const at = this.endFrame;
      this.endFrame = null;
      if (this.s.ui.live) this.live.onEnded(at);
      else {
        this.endRun(true);
        announce(t("announce_timer_done"));
      }
    }
  }

  // ---- Tempo ----

  /** The tempo the readout shows: after the percentage (UI-SPEC §2.2). */
  shownBpm(): number {
    return Math.round((bpmOf(this.state.tempo) * this.state.tempoPercent) / 100);
  }

  maxBpm() { return this.prefs.max_bpm; }

  setTempo(bpm: number, opts: { announce?: boolean; shown?: boolean } = {}) {
    let base = opts.shown ? (bpm * 100) / this.state.tempoPercent : bpm;
    base = clamp(Math.round(base), 1, this.maxBpm());
    if (base * MICRO === this.state.tempo) return;
    this.setState({ tempo: base * MICRO });
    if (!this.s.ui.live) this.engine.send({ t: "tempo", micro: base * MICRO });
    else this.live.tempoChanged();
    this.trainer.tempoChanged();
    if (opts.announce) announce(t("announce_tempo", { n: this.shownBpm() }));
    this.media.update();
  }

  nudge(delta: number, announceIt = false) {
    this.setTempo(this.shownBpm() + delta, { shown: true, announce: announceIt });
  }

  setPercent(percent: number) {
    this.setState({ tempoPercent: percent });
    this.engine.send({ t: "percent", v: percent });
    this.media.update();
  }

  // Tap tempo (TP-6, UI-SPEC §2.2): the last 5 taps, 4 intervals; a tap 2 s after the last starts
  // over; from the third tap, an interval 25 % away from the average is set aside, and two in a row
  // that agree with each other start the count over from them.
  private intervals: number[] = [];
  private lastTap: number | null = null;
  private setAside: number | null = null;

  tap(now = performance.now()) {
    if (this.lastTap === null || now - this.lastTap > 2000) {
      this.intervals = [];
      this.setAside = null;
      this.lastTap = now;
      return;
    }
    const iv = now - this.lastTap;
    this.lastTap = now;
    if (this.intervals.length >= 1) {
      const avg = this.intervals.reduce((a, b) => a + b, 0) / this.intervals.length;
      if (Math.abs(iv - avg) > avg * 0.25) {
        if (this.setAside !== null && Math.abs(iv - this.setAside) <= this.setAside * 0.25) {
          this.intervals = [this.setAside, iv];
          this.setAside = null;
        } else {
          this.setAside = iv;
          return;
        }
      } else {
        this.setAside = null;
        this.intervals.push(iv);
      }
    } else this.intervals.push(iv);
    if (this.intervals.length > 4) this.intervals.splice(0, this.intervals.length - 4);
    const avg = this.intervals.reduce((a, b) => a + b, 0) / this.intervals.length;
    const bpm = clamp(Math.round(60000 / avg), 1, this.maxBpm());
    const first = this.intervals.length === 1;
    this.setTempo(bpm, { shown: true });
    if (first && !this.playing && this.prefs.start_on_tap_tempo && !this.s.ui.live) this.play();
  }

  // ---- The pattern ----

  setPattern(p: Pattern, opts: { loaded?: boolean } = {}) {
    const text = formatPattern(p);
    if (this.state.mode === "Advanced") this.setState({ advanced: text });
    else this.setState({ standard: text });
    if (!this.s.ui.live) this.engine.send({ t: "pattern", text });
    if (opts.loaded === false) this.setState({ loadedPresetId: null });
  }

  setBeats(n: number, announceIt = false) {
    this.setPattern(setBeats(this.pattern(), n));
    if (announceIt) announce(t("beats_per_bar_value", { n }));
  }

  setClicks(k: number, announceIt = false) {
    this.setPattern(setClicks(this.pattern(), k, this.state.mode));
    if (announceIt) announce(t("clicks_per_beat_value", { n: k }));
  }

  cycleBeat(i: number) { this.setPattern(cycleBeat(this.pattern(), i)); }

  toggleCell(beat: number, cell: number, bit: number) { this.setPattern(toggleCell(this.pattern(), beat, cell, bit)); }

  /** Reset (MO-5): the pattern to its default, with Undo; held, the tempo too. */
  reset(withTempo = false) {
    const before = { pattern: this.pattern(), tempo: this.state.tempo, loaded: this.state.loadedPresetId };
    this.setPattern(resetPattern(before.pattern));
    this.setState({ loadedPresetId: null });
    if (withTempo) this.setTempo(120);
    this.snack(withTempo ? t("pattern_and_tempo_reset") : t("pattern_reset"), t("undo"), () => {
      this.setPattern(before.pattern);
      this.setState({ loadedPresetId: before.loaded });
      if (withTempo) {
        this.setState({ tempo: before.tempo });
        this.engine.send({ t: "tempo", micro: before.tempo });
      }
    });
  }

  generatePolyrhythm(a: number, b: number, c: number | null) {
    const p = polyrhythm(a, b, c);
    if (this.state.mode !== "Advanced") this.setMode("Advanced");
    this.setState({ advanced: formatPattern(p), loadedPresetId: null });
    this.engine.send({ t: "pattern", text: formatPattern(p) });
  }

  // ---- Tabs and modes ----

  /** Switching between Metronome and Pattern stops playback (ADR-0023). */
  setTab(tab: Tab) {
    const ui = this.s.ui;
    if (tab === ui.tab && !ui.window) { if (tab === "pattern" && ui.editor) store.ui({ editor: false }); return; }
    const mode: Mode | null = tab === "metronome" ? "Standard" : tab === "pattern" ? "Advanced" : null;
    if (mode && mode !== this.state.mode) {
      if (this.playing) this.stop();
      this.setMode(mode);
    }
    store.ui({ tab, window: null, editor: false, slider: false, fullScreen: false });
  }

  private setMode(mode: Mode) {
    const patch: Partial<CurrentState> = { mode };
    // The first time advanced mode is opened, its grid starts as a copy of the standard pattern.
    if (mode === "Advanced" && this.state.advanced === null) patch.advanced = this.state.standard;
    this.setState(patch);
    this.engine.send({ t: "pattern", text: formatPattern(this.pattern()) });
  }

  openWindow(w: WindowKind | null) {
    const ui = this.s.ui;
    if (w === null && ui.sub) { store.ui({ sub: null }); return; }
    // Over an editor, a sheet, the chooser or the rhythm editor opens on top of it.
    if (w && ui.window && (ui.window.kind === "presetEditor" || ui.window.kind === "setlistEditor") && w.kind !== ui.window.kind && w.kind !== "menu") {
      store.ui({ sub: w });
      return;
    }
    // Opening Preferences stops playback (ADR-0023).
    if (w?.kind === "menu" && w.tab === "preferences" && this.playing) this.stop();
    if (w === null && this.draft) this.endDraft();
    store.ui({ window: w, sub: null, slider: false });
  }

  // ---- Editing a preset (4.3): the editor borrows the main screen's state, so its controls are
  // the main screen's; closing it gives the state back. ----

  draft: { saved: CurrentState; presetId: string | null; original: string } | null = null;

  beginDraft(p: Preset, isNew: boolean) {
    if (this.playing) this.stop();
    const saved = this.state;
    const pattern = formatPattern(tryParse(p.pattern) ?? standardPattern());
    const st: CurrentState = {
      ...saved, mode: p.mode, tempo: p.tempo,
      standard: p.mode === "Standard" ? pattern : formatPattern(standardPattern()),
      advanced: p.mode === "Advanced" ? pattern : null,
      countIn: clone(p.countIn), timer: clone(p.timer), mute: clone(p.mute), speedTrainer: clone(p.speedTrainer),
    };
    this.draft = { saved, presetId: isNew ? null : p.id, original: "" };
    store.set({ state: st });
    this.draft.original = JSON.stringify(this.presetFromState(p.name, p.id));
    this.pushAll();
  }

  draftChanged(name: string, id: string): boolean {
    return !!this.draft && JSON.stringify(this.presetFromState(name, id)) !== this.draft.original;
  }

  endDraft() {
    if (!this.draft) return;
    if (this.playing) this.stop();
    const saved = this.draft.saved;
    this.draft = null;
    store.set({ state: saved });
    this.pushAll();
  }

  // ---- Practice settings ----

  setCountIn(c: CountIn) {
    this.setState({ countIn: c });
    if (!this.s.ui.live) this.engine.send({ t: "countIn", ...c });
  }

  setTimer(timer: TimerSpec) {
    this.setState({ timer });
    if (!this.s.ui.live) this.engine.send({ t: "timer", timer });
  }

  setMute(mute: MuteSpec) {
    this.setState({ mute });
    if (!this.s.ui.live) this.engine.send({ t: "mute", mute: mute.enabled ? mute : null });
  }

  setSpeedTrainer(spec: SpeedTrainerSpec) {
    const was = this.state.speedTrainer.enabled;
    this.setState({ speedTrainer: spec });
    this.trainer.specChanged(was);
  }

  trainerOn() { return this.state.speedTrainer.enabled || this.state.mute.enabled; }

  // ---- Volume & mixer (SN-3 to SN-5) ----

  setVolume(v: number) { this.setState({ masterVolume: v }); this.pushMix(); }
  setMuted(muted: boolean) { this.setState({ muted }); this.pushMix(); }
  setFader(key: keyof Mixer, v: number) { this.setState({ mixer: { ...this.state.mixer, [key]: v } }); this.pushMix(); }

  restoreMixer() {
    const before = this.state.mixer;
    this.setState({ mixer: defaultMixer() });
    this.pushMix();
    this.snack(t("mixer_restored"), t("undo"), () => { this.setState({ mixer: before }); this.pushMix(); });
  }

  // ---- Presets (PR-1) ----

  presetFromState(name: string, id = uuid()): Preset {
    const st = this.state;
    return {
      id, name, mode: st.mode, tempo: st.tempo, pattern: formatPattern(this.pattern()),
      countIn: clone(st.countIn), timer: clone(st.timer), mute: clone(st.mute), speedTrainer: clone(st.speedTrainer),
    };
  }

  /** The name Save starts with: the loaded preset's, or one made from the tempo and the beats,
   *  with " (2)" when taken (1.11). */
  saveName(): { name: string; loaded: Preset | null } {
    const loaded = this.s.library.presets.find(p => p.id === this.state.loadedPresetId) ?? null;
    if (loaded) return { name: loaded.name, loaded };
    const made = presetSummary({ tempo: this.state.tempo, pattern: formatPattern(this.pattern()) });
    return { name: freeName(made, this.s.library.presets.map(p => p.name)), loaded: null };
  }

  nameTaken(name: string, exceptId: string | null, kind: "preset" | "setlist" = "preset") {
    const list = kind === "preset" ? this.s.library.presets : this.s.library.setlists;
    return list.some(p => p.id !== exceptId && sameName(p.name, name));
  }

  /** Save: keeping the loaded preset's name replaces it, with Undo; another name makes a new one. */
  async savePreset(name: string) {
    const { loaded } = this.saveName();
    const trimmed = name.trim();
    if (loaded && sameName(loaded.name, trimmed)) {
      const old = clone(loaded);
      const next = this.presetFromState(loaded.name, loaded.id);
      await this.libraryCall("savePreset", next, null);
      this.keepData();
      this.snack(t("preset_replaced"), t("undo"), async () => { await this.libraryCall("savePreset", old, null); }, loaded.name);
      return;
    }
    const p = this.presetFromState(trimmed);
    await this.libraryCall("savePreset", p, null);
    this.keepData();
    this.setState({ loadedPresetId: p.id });
    this.snack(t("preset_saved"), undefined, undefined, p.name);
  }

  /** Something that cannot be made again was just kept (a preset, a setlist, a sound of My sounds
   *  or an import): the browser is asked not to clear the page's data (ADR-0067). Never at launch,
   *  so a first visit asks nothing; at most once a visit, as the browser keeps the answer. */
  keepData() {
    if (this.keepAsked || this.s.storage !== "opfs") return;
    this.keepAsked = true;
    navigator.storage?.persist?.().catch(() => {});
  }

  /** A tap on a preset loads it and switches to its tab; while playing it starts at the end of the
   *  bar, with its count-in (N5, ADR-0020). */
  loadPreset(id: string) {
    const p = this.s.library.presets.find(x => x.id === id);
    if (!p) return;
    const pattern = tryParse(p.pattern) ?? standardPattern();
    const max = this.maxBpm();
    const tempo = Math.min(p.tempo, max * MICRO);
    const patch: Partial<CurrentState> = {
      mode: p.mode, tempo, countIn: clone(p.countIn), timer: clone(p.timer), mute: clone(p.mute),
      speedTrainer: clone(p.speedTrainer), loadedPresetId: p.id,
    };
    if (p.mode === "Advanced") patch.advanced = formatPattern(pattern); else patch.standard = formatPattern(pattern);
    const wasPlaying = this.playing && !this.s.ui.live;
    this.setState(patch);
    store.ui({ tab: p.mode === "Advanced" ? "pattern" : "metronome", window: null, editor: false });
    if (wasPlaying) {
      this.engine.send({ t: "startPreset", preset: this.enginePreset({ ...p, tempo }, true), at: "EndOfBar" });
    } else this.pushAll();
    if (p.tempo > max * MICRO) this.snack(t("saved_at_playing_at", { saved: bpmText(p.tempo), playing: String(max) }));
  }

  enginePreset(p: Pick<Preset, "pattern" | "tempo" | "countIn" | "timer" | "mute">, withMute: boolean): EnginePreset {
    return {
      pattern: formatPattern(tryParse(p.pattern) ?? standardPattern()),
      tempo: clamp(p.tempo, MICRO, 900 * MICRO),
      countIn: p.countIn,
      timer: p.timer,
      mute: withMute && p.mute.enabled ? p.mute : null,
    };
  }

  /** A preset at its defaults, for New preset (4.3.3). */
  newPreset(): Preset {
    const pattern = formatPattern(standardPattern());
    return {
      id: uuid(), name: freeName(presetSummary({ tempo: 120 * MICRO, pattern }), this.s.library.presets.map(p => p.name)),
      mode: "Standard", tempo: 120 * MICRO, pattern, countIn: defaultCountIn(), timer: defaultTimer(),
      mute: defaultMute(), speedTrainer: defaultSpeedTrainer(),
    };
  }

  /** Calls the Worker for a change of the library, and takes the library it gives back. */
  async libraryCall<T = unknown>(method: string, ...args: unknown[]): Promise<T> {
    const r = await this.worker.call<any>(method, ...args);
    const library: Library | undefined = r?.presets ? r : r?.library;
    if (library) {
      store.set({ library });
      if (this.state.loadedPresetId && !library.presets.some(p => p.id === this.state.loadedPresetId)) this.setState({ loadedPresetId: null });
    }
    return r as T;
  }

  // ---- Feedback ----

  snack(message: string, action?: string, onAction?: () => void, name?: string) {
    clearTimeout(this.snackTimer);
    const snack: Snack = { id: ++this.snackId, message, action, onAction, name };
    store.ui({ snack });
    this.snackTimer = window.setTimeout(() => { if (store.s.ui.snack?.id === snack.id) store.ui({ snack: null }); }, action ? 6000 : 4000);
  }

  dismissSnack() { store.ui({ snack: null }); }

  resetState() { this.setState(defaultState()); this.pushAll(); }

  customSpec() { return customSpec(this.prefs); }

  positionNow(): Position | null {
    const f = this.engine.frameHeard();
    return f === null ? null : this.engine.positionAt(f);
  }
}

export const app = new App();
