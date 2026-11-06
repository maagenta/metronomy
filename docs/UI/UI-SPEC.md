# UI specification

Jetpack Compose, Material 3. Behaviour is normative; pixel values are indicative.

Requirement IDs (`MO-1`, `TM-5`, …) refer to [REQUIREMENTS.md](../REQUIREMENTS.md). Views follow [REQUIREMENTS.md](../REQUIREMENTS.md); anything it does not specify is left out here on purpose.

---

## 1. Screen inventory

| # | Screen | Route | Req |
|---|---|---|---|
| 1 | Main: standard and advanced | `metronome` | `MO-1`, `MO-2`, `MO-3` |
| 2 | Rhythm editor (advanced) | `editor/rhythm` | `MO-3` |
| 3 | Polyrhythm generator | sheet | `MO-4` |
| 4 | Timer | sheet | `TM-1` |
| 5 | Speed trainer | sheet | `ST-1` |
| 6 | Volume & mixer | sheet | `SN-3` |
| 7 | Sound settings | `settings/sounds` | `SN-1` |
| 8 | Preferences | `settings` | `SE-1` |
| 9 | Library: Presets tab | `library` | `PR-5` |
| 10 | Library: Setlists tab | `library` | `PR-3` |
| 11 | Setlist editor | `setlists/{id}/edit` | `PR-3` |
| 12 | Live mode | `live/{setlistId}` | `PR-4` |
| 13 | Export / import | `share` | `DP-1` |
| 14 | Onboarding | `onboarding` | `SE-4` |
| 15 | Help & about | `help` | `SE-5` |
| 16 | Preset editor | `presets/{id}/edit` | `PR-1` |
| 17 | Audio latency | `settings/latency` | `SE-1` |
| 18 | ~~Bar & beat counters~~ retired: rows of Preferences (§9) | — | `TM-8` |
| 19 | Tempo percentages | `settings/percentages` | `TP-10` |
| 20 | Key mapping | `settings/keys` | `EX-2` |
| 21 | MIDI control | `settings/midi` | `EX-3` |

Bottom bar: Metronome · Pattern · Library · Menu (§2.2). Metronome and Pattern share screen 1; Presets and Setlists share `library`. Menu: Preferences · Sounds · Import · Export · Help · About.

---

## 2. Main screen

The guide for this screen is [`views/1-Main.html`](views/1-Main.html)
(it opens straight from disk; see [its README](views/assets/README.md)). It fixes the layout and the values. This section
fixes the behaviour. Where they disagree, §12 says which one applies for now.

### 2.1 Phone portrait (standard mode)

