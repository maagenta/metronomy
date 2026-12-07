// Live mode (UI-SPEC §3.1, §6; ADR-0020 items 9 and 10): a setlist played as one run, its items
// changing inside it with startPreset. The item after one with a timer is armed with EndOfPreset
// while the pause between items is 0; with a pause, the engine stops at the timer and the app
// counts the pause on its own clock (WAITING), then starts the next item with its count-in.
// ⏮, ⏭ and a row start their item at the end of the bar, or at once during a count-in, paused,
// or during the wait. Stop takes the item back to its start; Stop setlist, the setlist to its first.
// The tempo trainer does not apply here: Mute bars/beats is sent off and no step is planned.

import { MICRO, type Preset } from "../shared/model.js";
import { parsePattern, standardPattern, tryParse, type Pattern } from "../shared/pattern.js";
import { t } from "../strings.js";
import { announce } from "./announce.js";
import type { App } from "./app.js";
import type { Visual } from "./clock.js";
import type { Position } from "./engine.js";
import { store, type Live as LiveState } from "./store.js";

export class Live {
  /** Which item each preset number of the run plays (the mark's `preset`, ADR-0020). */
  private items = new Map<number, number>();
  /** The preset number the app armed itself (EndOfPreset), to withdraw only its own. */
  private armed: number | null = null;
  /** A jump of the user, waiting for its bar. */
  private jump: number | null = null;
  private newestPreset = 0;
  private shownPreset = 0;
  private waitTimer = 0;
  private waitEnd = 0;
  private waitPausedLeft: number | null = null;

  constructor(private app: App) {}

  private get st(): LiveState | null { return this.app.s.ui.live; }

  private patch(p: Partial<LiveState>) {
    const live = this.st;
    if (live) store.ui({ live: { ...live, ...p } });
  }

  setlist() {
    const live = this.st;
    return live ? this.app.s.library.setlists.find(s => s.id === live.setlistId) ?? null : null;
  }

  /** The items in order: the presets the setlist lists. */
  presets(): Preset[] {
    const s = this.setlist();
    if (!s) return [];
    const byId = new Map(this.app.s.library.presets.map(p => [p.id, p]));
    return s.presetIds.map(id => byId.get(id)).filter((p): p is Preset => !!p);
  }

  current(): Preset | null {
    const live = this.st;
    return live ? this.presets()[live.index] ?? null : null;
  }

  patternPlaying(): Pattern | null {
    const p = this.current();
    return p ? tryParse(p.pattern) ?? standardPattern() : null;
  }

  private engineItem(p: Preset) {
    // The tempo % stays as it is; live mode leaves Mute bars/beats off (ADR-0020 item 5).
    return this.app.enginePreset({ ...p, tempo: Math.min(p.tempo, 900 * MICRO) }, false);
  }

  // ---- Opening and leaving ----

  open(setlistId: string) {
    if (this.app.playing) this.app.stop();
    this.app.trainer.stop();
    store.ui({ live: { setlistId, index: 0, queued: null, waitLeft: 0, setlistSeconds: 0 }, window: null });
    this.load(0);
  }

  close() {
    if (this.app.playing || this.app.s.transport === "waiting") this.stop();
    this.clearWait();
    store.ui({ live: null, window: null });
    this.app.engine.send({ t: "cancelPending" });
    this.app.pushAll();
  }

  /** Stopped: the item that the next Play starts. */
  private load(index: number) {
    const p = this.presets()[index];
    this.patch({ index, queued: null });
    if (!p) return;
    this.app.engine.send({ t: "mute", mute: null });
    this.app.engine.send({ t: "startPreset", preset: this.engineItem(p), at: "Now" });
  }

  // ---- The transport ----

  async play() {
    const live = this.st;
    if (!live) return;
    const tr = this.app.s.transport;
    if (tr === "paused") {
      this.app.engine.send({ t: "resume" });
      store.set({ transport: "playing" });
      this.app.media.playing();
      return;
    }
    if (tr === "waiting" || this.waitPausedLeft !== null) {
      // Play after pausing the wait starts the marked item at once: what was left is dropped.
      this.clearWait();
      return this.startItem(live.index);
    }
    if (tr !== "idle") return;
    await this.app.engine.start();
    return this.startItem(live.index);
  }

