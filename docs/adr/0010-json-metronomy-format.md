# ADR-0010 — JSON `.metronomy` interchange format

- **Status:** Accepted
- **Date:** 2026-10-13
- **Platform:** Common
- **Amended:** 2026-12-02 — the preset of the file is the database's, with the same names and shape, and
  the database decides ([ADR-0055](0055-one-preset-shape-in-tickwave-the-app-the-database-and-the-file.md));
  `tickwave-cli` reads the same fields from a `.tickwave` file
  ([TICKWAVE-FILE.md](../../tickwave/docs/TICKWAVE-FILE.md)). Nothing in the format changes.

## Context

Users need to move presets and setlists between devices — email, Bluetooth, cloud storage and the share sheet all work, and it is the feature that makes a phone upgrade
survivable before any cloud sync exists. *Later:* no cloud sync will exist (`DP-5` dropped, `NF-8`):
the file and the device's backup are the only ways.

A file that arrives by email from another person is **untrusted input**. Import must never trust its paths or sizes.

## Decision

UTF-8 JSON, extension `.metronomy`, MIME `application/vnd.metronomy.beats+json`, with an integer
`formatVersion`. Uncompressed. Parsed with `kotlinx.serialization` using a sealed, explicitly
registered polymorphic hierarchy and `ignoreUnknownKeys = true`.

Shared via `FileProvider` + `ACTION_SEND`, which covers every installed destination.

Full schema, validation table and the example file: [METRONOMY-FILE.md](../METRONOMY-FILE.md).
Its fields take the names, units and values of tickwave ([PROPERTIES.md](../../tickwave/docs/PROPERTIES.md)).

## Consequences

**Portability and evolution**

- Human-readable and diffable, which makes support ("send me your file") tractable.
- Unknown fields are ignored, so an optional field is a non-breaking change and does not bump
  the version.
- A newer-than-known `formatVersion` imports what it can and reports what it skipped, rather
  than refusing the file.
- Every released version keeps a round-trip fixture in the test resources.
- Files are kilobytes; compression would cost inspectability for nothing.

**Safety — the part that matters**

- **No path is ever derived from file content.** The import code has no filesystem write
  capability at all, which makes path traversal structurally impossible rather than fixed.
- 5 MB stream cap before parsing; bounded collection sizes before allocation; a declared
  length never sizes an array.
- Closed polymorphism — no reflective or open deserialisation.
- Parse → validate → write in **one Room transaction**. A failed import leaves the database
  untouched.
- Every numeric field is validated against the ranges of TICKWAVE-FILE §4 and the reactions of METRONOMY-FILE.md §6, and clamping is
  **reported to the user**, not silent.
- Fuzz-tested: 10 000 mutated inputs must never throw anything but the declared
  `ImportException` (TESTING.md §2.4).

**Referential**

- Export computes the transitive closure — a setlist drags in its presets. A file referencing
  an id it does not contain is invalid.
- On import the user chooses Merge (overwrite by id) or Add copies (fresh ids, references
  rewritten). Default is Add copies.

## Alternatives considered

| Option | Rejected because |
|---|---|
| Protobuf / binary | Not inspectable; worse support story; no size benefit at this scale |
| Java serialisation | A remote-code-execution surface on untrusted input |
| SQLite file copy | Couples the format to the schema; cannot be partial |
| Zip with manifest | Only justified once binary assets (custom samples) ship; revisit then |
