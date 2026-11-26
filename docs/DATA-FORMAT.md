# Data and file formats

Covers the on-device database, the user preference store, and the `.metronomy` interchange file.

---

## 1. Storage split

| What | Where | Why |
|---|---|---|
| Presets, setlists | **Room** (SQLite) | relational, referenced by id, needs transactions |
| App preferences — [PREFERENCES.md](PREFERENCES.md) | **DataStore (Proto)** | small, typed, no relations |
| Current state: what a preset saves (tempo, metre, accents, mode, count-in, timer, tempo trainer), the patterns of **both** modes, plus tempo %, volume, mute and mixer | **DataStore** | must survive process death and restore exactly (`DP-6`); switching modes loses neither pattern (DOMAIN.md §6) |
| Sound sets: three Ogg Vorbis files each | assets, decoded into memory at load | not user data; rendered by our own script (ENGINE.md §5, ADR-0026) |
| Custom sound's built-in sounds: one Ogg Vorbis file each, in two groups (Metronome, Drum kit) | assets, decoded into memory at load when chosen | not user data; each with its `ASSETS.md` row (ADR-0027) |
| My sounds: the user's own Ogg Vorbis files | app-private files, `filesDir/sounds/<uuid>.ogg`, listed in DataStore (`my_sounds`, §3.2) | user data, added by the user; carried by backup (§5), never by `.metronomy` files |
| My sets: Custom sound saved under a name | DataStore (`my_sets`, §3.3) | user data, a few values each; carried by backup (§5), never by `.metronomy` files (ADR-0032) |

The *current state* is deliberately not a Room row. Settings must never be lost on rotation or after loading a preset. One typed, continuously-persisted state object with a single writer removes that class.

---

## 2. Room schema (version 1)

```sql
preset(
  id            TEXT PRIMARY KEY,         -- UUID
  name          TEXT NOT NULL,
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL,
  sort_index    INTEGER NOT NULL,
  mode          TEXT NOT NULL,            -- STANDARD | ADVANCED
  micro_bpm     INTEGER NOT NULL,         -- BPM * 1e6
  beats_per_bar INTEGER NOT NULL,         -- 1..16; the number of beats, for listing
  pattern_json  TEXT NOT NULL,            -- the whole pattern: every beat and its cells, see 2.1
  -- no sound, volume, mixer or pan columns: those are global (§1, §3)
  count_in_json TEXT NOT NULL,            -- on or off, unit and length; off keeps the values
  timer_json    TEXT NOT NULL,            -- on or off, unit, bars and seconds; off keeps the values
  tempo_trainer_json TEXT NOT NULL        -- speed trainer and Mute bars/beats, inline; off keeps the values
)

setlist(id TEXT PRIMARY KEY, name TEXT NOT NULL, created_at INTEGER, updated_at INTEGER,
        sort_index INTEGER NOT NULL,
        pause_between_items_seconds INTEGER NOT NULL DEFAULT 0)   -- 0..3599 (59:59), 0 is none (TM-10)

setlist_item(
  id TEXT PRIMARY KEY,
  setlist_id TEXT NOT NULL REFERENCES setlist(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  preset_id TEXT NOT NULL REFERENCES preset(id) ON DELETE RESTRICT,
  UNIQUE(setlist_id, position)
)
```

### 2.1 Why `pattern_json` and not more tables

An advanced-mode bar is up to 16 × 16 = 256 cells. Normalising those into rows buys nothing — they are never queried by cell, only loaded whole — and costs
a join per preset on every list render. They are stored as a `kotlinx.serialization` JSON blob
with its own `v` field, validated on read.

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
  `setlist.pause_between_items_seconds` is additive, with default 0 (TM-10): an auto-migration,
  and a setlist from before it plays as it always did.
- `fallbackToDestructiveMigration` is **forbidden** in release builds. A user's setlist is
  the output of hours of work.
