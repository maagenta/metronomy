// The library and the preferences: SQLite in the Worker, with the opfs-sahpool storage in the
// page's private file system (ADR-0040 item 6). The schema is Room's (DATA-FORMAT §2), so the
// queries, the transactions (ADR-0033) and the migrations are the same as Android's. The
// preferences and the current state, which Android keeps in DataStore, are rows of a small
// key-value table.

import sqlite3InitModule from "../../vendor/sqlite/sqlite3.mjs";
import type { Preset, Setlist } from "../shared/model.js";
import { parsePattern } from "../shared/pattern.js";
import { Adjustments, readCountIn, readMute, readSpeedTrainer, readTimer } from "../shared/validate.js";

type DB = {
  exec(sql: string | { sql: string; bind?: unknown[] }, opts?: Record<string, unknown>): unknown;
  selectObjects(sql: string, bind?: unknown[]): Record<string, unknown>[];
  selectValue(sql: string, bind?: unknown[]): unknown;
  transaction<T>(fn: (db: DB) => T): T;
  close(): void;
};

const SCHEMA = `
CREATE TABLE IF NOT EXISTS preset(
  id TEXT PRIMARY KEY, name TEXT NOT NULL, createdAt INTEGER NOT NULL, updatedAt INTEGER NOT NULL,
  sortIndex INTEGER NOT NULL, beatsPerBar INTEGER NOT NULL, mode TEXT NOT NULL, tempo INTEGER NOT NULL,
  pattern TEXT NOT NULL, countIn TEXT NOT NULL, timer TEXT NOT NULL, mute TEXT NOT NULL,
  speedTrainer TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS setlist(
  id TEXT PRIMARY KEY, name TEXT NOT NULL, createdAt INTEGER, updatedAt INTEGER,
  sortIndex INTEGER NOT NULL, pauseBetweenItemsSeconds INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS setlistItem(
  id TEXT PRIMARY KEY,
  setlistId TEXT NOT NULL REFERENCES setlist(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  presetId TEXT NOT NULL REFERENCES preset(id) ON DELETE RESTRICT,
  UNIQUE(setlistId, position));
CREATE TABLE IF NOT EXISTS kv(key TEXT PRIMARY KEY, value TEXT NOT NULL);
`;

let db: DB | null = null;
let pool: { pauseVfs(): unknown; unpauseVfs(): Promise<unknown> } | null = null;
export let storage: "opfs" | "memory" = "memory";

export async function openDatabase(wasmUrl: string): Promise<void> {
  const init = sqlite3InitModule as unknown as (o: { locateFile: (f: string) => string; print?: () => void; printErr?: () => void }) => Promise<any>;
  const sqlite3 = await init({ locateFile: () => wasmUrl, print: () => {}, printErr: () => {} });
  try {
    const util = await sqlite3.installOpfsSAHPoolVfs({ name: "metronomy-pool", directory: ".metronomy-db", preserveOnInitFailure: true });
    pool = util;
    db = new util.OpfsSAHPoolDb("/metronomy.db") as DB;
    storage = "opfs";
  } catch (err) {
    // No OPFS with synchronous access (or another tab holds it): the library lives in memory, and
    // the page says so.
    if (String(err).match(/Access Handle|NoModificationAllowed|locked|InvalidState/i)) throw new Error("locked");
    db = new sqlite3.oo1.DB(":memory:") as DB;
    storage = "memory";
  }
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec(SCHEMA);
  if (Number(db.selectValue("PRAGMA user_version")) === 0) db.exec("PRAGMA user_version = 1;");
}

export function closeDatabase() {
  db?.close();
  db = null;
  pool?.pauseVfs();
}

const d = () => {
  if (!db) throw new Error("The database is not open");
  return db;
};

// ---- Preferences and the current state ----

export function kvGet(key: string): unknown {
  const row = d().selectObjects("SELECT value FROM kv WHERE key = ?", [key])[0];
  if (!row) return null;
  try { return JSON.parse(String(row.value)); } catch { return null; }
}

