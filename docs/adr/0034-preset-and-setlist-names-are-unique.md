# ADR-0034 — Preset and setlist names are unique

- **Status:** Accepted; not implemented
- **Date:** 2026-11-26
- **Platform:** Common
- **Resolves:** views.md N13
- **Builds on:** [ADR-0032](0032-custom-sound-saved-as-sets.md) (the names of My sets are unique,
  the same way), UI-SPEC §5 (Copy names the copy " (2)", " (3)"…).

## Context

Presets and setlists have ids, so two could share a name. But the name is all a row shows besides
the tempo: two "Ballad" rows in a setlist, or in the Live mode sheet, cannot be told apart on
stage. Copy already avoids it with " (2)". Still open were Save and the editors with a name that
is taken, a setlist saved with no items, and the copies an import adds.

## Decision

1. **A preset's name is unique among presets, and a setlist's among setlists**, trimmed and compared
   without case, as My sets are (ADR-0032). A preset and a setlist may share a name.
2. **A name that is empty or taken cannot be saved.** The field says why ("You already have a preset
   called Funk groove."), and Save is greyed out: in Save preset (1.11), the preset editor (4.3) and
   the setlist editor (4.4). Saving a preset under its own name, unchanged, is not a clash.
3. **A name the app makes up is never taken.** Save preset starts with "74 bpm, 4 beats per bar", and
   adds " (2)", " (3)"… when that is taken, as Copy does.
4. **An import never adds a taken name.** A preset or setlist of the file whose name is already in the
   library, under another id, gets the first free " (2)", " (3)"…: with Add copies, every copy; with
   Merge, one that replaces its own id keeps the file's name unless another one has it. The result
   (5.1.4) says how many were renamed.
5. **A setlist may be saved with no items.** It is listed, can be filled later, and Live mode shows its
   empty state (4.5.5).
6. **The app checks it, not the database**: SQLite's `NOCASE` folds only ASCII. The check and the write
   are one transaction.

## Consequences

- Every name in a list or a setlist points at one preset, so a row can be recognised by its name.
- Import may rename; it is said in the result, never silent.
- Documents changed with this ADR: UI-SPEC §5, DATA-FORMAT §2.2 and §4.5, TESTING §7, views.md (1.11,
  4.3, 4.4, 4.5.5, 5.1.3, N13), the mocks 1.11, 4.3, 4.4, 4.5.5 and 5.1.3, the Library mocks where two
  presets had the same name, and the ADR index.

## Alternatives considered

| Option | Rejected because |
|---|---|
| Allow the same name twice; the BPM tells them apart | Two presets can have the same tempo, and the Live mode rows are read at a glance |
| Rename on Save without asking ("Funk groove (2)") | The user typed a name and gets another one without noticing |
| A `UNIQUE` index with `COLLATE NOCASE` | Folds only ASCII: "Ñandú" and "ñandú" would both pass |
