# ADR-0019 — One pattern format: beats with flexible cells

- **Status:** Accepted
- **Date:** 2026-11-05
- **Platform:** Common
- **Supersedes:** the rectangular-grid rule of [DOMAIN.md §3 and §5.2](../DOMAIN.md) (one `clicksPerBeat` for
  the whole bar), and the rule of [DATA-FORMAT.md §4.5](../DATA-FORMAT.md) that a beat's `slots[]` must have
  `clicksPerBeat` entries.

## Context

DOMAIN defined two pattern types: `Pattern.Standard`, with one `clicksPerBeat` for the whole bar, and
`Pattern.Advanced`, a rectangular grid of `beatsPerBar × clicksPerBeat` cells. The engine never needed the
difference ([ADR-0004](0004-unified-bar-schedule.md)), and the standard metronome and the grid are made of
the same parts.

The owner decided that the structure should not be limited by the engine. Every beat may have its own number
of clicks, and any click may play any sounds, in any position, with no restriction. Limits are a matter of the
app's interface, not of the format.

## Decision

- A pattern is a list of beats, from 1 to 16. A beat is either one click, or a sublist of 1 to 16 clicks that
  split the beat equally. Each click plays any set of the three sounds (accent, beat, subdivision), several at
  once, or none (silence).
- The standard pattern and the advanced grid are this same type. There is no conversion step.
- The main screen's Clicks/beat is one value. It sets every beat to the same number of clicks, and that is how
  the array is built. The advanced grid lets each beat have its own number.
- A change to a beat's number of clicks, or to the sounds of its clicks, takes effect at the next click
  ([ADR-0017](0017-rhythm-changes-at-next-click.md)). The next click is recalculated from the last click that
  sounded.
- The engine already works this way: tickwave's `Pattern` stores a number of clicks and their sounds for each
  beat.

## Consequences

- DOMAIN §3 (types and limits), §5.1, §5.2 and §6 change. `toAdvanced()` is no longer needed.
- DATA-FORMAT §2 drops the `clicks_per_beat` column; §4.2 (example) and §4.5 (validation) change. There is no
  released schema yet, so no migration is needed.
- TESTING §2.3 and §7 change: the tests cover beats with different numbers of clicks.
- The polyrhythm generator still writes a uniform grid (DOMAIN §5.3). That is a special case, not a restriction.
- **Decided on 2026-11-05:**
  1. When a beat gains clicks, the new clicks play the subdivision sound (C), on the main control and in the
     grid. UI-SPEC §4.1 is updated to say so.
  2. Muting a beat (ME-5) silences all its clicks, subdivisions included.

## Alternatives considered

| Option | Rejected because |
|---|---|
| Rectangular grid with one `clicksPerBeat` (DOMAIN before this ADR) | Forces every beat to have the same number of clicks. The owner asked for a free choice per beat |
| Separate types for the standard pattern and the grid (DOMAIN before this ADR) | The same structure serves both, so the second type adds conversions and nothing else |
