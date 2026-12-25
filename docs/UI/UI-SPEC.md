# UI specification

Jetpack Compose, Material 3. Behaviour is normative; pixel values are indicative.

Requirement IDs (`MO-1`, `TM-5`, …) refer to [REQUIREMENTS.md](../REQUIREMENTS.md). Views follow [REQUIREMENTS.md](../REQUIREMENTS.md); anything it does not specify is left out here on purpose.

---

## 1. Screen inventory

| # | Screen | Route | Req |
|---|---|---|---|
| 1 | Main: standard and advanced | `metronome` | `MO-1`, `MO-2`, `MO-3` |
| 2 | Rhythm editor (advanced): a state of the Pattern tab, the grid maximized, with the bottom bar (§4.1) | — | `MO-3` |
| 3 | Polyrhythm generator | sheet | `MO-4` |
| 4 | Timer | sheet | `TM-1` |
| 5 | Tempo trainer | sheet | `ST-1` |
| 6 | Volume & mixer | sheet | `SN-3` |
| 7 | BPM entry | sheet | `TP-5` |
| 8 | ~~Sound settings~~ retired: Sound set, Custom sound, My sounds and Panning are rows of the Sound group of Preferences (§4.4, §9) | — | `SN-1` |
| 9 | Preferences | `settings` | `SE-1` |
| 10 | Library: Presets tab | `library` | `PR-5` |
| 11 | Library: Setlists tab | `library` | `PR-3` |
| 12 | Setlist editor | `setlists/{id}/edit` | `PR-3` |
| 13 | Live mode | `live/{setlistId}` | `PR-4` |
| 14 | Export / import | `share` | `DP-1` |
| 15 | Onboarding | `onboarding` | `SE-4` |
| 16 | Help & about | `help` | `SE-5` |
| 17 | Preset editor | `presets/{id}/edit` | `PR-1` |
| 18 | Audio latency | `settings/latency` | `SE-1` |
| 19 | ~~Bar & beat counters~~ retired: rows of Preferences (§9) | — | `TM-8` |
| 20 | Tempo percentages | `settings/percentages` | `TP-10` |
| 21 | Key mapping, titled Keyboard and pedals | `settings/keys` | `EX-2` |
| 22 | MIDI | `settings/midi` | `EX-3` |
| 23 | My sounds | `settings/sounds/mine` | `SN-9` |

Bottom bar: Metronome · Pattern · Library · Menu (§2.2). Metronome and Pattern share screen 1; Presets and Setlists share `library`. Menu: two top tabs, General (Import · Export · Help · About · Donate) and Preferences (§9).

---

## 2. Main screen

The guide for this screen is [`views/mobile/1-Main.html`](views/mobile/1-Main.html)
(it opens straight from disk; see [its README](views/shared/assets/README.md)). It fixes the layout and the values. This section
fixes the behaviour. Where they disagree, §12 says which one applies for now.

### 2.1 Phone portrait (standard mode)

```
┌──────────────────────────────────────┐
│                                      │
│       ●     ○     ⊗     ○            │  beat lights (advanced: the mini-grid)
│                                      │
│ [ -1 ]                       [ +1 ]  │
│                74                    │  BPM readout
│ [ -5 ]                       [ +5 ]  │
│                                      │
│                         Allegro      │  tempo marking
│  ├─────────●───────────────────┤     │  tempo slider
│                                      │
│  Beats/bar  Clicks/beat  Tap tempo   │
│      4             1          [tap]  │  stats row
│                                      │
│  [trainer]     [ PLAY ]     [timer]  │  trainer · play · timer
│                                      │
│    [save]      [reset]     [volume]  │  action row
├──────────────────────────────────────┤
│ Metronome │ Pattern │ Library │ Menu │  bottom bar
└──────────────────────────────────────┘
```

### 2.2 Rules

The navigation and the layout below are decided in [ADR-0014](../adr/0014-bottom-bar-navigation.md).

- **No top bar.** The main screen has no app bar and no mode row. Navigation is the bottom bar
  only.
- **Bottom bar** (`MO-1`, `PR-5`), four tabs:
  - **Metronome**: standard mode.
  - **Pattern**: advanced mode.
  - **Library**: presets and setlists, as two tabs at the top of the screen (screens 10 and 11, §5).
  - **Menu**: two tabs at the top of the screen, as Library has. **General** holds Import and
    Export, under Data, and Help, About and Donate, under App (view 5.1). **Preferences** is the whole list
    of preferences (§9), the sound rows included (view 5.2). Opening Preferences stops playback
    ([ADR-0023](../adr/0023-previews-only-while-stopped.md)).
- **Hiding the controls** (`VI-8`). The chevron ∨ under the tempo marking hides the tempo trainer,
  the timer, the action row and the tempo's readout, slider and marking; what stays takes the shape
  of the rhythm editor's controls (§4.1): Beats/bar · Play (or Stop) · Clicks/beat, and the tempo
  as − BPM + across the screen. The lights and the counters grow into the space above, to be read
  from further away (view 1.5). ∧ brings the controls back. In the Pattern tab the same chevron opens the rhythm editor (§4.1).
- **Full screen** (`VI-9`). A button at the top right of the Metronome and Pattern tabs, four
  corners pointing out, shows the beat display alone, full screen: the lights in the Metronome tab,
  the mini-grid in the Pattern tab, as large as the screen allows, with no controls, no counters and
  no bottom bar (views 1.15, 2.4). It keeps playing, or stopped, as it was. The
  lights stay in rows across, never in a column: at most 4 a row on a phone, so 5 to 16 beats take
  up to four rows of lights of one size, the last row starting at the left (view 1.15.1); 8 a row
  in a wide browser window. In full screen the same button, in the same place, its corners turned
  in, goes back to the tab, as Back does (Esc in the browser). The rhythm editor (§4.1) has no such
  button: its grid already fills the screen.
- **Screens that open on top** (the editors, Live mode, Export, Help, About, the Preferences
  screens) have no bottom bar: a screen header with ← Back, and the back gesture, take the user back
  where they were (views 4.3, 5.1.1, 5.2.1). Nothing on them jumps to another tab by mistake.
- **Switching between Metronome and Pattern stops playback**, both ways
  ([ADR-0023](../adr/0023-previews-only-while-stopped.md)). The mode never changes while the main
  screen plays.
- **Shared layout.** Metronome and Pattern share one layout, one tempo, one volume and one action
  row. They differ in two places only: the beat lights (standard) or the mini-grid (advanced), and
  the polyrhythm button, which appears in advanced mode only. There is no drum mode.
- **Display area** (phone). The counters, the lights or the mini-grid and the animation share one
  area above the tempo, and the tempo and the controls are at the same place whatever it holds, in
  both tabs. Without counters, what it holds is centred between the drawing of the full-screen
  button and the tempo's numbers; with counters, they take the button's line and the rest is centred
  between them and the numbers, the mini-grid 136 px high at most. With the animation, its line
  sits just above the numbers, and the lights are centred in what is left over it. The mini-grid
  keeps 12 px of air under the button (or the counters) and over the numbers. When two rows of
  lights would leave more than 20 dp of air over the tempo, the tempo and the controls go up by the
  rest, at most 24 dp, and it is left above the bottom bar: the same in both tabs, counted with the
  counters and the animation as Preferences set them, so nothing moves with the tab or the tempo
  ([ADR-0070](../adr/0070-air-above-the-bottom-bar-same-in-both-tabs.md)). On a shorter
  phone the area shrinks first: the mini-grid's rows get lower; the lights keep their size and their rows come
  closer ([ADR-0059](../adr/0059-phone-beat-display-centred-controls-do-not-move.md)). The web's
  tabs have their own stage and bar.
- **Short screen** (phone). Where the Metronome or Pattern tab still does not fit, it shrinks in
  steps, only as far as needed: the gaps; the tempo's numbers; the icons, with 48 high buttons;
  the whole screen, until a 48 target is 44; and then what is above the bottom bar scrolls. A screen
  where it fits keeps every size. The step is the one 16 beat lights need on that screen, with the
  counters and the animation when they are on, and the display area keeps that height: nothing moves
  with the beats per bar, the pattern, the tab or playing. The app works the step out before it
  draws, from the fixed heights of each piece, and again only when the window or those Preferences
  change (ADR-0061 item 7). No landscape layout
  ([ADR-0061](../adr/0061-short-phone-screens-shrink-in-steps-down-to-44.md)).
