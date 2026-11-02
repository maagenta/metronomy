# Data and file formats

Covers the on-device database, the user preference store, and the `.mbeats` interchange file.

---

## 1. Storage split

| What | Where | Why |
|---|---|---|
| Presets, songs, setlists, exercises | **Room** (SQLite) | relational, referenced by id, needs transactions |
| App preferences | **DataStore (Proto)** | small, typed, no relations |
| Current playing state (tempo, metre, accents, mode…) | **DataStore** | must survive process death and restore exactly (`DP-6`) |
| Decoded audio samples | memory, from assets | not user data |

The *current state* is deliberately not a Room row. The original shipped repeated bugs where
settings were lost on rotation, on leaving song mode, or after loading a preset (4.4.1, 4.8.1,
6.0.9). One typed, continuously-persisted state object with a single writer removes that class.

---

## 2. Room schema (version 1)

```sql
preset(
  id            TEXT PRIMARY KEY,         -- UUID
  name          TEXT NOT NULL,
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL,
  sort_index    INTEGER NOT NULL,
  mode          TEXT NOT NULL,            -- STANDARD | ADVANCED | POLYRHYTHM
  micro_bpm     INTEGER NOT NULL,         -- BPM * 1e6
  beats_per_bar INTEGER NOT NULL,         -- 1..16
  clicks_per_beat INTEGER NOT NULL,       -- 1..16
  pattern_json  TEXT NOT NULL,            -- mode-specific payload, see 2.1
  sound_set_id  TEXT NOT NULL,
  custom_sound_json TEXT,
  mixer_json    TEXT,
  master_gain   REAL NOT NULL DEFAULT 1.0,
  pan           REAL NOT NULL DEFAULT 0.0,
  count_in_json TEXT,
  timer_json    TEXT,
  trainer_id    TEXT REFERENCES exercise(id) ON DELETE SET NULL
)

song(id TEXT PRIMARY KEY, name TEXT NOT NULL, loop INTEGER NOT NULL DEFAULT 0,
     created_at INTEGER, updated_at INTEGER, sort_index INTEGER NOT NULL)

song_section(
  id TEXT PRIMARY KEY,
  song_id TEXT NOT NULL REFERENCES song(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  preset_id TEXT NOT NULL REFERENCES preset(id) ON DELETE RESTRICT,
  length_bars INTEGER NOT NULL,           -- 1..100000, CHECK enforced
  label TEXT,                             -- "Intro", "Chorus"
  UNIQUE(song_id, position)
)

setlist(id TEXT PRIMARY KEY, name TEXT NOT NULL, created_at INTEGER, updated_at INTEGER,
        sort_index INTEGER NOT NULL)

setlist_item(
  id TEXT PRIMARY KEY,
  setlist_id TEXT NOT NULL REFERENCES setlist(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  preset_id TEXT REFERENCES preset(id) ON DELETE RESTRICT,
  song_id   TEXT REFERENCES song(id)   ON DELETE RESTRICT,
  UNIQUE(setlist_id, position),
  CHECK ((preset_id IS NULL) <> (song_id IS NULL))   -- exactly one
)

exercise(id TEXT PRIMARY KEY, name TEXT NOT NULL, spec_json TEXT NOT NULL,
         sort_index INTEGER NOT NULL)
```

### 2.1 Why `pattern_json` and not more tables

An advanced-mode bar is up to 16 × 16 = 256 cells. Normalising those into rows buys nothing — they are never queried by cell, only loaded whole — and costs
a join per preset on every list render. They are stored as a `kotlinx.serialization` JSON blob
with its own `v` field, validated on read.

### 2.2 Referential rules

- `ON DELETE RESTRICT` on preset references: deleting an in-use preset is **blocked**, and
  the UI must name the songs and setlists that use it (DOMAIN.md §7).
- `ON DELETE CASCADE` for children of a song or setlist.
- `position` is dense and 0-based; reordering rewrites the affected rows in one transaction.

### 2.3 Migrations

- Room auto-migrations where the change is additive; hand-written `Migration` otherwise.
- `fallbackToDestructiveMigration` is **forbidden** in release builds. A user's setlist is
  the output of hours of work.
- Every migration gets a test that opens a v(N−1) fixture database and asserts the result
  (TESTING.md §4).

---

## 3. Preferences (DataStore, Proto)

| Key | Type | Default | Requirement |
|---|---|---|---|
| `max_bpm` | int | 300 | `TP-1` |
| `hide_animation_above_bpm` | int | 300 | `VI-3` |
| `flash_screen` | bool | false | `VI-4` |
| `stop_on_screen_lock` | bool | **true** | `BG-3` |
| `keep_screen_awake` | bool | false | `BG-4` |
| `ignore_audio_focus` | bool | false | `BG-5` |
| `hardware_media_controls` | bool | true | `BG-7` |
| `bluetooth_pedal_controls` | bool | false | `EX-1` |
| `show_bpm_in_notification` | bool | true | 3.8.0 |
| `start_on_tap_tempo` | bool | true | `TP-7` |
| `tempo_percent_values` | int[4] | 50, 75, 90, 100 | `TP-9`, `TP-10` |
| `pan` | float | 0.0 | `SN-6` |
| `latency_offset_ms` | int | 0 | `EN-5` |
| `audio_buffer_profile` | enum | BALANCED | ENGINE.md §6 |
| `theme` | enum | SYSTEM | `VI-6` |
| `tablet_orientation` | enum | AUTO | `BG-9` |
| `show_bar_beat_counters` | bool | false | `TM-8` |

