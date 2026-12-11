// The sound, in the Worker (ADR-0040 item 4, ADR-0057): a second copy of tickwave decodes the
// sounds (tickwave_ogg's load()) and prepares them (setSound), keeps the prepared bytes in OPFS,
// tickwave/prepared.bin (ADR-0038 item 5), and sends the AudioWorklet the decoded sounds and those
// bytes, which it takes with setSound(set, saved).

import type { SoundMessage, WireRole } from "../shared/messages.js";
import { builtInSound, ROLE_DEFAULT, type SoundSpec } from "../shared/sounds.js";
import { A5_HZ } from "../shared/model.js";
import { instantiate, type TickwaveExports } from "../shared/wasm.js";
import { readFile, removeFile, writeFile } from "./opfs.js";

let tw: TickwaveExports;
let m = 0;
let port: MessagePort | null = null;
let base = "";
let held = new Set<string>();

interface Decoded { handle: number; samples: Float32Array; rate: number }
const decoded = new Map<string, Decoded>();

export async function initSound(wasmUrl: string, soundsBase: string) {
  base = soundsBase;
  const bytes = await (await fetch(wasmUrl)).arrayBuffer();
  tw = await instantiate<TickwaveExports>(bytes);
  m = tw.tw_create();
}

export function setWorkletPort(p: MessagePort) {
  port?.close();
  port = p;
  held = new Set(); // a new worklet holds no sound yet: send them all again
  port.onmessage = e => {
    if (e.data?.t === "held") held = new Set(e.data.ids as string[]);
  };
}

function decodeBytes(bytes: Uint8Array): Decoded | null {
  const p = tw.tw_alloc(bytes.byteLength);
  new Uint8Array(tw.memory.buffer, p, bytes.byteLength).set(bytes);
  const handle = tw.tw_sample_decode(p, bytes.byteLength);
  tw.tw_free(p);
  if (!handle) return null;
  const length = tw.tw_sample_length(handle);
  const samples = new Float32Array(tw.memory.buffer, tw.tw_sample_data(handle), length).slice();
  return { handle, samples, rate: tw.tw_sample_rate(handle) };
}

/** A sound by its id, decoded once and kept. */
async function decode(id: string): Promise<Decoded> {
  const known = decoded.get(id);
  if (known) return known;
  let bytes: Uint8Array | null = null;
  const built = builtInSound(id);
  if (built) bytes = new Uint8Array(await (await fetch(base + built.file)).arrayBuffer());
  else if (id.startsWith("user.")) bytes = await readFile(`sounds/${id.slice(5)}.ogg`);
  const d = bytes ? decodeBytes(bytes) : null;
  if (!d) {
    if (id !== ROLE_DEFAULT) return decode(ROLE_DEFAULT); // a missing sound plays as the default
    throw new Error("The default sound cannot be read");
  }
  decoded.set(id, d);
  return d;
}

async function roles(spec: SoundSpec): Promise<{ wire: WireRole[]; args: number[]; ids: string[] }> {
  const wire: WireRole[] = [];
  const args: number[] = [];
  const ids: string[] = [];
  for (const role of [spec.accent, spec.beat, spec.subdivision]) {
    let d: Decoded;
    let id = role.sound;
    try { d = await decode(id); } catch { id = ROLE_DEFAULT; d = await decode(id); }
    // The sound's base is set on its handle before tickwave prepares it (ADR-0061).
    const base = id === role.sound ? role.base : A5_HZ; // the fallback, Woodblock, is at A5
    tw.tw_sample_set_base(d.handle, base);
    if (!decoded.has(id)) id = ROLE_DEFAULT;
    ids.push(id);
    wire.push({ id, samples: held.has(id) ? null : d.samples.slice(), sampleRate: d.rate, hz: role.hz, base, length_ms: role.length_ms });
    args.push(d.handle, role.hz, 1, role.length_ms);
  }
  return { wire, args, ids };
}

const transfers = (wire: WireRole[]) => wire.flatMap(w => (w.samples ? [w.samples.buffer] : [])) as ArrayBuffer[];

const PREPARED = "tickwave/prepared.bin";
const MAX_PREPARED = 16 * 1024 * 1024;

/** The sound of the next run: prepared here, or taken from prepared.bin when it was made from the
 *  same sound; then sent to the AudioWorklet with the bytes. */
