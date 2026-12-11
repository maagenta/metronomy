// Reading what was stored: a number out of range is clamped, an unknown enum value or sound set id
// falls back to the default, so a value written by another version never breaks the app
// (DATA-FORMAT §3). The same for the current state (DP-6).

import {
  A5_HZ, ACTIONS, C4_HZ, COLOUR_ORDER, defaultPrefs, defaultState, type Action, type ColourName, type CurrentState,
  type KeyInput, type MidiInput, type MySet, type MySound, type Prefs, type RoleSound,
} from "./model.js";
import { tryParse } from "./pattern.js";
import { BUILT_IN_SETS, ROLE_DEFAULT } from "./sounds.js";
import { Adjustments, readCountIn, readMute, readSpeedTrainer, readTimer } from "./validate.js";

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const num = (v: unknown, lo: number, hi: number, d: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
const int = (v: unknown, lo: number, hi: number, d: number) => Math.round(num(v, lo, hi, d));
const bool = (v: unknown, d: boolean) => (typeof v === "boolean" ? v : d);
const oneOf = <T extends string>(v: unknown, words: readonly T[], d: T): T => (typeof v === "string" && (words as readonly string[]).includes(v) ? (v as T) : d);
const colour = (v: unknown, d: ColourName) => oneOf(v, COLOUR_ORDER, d);
// A pitch is kept within a wide range here: each sound's own range, three octaves either side of
// its base, is applied where it plays (playRole, ADR-0061). Some drums are recorded above C7.
const HZ_MIN = 1, HZ_MAX = 20000;
const length = (v: unknown) => { const n = int(v, 0, 2000, 0); return n > 0 && n < 5 ? 5 : n; };

function role(v: unknown, d: RoleSound): RoleSound {
  if (!isObj(v)) return d;
  return { sound: typeof v.sound === "string" ? v.sound : d.sound, hz: num(v.hz, HZ_MIN, HZ_MAX, d.hz), length_ms: length(v.length_ms) };
}

export function readPrefs(raw: unknown): Prefs {
  const d = defaultPrefs();
  if (!isObj(raw)) return d;
  const mySounds: MySound[] = Array.isArray(raw.my_sounds)
    ? raw.my_sounds.filter(isObj).filter(s => typeof s.id === "string").map(s => ({ id: String(s.id), name: String(s.name ?? "Sound"), length_ms: int(s.length_ms, 0, 2000, 0), base_hz: num(s.base_hz, HZ_MIN, HZ_MAX, C4_HZ) }))
    : [];
  const sets: MySet[] = [];
  if (Array.isArray(raw.my_sets)) {
    for (const s of raw.my_sets.filter(isObj)) {
      if (typeof s.id !== "string") continue;
      let name = typeof s.name === "string" ? s.name.trim() : "";
      if (!name || sets.some(x => x.name.toLowerCase() === name.toLowerCase())) {
        let n = 1;
        while (sets.some(x => x.name.toLowerCase() === `set ${n}`)) n++;
        name = `Set ${n}`;
      }
      const r: RoleSound = { sound: ROLE_DEFAULT, hz: A5_HZ, length_ms: 0 };
      sets.push({ id: s.id, name, accent: role(s.accent, r), beat: role(s.beat, r), subdivision: role(s.subdivision, r) });
    }
  }
  const setIds = new Set(["custom", ...BUILT_IN_SETS.map(s => s.id), ...sets.map(s => `set.${s.id}`)]);
  const soundSet = typeof raw.sound_set === "string" && setIds.has(raw.sound_set) ? raw.sound_set : d.sound_set;
  const percents = Array.isArray(raw.tempo_percent_values) && raw.tempo_percent_values.length === 4
    ? raw.tempo_percent_values.map((v, i) => int(v, 10, 200, d.tempo_percent_values[i]))
    : d.tempo_percent_values;
  const okPercents = new Set(percents).size === 4 && !percents.includes(100);
  const maxBpm = Math.round(int(raw.max_bpm, 300, 900, 300) / 10) * 10;

  const keyMap: Partial<Record<Action, KeyInput[]>> = {};
  const seen = new Set<string>();
  const keyId = (k: KeyInput) => (typeof k === "string" ? k : `${k.shift ? "Shift+" : ""}${k.key}`);
  if (isObj(raw.key_mapping)) {
    for (const action of ACTIONS) {
      const list = raw.key_mapping[action];
      if (!Array.isArray(list)) continue;
      keyMap[action] = [];
      for (const k of list) {
        const input: KeyInput | null = typeof k === "string" ? k : isObj(k) && typeof k.key === "string" ? { key: k.key, shift: Boolean(k.shift) } : null;
        if (!input || seen.has(keyId(input))) continue; // an input stays with the first action
        seen.add(keyId(input));
        keyMap[action]!.push(input);
      }
    }
  }
  const midiMap: Partial<Record<Action, MidiInput[]>> = {};
  if (isObj(raw.midi_mapping)) {
    const taken = new Set<string>();
    for (const action of ACTIONS) {
      const list = raw.midi_mapping[action];
      if (!Array.isArray(list)) continue;
      midiMap[action] = list.filter(isObj).filter(m => (m.type === "NOTE" || m.type === "CC") && typeof m.number === "number")
        .map(m => ({ type: m.type as "NOTE" | "CC", number: int(m.number, 0, 127, 0) }))
        .filter(m => { const id = `${m.type}${m.number}`; if (taken.has(id)) return false; taken.add(id); return true; });
    }
  }

  return {
    sound_set: soundSet,
    custom_accent_sound: typeof raw.custom_accent_sound === "string" ? raw.custom_accent_sound : d.custom_accent_sound,
    custom_beat_sound: typeof raw.custom_beat_sound === "string" ? raw.custom_beat_sound : d.custom_beat_sound,
    custom_subdivision_sound: typeof raw.custom_subdivision_sound === "string" ? raw.custom_subdivision_sound : d.custom_subdivision_sound,
    custom_accent_hz: num(raw.custom_accent_hz, HZ_MIN, HZ_MAX, d.custom_accent_hz),
    custom_beat_hz: num(raw.custom_beat_hz, HZ_MIN, HZ_MAX, d.custom_beat_hz),
    custom_subdivision_hz: num(raw.custom_subdivision_hz, HZ_MIN, HZ_MAX, d.custom_subdivision_hz),
    custom_accent_length_ms: length(raw.custom_accent_length_ms),
    custom_beat_length_ms: length(raw.custom_beat_length_ms),
    custom_subdivision_length_ms: length(raw.custom_subdivision_length_ms),
    my_sounds: mySounds,
    my_sets: sets,
    pan: oneOf(raw.pan, ["CENTER", "LEFT", "RIGHT"] as const, d.pan),
    latency_offset_web_ms: int(raw.latency_offset_web_ms, -200, 500, 0),
    audio_buffer_profile: oneOf(raw.audio_buffer_profile, ["MINIMUM", "LOW_LATENCY", "BALANCED", "STABLE"] as const, d.audio_buffer_profile),
    beat_animation: bool(raw.beat_animation, d.beat_animation),
    hide_animation_above_bpm: int(raw.hide_animation_above_bpm, 30, 900, d.hide_animation_above_bpm),
    accent_color: colour(raw.accent_color, d.accent_color),
    beat_color: colour(raw.beat_color, d.beat_color),
    subdivision_color: colour(raw.subdivision_color, d.subdivision_color),
    flash_screen: bool(raw.flash_screen, d.flash_screen),
    flash_on_accent: bool(raw.flash_on_accent, d.flash_on_accent),
    flash_on_beat: bool(raw.flash_on_beat, d.flash_on_beat),
    flash_on_subdivision: bool(raw.flash_on_subdivision, d.flash_on_subdivision),
    show_beat_counter: bool(raw.show_beat_counter, d.show_beat_counter),
    show_bar_counter: bool(raw.show_bar_counter, d.show_bar_counter),
    bar_counter_reset_bars: int(raw.bar_counter_reset_bars, 0, 999, 0),
    show_elapsed_time: bool(raw.show_elapsed_time, d.show_elapsed_time),
    keep_counters_after_stop: bool(raw.keep_counters_after_stop, d.keep_counters_after_stop),
    max_bpm: maxBpm,
    start_on_tap_tempo: bool(raw.start_on_tap_tempo, d.start_on_tap_tempo),
    tempo_percent_values: okPercents ? percents : d.tempo_percent_values,
    show_bpm_in_notification: bool(raw.show_bpm_in_notification, d.show_bpm_in_notification),
    bluetooth_pedal_controls: bool(raw.bluetooth_pedal_controls, d.bluetooth_pedal_controls),
    key_mapping: isObj(raw.key_mapping) ? keyMap : d.key_mapping,
    midi_control: bool(raw.midi_control, d.midi_control),
    midi_channel: int(raw.midi_channel, 0, 16, 0),
    midi_mapping: midiMap,
    onboarding_completed: bool(raw.onboarding_completed, d.onboarding_completed),
    split_screen_hint_shown: bool(raw.split_screen_hint_shown, d.split_screen_hint_shown),
  };
}

export function readState(raw: unknown): CurrentState {
  const d = defaultState();
  if (!isObj(raw)) return d;
  const adj = new Adjustments();
  const standard = typeof raw.standard === "string" && tryParse(raw.standard) ? raw.standard : d.standard;
  const advanced = typeof raw.advanced === "string" && tryParse(raw.advanced) ? raw.advanced : null;
  const mixer = isObj(raw.mixer) ? raw.mixer : {};
  return {
    mode: raw.mode === "Advanced" ? "Advanced" : "Standard",
    standard,
    advanced,
    tempo: int(raw.tempo, 1e6, 900e6, d.tempo),
    tempoPercent: int(raw.tempoPercent, 10, 200, 100),
    countIn: readCountIn(raw.countIn, adj),
    timer: readTimer(raw.timer, adj),
    mute: readMute(raw.mute, adj),
    speedTrainer: readSpeedTrainer(raw.speedTrainer, adj),
    masterVolume: int(raw.masterVolume, 0, 150, 100),
    muted: bool(raw.muted, false),
    mixer: { accent: int(mixer.accent, 0, 150, 100), beat: int(mixer.beat, 0, 150, 100), subdivision: int(mixer.subdivision, 0, 150, 100) },
    loadedPresetId: typeof raw.loadedPresetId === "string" ? raw.loadedPresetId : null,
  };
}
