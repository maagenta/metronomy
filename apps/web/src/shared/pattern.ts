// The Pattern of DOMAIN §3 and §5, as the app edits it: 1 to 16 beats, each of 1 to 16 cells, each
// cell a set of the three sounds (bits A = 1, B = 2, C = 4; 0 is silence). Written and read in
// tickwave's notation (PROPERTIES §4.1), in the one form of DATA-FORMAT §2.1:
//   [a, [b,c,c], b, b]
// lower case, the letters of a cell in the order a, b, c, ", " between beats, "," inside a sublist,
// "s" alone for silence.

export const A = 1;
export const B = 2;
export const C = 4;
export const MAX_BEATS = 16;
export const MAX_CELLS = 16;

export type Cell = number;
export type Beat = Cell[];
export type Pattern = Beat[];
export type BeatState = "accent" | "normal" | "muted";

export class PatternError extends Error {}

function cellText(cell: Cell): string {
  if (cell === 0) return "s";
  return (cell & A ? "a" : "") + (cell & B ? "b" : "") + (cell & C ? "c" : "");
}

export function formatPattern(p: Pattern): string {
  return "[" + p.map(beat => (beat.length === 1 ? cellText(beat[0]) : "[" + beat.map(cellText).join(",") + "]")).join(", ") + "]";
}

/** Reads the notation whole, or throws: a pattern is read whole or not at all (METRONOMY-FILE §6). */
export function parsePattern(text: string): Pattern {
  let i = 0;
  const s = String(text);
  const ws = () => { while (i < s.length && /\s/.test(s[i])) i++; };
  const expect = (ch: string) => {
    ws();
    if (s[i] !== ch) throw new PatternError(`Expected "${ch}" at ${i}`);
    i++;
  };
  const group = (): Cell => {
    ws();
    let cell = 0, letters = 0, silence = false;
    while (i < s.length && /[abcsABCS]/.test(s[i])) {
      const ch = s[i].toLowerCase();
      if (ch === "s") silence = true;
      else {
        const bit = ch === "a" ? A : ch === "b" ? B : C;
        if (cell & bit) throw new PatternError(`"${ch}" twice in one click at ${i}`);
        cell |= bit;
      }
      letters++;
      i++;
    }
    if (letters === 0) throw new PatternError(`Expected a click at ${i}`);
    if (silence && letters > 1) throw new PatternError(`"s" mixed with other letters at ${i}`);
    return cell;
  };
  const beat = (): Beat => {
    ws();
    if (s[i] === "[") {
      i++;
      const cells: Cell[] = [group()];
      ws();
      while (s[i] === ",") { i++; cells.push(group()); ws(); }
      expect("]");
      if (cells.length > MAX_CELLS) throw new PatternError("More than 16 clicks in a beat");
      return cells;
    }
    return [group()];
  };
  expect("[");
  const beats: Pattern = [beat()];
  ws();
  while (s[i] === ",") { i++; beats.push(beat()); ws(); }
  expect("]");
  ws();
  if (i !== s.length) throw new PatternError(`Unexpected "${s[i]}" at ${i}`);
  if (beats.length > MAX_BEATS) throw new PatternError("More than 16 beats");
  return beats;
}

export function tryParse(text: string | null | undefined): Pattern | null {
  if (text == null) return null;
  try { return parsePattern(text); } catch { return null; }
}

/** Writes the notation again in its one form, so that two equal patterns are the same string. */
export const normalise = (text: string) => formatPattern(parsePattern(text));

export const beatsPerBar = (p: Pattern) => p.length;
/** The main screen's Clicks/beat: every beat the same number; the first beat's when they differ. */
export const clicksPerBeat = (p: Pattern) => p[0]?.length ?? 1;
export const columns = (p: Pattern) => p.reduce((n, beat) => n + beat.length, 0);

function standardBeat(state: BeatState, clicks: number): Beat {
  if (state === "muted") return Array(clicks).fill(0);
  return [state === "accent" ? A : B, ...Array(clicks - 1).fill(C)];
}

/** The standard pattern: beat 1 accented, the rest normal, every beat `clicks` cells. */
export function standardPattern(beats = 4, clicks = 1, states?: BeatState[]): Pattern {
  return Array.from({ length: beats }, (_, b) => standardBeat(states?.[b] ?? (b === 0 ? "accent" : "normal"), clicks));
}

/** A beat's state as the beat lights show it (ME-5): every cell silent is muted; an accent in its
 *  first cell is accented; otherwise normal. */
export function beatState(beat: Beat): BeatState {
  if (beat.every(c => c === 0)) return "muted";
  return beat[0] & A ? "accent" : "normal";
}
export const beatStates = (p: Pattern) => p.map(beatState);

/** Taps a beat light: accented → normal → muted → accented (ME-5). */
export function cycleBeat(p: Pattern, index: number): Pattern {
  const next: Record<BeatState, BeatState> = { accent: "normal", normal: "muted", muted: "accent" };
  return p.map((beat, b) => (b === index ? standardBeat(next[beatState(beat)], beat.length) : beat));
}

/** Beats per bar in the standard editor: the beats that remain keep their state, new ones come in
 *  normal, with the clicks of the first beat (ME-5). In the rhythm editor, the cells of a beat that
 *  remains keep their sounds, and a new beat is a normal beat (UI-SPEC §4.1). */
export function setBeats(p: Pattern, n: number): Pattern {
  const k = clicksPerBeat(p);
  return Array.from({ length: n }, (_, b) => (b < p.length ? p[b].slice() : standardBeat("normal", k)));
}

/** Clicks per beat for every beat (ADR-0019): cells whose position still exists keep their sounds,
 *  new cells play the subdivision sound; a muted beat stays silent (standard mode). */
export function setClicks(p: Pattern, k: number, mode: "Standard" | "Advanced"): Pattern {
  return p.map(beat => {
    if (mode === "Standard") return standardBeat(beatState(beat), k);
    return Array.from({ length: k }, (_, s) => (s < beat.length ? beat[s] : C));
  });
}

/** A cell of the rhythm editor: that row's sound on or off in that slot. */
export function toggleCell(p: Pattern, beat: number, cell: number, bit: number): Pattern {
  return p.map((b, i) => (i === beat ? b.map((c, j) => (j === cell ? c ^ bit : c)) : b));
}

/** Reset (MO-5): the standard pattern with the same beats and clicks. */
export const resetPattern = (p: Pattern) => standardPattern(p.length, clicksPerBeat(p));

// ---- Polyrhythm generator (DOMAIN §5.3) ----

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
const lcm = (a: number, b: number) => (a / gcd(a, b)) * b;

/** Clicks per beat of a polyrhythm: lcm(A, B, C) ÷ A. */
export function polyClicks(a: number, b: number, c: number | null): number {
  const l = c == null ? lcm(a, b) : lcm(lcm(a, b), c);
  return l / a;
}
export const polyFits = (a: number, b: number, c: number | null) => polyClicks(a, b, c) <= MAX_CELLS;

export function polyrhythm(a: number, b: number, c: number | null): Pattern {
  const k = polyClicks(a, b, c);
  if (k > MAX_CELLS) throw new PatternError("Does not fit the grid");
  const total = a * k;
  const cells = Array<number>(total).fill(0);
  const voice = (n: number, bit: number) => { for (let i = 0; i < n; i++) cells[(i * total) / n] |= bit; };
  voice(a, A);
  voice(b, B);
  if (c != null) voice(c, C);
  return Array.from({ length: a }, (_, beat) => cells.slice(beat * k, beat * k + k));
}

export const samePattern = (x: Pattern, y: Pattern) => formatPattern(x) === formatPattern(y);
