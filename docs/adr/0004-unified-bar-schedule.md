# ADR-0004 — One compiled bar schedule for every mode

- **Status:** Accepted
- **Date:** 2026-10-13

## Context

Three modes — standard, advanced rhythms, polyrhythms — differ in how the user edits them,
but all three ultimately mean "these sounds, at these positions in the bar".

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

## Consequences

- Cross-cutting features — tempo %, count-in, timer, trainer, mute, export, visuals — are
  written once and work in every mode by construction. This bug class cannot occur.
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
| Mode branch inside the render loop | Per-mode bugs in cross-cutting features; exactly the failure mode described above |
| A polymorphic `Pattern.render()` | Virtual dispatch and allocation on the audio thread |
