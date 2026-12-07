// How values are written on the screens.

import { bpmOf, type Preset } from "../shared/model.js";
import { tryParse } from "../shared/pattern.js";

const MARKS: [number, string][] = [[20, "Larghissimo"], [40, "Grave"], [60, "Largo"], [66, "Larghetto"], [76, "Adagio"], [108, "Andante"], [120, "Moderato"], [156, "Allegro"], [176, "Vivace"], [200, "Presto"], [Infinity, "Prestissimo"]];

/** The Italian name of a tempo (TP-11, 0.3.3). */
export const tempoMarking = (bpm: number) => (MARKS.find(m => bpm < m[0]) ?? MARKS[MARKS.length - 1])[1];

const p2 = (v: number) => String(v).padStart(2, "0");

/** Seconds as 00:00, and h:mm:ss from one hour (PREFERENCES *Elapsed time*). */
export function clock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return s >= 3600 ? `${Math.floor(s / 3600)}:${p2(Math.floor(s / 60) % 60)}:${p2(s % 60)}` : `${p2(Math.floor(s / 60))}:${p2(s % 60)}`;
}

/** Seconds as m:ss: what is left of Stop after, and the pause between items (0:05, 3:00). */
export const short = (seconds: number) => `${Math.floor(seconds / 60)}:${p2(Math.floor(seconds) % 60)}`;

/** Seconds as mm:ss, for a field (00:00). */
export const field = (seconds: number) => `${p2(Math.floor(seconds / 60))}:${p2(Math.floor(seconds) % 60)}`;

/** "12:30" or "750" read back as seconds; null when it is not a time. */
export function readTime(text: string, max: number): number | null {
  const t = text.trim();
  let s: number;
  const m = /^(\d{1,2}):(\d{1,2})$/.exec(t);
  if (m) {
    if (Number(m[2]) > 59) return null;
    s = Number(m[1]) * 60 + Number(m[2]);
  } else if (/^\d{1,4}$/.test(t)) s = Number(t);
  else return null;
  return s > max ? null : s;
}

export const plural = (n: number, one: string, many = one + "s") => `${n} ${n === 1 ? one : many}`;

/** "96 bpm, 4 beats per bar", as the preset row words it (0.5.3). */
export function presetSummary(p: Pick<Preset, "tempo" | "pattern">): string {
  const beats = tryParse(p.pattern)?.length ?? 4;
  return `${Math.round(bpmOf(p.tempo))} bpm, ${plural(beats, "beat")} per bar`;
}

export const bpmText = (micro: number) => String(Math.round(bpmOf(micro)));
