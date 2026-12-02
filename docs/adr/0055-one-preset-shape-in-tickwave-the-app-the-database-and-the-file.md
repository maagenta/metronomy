# ADR-0055 — One preset shape in tickwave, the app, the database and the file

- **Status:** Accepted; not implemented
- **Date:** 2026-12-02
- **Platform:** Common
- **Amends:** [ADR-0010](0010-json-metronomy-format.md) (the file's preset is the database's) and
  DATA-FORMAT §2 (the table's columns), DOMAIN §6 and §7 (`Preset` is flat).
- **Builds on:** [ADR-0020](0020-live-mode-switches-presets-in-one-run.md) (tickwave's `Preset`),
  [ADR-0022](0022-speed-trainer-split-app-engine.md) (the speed trainer is the app's).

## Context

A preset had four shapes. tickwave's `Preset` had `tempo`, `pattern`, `countIn`, `timer` and `mute`,
flat. The `.metronomy` file had the same names, plus `id`, `name`, `mode` and `speedTrainer`. The
database had `micro_bpm`, `pattern_json` with a block of its own, and `tempo_trainer_json`, which held
the speed trainer and Mute together. And the app's model wrapped the practice settings in
`SessionConfig`, and the speed trainer and Mute in `TempoTrainerSpec`, which exist nowhere else;
`mode` was missing from its `Preset`.

Each difference was a conversion to write and test, on Android, iOS and the web: the pattern from its
block to the notation and back, Mute apart from the speed trainer and together again.

## Decision

1. **One shape.** `countIn`, `timer`, `mute` and `speedTrainer` have the same names, fields and
   values in the app's `Preset` (DOMAIN §7), a row of the preset table (DATA-FORMAT §2), an entry of
   `presets` in the file (METRONOMY-FILE §3) and, but `speedTrainer`, tickwave's `Preset`. So have
   `tempo` (micro-BPM), `pattern` and `mode`. `id` and `name` are the app's and are everywhere
   but tickwave. The database alone has `createdAt`, `updatedAt`, `sortIndex` and `beatsPerBar`,
   which it needs to list and order without reading every preset.
2. **The names are written the same.** The columns are camelCase, as Room names them, and as the
   file does (`pauseBetweenItemsSeconds`, `presetId`). The values of the enums are written `Bars`,
   `Time`, `Seconds`, `Up`, `UpThenDown`, `Standard` and `Advanced` in the file, the database and
   tickwave. What stays as each language has it: the name of a type (`Timer` in C++ and `TimerSpec` in
   the app, since `Timer` is Foundation's in Swift) and the style of an enum case.
3. **The pattern is stored as text**, tickwave's notation, in one canonical form the app writes
   (DATA-FORMAT §2.1). It says all that `Pattern` says, so nothing is lost, and `Pattern::parse`
   reads it. The block with its own `v` goes.
4. **`Preset` is flat.** `SessionConfig` and `TempoTrainerSpec` go; `mode` joins `Preset`. The
   Tempo trainer sheet still holds the speed trainer and Mute, as the UI calls it.
5. **The database decides.** A change to the shape of a preset is a migration first, with its test,
   and the file follows with a new `formatVersion`; an older file is still imported
   (DATA-FORMAT §2.4).
6. **The rules once, the reaction twice.** One function, `validatePreset`, applies the ranges
   (PROPERTIES §1, TICKWAVE-FILE §4) and returns what is wrong. An import clamps or refuses and
   reports; reading the database never clamps: it marks the preset unreadable, reports it and
   goes on.

## Consequences

- Exporting copies the fields of a row; importing validates them and inserts them. No conversion
  of the pattern, and none of Mute and the speed trainer.
- The tests of the validation table, written once, serve the three platforms (ADR-0041,
  ADR-0046).
- A change to the file's format forces a database migration. It is meant to be so.
- The text of a pattern must be compared after it is read, or in canonical form: `[ab, b]` and
  `[ba, B]` are the same pattern.
- If no version with the old schema was released, no migration is written: the schema is still
  version 1.
- Documents changed: DATA-FORMAT §2 and a new §2.4, DOMAIN §6, §7 and the current state,
  METRONOMY-FILE (introduction, §3.1, §5, §6), and a note in ADR-0033 (the column's new name).

## Alternatives considered

| Option | Rejected because |
|---|---|
| Keep the database and the file apart, each with its own shape | A conversion on each platform for every field that differs, and two descriptions that drift apart |
| One validation, the same reaction in the import and the database | An import must fix a file from another person; the database must not hide a bug of our own by fixing it |
| The wrappers `SessionConfig` and `TempoTrainerSpec` kept in the app's model | The conversions come back, inside the code |
| snake_case columns | Room's default is the field's name; the file already writes `presetId` and `pauseBetweenItemsSeconds` |
