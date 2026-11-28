# ADR-0044 — The engine plays the Pattern itself, and places each click from the last tempo change

- **Status:** Accepted; implemented in tickwave
- **Date:** 2026-11-28
- **Platform:** Common
- **Supersedes:** in [ADR-0004](0004-unified-bar-schedule.md), the compiled `BarSchedule` as what the
  engine plays (its aim, one structure for every mode and no mode in the engine, stands); in
  [DOMAIN.md §5](../DOMAIN.md), the compilation of a pattern into `ClickEvent`s and its invariants;
  in [ENGINE.md §4](../ENGINE.md), the position of a click from the start of its bar and the
  remainder carried from bar to bar (§4.2 to §4.4).
- **Resolves:** PROPERTIES C13.
- **Builds on:** [ADR-0003](0003-integer-tick-grid.md) (720 720 ticks per beat),
  [ADR-0017](0017-rhythm-changes-at-next-click.md) and
  [ADR-0043](0043-tempo-changes-at-next-click-from-last-click.md) (rhythm and tempo change at the
  next click), [ADR-0019](0019-flexible-beat-cells.md) (one pattern for both editors) and
  [ADR-0020](0020-live-mode-switches-presets-in-one-run.md) (the settings reach the audio thread as
  one plain copy).

## Context

ADR-0004 and DOMAIN §5 said the engine plays a `BarSchedule`: every pattern compiled, off the audio
thread, into a sorted list of click events for one bar. ENGINE §4 placed each event from the start
of its bar and moved from bar to bar carrying a remainder.

tickwave does neither. It reads the `Pattern` and works out the next click from the last one, and
it places every click from the last change of tempo. It works and it is tested. The owner asked for
the documents to describe tickwave.

## Decision

1. **The engine plays the `Pattern`.** Both editors write the same `Pattern` (ADR-0019): 1 to 16
   beats, each of 1 to 16 cells, each cell 0 to 3 of the three sounds. The engine knows nothing of
   modes, as ADR-0004 wanted; the one structure every mode becomes is the `Pattern` itself. There
   is no compile step and no `BarSchedule`.
2. **The `Pattern` is a plain value of fixed size**, with nothing on the heap. A setter copies it
   whole to the audio thread with the other settings (ADR-0020), so there is nothing to build and
   nothing to free there. Reading its text (`Pattern::parse`) allocates, and happens off the audio
   thread.
3. **The next click is found from the last one.** Cell `s` of the `k` cells of beat `b` is at tick
   `b × 720 720 + s × 720 720 / k`, a whole number for every `k` from 1 to 16 (ADR-0003). The next
   click is the first cell after the last click scheduled: at most one beat away. A silent cell is
   a click that plays nothing.
4. **Each click is placed from an anchor**: the frame and tick where the tempo in force began, at
   the start of a run or preset, or at the click where a tempo change applied (ADR-0043).

   ```
   frame(click) = anchorFrame + ticksToFrames(tick − anchorTick, microBpm, sampleRate)
   ticksToFrames(t, m, r) = ⌊ t × 60 × r × 10⁶ / (720 720 × m) ⌋
   ```

   `ticksToFrames` is exact and rounded down. It splits `t` into whole beats and a rest so that no
   step overflows a 64-bit integer, up to 192 kHz and more than ten billion beats.
5. **Nothing is carried from bar to bar.** Each click is worked out from the anchor, not from the
   click before it, so its error is under one frame and does not build up, however long the run.
   A tempo change moves the anchor to a frame, a whole number, so nothing builds up across changes
   either.

Example: at 137 BPM and 48 kHz a beat is 21 021.897… frames. Beat 1 000 000 lands on frame
⌊1 000 000 × 21 021.897…⌋ = 21 021 897 810, the same frame the exact fraction gives, because it is
worked out from the anchor in one step and not by adding up a million beats.

## Consequences

- ENGINE §4 describes this arithmetic, DOMAIN §5 describes how a pattern becomes clicks, and
  TESTING §2.1 to §2.3 test it on the clicks the engine plays: tickwave's `tests/TimingTest.cpp`
  checks `ticksToFrames` against the exact fraction for every cell of bars of 1 to 16 beats with 1
  to 16 cells, at tempos from 1 to 900 BPM and at 44.1 to 192 kHz; the extremes; 300 random
  patterns, every click on its exact frame; the anchor after a tempo change; and 30 minutes at 1,
  60, 300 and 900 BPM with no drift (`NF-1`).
- A change of rhythm or tempo at the next click is simple: the engine reads the new `Pattern`, or
  takes a new anchor, at that click. With a compiled bar it would have to rebuild it.
- Cross-cutting features (tempo %, count-in, timer, tempo trainer, Mute bars/beats, presets,
  marks) are written once, on the `Pattern`, and work for both editors.
- Offline export (`SN-7`), when it comes, renders through the same `render()`.
- The cost is a walk through the cells of at most one beat for each click: a few comparisons.
- 192 kHz is the ceiling of `ticksToFrames`: above it the rest of a beat could overflow. A
  `SoundSet` asks for 192 000 Hz at most (ADR-0028).

## Alternatives considered

| Option | Rejected because |
|---|---|
| A compiled `BarSchedule` (ADR-0004, DOMAIN §5) | A second structure to build, publish and free for every change, for what the `Pattern` already says; tickwave does not need it |
| Each click from the start of its bar, with the remainder carried from bar to bar (ENGINE §4.3) | Exact too, but it has to restart at every tempo change and every change of bar length; from the anchor there is one rule |
| Each click from the click before it | Adds up the rounding of every click: drift |
