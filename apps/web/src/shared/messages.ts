// The messages between the three threads of the web app (ADR-0040 item 4, item 5): the page, the
// AudioWorklet and the Web Worker. Messages only, no shared memory, so the site needs no
// cross-origin isolation.

import type { MuteSpec, TimerSpec } from "./model.js";

/** A preset as tickwave plays it: no id, name, mode or speed trainer (ADR-0055). */
export interface EnginePreset {
  pattern: string;
  tempo: number;
  countIn: { enabled: boolean; unit: "Bars" | "Beats"; n: number };
  timer: TimerSpec;
  mute: MuteSpec | null; // null: off, as live mode wants
}

export type At = "EndOfBar" | "EndOfPreset" | "Now";

/** Page → AudioWorklet. */
export type EngineCommand =
  | { t: "tempo"; micro: number }
  | { t: "percent"; v: number }
  | { t: "pattern"; text: string }
  | { t: "countIn"; enabled: boolean; unit: "Bars" | "Beats"; n: number }
  | { t: "timer"; timer: TimerSpec }
  | { t: "mute"; mute: MuteSpec | null }
  | { t: "tempoAt"; micro: number; beat: number }
  | { t: "cancelTempoAt" }
  | { t: "volume"; v: number }
  | { t: "fader"; type: 0 | 1 | 2; v: number }
  | { t: "startPreset"; preset: EnginePreset; at: At }
  | { t: "cancelPending" }
  | { t: "play" }
  | { t: "pause" }
  | { t: "resume" }
  | { t: "stop" }
  | { t: "pan"; pan: "CENTER" | "LEFT" | "RIGHT" };

/** AudioWorklet → page. */
export type EngineEvent =
  | { t: "ready"; markSize: number }
  | { t: "marks"; bytes: ArrayBuffer; count: number; reset: boolean }
  | { t: "run"; startFrame: number }
  | { t: "sound"; kind: SoundKind; code: number }
  | { t: "error"; message: string };

export type SoundKind = "set" | "preview" | "previewSet";

/** One role of a sound, decoded, as the Worker sends it to the AudioWorklet (ADR-0057). */
export interface WireRole {
  id: string; // the sound id: the AudioWorklet keeps each decoded sound by it
  samples: Float32Array | null; // null when the worklet already holds it
  sampleRate: number;
  hz: number;
  base: number; // the pitch the sound was recorded at (ADR-0061)
  length_ms: number;
}

/** Worker → AudioWorklet, through the MessageChannel the page gives both. */
export type SoundMessage =
  | { t: "sound"; kind: "set"; rate: number; roles: WireRole[]; saved: ArrayBuffer | null }
  | { t: "sound"; kind: "preview"; rate: number; roles: WireRole[]; type: 0 | 1 | 2 }
  | { t: "sound"; kind: "previewSet"; rate: number; roles: WireRole[] };

/** AudioWorklet → Worker. */
export type SoundReply = { t: "held"; ids: string[] };

/** Page ↔ Worker: a call and its answer. */
export interface WorkerCall { id: number; m: string; a: unknown[] }
export interface WorkerAnswer { id: number; r?: unknown; e?: string }
/** Worker → page, unasked: the other tab wants the database. */
export interface WorkerNotice { notice: "released" }
