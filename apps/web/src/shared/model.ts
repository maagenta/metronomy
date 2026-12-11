// The app's domain types (DOMAIN.md), with the names and shapes the database and the .metronomy
// file have (ADR-0055), and the preferences of DATA-FORMAT §3 with their own key names.

export type Mode = "Standard" | "Advanced";

export interface CountIn {
  enabled: boolean;
  unit: "Bars" | "Beats";
  n: number; // 1..99
}

export interface TimerSpec {
  enabled: boolean;
  unit: "Bars" | "Time";
  bars: number; // 1..9999
  seconds: number; // 0..5999; 0 is no time set
}

export interface RegularMute {
  enabled: boolean;
  playBars: number; // 1..99
  muteBars: number; // 1..99
}

export interface RandomMute {
  enabled: boolean;
  percent: number; // 5..95, in steps of 5
  increaseOverSeconds: number; // 0 | 30 | 60 | 120 | 300
}

export interface MuteSpec {
  enabled: boolean;
  regularBars: RegularMute;
  randomBars: RandomMute;
  randomBeats: RandomMute;
}

export interface SpeedTrainerSpec {
  enabled: boolean;
  maximumTempoOn: boolean;
  maximumBpm: number;
  stepBpm: number;
  trigger: { unit: "Bars" | "Seconds"; bars: number; seconds: number };
  shape: "Up" | "Down" | "UpThenDown";
}

/** The music and the practice settings (DOMAIN §7). `tempo` in micro-BPM, `pattern` in tickwave's
 *  notation, written in the one form of DATA-FORMAT §2.1. */
export interface Preset {
  id: string;
  name: string;
  mode: Mode;
  tempo: number;
  pattern: string;
  countIn: CountIn;
  timer: TimerSpec;
  mute: MuteSpec;
  speedTrainer: SpeedTrainerSpec;
}

export interface Setlist {
  id: string;
  name: string;
  presetIds: string[];
  pauseBetweenItemsSeconds: number; // 0..3599
}

export interface Mixer {
  accent: number; // 0..150
  beat: number;
  subdivision: number;
}

/** What the main screen is working on, persisted continuously (DOMAIN §6, DATA-FORMAT §1). */
export interface CurrentState {
  mode: Mode;
  standard: string;
  advanced: string | null;
  tempo: number; // micro-BPM
  tempoPercent: number;
  countIn: CountIn;
  timer: TimerSpec;
  mute: MuteSpec;
  speedTrainer: SpeedTrainerSpec;
  masterVolume: number;
  muted: boolean;
  mixer: Mixer;
  /** The preset loaded, until another is loaded, Reset is pressed or it is deleted (UI-SPEC §2.2). */
  loadedPresetId: string | null;
}

export type ColourName = "RED" | "ORANGE" | "YELLOW" | "GREEN" | "BLUE" | "PURPLE" | "WHITE";

export interface RoleSound {
  sound: string; // a sound id: metronome.knock, drums.808_kick_2, user.<uuid>
  hz: number;
  length_ms: number; // 0 uncut, or 5..2000
}

// A role as it plays: the pitch it is at and the pitch its sound was recorded at (ADR-0061).
export interface PlayRole extends RoleSound {
  base: number;
}

export interface MySound {
  id: string; // a UUID
  name: string;
  length_ms: number;
  base_hz: number; // the pitch it was recorded at (ADR-0061): its detected pitch, or C4
}

export interface MySet {
  id: string;
  name: string;
  accent: RoleSound;
  beat: RoleSound;
  subdivision: RoleSound;
}

export type KeyInput = string | { key: string; shift: boolean };
export type MidiInput = { type: "NOTE" | "CC"; number: number };
export type Action =
  | "PLAY_STOP" | "PREVIOUS_ITEM" | "NEXT_ITEM" | "TEMPO_DOWN_5" | "TEMPO_DOWN_1"
  | "TEMPO_UP_1" | "TEMPO_UP_5" | "TAP_TEMPO" | "MUTE";

