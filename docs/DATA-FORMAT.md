# Data and file formats

Covers the on-device database and the user preference store. The `.metronomy` interchange file
has its own document: [METRONOMY-FILE.md](METRONOMY-FILE.md).

---

## 1. Storage split

| What | Where | Why |
|---|---|---|
| Presets, setlists | **Room** (SQLite) | relational, referenced by id, needs transactions |
| App preferences — [PREFERENCES.md](PREFERENCES.md) | **DataStore (Proto)** | small, typed, no relations |
| Current state: what a preset saves (tempo, metre, accents, mode, count-in, timer, tempo trainer), the patterns of **both** modes, plus tempo %, volume, mute and mixer | **DataStore** | must survive process death and restore exactly (`DP-6`); switching modes loses neither pattern (DOMAIN.md §6) |
| Built-in sounds: Ogg Vorbis files, the Metronome and Drum kit groups | assets, decoded into memory at load | not user data; the built-in sound sets use the Metronome ones and have no files of their own (ENGINE.md §5, [ADR-0047](adr/0047-built-in-sets-are-the-metronome-sounds-at-three-pitches.md)) |
| Custom sound's built-in sounds: one Ogg Vorbis file each, in two groups (Metronome, Drum kit) | assets, decoded into memory at load when chosen | not user data; each with its origin written beside it (ADR-0027, ADR-0060) |
| My sounds: the user's own Ogg Vorbis files, each with the pitch it was detected at (`base_hz`) | app-private files, `filesDir/sounds/<uuid>.ogg`, listed in DataStore (`my_sounds`, §3.2) | user data, added by the user; carried by backup (§5), never by `.metronomy` files |
| My sets: Custom sound saved under a name | DataStore (`my_sets`, §3.3) | user data, a few values each; carried by backup (§5), never by `.metronomy` files (ADR-0032) |
| The sound tickwave prepared: the three sounds in all their lengths, as bytes from `savePrepared()` | cache, `cacheDir/tickwave/prepared.bin`, one file, replaced when the sound changes | not user data: made again whenever it is missing, damaged or stale; never backed up (ADR-0038) |

The *current state* is deliberately not a Room row. Settings must never be lost on rotation or after loading a preset. One typed, continuously-persisted state object with a single writer removes that class.

---

## 2. Room schema (version 1)

The columns are named as Room names them, by the field's own name, in camelCase. Every column of a
preset that tickwave or the file has is written with the name it has there ([ADR-0055](adr/0055-one-preset-shape-in-tickwave-the-app-the-database-and-the-file.md)).

```sql
preset(
  id            TEXT PRIMARY KEY,         -- UUID
  name          TEXT NOT NULL,
  createdAt     INTEGER NOT NULL,         -- the database's own: not in the file
  updatedAt     INTEGER NOT NULL,         -- the database's own: not in the file
  sortIndex     INTEGER NOT NULL,         -- the database's own: not in the file
  beatsPerBar   INTEGER NOT NULL,         -- 1..16; derived from pattern, for listing; not in the file
  mode          TEXT NOT NULL,            -- Standard | Advanced
  tempo         INTEGER NOT NULL,         -- micro-BPM, as tickwave and the file
  pattern       TEXT NOT NULL,            -- tickwave's notation, as the file (PROPERTIES §4.1), see 2.1
  -- no sound, volume, mixer or pan columns: those are global (§1, §3)
  countIn       TEXT NOT NULL,            -- JSON, the file's object; off keeps the values
  timer         TEXT NOT NULL,            -- JSON, the file's object; off keeps the values
  mute          TEXT NOT NULL,            -- JSON, the file's object: the three modes, each with its switch
  speedTrainer  TEXT NOT NULL             -- JSON, the file's object; off keeps the values
)

setlist(id TEXT PRIMARY KEY, name TEXT NOT NULL, createdAt INTEGER, updatedAt INTEGER,
        sortIndex INTEGER NOT NULL,
        pauseBetweenItemsSeconds INTEGER NOT NULL DEFAULT 0)   -- 0..3599 (59:59), 0 is none (TM-10)

setlistItem(
  id TEXT PRIMARY KEY,
  setlistId TEXT NOT NULL REFERENCES setlist(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  presetId TEXT NOT NULL REFERENCES preset(id) ON DELETE RESTRICT,
  UNIQUE(setlistId, position)
)
```

### 2.1 Why `pattern` is text, and the rest of the practice settings JSON, and not more tables

