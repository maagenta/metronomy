// The ranges of a preset, written once (TICKWAVE-FILE §4), and the reactions of an import
// (METRONOMY-FILE §6): one function, validatePreset, applies the ranges and says what it fixed;
// the import decides what to do with that (DATA-FORMAT §2.4).

import {
  defaultCountIn, defaultMute, defaultSpeedTrainer, defaultTimer, MICRO, type CountIn, type Mode,
  type MuteSpec, type Preset, type RandomMute, type SpeedTrainerSpec, type TimerSpec,
} from "./model.js";
import { normalise } from "./pattern.js";

export class Adjustments {
  count = 0;
  note() { this.count++; }
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

function int(v: unknown, lo: number, hi: number, fallback: number, adj: Adjustments): number {
  if (typeof v !== "number" || !Number.isFinite(v)) {
    if (v !== undefined && v !== null) adj.note();
    return fallback;
  }
  const r = Math.round(v);
  const c = Math.min(hi, Math.max(lo, r));
  if (c !== v) adj.note();
  return c;
}

function bool(v: unknown, fallback: boolean): boolean {
  return typeof v === "boolean" ? v : fallback;
}

function word<T extends string>(v: unknown, words: readonly T[], fallback: T, adj: Adjustments): T {
  if (v === undefined || v === null) return fallback;
  if (typeof v === "string" && (words as readonly string[]).includes(v)) return v as T;
  adj.note();
  return fallback;
}

export function readCountIn(v: unknown, adj: Adjustments): CountIn {
  const d = defaultCountIn();
  if (!isObj(v)) return d;
  return {
    enabled: bool(v.enabled, d.enabled),
    unit: word(v.unit, ["Bars", "Beats"] as const, "Bars", adj),
    n: int(v.n, 1, 99, d.n, adj),
  };
}

export function readTimer(v: unknown, adj: Adjustments): TimerSpec {
  const d = defaultTimer();
  if (!isObj(v)) return d;
  return {
    enabled: bool(v.enabled, d.enabled),
    unit: word(v.unit, ["Bars", "Time"] as const, "Bars", adj),
    bars: int(v.bars, 1, 9999, d.bars, adj),
    seconds: int(v.seconds, 0, 5999, d.seconds, adj),
  };
}

function readRandom(v: unknown, adj: Adjustments): RandomMute {
  const d = defaultMute().randomBars;
  if (!isObj(v)) return d;
  let percent = int(v.percent, 5, 95, d.percent, adj);
  if (percent % 5 !== 0) { percent = Math.round(percent / 5) * 5; adj.note(); }
  let over = typeof v.increaseOverSeconds === "number" ? v.increaseOverSeconds : 0;
  if (![0, 30, 60, 120, 300].includes(over)) { adj.note(); over = 0; }
  return { enabled: bool(v.enabled, d.enabled), percent, increaseOverSeconds: over };
}

export function readMute(v: unknown, adj: Adjustments): MuteSpec {
  const d = defaultMute();
  if (!isObj(v)) return d;
  const r = isObj(v.regularBars) ? v.regularBars : {};
  return {
    enabled: bool(v.enabled, d.enabled),
    regularBars: {
      enabled: bool(r.enabled, false),
      playBars: int(r.playBars, 1, 99, d.regularBars.playBars, adj),
      muteBars: int(r.muteBars, 1, 99, d.regularBars.muteBars, adj),
    },
    randomBars: readRandom(v.randomBars, adj),
    randomBeats: readRandom(v.randomBeats, adj),
  };
}

export function readSpeedTrainer(v: unknown, adj: Adjustments): SpeedTrainerSpec {
  const d = defaultSpeedTrainer();
  if (!isObj(v)) return d;
  const t = isObj(v.trigger) ? v.trigger : {};
  return {
    enabled: bool(v.enabled, d.enabled),
    maximumTempoOn: bool(v.maximumTempoOn, d.maximumTempoOn),
    maximumBpm: int(v.maximumBpm, 1, 900, d.maximumBpm, adj),
    stepBpm: int(v.stepBpm, 1, 900, d.stepBpm, adj),
    trigger: {
      unit: word(t.unit, ["Bars", "Seconds"] as const, "Bars", adj),
      bars: int(t.bars, 1, 99, d.trigger.bars, adj),
      seconds: int(t.seconds, 1, 600, d.trigger.seconds, adj),
    },
    shape: word(v.shape, ["Up", "Down", "UpThenDown"] as const, "Up", adj),
  };
}

/** A preset's fields read with the ranges, clamped where they are out (METRONOMY-FILE §6.1).
 *  Throws if the pattern cannot be read: a pattern is read whole, or not at all. */
export function validatePreset(v: Record<string, unknown>, adj: Adjustments): Omit<Preset, "id" | "name"> {
  const mode: Mode = v.mode === "Standard" ? "Standard" : v.mode === "Advanced" ? "Advanced" : (adj.note(), "Advanced");
  if (typeof v.pattern !== "string") throw new Error("A preset has no pattern");
  return {
    mode,
    tempo: int(v.tempo, 1 * MICRO, 900 * MICRO, 120 * MICRO, adj),
    pattern: normalise(v.pattern),
    countIn: readCountIn(v.countIn, adj),
    timer: readTimer(v.timer, adj),
    mute: readMute(v.mute, adj),
    speedTrainer: readSpeedTrainer(v.speedTrainer, adj),
  };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (s: unknown): s is string => typeof s === "string" && UUID.test(s);

/** Names: 1 to 120 characters after trim (METRONOMY-FILE §6.2); compared without case. */
export const cleanName = (s: string) => s.trim().slice(0, 120);
export const sameName = (a: string, b: string) => a.trim().toLocaleLowerCase() === b.trim().toLocaleLowerCase();

/** The first free " (2)", " (3)"… for a name already taken (ADR-0034). */
export function freeName(name: string, taken: string[]): string {
  const base = cleanName(name) || "Preset";
  if (!taken.some(t => sameName(t, base))) return base;
  const stem = base.replace(/ \((\d+)\)$/, "");
  for (let n = 2; ; n++) {
    const candidate = `${stem} (${n})`;
    if (!taken.some(t => sameName(t, candidate))) return candidate;
  }
}
