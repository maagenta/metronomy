# UI specification

Jetpack Compose, Material 3. Behaviour is normative; pixel values are indicative.

---

## 1. Screen inventory

| # | Screen | Route | Req |
|---|---|---|---|
| 1 | Main (metronome) | `metronome` | `MO-1` |
| 2 | Rhythm editor (advanced) | `editor/rhythm` | `MO-3` |
| 3 | Polyrhythm setup | sheet | `MO-4` |
| 4 | Timer | sheet | `TM-1` |
| 5 | Speed trainer | sheet | `ST-1` |
| 6 | Volume & mixer | sheet | `SN-3` |
| 7 | Sound settings | `settings/sounds` | `SN-1` |
| 8 | Preferences | `settings` | `SE-1` |
| 9 | Presets list | `presets` | `PR-5` |
| 10 | Songs list | `songs` | `PR-5` |
| 11 | Song editor | `songs/{id}/edit` | `PR-2` |
| 12 | Setlists list | `setlists` | `PR-3` |
| 13 | Setlist editor | `setlists/{id}/edit` | `PR-3` |
| 14 | Live mode | `live/{setlistId}` | `PR-4` |
| 15 | Song playback | `songs/{id}/play` | `PR-2` |
| 16 | Export / import | `share` | `DP-1` |
| 17 | Onboarding | `onboarding` | `SE-4` |
| 18 | Help & about | `help` | `SE-5` |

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
│   [ 50% ] [ 75% ] [ 90% ] [ 100% ]   │  shown while playing
├──────────────────────────────────────┤
│      ⏱          ▶  PLAY         ⧗    │  trainer · transport · timer
├──────────────────────────────────────┤
│   🔊 Volume   ♪ Sound   ✦ Flash      │
├──────────────────────────────────────┤
│  Metronome │ Presets │ Songs │ Lists │  bottom nav          
└──────────────────────────────────────┘
```

### 2.2 Rules

- **Mode row** shows the three modes as icons when width ≥ 360 dp, collapsing to a dropdown
  below that (6.6.0). There is no drum mode — see [FEATURES.md §15](FEATURES.md).
- **Beat lights**: one per beat, up to 16. Tap cycles `ACCENT → NORMAL → MUTED → ACCENT`.
  State must be distinguishable **without colour** — filled / outlined / hollow — plus a
  content description (`NF-6`).
- **Animation** hides above `hide_animation_above_bpm`. It must stay smooth at
  `beatsPerBar == 1`, a case the original had to fix twice (3.0.1, 6.12.0).
- **BPM readout** is the tap-tempo pad. Tapping while stopped starts playback if
  `start_on_tap_tempo`; tapping while playing re-aligns the phase (`TP-7`, `TP-8`).
- **Wheel** is the primary control: drag to change, long-press to type (`TP-5`).
  Reject non-numeric and clamp out-of-range input rather than crashing (4.4.0).
- **±1 / ±5** must be readable at arm's length on a music stand (4.3.0) and must not
  double-apply on a fast double tap (3.5.1).
- **Control row** swaps between steppers and % buttons when playback starts, and swipes
  either way at any time (`TP-9`). The % buttons must work in **every** mode, advanced
  included (6.0.8).
- **Long-press any control** for a description tooltip (`SE-3`).
- Everything on this screen is reachable one-handed; `PLAY` sits in the bottom third.

### 2.3 Phone landscape

Two columns: visuals + transport on the left, wheel + steppers on the right. Beat lights stay
at the **top** of the screen, not beside the wheel (fixed in 4.9.0).

### 2.4 Tablet

Three panes: setlists left · metronome centre · presets right (6.0.4).
Preference forces portrait or landscape (`BG-9`). No presets panel in portrait (4.2.0).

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

- `COUNT_IN` flashes the timer button so it is obvious what is happening (6.7.0).
- Bar/beat counters and the timer do **not** advance during `COUNT_IN`.
- A pause landing exactly on a beat must not advance the timer (6.10.1).
- The pause button is present whenever playing, even with no timer set (4.8.0, 4.9.0).

Song mode adds a section cursor with auto-advance at bar boundaries and optional loop (4.3.0).
Live mode adds an item cursor over a setlist.

---

## 4. Editors

### 4.1 Rhythm editor (advanced)

Opened by tapping the pattern area on the main screen. A grid: one row per beat,
`clicksPerBeat` cells per row. Tapping a cell cycles its emphasis. A preview Play scrubs the
bar. Tapping a sound name auditions it (6.5.0).

Must close cleanly with the system back gesture — the original broke exactly this on Android 12
(6.0.7) — and must survive rotation without losing edits (4.6.0).

### 4.2 Sheets (timer, trainer, mixer, polyrhythm)

Modal bottom sheets. Settings apply **on change**, not on a confirm button, and the system
back gesture must not discard them — a bug the original shipped in 4.2.0.

Speed trainer fields: start / end / step BPM as **text fields** (3.2.0), trigger (every N bars
or N seconds), shape (up / down / up-then-down), optional count-in, optional randomised muting
. The trainer icon shows an unmistakable active state: "my BPM keeps changing by itself"
is the original's most common support question (`ST-5`).

---

## 5. Lists

Shared behaviour for presets, songs, setlists and exercises:

- Swipe to delete, including the **last** item (4.4.0), with undo via snackbar.
- Overflow menu per row: edit, copy, delete (6.9.0) — not inline icons.
- Multi-select for bulk delete (5.5.0).
- Search when adding items (4.5.0).
- Create a preset inline while editing a song or setlist (4.8.0).
- Scroll position survives app switching (4.5.0).
- A designed empty state, consistent across all four lists (4.6.0).
- Deleting a preset that is referenced is blocked, naming what uses it (DOMAIN.md §7).

---

## 6. Live mode

The only screen designed to be read at two metres under stage lighting.

```
┌──────────────────────────────────────┐
│  ←   Friday rehearsal            ⋮   │
├──────────────────────────────────────┤
│   Opener                 72 · 6/8    │
│ ▶ Second Tune           120 · 4/4    │  ← current row, highlighted
│   Slow One               54 · 3/4    │
├──────────────────────────────────────┤
│                                      │
│              1 2 3 4                 │  beat lights, oversized
│                 120                  │
│              bar  7                  │
│                                      │
├──────────────────────────────────────┤
│    ⏮          ▶ / ⏸           ⏭     │
└──────────────────────────────────────┘
```

- The current row is highlighted the same way song mode highlights sections (6.9.0).
- Rows are tappable to jump (6.2.0); long-press edits in place (6.2.0).
- Moving the cursor while playing applies at the **next bar boundary**, not instantly.
- Bluetooth pedals drive ⏮ / ⏭ / play-stop via arrow, d-pad, page-up/down and space/enter
  (6.1.0, 6.8.0). Key handling lives here and must not leak into text fields.
- All timer information is shown in live mode (4.2.0).
- Screen flash works here and in song mode, in blue (6.12.0).

---

## 7. Notification

Ongoing, from the foreground service, with a MediaSession:

```
Metronomy · 120 BPM · 4/4
[ −5 ]  [ ⏸ ]  [ +5 ]        [ Stop ]
```

Tempo is adjustable from the lock screen (3.7.0). `show_bpm_in_notification` can turn the
tempo text off for devices where frequent updates glitch (3.8.0). Tapping opens the app.

---

## 8. Cross-cutting rules

### State
One source of truth per screen, hoisted into a ViewModel, persisted continuously. Rotation,
app switching, process death and returning from a sheet must all be lossless. The original's
state bugs (4.4.1, 4.8.1, 4.3.1, 6.0.9) were all "a second copy of the truth went stale".

### Theming
Material 3, dynamic colour on Android 12+, light / dark / system (`VI-6`). Accent colours
echo the original's orange = accent, yellow = normal, but colour is never the only signal.

### Accessibility
- Minimum touch target 48 dp — including beat lights at 16 beats per bar, which means the
  row scrolls or wraps rather than shrinking below that.
- Content descriptions announce state, not just identity: "Beat 1, accented".
- Layout survives the largest system font (1.2.3) and 200 % display size.
- Full TalkBack traversal of the main screen in a sensible order: mode → tempo → metre →
  transport.

### Motion
Respect `Settings.Global.ANIMATOR_DURATION_SCALE`. The beat animation is the product and
stays, but screen flash is opt-in and never the default.

### Errors
Audio device failure and import failure get inline, specific messages.
No toast that says "Error".
