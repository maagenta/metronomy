# ADR-0070 — The air above the bottom bar is the same in Metronome and Pattern, and the mini-grid keeps 12 px from the tempo

- **Status:** Accepted; implemented on Android and in the views on 2026-12-11
- **Date:** 2026-12-11
- **Platform:** Android (phone), and the views
- **Amends:** [ADR-0059](0059-phone-beat-display-centred-controls-do-not-move.md), items 2 and 4:
  the tempo and the controls go up into spare air above the bottom bar, the same in both tabs; the
  mini-grid's 150 px (136 with the counters) is a cap, and the grid also keeps 12 px of air

## Context

On 2026-12-10 Android started lifting the tempo and the controls by the air under the beat display
beyond 20 dp, at most 24 dp, so that air sits between the action row and the bottom bar. The air
was counted for the tallest thing each tab can show: two rows of lights in Metronome, the mini-grid
at 150 dp in Pattern. So on a OnePlus (display area 178 dp) Metronome went up 24 dp and Pattern
6 dp: switching tabs, the tempo and everything under it jumped 18 dp. That broke ADR-0059 item 2.

It also counted only the room the lights had, without the counters' row or the animation's track.
The animation shows in Metronome only, and hides above a tempo, so with it on the tabs differed
again, and the controls moved when the tempo crossed that limit.

The owner compared both fixes on the phone, on a page with screenshots: counting the mini-grid in
both tabs (no air left on that phone) or the lights in both (the air kept, the grid smaller).

## Decision

1. **One lift for both tabs.** The tempo and the controls go up by the air two rows of lights
   would leave under them beyond 20 dp, at most 24 dp, and that air goes above the bottom bar. The
   room is the display area less the counters' row and the animation's track, when Preferences turn
   them on, in both tabs and at any tempo. So the lift changes only with the screen and those
   Preferences, never with the tab, the beats, the pattern or the tempo.
2. **The animation's track goes up with the tempo**, its line still just above the numbers.
3. **Nothing changes height with Play.** The slot of the stats row (or the tempo % buttons while
   playing) and the cell of Timer (or the count-in, or Pause with what is left of the timer) are as
   high as the tallest that takes turns there. Before, Play made the controls 8 dp taller, so the
   display area shrank, the lights and the tempo went up and the action row went down, and back at
   Stop (ADR-0061 already asked that nothing move with playing).
4. **A tab opens with its lift.** The room is kept from the last measure, so switching tabs does
   not draw one frame without the lift and then jump.
5. **The mini-grid keeps 12 px of air** under the full-screen button's drawing (or the counters) and
   over the tempo's numbers. It is no higher than that room less 24 px, nor than 150 px (136 with
   the counters); its rows get lower to fit, as on a short screen (ADR-0058).
6. **The views:** at 390 × 844 the room is 156 px (130 with the counters), so the grids are as
   before; there 58 px are left above the bottom bar, more than 24. A short screen (0.2.8) gives
   its grid the same 12 px of air.

## Consequences

- On the OnePlus both tabs are lifted the same, about 22 dp: a little less than the 24 dp Metronome
  had, as the Timer cell now keeps Pause's height.
- There a mini-grid of two blocks (8 beats × 5 clicks) is about 106 dp instead of 108, and one of
  three blocks or more (16 beats × 5 clicks) has clearly lower rows.
- With the animation or the counters on, a phone like that has less spare air, so the lift is
  smaller, but the same in both tabs.
- On a short screen in the views, the tallest grid was 8 px from the tempo's numbers, and 6 px under
  the counters; it is now at least 12 px from each.
- Documents changed with this ADR: UI-SPEC §2.2, views.md (0.2.4, 0.2.7, 0.2.8), the 0.2.7 and
  0.2.8 scripts, ADR-0059 and the ADR index.

## Alternatives considered

| Option | Rejected because |
|---|---|
| Count the mini-grid at 150 dp in both tabs | On a phone like the OnePlus there is no air left above the bottom bar (6 dp) |
| Keep counting each tab's own tallest content | The tempo jumps 18 dp between the tabs |
| Count only the room the lights have now | The lift changes with the counters, and with the animation, which shows in Metronome only and hides above a tempo |
