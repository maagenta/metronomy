# ADR-0036 — Portrait only on phones, the same layout in a centred column on large screens

- **Status:** Accepted; not implemented; amended by [ADR-0042](0042-tablets-use-the-web-app-native-apps-for-phones.md): the app is not offered to tablets in this version, and the centred column stays for a phone's large windows (a foldable opened, split screen); item 3 amended by [ADR-0062](0062-wide-window-main-tabs-fill-the-width-two-rows.md): from 600 dp wide the Metronome and Pattern tabs and the bottom bar fill the width
- **Date:** 2026-11-26
- **Platform:** Common, Android
- **Resolves:** REQUIREMENTS open question 1, UI-SPEC §12 item 9
- **Supersedes:** `BG-9` as written (free rotation everywhere, a phone landscape layout, a tablet
  preference for the orientation), the large-screen setlist panel of `PR-5`, UI-SPEC §2.3 and §2.4,
  and the *Tablet orientation* preference of PREFERENCES §6.

## Context

`BG-9` asked for free rotation on every device, a layout of its own for a phone held sideways, a
three-pane tablet layout, and a preference to lock a tablet to portrait or landscape. None of the
landscape or tablet layouts were drawn, and the ones sketched in UI-SPEC were made for the top bar
that [ADR-0014](0014-bottom-bar-navigation.md) removed.

A metronome is used upright: in the hand, or standing on a music stand. Every view is drawn
for a 390 × 844 portrait screen, and the one-handed layout of the main screen (UI-SPEC §2.2)
depends on it.

Android 16 changes what an app can ask for. An app that targets API 36 (`NF-5`, required from August
2026) cannot lock its orientation on a screen whose smallest width is 600 dp
or more, tablets and unfolded foldables: the system ignores `screenOrientation`,
`setRequestedOrientation()`, `resizeableActivity` and the aspect ratio limits there, and fills the
window without black bars. The opt-out, `PROPERTY_COMPAT_ALLOW_RESTRICTED_RESIZABILITY`, is gone
for apps that target API 37
([Android 16 behaviour changes](https://developer.android.com/about/versions/16/behavior-changes-16)).
On phones, below 600 dp, the lock still works.

## Decision

1. **Phones are portrait only.** Below a smallest width of 600 dp the app keeps to portrait and
   does not turn when the phone does. There is no phone landscape layout.
2. **Large screens turn freely**, from 600 dp, in both orientations, on every Android version, as
   Android 16 requires anyway.
3. **On a wide window the app is its portrait layout in a centred column**, at most 480 dp wide,
   with the background colour on each side. Every screen, the bottom bar, the sheets and the
   dialogs stay inside the column. The rule follows the window, not the device, so it also covers
   split screen (`BG-8`). 480 dp is a starting value, to be checked on the test tablet.

   *Since 2026-12-07, from 600 dp wide the Metronome and Pattern tabs and the bottom bar fill the
   width, with their controls in two rows
   ([ADR-0062](0062-wide-window-main-tabs-fill-the-width-two-rows.md)); and every other screen
   too, the dialogs keeping their phone size
   ([ADR-0063](0063-wide-window-every-screen-fills-the-width.md)). The column stays for a window
   between 480 and 600 dp wide.*
4. **No layout of its own for tablets** in this version: no three panes and no permanent setlist
   panel. Library is the same two tabs as on a phone.
5. **The *Tablet orientation* preference goes**, with its key `tablet_orientation`, and so does the
   Layout group of Preferences, which held only that row. A stored value is ignored.
6. How: the manifest declares portrait; at launch, from 600 dp, the activity sets
   `SCREEN_ORIENTATION_UNSPECIFIED`, so a tablet on Android 15 or earlier turns like one on 16.

## Consequences

- No landscape or tablet views to draw or keep in step: one layout, at 390 × 844, and one rule.
- On a tablet held sideways, the column leaves most of the screen empty. Accepted for this
  version; a layout that uses the space can come later, with its own ADR.
- The state rules stay as they are: a large screen still turns, a foldable still opens and closes,
  and split screen still resizes the window. Edits, the tempo % and the rest must survive a
  configuration change (UI-SPEC §8, `NF-4`).
- Someone who reads the phone sideways on a stand gets an app that does not turn with it.
  Accepted: the views are drawn upright, and most metronomes are used that way.
- Documents changed with this ADR: REQUIREMENTS (`BG-9`, `PR-5`, the decisions table, open
  question 1), PREFERENCES §6, DATA-FORMAT §3, UI-SPEC (§2.3, §2.4, §9, §12), TESTING §6,
  views.md (8.1, 8.2, 5.2, 5.2.8, 0.8.2, the map, the conventions and §12), the Preferences mocks
  5.2 and 5.2.8 to 5.2.11, the index builder, and the ADR index.

## Alternatives considered

| Option | Rejected because |
|---|---|
| Draw every view again in landscape | Twice the views to keep in step, for a use that is rare with a metronome |
| A landscape layout for a few screens (main, Pattern, Live) | Still a second design of the screens that change most, and it would have to place the bottom bar too |
| Lock the whole app to portrait, tablets included | Android 16 ignores it on large screens, and the opt-out ends with API 37 |
| Stretch the portrait layout to the full width of a tablet | Controls end up far apart and the readout across the screen; a column keeps the drawn proportions |
| Keep the *Tablet orientation* preference | It cannot be honoured on Android 16 and later |