An advanced-mode bar is up to 16 × 16 = 256 cells. Normalising those into rows buys nothing — they
are never queried by cell, only loaded whole — and costs a join per preset on every list render.

`pattern` is stored as tickwave's own notation, `[a, [b,c,c], b, b]` (PROPERTIES §4.1). It says all
that `Pattern` says (DOMAIN §3): the beats, the cells of each and the sounds of every cell; the
number of beats and of clicks are its shape. It is read with `Pattern::parse`. The app writes it in
one form, so that two equal patterns are the same string: lower case, the letters of a cell in the
order a, b, c, a comma and one space between beats, a comma and no space inside a sublist. Text
that comes from a file is read and written again in that form.

`countIn`, `timer`, `mute` and `speedTrainer` are JSON objects, the same ones the file has, written
by `kotlinx.serialization`; they are small and are never queried.

### 2.2 Referential rules

- `ON DELETE RESTRICT` on preset references. Deleting a preset in use first names the setlists
  that use it (DOMAIN.md §7); on Delete the app removes its items, closes the gaps and deletes the
  preset in one transaction. The rule is a guard: a delete that forgets the items fails instead of
  leaving a hole ([ADR-0033](adr/0033-deleting-a-preset-in-use-takes-it-out-of-its-setlists.md)).
- **Names are unique**: a preset's among presets, a setlist's among setlists, trimmed and compared
  without case. The app checks it in the transaction that writes, not an index: SQLite's `NOCASE`
  folds only ASCII ([ADR-0034](adr/0034-preset-and-setlist-names-are-unique.md)).
- `ON DELETE CASCADE` for children of a setlist.
- `position` is dense and 0-based; reordering rewrites the affected rows in one transaction.

### 2.3 Migrations

- Room auto-migrations where the change is additive; hand-written `Migration` otherwise.
  `setlist.pauseBetweenItemsSeconds` is additive, with default 0 (TM-10): an auto-migration,
  and a setlist from before it plays as it always did.
- `fallbackToDestructiveMigration` is **forbidden** in release builds. A user's setlist is
  the output of hours of work.
- Every migration gets a test that opens a v(N−1) fixture database and asserts the result
  (TESTING.md §4).

### 2.4 One shape with the file

The preset of the database and the preset of the `.metronomy` file are the same
([ADR-0055](adr/0055-one-preset-shape-in-tickwave-the-app-the-database-and-the-file.md)): the same
names, and the same JSON in `countIn`, `timer`, `mute` and `speedTrainer`. The file leaves out what
only the database has (`createdAt`, `updatedAt`, `sortIndex`, `beatsPerBar`).