export async function setSound(spec: SoundSpec, rate: number): Promise<{ prepared: boolean }> {
  const { wire, args } = await roles(spec);
  let saved = await readFile(PREPARED);
  if (saved && saved.byteLength > MAX_PREPARED) saved = null;
  let p = 0;
  if (saved) {
    p = tw.tw_alloc(saved.byteLength);
    new Uint8Array(tw.memory.buffer, p, saved.byteLength).set(saved);
  }
  const code = tw.tw_set_sound_saved(m, rate, ...args, p, saved?.byteLength ?? 0);
  if (p) tw.tw_free(p);
  if (code === 2) throw new Error("The sound cannot be prepared");
  let bytes: Uint8Array;
  if (code === 0 && saved) bytes = saved;
  else {
    const out = tw.tw_alloc(4);
    const size = tw.tw_save_prepared(m, out);
    const at = new Uint32Array(tw.memory.buffer, out, 1)[0];
    bytes = size > 0 ? new Uint8Array(tw.memory.buffer, at, size).slice() : new Uint8Array(0);
    if (at) tw.tw_free(at);
    tw.tw_free(out);
    // Written whole or not at all; a write that fails is ignored: the next visit prepares again.
    try { await writeFile(PREPARED, bytes); } catch { /* no OPFS */ }
  }
  const saved2 = bytes.slice().buffer;
  const msg: SoundMessage = { t: "sound", kind: "set", rate, roles: wire, saved: saved2 };
  port?.postMessage(msg, [...transfers(wire), saved2]);
  return { prepared: code !== 0 };
}

export async function preview(spec: SoundSpec, rate: number, type: 0 | 1 | 2 | "set") {
  const { wire } = await roles(spec);
  const msg: SoundMessage = type === "set"
    ? { t: "sound", kind: "previewSet", rate, roles: wire }
    : { t: "sound", kind: "preview", rate, roles: wire, type };
  port?.postMessage(msg, transfers(wire));
}

// ---- My sounds (DATA-FORMAT §3.2) ----

export const MAX_SOUND_BYTES = 1024 * 1024;
const MAX_SOUND_SECONDS = 2;

export type AddSoundError = "not_ogg" | "too_big" | "too_long";

/** Adds one of the user's files: no path from the file, a size cap before decoding, decoded before
 *  anything is written, all or nothing. */
export async function addSound(bytes: Uint8Array): Promise<{ id: string; length_ms: number; detected_hz: number; flatness: number } | { error: AddSoundError }> {
  if (bytes.byteLength > MAX_SOUND_BYTES) return { error: "too_big" };
  const d = decodeBytes(bytes);
  if (!d) return { error: "not_ogg" };
  const seconds = d.samples.length / d.rate;
  if (seconds > MAX_SOUND_SECONDS) { tw.tw_sample_release(d.handle); return { error: "too_long" }; }
  const { hz, flatness } = detect(d.handle);
  const id = crypto.randomUUID();
  await writeFile(`sounds/${id}.ogg`, bytes);
  decoded.set(`user.${id}`, d);
  return { id, length_ms: Math.round(seconds * 1000), detected_hz: hz, flatness };
}

/** The pitch a sound was recorded at, measured by tickwave (ADR-0061). A failure reads as no clear
 *  pitch: flatness 1, which the app treats as C4. */
function detect(handle: number): { hz: number; flatness: number } {
  const out = tw.tw_alloc(16);
  try {
    if (tw.tw_sample_detect(handle, out, out + 8) !== 0) return { hz: 0, flatness: 1 };
    const [hz, flatness] = new Float64Array(tw.memory.buffer, out, 2);
    return { hz, flatness };
  } finally {
    tw.tw_free(out);
  }
}

export async function deleteSoundFile(id: string) {
  await removeFile(`sounds/${id}.ogg`);
  const d = decoded.get(`user.${id}`);
  if (d) { tw.tw_sample_release(d.handle); decoded.delete(`user.${id}`); }
}

/** How long a sound lasts, in ms, as decoded: for the end of the length slider (5.2.2). */
export async function soundLength(id: string): Promise<number> {
  const d = await decode(id);
  return Math.round((d.samples.length / d.rate) * 1000);
}

/** Files of My sounds with no entry, left by a crash in between, are deleted at the start. */
export async function sweepSounds(ids: string[], list: () => Promise<string[]>) {
  const keep = new Set(ids.map(id => `${id}.ogg`));
  for (const name of await list()) if (!keep.has(name)) await removeFile(`sounds/${name}`);
}
