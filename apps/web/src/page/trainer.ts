// The speed trainer, the app's half (ADR-0022): it starts from the tempo when it is switched on
// or played, keeps one step scheduled ahead with setTempoAt(tempo, beat), and when the mark of
// that step arrives schedules the next. Every N bars or every N seconds; up, down, or up then down
// to the start. It does not apply in live mode (ADR-0020).

import { MICRO, clamp } from "../shared/model.js";
import { TICKS_PER_BEAT } from "../shared/wasm.js";
import { t } from "../strings.js";
import { announce } from "./announce.js";
import type { App } from "./app.js";
import type { Position } from "./engine.js";

interface Run {
  start: number; // BPM where it started
  direction: 1 | -1;
  lastBeat: number; // beat of the last step, from bar 1
  lastPlayed: number; // played frames at the last step
  next: { beat: number; bpm: number } | null;
  done: boolean;
}

export class Trainer {
  private run: Run | null = null;

  constructor(private app: App) {}

  private get spec() { return this.app.state.speedTrainer; }

  private active() {
    return this.spec.enabled && !this.app.s.ui.live && this.app.playing;
  }

  start() {
    this.run = null;
    if (!this.spec.enabled || this.app.s.ui.live) return;
    const bpm = Math.round(this.app.state.tempo / MICRO);
    this.run = { start: bpm, direction: this.spec.shape === "Down" ? -1 : 1, lastBeat: 0, lastPlayed: 0, next: null, done: false };
    this.schedule(null);
  }

  stop() {
    if (this.run) this.app.engine.send({ t: "cancelTempoAt" });
    this.run = null;
  }

  private maximum() {
    return this.spec.maximumTempoOn ? Math.min(this.spec.maximumBpm, this.app.maxBpm()) : this.app.maxBpm();
  }

  /** The tempo after `bpm` in the shape, or null when the trainer has nowhere left to go. */
  private nextTempo(bpm: number): number | null {
    const run = this.run!;
    const step = this.spec.stepBpm;
    const max = this.maximum();
    if (run.direction === 1) {
      if (bpm >= max) {
        if (this.spec.shape !== "UpThenDown") return null;
        run.direction = -1; // at the maximum it turns, down to where it started
        return this.nextTempo(bpm);
      }
      return Math.min(max, bpm + step);
    }
    const floor = this.spec.shape === "UpThenDown" ? run.start : 1;
    if (bpm <= floor) return null;
    return Math.max(floor, bpm - step);
  }

  /** The beat of the next step, from the last one: N bars on, or the beat where N more played
   *  seconds are reached; never sooner than the next beat. */
  private nextBeat(mark: Position | null): number {
    const run = this.run!;
    const trig = this.spec.trigger;
    const now = mark ? Math.max(0, Math.floor(mark.tick / TICKS_PER_BEAT)) : 0;
    if (trig.unit === "Bars") {
      const beats = this.app.pattern().length;
      let beat = run.lastBeat + trig.bars * beats;
      if (beat <= now) beat = now + 1;
      return beat;
    }
    const rate = this.app.engine.sampleRate;
    const target = run.lastPlayed + trig.seconds * rate;
    const micro = mark?.microBpm || this.app.state.tempo;
    const playedAt = mark?.playedFrames ?? 0;
    const tickAt = Math.max(0, mark?.tick ?? 0);
    const beats = tickAt / TICKS_PER_BEAT + ((target - playedAt) / rate) * (micro / MICRO / 60);
    return Math.max(run.lastBeat + 1, now + 1, Math.ceil(beats - 1e-9));
  }

  private schedule(mark: Position | null) {
    const run = this.run;
    if (!run || run.done) return;
    const bpm = Math.round(this.app.state.tempo / MICRO);
    const next = this.nextTempo(bpm);
    if (next === null) { run.done = true; run.next = null; return; }
    const beat = this.nextBeat(mark);
    run.next = { beat, bpm: next };
    this.app.engine.send({ t: "tempoAt", micro: next * MICRO, beat });
  }

  /** A new mark: if it is the step's, the tempo is the step's now, and the next is scheduled. */
  onMark(mark: Position) {
    const run = this.run;
    if (!run || !run.next || !this.active()) return;
    if (mark.state !== 0 || mark.tick < run.next.beat * TICKS_PER_BEAT) return;
    const { beat, bpm } = run.next;
    run.lastBeat = beat;
    run.lastPlayed = mark.playedFrames;
    run.next = null;
    const afterPercent = (bpm * this.app.state.tempoPercent) / 100;
    if (Math.abs(mark.microBpm / MICRO - afterPercent) < 0.5) {
      this.app.setState({ tempo: clamp(bpm, 1, 900) * MICRO });
      announce(t("announce_tempo_trainer", { n: this.app.shownBpm() }));
      this.app.media.update();
    }
    this.schedule(mark);
  }

  /** A tempo set by hand: the step stays at its beat, with the new tempo as its base. */
  tempoChanged() {
    const run = this.run;
    if (!run || !this.active()) return;
    if (!run.next) { if (!run.done) this.schedule(this.app.engine.newest()); return; }
    run.done = false;
    const beat = run.next.beat;
    const bpm = Math.round(this.app.state.tempo / MICRO);
    const next = this.nextTempo(bpm);
    if (next === null) { run.next = null; run.done = true; this.app.engine.send({ t: "cancelTempoAt" }); return; }
    run.next = { beat: this.spec.trigger.unit === "Seconds" ? this.nextBeat(this.app.engine.newest()) : beat, bpm: next };
    this.app.engine.send({ t: "tempoAt", micro: next * MICRO, beat: run.next.beat });
  }

  /** Switched on or off, or a value changed, while playing. Off: the tempo stays where it is. */
  specChanged(wasOn: boolean) {
    if (!this.app.playing || this.app.s.ui.live) return;
    if (!this.spec.enabled) { this.stop(); return; }
    if (!wasOn || !this.run) {
      const newest = this.app.engine.newest();
      const beat = newest ? Math.max(0, Math.floor(newest.tick / TICKS_PER_BEAT)) : 0;
      const bpm = Math.round(this.app.state.tempo / MICRO);
      this.run = { start: bpm, direction: this.spec.shape === "Down" ? -1 : 1, lastBeat: beat, lastPlayed: newest?.playedFrames ?? 0, next: null, done: false };
      this.schedule(newest);
      return;
    }
    this.run.done = false;
    this.run.next = null;
    this.schedule(this.app.engine.newest());
  }
}
