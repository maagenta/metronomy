# UI specification

Jetpack Compose, Material 3. Behaviour is normative; pixel values are indicative.

Requirement IDs (`MO-1`, `TM-5`, …) refer to [REQUIREMENTS.md](../REQUIREMENTS.md). Views follow [REQUIREMENTS.md](../REQUIREMENTS.md); anything it does not specify is left out here on purpose.

---

## 1. Screen inventory

| # | Screen | Route | Req |
|---|---|---|---|
| 1 | Main (metronome) | `metronome` | `MO-1` |
| 2 | Rhythm editor (advanced) | `editor/rhythm` | `MO-3` |
| 3 | Polyrhythm generator | sheet | `MO-4` |
| 4 | Timer | sheet | `TM-1` |
| 5 | Speed trainer | sheet | `ST-1` |
| 6 | Volume & mixer | sheet | `SN-3` |
| 7 | Sound settings | `settings/sounds` | `SN-1` |
| 8 | Preferences | `settings` | `SE-1` |
| 9 | Presets list | `presets` | `PR-5` |
| 10 | Setlists list | `setlists` | `PR-3` |
| 11 | Setlist editor | `setlists/{id}/edit` | `PR-3` |
| 12 | Live mode | `live/{setlistId}` | `PR-4` |
| 13 | Export / import | `share` | `DP-1` |
| 14 | Onboarding | `onboarding` | `SE-4` |
| 15 | Help & about | `help` | `SE-5` |
| 16 | Preset editor | `presets/{id}/edit` | `PR-1` |
| 17 | Audio latency | `settings/latency` | `SE-1` |
| 18 | Bar & beat counters | `settings/counters` | `TM-8` |
| 19 | Tempo percentages | `settings/percentages` | `TP-10` |
| 20 | Key mapping | `settings/keys` | `EX-2` |
| 21 | MIDI control | `settings/midi` | `EX-3` |

Navigation drawer: Preferences · Sounds · Import · Export · Help · Share · About.

---

## 2. Main screen

### 2.1 Phone portrait

```
┌──────────────────────────────────────┐
│ ☰     [std] [adv] [poly]    ⌸  ⋮    │  app bar: drawer, mode, save preset, overflow
├──────────────────────────────────────┤
│                                      │
│        ●    ○    ○    ○              │  beat lights — tap to cycle accent
│                                      │
│            ◗  pendulum  ◖            │  beat animation
│                                      │
├──────────────────────────────────────┤
│              ╭──────╮                │
│              │ 120  │   Allegro      │  BPM readout = TAP TEMPO pad
│              ╰──────╯                │
│                                      │
│   −5  −1   (  wheel  )   +1  +5      │  long-press wheel → type a value
│                                      │
│   ├──────────●───────────────┤       │  slider
├──────────────────────────────────────┤
│   Beats  − 4 +     Clicks  − 2 +     │  ⇄ swipe ⇄
│    [50%] [75%] [85%] [95%] [100%]    │  shown while playing
├──────────────────────────────────────┤
│      ⏱          ▶  PLAY         ⧗    │  trainer · transport · timer
├──────────────────────────────────────┤
│   🔇   🔊 Volume   ♪ Sound   ✦ Flash │  mute · volume sheet · sounds · flash
├──────────────────────────────────────┤
│   Metronome  │  Presets  │ Setlists  │  bottom nav
└──────────────────────────────────────┘
```

### 2.2 Rules

- **Mode row** shows standard and advanced as icons when width ≥ 360 dp, collapsing to a
  dropdown below that. The polyrhythm generator (4.2) sits there for now — `poly` in the
  mock — but where it is finally opened from is still open (§12). There is no drum mode.