Plus the live playback state blob (§1).

---

## 4. The `.mbeats` export file

### 4.1 Envelope

UTF-8 JSON. Extension `.mbeats`, MIME `application/vnd.metronomy.beats+json`.
Not compressed — these files are kilobytes, and plain JSON is inspectable and diffable.

```json
{
  "format": "metronomy.export",
  "formatVersion": 1,
  "exportedAt": "2026-10-13T11:04:00Z",
  "app": { "name": "Metronomy", "versionCode": 1 },
  "presets": [],
  "songs": [],
  "setlists": [],
  "exercises": []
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
      "beatsPerBar": 2,
      "clicksPerBeat": 3,
      "beats": [
        { "accent": "ACCENT" },
        { "accent": "NORMAL" }
      ],
      "soundSetId": "woodblock",
      "masterGain": 1.0,
      "pan": 0.0,
      "countIn": { "type": "BARS", "n": 1 },
      "timer": null,
      "trainerId": null
    },
    {
      "id": "0f7a2c9e-5b31-4d08-9f2a-1c44e7b9d002",
      "name": "Shuffle",
      "mode": "ADVANCED",
      "bpm": 96,
      "beatsPerBar": 4,
      "clicksPerBeat": 3,
      "beats": [
        { "slots": ["ACCENT", "MUTED", "NORMAL"] },
        { "slots": ["NORMAL", "MUTED", "NORMAL"] },
        { "slots": ["NORMAL", "MUTED", "NORMAL"] },
        { "slots": ["NORMAL", "MUTED", "NORMAL"] }
      ],
      "soundSetId": "click",
      "masterGain": 1.0
    }
  ],
  "songs": [
    {
      "id": "7c1d5e02-9a44-4f17-bb63-2e8a0d5c7f10",
      "name": "Opener",
      "loop": false,
      "sections": [
        { "presetId": "0f7a2c9e-5b31-4d08-9f2a-1c44e7b9d001", "lengthBars": 4,  "label": "Intro" },
        { "presetId": "0f7a2c9e-5b31-4d08-9f2a-1c44e7b9d002", "lengthBars": 16, "label": "Verse" }
      ]
    }
  ],
  "setlists": [
    {
      "id": "b23f88a1-0c6d-4e5a-8f90-6d2b41c7e9aa",
      "name": "Friday rehearsal",
      "items": [
        { "songId":   "7c1d5e02-9a44-4f17-bb63-2e8a0d5c7f10" },
        { "presetId": "0f7a2c9e-5b31-4d08-9f2a-1c44e7b9d002" }
      ]
    }
  ],
  "exercises": []
}
```

### 4.3 Transitive closure

Exporting a setlist **must** include every song it lists, every preset those songs reference,
and every exercise those presets reference. A file that references an id it
does not contain is invalid and is rejected on import. The exporter computes the closure; it
is not the user's job to tick the right boxes.

### 4.4 Versioning

- `formatVersion` is an integer, bumped only on a breaking change.
- Readers **ignore unknown fields** (`ignoreUnknownKeys = true`). Adding an optional field is
  therefore not breaking and does not bump the version.
- A reader meeting a `formatVersion` higher than it knows imports what it understands and
  tells the user plainly what was skipped. It does not refuse the file outright.
- Every version ever released keeps a round-trip fixture in `src/test/resources/mbeats/`.

### 4.5 Validation

Every numeric field is validated on import. The table is normative.

| Field | Rule | On violation |
|---|---|---|
| `bpm` | 1 – 900 | clamp |
| `beatsPerBar` | 1 – 16 | clamp |
| `clicksPerBeat` | 1 – 16 | clamp |
| `beats[]` length | == `beatsPerBar` | pad with `NORMAL` / truncate |
| `slots[]` length | == `clicksPerBeat` | pad with `MUTED` / truncate |
| `lengthBars` | 1 – 100 000 | clamp; **0 is not silently accepted** (4.3.1) |
| `sections[]` | ≤ 500 per song | reject file |
| `items[]` | ≤ 500 per setlist | reject file |
| `presets[]` | ≤ 2 000 per file | reject file |
| `name` | 1 – 120 chars after trim | truncate; blank → generated name |
| `masterGain` | 0.0 – 1.5 | clamp |
| `pan` | −1.0 – +1.0 | clamp |
| ids | RFC 4122 UUID | reject file |
| any reference | present in the file | reject file |

Clamping is reported: after an import the user sees "Imported 12 presets. 2 values were
out of range and were adjusted." Silence here is how corrupt libraries are born.

### 4.6 Import safety

A `.mbeats` file arrives from email, Bluetooth or cloud storage. **It is untrusted input.**

1. **No path is ever derived from file content.** Filenames, names and ids never reach a
   `File` constructor. The original shipped a path-traversal fix in 4.6.2; the structural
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
covers mail, Bluetooth, Drive, Dropbox and anything else installed — the original enumerated
these one by one, but the share sheet makes that unnecessary.

Import registers an intent filter on the extension and MIME type so a received attachment
opens the app directly, plus an **Import** item in the drawer as the fallback (5.1.0).

### 4.8 Foreign files

Reading Stonekick's own `.mbeats` is **out of scope** until we have sample files to inspect.
If added, it goes behind a separate reader that converts into the staging model, never a
special case inside ours.

---

## 5. Backup

`android:allowBackup="true"` with a Data Extraction Rules file covering the Room database and
DataStore, excluding caches. Cloud sync (`DP-5`) is a later, separate concern and must not be
a prerequisite for a user keeping their setlists across a phone upgrade.
