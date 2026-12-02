# The `.metronomy` file

The file that exports and imports presets and setlists
([ADR-0010](adr/0010-json-metronomy-format.md)). The on-device database and the preferences are in
[DATA-FORMAT.md](DATA-FORMAT.md).

**A preset is a tickwave preset.** The fields of a preset that tickwave defines (`tempo`, `pattern`,
`countIn`, `timer`, `mute` and the `speedTrainer`) are written once, with their names, units, values,
defaults and ranges, in [TICKWAVE-FILE.md](../tickwave/docs/TICKWAVE-FILE.md). This file adds what is
the app's: the envelope, the setlists, and `id`, `name` and `mode` of each preset.

**The database has the same preset.** A preset of this file has the names and the shape of a row of
the preset table ([DATA-FORMAT §2](DATA-FORMAT.md#2-room-schema-version-1)), without the columns only
the database has (`createdAt`, `updatedAt`, `sortIndex`, `beatsPerBar`)
([ADR-0055](adr/0055-one-preset-shape-in-tickwave-the-app-the-database-and-the-file.md)). The
database decides: a change to the shape begins there (DATA-FORMAT §2.4), and this file follows.

---

## 1. Envelope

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

---

## 2. An example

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
      "mode": "Standard",
      "tempo": 72000000,
      "pattern": "[[a,c,c], [b,c,c]]",
      "countIn": { "enabled": true, "unit": "Bars", "n": 1 }
    },
    {
      "id": "0f7a2c9e-5b31-4d08-9f2a-1c44e7b9d002",
      "name": "Shuffle",
      "mode": "Advanced",
      "tempo": 96000000,
      "pattern": "[[a,s,c], [b,s,c], [b,s,c], [b,s,c]]"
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

A preset can carry every field of TICKWAVE-FILE §3. The ones it leaves out are off, with their
default values: the first preset has no `timer`, `mute` or `speedTrainer`, and the second has no
`countIn` either.

---

## 3. Fields

### 3.1 A preset

A preset is the preset of [TICKWAVE-FILE §3](../tickwave/docs/TICKWAVE-FILE.md#3-fields) — `tempo`,
`pattern`, `countIn`, `timer`, `mute` and `speedTrainer` — without the `format` and `formatVersion`
of its envelope, and three fields of the app:

| Field | Type | What it is |
|---|---|---|
| `id` | string, UUID | the preset's identity; setlists refer to it |
| `name` | string | what the Library lists |
| `mode` | `Standard` · `Advanced` | which editor shows the pattern; tickwave plays both the same |

The `pattern` is written in the one form of [DATA-FORMAT §2.1](DATA-FORMAT.md). The tempo percentage,
the sound, the volume and the mixer are not part of a preset (DATA-FORMAT §1), so they are not in the
file.

A preset of this file loads in `tickwave-cli` once its `id`, `name` and `mode` are taken out and the
envelope of the `.tickwave` file is added. A test keeps the two in step: a preset of each round-trip
fixture, so changed, must load in the CLI.

### 3.2 A setlist

All of it is the app's: tickwave plays one preset after another with `startPreset`
(PROPERTIES §7.1) and keeps no list.

| Field | Type |
|---|---|
| `id` | string, UUID |
| `name` | string |
| `pauseBetweenItemsSeconds` | integer, seconds (TM-10) |
| `items[]` | `{ presetId }`, in order |

---

## 4. Transitive closure

Exporting a setlist **must** include every preset it lists. A file that references an id it
does not contain is invalid and is rejected on import. The exporter collects them; it is not
the user's job to tick the right boxes.

---

## 5. Versioning

- `formatVersion` is an integer, bumped only on a breaking change.
- Readers **ignore unknown fields** (`ignoreUnknownKeys = true`). Adding an optional field is
  therefore not breaking and does not bump the version. (The `.tickwave` file does the opposite:
  the CLI's reader refuses an unknown field, TICKWAVE-FILE §4.)
- A reader meeting a `formatVersion` higher than it knows imports what it understands and
  tells the user plainly what was skipped. It does not refuse the file outright.
- Every format version keeps a round-trip fixture in `src/test/resources/metronomy/`.
- **The database decides** (DATA-FORMAT §2.4). A change to the shape of a preset is a database
  migration first, then a new `formatVersion` here. A file of an older version is still imported:
  the reader brings it, one version at a time, to the current shape.

---

## 6. Validation

The **ranges** of a preset's fields are written once, in
[TICKWAVE-FILE §4](../tickwave/docs/TICKWAVE-FILE.md#4-validation), and one function,
`validatePreset`, applies them (DATA-FORMAT §2.4). What this file says is what the **import does**
when one is broken. The `.tickwave` reader refuses all of these; the app, which imports files from
other people, fixes what it can and reports it.

### 6.1 A preset's fields

| What is wrong | Reaction |
|---|---|
| A number out of its range | clamp to the nearest end. `mute.*.percent`: clamp, then round to the nearest multiple of 5 |
| `mute.*.increaseOverSeconds` that is not 0, 30, 60, 120 or 300 | 0, Off |
| A word that is not one of the field's values | the field's default: `unit` → `Bars`, `speedTrainer.shape` → `Up` |
| `pattern` that `Pattern::parse` refuses | reject the file: a pattern is read whole, or not at all |
| A field left out, or `null` | off, with its default values (TICKWAVE-FILE §3) |
| A field the format does not have | ignored |

### 6.2 What is only the app's

| Field | Rule | On violation |
|---|---|---|
| `mode` | `Standard` · `Advanced` | unknown → `Advanced`, which shows any pattern |
| `pauseBetweenItemsSeconds` | 0 – 3599 (59:59); 0 means none | clamp |
| `pauseBetweenItemsSeconds` absent | 0, none: a file from before the field reads as it always played | use the default |
| `items[]` | ≤ 500 per setlist | reject file |
| `presets[]` | ≤ 2 000 per file | reject file |
| `name` | 1 – 120 chars after trim; not taken by another preset, or setlist, of the library | truncate; blank → generated name; taken → the first free " (2)", " (3)"… (ADR-0034) |
| ids | RFC 4122 UUID | reject file |
| any reference | present in the file | reject file |

Clamping is reported: after an import the user sees "Imported 12 presets. 2 values were
out of range and were adjusted." Silence here is how corrupt libraries are born.

---

## 7. Import safety

A `.metronomy` file arrives from email, Bluetooth or cloud storage. **It is untrusted input.**

1. **No path is ever derived from file content.** Filenames, names and ids never reach a
   `File` constructor. Path traversal is ruled out by design; the structural
   defence is that the import code has no filesystem write capability at all.
2. **Size cap** of 5 MB, enforced on the stream before parsing.
3. **Strict, closed deserialisation** — `kotlinx.serialization` with a sealed, explicitly
   registered polymorphic hierarchy. No reflective or open polymorphism. `pattern` is a string to
   the JSON reader; its notation is then read with the rules of PROPERTIES §4.1, fuzzed with the
   rest of the file (TESTING §2.4).
4. **Parse on the IO thread, into a staging model**, then validate, then write in **one Room
   transaction**. A failed import leaves the database untouched.
5. **Bounded collections** before allocation; a declared length is never trusted to size an
   array.
6. **Id collisions**: the user chooses *Merge* (overwrite by id) or *Add copies* (fresh ids,
   references rewritten). Default is Add copies.
7. **No crash on malformed input, ever** — this is fuzz-tested (TESTING.md §2.4).

---

## 8. Sharing

Export writes to the app's cache dir and shares via `FileProvider` + `ACTION_SEND`, which
covers every installed destination (mail, Bluetooth, cloud storage) without enumerating them.

Import registers an intent filter on the extension and MIME type so a received attachment
opens the app directly, plus an **Import** item in the Menu tab as the fallback.