- Every migration gets a test that opens a v(N−1) fixture database and asserts the result
  (TESTING.md §4).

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
| [`sound_set`](PREFERENCES.md#sound-set) | string | a built-in sound set id (`SN-1`), `custom`, or one of My sets, `set.` and its UUID (§3.3) | `woodblock` |
| [`custom_accent_sound`](PREFERENCES.md#custom-sound) | string | a sound id (§3.2) | `metronome.clave_ff` |
| [`custom_beat_sound`](PREFERENCES.md#custom-sound) | string | a sound id (§3.2) | `metronome.wittner` |
| [`custom_subdivision_sound`](PREFERENCES.md#custom-sound) | string | a sound id (§3.2) | `metronome.hi_hat_closed` |
| [`custom_accent_hz`](PREFERENCES.md#custom-sound) | float | 32.7032 – 2 093.0048 (C1 – C7) | 261.6256 (C4: as recorded) |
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
| [`theme`](PREFERENCES.md#theme) | enum | `SYSTEM` · `LIGHT` · `DARK` | `SYSTEM` |
| **Playback** | | | |
| [`max_bpm`](PREFERENCES.md#maximum-bpm) | int | 300 – 900 | 300 |
| [`start_on_tap_tempo`](PREFERENCES.md#start-on-tap-tempo) | bool | | true |
| [`tempo_percent_values`](PREFERENCES.md#tempo-percentages) | int[4] | each 10 – 200, all different, never 100 (the fixed 100 % is not stored) | 50, 75, 85, 95 |
| [`stop_on_screen_lock`](PREFERENCES.md#stop-on-screen-lock) | bool | | **true** |
| [`keep_screen_awake`](PREFERENCES.md#keep-screen-awake) | bool | | false |
| [`ignore_audio_focus`](PREFERENCES.md#ignore-audio-focus) | bool | | false |
| [`show_bpm_in_notification`](PREFERENCES.md#bpm-in-notification) | bool | | true |
| [`hardware_media_controls`](PREFERENCES.md#media-buttons) | bool | | true |
| **Controls** | | | |
| [`bluetooth_pedal_controls`](PREFERENCES.md#bluetooth-pedals) | bool | | false |
| [`key_mapping`](PREFERENCES.md#key-mapping) | map | action → key codes (§3.1) | the `EX-1` keys (§3.1) |
| [`midi_control`](PREFERENCES.md#midi-control) | bool | | false |
| [`midi_channel`](PREFERENCES.md#midi-control) | int | 0 – 16; 0 = every channel | 0 |
| [`midi_mapping`](PREFERENCES.md#midi-control) | map | action → MIDI inputs (§3.1) | empty |
| **Layout** | | | |
| [`tablet_orientation`](PREFERENCES.md#tablet-orientation) | enum | `AUTO` · `PORTRAIT` · `LANDSCAPE` | `AUTO` |
| **Internal** — never shown in Preferences | | | |
| [`onboarding_completed`](PREFERENCES.md#7-internal-keys) | bool | | false |
| [`buffer_hint_shown`](PREFERENCES.md#7-internal-keys) | bool | | false |

Plus the live playback state blob (§1).

### 3.1 Control mappings

`key_mapping` and `midi_mapping` map an action to the inputs that trigger it. What each action
does: [PREFERENCES.md §5](PREFERENCES.md#5-controls).

**Actions** `PLAY_STOP` · `PREVIOUS_ITEM` · `NEXT_ITEM` · `TEMPO_DOWN_5` · `TEMPO_DOWN_1` ·
`TEMPO_UP_1` · `TEMPO_UP_5` · `TAP_TEMPO` · `MUTE`

- An action may have several inputs, or none. An input belongs to one action at most.
- On read, an unknown action is dropped with its inputs, and an input listed under two actions
  stays with the first.

**`key_mapping`**: inputs are Android `KeyEvent` key codes, stored as integers and named here
without the `KEYCODE_` prefix. A keyboard's arrow keys send the `DPAD_*` codes. `BACK`, `HOME`,
`POWER`, `APP_SWITCH` and the `MEDIA_*` keys are refused when assigning and dropped on read.
Default:

| Action | Keys |
|---|---|
| `PREVIOUS_ITEM` | `DPAD_LEFT` · `DPAD_UP` · `PAGE_UP` |
| `NEXT_ITEM` | `DPAD_RIGHT` · `DPAD_DOWN` · `PAGE_DOWN` |
| `PLAY_STOP` | `SPACE` · `ENTER` · `DPAD_CENTER` |

Every other action has no key.

**`midi_mapping`**: an input is `{ type: NOTE | CC, number: 0 – 127 }`, a Note On or a Control
Change number. The channel is not part of the input; `midi_channel` filters it. Default: empty.

---

### 3.2 My sounds

What [PREFERENCES *My sounds*](PREFERENCES.md#my-sounds) adds, and the ids Custom sound stores
([ADR-0027](adr/0027-custom-sound-recorded-sounds-and-my-sounds.md)).

**Sound ids.** A built-in sound is its group and its name, in lower case with spaces and dashes
as `_`: `metronome.clave_ff`, `drums.808_kick_2`. One of My sounds is `user.` and a UUID:
`user.3f2a…`. `custom_*_sound` stores the id, not the name, and a built-in id never changes once
shipped, even if the name shown does.

**`my_sounds`** lists the user's sounds in the order they were added: `id` (the UUID), `name` (as
shown, unique in the list) and `length_ms` (as decoded, to show without decoding). It lives in
DataStore beside the `custom_*_sound` keys, so deleting a sound and sending its role back to the
default is **one write**.

**Adding a sound** treats the file as untrusted input, as §4.6 does:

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

### 4.1 Envelope

UTF-8 JSON. Extension `.metronomy`, MIME `application/vnd.metronomy.beats+json`.
Not compressed — these files are kilobytes, and plain JSON is inspectable and diffable.

```json
{
  "format": "metronomy.export",
  "formatVersion": 1,
  "exportedAt": "2026-10-13T11:04:00Z",
  "app": { "name": "Metronomy", "versionCode": 1 },
  "presets": [],
  "setlists": []
}
```

### 4.2 A complete example

```json
{
  "format": "metronomy.export",
  "formatVersion": 1,
  "exportedAt": "2026-10-13T11:04:00Z",
  "app": { "name": "Metronomy", "versionCode": 1 },
  "presets": [
    {
      "id": "0f7a2c9e-5b31-4d08-9f2a-1c44e7b9d001",
      "name": "Gigue — 6/8 in 2",
      "mode": "STANDARD",
      "bpm": 72,
      "beats": [
        { "slots": [["ACCENT"], ["SUBDIVISION"], ["SUBDIVISION"]] },
        { "slots": [["BEAT"], ["SUBDIVISION"], ["SUBDIVISION"]] }
      ],
      "countIn": { "enabled": true, "type": "BARS", "n": 1 },
      "timer": { "enabled": false, "type": "BARS", "bars": 16, "seconds": 0 },
      "tempoTrainer": {
        "speed": {
          "enabled": false, "maximumTempoOn": false, "maximumBpm": 135, "stepBpm": 5,
          "trigger": { "type": "BARS", "bars": 4, "seconds": 30 }, "shape": "UP"
        },
        "mute": {
          "enabled": false,
          "regularBars": { "enabled": false, "playBars": 3, "muteBars": 1 },
          "randomBars": { "enabled": false, "percent": 20, "increaseOverSeconds": 0 },
          "randomBeats": { "enabled": false, "percent": 20, "increaseOverSeconds": 0 }
        }
      }
    },
    {
      "id": "0f7a2c9e-5b31-4d08-9f2a-1c44e7b9d002",
      "name": "Shuffle",
      "mode": "ADVANCED",
      "bpm": 96,
      "beats": [
        { "slots": [["ACCENT"], [], ["SUBDIVISION"]] },
        { "slots": [["BEAT"],   [], ["SUBDIVISION"]] },
        { "slots": [["BEAT"],   [], ["SUBDIVISION"]] },
        { "slots": [["BEAT"],   [], ["SUBDIVISION"]] }
      ]
    }
  ],
  "setlists": [
    {
      "id": "b23f88a1-0c6d-4e5a-8f90-6d2b41c7e9aa",
      "name": "Friday rehearsal",
      "pauseBetweenItemsSeconds": 5,
      "items": [
        { "presetId": "0f7a2c9e-5b31-4d08-9f2a-1c44e7b9d001" },
        { "presetId": "0f7a2c9e-5b31-4d08-9f2a-1c44e7b9d002" }
      ]
    }
  ]
}
```

### 4.3 Transitive closure

Exporting a setlist **must** include every preset it lists. A file that references an id it
does not contain is invalid and is rejected on import. The exporter collects them; it is not
the user's job to tick the right boxes.

### 4.4 Versioning

- `formatVersion` is an integer, bumped only on a breaking change.
- Readers **ignore unknown fields** (`ignoreUnknownKeys = true`). Adding an optional field is
  therefore not breaking and does not bump the version.
- A reader meeting a `formatVersion` higher than it knows imports what it understands and
  tells the user plainly what was skipped. It does not refuse the file outright.
- Every format version keeps a round-trip fixture in `src/test/resources/metronomy/`.

### 4.5 Validation

Every numeric field is validated on import. The table is normative.

| Field | Rule | On violation |
|---|---|---|
| `bpm` | 1 – 900 | clamp |
| `beats[]` length | 1 – 16 | truncate to 16; an empty list rejects the file |
| each beat's `slots[]` length | 1 – 16 | truncate to 16; an empty list becomes one silent click `[]` |
| each slot | 0 – 3 of `ACCENT`, `BEAT`, `SUBDIVISION`, no repeats | drop unknown and repeated names |
| `countIn.n` | 1 – 99 | clamp |
| `timer.bars` | 1 – 9999 | clamp |
| `timer.seconds` | 0 – 5999 (99:59); 0 means no time set | clamp |
| `tempoTrainer.speed.stepBpm`, `.maximumBpm` | 1 – 900 | clamp |
| `tempoTrainer.speed.trigger.bars` | 1 – 99 | clamp |
| `tempoTrainer.speed.trigger.seconds` | 1 – 600 (10 min) | clamp |
| `tempoTrainer.mute.regularBars.playBars`, `.muteBars` | 1 – 99 | clamp |
| `tempoTrainer.mute.randomBars.percent`, `randomBeats.percent` | 5 – 95, a multiple of 5 | clamp, then round to the nearest multiple of 5 |
| `tempoTrainer.mute.randomBars.increaseOverSeconds`, `randomBeats.increaseOverSeconds` | 0 (Off), 30, 60, 120 or 300 | any other value becomes 0, Off |
| `pauseBetweenItemsSeconds` | 0 – 3599 (59:59); 0 means none | clamp |
| `pauseBetweenItemsSeconds` absent | 0, none: a file from before the field reads as it always played | use the default |
| `countIn`, `timer` absent | off, with the default values (DOMAIN §6) | use the default |
| `tempoTrainer.speed` absent or `null` | off, with the default values (DOMAIN §6) | use the default |
| `items[]` | ≤ 500 per setlist | reject file |
| `presets[]` | ≤ 2 000 per file | reject file |
| `name` | 1 – 120 chars after trim; not taken by another preset, or setlist, of the library | truncate; blank → generated name; taken → the first free " (2)", " (3)"… (ADR-0034) |
| ids | RFC 4122 UUID | reject file |
| any reference | present in the file | reject file |

Clamping is reported: after an import the user sees "Imported 12 presets. 2 values were
out of range and were adjusted." Silence here is how corrupt libraries are born.

### 4.6 Import safety

A `.metronomy` file arrives from email, Bluetooth or cloud storage. **It is untrusted input.**

1. **No path is ever derived from file content.** Filenames, names and ids never reach a
   `File` constructor. Path traversal is ruled out by design; the structural
   defence is that the import code has no filesystem write capability at all.
2. **Size cap** of 5 MB, enforced on the stream before parsing.
3. **Strict, closed deserialisation** — `kotlinx.serialization` with a sealed, explicitly
   registered polymorphic hierarchy. No reflective or open polymorphism.
4. **Parse on the IO thread, into a staging model**, then validate, then write in **one Room
   transaction**. A failed import leaves the database untouched.
5. **Bounded collections** before allocation; a declared length is never trusted to size an
   array.
6. **Id collisions**: the user chooses *Merge* (overwrite by id) or *Add copies* (fresh ids,
   references rewritten). Default is Add copies.
7. **No crash on malformed input, ever** — this is fuzz-tested (TESTING.md §2.4).

### 4.7 Sharing

Export writes to the app's cache dir and shares via `FileProvider` + `ACTION_SEND`, which
covers every installed destination (mail, Bluetooth, cloud storage) without enumerating them.

Import registers an intent filter on the extension and MIME type so a received attachment
opens the app directly, plus an **Import** item in the Menu tab as the fallback.

---

## 5. Backup

`android:allowBackup="true"` with a Data Extraction Rules file covering the Room database,
DataStore (with My sets, §3.3) and the `sounds/` folder of My sounds (§3.2), excluding caches. A restore that brings
the preferences but not a sound's file plays that role's default sound (§3). Cloud sync (`DP-5`) is a later, separate concern and must not be
a prerequisite for a user keeping their setlists across a phone upgrade.