  /** A new run from an item: its count-in, then bar 1. */
  private async startItem(index: number) {
    const p = this.presets()[index];
    if (!p) return;
    await this.app.engine.start();
    this.items = new Map([[1, index]]);
    this.armed = null;
    this.jump = null;
    this.newestPreset = 1;
    this.shownPreset = 1;
    this.patch({ index, queued: null, waitLeft: 0 });
    this.app.engine.send({ t: "mute", mute: null });
    this.app.engine.send({ t: "startPreset", preset: this.engineItem(p), at: "Now" });
    this.app.startRun();
    this.armNext(1, index);
  }

  /** While the pause is 0, the item after one with a timer is armed as it starts (item 10). */
  private armNext(presetNumber: number, index: number) {
    const s = this.setlist();
    const items = this.presets();
    const p = items[index];
    if (!s || !p || index + 1 >= items.length || s.pauseBetweenItemsSeconds > 0 || this.jump !== null) return;
    if (!p.timer.enabled || (p.timer.unit === "Time" && p.timer.seconds === 0)) return;
    this.app.engine.send({ t: "startPreset", preset: this.engineItem(items[index + 1]), at: "EndOfPreset" });
    this.items.set(presetNumber + 1, index + 1);
    this.armed = presetNumber + 1;
  }

  pauseResume() {
    const tr = this.app.s.transport;
    if (tr === "waiting") {
      // Pause freezes the count.
      this.waitPausedLeft = Math.max(0, this.waitEnd - performance.now());
      clearInterval(this.waitTimer);
      store.set({ transport: "paused" });
      return;
    }
    if (tr === "paused" && this.waitPausedLeft !== null) return this.play();
    if (tr === "playing") {
      if (this.app.clock.v.countIn) return; // no pause during a count-in
      this.app.engine.send({ t: "pause" });
      store.set({ transport: "paused" });
      this.app.media.paused();
    } else if (tr === "paused") {
      this.app.engine.send({ t: "resume" });
      store.set({ transport: "playing" });
      this.app.media.playing();
    } else this.play();
  }

  /** Stop: the current item back to its start; the setlist time keeps what it had (TM-7). */
  stop() {
    const live = this.st;
    if (!live) return;
    const kept = live.setlistSeconds + (this.app.playing ? this.app.clock.v.runElapsed : 0);
    this.clearWait();
    if (this.app.playing) this.app.endRun(false, false);
    store.set({ transport: "idle" });
    this.patch({ setlistSeconds: kept });
    this.load(live.index);
  }

  /** Stop setlist: back to the first item, all four at 1 and 00:00. */
  stopSetlist() {
    this.clearWait();
    if (this.app.playing) this.app.endRun(false, false);
    store.set({ transport: "idle" });
    this.patch({ setlistSeconds: 0 });
    this.load(0);
  }

  /** ⏮, ⏭ or a row (UI-SPEC §6). */
  go(index: number) {
    const live = this.st;
    const items = this.presets();
    if (!live || index < 0 || index >= items.length) return;
    const tr = this.app.s.transport;
    if (tr === "idle") { this.load(index); return; }
    if (tr === "waiting" || this.waitPausedLeft !== null) {
      this.clearWait();
      this.startItem(index);
      return;
    }
    // Playing or paused: a preset pending, at the end of the bar; at once during a count-in or
    // paused. It replaces what the app had armed (one slot).
    const now = tr === "paused" || this.app.clock.v.countIn !== null;
    this.app.engine.send({ t: "startPreset", preset: this.engineItem(items[index]), at: now ? "Now" : "EndOfBar" });
    this.items.set(this.newestPreset + 1, index);
    this.armed = null;
    this.jump = this.newestPreset + 1;
    this.patch({ queued: index });
  }