- **Snackbar.** It keeps the same room inside with one line of text or two, and never has more:
  when a name the user wrote, as a preset's, does not fit, the name is cut with … and what happened
  to it stays. On a phone's screen with the bottom bar it is centred on the bar, over the tabs, for
  the few seconds it shows, so that it covers no control; the tabs cannot be tapped meanwhile.
  Without a bar it is at the foot of the screen. On the web, on the Metronome and Pattern tabs and
  in the rhythm editor, it is just above the bar of controls, wide or upright.
- **Counters row** (`TM-8`, `TM-4`). Above the beat lights, or the mini-grid, and only when at
  least one of its items is on in Preferences: Time (the elapsed time), Bar and Beat, left to
  right ([PREFERENCES.md](../PREFERENCES.md#bar-and-beat-counters)). Whichever are on share the
  row; Time alone stands by itself. Time reads 00:00, minutes and seconds, and 1:00:00 from one
  hour ([PREFERENCES.md](../PREFERENCES.md#elapsed-time)). The countdown is never here: it stays
  on the timer button (`TM-3`).
- **Beat lights** (`VI-1`, `ME-5`): one per beat, up to 16. Tap cycles
  `ACCENT → NORMAL → MUTED → ACCENT`. Every light is a filled circle. Accent and normal beats
  differ only in colour, the accent and beat colours
  ([PREFERENCES.md](../PREFERENCES.md#sound-colours), [ADR-0056](../adr/0056-accented-and-normal-lights-differ-by-colour-alone.md)); muted beats have
  a mute icon. Each light has a content description (`NF-6`).
  - **Layout.** A row holds at most 8 lights, and lights are never less than 48 dp apart, centre
    to centre, because they are tapped (§8, Accessibility). From 1 to 7 beats: one row with the
    screen's usual side margins; a single light is centred. From 8 beats the row becomes
    **compact**: it spans the full width, with 3 px side margins, so 8 lights get 48 dp each. From
    9 to 16 beats the lights wrap onto a second row on the same 8 columns, 24 px below the first,
    so the first row always holds beats 1 to 8. The lights never scroll. On a screen narrower than
    390 dp the 8 columns stay, so side to side they are closer: 46 at 375, 44 at 360, 39 at 320.
    Their rows stay 48 apart, 44 on a short screen that is reduced (§8,
    [ADR-0061](../adr/0061-short-phone-screens-shrink-in-steps-down-to-44.md)).
  - **Current beat.** While playing, the light of the current beat keeps its size and gets a white
    ring outside its own: 3 px with up to 7 beats, 2 px in a compact row. It never grows, so it
    neither overlaps the next light or row nor is cut off at the screen edge, however tight the
    row ([ADR-0069](../adr/0069-current-beat-light-keeps-its-size.md)). With
    one beat per bar the light is lit for the first half of each beat, so it visibly pulses.
- **Advanced view.** The mini-grid replaces the beat lights: three rows in the three sound colours,
  one column per slot, and a playhead on the current column. The cells have 2 px corners (never
  more than half a cell, when the rows shrink); the playhead's outline has 4 px corners. A bar of more than 32 columns goes in
  blocks of up to 32, one under another, cut between beats, each with its three rows; when the
  blocks do not fit, their rows shrink
  ([ADR-0058](../adr/0058-long-bar-editor-one-line-mini-grid-blocks.md)). Tapping it opens the rhythm editor
  (4.1). The polyrhythm button appears here and only here, in the action row (below; 4.2).
- **Animation** (`VI-2`, `VI-3`). With the Beat animation preference on (off by default), a line
  under the beat lights with a ball that crosses it once per beat (views 1.4, 1.4.1). The Metronome
  tab only. It hides above `hide_animation_above_bpm`, and it must stay smooth at
  `beatsPerBar == 1`, a case that is easy to regress.
- **BPM readout** (`TP-5`). The current tempo, large, on its own between the buttons that move
  it. Long-press to open the BPM entry sheet (4.2) and type an exact BPM. Reject non-numeric
  input and clamp out-of-range input rather than crashing. A tap on the readout does nothing.
  Tempo taps go to the Tap tempo button.
- **±1 / ±5** (`TP-4`). −1 and −5 sit on the left of the readout; +1 and +5 on the right. They must
  be readable at arm's length on a music stand and must not double-apply on a fast double tap.
- **Tempo slider** (`TP-3`). Under the marking. Spans 1 BPM to the Maximum BPM preference (`TP-1`).
  Always shown: no preference hides it.
- **Tempo marking** (`TP-11`). The Italian name for the current tempo, right-aligned above the
  slider.
- **Stats row**: Beats/bar, Clicks/beat and the Tap tempo button. Clicks/beat sets the same number of clicks for every beat ([ADR-0019](../adr/0019-flexible-beat-cells.md)). The first two are dropdowns
  listing 1 to 16 each, showing the chosen value; opening one closes the others. Tap tempo (`TP-6`) averages recent taps into a BPM. While
  stopped, it starts playback if `start_on_tap_tempo` is on (`TP-7`). The row is shown only while
  stopped: while playing, the tempo % buttons take its place, so tap tempo while playing is
  reached through a pedal, key or MIDI input mapped to Tap tempo
  ([PREFERENCES.md §5](../PREFERENCES.md#5-controls)). On a wide window the row stays while
  playing, and Tap tempo with it (§2.4).
  - **How taps make a tempo** (`TP-6`). The tempo is the average of the intervals between the
    last 5 taps, 4 intervals; with fewer taps, of those there are. One tap makes no tempo: it
    waits for the next. The second tap gives the first tempo, so tap-to-start starts there.
  - **Starting over.** A tap more than 2 s after the last one starts a new count: the taps before
    it are forgotten and the tempo stays as it was. So the slowest tempo that can be tapped is
    30 BPM; slower ones are set with the slider or typed.
  - **A tap out of time.** From the third tap, an interval more than 25 % away from the average of
    the ones before it is set aside and changes nothing. If the next interval is also more than
    25 % away and within 25 % of the one set aside, the tempo was changed on purpose: the count
    starts over from those two. For example, tapping at 120 BPM (500 ms), one tap at 700 ms is
    set aside and the tempo stays 120; two more at 400 ms make it 150.
  - The result is rounded to a whole BPM and kept within the tempo range, 1 to Maximum BPM (PREFERENCES).
- **Tempo % buttons** (`TP-9`). While playing — count-in, playing and paused — five buttons take
  the place of the stats row: the four values of the Tempo percentages preference and 100 %, in
  ascending order. Stopping brings the stats row back. There is no swipe between the two rows.
  On a wide window they are a row of their own above the controls, and the stats row stays
  (§2.4).
  The active button is filled in blue with 10 px corners, a 1 px light on its top edge (white at
  40 %) and a 1 px shade on its bottom edge (black at 15 %); 100 % is active by default. A tap changes the tempo at the
  next click ([ADR-0043](../adr/0043-tempo-changes-at-next-click-from-last-click.md)), and the readout shows the tempo after the percentage (`tempoAfterPercent`). The
  tempo slider animates from the old position to the new one; the animation is visual only, the
  click does not ramp. It follows the system animation scale (§8, Motion).
- **Transport and action rows.** Their grey buttons carry a short name under the icon (Trainer, Timer,
  Save, Reset, Volume, Polyrhythm), so no icon has to be guessed; the name follows the button, so
  it reads Pause, then Resume, where the timer was. Play and Stop have none. On a phone each row
  is in equal columns, under Beats/bar, Clicks/beat and Tap tempo.
- **Transport row.** The tempo trainer is on the left, beside Play, and shows an unmistakable active
  state (`ST-5`). Play is in the centre: the largest control, in the accent colour, in the bottom
  third. The timer is on the right (`TM-1`); tapping it opens the timer sheet (4.2). While playing,
  Stop takes Play's place and Pause the timer's (`TM-6`); paused, ▶ (Resume) takes Pause's place,
  so the same button pauses and resumes, and Stop stays in the centre. While Stop after is armed,
  what is left of it shows under Pause, or ▶, in blue after a small hourglass: "1:30", or
  "12 bars" (`TM-3`). It counts down while playing and stands still while paused and during the
  count-in; a tap on it does nothing, so the timer is changed after a stop. With no timer,
  nothing is under Pause (views 1.1, 1.1.1, 1.2, 1.2.1). Elapsed time is never shown here; it is in
  the counters row (`TM-4`).
- **Action row**, left to right. Pattern adds Polyrhythm before Volume
  ([ADR-0015](../adr/0015-polyrhythm-button-in-action-row.md)):
  - **Save** (`PR-1`) stores the current music and practice settings as a preset. With no preset
    loaded, the name is worked out from the tempo and the beats (1.11). With one loaded, the name
    starts as its name: keeping it replaces that preset at once, and a snackbar offers Undo, which
    puts the old version back; typing another makes a new preset (1.11.1, 1.11.1.1). The preset keeps its id, so it stays in its setlists. A preset counts as
    loaded until another is loaded, Reset is pressed or it is deleted.
  - **Reset** (`MO-5`) returns the active mode's pattern to its default. In standard mode, that is
    the standard pattern: accent on beat 1, the rest normal. In advanced mode, it is the same standard
    pattern: both modes share one pattern type (DOMAIN.md §5.2). Tempo, volume,
    tempo trainer and timer are not touched. It asks for no confirmation: it applies at once, and a
    snackbar offers Undo, which brings the previous pattern back (1.12). **Holding** Reset shows its
    help card, as any control (`SE-3`), and a ring around the button that fills: let go early and
    nothing changes; hold on until it is full, 1.5 s in all (0.5 s to recognise the long-press, 1 s of
    ring), and the tempo resets too, to 120 BPM, with one Undo for both and a short buzz (1.12.1,
    1.12.2).
  - **Polyrhythm** (`MO-4`), in the Pattern tab only, opens the polyrhythm generator (4.2).
  - **Volume** opens the Volume & mixer sheet (4.2). It is one volume for both modes (`SN-4`), holds
    the only mute control (`SN-5`), and holds Restore mixer, which returns the faders to 100 %. In Vibration only (`SN-8`) it stays, greyed out as
    disabled, with a vibration icon in place of the speaker, and a tap does nothing.
- **Not on the main screen:** a separate mute button, a flash shortcut, a wheel and an overflow
  menu. Mute lives in the Volume sheet. The flash switch lives in Preferences (`VI-4`). The wheel
  is retired (§12).
- **Long-press any control** for a description tooltip (`SE-3`).
- Everything on this screen is reachable one-handed. Play, the transport and the action row sit in
  the lower half, above the bottom bar.

### 2.3 Phone landscape

None. Phones are portrait only and do not turn
([ADR-0036](../adr/0036-portrait-only-centred-column-on-large-screens.md), `BG-9`).

### 2.4 Tablets and wide windows

From a smallest width of 600 dp the app turns freely, as Android 16 requires, and on any window
wider than the column, split screen included, it is the portrait layout in a **centred column, at
most 480 dp wide**, with the background colour on each side, as far as 600 dp wide. Library keeps
its two tabs; there is no setlist panel (`PR-5`).
480 dp is a starting value, to be checked on the test tablet
([ADR-0036](../adr/0036-portrait-only-centred-column-on-large-screens.md)).

**The Metronome and Pattern tabs on a window 600 dp wide or more** fill the width, and so does the
bottom bar ([ADR-0062](../adr/0062-wide-window-main-tabs-fill-the-width-two-rows.md); views 8.2
to 8.2.3). The display, the tempo and the slider are as on a phone, the beat display at its phone
size. The stats, transport and action rows become two rows of five columns:

| | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| Above | Beats/bar | Clicks/beat | Play | Trainer | Volume |
| Below | Tap tempo | Timer | Play | Save | Reset |

- Play takes both rows of the middle column, at 115 %. On the Pattern tab Polyrhythm takes the
  upper one and Play the lower one, at its phone size; every other button is where it is on the
  Metronome tab.
- **While playing nothing is hidden.** The tempo % buttons are a row across the width above the
  two rows; Beats/bar, Clicks/beat and Tap tempo stay where they are. Pause, in the timer's place,
  is on Stop's left.
- **Stopped, the room of the tempo % buttons is kept empty**, so the rows do not move with Play.
- **Every other screen fills the width too** ([ADR-0063](../adr/0063-wide-window-every-screen-fills-the-width.md);
  views 8.2.4 to 8.2.12). The rhythm editor and the hidden controls (1.5) spread their controls:
  Beats/bar at the left, Play in the middle at 115 %, Clicks/beat at the right, the small ∧ centred
  over them, and − BPM + across the width; the editor's grid shows more of the bar at once. Full
  screen shows the lights as large as the window allows. Library, Live mode, Menu and their
  screens are one column across the width, with no panes, and the sheets span it; a dialog keeps
  its phone size, centred. The beat display keeps its phone size, in the hidden controls too, and
  its lights are never more than 292 dp apart, the most a phone shows (2 beats): a row spreads
  across the width until then and is centred past it. It keeps 60 dp free at each side, the
  full-screen button's margin and touch target, so no light comes under the button.
- **An opened foldable on its side**, about 840 × 650, keeps this layout and takes the short
  screen's steps (§2.2); it gets no tablet view.

In this version the apps are not offered to tablets: a tablet uses the web app, which fills its
screen, upright or on its side, and works by touch. The column and the full width are for the
large windows a phone can have, a foldable opened or split screen, and the test tablet becomes an
opened foldable. Later, after
each app's MVP, the apps on a tablet draw the web's views natively, in
[`views/web-tablet/`](views/web-tablet/)
([ADR-0042](../adr/0042-tablets-use-the-web-app-native-apps-for-phones.md)).

**Library and Live mode on a wide window.** The web's views, and with them the tablet apps, use
the room of a wide window in two places ([ADR-0054](../adr/0054-live-mode-and-library-use-a-wide-window.md)):
- **Library, Setlists tab:** from 720 px (dp) wide, two panes. At the left the list, a third of
  the width, 320 to 480; at the right the chosen setlist, with its name, its number of items, its
  pause, Edit and Start live, and its items. A tap on a row **chooses** it, and Start live opens
  Live mode; narrower than 720, the list is alone and a tap opens Live mode, as on a phone. The
  Presets tab is not split. With no setlist, or in multi-select, the list is alone and centred at
  any width.
- **Live mode:** the setlist is a panel, with the pause between items and every item, the
  current one highlighted. Landscape and 1000 px wide or more: at the right of the stage, 28 % of
  the width, 300 to 420. Upright: under the stage, a third of the height at most, scrolling so the
  current item stays in view. Landscape and narrower than 1000: no panel, the Setlist button of
  the header opens the sheet, as on a phone. With the panel shown, the Setlist button is not.

---

## 3. Transport state machine

```
          ┌──────────────── stop ─────────────────┐
          │                                       │
       ┌──▼───┐  play   ┌─────────┐  done   ┌─────┴───┐
       │ IDLE ├────────►│ COUNT_IN├────────►│ PLAYING │
       └──▲───┘         └────┬────┘         └──┬───▲──┘
          │                  │ stop            │   │
          │                  ▼                 │   │ resume
          │               (IDLE)         pause │   │
          │                                    ▼   │
          │                              ┌─────────┴─┐
          └────────── stop ──────────────┤  PAUSED   │
                                         └───────────┘
   PLAYING ──timer expires──► IDLE
   PLAYING ──focus lost (and not ignoring focus)──► PAUSED
```

- `COUNT_IN` shows what is left of it, counting down to 1, in place of the Pause button, so it is
  obvious what is happening (`TM-5`). In beats: 4, 3, 2, 1. In bars, bar and beat: 4.4, 4.3, 4.2,
  4.1, 3.4 … 1.1 in 4/4, so the first number is the length that was set. On the first beat of bar 1 the Pause button comes back.
- Bar/beat counters, the elapsed time and the timer do **not** advance during `COUNT_IN`.
- The counters and the elapsed time stand still in `PAUSED`. Every entry into `IDLE` returns them
  to 1 and 00:00, unless `keep_counters_after_stop` is on; then they keep their final values until
  the next play (`TM-9`).
- A pause landing exactly on a beat must not advance the timer.
- The pause button is present whenever playing, even with no timer set.
- From `COUNT_IN`, `PLAYING` or `PAUSED`, opening Preferences, or switching
  between the Metronome and Pattern tabs, goes to `IDLE` like Stop
  ([ADR-0023](../adr/0023-previews-only-while-stopped.md)).
- These are the states the screen shows. The engine has no `COUNT_IN` of its own: a count-in is
  the beats before bar 1. The screen tells the four states apart, and works out what is left of a
  count-in, from the frames that have sounded ([ENGINE.md §7](../ENGINE.md)).

Live mode adds an item cursor over a setlist, and one more state.

### 3.1 `WAITING` (live mode only)

The silence between two items, when the setlist has a pause between items of more than 0 seconds
(`TM-10`). The engine is stopped meanwhile: the count is the app's own, not the
engine's ([ADR-0020](../adr/0020-live-mode-switches-presets-in-one-run.md)).

```
   PLAYING ──timer of an item expires, an item follows, pause > 0──► WAITING
   WAITING ──count reaches 0──► COUNT_IN        (PLAYING if the item has no count-in)
   WAITING ──Pause, or focus lost──► PAUSED     (the count stands still)
   PAUSED (from WAITING) ──Play──► COUNT_IN     (the marked item at once; what was left is dropped)
   WAITING ──⏮, ⏭ or a row──► COUNT_IN          (that item at once, with no pause)
   WAITING ──Stop──► IDLE
```

- **The cursor moves at the start of the wait,** to the item that follows. The highlighted row is
  the one that is coming, so ⏮ goes to the item that has just ended and ⏭ skips the one that is
  waiting.
- **Display.** What is left of the pause takes the place of Beat's value, as the
  count-in does, under the label Next in, always as mm:ss (00:05, 03:00), in a smaller type so that it fits the column, in blue, set apart from the count-in's yellow (view 4.5.8). Bar, Beat and the song time are those
  of the item that follows, 1 and 00:00. The setlist time stands still.
- **Pause** freezes the count. **Play** after that does not resume it: it starts the marked item
  at once, with its count-in. This is the one place where Play after a pause does not continue
  where it stopped.
- **Stop** cancels the wait and leaves the cursor on the marked item, stopped. The setlist time
  keeps what it had, as in any Stop (`TM-7`); Stop setlist takes the setlist back to its first item.
- Opening Preferences goes to `IDLE`, as in the other states
  ([ADR-0023](../adr/0023-previews-only-while-stopped.md)).

**The `Ended` mark and `WAITING`.** The engine writes `Ended` when a timer runs out and when
`stop()` is called, and the mark does not say which. The app tells the cases apart itself, from
what it knows:

| What the app knows when it sees `Ended` | What follows |
|---|---|
| It called `stop()` (the user pressed Stop, or a screen change did) | `IDLE` |
| A timer ran out and no item follows | `IDLE`: the end of the setlist |
| A timer ran out, an item follows and the pause is more than 0 | `WAITING` |
| A timer ran out, an item follows and the pause is 0 | No `Ended` at all: the app armed that item with `startPreset(…, EndOfPreset)` and the run goes on |

A jump made with ⏮, ⏭ or a row while the item plays leaves a preset pending in the engine
(`startPreset(…, EndOfBar)`). When the timer is reached the engine switches to it at the end of the
bar and writes no `Ended`, so no pause is made. The app only starts a pause when nothing is
pending.

A timer in seconds with a pause cuts the item at that exact frame, even in the middle of a bar, as
the last item of a setlist does (`TM-7`); a timer in bars ends at the end of its last bar.

---

## 4. Editors and playback

### 4.1 Rhythm editor (advanced)

Opened from the Pattern view by tapping the mini-grid or with the chevron ∨, which hides the
controls as it does in the Metronome view (`MO-3`, §2.2); ∧ goes back, and so does **×** at the
top right, where a window has its ×, on every platform. From the preset editor in
Pattern mode, a tap on its mini-grid opens it over that screen, full screen with ← and no bottom
bar, and no ×: ← goes back; the grid is saved with the preset's Save (views 2.1, 4.3.1.1). Across
the top: **Reset** (↺) at the left and **Mixer** beside it, which opens the Volume & mixer sheet
(4.2) over the editor; on the web they sit at the left of the editor's bar, in the same order.
Polyrhythm is not repeated here: it stays in the Pattern view's action row. Three rows — A accent, B beat,
C subdivision, each in its sound colour — and one column per subdivision slot, grouped by beat.
The grid is always one line: it scrolls sideways when the bar does not fit, with the A/B/C labels
pinned on the left, and a cell's size does not depend on the number of beats or clicks. The pinned
column takes the colour of what is behind the grid (the screen, a window or a card), so it is not
seen as a strip, on the three platforms. On the web
a cell is 6 % of the window's shorter side, never under 24 px, or 44 px by touch, and the mouse
wheel moves the grid sideways
([ADR-0058](../adr/0058-long-bar-editor-one-line-mini-grid-blocks.md)).

- **Following the playhead.** While playing, the grid scrolls by itself so the playhead never
  leaves the screen. When the playhead reaches the last beat that is fully visible, the grid
  scrolls so that beat becomes the first one shown; it moves a beat group at a time, so a beat's
  cells are never split across the edge. When the bar starts again it scrolls back to beat 1.
  The scroll is animated and driven by the same clock as the playhead
  ([ENGINE.md §7](../ENGINE.md)); like the playhead, it stays animated when the system reduces
  motion (§8, Motion).
- If the user scrolls by hand while playing, to edit another part of the bar, following stops.
  It starts again when the playhead comes back into view, or on the next play.
- The mini-grid of the Pattern view always fits the screen width and never scrolls: a long bar goes
  in blocks (§2.2).

- Tapping a cell turns that row's sound on or off in that slot. A slot can hold any
  combination, all three included, or nothing.
- Beats and clicks per beat are set here too. Cells whose position still exists keep their
  sounds — going from 2 to 4 clicks keeps both; going from 3 to 2 keeps only the first — and new
  cells play the subdivision sound, C ([ADR-0019](../adr/0019-flexible-beat-cells.md)).
- Reset, the ↺ at the top left, returns the grid to the standard pattern (DOMAIN.md §5.2), with no
  confirmation and the same Undo snackbar as the action row's Reset (§2.2, view 2.1.1).
- Its Play is the normal Play: it plays the pattern being edited, the playhead scrubs the bar, and
  an edit applies at the next click ([ADR-0023](../adr/0023-previews-only-while-stopped.md),
  [ADR-0017](../adr/0017-rhythm-changes-at-next-click.md)). Tapping a row name auditions its
  sound, only while stopped (ADR-0023).

Must close cleanly with the system back gesture on every supported Android version, and must survive rotation without losing edits.

### 4.2 Sheets (timer, tempo trainer, mixer, polyrhythm, BPM entry)

Modal bottom sheets. Settings apply **on change**, not on a confirm button, and the system
back gesture must not discard them.

The polyrhythm generator is the one exception: it replaces the whole advanced pattern with no
undo, so nothing changes until **Generate**. Closing it any other way — swiping it down, tapping
outside it or the back gesture — discards the choices and leaves the grid as it was.

**Tempo trainer (`ST-1` to `ST-9`)**

The tempo trainer is two things, each with its own switch: the speed trainer, which moves the
tempo, and Mute bars/beats, which silences clicks. Turning a switch off keeps its values.

Speed trainer:

- Step BPM and maximum BPM as **text fields**, not slider-only; 5 and 135 BPM by default. The
  start is the current tempo. Maximum tempo is a switch, off by default: on, its field sets the
  maximum; off, the maximum is the Max BPM preference, and the field keeps its value.
- Trigger: every N bars, 1 to 99, or every N seconds, 1 to 600 (`ST-1`, `ST-2`); every 4 bars by
  default. Each unit keeps its own number, 4 bars and 30 seconds at first, so switching units
  restores it. The seconds trigger must keep working when a bar is shorter than one second. A step
  lands on a beat, so it never comes more often than once per beat: with fewer seconds than a beat
  lasts, the trainer steps at every beat.
- Shape: up, down, or up-then-down (`ST-4`); up by default.
- Switching it off while playing leaves the tempo where it is. Changing the tempo by hand while it
  runs keeps the next step where it was, with the new tempo as its base
  ([ADR-0022](../adr/0022-speed-trainer-split-app-engine.md)).

Mute bars/beats, three checkboxes that can be combined; a click is silent if any of them mutes it:

- Regular bars: play N bars, then mute M, over and over (`ST-7`). N and M from 1 to 99; 3 and 1 by
  default.
- Random bars: mute bars at random, up to a percentage of the time (`ST-8`): 5 to 95 %, in steps of
  5; 20 % by default.
- Random beats: the same with single beats (`ST-9`).
- Random bars and Random beats each have **Increase over**: Off, 30 s, 1 m, 2 m or 5 m. Off applies
  the percentage from the start; any other value rises to it from 0 % over that time. Ticking the
  box or changing its time while playing starts the rise again from 0 %; changing only the
  percentage keeps the rise where it was, towards the new value.
- A checkbox's controls show only while it is ticked. Unticking keeps their values.
- While playing, ticking a box or changing a value applies from the next bar (Regular bars,
  Random bars) or the next beat (Random beats). Unticking the box that silences what is sounding,
  or switching Mute bars/beats off, brings the sound back at the next click. Changing N or M
  starts Regular bars' cycle again, with its N bars first
  ([ADR-0025](../adr/0025-mute-one-seed-a-die-per-number.md)).

Also in the sheet:

- Count-in: optional, in bars or beats (`TM-5`). It is not part of the tempo trainer, and Mute
  bars/beats never silences it.
- The tempo trainer icon shows an unmistakable active state whenever either switch is on: "my BPM
  keeps changing by itself" is a common support question (`ST-5`).

**Timer (`TM-1` to `TM-7`)**

- Count-in: a switch and, while it is on, a length field, 1 to 99 bars or beats (`TM-5`). In bars
  the first beat of each bar is accented; in beats none is. The count-in can also be
  set from the tempo trainer; both places edit the same setting.
- Stop after: a switch and, while it is on, 1 to 9999 bars or a time as mm:ss, up to 99:59 (`TM-1`,
  `TM-2`). Off, playback never stops by itself. 00:00 means no time is set: the field starts there,
  and the timer is not armed.
- Turning a switch off keeps its values, so turning it back on restores them. An empty or invalid
  entry is rejected and the old value kept.
- No elapsed-time switch here: elapsed time is a preference (`TM-4`,
  [PREFERENCES.md](../PREFERENCES.md#elapsed-time)).
- The pause button is available whenever playing, even with no timer set (`TM-6`).

**Volume & mixer (`SN-3`, `SN-4`, `SN-5`)**

- The mute toggle (`SN-5`). It is the only mute control; the main screen has none (§2.2).
- Master volume slider. Range runs from silence to a boost above 100 % (`SN-4`).
- Mixer: one fader per click type — accent, beat, subdivision (`SN-3`), each 0 to 150 %, 100 % by
  default. Tapping a click type's
  name plays that sound so the user can hear it while adjusting, only while stopped: while playing
  or paused the tap does nothing, and the fader is heard on the running clicks
  ([ADR-0023](../adr/0023-previews-only-while-stopped.md)). Opening the sheet does not stop
  playback. The faders do not reach the count-in: it plays at the master volume, so a fader at
  0 % never leaves a start without its count-in.
- **Restore mixer**, a small restore icon to the right of the sheet's title, in both modes. It sets the click faders
  (accent, beat and subdivision; A, B and C in Pattern mode) back to 100 %, at once and with no
  confirmation, as Reset does: a snackbar offers Undo, which brings the previous levels back
  (§2.2, `MO-5`). It does not touch Master or Mute: those are the volume and the mute, not the mixer.
  The button is greyed out while every fader already sits at 100 %.

**Polyrhythm generator (`MO-4`)**

- Picker A is the pulse, in beats per bar. Picker B is a voice in clicks per bar. Picker C is an
  optional voice: its default is "-", which leaves it out and gives a two-voice polyrhythm. Read as
  "clicks over beats": 3 over 4, or 3 and 5 over 4. The sheet shows the clicks per beat,
  lcm(A, B, C) ÷ A, which must be 16 or less; with C left out, the lcm is of A and B.
- Only combinations that fit the grid are offered (DOMAIN.md §5.3).
- Generating writes the result into the advanced grid, replacing the advanced pattern, and
  switches to advanced mode. There is no undo. Closing the sheet without Generate changes nothing
  (above).
- Opened by the Polyrhythm button in the Pattern tab's action row (§2.2). Voice A, B and C take
  rows A, B and C, in the order of the pickers (§12, item 3).

### 4.3 Preset editor (`PR-1`)

Same controls as the main screen: title, mode switch, visual metronome, BPM controls,
beats/clicks dropdowns, tap tempo, start/stop, and a save button. Saving stores the preset's full
state — tempo, metre, subdivision, accents, mode, tempo trainer and timer settings — under its
name (`PR-1`). Sound is global and not part of a preset.

### 4.4 Sound rows (`SN-1`, `SN-2`, `SN-6`, `SN-9`)

Global: the same sound for every preset ([PREFERENCES.md §2](../PREFERENCES.md#2-sound)). Not a
screen of its own: Sound set, Custom sound, My sounds and Panning are rows of the Sound group of
Preferences (§9, view 5.2), each opening its own screen or dialog.
Opening it stops playback, so the previews below never sound over the metronome; tickwave plays
them ([ADR-0023](../adr/0023-previews-only-while-stopped.md)).

- **Preset sounds**: a single-choice list of sound sets (`SN-1`), in two groups: **Built in**,
  and **My sets**, the ones saved from Custom sound, each with ⋮ (Rename, Copy to Custom,
  Delete with Undo); the list ends with **Custom**
  ([ADR-0032](../adr/0032-custom-sound-saved-as-sets.md), [views.md](views/views.md) 5.2.1,
  5.2.1.1). Tapping a row auditions it: its accent, beat and subdivision in a row, 250 ms apart
  (`previewSet`, ADR-0023).
- **Panning**: left, centre or right (`SN-6`). Previews must still work here.
- **Custom sounds** (`SN-2`): for each role — accent, beat, subdivision — the sound it plays, its
  pitch and its length ([ADR-0027](../adr/0027-custom-sound-recorded-sounds-and-my-sounds.md),
  [ADR-0029](../adr/0029-custom-sound-length-per-role-to-uncut.md),
  [ADR-0030](../adr/0030-pitch-keeps-length-signalsmith-stretch.md)).
  Each role shows its sound in a field, with a ▶ beside it that plays the sound with the values on
  screen, and under it its pitch slider and its length slider. A bar in the field, the ▶ and both
  sliders are in the role's sound colour ([PREFERENCES.md](../PREFERENCES.md#sound-colours)), the
  same on every platform; the values above the sliders stay blue. The pitch runs over the same notes for every
  sound, C1 to C9, every octave the same width (ADR-0066), and reads in Hz with the nearest note,
  `880 Hz (A5)` for the Woodblock; changing the pitch keeps its length. A notch marks the sound's base, at its own note
  on the scale, not in the middle; the track ends are labelled `33 Hz (C1)` and `8 372 Hz (C9)`. Under
  the track a line says "Recorded at …" and another says "The pitch can move from … to …", the
  playable part, three octaves either side of the base and within the scale. The knob can be dragged
  past it, but it settles at the nearest playable pitch. The notch catches the knob while it is
  dragged, not only when let go: within 3 dp of it with a mouse or a pen, 6 dp with a finger, the knob
  sits on the base exactly, as recorded, and leaves it when dragged further. While it sits there the
  knob glows in the sound's colour, the notch takes that colour, the value reads `880 Hz (A5) · as
  recorded`, and a phone gives a short buzz as it catches. A semitone is about 3.4 dp on a phone, so a
  finger can still choose B5 and G5 around the Woodblock's A5, a mouse A♯5 and G♯5; the arrow keys are never caught and move one
  cent at a time. The length
  runs from 5 ms to uncut, at the right end, which plays the whole sound and shows how long it
  lasts, `96 ms (uncut)`; the end moves when the sound changes, not the pitch. A tap on the field opens a
  sheet with every sound in three groups — My sounds, Metronome, Drum kit; a tap on a sound
  chooses it and plays it, and the sheet stays open until a tap outside it. The screen scrolls.
  **Save as set**, in the header, asks for a name and keeps the three roles as one of My sets,
  then selects it (5.2.2.1).
  Nothing sounds while a slider is dragged
  ([ADR-0023](../adr/0023-previews-only-while-stopped.md), [views.md](views/views.md) 5.2.2).
- **My sounds** (`SN-9`): a screen of its own (screen 23). It explains the pitch each sound was
  recorded at and gives the limits (Ogg Vorbis, up to 2 seconds); lists the user's sounds with their
  length and the pitch they were recorded at, a ▶ that plays each as recorded, a **Set pitch** button
  that opens the Recorded pitch sheet (a slider from 20 Hz to 8 kHz on a log scale, with Cancel and
  Save; the pitch is the one the sound really has, and the slider starts there), and a delete button, with Undo in a snackbar; and has a
  + that opens the file picker. A refused file gets an inline message that says why, and nothing
  is added ([PREFERENCES.md](../PREFERENCES.md#my-sounds), [views.md](views/views.md) 5.2.13).

### 4.5 Audio latency (`SE-1`)

A slider for the latency offset, with a start/stop button beside it so the user adjusts while
hearing the click. Opening Preferences stopped playback; this button starts it again here
([ADR-0023](../adr/0023-previews-only-while-stopped.md)). Above it, the name of the active output — phone speaker, wired/USB or
Bluetooth; the slider edits that output's offset only (`EN-5`). On the web it names no output, as
the browser does not say which one plays: it reads *One value for every output*, and the slider
edits that one value ([ADR-0040](../adr/0040-web-app-lit-typescript-tickwave-in-audioworklet.md) item 10). The help text says to move the
slider until the sound and the visuals line up, and mentions Bluetooth speakers and headphones as
the usual cause. The offset moves the visuals; it does not change timing accuracy (see
[ENGINE.md §6](../ENGINE.md)).

The audio buffer is not here: it is a row of its own in the Sound group (§9).

### 4.6 Setlist editor (`PR-3`, `PR-6`)

- Title field, the pause between items (`TM-10`, the same row as in Live mode, §6), a "Select
  presets" row that opens the chooser, a "Create new preset" row, and a reorderable list of the
  chosen presets (`PR-3`). Search works in the chooser (`PR-6`).
- Swipe deletes a row, including the last one (section 5).
- Save button.

---

## 5. Lists

Presets and setlists are the two tabs of Library (§2.2; screens 10 and 11). Shared behaviour:

- **Creating.** Each list has a + button at the bottom right, over the list: in Presets it opens the
  preset editor as New preset (4.3.3), in Setlists the setlist editor (4.4). Presets are also made
  with Save on the Metronome and Pattern tabs (1.11) and with Create new preset in the setlist
  editor (4.4). The + goes while selecting.
- Swipe to delete, including the **last** item, with undo via snackbar.
- Overflow menu per row: edit, copy, delete — not inline icons.
- Multi-select for bulk delete.
- Search when adding items.
- Create a preset inline while editing a setlist.
- Scroll position survives app switching.
- On a wide window the Setlists tab has two panes: the list and the chosen setlist (§2.4).
- A designed empty state, consistent across both lists.
- Deleting a preset that setlists use asks first, naming them; Delete takes it out of them and
  deletes it, with Undo (DOMAIN.md §7, 4.1.4,
  [ADR-0033](../adr/0033-deleting-a-preset-in-use-takes-it-out-of-its-setlists.md)).
- **Names** are unique, a preset's among presets and a setlist's among setlists, without regard to
  case. A name that is empty or taken cannot be saved: the field says why and Save is greyed out.
  Names the app makes up, and imported ones, get " (2)" when taken. A setlist may be saved with no
  items ([ADR-0034](../adr/0034-preset-and-setlist-names-are-unique.md)).
- **Row menu**: Edit opens the editor; Copy adds the copy right under the original, named with
  " (2)", " (3)"…; Delete deletes at once with Undo, as a swipe does (views 4.1.1, 4.2.1).
- **Swipe**: past half the width the row is deleted; before that it springs back (4.1.3).
- **Multi-select** starts with a long-press. A bar in place of the top tabs shows how many are
  selected, Select all and Delete; a tap ticks a row instead of opening it. Delete removes them
  all with one Undo; if some presets are in setlists, it asks first, once (4.1.2, 4.1.4, 4.2.2).
- **Empty**: the search goes, and the list says what is missing and how to add it; a search that
  finds nothing says so and offers to clear it (4.1.5, 4.1.6, 4.2.4).

---

## 6. Live mode

The only screen designed to be read at two metres under stage lighting.

```
┌──────────────────────────────────────┐
│  ←   Friday rehearsal        Setlist │
├──────────────────────────────────────┤
│   1 2 3 4        120        bar 7    │  beat display, oversized
├──────────────────────────────────────┤
│ ▶ 2  Second Tune               120   │  ← current row, highlighted
│   1  Opener                     72   │
│   3  Slow One                   54   │
├──────────────────────────────────────┤
│   ⏮      [ ▶ / ⏸ ]      ■      ⏭     │  previous · play/pause · stop · next
└──────────────────────────────────────┘
```

- The top area is the beat display: beat lights — the mini-grid in advanced mode — and BPM,
  plus Bar and Beat, at a size readable from across a stage. Live mode always shows the two
  counters, whatever their preferences, and never resets the bar counter: it counts the bars
  of the current item from 1 (`TM-7`, `TM-8`).
- Live mode always shows two times, whatever the elapsed time preference says (`TM-7`,
  [PREFERENCES.md](../PREFERENCES.md#elapsed-time)): the **song** time, which restarts when the
  current item changes, and the **setlist** time, smaller, which adds up every item played since
  live mode opened or since the last stop. A change of item and a pause keep the setlist time; a
  stop resets it, and so does leaving live mode. It sits beside the song time, its value in grey (view 4.5).
- A stop — the Stop key, or the end of the last item — returns Bar, Beat and both times to 1
  and 00:00. Neither Keep after stop nor the bar counter reset applies in live mode (`TM-8`,
  `TM-9`).
- **Count-in** (`TM-5`): an item with a count-in plays it whenever it starts — on Play, and when
  the item changes while playing. What is left of it takes the place of Beat's value, in yellow,
  under the label Count-in: 2.4, 2.3 … 1.1 in bars, 4, 3, 2, 1 in beats. Bar, Beat and the
  times do not advance meanwhile, and Pause is off, as there is no pause during a count-in (§3).
- **Stop after** (`TM-1`, `TM-2`): live mode shows no stop-after countdown. When an item's timer is
  reached, the next item starts at the end of that bar, with its count-in if it has one, unless
  the setlist has a pause between items: then there is a wait first (below). On the last item,
  playback stops, at the exact frame for a timer in seconds, even in the middle of a bar.
- **Pause between items** (`TM-10`): the setlist's, in whole seconds, written as mm:ss up to 59:59, 0 meaning none; the same field as Stop after's time (§4.2).
  It is edited in two places, the same row in each: in the setlist editor (§4.6), saved with the
  setlist, and in the Setlist sheet (4.5.6), in a row fixed under the sheet's title and above the
  items, so that it stays in view however long the list: the quarter rest of music notation,
  the zigzag with a curl, as the icon (not two bars, which read as the Pause key),
  the label Pause between items and the value on the right as m:ss, 0:05 or 3:00, or Off at 0. A tap
  on the row opens an mm:ss field; the value is saved when it is confirmed, with the
  keyboard's Done or a tap outside the field, with no Save button, and an empty or out-of-range
  entry is rejected and the old value kept (§4.2). It is saved with the setlist (DOMAIN §7).
  - It is read when each item starts, and again when it is changed while an item plays, so a
    change holds from the end of the item that is sounding (ADR-0020 item 10).
  - It applies only when an item's timer ends it. ⏮, ⏭ and a tap on a row move to their item at
    the end of the bar, with no pause, as above, and during the wait itself they start their item
    at once (§3.1).
  - During the wait the screen is in `WAITING` (§3.1): Next in, the seconds left, in place of
    Beat's value (4.5.8).
- **Tempo trainer:** it does not apply in live mode, neither the speed trainer nor Mute bars/beats
  ([ADR-0020](../adr/0020-live-mode-switches-presets-in-one-run.md)). The presets keep their settings for when
  they are played from the main screen.
- Each row shows position, title and BPM. The current row is highlighted.
- Rows are tappable to jump, and that is all they do: no long-press edit, and the header has no ⋮
  menu, only Setlist. Nothing on stage opens an editor by mistake; presets and the order of the
  items are edited in Library (§4.6). The pause between items is the one setting here. The items
  are listed in the Setlist sheet (4.5.6), which opens from the header; the pause between items is
  its first row (above).
- Moving the cursor while playing applies at the **next bar boundary**, not instantly; the new
  item then starts with its count-in, if it has one.
- Bottom bar: previous, play/pause, stop and next, four equal keys, play/pause in the accent
  colour.
- Pedals, keyboards and MIDI devices drive ⏮ / ⏭ / play-stop: by default the arrows, D-pad,
  Page Up/Down and Space (`EX-1`), and Shift with the arrows changes the tempo
  ([ADR-0053](../adr/0053-screen-readers-and-the-keyboard.md)); keys can be remapped (`EX-2`) and MIDI inputs assigned
  (`EX-3`) in Preferences (section 9). Key handling must not leak into text fields.
- Screen flash works here, in the colours chosen in Preferences (`VI-4`).

---

## 7. Notification

Ongoing while the metronome plays, so that the tempo can be changed from the lock screen while
another app is in front: a music app, a score. A normal notification on Android, a Live Activity on
iOS, the Media Session's controls on the web
([ADR-0064](../adr/0064-play-over-music-normal-notification-live-activity.md)), with the same words:

```
120 BPM
4 beats per bar · Metronome
[ −5 ]  [ ⏸ ]  [ +5 ]        [ Stop ]
```

The app has no time signature (DOMAIN §2), so the text gives the beats per bar, not "4/4". In
Live mode the title is the item, the text "With the band · 2 / 5 · 74 BPM", and the buttons
Previous · Pause · Next · Stop. Paused shows Play and says Paused
([views.md](views/views.md) 7.1). Stop ends it on Android and iOS; Pause keeps it.

- **Android:** a normal notification, not a media one, so a music app keeps its own player above
  it (7.1.1). Android draws its frame, the Ink circle with the logo's silhouette and the app's
  name; the app draws what is inside. Collapsed under other notifications it keeps the tempo and
  −5 · Pause · +5 (7.1.2). It is public on the lock screen, and needs the notifications
  permission on Android 13 and later; refused, the metronome plays the same. At the first Play,
  if the permission has not been granted and the rationale has not been shown, a bottom sheet
  (7.5) explains the controls — with a preview of the notification — and offers Continue (which
  launches the system permission dialog) or Not now. Either choice records that the rationale was
  shown; it never appears again. The user can grant the permission later from the Notification
  controls row in Preferences (§9, PREFERENCES.md *Notification controls*). Swiped away,
  which Android 14 allows while it plays, it stays away until the next Play, as on iOS.
- **iOS:** a Live Activity on the lock screen and at the top of the notification centre, drawn by
  the app with the logo alone (7.7, 7.7.1). With another app in front, the Dynamic Island shows the
  logo and the tempo; a touch and hold opens it with the buttons, and it never opens by itself
  (7.7.2).
- **Web:** the browser's media controls for the page's Media Session (7.8): the title and the text
  above, the logo on Ink as the artwork, and the browser's ⏮ ⏸ ⏭, ⏮ and ⏭ as −5 and +5, or the
  previous and next item in Live mode.

The skip controls are ±5 or previous/next, as `BG-2` allows. Tempo is adjustable from the lock
screen. `show_bpm_in_notification` can turn the tempo text off for devices where frequent
updates glitch. Tapping opens the app. On all three the music keeps its own player, its lock
screen controls and its headphone buttons. What the app draws inside the notification and the
Live Activity keeps the app's text sizes, as their room is fixed
([ADR-0051](../adr/0051-text-keeps-its-own-sizes.md)).

---

## 8. Cross-cutting rules

### State
One source of truth per screen, hoisted into a ViewModel, persisted continuously. Rotation,
app switching, process death and returning from a sheet must all be lossless. Most
state bugs are "a second copy of the truth went stale".

### Theming
Material 3, dark only, with the app's own palette and no dynamic colour (`VI-6`,
[ADR-0035](../adr/0035-dark-theme-only.md)). The three sound colours — accent, beat,
subdivision — are the user's choice ([PREFERENCES.md](../PREFERENCES.md#sound-colours)), tuned
for the dark theme; colour is never the only signal, except between accented and normal beat
lights ([ADR-0056](../adr/0056-accented-and-normal-lights-differ-by-colour-alone.md)).

### Text selection
The app's text cannot be selected, on every platform: it is an instrument, not a page, so a
long-press, a double click or a drag over a label, a number or a light never selects it or opens
the system's copy menu, and a long-press only shows the help card (`SE-3`). Only what is typed in
can be selected: the text fields, the number fields and the tempo typed in place (the web's BPM
strip). The native apps' text is not selectable unless made so; on the web it is turned off for
the whole page (views.md §15).

### Accessibility
- Minimum touch target 48 dp — including beat lights from 8 beats per bar, which is why the
  row turns compact and then wraps rather than shrinking below that (§2.2; a screen narrower than
  390 dp is the exception). On iOS 48 pt, not
  Apple's 44: the iPhone uses the same views. On a phone screen too short for the main tabs,
  targets go down to 44 dp or pt
  ([ADR-0061](../adr/0061-short-phone-screens-shrink-in-steps-down-to-44.md)).
- Content descriptions announce state, not just identity: "Beat 1, accented". TalkBack on
  Android and VoiceOver on iOS read the same words.
- The text keeps the app's own sizes: the system's text size is not followed, on any platform
  ([ADR-0051](../adr/0051-text-keeps-its-own-sizes.md)). The layout survives 200 % display size,
  which enlarges the whole screen.
- Full TalkBack and VoiceOver traversal of the main screen in a sensible order: tempo → metre →
  transport → actions. The bottom bar comes after the screen content.
- Every control says its name, what it is, and its state or value, in the same words on the three
  platforms, kept in `en.json`; a control that shows a value says it ("Beats per bar, 4"). The
  same order everywhere: the lights or the mini-grid, the tempo, the metre, the transport, the
  actions, the view's options; the tabs where they are seen, first on the web and last on the
  phone. The lights are buttons ("Beat 1, accented"), the tempo is adjustable ("Tempo, 74 BPM,
  Adagio"), the mini-grid a button that opens the editor ("Pattern, 7 beats, 3 clicks per
  beat"), and each cell of the rhythm editor a switch ("Beat 2, click 1, accent, on") in a grid
  moved through by rows and columns. Windows and sheets say their title as they open
  ([ADR-0053](../adr/0053-screen-readers-and-the-keyboard.md)).
- While playing, the reader announces what changes and never the beat: what the person changes
  away from the focused control ("Tempo 125", "Beats per bar, 3"), and what the app changes by
  itself: the tempo trainer ("Tempo 130, trainer"), live mode's next item ("Item 3, Blues in
  A"), the timer ending ("Timer done, stopped"). Not the count-in's numbers. Changes close
  together announce only the last, politely, without cutting the reader
  ([ADR-0053](../adr/0053-screen-readers-and-the-keyboard.md) item 11).
- Keyboard: Tab reaches every control in that order, with a focus ring always seen; Enter
  activates; the arrows belong to the focused control when it uses them, and the rhythm grid is
  one stop of Tab; Esc closes a window and the focus goes back to what opened it. The keys of the
  actions are the same on Android and the web, under one switch, *Keyboard and pedals*
  (PREFERENCES): off by default on Android, on by default on the web; Enter always presses the
  focused control. Menu › General › Keyboard shortcuts lists the keys in use, and on the web `?`
  opens it ([ADR-0053](../adr/0053-screen-readers-and-the-keyboard.md)).
- The web meets WCAG 2.2 AA, with the browser's zoom up to 200 %. On a short window the Metronome
  and Pattern tabs keep the tabs and the bar in place: the stage shrinks to the middle, no light
  or cell below 24 px (44 px by touch), and what still does not fit scrolls in the middle, so
  Play and the tempo stay in sight. 1.4.10 Reflow, at 400 %, is a known exception
  ([ADR-0052](../adr/0052-web-wcag-aa-zoom-to-200-middle-scrolls.md)).
- Contrast, on the three platforms: text reaches 4.5:1 against what is behind it, and 3:1 when
  large (24 px or more, or 18.66 px bold), as WCAG 1.4.3 and Android's and iOS's guides ask.
  Only disabled controls are dimmed below it, such as MIDI's settings while Use MIDI is off; a
  fixed value that cannot be changed, such as the 100 % of Tempo percentages, is information
  and keeps the normal colour. Greys that hold it on the dark ground: `#9a9a9a` for secondary
  text and placeholders; text on the blue of a selected tempo % button is dark (`#282725`).
  Measured on every view mock on 2026-11-30.

### Motion
Respect the system's reduced motion: Android's animation scale
(`Settings.Global.ANIMATOR_DURATION_SCALE`, "Remove animations" included), iOS's Reduce
Motion, and on the web the browser's `prefers-reduced-motion: reduce`, which follows the
system's setting. The rule is the same on the three platforms. It applies to the app's own movements: sheets and screens coming in, the tempo slider
going to a new position. It does not apply to what shows the music, which is the product and
stays as it is: the beat lights, the beat animation, and the pattern's animations, the playhead
of the mini-grid and of the rhythm editor and the grid following it (§2.2, §4.1). Those are
drawn from the playback position, not run as system animations. Screen flash is opt-in, never the default, and turning it on always shows a
photosensitivity warning first ([PREFERENCES.md](../PREFERENCES.md#screen-flash)).

### Loading (web)
The web app shows how far its start has gone (view 7.6.1); the apps have the system's splash screen
instead (7.6). The logo and "Metronomy" fill from left to right as one sweep, with the percentage
under them, and fade out over the app when it is ready.
- **What it counts** is the real start, in steps: the app's code, the database opened, the sound
  engine ready, the app drawn. Between two steps it creeps on, never past the next, so it is
  never still; what is drawn eases toward the value in about 0.2 s, so the steps do not show.
- **A quick start shows nothing**: under 800 ms the app appears with no loader. Most of a start is
  the computer's work, not the download: compiling the database and the sound engine and opening
  them, each time. So a fast connection still often takes more than 300 ms, and the loader shows only
  for a start that is slow for real.
- **Reduced motion**: the fill goes straight to each value and the loader goes without fading.
- It is drawn by `index.html` itself, before the code has loaded, and not when the page says the
  phone app or the browser cannot run Metronomy. If the start fails, its message takes its place.

### Errors
Audio device failure and import failure get inline, specific messages.
No toast that says "Error".

---

## 9. Preferences (`SE-1`, `SE-2`)

One screen with a header per group — Sound, Visuals, Playback, Controls, Layout (`SE-2`) —
showing the rows of [PREFERENCES.md](../PREFERENCES.md) in the same order. What each row does,
its control and its edge cases are defined there; names, types and defaults in
[DATA-FORMAT.md §3](../DATA-FORMAT.md).

- **Search** (`SE-6`). A search field above the groups narrows the list as each letter is typed: a
  row stays when its title or subtitle holds the words, ignoring case and accents, under its group
  header; a group with no row left goes. Rows keep working in the results. Only rows are searched,
  not what is inside the screens they open (views 5.2, 5.2.12).
- In the Sound group, Sound set, Custom sound and My sounds open their own screens (4.4), and
  Latency offset opens Audio latency (4.5). **Audio buffer** is a row of its own: Minimum, Low
  latency, Balanced or Stable, in a single-choice dialog, with one line saying that Minimum can
  cut out on some devices and that a larger buffer delays the start, never the spacing of the
  clicks (PREFERENCES *Audio buffer*, view 5.2.8, [ADR-0048](../adr/0048-no-dropout-warning-minimum-buffer-everywhere.md)). Vibration stays in the group itself, because
  Vibration only hides the sound rows.
- Tempo percentages and Key mapping open as sub-screens (screens 20 and 21).
- **MIDI** is one row of the Controls group, split as Android's Wi-Fi row: its switch turns MIDI on
  or off without leaving the list, and the rest of the row opens the MIDI screen (screen 22). There,
  Use MIDI is the main switch at the top; off, the default, the channel, the devices and the actions
  under it are greyed out and keep their values (views 5.2.7 to 5.2.7.3).
- The counters are rows of the Visuals group: Beat counter, Bar counter, Reset bar counter, then
  Elapsed time and Keep after stop. Reset bar counter shows its value — "Never" for 0 — and opens
  a number dialog.
- A row that does not apply to the device is hidden, not disabled — vibration on a device without
  a vibration motor. iOS hides Media buttons, Notification controls, and Stop on screen lock if a
  lock cannot be told apart from leaving the app; the web hides Stop on screen lock, Keep screen
  awake, Ignore audio focus, Notification controls and Media buttons
  ([ADR-0049](../adr/0049-background-playback-on-ios-and-the-web.md)).
- Long-press on any row explains it (`SE-3`).

---

## 10. Import and export (`DP-1` to `DP-3`)

- **Export**: from the Menu tab (§2.2). The user multi-selects presets and/or setlists and chooses
  export. The app produces one `.metronomy` file and hands it to the Android share sheet (`DP-1`).
  Exporting a setlist includes its presets (see
  [DATA-FORMAT.md](../DATA-FORMAT.md)). The screen has two tabs, Presets and Setlists, each
  with Select all; what is ticked is kept across tabs. A bar at the foot counts what is chosen and
  how many presets the file will hold, so the user sees that a setlist brings its own. Export is
  greyed out while nothing is ticked ([views.md](views/views.md) 5.1.1).
- **Import**: from the Menu tab, or by opening a `.metronomy` file (`DP-2`), which opens the app on
  Menu > General, where every import state shows. An "Importing" dialog with the file's name and a
  progress bar appears if the import takes more than 300 ms, and has no buttons (5.1.2).
- **Already in the library**: when some of the file's presets or setlists have an id the library
  already holds, a dialog says how many and offers Add copies, the default, or Merge, which
  replaces them ([METRONOMY-FILE.md §7](../METRONOMY-FILE.md#7-import-safety), 5.1.3). Cancel imports
  nothing.
- **Result**: a dialog says how many presets and setlists came in, how many values were adjusted
  when any were ([METRONOMY-FILE.md §6](../METRONOMY-FILE.md#6-validation)), and that parts were skipped
  when the file comes from a newer version ([METRONOMY-FILE.md §5](../METRONOMY-FILE.md#5-versioning)). Close, or Show in Library (5.1.4).
- Malformed or oversized files are rejected without a crash, and no path from the file contents
  is trusted (`DP-3`). Errors use the inline style from section 8: under the Import row, the
  file's name, why — not a Metronomy file or damaged, over 5 MB, a broken reference, over the
  limits — and "Nothing was imported." (5.1.5).
- Audio export (`SN-7`, P3) is not designed yet.

---

## 11. Help, about and onboarding (`SE-4`, `SE-5`)

- **Help & about**: the app version, a link to the user guide, a link to the privacy
  policy (`NF-8`), and a feedback contact route (`SE-5`): contact@forge.coko.uk, also the
  general contact address. Links open in the browser; the app itself makes no network requests
  (`NF-8`).
- **Help** opens on time signatures, the most common question (`ME-4`): the three numbers the
  app asks for, a table of written metres and how to set them (DOMAIN.md §2), and that Beats/bar
  alone changes nothing audible (`ME-6`). Then a tip for long-press help, the user guide (in the
  browser) and a row that replays the onboarding ([views.md](views/views.md) 5.3).
- **About**: the icon, name and version; Send feedback, which opens the email app; the privacy
  policy and the source code, in the browser; and the open-source licences (5.4), the Drum kit's
  sounds among them ([ADR-0060](../adr/0060-drum-kit-from-fluid-r3-mit.md)).
- **Donate** (Android and web only: the App Store restricts links to outside payments, so the
  iPhone app has no such row): the last row of General's App group, with a heart and ↗: it opens
  https://forge.coko.uk/donate in the browser. It is the only place the app asks: no banner,
  no reminder, nothing unlocked by it ([ADR-0011](../adr/0011-no-paid-tier.md)).
- **Onboarding** (`SE-4`): a first-run flow that introduces the two modes, the polyrhythm
  generator and the main controls. Four pages, each a still picture made of the app's own parts,
  a title and two or three sentences: the Metronome tab, the Pattern tab, polyrhythms, and
  practice with Save and Library. Skip on every page but the last, Done on the last; both end it
  for good (`onboarding_completed`). Help replays it (6).
- **Long-press help** (`SE-3`): holding any control, icon, light or preference row shows a card
  with its name and what it does, pointing at it; holding never does the control's own action
  (1.13). It stays a few seconds after the finger lets go, and a tap or a click anywhere closes it
  at once, so it never stays over what a control opens (a window, a dialog, a list, the tempo
  slider); while that is open, the control's card does not show again. The same on every
  platform; on the web it also shows on hover (views.md §15).

---

## 12. Open points

Open questions this spec does not decide yet:

1. **Beats and clicks input.** Resolved: Beats/bar and Clicks/beat are dropdowns in the stats row,
   1 to 16 each (`ME-1`, `ME-2`). No separate screen.
2. ~~**Live mode row content.**~~ Resolved: position, title and BPM only; the current item shows its
   beats per bar above, in the beat display (§6, view 4.5.6).
3. ~~**Polyrhythm generator.**~~ Resolved: Voice A writes row A, Voice B row B and Voice C row C, in
   the order of the pickers, each number in its row's colour (view 2.2, DOMAIN.md §5.3,
   [ADR-0015](../adr/0015-polyrhythm-button-in-action-row.md) for its button).
4. ~~**Beat animation.**~~ Resolved: a line under the beat lights with a ball, behind a preference
   that is off by default, in the Metronome tab only (§2.2, PREFERENCES *Beat animation*).
5. ~~**Tempo % buttons.**~~ Resolved: they take the place of the stats row while playing, with no
   swipe, and a tap animates the tempo slider (§2.2).
6. ~~**Wheel.**~~ Resolved: no wheel; `TP-2` is retired. The tempo is set by ±1 / ±5, the slider,
   Tap tempo and a long-press on the BPM readout to type it (`TP-5`, view 1.9).
7. ~~**Reset scope.**~~ Resolved: a tap resets the pattern; holding it until its ring is full, 1.5 s,
   resets the tempo too, to 120 BPM; Undo either way (§2.2).
8. ~~**Mute and flash.**~~ Resolved: no shortcut on the main screen. Mute is in the Volume sheet,
   one tap away, and the flash switch in Preferences (`SN-5`, `VI-4`).
9. ~~**Tablet and landscape.**~~ Resolved: phones are portrait only; large screens and wide
   windows show the portrait layout in a centred column; no landscape or tablet layout (§2.3,
   §2.4, [ADR-0036](../adr/0036-portrait-only-centred-column-on-large-screens.md)).
10. ~~**Setlist time in live mode.**~~ Resolved: beside the song time, in the counters row of the
    beat display, its value in grey (§6, view 4.5).
