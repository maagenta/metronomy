# ADR-0004 — One compiled bar schedule for every mode

- **Status:** Accepted
- **Date:** 2026-10-13

## Context

Three modes — standard, advanced rhythms, polyrhythms — differ in how the user edits them,
but all three ultimately mean "these sounds, at these positions in the bar".

The tempting implementation is a `when (mode)` inside the render loop. The original app shows
where that leads: its tempo-percentage buttons worked in standard mode but were broken in
advanced mode (6.0.8), and its count-in behaved differently per mode (6.2.0, 6.5.1). Both are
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

## Consequences

- Cross-cutting features — tempo %, count-in, timer, trainer, mute, export, visuals — are
  written once and work in every mode by construction. The 6.0.8 bug class cannot occur.
- Standard mode is provably a special case of advanced mode: a property test asserts that a
  standard pattern and its equivalent advanced grid compile to **identical** schedules. The
  advanced editor can therefore open any standard pattern without conversion.
- A new mode is a new compiler plus an editor. The engine does not change — which is also
  the cheapest possible route back to a drum mode, should it ever be wanted.
- Offline audio export (`SN-7`) renders a `BarSchedule` through the same path, so exports
  cannot diverge from what is heard.
- Cost: an extra compile step on every pattern change. It is microseconds, off the hot path,
  and it buys the absence of the render loop's biggest source of accidental complexity.

## Alternatives considered

| Option | Rejected because |
|---|---|
| Mode branch inside the render loop | Per-mode bugs in cross-cutting features; exactly what the original suffered |
| A polymorphic `Pattern.render()` | Virtual dispatch and allocation on the audio thread |
| Compiling the whole song ahead of time | Memory grows with bar count; a 100 000-bar section is legal (4.4.0) |
