# ADR-0009 — Room for the library, DataStore for settings

- **Status:** Accepted
- **Date:** 2026-10-13
- **Platform:** Android

## Context

Two kinds of persisted data, with different shapes:

- **The library** — presets and setlists. Relational, referenced
  by id, reordered, deleted with referential consequences, exported transitively. Hours of a
  user's work.
- **Settings and current state** — a few dozen typed values, no relations, written constantly.

## Decision

Room for the library. Proto DataStore for settings **and** for the live playback state.

The live state is deliberately not a Room row: it is written on every tempo nudge, and it
needs one writer and a guaranteed-consistent read, not a transaction.

Rules:

- `ON DELETE RESTRICT` on preset references, so deleting an in-use preset is blocked and the
  UI can name what uses it (DOMAIN.md §7).
- `fallbackToDestructiveMigration` is **forbidden** in release builds.
- Every migration ships with a test against a fixture database from the previous version.
- Mode-specific pattern payloads are JSON blobs in a column, not tables — they are loaded
  whole, never queried by cell, and normalising them would cost a join per row on list screens
  (DATA-FORMAT.md §2.1).

## Consequences

- Referential integrity is the database's job, so "I deleted a preset and my setlist broke"
  cannot happen.
- Typed settings with defaults in one schema; no stringly-typed `SharedPreferences` keys.
- Continuous persistence of live state removes the whole class of state-loss bugs.
- `allowBackup` with extraction rules means a phone upgrade does not lose a setlist, without
  waiting for cloud sync (`DP-5`). *Later:* `DP-5` was dropped, there is no account, ever
  (`NF-8`), so the backup is how the library survives a phone upgrade.
- Cost: migrations must be written and tested by hand. That is the price of never destroying
  a user's library, and it is worth paying.

## Alternatives considered

| Option | Rejected because |
|---|---|
| `SharedPreferences` for everything | No relations, no transactions, no types |
| JSON files on disk | Hand-rolled integrity, no atomicity, no queries |
| SQLDelight | Fine choice; Room's Android integration and auto-migrations win narrowly |
| Room for settings too | A transaction per tempo nudge, for no benefit |
