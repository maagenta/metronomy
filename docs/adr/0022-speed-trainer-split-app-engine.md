# ADR-0022 — The speed trainer is split: the app plans the steps, the engine places them on the beat

- **Status:** Accepted; implemented in tickwave (2026-11-28)
- **Date:** 2026-11-12
- **Platform:** Common
- **Supersedes:** in [ENGINE.md](../ENGINE.md), the speed trainer as a whole inside the engine (§2,
  table "Changes what sounds"; §9, *Speed trainer* and the `UP_THEN_DOWN` line); in
  [ADR-0021](0021-sound-only-engine.md), "the speed trainer" in the tickwave column of its table,
  which now covers only the scheduled step.
- **Builds on:** [ADR-0002](0002-sample-domain-scheduling.md) (no timer anywhere),
  [ADR-0017](0017-rhythm-changes-at-next-click.md) (bars are counted from the bar that is sounding)
  and [ADR-0021](0021-sound-only-engine.md) (marks).

## Context

ENGINE §9 puts the whole speed trainer in the engine: the maximum, the step, the trigger, the shape,
evaluated at every beat. That keeps each step on the beat, but the engine then moves the tempo by
itself and the app no longer knows the tempo that is sounding. Three cases had no answer:

- the user switches the trainer off while it plays: which tempo stays, and how does the app learn it;
- the user changes the tempo by hand while it plays: does the trainer go on, and from where;
- the maximum depends on `maximumTempoOn` and on the Max BPM preference, both app settings that the
  engine would have to receive.

Moving the trainer whole to the app, calling `setTempo()` at each step, gives the app the tempo back
but loses the beat: `setTempo()` applies at the next click, and the app cannot choose which click.
Its thread wakes late by a few milliseconds, and by more with the screen off
([ADR-0008](0008-foreground-service-playback.md)). At 300 BPM in sixteenths, with 12.5 ms between
clicks, a step would often land on the wrong one.

## Decision

1. **The app decides which tempo sounds and when.** It owns the maximum (`maximumTempoOn`,
   `maximumBpm`), the step (`stepBpm`), the trigger (every N bars or N seconds), the shape (`UP`,
   `DOWN`, `UP_THEN_DOWN`) and the switch. Defaults: step 5 BPM, maximum 135 BPM with
   `maximumTempoOn` off, every 4 bars, `UP`. The trigger keeps a number per unit: 1–99 bars
   (default 4) and 1–600 seconds (default 30).

2. **The engine places each step on the exact beat.** It offers one scheduled step:
   `setTempoAt(tempo, beat)`, a base tempo that starts at the first click of an absolute beat counted
   from bar 1 (`tick ÷ TICKS_PER_BEAT`, as in the marks). `cancelTempoAt()` clears it.
   - There is only one pending step; a new `setTempoAt` replaces it.
   - The step changes the base tempo, as `setTempo()` does; the tempo percentage still applies.
   - When it applies, the engine writes a mark with the new tempo.
   - A `setTempo()` by hand does not clear the pending step. If both land on the same click, the
     user's wins and the step is dropped.
   - The pending step survives a pause; `play()` and `stop()` clear it.

3. **The app keeps one step ahead.** It starts from the current tempo and schedules the next step;
   when the mark of that step arrives, it schedules the following one.
   - *Every N bars:* the first beat of the bar N bars after the last step.
   - *Every N seconds:* the app works out the beat at which N played seconds are reached, from
     `playedFrames` and the tempo in the marks. The engine has no seconds mode. Since a step lands
     on a beat, it never comes more often than once per beat: with fewer seconds than a beat
     lasts, the trainer steps at every beat.
   - *The user changes the tempo:* the step stays at the same beat, with the new tempo as its base.
     The app calls `setTempoAt` again with the same beat. In seconds mode the moment stays and the
     beat is recalculated, since beats now last differently.
   - *The user changes the rhythm:* if the step no longer falls on a first beat, the app counts the N
     bars from the last step with the new length; if that beat has passed, it uses the first beat of
     the next bar.
   - *At the maximum:* `UP` stops rising; `UP_THEN_DOWN` turns and goes down to the starting tempo;
     `DOWN` stops at the minimum.
   - *Switched off:* `cancelTempoAt()`, and the tempo stays where it is. The app takes it from the
     latest mark as the session tempo.

Example, +5 BPM every 2 bars of 4 beats:

```
beat    0        8        16       24   25       32       40
tempo   100 ──── 105 ──── 110 ──── 115 ─ 130 ──── 135 ──── 140
                                         ↑        ↑
                              the user sets 130    the step stays at beat 32: 130 + 5
```

4. **Mute bars/beats stays whole in the engine.** Silencing a bar has to be decided before its first
   click, which only the part that places the clicks can do.

## Consequences

- The app always knows the tempo that is sounding, since it set it or scheduled it.
- Each step lands on its beat however late the app's thread wakes, as long as it is scheduled at
  least one beat ahead.
- The engine stays small: one pending step, checked at each beat, through the same tempo change as
  `setTempo()`.
- Tests split: the engine tests that a step lands on its beat and writes its mark (TESTING §2.4); the
  app tests how steps are planned (bars, seconds, shape, maximum, a change of tempo or rhythm).
- `maximumBpm` and `stepBpm` leave the engine's open values (PROPERTIES-1, C8) and become app
  settings.
- Brought in line on 2026-11-12: ENGINE §2, §3, §8 and §9; ADR-0021 (status, decision 1 and its
  table); DOMAIN §6; DATA-FORMAT §4.2 and §4.5; TESTING §2.4; UI-SPEC §4.2; the tempo trainer
  view (3.1).
- Implemented in tickwave on 2026-11-28: `setTempoAt()` and `cancelTempoAt()`, with their tests
  (`tickwave/tests/TempoStepTest.cpp`). The app's part, the planning of the steps, comes with the
  app.

## Alternatives considered

- **The whole trainer in the engine (ENGINE §9).** Exact, but the engine moves the tempo behind the
  app's back, and switching off or a change by hand need the app to read the tempo back from the
  marks and reconcile it.
- **The whole trainer in the app, with `setTempo()`.** The app owns the tempo, but cannot choose the
  click a step lands on, and the trainer stalls or jumps when the app's thread is delayed.
- **`setTempoAt` with a frame instead of a beat.** Would let the engine run the seconds trigger, but
  adds a second kind of scheduling; the app can turn seconds into a beat itself.
