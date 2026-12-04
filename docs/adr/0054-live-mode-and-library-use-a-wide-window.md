# ADR-0054 — Live mode and Library use a wide window: the setlist beside the stage, the chosen setlist beside the list

- **Status:** Accepted; not implemented (the web views of `UI/views/web-tablet/` show it)
- **Date:** 2026-12-01
- **Platform:** Web, and the tablet apps later (Android, iOS)
- **Builds on:** [ADR-0042](0042-tablets-use-the-web-app-native-apps-for-phones.md) (the tablet
  apps draw the web's views) and 0.9.3 Responsive
  ([views/responsive/](../UI/views/responsive/README.md)).

## Context

On a wide window Live mode and Library were the phone's screens with room around them: Live mode
kept the setlist in a window opened by a button, and Library's Setlists tab was a column 880 px
wide in the middle. A musician with a tablet on a stand, or a computer, could see the stage or the
setlist, not both. Tested on a 7" tablet (600 px on its short side) and on the larger tablets,
upright and on their side.

## Decision

1. **Live mode, the setlist as a panel.** The pause between items and every item, the current one
   highlighted, as in the Setlist sheet (4.5.6).
   - Landscape, 1000 px (dp) wide or more: at the right of the stage, 28 % of the width, from 300
     to 420 px.
   - Upright: under the stage, a third of the height at most; a longer setlist scrolls, and the
     panel keeps the current item in view.
   - Landscape and narrower than 1000 (a 7" tablet on its side, 1024 px, is above it): no panel;
     the Setlist button opens the window, as before.
   - With the panel shown, the Setlist button is not. The stage and the keys fit the room left.
2. **Library, the Setlists tab, two panes** from 720 px wide: the list at the left, a third of the
   width, 320 to 480 px; at the right the chosen setlist, with its name, number of items and
   pause, Edit, Start live and its items. A tap on a row chooses it; Start live opens Live mode.
   Narrower than 720, the list alone and a tap opens Live mode, as on a phone. The Presets tab is
   not split.
3. **The same breakpoints in the tablet apps**, in dp: dp and CSS px are the same size, so
   Compose and SwiftUI use 1000 and 720 as the web does.

## Consequences

- Views changed (web-tablet only): 4.2, 4.2.1, 4.5, 4.5.3, 4.5.6, 4.5.6.1, 4.5.7 and 4.5.8; the
  rules are in 0.9.3 Responsive. Mobile's views do not change.
- On a wide window a tap on a setlist no longer starts Live mode at once: one more click, Start
  live, in exchange for seeing what is in it first.
- UI-SPEC §2.4, §5 and §6, views.md 4.2, 4.5 and 4.5.6, and the responsive tables say it.

## Open points

1. The third of the height for a long setlist (a panel of 20 items scrolls) is a starting value;
   to be tried on a real 7" tablet upright.
2. The Setlists tab with nothing chosen (an empty setlist, a new one) and the two panes in
   multi-select (4.2.2). *Settled on 2026-12-04: the list alone and centred, as the views draw
   it.*

## Alternatives considered

| Option | Rejected because |
|---|---|
| Keep the Setlist window on every wide window | The stage and the setlist could not be seen together, with room to spare |
| The setlist as a strip under the stage on every size | On a wide window it leaves the stage short; at the right it uses the width |
| Library with the detail from 600 px | At 600 the list would be under 300 px beside a narrow detail; from 720 both fit, as the iPad mini shows |
