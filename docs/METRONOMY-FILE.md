# The `.metronomy` file

The file that exports and imports presets and setlists
([ADR-0010](adr/0010-json-metronomy-format.md)). The on-device database and the preferences are in
[DATA-FORMAT.md](DATA-FORMAT.md).

**Names follow tickwave.** A field that tickwave has is written with the name, unit and values
that [tickwave/docs/PROPERTIES.md](../tickwave/docs/PROPERTIES.md) and `tickwave::Preset` give
it: `tempo` in micro-BPM, `pattern` in its notation, `countIn`, `timer` and `mute` with the fields
of their structs. A field tickwave does not have, such as a name, a setlist or the speed trainer,
is the app's, and its row in §3 says so. A new field that tickwave has takes tickwave's name.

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

## 2. A complete example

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
      "countIn": { "enabled": true, "unit": "Bars", "n": 1 },
      "timer": { "enabled": false, "unit": "Bars", "bars": 16, "seconds": 0 },
      "mute": {
        "enabled": false,
        "regularBars": { "enabled": false, "playBars": 3, "muteBars": 1 },
        "randomBars": { "enabled": false, "percent": 20, "increaseOverSeconds": 0 },
        "randomBeats": { "enabled": false, "percent": 20, "increaseOverSeconds": 0 }
      },
      "speedTrainer": {
        "enabled": false, "maximumTempoOn": false, "maximumBpm": 135, "stepBpm": 5,
        "trigger": { "unit": "Bars", "bars": 4, "seconds": 30 }, "shape": "Up"
      }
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

The second preset leaves out `countIn`, `timer`, `mute` and `speedTrainer`: each is off, with its
default values (§6).

---

## 3. Fields

### 3.1 A preset

| Field | Type | Where it comes from |
|---|---|---|
| `id` | string, UUID | app |
| `name` | string | app |
| `mode` | `Standard` · `Advanced` | app: which editor shows the pattern. tickwave plays both the same (PROPERTIES §4) |
| `tempo` | integer, micro-BPM | `Preset.tempo`, PROPERTIES §3 `tempo` |
| `pattern` | string, the notation | `Preset.pattern`, PROPERTIES §4.1: what `Pattern::parse` reads |
| `countIn` | `{ enabled, unit: Bars · Beats, n }` | `Preset.countIn` (`CountIn`), PROPERTIES §7 `countIn` |
| `timer` | `{ enabled, unit: Bars · Time, bars, seconds }` | `Preset.timer` (`Timer`), PROPERTIES §8 `timer` |
| `mute` | `{ enabled, regularBars, randomBars, randomBeats }` | `Preset.mute` (`MuteSpec`), PROPERTIES §9.3 |
| `mute.regularBars` | `{ enabled, playBars, muteBars }` | `RegularMute`, PROPERTIES §9.3 `regularBars` |
| `mute.randomBars`, `mute.randomBeats` | `{ enabled, percent, increaseOverSeconds }` | `RandomMute`, PROPERTIES §9.3 `randomBars`, `randomBeats` |
| `speedTrainer` | `{ enabled, maximumTempoOn, maximumBpm, stepBpm, trigger, shape }` | app, PROPERTIES §9.2: tickwave only receives each step, with `setTempoAt` |
| `speedTrainer.trigger` | `{ unit: Bars · Seconds, bars, seconds }` | app, PROPERTIES §9.2 `trigger` |
| `speedTrainer.shape` | `Up` · `Down` · `UpThenDown` | app, PROPERTIES §9.2 `shape` |

`MuteSpec.seed` is not written: tickwave draws one at each `play()`. The tempo percentage, the
sound, the volume and the mixer are not part of a preset (DATA-FORMAT §1), so they are not in the
file.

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
  therefore not breaking and does not bump the version.
- A reader meeting a `formatVersion` higher than it knows imports what it understands and
  tells the user plainly what was skipped. It does not refuse the file outright.
- Every format version keeps a round-trip fixture in `src/test/resources/metronomy/`.

---

## 6. Validation

Every numeric field is validated on import. The table is normative. The ranges are tickwave's
(PROPERTIES §1) where tickwave has the field.

| Field | Rule | On violation |
|---|---|---|
| `tempo` | 1 000 000 – 900 000 000 (1 – 900 BPM) | clamp |
| `pattern` | the notation of PROPERTIES §4.1: 1 – 16 beats, 1 – 16 clicks a beat, each click 1 – 3 of `a`, `b`, `c` without repeats, or `s` alone | reject file: a pattern is read whole, with the rules `Pattern::parse` applies, or not at all |
| `countIn.n` | 1 – 99 | clamp |
| `countIn.unit` | `Bars` · `Beats` | unknown → `Bars` |
| `timer.bars` | 1 – 9999 | clamp |
| `timer.seconds` | 0 – 5999 (99:59); 0 means no time set | clamp |
| `timer.unit` | `Bars` · `Time` | unknown → `Bars` |
| `mute.regularBars.playBars`, `.muteBars` | 1 – 99 | clamp |
| `mute.randomBars.percent`, `randomBeats.percent` | 5 – 95, a multiple of 5 | clamp, then round to the nearest multiple of 5 |
| `mute.randomBars.increaseOverSeconds`, `randomBeats.increaseOverSeconds` | 0 (Off), 30, 60, 120 or 300 | any other value becomes 0, Off |
| `speedTrainer.stepBpm`, `.maximumBpm` | 1 – 900 | clamp |
| `speedTrainer.trigger.bars` | 1 – 99 | clamp |
| `speedTrainer.trigger.seconds` | 1 – 600 (10 min) | clamp |
| `speedTrainer.trigger.unit` | `Bars` · `Seconds` | unknown → `Bars` |
| `speedTrainer.shape` | `Up` · `Down` · `UpThenDown` | unknown → `Up` |
| `mode` | `Standard` · `Advanced` | unknown → `Advanced`, which shows any pattern |
| `pauseBetweenItemsSeconds` | 0 – 3599 (59:59); 0 means none | clamp |
| `pauseBetweenItemsSeconds` absent | 0, none: a file from before the field reads as it always played | use the default |
| `countIn`, `timer`, `mute` absent | off, with the default values (DOMAIN §6) | use the default |
| `speedTrainer` absent or `null` | off, with the default values (DOMAIN §6) | use the default |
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
