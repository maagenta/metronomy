# ADR-0017 — Rhythm changes apply at the next click

- **Status:** Accepted
- **Date:** 2026-11-05
- **Platform:** Common
- **Supersedes:** the "next bar" rule of [ENGINE.md §8](../ENGINE.md) for `beatsPerBar`, `clicksPerBeat`,
  pattern, mode, and accent or mute of a beat.
- **Amended by:** [ADR-0043](0043-tempo-changes-at-next-click-from-last-click.md): tempo and tempo %
  also change at the next click, at the new distance from the last click.

## Context

ENGINE §8 applied a change to the rhythm at the next bar, to avoid truncated bars and to keep accents
aligned. Tempo and tempo % already change at once, keeping the phase. EN-4 asks that live changes take
effect "without stopping, stuttering or losing phase".

A next-bar rule can delay a change by a whole bar. At 60 BPM with four beats, the wait is four seconds.

## Decision

A change to the rhythm takes effect at the next click that has not sounded yet. This covers meter,
subdivisions, pattern, accents and mute of a beat, and mode. Tempo and tempo % keep the rule of ENGINE §8.
*Superseded by [ADR-0043](0043-tempo-changes-at-next-click-from-last-click.md):* tempo and tempo %
change at the next click too, at the distance of the new tempo from the last click that sounded.

- The next click is computed from the last click that sounded, under the new rhythm. So a change never
  leaves the scheduler on a position that the new rhythm does not have.
- The bars of the new rhythm are counted from the bar that is sounding when the change takes effect.
  The bars do not restart at the change point. Example: a 7-beat bar changed to 3 beats at beat 5 gives
  the bars 0–2, 3–5 and 6–8. Beat 5 is the third beat of its bar, and the next accent is at beat 6.

## Consequences

- A change can shorten or split the bar that is sounding. This is the price of an immediate change, and
  it is audible only when the new rhythm differs from the old one.
- The accent of the new rhythm falls on the first beat of each full bar from the change on. It is not
  guaranteed on the beat where the change happens.
- Changing clicks per beat while playing cannot leave the metronome stuck (the risk ENGINE §8 described
  for the next-bar rule), because the next click is always computed from a click that really sounded.
  tickwave covers this with tests for the cases above.
- ENGINE §8 is updated to point to this ADR.

## Alternatives considered

| Option | Rejected because |
|---|---|
| Next bar (ENGINE §8 before this ADR) | Delays a change by up to a whole bar; the owner asked for the next click |
| Next beat | Cannot change a subdivided beat part way through, so a pattern could sound half-applied for a beat |
