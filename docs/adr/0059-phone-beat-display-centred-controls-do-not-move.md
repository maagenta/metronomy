# ADR-0059 — On a phone, the beat display is centred under the full-screen button, and the tempo and the controls do not move

- **Status:** Accepted; not implemented (the views draw it)
- **Date:** 2026-12-04
- **Platform:** Common
- **Amends:** [ADR-0058](0058-long-bar-editor-one-line-mini-grid-blocks.md): the mini-grid is 136 px
  high at most with the counters, and the point it left open about the full-screen button is settled
- **Amended:** 2026-12-05, item 5: on a screen too short the controls shrink too, in steps, down to
  44 dp targets ([ADR-0061](0061-short-phone-screens-shrink-in-steps-down-to-44.md)); and
  items 3 and 4: the animation's line sits just above the numbers; 2026-12-11, items 2 and 4 by
  [ADR-0070](0070-air-above-the-bottom-bar-same-in-both-tabs.md): the tempo and the controls go up
  by the same spare air in both tabs, at most 24 dp, left above the bottom bar, and the mini-grid
  keeps 12 px of air from the button and the numbers

## Context

On the phone's Metronome and Pattern tabs the whole column, the beat display and everything under
it, was centred as one. So its height moved the rest:

- The tempo was at a different height with 4 lights, 16 lights or the counters: its top went from
  176 to 256 px across the views.
- A mini-grid of two blocks or more went up into the full-screen button's line, and its corner was
  under the button's touch target
  ([ADR-0058](0058-long-bar-editor-one-line-mini-grid-blocks.md) left it open).

The web draws these tabs differently, with the display on a stage and the controls in a bar, and
does not have either problem.

## Decision

1. **The full-screen button stays** 12 px from the top and the right.
2. **The counters, the lights or the mini-grid, and the animation share one display area** above
   the tempo. The tempo and the controls under it are at the same place whatever it holds, in both
   tabs.
3. **Without counters, what the area holds is centred** between the drawing of the button and the
   tempo's numbers: the same room above as below, as the eye sees it, not as their boxes measure.
4. **With counters, they take the button's line**, and the rest is centred between them and the
   numbers. The mini-grid is then **136 px high at most**; 150 px without.

   *Since 2026-12-05, with the animation its line sits just above the numbers, and the lights are
   centred in what is left over it: with one row of lights the line was far from the tempo.*
5. **On a shorter phone**, or with a larger display size:
   - the controls keep their size, and their place at the foot;
   - the display area is what shrinks;
   - the mini-grid's rows get lower;
   - the lights keep their size, as they are tapped, and only their rows come closer.

   *Since 2026-12-05, when that is not enough the controls shrink too, in steps
   ([ADR-0061](0061-short-phone-screens-shrink-in-steps-down-to-44.md)).*
6. **Nothing changes** with the controls hidden (view 1.5), in full screen, in the rhythm editor,
   in Live mode or on the web.

## Consequences

- With little in the area, it sits lower than before: 4 lights, or a mini-grid of one block, are
  30 px lower.
- On the mockups' 390 × 844 the area is 221 px high, and the tallest mini-grid starts where the
  button's touch target ends.
- The snackbar, 92 px above the foot, now covers the action row (Save, Reset, Volume) while it
  shows, in every state; before, only when the display was tall. Left open. *Settled on
  2026-12-05: the snackbar is centred on the bottom bar, over its tabs, on every screen that has
  one, and the tabs cannot be tapped while it shows. So that it never leaves the bar, and keeps
  its room inside, it has two lines at most, 68 px: a name of up to 120 characters that does not
  fit is cut with …, and what happened stays. With a sheet open, as after Restore mixer, it is
  in the same place, over the foot of the sheet (not drawn).*
- On a shorter phone, 16 lights with the counters and the animation may not fit even with their
  rows closer. What gives way then is left open, to be seen on a device. *Settled on 2026-12-05 by
  [ADR-0061](0061-short-phone-screens-shrink-in-steps-down-to-44.md).*
- The mockups draw no status bar: on a real phone there is less room than they show.
- In the mockups the rule is one component, the display area (0.2.7), and two views are new: 2.5,
  a long bar, and 2.5.1, the same with the counters.
- Documents changed with this ADR: UI-SPEC §2.2, views.md, REQUIREMENTS (the decisions table),
  ADR-0058 and the ADR index.

## Alternatives considered

| Option | Rejected because |
|---|---|
| The whole column centred, as before | The tempo moves with the display, and a tall grid reaches the button |
| Only the mini-grid moved down | The tempo would still move between the tabs and with the bar |
| The lights and the animation's line moved down together (2026-12-05) | A wide empty band over the lights, most on a short screen |
| Centred between the button's touch target and the numbers | The display looks nearer the numbers than the button |
| Centred from the top margin of the screen | The room seen above and below differs |
