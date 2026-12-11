// The built-in sounds (tickwave/sounds/README.md) and the built-in sound sets (ADR-0047).
// A file NNN_Name.ogg shows as Name, with spaces for "_"; its id is the group and the name in lower
// case, with spaces and dashes as "_" (DATA-FORMAT §3.2). An id never changes once shipped.

import pitches from "../../../../tickwave/sounds/drums/pitches.json";
import { A5_HZ, C4_HZ, type MySet, type PlayRole, type Prefs, type RoleSound } from "./model.js";

export interface BuiltInSound {
  id: string;
  name: string;
  group: "metronome" | "drums";
  file: string; // under sounds/
  base_hz: number; // the pitch it was recorded at (ADR-0061)
}

// The drums' bases: each sound's pitch as recorded, measured by tickwave/sounds/render_drums.py.
const DRUM_BASE = new Map<string, number>(pitches.sounds.map(s => [s.file.replace(/\.ogg$/, ""), s.base_hz]));

const METRONOME = ["000_Knock", "001_Woodblock", "002_Marimba", "003_Beep", "004_Ping"];
const DRUMS = [
  "000_Sticks", "001_Clap", "002_Rim_Tap", "003_Cow_Bell", "004_Tambourine", "005_Std_Snr_1",
  "006_Crsh_1", "007_BellRide", "008_Ride1", "009_Std_Kick", "010_Hi_Studio", "011_Low_Studio",
  "012_Md_Studio", "013_Hi-Hat_Closed", "014_Hi-Hat_Half-Open", "015_Piccolo_1-1", "016_Std_Kick_3",
  "017_Snr_1-2", "018_Std_Kick_1", "019_Std_Kick_2", "020_RmPwr_2-1", "021_Power_Snare_1",
  "022_Tom_Low", "023_Tom_Med", "024_Tom_Hi", "025_Power_Bass_Drum_2", "026_Electronic_Snr_1",
  "027_Elec_Kick2", "028_ElectTom", "029_808_Kick_2", "030_808_Snare_1", "031_808_Clap",
  "032_808_Closed_Hat", "033_808_Open_Hat", "034_Hi-Hat_Foot", "035_808_Tom_3", "036_808_Tom_4",
  "037_808_Tom_6", "038_808_Ride", "039_808_Cowbell", "040_Snr_2-1", "041_Std_Kick_7",
  "042_Std_Kick_5", "043_Brush_Snr_1", "044_Brush_Snr_2",
];

function entry(group: "metronome" | "drums", stem: string): BuiltInSound {
  const name = stem.slice(4).replace(/_/g, " ");
  const base_hz = group === "drums" ? (DRUM_BASE.get(stem) ?? C4_HZ) : A5_HZ;
  return { id: `${group}.${name.toLowerCase().replace(/[ -]/g, "_")}`, name, group, file: `${group}/${stem}.ogg`, base_hz };
}

export const BUILT_IN_SOUNDS: BuiltInSound[] = [
  ...METRONOME.map(b => entry("metronome", b)),
  ...DRUMS.map(b => entry("drums", b)),
];
export const builtInSound = (id: string) => BUILT_IN_SOUNDS.find(s => s.id === id);

export const E6_HZ = 1318.5102;
export const E5_HZ = 659.2551;

/** The five built-in sets: a Metronome sound at three pitches, E6, A5 and E5: a fifth up, its base,
 *  a fourth down (ADR-0047, ADR-0068). */
export const BUILT_IN_SETS = [
  { id: "knock", name: "Knock", sound: "metronome.knock" },
  { id: "woodblock", name: "Woodblock", sound: "metronome.woodblock" },
  { id: "marimba", name: "Marimba", sound: "metronome.marimba" },
  { id: "beep", name: "Beep", sound: "metronome.beep" },
  { id: "ping", name: "Ping", sound: "metronome.ping" },
];

/** What a run plays: the three roles, each a sound id, a pitch and a length. */
export interface SoundSpec {
  accent: PlayRole;
  beat: PlayRole;
  subdivision: PlayRole;
}

/** The default sound and set: Woodblock (ADR-0068). */
export const ROLE_DEFAULT = "metronome.woodblock";
export const SET_DEFAULT = "woodblock";

/** The sound of a sound set id: a built-in set, `custom`, or one of My sets (`set.<uuid>`). An
 *  unknown id falls back to the default set (DATA-FORMAT §3). */
export function soundSpec(prefs: Prefs, setId = prefs.sound_set): SoundSpec {
  const builtIn = BUILT_IN_SETS.find(s => s.id === setId);
  if (builtIn) {
    return {
      accent: playRole(prefs, { sound: builtIn.sound, hz: E6_HZ, length_ms: 0 }),
      beat: playRole(prefs, { sound: builtIn.sound, hz: A5_HZ, length_ms: 0 }),
      subdivision: playRole(prefs, { sound: builtIn.sound, hz: E5_HZ, length_ms: 0 }),
    };
  }
  if (setId === "custom") return customSpec(prefs);
  const mine: MySet | undefined = setId.startsWith("set.") ? prefs.my_sets.find(s => `set.${s.id}` === setId) : undefined;
  if (mine) return { accent: playRole(prefs, mine.accent), beat: playRole(prefs, mine.beat), subdivision: playRole(prefs, mine.subdivision) };
  return soundSpec(prefs, SET_DEFAULT);
}

