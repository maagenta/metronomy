# ADR-0002 — Sample-domain scheduling, not wall-clock timers

- **Status:** Accepted
- **Date:** 2026-10-13
- **Platform:** Common
- **Amended:** 2026-11-13 — the output is Oboe with a data callback ([ADR-0024](0024-android-output-oboe-callback.md)): R2 says the render loop never blocks, and the audio clock is read from the stream's timestamp. The decision itself is unchanged.

## Context

The obvious way to build a metronome is a repeating timer: every `60000/bpm` milliseconds,
play a click. Every variant of this is wrong.

- `Handler.postDelayed`, `Timer`, coroutine `delay`, `ScheduledExecutorService`: all have
  millisecond granularity and scheduler jitter of tens of milliseconds under load.
- Rescheduling relative to "now" after each tick accumulates every one of those errors.
- Even rescheduling against an absolute start time only fixes accumulation, not jitter: each
  click is still early or late by whatever the scheduler happened to do.
- At 300 BPM the beat period is 200 ms. A 30 ms jitter is 15 % of a beat — grossly audible.

Earlier metronome apps shipped a fix for "rounding errors in metronome timing that caused
bpm to be slightly out". That is this class of bug, found by users.

## Decision

There is no timer anywhere in the audio path.

The engine continuously renders a PCM stream. For each click it computes an absolute **frame
index** in that stream and writes the click's samples starting at that index. Beat positions
are derived from a musical index with integer arithmetic (ENGINE.md §4), never by adding a
duration to a previous position and never in floating point.

Two rules follow, and they are the load-bearing constraints of the whole codebase:

> **R1.** Positions are computed from an index, in integers. Never accumulated, never
> wall-clock, never `Float`/`Double`.
>
> **R2.** The render loop allocates nothing, locks nothing, and never blocks: it runs inside the
> output's callback.

## Consequences

- Beat spacing is exact by construction. It cannot drift, because there is nothing to drift:
  each position is computed independently from its own index.
- CPU load, GC and scheduling delays can cause an **underrun** (a dropout) but can never move
  a beat. These are very different failure modes, and only one of them is a timing bug.
- Tempo changes are a change of rate, applied at a defined point (ENGINE.md §8), not a
  rescheduling problem.
- Visual animation cannot use its own timer either, or it would drift against the audio. It
  reads the audio clock from the output stream's timestamp (ENGINE.md §7).
- Timer, count-in and speed trainer are all driven from frame counts, which is what makes
  "stop after 32 bars" and "step up every 7 seconds" exact and mutually consistent.

## Alternatives considered

| Option | Rejected because |
|---|---|
| `postDelayed` / coroutine timers | Jitter and accumulation; the central thing this ADR forbids |
| Absolute-time rescheduling with `nanoTime` | Fixes accumulation, not jitter; still ±10–30 ms per click |
| Pre-rendering a whole loop as one buffer | Cannot change tempo without a seam; memory grows with bar length; breaks the speed trainer |
| Hardware/`AlarmManager` timers | Coarser still, and power-managed |