export function kvSet(key: string, value: unknown) {
  d().exec({ sql: "INSERT INTO kv(key, value) VALUES(?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", bind: [key, JSON.stringify(value)] });
}

// ---- The library ----

export interface Library { presets: Preset[]; setlists: Setlist[]; unreadable: number }

function rowToPreset(r: Record<string, unknown>): Preset | null {
  const adj = new Adjustments();
  try {
    const pattern = String(r.pattern);
    parsePattern(pattern);
    return {
      id: String(r.id),
      name: String(r.name),
      mode: r.mode === "Standard" ? "Standard" : "Advanced",
      tempo: Number(r.tempo),
      pattern,
      countIn: readCountIn(JSON.parse(String(r.countIn)), adj),
      timer: readTimer(JSON.parse(String(r.timer)), adj),
      mute: readMute(JSON.parse(String(r.mute)), adj),
      speedTrainer: readSpeedTrainer(JSON.parse(String(r.speedTrainer)), adj),
    };
  } catch {
    return null; // marked unreadable and reported; the rest of the library loads (DATA-FORMAT §2.4)
  }
}

export function library(): Library {
  const rows = d().selectObjects("SELECT * FROM preset ORDER BY sortIndex, createdAt");
  const presets: Preset[] = [];
  let unreadable = 0;
  for (const r of rows) {
    const p = rowToPreset(r);
    if (p) presets.push(p); else unreadable++;
  }
  const items = d().selectObjects("SELECT setlistId, presetId FROM setlistItem ORDER BY setlistId, position");
  const bySetlist = new Map<string, string[]>();
  for (const it of items) {
    const list = bySetlist.get(String(it.setlistId)) ?? [];
    list.push(String(it.presetId));
    bySetlist.set(String(it.setlistId), list);
  }
  const setlists = d().selectObjects("SELECT * FROM setlist ORDER BY sortIndex, createdAt").map(r => ({
    id: String(r.id),
    name: String(r.name),
    presetIds: bySetlist.get(String(r.id)) ?? [],
    pauseBetweenItemsSeconds: Number(r.pauseBetweenItemsSeconds) || 0,
  }));
  return { presets, setlists, unreadable };
}

const beatsOf = (pattern: string) => parsePattern(pattern).length;

/** Writes a preset: a new one at the end, or right under `after` (a copy); an existing one in its
 *  place, keeping its id, so it stays in its setlists. */
export function savePreset(p: Preset, after: string | null = null) {
  d().transaction(db => savePresetIn(db, p, after));
}

function savePresetIn(db: DB, p: Preset, after: string | null) {
  const now = Date.now();
  {
    const exists = db.selectValue("SELECT COUNT(*) FROM preset WHERE id = ?", [p.id]);
    const cols = [p.name, beatsOf(p.pattern), p.mode, p.tempo, p.pattern, JSON.stringify(p.countIn), JSON.stringify(p.timer), JSON.stringify(p.mute), JSON.stringify(p.speedTrainer)];
    if (Number(exists) > 0) {
      db.exec({ sql: "UPDATE preset SET name=?, beatsPerBar=?, mode=?, tempo=?, pattern=?, countIn=?, timer=?, mute=?, speedTrainer=?, updatedAt=? WHERE id=?", bind: [...cols, now, p.id] });
      return;
    }
    let index: number;
    if (after) {
      index = Number(db.selectValue("SELECT sortIndex FROM preset WHERE id = ?", [after]) ?? -1) + 1;
      db.exec({ sql: "UPDATE preset SET sortIndex = sortIndex + 1 WHERE sortIndex >= ?", bind: [index] });
    } else {
      index = Number(db.selectValue("SELECT COALESCE(MAX(sortIndex), -1) FROM preset")) + 1;
    }
    db.exec({ sql: "INSERT INTO preset(id, name, beatsPerBar, mode, tempo, pattern, countIn, timer, mute, speedTrainer, createdAt, updatedAt, sortIndex) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)", bind: [p.id, ...cols, now, now, index] });
  }
}

export interface PresetUndo {
  presets: { preset: Preset; sortIndex: number }[];
  items: { id: string; setlistId: string; position: number; presetId: string }[];
}

