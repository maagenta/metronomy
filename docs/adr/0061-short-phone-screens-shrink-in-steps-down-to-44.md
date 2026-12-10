# ADR-0061 — On a short phone screen the main tabs shrink in steps, down to 44 dp targets, and then scroll

- **Status:** Accepted; not implemented (the views draw it)
- **Date:** 2026-12-05
- **Platform:** Common
- **Amends:** [ADR-0059](0059-phone-beat-display-centred-controls-do-not-move.md) item 5: the
  controls do not always keep their size; `NF-6` and UI-SPEC §8: 48 dp targets, down to 44 on a
  screen too short for them; UI-SPEC §2.2: beat lights closer than 48 dp side to side on a narrow
  screen
- **Amended:** 2026-12-07, item 6: the mini-grid gets the room under the counters, and
  [ADR-0058](0058-long-bar-editor-one-line-mini-grid-blocks.md) item 5 lets it shrink further;
  item 5: on a wide window the lights are never more than 292 dp apart
  ([ADR-0063](0063-wide-window-every-screen-fills-the-width.md)); item 7 added: the app works the
  step out before it draws; 2026-12-10, item 1: the neighbouring tempos are gone, so their size
  no longer shrinks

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

1. **A screen where the tab fits keeps every size** (what it has to fit is item 6). Where it does
   not, the tab takes these steps, in this order and only as far as needed, after the display area
   has shrunk (ADR-0059):

   | Step | What changes |
   |---|---|
   | Gaps | Less room between the pieces |
   | Numbers | The tempo 64 → 48, the counters' 30 → 22 |
   | Icons | The icons of the transport and the actions about 40 → 30, those of the bottom bar 26 → 22; the buttons of the transport and the actions 48 high; Play 66 → 52; the bar 84 → 60 |
   | Reduced | The whole screen, until a 48 target is **44 dp** (44 pt on iOS) |
   | Scroll | What is above the bottom bar scrolls; the bar stays |

2. **44 is the least** a target gets.
3. **No landscape layout** is drawn: the upright one, shrunk so, is what a short window shows.
4. **Only the phone's Metronome and Pattern tabs.** The web has its own rules
   ([ADR-0052](0052-web-wcag-aa-zoom-to-200-middle-scrolls.md)).
5. **Beat lights keep 8 a row on every width.** On a screen narrower than 390 they are closer side
   to side, short or not: 46 apart at 375, 44 at 360, 39 at 320. Their rows stay 48 apart, 44 on a
   reduced screen.

   *Since 2026-12-07, on a window 600 dp wide or more a row of lights is never more than 292 dp
   apart, as on a phone, and is centred when it would be
   ([ADR-0063](0063-wide-window-every-screen-fills-the-width.md)).*
6. **The step is chosen by the screen and by Preferences, not by what shows:** it is the one 16 beat
   lights need, with the counters and the beat animation when they are on, and with the tempo %
   buttons of a playing metronome. The display area keeps the height it has then. So nothing moves
   with the beats per bar, the pattern, the tab or playing.

   *Since 2026-12-07, the mini-grid gets that height less the counters' row, when it shows. On
   2026-12-05 the mockups gave it the whole area, and on every short screen a long bar with the
   counters ran over the tempo, by 22 to 53 px at 16 × 16. With that room alone, 16 × 16 still
   did not fit on 360 × 720, 375 × 647 and 320 × 520, as its rows stopped at 3 px: they now
   shrink to 2 px, the blocks 4 px apart
   ([ADR-0058](0058-long-bar-editor-one-line-mini-grid-blocks.md) item 5).*
7. **The app works the step out before it draws, and only when the window or those Preferences
   change** (added 2026-12-07). Each piece has a fixed height at each step, the 16 lights, the
   counters, the animation, the tempo, the rows of controls and the bottom bar: the app adds them
   up for each step, in order, and takes the first whose sum fits the window's height, the lights
   also clear of the full-screen button's touch target. So the screen is drawn once, at its step,
   with nothing to try and redraw, and the choice can be tested as a function of the window's size
   and the Preferences, against the table below. The mockups measure the drawn view and try the
   steps one by one (0.2.8) because they are pages in a browser, not because the app should.

   ```kotlin
   // Worked out again only when the window (turned, folded) or a Preference changes
   val step = remember(windowWidth, windowHeight, prefs.counters, prefs.animation) {
       chooseStep(windowWidth, windowHeight, prefs)  // the fixed heights summed: Gaps, Numbers, Icons, Reduced or Scroll
   }
   MetronomeScreen(step)  // drawn once, at that step
   ```

## Consequences

- In the mockups, on the sizes tried:

  | Screen | Counters and animation off | On |
  |---|---|---|
  | 412 × 843 | Every size kept | Every size kept |
  | 411 × 749, 390 × 763, 360 × 720 | Gaps | Gaps |
  | 375 × 647 | Gaps, numbers | Gaps, numbers, icons |
  | 360 × 592 | Gaps, numbers, icons | Reduced: targets of 44 |
  | 320 × 520 | Reduced: targets of 44 | Reduced, and it scrolls |

- 16 × 16 with the counters, playing, the tallest mini-grid, in the mockups since 2026-12-07,
  between it and the tempo:

  | Screen | Room left | Rows |
  |---|---|---|
  | 411 × 749 | 16 px | 3 px |
  | 390 × 763 | 11 px | 4 px |
  | 360 × 720 | 14 px | 2 px |
  | 375 × 647 | 12 px | 2 px |
  | 360 × 592 | 7 px | 3 px |
  | 320 × 520 | 6 px | 2 px, the screen reduced |

  With the beat animation on too there is less room; the mockups cannot show it in the Pattern
  tab, and it was not tried.
- With few beats, a short screen has smaller icons, or smaller targets, than it would need.
- The tempo is at one place on one screen with the same Preferences. Play moves 2 to 4 px between
  the stats row and the tempo % buttons, as in the 390 × 844 mockups. Changing the counters or the
  animation in Preferences moves things once.
- The Pattern tab draws no animation line, but its room counts when the animation is on, so that
  changing tabs moves nothing. The mockups cannot show this: they know the preferences only from
  what a view draws.
- On a short screen the targets are under Android's 48 dp and under what `NF-6` asked.
- From 8 beats per bar the lights are harder to tap on a narrow screen, and at 320 wide they are
  under the 44 of this ADR.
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
| The step chosen by what the screen shows | Drawn first: the tempo moved up to 70 px, and the icons changed size, when the beats per bar changed |
| 4 lights a row on a narrow screen | Far apart side to side, but 16 beats take four rows: more reducing and scrolling on short screens, and 8 + 8 reads as the bar does |
| 7 lights a row at 320 | 8 beats would read 7 + 1, and 16 as 7 + 7 + 2 |
