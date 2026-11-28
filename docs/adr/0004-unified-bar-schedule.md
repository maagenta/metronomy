# ADR-0004 — One compiled bar schedule for every mode

- **Status:** Accepted
- **Date:** 2026-10-13
- **Platform:** Common
- **Amended:** 2026-11-02 — two modes, not three: a polyrhythm is written into the advanced grid, not a mode. The decision itself is unchanged.
- **Amended:** 2026-11-05 — standard and advanced share one pattern type; beats may have different numbers of cells ([ADR-0019](0019-flexible-beat-cells.md)). The decision itself is unchanged; the `toAdvanced()` conversion mentioned below is no longer needed.
- **Amended by:** [ADR-0044](0044-engine-plays-the-pattern-from-the-last-tempo-change.md): the engine plays the `Pattern` itself, with no
  compiled `BarSchedule`. The aim of this ADR stands: one structure for every mode, and no mode in
  the engine; that structure is the `Pattern`.

## Context

Two modes — standard and advanced rhythms — differ in how the user edits them, but both
ultimately mean "these sounds, at these positions in the bar". A polyrhythm is not a third
mode: a generator writes it into the advanced grid (DOMAIN.md §5.3).

The tempting implementation is a `when (mode)` inside the render loop. Such apps show
where that leads: tempo-percentage buttons work in standard mode but break in
advanced mode, and its count-in behaved differently per mode. Both are
symptoms of per-mode playback paths.

## Decision

Every mode compiles to the same structure before playback:

```kotlin
class BarSchedule(
    val beatsPerBar: Int,
    val lengthTicks: Int,
    val events: Array<ClickEvent>,   // sorted by tick
)
```

The engine understands `BarSchedule` and nothing else. It has no knowledge of modes at all.
Compilation happens off the audio thread, once per change (DOMAIN.md §5).

*Superseded by [ADR-0044](0044-engine-plays-the-pattern-from-the-last-tempo-change.md):* there is no `BarSchedule`. Both editors write the same
`Pattern` (ADR-0019), and the engine plays it as it is, still with no knowledge of modes.

## Consequences

- Cross-cutting features — tempo %, count-in, timer, tempo trainer, mute, export, visuals — are
  written once and work in every mode by construction. This bug class cannot occur.
- Standard mode is provably a special case of advanced mode: a property test asserts that a
  standard pattern and its equivalent advanced grid compile to **identical** schedules. The
  advanced editor can therefore open any standard pattern, converted to a grid by `toAdvanced()`
  (DOMAIN.md §5.2), and get the same schedule.
- A new mode is a new compiler plus an editor. The engine does not change — which is also
  the cheapest possible route back to a drum mode, should it ever be wanted.
- The polyrhythm generator writes into the advanced grid (DOMAIN.md §5.3), so it needs no compiler
  of its own: its output compiles like any other grid.
- Offline audio export (`SN-7`) renders a `BarSchedule` through the same path, so exports
  cannot diverge from what is heard.
- Cost: an extra compile step on every pattern change. It is microseconds, off the hot path,
  and it buys the absence of the render loop's biggest source of accidental complexity.

## Alternatives considered

| Option | Rejected because |
|---|---|
| Mode branch inside the render loop | Per-mode bugs in cross-cutting features; exactly the failure mode described above |
| A polymorphic `Pattern.render()` | Virtual dispatch and allocation on the audio thread |