export function customSpec(prefs: Prefs): SoundSpec {
  return {
    accent: playRole(prefs, { sound: prefs.custom_accent_sound, hz: prefs.custom_accent_hz, length_ms: prefs.custom_accent_length_ms }),
    beat: playRole(prefs, { sound: prefs.custom_beat_sound, hz: prefs.custom_beat_hz, length_ms: prefs.custom_beat_length_ms }),
    subdivision: playRole(prefs, { sound: prefs.custom_subdivision_sound, hz: prefs.custom_subdivision_hz, length_ms: prefs.custom_subdivision_length_ms }),
  };
}

/** The pitch a sound was recorded at (ADR-0061): a built-in sound's, a My sound's, else C4. */
export function baseOf(prefs: Prefs, id: string): number {
  const built = builtInSound(id);
  if (built) return built.base_hz;
  const mine = id.startsWith("user.") ? prefs.my_sounds.find(s => `user.${s.id}` === id) : undefined;
  return mine?.base_hz ?? C4_HZ;
}

// The pitch scale of every pitch slider: C1 to C9, the same notes at the same places for every sound
// (ADR-0066).
export const SCALE_MIN_HZ = 32.7032; // C1
export const SCALE_MAX_HZ = 8372.0186; // C9
export const SCALE_CENTS = 9600; // eight octaves above C1
export const scaleCents = (hz: number) => Math.min(SCALE_CENTS, Math.max(0, Math.round(1200 * Math.log2(hz / SCALE_MIN_HZ))));
export const scaleHz = (cents: number) => SCALE_MIN_HZ * 2 ** (cents / 1200);

// A margin inside the limits: float rounding must not put a pitch just outside the engine's range.
const INSIDE = 1.00001;

/** The pitches a sound can be played at: three octaves either side of its base (ADR-0061), and on
 *  the scale (ADR-0066). */
export function playableRange(base: number): [number, number] {
  return [Math.max(base / 8, SCALE_MIN_HZ) * INSIDE, Math.min(base * 8, SCALE_MAX_HZ) / INSIDE];
}

/** A role as it plays: its pitch kept within its playable range, so that at the base the sound
 *  plays as recorded (ADR-0061, ADR-0066). */
export function playRole(prefs: Prefs, r: RoleSound): PlayRole {
  const base = baseOf(prefs, r.sound);
  const [lo, hi] = playableRange(base);
  return { ...r, hz: Math.min(Math.max(r.hz, lo), hi), base };
}

/** The base of an imported sound from its detected pitch (ADR-0061). A sound with no clear pitch
 *  (flatness at or above NO_CLEAR_PITCH) is treated as C4: as recorded. */
export const NO_CLEAR_PITCH = 0.6;
export function importedBase(hz: number, flatness: number): number {
  return hz > 0 && flatness < NO_CLEAR_PITCH ? Math.round(hz * 100) / 100 : C4_HZ;
}

/** The sound's name as the screens show it, and its group. */
export function soundName(prefs: Prefs, id: string): { name: string; group: string } {
  const built = builtInSound(id);
  if (built) return { name: built.name, group: built.group === "metronome" ? "Metronome" : "Drum kit" };
  const mine = id.startsWith("user.") ? prefs.my_sounds.find(s => `user.${s.id}` === id) : undefined;
  if (mine) return { name: mine.name, group: "My sounds" };
  return { name: "Woodblock", group: "Metronome" };
}

/** A sound id that names nothing plays as its role's default (DATA-FORMAT §3). */
export function resolveSoundId(prefs: Prefs, id: string): string {
  if (builtInSound(id)) return id;
  if (id.startsWith("user.") && prefs.my_sounds.some(s => `user.${s.id}` === id)) return id;
  return ROLE_DEFAULT;
}

export function setName(prefs: Prefs, setId = prefs.sound_set): string {
  const builtIn = BUILT_IN_SETS.find(s => s.id === setId);
  if (builtIn) return builtIn.name;
  if (setId === "custom") return "Custom";
  return prefs.my_sets.find(s => `set.${s.id}` === setId)?.name ?? "Woodblock";
}

// The notes of the pitch slider: C1 to C7, every octave the same width, C4 in the middle.
const NOTES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
export function noteName(hz: number): string {
  const midi = Math.round(69 + 12 * Math.log2(hz / 440));
  return NOTES[((midi % 12) + 12) % 12] + (Math.floor(midi / 12) - 1);
}
export const pitchText = (hz: number) => `${Math.round(hz)} Hz (${noteName(hz)})`;