- **The database decides.** A change to the shape of a preset is a Room migration first, with its
  test (§2.3); the file follows, with its `formatVersion` raised and its fixture
  ([METRONOMY-FILE §5](METRONOMY-FILE.md#5-versioning)). A file of an older version is still
  imported: its reader brings it to the current shape.
- **The rules are written once, the reaction twice.** The ranges are those of PROPERTIES §1 and
  [TICKWAVE-FILE §4](../tickwave/docs/TICKWAVE-FILE.md#4-validation), the reactions those of
  [METRONOMY-FILE §6](METRONOMY-FILE.md#6-validation), and one function applies the ranges,
  `validatePreset`, that returns what is wrong and decides nothing. An import clamps or refuses and
  reports. Reading the database never clamps: a preset that fails is marked unreadable and
  reported, the rest of the library loads, and the app does not crash.

---

## 3. Preferences (DataStore, Proto)

The storage contract: the only place where preference names, types, allowed values and defaults
are defined. What each one does, where it appears and why it has its default:
[PREFERENCES.md](PREFERENCES.md).

On read, a number out of range is clamped, and an unknown enum value or sound set id — including
a `set.` id that names none of My sets — falls back to the default, so a value written by another app version never breaks the app. A Custom sound id
that is unknown, or names one of My sounds whose file is missing, falls back to its role's default
sound.

| Key | Type | Allowed values | Default |
|---|---|---|---|
| **Sound** | | | |
| [`sound_set`](PREFERENCES.md#sound-set) | string | a built-in sound set id (`SN-1`: `knock`, `woodblock`, `marimba`, `beep`, `ping`), `custom`, or one of My sets, `set.` and its UUID (§3.3) | `woodblock` |
| [`custom_accent_sound`](PREFERENCES.md#custom-sound) | string | a sound id (§3.2) | `metronome.woodblock` |
| [`custom_beat_sound`](PREFERENCES.md#custom-sound) | string | a sound id (§3.2) | `metronome.woodblock` |
| [`custom_subdivision_sound`](PREFERENCES.md#custom-sound) | string | a sound id (§3.2) | `metronome.woodblock` |
| [`custom_accent_hz`](PREFERENCES.md#custom-sound) | float | 1 – 20 000 in storage; played within the sound's playable range, three octaves either side of its base and within C1 – C9 (ADR-0066) | the sound's base (A5, 880 Hz, for the Metronome sounds, as recorded; ADR-0068) |
| [`custom_beat_hz`](PREFERENCES.md#custom-sound) | float | as `custom_accent_hz` | 261.6256 |
| [`custom_subdivision_hz`](PREFERENCES.md#custom-sound) | float | as `custom_accent_hz` | 261.6256 |
| [`custom_accent_length_ms`](PREFERENCES.md#custom-sound) | int | `0` (uncut), or 5 – 2 000 | `0` |
| [`custom_beat_length_ms`](PREFERENCES.md#custom-sound) | int | as `custom_accent_length_ms` | `0` |
| [`custom_subdivision_length_ms`](PREFERENCES.md#custom-sound) | int | as `custom_accent_length_ms` | `0` |
| [`my_sounds`](PREFERENCES.md#my-sounds) | list | the user's sounds, each `id`, `name`, `length_ms` (§3.2) | empty |
| [`my_sets`](PREFERENCES.md#sound-set) | list | the user's saved sets, each `id`, `name` and three roles (§3.3) | empty |
| [`pan`](PREFERENCES.md#panning) | enum | `CENTER` · `LEFT` · `RIGHT` | `CENTER` |
| [`latency_offset_speaker_ms`](PREFERENCES.md#latency-offset) | int | −200 – +500 | 0 |
| [`latency_offset_wired_ms`](PREFERENCES.md#latency-offset) | int | −200 – +500 | 0 |
| [`latency_offset_bluetooth_ms`](PREFERENCES.md#latency-offset) | int | −200 – +500 | 0 |
| [`latency_offset_web_ms`](PREFERENCES.md#latency-offset) | int | −200 – +500; the web app's one value for every output, in place of the three above | 0 |
| [`audio_buffer_profile`](PREFERENCES.md#audio-buffer) | enum | `MINIMUM` · `LOW_LATENCY` · `BALANCED` · `STABLE` | `BALANCED` |
| [`vibration_mode`](PREFERENCES.md#vibration) | enum | `OFF` · `WITH_SOUND` · `ONLY` | `OFF` |
| [`vibration_strength`](PREFERENCES.md#vibration) | enum | `LIGHT` · `MEDIUM` · `STRONG` | `STRONG` |
| **Visuals** | | | |
| [`beat_animation`](PREFERENCES.md#beat-animation) | bool | | false |
| [`hide_animation_above_bpm`](PREFERENCES.md#animation-cutoff) | int | 30 – 900 | 300 |
| [`accent_color`](PREFERENCES.md#sound-colours) | enum | `RED` · `ORANGE` · `YELLOW` · `GREEN` · `BLUE` · `PURPLE` · `WHITE` | `ORANGE` |
| [`beat_color`](PREFERENCES.md#sound-colours) | enum | as `accent_color` | `YELLOW` |
| [`subdivision_color`](PREFERENCES.md#sound-colours) | enum | as `accent_color` | `GREEN` |
| [`flash_screen`](PREFERENCES.md#screen-flash) | bool | | false |
| [`flash_on_accent`](PREFERENCES.md#screen-flash) | bool | | true |
| [`flash_on_beat`](PREFERENCES.md#screen-flash) | bool | | true |
| [`flash_on_subdivision`](PREFERENCES.md#screen-flash) | bool | | false |
| [`show_beat_counter`](PREFERENCES.md#bar-and-beat-counters) | bool | | false |
| [`show_bar_counter`](PREFERENCES.md#bar-and-beat-counters) | bool | | false |
| [`bar_counter_reset_bars`](PREFERENCES.md#bar-and-beat-counters) | int | 0 – 999; 0 = never | 0 |
| [`show_elapsed_time`](PREFERENCES.md#elapsed-time) | bool | | false |
| [`keep_counters_after_stop`](PREFERENCES.md#keep-after-stop) | bool | | false |
| **Playback** | | | |
| [`max_bpm`](PREFERENCES.md#maximum-bpm) | int | 300 – 900 | 300 |
| [`start_on_tap_tempo`](PREFERENCES.md#start-on-tap-tempo) | bool | | true |
| [`tempo_percent_values`](PREFERENCES.md#tempo-percentages) | int[4] | each 10 – 200, all different, never 100 (the fixed 100 % is not stored) | 50, 75, 85, 95 |
| [`stop_on_screen_lock`](PREFERENCES.md#stop-on-screen-lock) | bool | | **false** |
| [`keep_screen_awake`](PREFERENCES.md#keep-screen-awake) | bool | | false |
| [`ignore_audio_focus`](PREFERENCES.md#ignore-audio-focus) | bool | | true |
| [`notification_rationale_shown`](PREFERENCES.md#notification-controls) | bool | | false |
| [`show_bpm_in_notification`](PREFERENCES.md#bpm-in-notification) | bool | | true |
| [`hardware_media_controls`](PREFERENCES.md#media-buttons) | bool | | true |
| **Controls** | | | |
| [`bluetooth_pedal_controls`](PREFERENCES.md#keyboard-and-pedals) | bool | | false; on the web true |
| [`key_mapping`](PREFERENCES.md#key-mapping) | map | action → keys (§3.1) | the `EX-1` keys and the tempo's (§3.1) |
| [`midi_control`](PREFERENCES.md#midi-control) | bool | | false |
| [`midi_channel`](PREFERENCES.md#midi-control) | int | 0 – 16; 0 = every channel | 0 |
| [`midi_mapping`](PREFERENCES.md#midi-control) | map | action → MIDI inputs (§3.1) | empty |
| **Internal** — never shown in Preferences | | | |
| [`onboarding_completed`](PREFERENCES.md#7-internal-keys) | bool | | false |
| [`split_screen_hint_shown`](PREFERENCES.md#7-internal-keys) | bool | web only | false |

Plus the live playback state blob (§1).

### 3.1 Control mappings

`key_mapping` and `midi_mapping` map an action to the inputs that trigger it. What each action
does: [PREFERENCES.md §5](PREFERENCES.md#5-controls).

**Actions** `PLAY_STOP` · `PREVIOUS_ITEM` · `NEXT_ITEM` · `TEMPO_DOWN_5` · `TEMPO_DOWN_1` ·
`TEMPO_UP_1` · `TEMPO_UP_5` · `TAP_TEMPO` · `MUTE`

- An action may have several inputs, or none. An input belongs to one action at most.
- On read, an unknown action is dropped with its inputs, and an input listed under two actions
  stays with the first.

**`key_mapping`**: on Android, inputs are `KeyEvent` key codes, stored as integers and named here
without the `KEYCODE_` prefix. A keyboard's arrow keys send the `DPAD_*` codes. `BACK`, `HOME`,
`POWER`, `APP_SWITCH` and the `MEDIA_*` keys are refused when assigning and dropped on read. A key
pressed with Shift is stored as `{ "key": <code>, "shift": true }`; a bare code is the key without
Shift. On the web, inputs are the browser's `KeyboardEvent.code` names, as strings (`ArrowLeft`,
`Space`, `PageUp`), with the same `{ "key", "shift" }` form for Shift; the web refuses nothing but
what the browser keeps ([ADR-0053](adr/0053-screen-readers-and-the-keyboard.md)). Default, the
same keys on both:

| Action | Android | Web |
|---|---|---|
| `PREVIOUS_ITEM` | `DPAD_LEFT` · `DPAD_UP` · `PAGE_UP` | `ArrowLeft` · `ArrowUp` · `PageUp` |
| `NEXT_ITEM` | `DPAD_RIGHT` · `DPAD_DOWN` · `PAGE_DOWN` | `ArrowRight` · `ArrowDown` · `PageDown` |
| `PLAY_STOP` | `SPACE` · `DPAD_CENTER` | `Space` |
| `TEMPO_UP_1` | Shift + `DPAD_RIGHT` | Shift + `ArrowRight` |
| `TEMPO_DOWN_1` | Shift + `DPAD_LEFT` | Shift + `ArrowLeft` |
| `TEMPO_UP_5` | Shift + `DPAD_UP` | Shift + `ArrowUp` |
| `TEMPO_DOWN_5` | Shift + `DPAD_DOWN` | Shift + `ArrowDown` |

Every other action has no key.

**`midi_mapping`**: an input is `{ type: NOTE | CC, number: 0 – 127 }`, a Note On or a Control
Change number. The channel is not part of the input; `midi_channel` filters it. Default: empty.

---

### 3.2 My sounds

What [PREFERENCES *My sounds*](PREFERENCES.md#my-sounds) adds, and the ids Custom sound stores
([ADR-0027](adr/0027-custom-sound-recorded-sounds-and-my-sounds.md)).

**Sound ids.** A built-in sound is its group and its name, in lower case with spaces and dashes
as `_`: `metronome.woodblock`, `drums.808_kick_2`. One of My sounds is `user.` and a UUID:
`user.3f2a…`. `custom_*_sound` stores the id, not the name, and a built-in id never changes once
shipped, even if the name shown does.

**`my_sounds`** lists the user's sounds in the order they were added: `id` (the UUID), `name` (as
shown, unique in the list), `length_ms` (as decoded, to show without decoding) and `base_hz` (the
pitch the sound was recorded at, detected when it was added, ADR-0066; C4 when there is no clear
pitch or the entry is older). It lives in
DataStore beside the `custom_*_sound` keys, so deleting a sound and sending its role back to the
default is **one write**.

**Adding a sound** treats the file as untrusted input, as an imported `.metronomy` file is
([METRONOMY-FILE.md §7](METRONOMY-FILE.md#7-import-safety)):

1. **No path is ever derived from the file.** The copy is `filesDir/sounds/<uuid>.ogg`, with a
   fresh UUID; the file's name is only shown, never used to build a path.
2. **Size cap** of 1 MB, enforced on the stream before decoding.
3. **Decoded on the IO thread** with `decodeOgg` (ADR-0026) before anything is written. It must be
   Ogg Vorbis and decode to at most 2 seconds; a stereo file is mixed down to one channel.
4. **All or nothing.** The file is copied to a temporary name and renamed into place, then
   `my_sounds` is written. A refused or failed add leaves no file and no entry.
5. **No crash on malformed input, ever** — fuzz-tested with the `.metronomy` fuzzer (TESTING.md
   §2.4).

**Deleting a sound** removes its entry, and sends to the default every `custom_*_sound` and every
role of `my_sets` (§3.3) that named it, in one DataStore write. The file stays while the snackbar
offers Undo, which writes the entry and those roles back; then it is deleted. A file with no entry, left by a crash in between, is
deleted at the next start.

### 3.3 My sets

What Save as set in [PREFERENCES *Custom sound*](PREFERENCES.md#custom-sound) adds, and what
[*Sound set*](PREFERENCES.md#sound-set) lists after the built-in sets
([ADR-0032](adr/0032-custom-sound-saved-as-sets.md)).

**`my_sets`** lists the user's sets in the order they were saved. Each has:

| Field | Type | Allowed values |
|---|---|---|
| `id` | string | a UUID, fresh for each set; `sound_set` names it as `set.<id>` |
| `name` | string | as shown: trimmed, not empty, unique in the list without regard to case |
| `accent`, `beat`, `subdivision` | object | `sound` (a sound id, §3.2), `hz` and `length_ms`, with the ranges of `custom_*_sound`, `custom_*_hz` and `custom_*_length_ms` (§3) |

On read, values out of range are clamped, as for Custom; a `sound` that is unknown or names one of
My sounds whose file is missing plays as its role's default; a set with no name, or a name already
taken, is renamed "Set" and the first free number.

- **Save as set** appends a set with a copy of the nine `custom_*` values and writes `sound_set` to
  its id, in one write.
- **Delete** removes the entry, and writes `sound_set` to the default when it named that set, in
  one write. Undo writes both back.
- **Copy to Custom** writes the set's values to the nine `custom_*` keys and `sound_set` to
  `custom`, in one write. Undo writes back what they held.

## 4. The `.metronomy` export file

Moved to its own document: [METRONOMY-FILE.md](METRONOMY-FILE.md). Its fields take the names,
units and values of tickwave ([PROPERTIES.md](../tickwave/docs/PROPERTIES.md)).

---

## 5. Backup

`android:allowBackup="true"` with a Data Extraction Rules file covering the Room database,
DataStore (with My sets, §3.3) and the `sounds/` folder of My sounds (§3.2), excluding caches,
such as the prepared sound (§1, ADR-0038). A restore that brings
the preferences but not a sound's file plays that role's default sound (§3). There is no cloud sync (`DP-5` was dropped: no account, ever, `NF-8`): the backup and
the `.metronomy` file are how a user keeps their setlists across a phone upgrade.
