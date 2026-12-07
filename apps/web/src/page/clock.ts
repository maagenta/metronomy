// The visual render (ENGINE §7): it has no clock of its own. Each time the screen draws, it takes
// the frame being heard from the output and asks tickwave_sync where the music is there; the
// lights, the playhead, the counters, the times, what is left of a count-in and the flash are
// worked out from that position. What only reacts to a change (live mode arming the next item, the
// trainer's next step) reads the newest mark instead, in app.ts.

import type { Pattern } from "../shared/pattern.js";
import { TICKS_PER_BEAT } from "../shared/wasm.js";
import type { Engine, Position } from "./engine.js";
import { short } from "./format.js";
import { store } from "./store.js";

export interface Visual {
  /** A run is followed: counting in, playing or paused. */
  active: boolean;
  pos: Position | null;
  /** What is left of the count-in: "4.4" in bars, "3" in beats; null when there is none. */
  countIn: string | null;
  /** The beat lit, from 0; -1 for none. */
  beat: number;
  /** The column of the mini-grid being played, from 0; -1 for none. */
  column: number;
  /** Bar and Beat as the counters show them, from 1. */
  bar: number;
  beatNo: number;
  /** Played seconds: the elapsed time, live mode's song time. */
  elapsed: number;
  /** Played seconds over the run: live mode's setlist time. */
  runElapsed: number;
  /** What is left of Stop after, "1:30" or "12 bars"; null when it is not armed. */
  timerLeft: string | null;
  /** The ball of the beat animation, 0 at the left and 1 at the right. */
  ball: number;
  /** The preset number of the run (ADR-0020): which item is being heard in live mode. */
  preset: number;
  microBpm: number;
  /** A new click with sounds: what the flash and the announcements follow. */
  click: { cellTick: number; sounds: number; muted: boolean; bar: number; beat: number; cell: number } | null;
}

const idle = (): Visual => ({
  active: false, pos: null, countIn: null, beat: -1, column: -1, bar: 1, beatNo: 1, elapsed: 0,
  runElapsed: 0, timerLeft: null, ball: 0, preset: 0, microBpm: 0, click: null,
});

type Listener = (v: Visual) => void;

export class Clock {
  v: Visual = idle();
  private listeners = new Set<Listener>();
  private raf = 0;
  private lastCell = Number.NaN;
  /** Called each frame with the frame heard, so the app can act when a timer's end is heard. */
  onFrame: (frame: number) => void = () => {};
  /** The pattern being played: the active mode's, or live mode's item. */
  pattern: () => Pattern = () => [[1], [2], [2], [2]];

  constructor(private engine: Engine) {}

  subscribe(fn: Listener) {
    this.listeners.add(fn);
    return () => { this.listeners.delete(fn); };
  }

  start() {
    this.lastCell = Number.NaN;
    if (!this.raf) this.raf = requestAnimationFrame(this.loop);
  }

  /** Stopped: back to 1 and 00:00, or the final values kept (TM-9). */
  stop(keep: Visual | null) {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.v = keep ? { ...keep, active: false, beat: -1, column: -1, countIn: null, timerLeft: null, click: null, ball: 0 } : idle();
    this.emit();
  }

  private loop = () => {
    this.raf = requestAnimationFrame(this.loop);
    const frame = this.engine.frameHeard();
    if (frame === null) return;
    this.v = this.compute(frame);
    this.onFrame(frame);
    this.emit();
  };

  emit() {
    for (const fn of this.listeners) fn(this.v);
  }

  /** What is seen at a frame of the run. */
  compute(frame: number): Visual {
    const s = store.s;
    const pos = this.engine.positionAt(Math.max(0, frame));
    if (!pos) return { ...idle(), active: true };
    const rate = this.engine.sampleRate;
    const live = s.ui.live !== null;
    const playing = pos.state === 0;
    const counting = pos.tick < 0;
    let countIn: string | null = null;
    if (counting) countIn = pos.countInBar > 1 ? `${-pos.bar}.${pos.countInBar - pos.beat}` : String(-pos.bar);

    // The bar counter's reset is applied here, not in tickwave (ENGINE §7); never in live mode.
    const every = live ? 0 : s.prefs.bar_counter_reset_bars;
    const bar = counting ? 1 : every > 0 ? (pos.bar % every) + 1 : pos.bar + 1;
    const beatNo = counting ? 1 : pos.beat + 1;

    // With one beat per bar the light is lit for the first half of each beat, so it pulses.
    const pattern = this.pattern();
    const beats = pattern.length;
    let beat = pos.beat;
    if (beats === 1 && pos.tick - pos.beatTick >= TICKS_PER_BEAT / 2) beat = -1;
    if (pos.state === 2) beat = -1;

    const column = counting || pos.state === 2 ? -1 : columnOf(pattern, pos.beat, pos.cell);

    // The ball crosses the line once per beat, left to right and back (VI-2).
    const beatIndex = Math.floor(pos.tick / TICKS_PER_BEAT);
    const within = (pos.tick - beatIndex * TICKS_PER_BEAT) / TICKS_PER_BEAT;
    const ball = ((beatIndex % 2) + 2) % 2 === 0 ? within : 1 - within;

    let timerLeft: string | null = null;
    const t = s.state.timer;
    if (!live && t.enabled && (t.unit === "Bars" || t.seconds > 0)) {
      if (t.unit === "Bars") {
        const left = Math.max(0, t.bars - (counting ? 0 : pos.bar));
        timerLeft = `${left} ${left === 1 ? "bar" : "bars"}`;
      } else timerLeft = short(Math.max(0, Math.ceil(t.seconds - pos.playedFrames / rate)));
    }

    let click: Visual["click"] = null;
    if (playing && pos.cellTick !== this.lastCell) {
      this.lastCell = pos.cellTick;
      click = { cellTick: pos.cellTick, sounds: pos.sounds, muted: pos.muted, bar: pos.bar, beat: pos.beat, cell: pos.cell };
    }

    return {
      active: true, pos, countIn, beat, column, bar, beatNo,
      elapsed: Math.floor(pos.playedFrames / rate),
      runElapsed: Math.floor(pos.runPlayedFrames / rate),
      timerLeft, ball, preset: pos.preset, microBpm: pos.microBpm, click,
    };
  }
}

/** The mini-grid's column of a cell: the cells of the beats before it, then its own. */
function columnOf(pattern: Pattern, beat: number, cell: number): number {
  if (beat < 0 || beat >= pattern.length) return -1;
  let n = 0;
  for (let b = 0; b < beat; b++) n += pattern[b].length;
  return n + Math.min(cell, pattern[beat].length - 1);
}
