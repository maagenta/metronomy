# ADR-0058 — A long bar: the rhythm editor stays on one line that scrolls, the mini-grid goes in blocks of 32

- **Status:** Accepted; not implemented (the views draw it)
- **Date:** 2026-12-04
- **Platform:** Common
- **Amends:** [ADR-0052](0052-web-wcag-aa-zoom-to-200-middle-scrolls.md) item 2: the rhythm editor
  no longer splits its beats over more lines
- **Amended:** 2026-12-04, in item 5, with the counters the blocks take 136 px at most, and the
  full-screen button no longer covers the grid
  ([ADR-0059](0059-phone-beat-display-centred-controls-do-not-move.md)); 2026-12-07, in item 5,
  the rows shrink down to 2 px and the blocks come to 4 px apart, so that 16 × 16 fits a short
  phone screen ([ADR-0061](0061-short-phone-screens-shrink-in-steps-down-to-44.md))

## Context

A bar has up to 16 beats of 16 clicks, 256 columns.

- The **mini-grid** drew them all in one line, 284 px wide on a phone: at 16 × 4 a cell was
  2.5 px wide, and at 16 × 16 it was gone.
- The web's **rhythm editor** sized its cells to the bar: upright it split the beats over more
  lines, and on a wide window it shrank one line to the least cell and then cut it at both sides,
  with the start of the bar out of reach.

The mockups' grids stopped at 8 beats and 8 clicks, which hid both.

## Decision

1. **The rhythm editor's grid is always one line**, on every platform. When the bar does not fit,
   it scrolls sideways, with A, B and C pinned at the left, their column in the colour of what is
   behind the grid (the screen, a window or a card).
2. **A cell's size does not depend on the bar.** On the web it is 6 % of the window's shorter
   side, never under 24 px, or 44 px on a touch screen. The phone's does not change.
3. **On the web the mouse wheel moves the grid sideways**, unless the view itself has to scroll
   down.
4. **The mini-grid has one block up to 32 columns.** A longer bar goes in blocks of up to 32
   columns, one under another, **cut between beats**, each with its rows A, B and C. The last
   block's cells are as wide as the others'.
5. **Its rows shrink when there is no room.** A row is 15 px high; when the blocks are taller than
   150 px, the rows and the gaps shrink until they fit. In full screen on a phone there is room,
   and the rows stay at 15 px. The web scales the same drawing to its stage.

   *Since 2026-12-07, a shrunk row is 2 px at the least, with 1 px between rows and 4 px between
   blocks (6 px before), so that 16 × 16, 8 blocks, is 92 px at the least, 130 before: on a short
   phone screen with the counters it ran over the tempo
   ([ADR-0061](0061-short-phone-screens-shrink-in-steps-down-to-44.md)).*
6. **The playhead** outlines its column in the block it is in.

## Consequences

- The cells of a mini-grid are never narrower than about 7 px on a phone.
- A bar of 7 or 8 blocks has rows of 3 px: it shows where there are sounds, and little more.
  *Since 2026-12-07, 2 px on a short phone screen: little more than a line for each sound.*
- On a laptop the editor shows about a third of a 16 × 4 bar at once, and an eleventh of a
  16 × 16 one.
- On a large screen the editor's cells grow with the window, to be read from further away.
- On the phone, a mini-grid of two blocks or more reaches the height of the full-screen button,
  whose touch target covers the grid's top right corner. Left open, to be solved later; the one
  fix tried, moving the mini-grid down, was not applied. *Settled on 2026-12-04 by
  [ADR-0059](0059-phone-beat-display-centred-controls-do-not-move.md): the whole display area was
  rearranged.*
- Documents changed with this ADR: UI-SPEC §2.2 and §4.1, views.md, responsive/README.md,
  REQUIREMENTS (the decisions table), ADR-0052 and the ADR index.

## Alternatives considered

| Option | Rejected because |
|---|---|
| Cells sized to the bar, the editor's beats over several lines | A bar that does not fit is what sideways scrolling is for |
| A fixed cell of 48 px on the web | Small on a large screen |
| The mini-grid in one line | Its cells vanish |
| Blocks of exactly 32 columns | A beat would be split between two blocks |
| Blocks with rows always 15 px high | From four blocks they do not fit a phone |