export const ACTIONS: Action[] = [
  "PLAY_STOP", "PREVIOUS_ITEM", "NEXT_ITEM", "TEMPO_DOWN_5", "TEMPO_DOWN_1", "TEMPO_UP_1",
  "TEMPO_UP_5", "TAP_TEMPO", "MUTE",
];

/** The preferences of the web app (DATA-FORMAT §3), under their own keys. The rows that do not
 *  apply to the web are not kept (ADR-0049): vibration, stop on screen lock, keep screen awake,
 *  ignore audio focus, media buttons and the three latency offsets per output. */
export interface Prefs {
  sound_set: string;
  custom_accent_sound: string;
  custom_beat_sound: string;
  custom_subdivision_sound: string;
  custom_accent_hz: number;
  custom_beat_hz: number;
  custom_subdivision_hz: number;
  custom_accent_length_ms: number;
  custom_beat_length_ms: number;
  custom_subdivision_length_ms: number;
  my_sounds: MySound[];
  my_sets: MySet[];
  pan: "CENTER" | "LEFT" | "RIGHT";
  latency_offset_web_ms: number;
  audio_buffer_profile: "MINIMUM" | "LOW_LATENCY" | "BALANCED" | "STABLE";
  beat_animation: boolean;
  hide_animation_above_bpm: number;
  accent_color: ColourName;
  beat_color: ColourName;
  subdivision_color: ColourName;
  flash_screen: boolean;
  flash_on_accent: boolean;
  flash_on_beat: boolean;
  flash_on_subdivision: boolean;
  show_beat_counter: boolean;
  show_bar_counter: boolean;
  bar_counter_reset_bars: number;
  show_elapsed_time: boolean;
  keep_counters_after_stop: boolean;
  max_bpm: number;
  start_on_tap_tempo: boolean;
  tempo_percent_values: number[];
  show_bpm_in_notification: boolean;
  bluetooth_pedal_controls: boolean;
  key_mapping: Partial<Record<Action, KeyInput[]>>;
  midi_control: boolean;
  midi_channel: number;
  midi_mapping: Partial<Record<Action, MidiInput[]>>;
  onboarding_completed: boolean;
  split_screen_hint_shown: boolean;
}

export const MICRO = 1_000_000;
export const TEMPO_MIN = 1 * MICRO;
export const TEMPO_DEFAULT = 120 * MICRO;
export const TEMPO_ABSOLUTE_MAX = 900 * MICRO;
export const C4_HZ = 261.6256;
/** The base of the Metronome sounds: they are made at A5 (ADR-0068). */
export const A5_HZ = 880.0;

export const defaultCountIn = (): CountIn => ({ enabled: false, unit: "Bars", n: 1 });
export const defaultTimer = (): TimerSpec => ({ enabled: false, unit: "Bars", bars: 16, seconds: 0 });
export const defaultMute = (): MuteSpec => ({
  enabled: false,
  regularBars: { enabled: false, playBars: 3, muteBars: 1 },
  randomBars: { enabled: false, percent: 20, increaseOverSeconds: 0 },
  randomBeats: { enabled: false, percent: 20, increaseOverSeconds: 0 },
});
export const defaultSpeedTrainer = (): SpeedTrainerSpec => ({
  enabled: false,
  maximumTempoOn: false,
  maximumBpm: 135,
  stepBpm: 5,
  trigger: { unit: "Bars", bars: 4, seconds: 30 },
  shape: "Up",
});
export const defaultMixer = (): Mixer => ({ accent: 100, beat: 100, subdivision: 100 });

export const DEFAULT_STANDARD = "[a, b, b, b]";