  previous() { const l = this.st; if (l) this.go(l.index - 1); }
  next() { const l = this.st; if (l) this.go(l.index + 1); }

  /** The pause between items changed while an item plays (ADR-0020 item 10). */
  pauseChanged(seconds: number) {
    if (!this.app.playing || this.app.s.transport === "waiting") return;
    if (seconds > 0 && this.armed !== null && this.jump === null) {
      this.app.engine.send({ t: "cancelPending" });
      this.items.delete(this.armed);
      this.armed = null;
    } else if (seconds === 0 && this.armed === null && this.jump === null) {
      this.armNext(this.newestPreset, this.items.get(this.newestPreset) ?? this.st?.index ?? 0);
    }
  }

  tempoChanged() {
    // The tempo of the main screen does not reach live mode: each item plays its own.
  }

  // ---- Following the run ----

  /** The newest mark (reacting, not showing): an item that has started arms the one after it. */
  onMark(mark: Position) {
    if (!this.st || mark.state === 2) return;
    if (mark.preset > this.newestPreset) {
      this.newestPreset = mark.preset;
      if (this.jump !== null && mark.preset >= this.jump) this.jump = null;
      if (this.armed !== null && mark.preset >= this.armed) this.armed = null;
      const index = this.items.get(mark.preset);
      if (index !== undefined) this.armNext(mark.preset, index);
    }
  }

  /** The frame heard: the item on screen changes when its mark is heard. */
  onFrame(v: Visual) {
    const live = this.st;
    if (!live || !v.active || v.preset === 0 || v.preset === this.shownPreset) return;
    this.shownPreset = v.preset;
    const index = this.items.get(v.preset);
    if (index === undefined) return;
    const p = this.presets()[index];
    this.patch({ index, queued: live.queued === index ? null : live.queued });
    if (p) announce(t("announce_item", { position: String(index + 1), name: p.name }));
    this.app.media.update();
  }

  /** A timer ended the run, heard: the next item after the pause, or the end of the setlist. */
  onEnded(_frame: number) {
    const live = this.st;
    const s = this.setlist();
    if (!live || !s) return;
    const index = this.items.get(this.newestPreset) ?? live.index;
    const items = this.presets();
    const run = this.app.clock.v.runElapsed;
    if (index + 1 < items.length && s.pauseBetweenItemsSeconds > 0) {
      this.app.endRun(true, false);
      store.set({ transport: "waiting" });
      // The cursor moves at the start of the wait, to the item that follows.
      this.patch({ index: index + 1, setlistSeconds: live.setlistSeconds + run, waitLeft: s.pauseBetweenItemsSeconds });
      this.startWait(s.pauseBetweenItemsSeconds * 1000);
      return;
    }
    // The end of the setlist: a stop, Bar, Beat and both times to 1 and 00:00.
    this.app.endRun(true, false);
    this.patch({ setlistSeconds: 0 });
    this.load(index);
    announce(t("announce_setlist_done"));
  }

  private startWait(ms: number) {
    clearInterval(this.waitTimer);
    this.waitPausedLeft = null;
    this.waitEnd = performance.now() + ms;
    const tick = () => {
      const left = Math.max(0, this.waitEnd - performance.now());
      this.patch({ waitLeft: Math.ceil(left / 1000) });
      if (left <= 0) {
        clearInterval(this.waitTimer);
        const live = this.st;
        if (live) this.startItem(live.index);
      }
    };
    this.waitTimer = window.setInterval(tick, 200);
    tick();
  }

  private clearWait() {
    clearInterval(this.waitTimer);
    this.waitPausedLeft = null;
    if (this.st?.waitLeft) this.patch({ waitLeft: 0 });
  }

  /** Waiting, paused or not: what is left of the pause, in seconds. */
  waitLeft(): number | null {
    const tr = this.app.s.transport;
    if (tr === "waiting") return this.st?.waitLeft ?? 0;
    if (this.waitPausedLeft !== null) return Math.ceil(this.waitPausedLeft / 1000);
    return null;
  }

  beatsOf(p: Preset) { return parsePattern(p.pattern).length; }
}
