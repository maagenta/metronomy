// The Web Worker (ADR-0040 item 4): it prepares the sound, holds the database and the files. The
// page calls it with { id, m, a } and gets { id, r } or { id, e } back.

import type { WorkerAnswer, WorkerCall } from "../shared/messages.js";
import type { Preset, Setlist } from "../shared/model.js";
import type { SoundSpec } from "../shared/sounds.js";
import * as db from "./db.js";
import { checkImport, exportFile, runImport } from "./file.js";
import { listFiles } from "./opfs.js";
import * as sound from "./sound.js";

let rate = 48000;

const methods: Record<string, (...args: any[]) => unknown> = {
  async init(urls: { tickwave: string; sqlite: string; sounds: string }, sampleRate: number) {
    rate = sampleRate;
    await Promise.all([db.openDatabase(urls.sqlite), sound.initSound(urls.tickwave, urls.sounds)]);
    const prefs = db.kvGet("prefs");
    const ids = ((prefs as { my_sounds?: { id: string }[] } | null)?.my_sounds ?? []).map(s => s.id);
    sound.sweepSounds(ids, () => listFiles("sounds")).catch(() => {});
    return { prefs, state: db.kvGet("state"), library: db.library(), storage: db.storage };
  },
  close() { db.closeDatabase(); },
  rate(sampleRate: number) { rate = sampleRate; },

  kvSet(key: string, value: unknown) { db.kvSet(key, value); },
  library() { return db.library(); },
  savePreset(p: Preset, after: string | null) { db.savePreset(p, after); return db.library(); },
  deletePresets(ids: string[]) { const undo = db.deletePresets(ids); return { library: db.library(), undo }; },
  restorePresets(undo: db.PresetUndo) { db.restorePresets(undo); return db.library(); },
  saveSetlist(s: Setlist, after: string | null) { db.saveSetlist(s, after); return db.library(); },
  deleteSetlists(ids: string[]) { const undo = db.deleteSetlists(ids); return { library: db.library(), undo }; },
  restoreSetlists(undo: db.SetlistUndo) { db.restoreSetlists(undo); return db.library(); },
  setPause(id: string, seconds: number) { db.setPause(id, seconds); return db.library(); },

  exportFile(presetIds: string[], setlistIds: string[]) { return exportFile(presetIds, setlistIds); },
  checkImport(bytes: Uint8Array) { return checkImport(bytes); },
  runImport(bytes: Uint8Array, mode: "copies" | "merge") {
    const result = runImport(bytes, mode);
    return { result, library: db.library() };
  },

  setSound(spec: SoundSpec) { return sound.setSound(spec, rate); },
  preview(spec: SoundSpec, type: 0 | 1 | 2 | "set") { return sound.preview(spec, rate, type); },
  addSound(bytes: Uint8Array) { return sound.addSound(bytes); },
  deleteSoundFile(id: string) { return sound.deleteSoundFile(id); },
  soundLength(id: string) { return sound.soundLength(id); },
};

self.onmessage = async (e: MessageEvent) => {
  const data = e.data as WorkerCall | { t: "workletPort"; port: MessagePort };
  if ("t" in data && data.t === "workletPort") {
    sound.setWorkletPort(data.port);
    return;
  }
  const call = data as WorkerCall;
  const answer: WorkerAnswer = { id: call.id };
  try {
    const fn = methods[call.m];
    if (!fn) throw new Error(`No method ${call.m}`);
    answer.r = await fn(...call.a);
  } catch (err) {
    answer.e = err instanceof Error ? err.message : String(err);
  }
  (self as unknown as Worker).postMessage(answer);
};
