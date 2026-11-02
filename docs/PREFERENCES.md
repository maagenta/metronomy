# Preferences

What every preference does, where it appears and how it behaves.

Names, types, allowed values and defaults are defined only in
[DATA-FORMAT.md §3](DATA-FORMAT.md#3-preferences-datastore-proto). This document explains them
and does not repeat the numbers. Requirement IDs refer to [REQUIREMENTS.md](REQUIREMENTS.md);
screen layouts are in [UI-SPEC.md](UI/UI-SPEC.md).

---

## 1. What a preference is

A preference is a **global** setting: it applies to the whole app and to every preset. It lives
in the Preferences screen (`SE-1`, `SE-2`), sometimes with a shortcut on the main screen.

- Loading a preset or moving through a setlist **never** changes a preference.
- A change applies at once, while playing too, at the points [ENGINE.md §8](ENGINE.md) defines.
  The one exception is Audio buffer, which applies at the next start.
- Preferences are not exported in `.metronomy` files. Android backup carries them to a new
  phone ([DATA-FORMAT.md §5](DATA-FORMAT.md#5-backup)).

### Not preferences

The settings below are **current state**: edited on the main screen and its sheets, and
persisted continuously so that nothing is lost on rotation or restart (`DP-6`,
[DATA-FORMAT.md §1](DATA-FORMAT.md#1-storage-split)).

| Saved with a preset — loading one replaces them | Global — no preset touches them |
|---|---|
| tempo · beats per bar · clicks per beat · accents · mode and pattern · count-in · timer · speed trainer | tempo % in use · master volume · mute · mixer |

The sound itself — sound set and custom sound — is a preference (§2), not part of a preset.

---

## 2. Sound

### Sound set

**Keys** `sound_set` · **Requirement** `SN-1` · **Control** single-choice list in Sound settings
(UI-SPEC.md §4.4). ♪ Sound on the main screen and Sounds in the drawer open the same screen.

- Chooses the timbre of every click — accent, beat and subdivision — in every mode and for
  every preset.
- The list ends with **Custom**, which plays the custom sound below instead of a built-in set.
- Changing it while playing applies at the next block; clicks already sounding finish on the old
  sound ([ENGINE.md §8](ENGINE.md)).
- An unknown id in storage — a set removed in a later version — falls back to the default.
- **Why this default:** a short, dry sound that is easy to hear against most instruments, and one
  that can be synthesised if no samples are bundled (`DI-5`).

### Custom sound

**Keys** `custom_accent_hz` · `custom_beat_hz` · `custom_subdivision_hz` · `custom_length_ms` ·
**Requirement** `SN-2` · **Control** a pitch slider for each role and one length slider, in
Sound settings, each with a preview click.

- Defines the click played when the sound set is Custom: a synthesised tone whose pitch is set
  per role — accent, beat, subdivision — and whose length is shared by all three. No audio files
  are involved, so a change costs nothing ([ENGINE.md §5](ENGINE.md)).
- Moving any slider selects Custom, so what is heard is what is being edited.
- The values are kept while another set is in use; choosing Custom again brings them back.
- **Why these defaults:** accent highest, subdivision lowest, an octave between accent and beat.
  The three roles can be told apart by pitch alone, before the mixer is touched.

### Panning

**Keys** `pan` · **Requirement** `SN-6` · **Control** three-way choice in Sound settings: left,
centre, right.

- Left or right sends every click to that channel only, so one ear stays free — one earbud in,
  or headphones half on. Centre plays both channels equally.
- Applies to everything that makes sound, editor previews included: they share one render path.
- Has no audible effect on a mono speaker.
- Three positions rather than a slider: keeping one ear free is the only use case, and the
  positions in between serve none.
- **Why this default:** anything else would leave someone who never opened the setting hearing
  only one side.

### Latency offset

**Keys** `latency_offset_speaker_ms` · `latency_offset_wired_ms` · `latency_offset_bluetooth_ms` ·
**Requirement** `EN-5` · **Control** a slider in Audio latency (UI-SPEC.md §4.5), beside a
start/stop button so it can be adjusted while listening.

- Shifts what is **seen** — beat lights, animation, screen flash, counters — against what is
  **heard**. A positive value shows each beat later, for outputs that play late; a negative one
  shows it earlier. Audio is never moved, so timing accuracy is untouched
  ([ENGINE.md §7](ENGINE.md)).
- One value per output type, applied automatically whenever the output changes: the phone's own
  speaker; wired (headphone jack, USB); Bluetooth. Any other output — HDMI, a dock — uses the
  wired value.
- Audio latency names the active output, and the slider edits that output's value only.
- All Bluetooth devices share one value, so two headsets with different delays need re-adjusting
  when swapped. Remembering each device is a possible refinement, not a requirement.
- **Why this default:** the visuals already follow the position each device reports for its
  output (ENGINE.md §7). The offset only corrects devices that report it wrongly — mostly
  Bluetooth.

### Audio buffer

**Keys** `audio_buffer_profile` · **Requirement** `EN-2` · **Control** three-way choice in Audio
latency: Low latency, Balanced, Stable.

- Sets how much audio is queued ahead of the speaker ([ENGINE.md §6](ENGINE.md)). A smaller
  buffer makes Play respond sooner; a larger one survives devices that stutter. The spacing
  between clicks is exact with all three — only the delay before the first click changes.
- Applies the next time playback starts. The output is never rebuilt mid-playback.
- After repeated dropouts the app suggests a larger buffer once, with a link to this row
  (`buffer_hint_shown`, §7). It never changes the setting by itself.
- **Why this default:** it is the size ENGINE.md §6 picks for every device, and it meets the
  `EN-2` latency target.

---

## 3. Visuals

### Animation cutoff

**Keys** `hide_animation_above_bpm` · **Requirement** `VI-3` · **Control** a slider in steps of
10, from its lowest value up to the current maximum BPM; at the top it reads "Never".

- Above this tempo the pendulum animation is hidden. The beat lights keep lighting and stay
  tappable, because they are also the accent control (`ME-5`). Screen flash has its own switch
  and is not affected.
- Compared with the **effective** tempo, after the tempo % buttons
  ([DOMAIN.md §6](DOMAIN.md)): practising at 50 % brings the animation back.
- A threshold at or above the maximum BPM never hides anything.
- **Why this default:** it equals the default maximum BPM, so nothing is hidden until the user
  raises the ceiling.

### Screen flash

**Keys** `flash_screen` · `flash_accent_color` · `flash_beat_color` · **Requirement** `VI-4` ·
**Control** a switch and two colour rows — accent and beat — that open a palette. ✦ Flash on the
main screen toggles the same switch (UI-SPEC.md §2.2).

- When on, the whole screen flashes with each beat, mirroring the beat lights: an accented beat
  flashes in the accent colour, a normal beat in the beat colour, a muted beat not at all.
  Subdivisions never flash. The same holds in every mode and in live mode.
- Each flash fades within half a beat or 150 ms, whichever is shorter, so consecutive beats stay
  distinct.
- The palette is a fixed set of named colours ([DATA-FORMAT.md §3](DATA-FORMAT.md#3-preferences-datastore-proto)).
  Names are stored, not raw colour values, so TalkBack can announce them and each colour can be
  tuned for the light and dark themes. The two colours may be the same.
- The flash follows the audio clock and the latency offset, like every other visual
  ([ENGINE.md §7](ENGINE.md)).
- **Why this default:** a full-screen flash is intrusive and can affect people with
  photosensitivity. It is something to choose, never a default (UI-SPEC.md §8). How fast it may
  flash is still open (§9).

### Bar and beat counters

**Keys** `show_beat_counter` · `show_bar_counter` · `bar_counter_reset_enabled` ·
`bar_counter_reset_bars` · **Requirement** `TM-8` · **Control** a sub-screen (UI-SPEC.md screen
18) with two switches, an auto-reset switch and a number field for its length.

- **Beat counter**: the current beat within the bar, from 1 to the beats per bar, on the main
  screen.
- **Bar counter**: bars played since Play, from 1, on the main screen and in live mode
  (UI-SPEC.md §6).
- **Auto-reset**: when on, the bar counter returns to 1 after the set number of bars — for
  counting phrases such as a 12-bar blues.
- Neither counter advances during a count-in. Both restart at 1 on every start from stopped;
  pausing keeps them.
- The length field rejects 0 and keeps its previous value (`TM-8`).
- **Why this default:** extra numbers on the main screen are clutter for most practice; people who
  count bars turn them on.

### Theme

**Keys** `theme` · **Requirement** `VI-6` · **Control** three-way choice: System, Light, Dark.

- System follows Android's dark-theme setting and changes with it.
- Dynamic colour is used on Android 12 and later with every option; there is no separate switch.
- **Why this default:** the user has already chosen light or dark for the phone.

---

## 4. Playback

### Maximum BPM

**Keys** `max_bpm` · **Requirement** `TP-1` · **Control** a slider in steps of 10.

- The top of the tempo range for the wheel, the slider, typed entry, ±1/±5, tap tempo, the
  notification's ±5 and the speed trainer. The bottom is always 1 BPM.
- A value rather than an on/off switch: the tempo slider spans the whole range, so a lower
  ceiling keeps it precise. At 900 the same slider travel covers three times as many BPM.
- Lowering it below the current tempo brings the tempo down to the new maximum.
- A preset saved above the current maximum still loads. It plays at the maximum and the app says
  so — "Saved at 420 BPM, playing at 300. Raise Maximum BPM in Preferences." The preset is not
  changed.
- Imported files keep tempos up to 900 BPM whatever this is set to
  ([DATA-FORMAT.md §4.5](DATA-FORMAT.md)).
- **Why this default:** almost all music sits below it, and it keeps the slider fine-grained.

### Start on tap tempo

**Keys** `start_on_tap_tempo` · **Requirement** `TP-7` · **Control** switch.

- On: tapping the BPM readout while stopped starts playback as soon as two taps give a tempo,
  with the next beat landing where the next tap would.
- Off: taps only set the tempo; Play starts.
- Tapping while playing re-aligns the beat either way (`TP-8`).
- **Why this default:** tapping a tempo and hearing it straight away is the quickest way to start.
  Off is for people who tap only to measure a tempo.

### Tempo percentages

**Keys** `tempo_percent_values` · **Requirement** `TP-9`, `TP-10` · **Control** a sub-screen
(UI-SPEC.md screen 19) with four number fields; 100 % is listed but cannot be edited.

- The main screen shows five buttons: the four stored values and 100 %, in ascending order
  (UI-SPEC.md §2.2). 100 % is always there, so the full tempo is one tap away.
- A button scales the tempo by its percentage. The effective tempo stays between 1 BPM and the
  maximum BPM.
- The percentage in use is current state, not a preference (§1): it survives a restart, and
  loading a preset does not change it.
- Each value must be in range, different from the other three and not 100. Anything else is
  rejected and the field keeps its previous value. Editing the value of the active button applies
  the new percentage at once.
- Values above 100 are allowed, for practising faster than the target tempo.
- **Why these defaults:** two big steps for learning a passage, then two small ones near full
  tempo, where the end of a practice session happens.

### Stop on screen lock

**Keys** `stop_on_screen_lock` · **Requirement** `BG-3` · **Control** switch.

- On: when the screen turns off — power button or timeout — playback stops (to stopped, not
  paused), whether or not Metronomy is on screen.
- Off: playback continues through the lock and is controlled from the notification (`BG-2`).
- With it on, reading music in another app works only while that app keeps the screen awake.
  Keep screen awake cannot do that for another app.
- **Why this default:** a metronome clicking away in a pocket or a bag is the worse failure.
  People who play through a locked screen turn it off once.

### Keep screen awake

**Keys** `keep_screen_awake` · **Requirement** `BG-4` · **Control** switch.

- On: the screen does not time out while Metronomy is visible and the metronome is counting in,
  playing or paused. Once stopped, the normal timeout applies.
- Works only while Metronomy is the visible app; it does not hold the screen on for other apps.
- **Why this default:** battery. The system timeout is the user's own choice until they ask
  otherwise.

### Ignore audio focus

**Keys** `ignore_audio_focus` · **Requirement** `BG-5` · **Control** switch, with help text for
the caveat below.

- Off: Metronomy asks Android for audio focus when it starts and gives it back when it stops
  ([ENGINE.md §10](ENGINE.md)). If another app takes focus — a call, a video, a music player —
  the metronome pauses and stays paused until the user resumes it (UI-SPEC.md §3). Short sounds
  such as notifications only lower the click for a moment (system ducking).
- On: Metronomy never asks for focus and keeps clicking alongside any other audio — for example,
  playing along to a recording in a music app.
- Caveat: some manufacturers stop background apps aggressively. If the click stops while another
  app plays, Metronomy has to be allowed to run in the background in the phone's battery
  settings. The row's help text says so (`BG-5`).
- **Why this default:** pausing for a phone call is what people expect from any app that makes
  sound.

### BPM in notification

**Keys** `show_bpm_in_notification` · **Requirement** `BG-2` · **Control** switch.

- On: the playback notification shows the current tempo and updates as it changes
  (UI-SPEC.md §7).
- Off: the notification shows fixed text; its buttons keep working.
- **Why this default:** changing tempo from the lock screen needs the tempo on screen. Off exists
  for devices where frequent notification updates glitch.

### Media buttons

**Keys** `hardware_media_controls` · **Requirement** `BG-7` · **Control** switch.

- On: play/pause on headphones, Bluetooth devices and car stereos starts and stops the
  metronome. Next and previous act like the notification's skip buttons (`BG-2`): next or
  previous item in live mode, ±5 BPM elsewhere.
- Off: those buttons are ignored. The notification's own buttons keep working.
- A pedal that sends media keys counts as a media button, not as a pedal (§5).
- **Why this default:** a play button on a headset is expected to work.

---

## 5. Controls

### Bluetooth pedals

**Keys** `bluetooth_pedal_controls` · **Requirement** `EX-1` · **Control** switch.

When on, keys from a pedal or a keyboard drive the setlist in live mode:

| Keys | Action |
|---|---|
| ← ↑ · Page Up · D-pad left or up | previous item |
| → ↓ · Page Down · D-pad right or down | next item |
| Space · Enter · D-pad centre | play / stop |

- Keys are never taken from a text field that has focus (UI-SPEC.md §6). Outside live mode they
  do nothing.
- **Why this default:** with a physical keyboard attached — a tablet case, a Chromebook — the
  space bar and the arrows would otherwise start and skip things unexpectedly.

---

## 6. Layout

### Tablet orientation

**Keys** `tablet_orientation` · **Requirement** `BG-9` · **Control** three-way choice: Automatic,
Portrait, Landscape. Shown only on tablets (smallest width ≥ 600 dp).

- Portrait or Landscape locks the whole app to that orientation; Automatic follows the device.
- Phones always rotate freely and ignore the stored value.
- **Why this default:** free rotation is what Android does everywhere else; locking is for a
  tablet on a music stand.

---

## 7. Internal keys

Stored with the preferences, never shown in the Preferences screen.

| Key | Meaning |
|---|---|
| `onboarding_completed` | Set when the first-run flow (`SE-4`) is finished or skipped. While it is false, the app opens on onboarding. |
| `buffer_hint_shown` | Set once the app has suggested a larger audio buffer after repeated dropouts ([ENGINE.md §6](ENGINE.md)), so the suggestion appears only once. Cleared when the user changes Audio buffer. |

---

## 8. Not covered yet

- Vibration-only mode (`SN-8`), custom key mapping (`EX-2`) and MIDI control (`EX-3`) are P3 and
  not designed. Each will add its entry here and its keys to DATA-FORMAT.md §3.
- The app language follows the system; on Android 13 and later the per-app language is set in
  system settings. There is no key for it.

---

## 9. Open points

1. **Flash rate.** With the flash on, every beat flashes. Above 180 BPM that is more than three
   flashes per second, the WCAG 2.3.1 threshold for photosensitive seizures. Choosing the colours
   helps with the red-flash part of that risk, not with the frequency. Undecided: cap the rate
   above 180 BPM, warn when the flash is turned on, or both.