/** Deletes presets and takes them out of their setlists in one transaction, closing the gaps
 *  (ADR-0033). Returns what Undo puts back. */
export function deletePresets(ids: string[]): PresetUndo {
  const undo: PresetUndo = { presets: [], items: [] };
  d().transaction(db => {
    for (const id of ids) {
      const row = db.selectObjects("SELECT * FROM preset WHERE id = ?", [id])[0];
      if (!row) continue;
      const preset = rowToPreset(row);
      if (preset) undo.presets.push({ preset, sortIndex: Number(row.sortIndex) });
      for (const it of db.selectObjects("SELECT * FROM setlistItem WHERE presetId = ?", [id])) {
        undo.items.push({ id: String(it.id), setlistId: String(it.setlistId), position: Number(it.position), presetId: id });
      }
      db.exec({ sql: "DELETE FROM setlistItem WHERE presetId = ?", bind: [id] });
      db.exec({ sql: "DELETE FROM preset WHERE id = ?", bind: [id] });
    }
    // Close the gaps: positions stay dense and 0-based (DATA-FORMAT §2.2).
    for (const setlistId of new Set(undo.items.map(i => i.setlistId))) renumber(db, setlistId);
  });
  return undo;
}

function renumber(db: DB, setlistId: string) {
  const items = db.selectObjects("SELECT id FROM setlistItem WHERE setlistId = ? ORDER BY position", [setlistId]);
  // Two passes, so the UNIQUE(setlistId, position) never meets two rows at once.
  items.forEach((it, i) => db.exec({ sql: "UPDATE setlistItem SET position = ? WHERE id = ?", bind: [-1 - i, it.id] }));
  items.forEach((it, i) => db.exec({ sql: "UPDATE setlistItem SET position = ? WHERE id = ?", bind: [i, it.id] }));
}

/** Undo of deletePresets: each preset and each item back at its place. */
export function restorePresets(undo: PresetUndo) {
  const now = Date.now();
  d().transaction(db => {
    // A delete leaves its places free, so each comes back to its own; the others move only if
    // something took that place since, or the second one back would push the rest down.
    for (const { preset: p, sortIndex } of [...undo.presets].sort((a, b) => a.sortIndex - b.sortIndex)) {
      if (Number(db.selectValue("SELECT COUNT(*) FROM preset WHERE sortIndex = ?", [sortIndex])) > 0) {
        db.exec({ sql: "UPDATE preset SET sortIndex = sortIndex + 1 WHERE sortIndex >= ?", bind: [sortIndex] });
      }
      db.exec({ sql: "INSERT INTO preset(id, name, beatsPerBar, mode, tempo, pattern, countIn, timer, mute, speedTrainer, createdAt, updatedAt, sortIndex) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)", bind: [p.id, p.name, beatsOf(p.pattern), p.mode, p.tempo, p.pattern, JSON.stringify(p.countIn), JSON.stringify(p.timer), JSON.stringify(p.mute), JSON.stringify(p.speedTrainer), now, now, sortIndex] });
    }
    const bySetlist = new Map<string, PresetUndo["items"]>();
    for (const it of undo.items) bySetlist.set(it.setlistId, [...(bySetlist.get(it.setlistId) ?? []), it]);
    for (const [setlistId, items] of bySetlist) {
      if (Number(db.selectValue("SELECT COUNT(*) FROM setlist WHERE id = ?", [setlistId])) === 0) continue;
      const current = db.selectObjects("SELECT id, presetId FROM setlistItem WHERE setlistId = ? ORDER BY position", [setlistId]).map(r => ({ id: String(r.id), presetId: String(r.presetId) }));
      for (const it of [...items].sort((a, b) => a.position - b.position)) current.splice(Math.min(it.position, current.length), 0, { id: it.id, presetId: it.presetId });
      writeItems(db, setlistId, current);
    }
  });
}

