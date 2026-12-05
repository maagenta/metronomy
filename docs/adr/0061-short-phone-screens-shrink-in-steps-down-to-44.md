# ADR-0061 — On a short phone screen the main tabs shrink in steps, down to 44 dp targets, and then scroll

- **Status:** Accepted; not implemented (the views draw it)
- **Date:** 2026-12-05
- **Platform:** Common
- **Amends:** [ADR-0059](0059-phone-beat-display-centred-controls-do-not-move.md) item 5: the
  controls do not always keep their size; `NF-6` and UI-SPEC §8: 48 dp targets, down to 44 on a
  screen too short for them

## Context

The views of the Metronome and Pattern tabs are drawn for 390 × 844, with no status bar. Many
phones leave less. Measured on 2026-12-05 in a browser, with the system's bars taken off: on an
Android phone of 360 × 640 dp (592 left) and on an iPhone SE (647 left) the tab did not fit, not
even with 4 lights; on the closed outer screen of a first Pixel Fold only some contents did; an
opened foldable that is wider than tall leaves about 650, and a large screen cannot be kept upright
([ADR-0036](0036-portrait-only-centred-column-on-large-screens.md)).

[ADR-0059](0059-phone-beat-display-centred-controls-do-not-move.md) item 5 only shrank the display
area and left the rest as it was.

## Decision

1. **A screen where the tab fits keeps every size.** Where it does not, the tab takes these steps,
   in this order and only as far as needed, after the display area has shrunk (ADR-0059):

   | Step | What changes |
   |---|---|
   | Gaps | Less room between the pieces |
   | Numbers | The tempo 64 → 48, the previous and next 40 → 26, the counters' 30 → 22 |
   | Icons | The icons of the transport and the actions about 40 → 30, those of the bottom bar 26 → 22; the buttons of the transport and the actions 48 high; Play 66 → 52; the bar 84 → 60 |
   | Reduced | The whole screen, until a 48 target is **44 dp** (44 pt on iOS) |
   | Scroll | What is above the bottom bar scrolls; the bar stays |

2. **44 is the least** a target gets.
3. **No landscape layout** is drawn: the upright one, shrunk so, is what a short window shows.
4. **Only the phone's Metronome and Pattern tabs.** The web has its own rules
   ([ADR-0052](0052-web-wcag-aa-zoom-to-200-middle-scrolls.md)).

## Consequences

- In the mockups, on the sizes tried: at 375 × 647 and above, every content fits with targets of 48;
  at 360 × 592 only 16 lights with the counters and the animation needs the screen reduced; at
  320 × 520 16 lights, a long bar and the counters need it too, and only the fullest scrolls.
- On a short screen the targets are under Android's 48 dp and under what `NF-6` asked.
- **Beat lights** are tapped too: at 360 wide, 16 of them in 8 columns are 44 apart, under the 48
  of UI-SPEC §2.2; at 320 wide they are 39 apart, **under the 44 of this ADR. Left open.**
- The smaller icons are a first drawing, and no size was tried on a real phone.
- The open point of ADR-0059 about 16 lights on a shorter phone is settled.
- In the mockups the steps are one component, 0.2.8, which takes them on a view smaller than
  390 × 844, and two views are new: 1.16 and 1.16.1.
- Documents changed with this ADR: REQUIREMENTS (`NF-6`, the decisions table), UI-SPEC §2.2 and §8,
  views.md, ADR-0059 and the ADR index.

## Alternatives considered

| Option | Rejected because |
|---|---|
| The whole screen reduced in proportion, with no least | It always fits, with targets of 30 to 43 |
| A least of 40 | Fits every case tried without scrolling; the owner chose 44 |
| A least of 30 | Too small for a finger, and 40 already fits everything |
| A landscape layout for a short wide window | Not needed: the upright one fits once shrunk |
| Only scrolling | The transport and the actions would leave the screen while there is room to gain |