- **Beat lights**: one per beat, up to 16. Tap cycles `ACCENT → NORMAL → MUTED → ACCENT`.
  State must be distinguishable **without colour** — filled / outlined / hollow — plus a
  content description (`NF-6`). Accented and normal beats use the accent and beat colours
  ([PREFERENCES.md](../PREFERENCES.md#sound-colours)).
- **Advanced mode** replaces the beat lights and the pendulum with a mini-grid: three rows in the
  three sound colours, one column per slot, and a playhead on the current column. Tapping it
  opens the rhythm editor (4.1).
- **Animation** hides above `hide_animation_above_bpm`. It must stay smooth at
  `beatsPerBar == 1`, a case that is easy to regress.
- **BPM readout** is the tap-tempo pad. Tapping while stopped starts playback if
  `start_on_tap_tempo`; tapping while playing re-aligns the phase (`TP-7`, `TP-8`).
- **Wheel** is the primary control: drag to change, long-press to type (`TP-5`).
  Reject non-numeric and clamp out-of-range input rather than crashing.
- **±1 / ±5** must be readable at arm's length on a music stand and must not
  double-apply on a fast double tap.
- **Beats and clicks** are set with −/+ steppers (`ME-1`, `ME-2`).
- **Control row** swaps between steppers and % buttons when playback starts, and swipes
  either way at any time (`TP-9`). The % buttons must work in **every** mode, advanced
  included. There are five: four set in Tempo percentages (section 9) and a fixed 100 %.
- **Stop-after control** (⧗) shows the countdown while the timer is armed: remaining bars or
  remaining time (`TM-3`). If elapsed time is enabled (`TM-4`), it shows elapsed time instead.
  Tapping it opens the timer sheet (4.2).
- **Bottom row**: 🔇 turns sound off and on in one tap (`SN-5`, `VI-5`). **Volume** opens the
  volume & mixer sheet (4.2). **Sound** opens Sound settings (4.4). **Flash** toggles the
  full-screen flash preference (`VI-4`).
- **Long-press any control** for a description tooltip (`SE-3`).
- Everything on this screen is reachable one-handed; `PLAY` sits in the bottom third.

### 2.3 Phone landscape

Two columns: visuals + transport on the left, wheel + steppers on the right. Beat lights stay
at the **top** of the screen, not beside the wheel.

### 2.4 Tablet

Three panes: setlists left · metronome centre · presets right.
Preference forces portrait or landscape (`BG-9`). No presets panel in portrait.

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
- Bar/beat counters and the timer do **not** advance during `COUNT_IN`.
- A pause landing exactly on a beat must not advance the timer.
- The pause button is present whenever playing, even with no timer set.

Live mode adds an item cursor over a setlist.

---

## 4. Editors and playback

### 4.1 Rhythm editor (advanced)

Opened by tapping the mini-grid on the main screen (`MO-3`). Three rows — A accent, B beat,
C subdivision, each in its sound colour — and one column per subdivision slot, grouped by beat.
The grid scrolls sideways when the bar does not fit.

- Tapping a cell turns that row's sound on or off in that slot. A slot can hold any
  combination, all three included, or nothing.
- Beats and clicks per beat are set here too. Cells whose position still exists keep their
  sounds — going from 2 to 4 clicks keeps both; going from 3 to 2 keeps only the first — and new
  cells start empty.
- Reset returns the grid to the standard pattern, converted (DOMAIN.md §5.2).
- A preview Play scrubs the bar. Tapping a row name auditions its sound.

Must close cleanly with the system back gesture on every supported Android version, and must survive rotation without losing edits.

### 4.2 Sheets (timer, trainer, mixer, polyrhythm)

Modal bottom sheets. Settings apply **on change**, not on a confirm button, and the system
back gesture must not discard them.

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
- Elapsed time: a switch that shows how long the metronome has been playing (`TM-4`).
- The pause button is available whenever playing, even with no timer set (`TM-6`).

**Volume & mixer (`SN-3`, `SN-4`, `SN-5`)**

- The same mute toggle as on the main screen (`SN-5`).
- Master volume slider. Range runs from silence to a boost above 100 % (`SN-4`).
- Mixer: one fader per click type — accent, beat, subdivision (`SN-3`). Tapping a click type's
  name plays that sound so the user can hear it while adjusting.

**Polyrhythm generator (`MO-4`)**

- Pickers for the pulse — beats per bar — and one or two more voices, read as "clicks over
  beats": 3 over 4, or 3 and 5 over 4.
- Only combinations that fit the grid are offered (DOMAIN.md §5.3).
- Accepting writes the result into the advanced grid, replacing the advanced pattern, and
  switches to advanced mode. There is no undo.
- Which voice takes which row, and where the generator is opened from, are still open (§12).

### 4.3 Preset editor (`PR-1`)

Same controls as the main screen: title, mode switch, visual metronome, BPM controls,
beats/clicks steppers, tap tempo, start/stop, and a save button. Saving stores the preset's full
state — tempo, metre, subdivision, accents, mode, trainer and timer settings — under its
name (`PR-1`). Sound is global and not part of a preset.

### 4.4 Sound settings (`SN-1`, `SN-2`, `SN-6`)

Global: the same sound for every preset ([PREFERENCES.md §2](../PREFERENCES.md#2-sound)).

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

Shared behaviour for presets and setlists:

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
  plus the bar counter when it is enabled (`TM-8`), at a size readable from across a stage.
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
- Minimum touch target 48 dp — including beat lights at 16 beats per bar, which means the
  row scrolls or wraps rather than shrinking below that.
- Content descriptions announce state, not just identity: "Beat 1, accented".
- Layout survives the largest system font and 200 % display size.
- Full TalkBack traversal of the main screen in a sensible order: mode → tempo → metre →
  transport.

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
- Bar and beat counters, Tempo percentages, Key mapping and MIDI control open as sub-screens
  (screens 18 to 21).
- A row that does not apply to the device is hidden, not disabled — tablet orientation on a
  phone, vibration on a device without a vibration motor.
- Long-press on any row explains it (`SE-3`).

---

## 10. Import and export (`DP-1` to `DP-3`)

- **Export**: from the main menu. The user multi-selects presets and/or setlists and chooses
  export. The app produces one `.metronomy` file and hands it to the Android share sheet (`DP-1`).
  Exporting a setlist includes its presets (see
  [DATA-FORMAT.md](../DATA-FORMAT.md)).
- **Import**: from the drawer, or by opening a `.metronomy` file (`DP-2`). Shows an "Importing…"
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

1. **Beats and clicks input.** Spinners (dropdowns) are the alternative; `ME-1` and `ME-2` say
   steppers, and this spec follows the requirements. Confirm before building the main screen.
2. **Live mode row content.** Section 6 shows position, title and BPM. The
   time signature is not shown. Decide whether it should be.
3. **Polyrhythm generator.** Where it is opened from — the mode row, as now, or inside advanced
   mode — and which voice takes which of the three rows (DOMAIN.md §5.3).
