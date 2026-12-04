# ADR-0052 — The web meets WCAG 2.2 AA with the zoom up to 200 %: the tabs and the bar stay, and the middle shrinks, then scrolls

- **Status:** Accepted; not implemented (the views' 0.9.3 Responsive applies it)
- **Date:** 2026-11-30
- **Platform:** Web
- **Amended:** 2026-12-04, a second known exception, 1.4.1 Use of Color for the beat lights
  ([ADR-0056](0056-accented-and-normal-lights-differ-by-colour-alone.md)); in item 2, the rhythm
  editor's grid is one line that scrolls sideways, no longer split over more lines
  ([ADR-0058](0058-long-bar-editor-one-line-mini-grid-blocks.md))

## Context

`NF-6` says what accessibility asks of Android and iOS; the web had no standard. WCAG 2.2 has
three levels, each holding the one before: A, the least; AA, the one laws and contracts usually
ask for; AAA, which the W3C itself does not ask of a whole site. Two of AA's rules are about the
browser's zoom:

- **1.4.4 Resize text:** at 200 % nothing is lost. Scrolling is allowed.
- **1.4.10 Reflow:** at 400 %, a window 320 px wide, everything fits the width and the page only
  scrolls down, never sideways.

The web's views need 600 px of width when upright (720 when this was written) and 640 px of height; below that, the whole
page scrolls. A test on 2026-11-30, with WebKit, in the window of a 13" laptop (1440 × 789):

- At 200 % the page gets 720 × 394. The whole width fits, and Play, the tempo and the actions are
  below: they can be reached by scrolling, so 1.4.4 holds, but a musician would scroll to Play
  each time.
- At 400 % (360 × 197) about a sixth of the page is seen at once, and it scrolls both ways.
  Meeting 1.4.10 would mean a third layout, from 320 to 719 px wide: in practice the phone's
  screens inside the web.

The text size is not followed ([ADR-0051](0051-text-keeps-its-own-sizes.md)), but the zoom cannot
be ignored: the browser always offers it, and blocking it fails 1.4.4.

## Decision

1. **The web app meets WCAG 2.2 level AA, with one known exception: 1.4.10 Reflow.** The
   browser's zoom is supported up to 200 %. Beyond it the zoom still works, and the page scrolls
   both ways.

2. **On a short window the Metronome and Pattern tabs keep the tabs and the bar in place**, and
   the middle between them holds the rest. A window shorter than 640 px, as the zoom makes it:
   - **the stage first shrinks** to the middle's height: the lights and the counters, the
     mini-grid, the rhythm editor's grid;
   - **no light and no cell of the rhythm editor gets smaller than the least target**, at any
     size: 24 px, AA's minimum (2.5.8), or 44 px on a touch screen
     ([ADR-0042](0042-tablets-use-the-web-app-native-apps-for-phones.md) item 2). At that size the
     rhythm editor splits its beats over more lines rather than go past the width;
   - **what still does not fit scrolls in the middle**, which only then becomes scrollable. Play,
     the tempo and the tabs stay in sight;
   - the middle keeps its foot clear for the tab of the chevron ∨, so the tab covers nothing, and
     the mini-grid drops its margins above and below. When the middle scrolls, the editor's beat
     numbers, which sit above its grid, keep their room.

   Below 380 px high, the tabs, the bar and about 130 px of middle, there is no room left: the
   whole page scrolls, as before.

3. **The width does not change:** the wide layout from 1280 px, the upright one from 600 px (720 px when this was decided);
   narrower, the page scrolls sideways. At 200 % a window narrower than 1440 px scrolls sideways
   a little (a window of 1280 px leaves 640); 1.4.4 allows it.

4. **The other views keep their 640 px:** Library, the editors, live mode. Their lists and the
   windows (0.9.2) already scroll inside.

5. **Hiding the controls** (`VI-8`, the chevron ∨) gives the middle the bar's room, at any size.

## Consequences

- At 200 % on a 13" laptop the Metronome and Pattern tabs are seen whole. Tested with WebKit on
  views 1, 1.4, 1.4.1, 1.5, 1.7.2.1, 2 and 2.1: with the counters, the trainer and the beat
  animation all on, the animation's line is what scrolls.
- With a mouse, at every size of the responsive tables, the views are drawn as before: 45
  captures, the same byte for byte. The rule only acts below 640 px of height, where the page used
  to scroll.
- On tablets, at their own sizes, nothing scrolls and almost nothing changes: they are all 640 px
  high or more, except the 7" on its side (600 px high, which ADR-0042 later admitted). Measured as a
  touch screen at the eight tablet sizes that open the web app, the lights and the cells are all
  44 px or more. The iPad mini had them just under (lights 43.5 px upright, cells 43.6 px on its
  side and 39.7 px in a browser tab), and they now reach the 44 px ADR-0042 asks. With the
  browser's zoom a tablet gets the same rule with 44 px, so the middle scrolls sooner: an 11" iPad
  on its side, in a browser tab at 150 %, shows the Metronome tab whole and the rhythm editor's
  beats over two lines, the second reached by scrolling.
- The responsive tables get one more size: 720 × 394, a 13" laptop at 200 %.
- In the app, the middle scrolls from the keyboard too: the lights and the cells are controls
  that Tab reaches, and the browser brings into view the one that takes the focus.
- The web's other accessibility points (screen reader, keyboard, reduced motion, what is
  announced while playing, contrast) are decided apart, under `NF-6`. Reduced motion was
  decided on 2026-11-30: the web follows `prefers-reduced-motion` with the apps' rule (UI-SPEC
  §8, Motion); the screen reader and the keyboard are
  [ADR-0053](0053-screen-readers-and-the-keyboard.md). Contrast was decided on 2026-11-30 too:
  4.5:1 for text, 3:1 when large, on the three platforms (UI-SPEC §8).
- Documents changed with this ADR: REQUIREMENTS (`NF-6`, the decisions table), UI-SPEC §8, the
  views' 0.9.3 Responsive, `responsive/README.md` and `sizes.js`, views.md (the web views and
  0.9.3), and the ADR index.

## Alternatives considered

| Option | Rejected because |
|---|---|
| Leave the page scrolling at 200 %, as it was | It meets 1.4.4, but Play is out of sight: a musician scrolls to it each time |
| Shrink the stage until it fits, with no scrolling | Tried: the counters were cut under the tabs and the chevron's tab covered the grid. A least size is needed anyway, and past it something has to scroll |
| Meet 1.4.10: a layout from 320 px wide | A third layout, in practice the phone's screens in the web, for a case that the phone app and the systems' magnifiers already cover |
| Lower the width minimum to 640 px, so that a 1280 px window at 200 % does not scroll sideways | Tried: Tap tempo dropped to a row of its own and the chevron's tab covered the lights. Left for later |
