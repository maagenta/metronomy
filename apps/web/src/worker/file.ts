// The .metronomy file (METRONOMY-FILE.md): export and import. The import treats the file as
// untrusted input (§7): a size cap before parsing, a staging model, validation, then one
// transaction; no path is ever made from its contents, and nothing is written when it fails.

import type { Preset, Setlist } from "../shared/model.js";
import { Adjustments, cleanName, freeName, isUuid, validatePreset } from "../shared/validate.js";
import { library, writeImport } from "./db.js";

export const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_PRESETS = 2000;
const MAX_ITEMS = 500;
const FORMAT_VERSION = 1;

export function exportFile(presetIds: string[], setlistIds: string[]): { text: string; presets: number; setlists: number } {
  const lib = library();
  const setlists = lib.setlists.filter(s => setlistIds.includes(s.id));
  // Exporting a setlist includes every preset it lists (§4).
  const ids = new Set(presetIds);
  for (const s of setlists) for (const id of s.presetIds) ids.add(id);
  const presets = lib.presets.filter(p => ids.has(p.id));
  const body = {
    format: "metronomy.export",
    formatVersion: FORMAT_VERSION,
    exportedAt: new Date().toISOString().replace(/\.\d{3}Z$/, "Z"),
    app: { name: "Metronomy", versionCode: 1 },
    presets: presets.map(p => ({
      id: p.id, name: p.name, mode: p.mode, tempo: p.tempo, pattern: p.pattern,
      countIn: p.countIn, timer: p.timer,
      mute: { enabled: p.mute.enabled, regularBars: p.mute.regularBars, randomBars: p.mute.randomBars, randomBeats: p.mute.randomBeats },
      speedTrainer: p.speedTrainer,
    })),
    setlists: setlists.map(s => ({
      id: s.id, name: s.name, pauseBetweenItemsSeconds: s.pauseBetweenItemsSeconds,
      items: s.presetIds.map(presetId => ({ presetId })),
    })),
  };
  return { text: JSON.stringify(body, null, 2) + "\n", presets: presets.length, setlists: setlists.length };
}

export type ImportError = "not_metronomy" | "too_big" | "reference" | "limit";

export interface ImportCheck {
  ok: true;
  presets: number;
  setlists: number;
  duplicatePresets: number;
  duplicateSetlists: number;
}

export interface ImportResult {
  ok: true;
  presets: number;
  setlists: number;
  adjusted: number;
  renamed: number;
  newer: boolean;
}

interface Staged {
  presets: Preset[];
  setlists: Setlist[];
  adjusted: number;
  newer: boolean;
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

function stage(bytes: Uint8Array): Staged | { error: ImportError } {
  if (bytes.byteLength > MAX_FILE_BYTES) return { error: "too_big" };
  let json: unknown;
  try {
    json = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    return { error: "not_metronomy" };
  }
  if (!isObj(json) || json.format !== "metronomy.export" || typeof json.formatVersion !== "number") return { error: "not_metronomy" };
  const rawPresets = Array.isArray(json.presets) ? json.presets : [];
  const rawSetlists = Array.isArray(json.setlists) ? json.setlists : [];
  if (rawPresets.length > MAX_PRESETS) return { error: "limit" };
  const adj = new Adjustments();
  const presets: Preset[] = [];
  try {
    for (const raw of rawPresets) {
      if (!isObj(raw) || !isUuid(raw.id)) return { error: "not_metronomy" };
      const fields = validatePreset(raw, adj);
      const name = typeof raw.name === "string" ? cleanName(raw.name) : "";
      if (typeof raw.name === "string" && raw.name.trim().length > 120) adj.note();
      presets.push({ id: raw.id.toLowerCase(), name, ...fields });
    }
  } catch {
    return { error: "not_metronomy" }; // a pattern Pattern::parse refuses rejects the file
  }
  const known = new Set(presets.map(p => p.id));
  const setlists: Setlist[] = [];
  for (const raw of rawSetlists) {
    if (!isObj(raw) || !isUuid(raw.id)) return { error: "not_metronomy" };
    const items = Array.isArray(raw.items) ? raw.items : [];
    if (items.length > MAX_ITEMS) return { error: "limit" };
    const presetIds: string[] = [];
    for (const it of items) {
      if (!isObj(it) || !isUuid(it.presetId)) return { error: "not_metronomy" };
      const id = it.presetId.toLowerCase();
      if (!known.has(id)) return { error: "reference" };
      presetIds.push(id);
    }
    let pause = typeof raw.pauseBetweenItemsSeconds === "number" && Number.isFinite(raw.pauseBetweenItemsSeconds) ? Math.round(raw.pauseBetweenItemsSeconds) : 0;
    if (pause < 0 || pause > 3599) { pause = Math.min(3599, Math.max(0, pause)); adj.note(); }
    setlists.push({ id: raw.id.toLowerCase(), name: typeof raw.name === "string" ? cleanName(raw.name) : "", presetIds, pauseBetweenItemsSeconds: pause });
  }
  return { presets, setlists, adjusted: adj.count, newer: (json.formatVersion as number) > FORMAT_VERSION };
}

export function checkImport(bytes: Uint8Array): ImportCheck | { error: ImportError } {
  const s = stage(bytes);
  if ("error" in s) return s;
  const lib = library();
  const presetIds = new Set(lib.presets.map(p => p.id));
  const setlistIds = new Set(lib.setlists.map(x => x.id));
  return {
    ok: true,
    presets: s.presets.length,
    setlists: s.setlists.length,
    duplicatePresets: s.presets.filter(p => presetIds.has(p.id)).length,
    duplicateSetlists: s.setlists.filter(x => setlistIds.has(x.id)).length,
  };
}

/** Writes the import: with Add copies, duplicates get fresh ids and the references are rewritten;
 *  with Merge, they replace what the library holds (§7 item 6). Taken names get " (2)" (ADR-0034). */
export function runImport(bytes: Uint8Array, mode: "copies" | "merge"): ImportResult | { error: ImportError } {
  const s = stage(bytes);
  if ("error" in s) return s;
  const lib = library();
  const presetIds = new Set(lib.presets.map(p => p.id));
  const setlistIds = new Set(lib.setlists.map(x => x.id));
  const remap = new Map<string, string>();
  let renamed = 0;
  const presetNames = lib.presets.map(p => p.name);
  const presets = s.presets.map(p => {
    let id = p.id;
    if (presetIds.has(id) && mode === "copies") { id = crypto.randomUUID(); remap.set(p.id, id); }
    // Names already taken by another preset of the library, or of this file, get " (2)".
    const others = mode === "merge" ? presetNames.filter((_, i) => lib.presets[i]?.id !== id) : presetNames;
    const name = freeName(p.name || `${Math.round(p.tempo / 1e6)} bpm`, others);
    if (name !== p.name) renamed++;
    presetNames.push(name);
    return { ...p, id, name };
  });
  const setlistNames = lib.setlists.map(x => x.name);
  const setlists = s.setlists.map(x => {
    let id = x.id;
    if (setlistIds.has(id) && mode === "copies") id = crypto.randomUUID();
    const others = mode === "merge" ? setlistNames.filter((_, i) => lib.setlists[i]?.id !== id) : setlistNames;
    const name = freeName(x.name || "Setlist", others);
    if (name !== x.name) renamed++;
    setlistNames.push(name);
    return { ...x, id, name, presetIds: x.presetIds.map(pid => remap.get(pid) ?? pid) };
  });
  writeImport(presets, setlists);
  return { ok: true, presets: presets.length, setlists: setlists.length, adjusted: s.adjusted, renamed, newer: s.newer };
}
