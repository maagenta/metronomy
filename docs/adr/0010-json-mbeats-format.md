# ADR-0010 — JSON `.mbeats` interchange format

- **Status:** Accepted
- **Date:** 2026-10-13

## Context

Users need to move presets, songs and setlists between devices — the original supports this
through email, Bluetooth, Drive and Dropbox, and it is the feature that makes a phone upgrade
survivable before any cloud sync exists.

A file that arrives by email from another person is **untrusted input**. The original shipped
a path-traversal fix in its import path (4.6.2) and a crash on importing presets (4.6.4).

## Decision

UTF-8 JSON, extension `.mbeats`, MIME `application/vnd.metronomy.beats+json`, with an integer
`formatVersion`. Uncompressed. Parsed with `kotlinx.serialization` using a sealed, explicitly
registered polymorphic hierarchy and `ignoreUnknownKeys = true`.

Shared via `FileProvider` + `ACTION_SEND`, which covers every destination the original
enumerated one by one, plus anything else installed.

Full schema, validation table and the example file: DATA-FORMAT.md §4.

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
  capability at all, which makes 4.6.2 structurally impossible rather than fixed.
- 5 MB stream cap before parsing; bounded collection sizes before allocation; a declared
  length never sizes an array.
- Closed polymorphism — no reflective or open deserialisation.
- Parse → validate → write in **one Room transaction**. A failed import leaves the database
  untouched.
- Every numeric field is validated against the table in DATA-FORMAT.md §4.5, and clamping is
  **reported to the user**, not silent.
- Fuzz-tested: 10 000 mutated inputs must never throw anything but the declared
  `ImportException` (TESTING.md §2.4).

**Referential**

- Export computes the transitive closure — a setlist drags in its songs, their presets, their
  and exercises. A file referencing an id it does not contain is invalid.
- On import the user chooses Merge (overwrite by id) or Add copies (fresh ids, references
  rewritten). Default is Add copies.

## Alternatives considered

| Option | Rejected because |
|---|---|
| Protobuf / binary | Not inspectable; worse support story; no size benefit at this scale |
| Java serialisation | A remote-code-execution surface on untrusted input |
| SQLite file copy | Couples the format to the schema; cannot be partial |
| Zip with manifest | Only justified once binary assets (custom samples) ship; revisit then |
| Stonekick's own `.mbeats` | No sample files to inspect; see DATA-FORMAT.md §4.8 |