```
┌──────────────────────────────────────┐
│                                      │
│       ●     ○     ⊗     ○            │  beat lights (advanced: the mini-grid)
│                                      │
│ [ -1 ]         73            [ +1 ]  │
│                74                    │  BPM readout, neighbours in grey
│ [ -5 ]         75            [ +5 ]  │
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
  - **Library**: presets and setlists, as two tabs at the top of the screen (screens 9 and 10, §5).
  - **Menu**: Preferences, Sounds, Import, Export, Help and About, the former drawer.
- **Shared layout.** Metronome and Pattern share one layout, one tempo, one volume and one action
  row. They differ in two places only: the beat lights (standard) or the mini-grid (advanced), and
  the polyrhythm button, which appears in advanced mode only. There is no drum mode.
- **Counters row** (`TM-8`, `TM-4`). Above the beat lights, or the mini-grid, and only when at
  least one of its items is on in Preferences: Time (the elapsed time), Bar and Beat, left to
  right ([PREFERENCES.md](../PREFERENCES.md#bar-and-beat-counters)). Whichever are on share the
  row; Time alone stands by itself. Time reads 00:00, minutes and seconds, and 1:00:00 from one
  hour ([PREFERENCES.md](../PREFERENCES.md#elapsed-time)). The countdown is never here: it stays
  on the timer button (`TM-3`).
- **Beat lights** (`VI-1`, `ME-5`): one per beat, up to 16. Tap cycles
  `ACCENT → NORMAL → MUTED → ACCENT`. State must be distinguishable **without colour**: filled,
  outlined or hollow, with a mute icon on muted beats. Each light has a content description
  (`NF-6`). Accent and normal beats use the accent and beat colours
  ([PREFERENCES.md](../PREFERENCES.md#sound-colours)).
  - **Layout.** A row holds at most 8 lights, and lights are never less than 48 dp apart, centre
    to centre, because they are tapped (§8, Accessibility). From 1 to 7 beats: one row with the
    screen's usual side margins; a single light is centred. From 8 beats the row becomes
    **compact**: it spans the full width, with 3 px side margins, so 8 lights get 48 dp each. From
    9 to 16 beats the lights wrap onto a second row on the same 8 columns, 24 px below the first,
    so the first row always holds beats 1 to 8. The lights never scroll.
  - **Current beat.** While playing, the light of the current beat grows and gets a white ring
    outside its own: +20 % and a 3 px ring with up to 7 beats; in a compact row +15 % and a 2 px
    ring, so it neither overlaps the next light or row nor is cut off at the screen edge. With
    one beat per bar the light is lit for the first half of each beat, so it visibly pulses.
- **Advanced view.** The mini-grid replaces the beat lights: three rows in the three sound colours,
  one column per slot, and a playhead on the current column. Tapping it opens the rhythm editor
  (4.1). The polyrhythm button appears here and only here, in the action row (below; 4.2).
- **Animation** (`VI-2`, `VI-3`). The guide has no animation area yet (§12). The cutoff still
  applies: the animation hides above `hide_animation_above_bpm`, and it must stay smooth at
  `beatsPerBar == 1`, a case that is easy to regress.
- **BPM readout** (`TP-5`). The current tempo, large, with the previous and next tempo in grey
  above and below it. Long-press to type an exact BPM. Reject non-numeric input and clamp
  out-of-range input rather than crashing. A tap on the readout does nothing. Tempo taps go to the
  Tap tempo button.
- **±1 / ±5** (`TP-4`). −1 and −5 sit on the left of the readout; +1 and +5 on the right. They must
  be readable at arm's length on a music stand and must not double-apply on a fast double tap.
- **Tempo slider** (`TP-3`). Under the marking. Spans 1 BPM to the Maximum BPM preference (`TP-1`).
  Always shown: no preference hides it.
- **Tempo marking** (`TP-11`). The Italian name for the current tempo, right-aligned above the
  slider.
- **Stats row**: Beats/bar, Clicks/beat and the Tap tempo button. The first two show their values;
  how they are changed is open (§12). Tap tempo (`TP-6`) averages recent taps into a BPM. While
  stopped, it starts playback if `start_on_tap_tempo` is on (`TP-7`). The row is shown only while
  stopped: while playing, the tempo % buttons take its place, so tap-to-realign (`TP-8`) is
  reached through a pedal, key or MIDI input mapped to Tap tempo
  ([PREFERENCES.md §5](../PREFERENCES.md#5-controls)).
- **Tempo % buttons** (`TP-9`). While playing — count-in, playing and paused — five buttons take
  the place of the stats row: the four values of the Tempo percentages preference and 100 %, in
  ascending order. Stopping brings the stats row back. There is no swipe between the two rows.
  The active button is filled; 100 % is active by default. A tap changes the tempo at once,
  phase-preserving ([ENGINE.md §8](../ENGINE.md)), and the readout shows the effective tempo. The
  tempo slider animates from the old position to the new one; the animation is visual only, the
  click does not ramp. It follows the system animation scale (§8, Motion).
- **Transport row.** The trainer is on the left, beside Play, and shows an unmistakable active
  state (`ST-5`). Play is in the centre: the largest control, in the accent colour, in the bottom
  third. The timer is on the right (`TM-1`). It shows the stop-after countdown while armed, as
  remaining bars or remaining time (`TM-3`). Elapsed time is never shown here; it is in the
  counters row (`TM-4`). Tapping it opens the timer sheet (4.2). It flashes during count-in (`TM-5`).
- **Action row**, left to right. Pattern adds Polyrhythm before Volume
  ([ADR-0015](../adr/0015-polyrhythm-button-in-action-row.md)):
  - **Save** (`PR-1`) stores the current music and practice settings as a preset.
  - **Reset** (`MO-5`) returns the active mode's pattern to its default. In standard mode, that is
    the standard pattern: accent on beat 1, the rest normal. In advanced mode, it is the standard
    pattern converted to a grid (DOMAIN.md §5.2), as the rhythm editor's Reset does. Tempo, volume,
    trainer and timer are not touched. It asks for no confirmation: it applies at once, and a
    snackbar offers Undo, which brings the previous pattern back. Its scope is open (§12).
  - **Polyrhythm** (`MO-4`), in the Pattern tab only, opens the polyrhythm generator (4.2).
  - **Volume** opens the Volume & mixer sheet (4.2). It is one volume for both modes (`SN-4`) and
    holds the only mute control (`SN-5`). In Vibration only (`SN-8`) it stays, greyed out as
    disabled, with a vibration icon in place of the speaker, and a tap does nothing.
- **Not on the main screen:** a separate mute button, a flash shortcut, a wheel and an overflow
  menu. Mute lives in the Volume sheet. The flash switch lives in Preferences (`VI-4`). The wheel
  is retired (§12).
- **Long-press any control** for a description tooltip (`SE-3`).
- Everything on this screen is reachable one-handed. Play, the transport and the action row sit in
  the lower half, above the bottom bar.

### 2.3 Phone landscape

Not in the guide, so this is provisional (§12). Two columns: visuals and transport on the left,
tempo controls and stats on the right. Beat lights stay at the **top** of the screen, not beside the
controls.

### 2.4 Tablet

Not in the guide, so this is provisional (§12). Three panes: setlists left · metronome centre ·
presets right. Preference forces portrait or landscape (`BG-9`). No presets panel in portrait.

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

- `COUNT_IN` flashes the timer button so it is obvious what is happening.
- Bar/beat counters, the elapsed time and the timer do **not** advance during `COUNT_IN`.
- The counters and the elapsed time stand still in `PAUSED`. Every entry into `IDLE` returns them
  to 1 and 00:00, unless `keep_counters_after_stop` is on; then they keep their final values until
  the next play (`TM-9`).
- A pause landing exactly on a beat must not advance the timer.
- The pause button is present whenever playing, even with no timer set.

Live mode adds an item cursor over a setlist.

---

## 4. Editors and playback

### 4.1 Rhythm editor (advanced)

Opened by tapping the mini-grid on the Pattern view (`MO-3`, §2.2). Three rows — A accent, B beat,
C subdivision, each in its sound colour — and one column per subdivision slot, grouped by beat.
The grid scrolls sideways when the bar does not fit, with the A/B/C labels pinned on the left.

- **Following the playhead.** While playing, the grid scrolls by itself so the playhead never
  leaves the screen. When the playhead reaches the last beat that is fully visible, the grid
  scrolls so that beat becomes the first one shown; it moves a beat group at a time, so a beat's
  cells are never split across the edge. When the bar starts again it scrolls back to beat 1.
  The scroll is animated, follows the system animation scale (§8, Motion) and is driven by the
  same clock as the playhead ([ENGINE.md §7](../ENGINE.md)).
- If the user scrolls by hand while playing, to edit another part of the bar, following stops.
  It starts again when the playhead comes back into view, or on the next play.
- The mini-grid of the Pattern view always fits the screen width and never scrolls.

- Tapping a cell turns that row's sound on or off in that slot. A slot can hold any
  combination, all three included, or nothing.
- Beats and clicks per beat are set here too. Cells whose position still exists keep their
  sounds — going from 2 to 4 clicks keeps both; going from 3 to 2 keeps only the first — and new
  cells start empty.
- Reset returns the grid to the standard pattern, converted (DOMAIN.md §5.2), with no
  confirmation and the same Undo snackbar as the action row's Reset (§2.2).
- A preview Play scrubs the bar. Tapping a row name auditions its sound.

Must close cleanly with the system back gesture on every supported Android version, and must survive rotation without losing edits.

### 4.2 Sheets (timer, trainer, mixer, polyrhythm)

Modal bottom sheets. Settings apply **on change**, not on a confirm button, and the system
back gesture must not discard them.

The polyrhythm generator is the one exception: it replaces the whole advanced pattern with no
undo, so nothing changes until **Accept**. Closing it any other way — swiping it down, tapping
outside it or the back gesture — discards the choices and leaves the grid as it was.

**Speed trainer (`ST-1` to `ST-7`)**

- Start, end (maximum) and step BPM as **text fields**, not slider-only.
- Trigger: every N bars or every N seconds (`ST-1`, `ST-2`). The seconds trigger must keep
  working when a bar is shorter than one second.
- Shape: up, down, or up-then-down (`ST-4`).
- Count-in: optional, in bars or beats (`TM-5`).
- Randomised muting: mute randomly chosen bars or beats, and choose which of the two to mute
  (`ST-7`).
- The trainer icon shows an unmistakable active state: "my BPM keeps changing by itself"
  is a common support question (`ST-5`).

**Timer (`TM-1` to `TM-7`)**

- Count-in: a switch and a length field, in bars or beats (`TM-5`). The count-in can also be
  set from the trainer; both places edit the same setting.
- Stop after: one of Off, N bars, or minutes and seconds (`TM-1`, `TM-2`).
- No elapsed-time switch here: elapsed time is a preference (`TM-4`,
  [PREFERENCES.md](../PREFERENCES.md#elapsed-time)).
- The pause button is available whenever playing, even with no timer set (`TM-6`).

**Volume & mixer (`SN-3`, `SN-4`, `SN-5`)**

- The mute toggle (`SN-5`). It is the only mute control; the main screen has none (§2.2).
- Master volume slider. Range runs from silence to a boost above 100 % (`SN-4`).
- Mixer: one fader per click type — accent, beat, subdivision (`SN-3`). Tapping a click type's
  name plays that sound so the user can hear it while adjusting.

**Polyrhythm generator (`MO-4`)**

- Pickers for the pulse — beats per bar — and one or two more voices, read as "clicks over
  beats": 3 over 4, or 3 and 5 over 4.
- Only combinations that fit the grid are offered (DOMAIN.md §5.3).
- Accepting writes the result into the advanced grid, replacing the advanced pattern, and
  switches to advanced mode. There is no undo. Closing the sheet without Accept changes nothing
  (above).
- Opened by the Polyrhythm button in the Pattern tab's action row (§2.2). Which voice takes which
  row is still open (§12).

### 4.3 Preset editor (`PR-1`)

Same controls as the main screen: title, mode switch, visual metronome, BPM controls,
beats/clicks steppers, tap tempo, start/stop, and a save button. Saving stores the preset's full
state — tempo, metre, subdivision, accents, mode, trainer and timer settings — under its
name (`PR-1`). Sound is global and not part of a preset.

### 4.4 Sound settings (`SN-1`, `SN-2`, `SN-6`)

Global: the same sound for every preset ([PREFERENCES.md §2](../PREFERENCES.md#2-sound)). Opened from Menu → Sounds (§2.2).

- **Preset sounds**: a single-choice list of sound sets (`SN-1`), ending with **Custom**.
  Tapping a row auditions it.
- **Panning**: left, centre or right (`SN-6`). Previews must still work here.
- **Custom sounds** (`SN-2`): pitch for each role — accent, beat, subdivision — and sound length.
  Changes are audible on the preview click.

### 4.5 Audio latency (`SE-1`)

A slider for the latency offset, with a start/stop button beside it so the user adjusts while
hearing the click. Above it, the name of the active output — phone speaker, wired/USB or
Bluetooth; the slider edits that output's offset only (`EN-5`). The help text says to move the
slider until the sound and the visuals line up, and mentions Bluetooth speakers and headphones as
the usual cause. The offset moves the visuals; it does not change timing accuracy (see
[ENGINE.md §6](../ENGINE.md)).

Below it, the audio buffer — Low latency, Balanced or Stable — with one line saying that a larger
buffer delays the start, never the spacing of the clicks.

### 4.6 Setlist editor (`PR-3`, `PR-6`)

- Title field, a "Select presets" row that opens the chooser, a "Create new preset" row, and a
  reorderable list of the chosen presets (`PR-3`). Search works in the chooser (`PR-6`).
- Swipe deletes a row, including the last one (section 5).
- Save button.

---

## 5. Lists

Presets and setlists are the two tabs of Library (§2.2; screens 9 and 10). Shared behaviour:

- A "Create new…" row sits at the top of each list.
- Swipe to delete, including the **last** item, with undo via snackbar.
- Overflow menu per row: edit, copy, delete — not inline icons.
- Multi-select for bulk delete.
- Search when adding items.
- Create a preset inline while editing a setlist.
- Scroll position survives app switching.
- A designed empty state, consistent across both lists.
- Deleting a preset that is referenced is blocked, naming what uses it (DOMAIN.md §7).

---

## 6. Live mode

The only screen designed to be read at two metres under stage lighting.

```
┌──────────────────────────────────────┐
│  ←   Friday rehearsal            ⋮   │
├──────────────────────────────────────┤
│   1 2 3 4        120        bar 7    │  beat display, oversized
├──────────────────────────────────────┤
│ ▶ 2  Second Tune               120   │  ← current row, highlighted
│   1  Opener                     72   │
│   3  Slow One                   54   │
├──────────────────────────────────────┤
│   ⏮        [ ▶ / ⏸ ]        ⏭   ⧗   │  stop-after countdown, bottom right
└──────────────────────────────────────┘
```

- The top area is the beat display: beat lights — the mini-grid in advanced mode — and BPM,
  plus the bar counter and the song time when they are enabled (`TM-8`, `TM-4`), at a size
  readable from across a stage.
- With the elapsed time on, live mode shows two times (`TM-7`,
  [PREFERENCES.md](../PREFERENCES.md#elapsed-time)): the **song** time in the beat display, which
  restarts when the current item changes, and the **setlist** time, smaller, which adds up every
  item played since live mode opened. A stop does not reset the setlist time; leaving live mode
  does. Where the setlist time sits is open (§12).
- Each row shows position, title and BPM. The current row is highlighted.
- Rows are tappable to jump; long-press edits in place.
- Moving the cursor while playing applies at the **next bar boundary**, not instantly.
- Bottom bar: previous, play/stop (largest button), next, and the stop-after control with its
  countdown (`TM-3`, `TM-7`).
- Pedals, keyboards and MIDI devices drive ⏮ / ⏭ / play-stop: by default the arrows, D-pad,
  Page Up/Down and Space/Enter (`EX-1`); keys can be remapped (`EX-2`) and MIDI inputs assigned
  (`EX-3`) in Preferences (section 9). Key handling must not leak into text fields.
- All timer information is shown in live mode.
- Screen flash works here, in the colours chosen in Preferences (`VI-4`).

---

## 7. Notification

Ongoing, from the foreground service, with a MediaSession:

```
Metronomy · 120 BPM · 4/4
[ −5 ]  [ ⏸ ]  [ +5 ]        [ Stop ]
```

The skip controls are ±5 or previous/next, as `BG-2` allows. Tempo is adjustable from the lock
screen. `show_bpm_in_notification` can turn the tempo text off for devices where frequent
updates glitch. Tapping opens the app.

---

## 8. Cross-cutting rules

### State
One source of truth per screen, hoisted into a ViewModel, persisted continuously. Rotation,
app switching, process death and returning from a sheet must all be lossless. Most
state bugs are "a second copy of the truth went stale".

### Theming
Material 3, dynamic colour on Android 12+, light / dark / system (`VI-6`). The three sound
colours — accent, beat, subdivision — are the user's choice
([PREFERENCES.md](../PREFERENCES.md#sound-colours)), each tuned for light and dark themes;
colour is never the only signal.

### Accessibility
- Minimum touch target 48 dp — including beat lights from 8 beats per bar, which is why the
  row turns compact and then wraps rather than shrinking below that (§2.2).
- Content descriptions announce state, not just identity: "Beat 1, accented".
- Layout survives the largest system font and 200 % display size.
- Full TalkBack traversal of the main screen in a sensible order: tempo → metre → transport →
  actions. The bottom bar comes after the screen content.

### Motion
Respect `Settings.Global.ANIMATOR_DURATION_SCALE`. The beat animation is the product and
stays, but screen flash is opt-in, never the default, and turning it on always shows a
photosensitivity warning first ([PREFERENCES.md](../PREFERENCES.md#screen-flash)).

### Errors
Audio device failure and import failure get inline, specific messages.
No toast that says "Error".

---

## 9. Preferences (`SE-1`, `SE-2`)

One screen with a header per group — Sound, Visuals, Playback, Controls, Layout (`SE-2`) —
showing the rows of [PREFERENCES.md](../PREFERENCES.md) in the same order. What each row does,
its control and its edge cases are defined there; names, types and defaults in
[DATA-FORMAT.md §3](../DATA-FORMAT.md).

- In the Sound group, the rows open Sound settings (4.4) and Audio latency (4.5) as their own
  screens. Vibration stays in the group itself, because Vibration only hides Sound settings.
- Tempo percentages, Key mapping and MIDI control open as sub-screens (screens 19 to 21).
- The counters are rows of the Visuals group: Beat counter, Bar counter, Reset bar counter, then
  Elapsed time and Keep after stop. Reset bar counter shows its value — "Never" for 0 — and opens
  a number dialog.
- A row that does not apply to the device is hidden, not disabled — tablet orientation on a
  phone, vibration on a device without a vibration motor.
- Long-press on any row explains it (`SE-3`).

---

## 10. Import and export (`DP-1` to `DP-3`)

- **Export**: from the Menu tab (§2.2). The user multi-selects presets and/or setlists and chooses
  export. The app produces one `.metronomy` file and hands it to the Android share sheet (`DP-1`).
  Exporting a setlist includes its presets (see
  [DATA-FORMAT.md](../DATA-FORMAT.md)).
- **Import**: from the Menu tab, or by opening a `.metronomy` file (`DP-2`). Shows an "Importing…"
  message with a progress bar.
- Malformed or oversized files are rejected without a crash, and no path from the file contents
  is trusted (`DP-3`). Errors use the inline style from section 8.
- Audio export (`SN-7`, P3) is not designed yet.

---

## 11. Help, about and onboarding (`SE-4`, `SE-5`)

- **Help & about**: the app version, a link to the user guide, a link to the privacy
  policy (`NF-8`), and a feedback contact route (`SE-5`). Links open in the
  browser; the app itself makes no network requests (`NF-8`).
- **Onboarding** (`SE-4`): a first-run flow that introduces the two modes, the polyrhythm
  generator and the main controls.

---

## 12. Open points

Open questions this spec does not decide yet:

1. **Beats and clicks input.** The guide shows Beats/bar and Clicks/beat as values only, with no
   steppers or spinners. `ME-1` and `ME-2` say steppers, and this spec follows the requirements.
   Confirm before building the main screen.
2. **Live mode row content.** Section 6 shows position, title and BPM. The time signature is not
   shown. Decide whether it should be.
3. **Polyrhythm generator.** Its button is in the Pattern tab's action row (§2.2,
   [ADR-0015](../adr/0015-polyrhythm-button-in-action-row.md)). Still open: which voice takes which
   of the three rows (DOMAIN.md §5.3).
4. **Beat animation.** The guide has no pendulum or animation area. `VI-2` is kept. Decide where
   the animation goes, or whether it is dropped.
5. ~~**Tempo % buttons.**~~ Resolved: they take the place of the stats row while playing, with no
   swipe, and a tap animates the tempo slider (§2.2).
6. **Wheel.** The guide has no wheel, so `TP-2` is retired and tempo is set by the ±1 / ±5 buttons
   and the slider. `TP-5` now uses long-press on the BPM readout only. Confirm.
7. **Reset scope.** Reset (§2.2) resets only the active mode's pattern. Decide whether it should
   also reset tempo or meter. Confirmation is settled: none, and an Undo snackbar follows (§2.2).
8. **Mute and flash.** The main screen has no one-tap mute (it is in the Volume sheet only) and no
   flash shortcut. `SN-5` is changed to match. Confirm, or add a shortcut back.
9. **Tablet and landscape.** The guide covers phone portrait only. §2.3 and §2.4 must be redone to
   fit the bottom bar.
10. **Setlist time in live mode.** Where the second time goes (§6): in the header beside the
    setlist name, in the beat display under the song time, or in the bottom bar.
