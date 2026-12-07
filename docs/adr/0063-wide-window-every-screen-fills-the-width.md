# ADR-0063 — On a phone's wide window every screen fills the width; an opened foldable on its side keeps that layout, with no tablet view

- **Status:** Accepted; not implemented (the views draw it)
- **Date:** 2026-12-07
- **Platform:** Common
- **Amends:** [ADR-0062](0062-wide-window-main-tabs-fill-the-width-two-rows.md) item 1: Library,
  Menu and the sheets no longer stay in the centred column; [ADR-0036](0036-portrait-only-centred-column-on-large-screens.md)
  item 3: the column is only for a window narrower than 600 dp
- **Settles:** the points ADR-0062 left open: the rhythm editor, full screen and the hidden
  controls on a wide window, and an opened foldable on its side

## Context

[ADR-0062](0062-wide-window-main-tabs-fill-the-width-two-rows.md) let the Metronome and Pattern
tabs fill a window 600 dp wide or more, such as an opened foldable upright, about 673 × 841, and
kept every other screen in the centred column of 480. So the window changed shape as one moved
around the app: a tap on the chevron, from the Pattern tab across the width to the rhythm editor
in the column, or from the Metronome tab to Library.

On its side an opened foldable is about 840 × 650, the size of a 7" tablet, which uses the web app
and its views ([ADR-0042](0042-tablets-use-the-web-app-native-apps-for-phones.md)). Tried on
2026-12-07 in mockups: the web's views at 840 × 650, and the phone's wide window there.

## Decision

1. **On a window 600 dp wide or more, every screen fills the width**: the Metronome and Pattern
   tabs (ADR-0062), the rhythm editor, full screen, the hidden controls, Library and its editors,
   Live mode, Menu and its screens, and the sheets. Below 600 dp, the centred column of ADR-0036
   stays.
2. **A dialog keeps its phone size**, centred, as on a phone: it is a card over the screen, not a
   screen.
3. **The rhythm editor and the hidden controls** (2.1, 1.5): the grid spans the width; under it
   Beats/bar at the left, Play in the middle at 115 % (as in ADR-0062), Clicks/beat at the right,
   the small ∧ centred over them, and − BPM + across the width.
4. **The beat display keeps its phone size** (ADR-0062 item 6), in the hidden controls too.
   **Full screen** shows the lights as large as the window allows, as on a phone.
5. **Beat lights are never further apart than on a phone: 292 dp between centres**, the distance
   of 2 lights on a 390 dp screen. A row spreads across the width, as on a phone, until its lights
   would be further apart; then it stops there and is centred. On an opened foldable this changes
   2 and 3 beats; from 4 the lights are less than 292 apart and still span the width. Full screen
   is left as it is.
6. **A row of lights keeps 60 dp free at each side**, the full-screen button's 12 dp margin and
   its 48 dp touch target, so no light comes under the button, whatever the beats per bar.
7. **Lists and forms are one column across the width**: Library's tabs, search field and rows,
   Menu's rows, the editors' fields. No panes: the setlist beside the list and the panel beside
   Live mode's stage are the web's and the tablets' ([ADR-0054](0054-live-mode-and-library-use-a-wide-window.md)).
8. **An opened foldable on its side gets no layout of its own and no tablet view.** It is a wide
   window like any other, and as it is short it takes the steps of
   [ADR-0061](0061-short-phone-screens-shrink-in-steps-down-to-44.md) as far as it needs.

## Consequences

- Nothing changes shape when one moves around the app on a wide window, only when the window
  itself crosses 600 dp.
- The rhythm editor shows about 5 beats of 3 clicks at once at 673 dp, against 2 and a half on a
  phone, so it scrolls less.
- A row of Library or Menu is about 640 dp long: its name at the left, its value or its ⋮ at the
  right end, far apart.
- On its side, the foldable's Metronome tab is shrunk to fit 650 high: the tempo 48 in place of
  64 and the icons smaller. The tablet view fits that size without shrinking, and is left for when
  the Android app is made for tablets (ADR-0042).
- With the lights across the whole width, the foldable on its side was reduced to 44 dp targets
  (ADR-0061), only because the last of the 16 lights the steps are tried with reached the
  full-screen button's touch target by 2 dp. With the 60 dp kept free (item 6) it stays at 100 %:
  48 dp targets, the tempo 48, the bottom bar 60, whatever the beats per bar.
- 2 beats were 747 dp apart on the foldable on its side, and 575 upright; now 292. The rest come a
  little closer than across the whole width: 4 beats 229 on its side and 173 upright (250 and 188
  before), 8 or more 90 and 69 (104 and 83), against 48 on a phone. From 7 beats to 8 there is no
  jump: 114, then 90.
- Tried only in mockups, at 673 × 841 and 840 × 650, in Chromium, not on a foldable.
- In the mockups the components that were 390 px wide (the top tabs, the selection bar, the search
  field, the rhythm grid and the BPM strip) take the width of the view, which leaves every phone
  and web view as it was; the rule `mobile/rules/wide.window.js` marks every view 600 px wide or
  more and spreads the editor's controls; nine views are new, 8.2.4 to 8.2.12.
- Documents changed with this ADR: REQUIREMENTS (`BG-9`, the decisions table), UI-SPEC §2.4,
  TESTING §6 (the opened foldable), views.md, ADR-0036, ADR-0062 and the ADR index.

## Alternatives considered

| Option | Rejected because |
|---|---|
| Only the Metronome and Pattern tabs across the width (ADR-0062 as it was) | The window changes shape between screens, and the rhythm editor, one tap from the Pattern tab, is in the column |
| The tablet view (the web's) on an opened foldable on its side | A second whole layout for Android before its tablet app; the screen changes completely when the phone turns; few phones |
| Library in two panes on a wide window, as on the web | That is the tablet view; at 673 dp the web keeps one list too, as its panes start at 720 |
| Larger beat lights in the hidden controls | Kept at the phone's size, as on every other screen (ADR-0062 item 6) |
| Beat lights in a row no wider than a phone, 390 dp, centred | Close together on a wide screen; the owner chose a largest separation, so a row still spans the width |
| A largest separation, and from 8 beats rows as wide as a phone's | Keeps the foldable on its side at 48 dp targets, but 7 beats are 120 apart and 8 are 45: a jump when the bar changes |
| The lights across the whole width, the reduction to 44 dp left on the foldable on its side | 2 dp of the last light under the button cost 4 dp on every target, whatever the bar |
| The row of lights 2 dp lower | Fits that one screen by chance; another size would hit again |
