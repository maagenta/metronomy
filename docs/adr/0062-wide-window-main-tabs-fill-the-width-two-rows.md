# ADR-0062 — On a phone's wide window, the Metronome and Pattern tabs fill the width, with their controls in two rows of five and nothing hidden while playing

- **Status:** Accepted; not implemented (the views draw it)
- **Date:** 2026-12-07
- **Platform:** Common
- **Amends:** [ADR-0036](0036-portrait-only-centred-column-on-large-screens.md) item 3: the
  Metronome and Pattern tabs and the bottom bar leave the centred column; UI-SPEC §2.2: on a wide
  window the tempo % buttons do not take the stats row's place
- **Settles:** [ADR-0042](0042-tablets-use-the-web-app-native-apps-for-phones.md) open point 1,
  the centred column or the width on an opened foldable
- **Amended:** 2026-12-07, item 1: every screen fills the width, not only the two tabs; and the
  points left open about the rhythm editor, full screen, the hidden controls and an opened
  foldable on its side are settled
  ([ADR-0063](0063-wide-window-every-screen-fills-the-width.md))

## Context

[ADR-0036](0036-portrait-only-centred-column-on-large-screens.md) put a phone's large window, an
opened foldable or a wide split screen, in a centred column at most 480 dp wide, with every screen
in it. On an opened foldable upright, about 673 × 841, that leaves a band of about 100 dp empty on
each side of the Metronome and Pattern tabs, the screens used while playing.

Those two tabs have three rows of controls under the tempo: the stats (Beats/bar, Clicks/beat, Tap
tempo), the transport (Trainer, Play, Timer) and the actions (Save, Reset, Volume, and Polyrhythm
on the Pattern tab). The full width holds them in two rows.

While playing, on a phone, the tempo % buttons take the stats row's place (UI-SPEC §2.2), so Tap
tempo cannot be tapped then. A wide window has room for both.

Tried on 2026-12-07 in mockups at 673 × 841: the column as it is; the three rows across the full
width; three ways of making two rows; and three ways of showing the tempo % buttons while playing.

## Decision

1. **On a window 600 dp wide or more, the Metronome and Pattern tabs and the bottom bar fill the
   width.** Library, Menu, the sheets and the dialogs stay in the centred column of 480, as
   ADR-0036 has it: they are lists and text, which read worse so wide. Below 600 dp, on a phone or
   in half of a split screen, nothing changes.

   *Since 2026-12-07, every screen fills the width, Library, Menu and the sheets too, and a dialog
   keeps its phone size ([ADR-0063](0063-wide-window-every-screen-fills-the-width.md)): the window
   changed shape between screens.*
2. **The three rows of controls become two rows of five columns:**

   | | 1 | 2 | 3 | 4 | 5 |
   |---|---|---|---|---|---|
   | Above | Beats/bar | Clicks/beat | Play | Trainer | Volume |
   | Below | Tap tempo | Timer | Play | Save | Reset |

   Play takes both rows of the middle column, a little larger than on the phone (115 %).
3. **On the Pattern tab, Polyrhythm takes the middle of the upper row**, and Play only the lower
   row, at the phone's size. Every other button is where it is on the Metronome tab.
4. **While playing, nothing is hidden.** The tempo % buttons are a row across the width above the
   two rows, and Beats/bar, Clicks/beat and Tap tempo stay where they are. Pause, in the timer's
   place, is on Stop's left.
5. **Stopped, the room of the tempo % buttons is kept empty**, so the two rows are where they are
   while playing, and nothing moves with Play, as on the phone
   ([ADR-0059](0059-phone-beat-display-centred-controls-do-not-move.md)).
6. **The beat display keeps its phone size**: 8 lights a row, and the mini-grid as wide as on the
   phone.

## Consequences

- On a wide window Tap tempo can be tapped while playing; on a phone it is still reached only
  through a mapped pedal, key or MIDI input (UI-SPEC §2.2).
- The stats are split: Beats/bar and Clicks/beat at the top left, Tap tempo under them. The rows'
  order seen and their reading order differ; the screen reader still goes through the metre, the
  transport and the actions, in that order (ADR-0053).
- Tap tempo has its label above its icon, as the stats do, so its icon is a little lower than those
  of Timer, Save and Reset in the same row.
- Pause is on Stop's left on a wide window and on its right on a phone.
- Stopped, an empty band of about 55 dp sits between the chevron and the rows.
- A mini-grid of 16 × 16 cells takes less than half the width, with room on either side. Left open:
  a wider mini-grid on a wide window. *Settled on 2026-12-07 by the owner: it keeps the phone's
  width (item 6), so a bar looks the same on every phone.*
- Left open, not drawn: the rhythm editor (2.1), full screen (1.15) and the hidden controls (1.5)
  on a wide window, which stay in the column until they are; and an opened foldable on its side,
  about 840 × 650, where the two rows apply and, if the tab does not fit,
  [ADR-0061](0061-short-phone-screens-shrink-in-steps-down-to-44.md)'s steps. *Settled on
  2026-12-07 by [ADR-0063](0063-wide-window-every-screen-fills-the-width.md): the three are drawn
  across the width, and the foldable on its side keeps this layout, with no tablet view.*
- The bottom bar is as wide as the window on every screen, also over Library and Menu, whose
  contents stay in the column. *Since 2026-12-07 they fill the width too (ADR-0063).*
- 600 dp and the sizes were tried only in mockups at 673 × 841, in Chromium, not on a foldable.
- In the mockups the layout is one rule, `mobile/rules/wide.window.js`, and four views are new:
  8.2, 8.2.1, 8.2.2 and 8.2.3. The index builder learnt to draw a view at its own size.
- Documents changed with this ADR: REQUIREMENTS (`BG-9`, the decisions table), UI-SPEC §2.2 and
  §2.4, TESTING §6 (the opened foldable), views.md, the reading order
  (`shared/rules/reading.order.js`), ADR-0036 and the ADR index.

## Alternatives considered

| Option | Rejected because |
|---|---|
| The centred column, as before (ADR-0036) | A wide empty band on each side of the screens used while playing |
| The three rows across the full width | The buttons far apart, and no room gained above |
| Four above (the stats and Volume), five below (Save, Reset, Play, Trainer, Timer) | Play does not stand out from the row; the owner chose the next |
| Play in the middle of both rows, the stats left and the trainer and timer right, the first drawing of this ADR's layout | The owner moved Tap tempo and Timer to the left and Save and Reset to the right |
| Six above and the transport alone below | On the Pattern tab seven above do not fit: the stats' labels touch |
| While playing, the tempo % buttons in the stats' place, as on a phone | Three holes on the left, and the rows move down |
| While playing, the tempo % buttons in the place of Beats/bar and Clicks/beat | Five buttons crowded in two columns, and Tap tempo still hidden |
| The tempo % buttons above the rows only while playing | The rows move down about 60 dp when Play is tapped (ADR-0059) |