function writeItems(db: DB, setlistId: string, items: { id: string; presetId: string }[]) {
  db.exec({ sql: "DELETE FROM setlistItem WHERE setlistId = ?", bind: [setlistId] });
  items.forEach((it, i) => db.exec({ sql: "INSERT INTO setlistItem(id, setlistId, position, presetId) VALUES(?,?,?,?)", bind: [it.id, setlistId, i, it.presetId] }));
}

export function saveSetlist(s: Setlist, after: string | null = null) {
  d().transaction(db => saveSetlistIn(db, s, after));
}

function saveSetlistIn(db: DB, s: Setlist, after: string | null) {
  const now = Date.now();
  {
    const exists = Number(db.selectValue("SELECT COUNT(*) FROM setlist WHERE id = ?", [s.id])) > 0;
    if (exists) {
      db.exec({ sql: "UPDATE setlist SET name = ?, pauseBetweenItemsSeconds = ?, updatedAt = ? WHERE id = ?", bind: [s.name, s.pauseBetweenItemsSeconds, now, s.id] });
    } else {
      let index: number;
      if (after) {
        index = Number(db.selectValue("SELECT sortIndex FROM setlist WHERE id = ?", [after]) ?? -1) + 1;
        db.exec({ sql: "UPDATE setlist SET sortIndex = sortIndex + 1 WHERE sortIndex >= ?", bind: [index] });
      } else index = Number(db.selectValue("SELECT COALESCE(MAX(sortIndex), -1) FROM setlist")) + 1;
      db.exec({ sql: "INSERT INTO setlist(id, name, createdAt, updatedAt, sortIndex, pauseBetweenItemsSeconds) VALUES(?,?,?,?,?,?)", bind: [s.id, s.name, now, now, index, s.pauseBetweenItemsSeconds] });
    }
    writeItems(db, s.id, s.presetIds.map(presetId => ({ id: crypto.randomUUID(), presetId })));
  }
}

export function setPause(setlistId: string, seconds: number) {
  d().exec({ sql: "UPDATE setlist SET pauseBetweenItemsSeconds = ?, updatedAt = ? WHERE id = ?", bind: [seconds, Date.now(), setlistId] });
}

export interface SetlistUndo { setlists: { setlist: Setlist; sortIndex: number }[] }

export function deleteSetlists(ids: string[]): SetlistUndo {
  const undo: SetlistUndo = { setlists: [] };
  const lib = library();
  d().transaction(db => {
    for (const id of ids) {
      const s = lib.setlists.find(x => x.id === id);
      if (!s) continue;
      undo.setlists.push({ setlist: s, sortIndex: Number(db.selectValue("SELECT sortIndex FROM setlist WHERE id = ?", [id])) });
      db.exec({ sql: "DELETE FROM setlist WHERE id = ?", bind: [id] });
    }
  });
  return undo;
}

export function restoreSetlists(undo: SetlistUndo) {
  const now = Date.now();
  const known = new Set(library().presets.map(p => p.id));
  d().transaction(db => {
    for (const { setlist: s, sortIndex } of [...undo.setlists].sort((a, b) => a.sortIndex - b.sortIndex)) {
      if (Number(db.selectValue("SELECT COUNT(*) FROM setlist WHERE sortIndex = ?", [sortIndex])) > 0) {
        db.exec({ sql: "UPDATE setlist SET sortIndex = sortIndex + 1 WHERE sortIndex >= ?", bind: [sortIndex] });
      }
      db.exec({ sql: "INSERT INTO setlist(id, name, createdAt, updatedAt, sortIndex, pauseBetweenItemsSeconds) VALUES(?,?,?,?,?,?)", bind: [s.id, s.name, now, now, sortIndex, s.pauseBetweenItemsSeconds] });
      writeItems(db, s.id, s.presetIds.filter(id => known.has(id)).map(presetId => ({ id: crypto.randomUUID(), presetId })));
    }
  });
}

/** Writes an import in one transaction: the presets, then the setlists (METRONOMY-FILE §7). */
export function writeImport(presets: Preset[], setlists: Setlist[]) {
  d().transaction(db => {
    for (const p of presets) savePresetIn(db, p, null);
    for (const s of setlists) saveSetlistIn(db, s, null);
  });
}
