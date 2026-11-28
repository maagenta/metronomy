# ADR-0043 — A tempo change applies at the next click, at the new distance from the last click

- **Status:** Accepted; implemented in tickwave
- **Date:** 2026-11-28
- **Platform:** Common
- **Supersedes:** in [ENGINE.md §8](../ENGINE.md), the phase-preserving tempo change (the
  position within the bar kept as a fraction) for tempo and tempo %; in
  [ADR-0017](0017-rhythm-changes-at-next-click.md), "Tempo and tempo % keep the rule of ENGINE §8".
- **Resolves:** PROPERTIES C17.
- **Builds on:** ADR-0017 (the rhythm changes at the next click, computed from the last click that
  sounded) and [ADR-0022](0022-speed-trainer-split-app-engine.md) (the speed trainer's step changes
  the base tempo as a tempo change does).

## Context

ENGINE describes the engine, and the engine is tickwave. Two rules for a tempo change had been
written, and they give different clicks:

- **ENGINE §8**: the change applies at once and keeps the phase. The position within the bar is
  kept as a fraction, and the rest of the beat is played at the new tempo.
- **tickwave**: the change applies at the next click, which comes at the distance of the new tempo
  from the last click that sounded. This is what the owner asked for in PROPERTIES C1, and what
  tickwave does and tests.

ADR-0017 moved the rhythm to the next click and left the tempo with ENGINE §8. The owner asked for
the documents to follow tickwave.

## Decision

1. **A change of tempo or of tempo % applies at the next click.** That click comes at the distance
   of the new tempo from the last click that sounded. If that moment has already gone by, it sounds
   at once: never earlier than now, never twice.
2. **The clicks after it follow the new tempo**, from that click. The beat is not restarted, and
   the bars go on as they were counted.
3. **The scheduled step of the speed trainer** (`setTempoAt`, ADR-0022) changes the tempo the same
   way, at the first click of its beat.
4. **A change writes its mark** at the frame of that click (ENGINE §3), as before.

Example, at 60 BPM, a click every second, the tempo set to 120 BPM half a second after a click:

| Rule | The next click |
|---|---|
| This ADR (tickwave) | At once: half a second, the length of a beat at 120 BPM, has gone by |
| ENGINE §8 before it | 0.25 s later: half a beat was left, and at 120 BPM half a beat lasts 0.25 s |

Slowing down, 120 BPM to 60 BPM a quarter of a second after a click: the next click comes one
second after the last one, 0.75 s after the change.

## Consequences

- The beat after a change is a whole beat of the new tempo, measured from a click that really
  sounded, so a change can never point at a position that does not exist (as ADR-0017 says of the
  rhythm). Tempo and rhythm now follow one rule.
- Speeding up a lot late in a beat makes the next click sound at once: the gap before it is shorter
  than a beat of the old tempo and longer than one of the new. EN-4 holds: nothing stops, stutters
  or starts the bar again.
- Dragging the tempo slider sends many changes: each is worked out from the same last click, so
  the next click does not wander.
- Nothing changes in tickwave: it already does this, with its tests. The documents change: ENGINE
  §8, ADR-0017 (note), UI-SPEC §2.2 (tempo % buttons), REQUIREMENTS (decisions table), the ADR
  index; in tickwave, PROPERTIES (§3, C1, C17).

## Alternatives considered

| Option | Rejected because |
|---|---|
| Keep the phase (ENGINE §8 before this ADR) | Not what tickwave does or what the owner asked for (C1); one rule for tempo and another for rhythm |
| Change the tempo at the next beat | A tempo change could wait a whole beat, a second at 60 BPM |
| Change the tempo at the next bar | Up to a whole bar: four seconds at 60 BPM in 4/4 |
