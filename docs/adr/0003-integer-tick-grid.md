# ADR-0003 — Integer tick grid at 720 720 ticks per beat

- **Status:** Accepted
- **Date:** 2026-10-13
- **Platform:** Common

## Context

Musical positions need a representation. Candidates: seconds (`Double`), fractions of a beat
(`Double`), rationals, or integer ticks.

Floating point fails immediately: one third of a beat is not representable, so a triplet
drifts against a duplet, and `5 * (1.0/5.0) != 1.0`. Equality comparisons on positions —
which the scheduler needs — become threshold comparisons, and polyrhythms accumulate error
exactly where it is most audible.

The app supports subdivisions 1–16 and polyrhythm divisions 1–16.

## Decision

```kotlin
const val TICKS_PER_BEAT = 720_720   // = lcm(1, 2, 3, ..., 16)
```

All musical positions are `Int` ticks. 720 720 is the least common multiple of 1 through 16,
so **every** supported subdivision divides a beat exactly, with zero remainder.

A bar is `720_720 × beatsPerBar` ticks, at most 11 531 520 — comfortably inside `Int`.
Polyrhythms divide the bar by `n ≤ 16`, which is also exact for any `beatsPerBar`, because
720 720 is divisible by every such `n`.

## Consequences

- Positions compare with `==`. No epsilons anywhere in the scheduler.
- A 5-tuplet against a 7-tuplet is exact, not approximately exact.
- Tempo never enters the grid. Musical position (ticks) and physical time (frames) are
  separate types converted in exactly one function, `tickToFrame` (ENGINE.md §4.2).
- The conversion reduces by `gcd(720 720, 60 000 000) = 240` before multiplying, which is
  what keeps it inside `Long` with 16× headroom. That reduction is not cosmetic and is
  pinned by a test.
- **17-tuplets and beyond are not representable.** That matches the documented 1–16 limit.
  Raising the limit means raising the constant: `lcm(1..32)` is 144 403 552 893 600, which
  does not fit in `Int`, so going past 16 would be a format change, not a tweak.

## Alternatives considered

| Option | Rejected because |
|---|---|
| `Double` beats or seconds | Triplets are not representable; equality becomes thresholds |
| Rational type (`num`/`den`) | Correct but allocates and normalises; unusable on the audio thread |
| 960 PPQN (MIDI convention) | Does not divide by 7, 11, 13 — breaks exactly the odd tuplets this app advertises |
| Sample positions as the native unit | Sample rate varies by device; patterns would not be portable between devices or files |