export const defaultState = (): CurrentState => ({
  mode: "Standard",
  standard: DEFAULT_STANDARD,
  advanced: null,
  tempo: TEMPO_DEFAULT,
  tempoPercent: 100,
  countIn: defaultCountIn(),
  timer: defaultTimer(),
  mute: defaultMute(),
  speedTrainer: defaultSpeedTrainer(),
  masterVolume: 100,
  muted: false,
  mixer: defaultMixer(),
  loadedPresetId: null,
});

/** The default key mapping of the web (DATA-FORMAT §3.1, ADR-0053 item 8). */
export const defaultKeyMapping = (): Partial<Record<Action, KeyInput[]>> => ({
  PREVIOUS_ITEM: ["ArrowLeft", "ArrowUp", "PageUp"],
  NEXT_ITEM: ["ArrowRight", "ArrowDown", "PageDown"],
  PLAY_STOP: ["Space"],
  TEMPO_UP_1: [{ key: "ArrowRight", shift: true }],
  TEMPO_DOWN_1: [{ key: "ArrowLeft", shift: true }],
  TEMPO_UP_5: [{ key: "ArrowUp", shift: true }],
  TEMPO_DOWN_5: [{ key: "ArrowDown", shift: true }],
});

export const defaultPrefs = (): Prefs => ({
  sound_set: "woodblock",
  custom_accent_sound: "metronome.woodblock",
  custom_beat_sound: "metronome.woodblock",
  custom_subdivision_sound: "metronome.woodblock",
  custom_accent_hz: A5_HZ,
  custom_beat_hz: A5_HZ,
  custom_subdivision_hz: A5_HZ,
  custom_accent_length_ms: 0,
  custom_beat_length_ms: 0,
  custom_subdivision_length_ms: 0,
  my_sounds: [],
  my_sets: [],
  pan: "CENTER",
  latency_offset_web_ms: 0,
  audio_buffer_profile: "BALANCED",
  beat_animation: false,
  hide_animation_above_bpm: 300,
  accent_color: "ORANGE",
  beat_color: "YELLOW",
  subdivision_color: "GREEN",
  flash_screen: false,
  flash_on_accent: true,
  flash_on_beat: true,
  flash_on_subdivision: false,
  show_beat_counter: false,
  show_bar_counter: false,
  bar_counter_reset_bars: 0,
  show_elapsed_time: false,
  keep_counters_after_stop: false,
  max_bpm: 300,
  start_on_tap_tempo: true,
  tempo_percent_values: [50, 75, 85, 95],
  show_bpm_in_notification: true,
  bluetooth_pedal_controls: true,
  key_mapping: defaultKeyMapping(),
  midi_control: false,
  midi_channel: 0,
  midi_mapping: {},
  onboarding_completed: false,
  split_screen_hint_shown: false,
});

/** The colours of Sound colours (0.0.18), tuned for the dark theme, and the darker ring of a light. */
export const COLOURS: Record<ColourName, { name: string; hex: string; ring: string }> = {
  RED: { name: "Red", hex: "#e5484d", ring: "#7a2427" },
  ORANGE: { name: "Orange", hex: "#f07a12", ring: "#8a3a06" },
  YELLOW: { name: "Yellow", hex: "#e3cf1a", ring: "#7a6a08" },
  GREEN: { name: "Green", hex: "#4cc38a", ring: "#23664a" },
  BLUE: { name: "Blue", hex: "#5aa9e6", ring: "#2c5a7c" },
  PURPLE: { name: "Purple", hex: "#a78bfa", ring: "#57478a" },
  WHITE: { name: "White", hex: "#f2f2f2", ring: "#7d7d7d" },
};
export const COLOUR_ORDER: ColourName[] = ["RED", "ORANGE", "YELLOW", "GREEN", "BLUE", "PURPLE", "WHITE"];

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
export const bpmOf = (micro: number) => micro / MICRO;
export const microOf = (bpm: number) => Math.round(bpm * MICRO);

export function uuid(): string {
  return crypto.randomUUID();
}

export const clone = <T>(v: T): T => structuredClone(v);
