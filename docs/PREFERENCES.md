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
  The exceptions are Audio buffer and the sound (sound set and custom sound), which apply at the next
  start ([ADR-0018](adr/0018-sound-changes-at-next-start.md)).
- Opening Preferences stops playback
  ([ADR-0023](adr/0023-previews-only-while-stopped.md)), so a change made there is heard, or seen,
  from the next start. Audio latency is the exception: its own start/stop button plays while its
  slider is moved.
- Preferences are not exported in `.metronomy` files. Android backup carries them to a new
  phone ([DATA-FORMAT.md §5](DATA-FORMAT.md#5-backup)).

### Not preferences

The settings below are **current state**: edited on the main screen and its sheets, and
persisted continuously so that nothing is lost on rotation or restart (`DP-6`,
[DATA-FORMAT.md §1](DATA-FORMAT.md#1-storage-split)).

| Saved with a preset — loading one replaces them | Global — no preset touches them |
|---|---|
| tempo · beats per bar · clicks per beat · accents · mode and pattern · count-in · timer · tempo trainer | tempo % in use · master volume · mute · mixer |

The sound itself — sound set and custom sound — is a preference (§2), not part of a preset.

The current state keeps the standard and the advanced pattern at once, so switching modes loses
neither ([DOMAIN.md §6](DOMAIN.md)).

---

## 2. Sound

### Sound set

**Keys** `sound_set` · `my_sets` · **Requirement** `SN-1` · **Control** single-choice list in a
screen of its own, opened by the Sound set row of Preferences, in two groups (UI-SPEC.md §4.4, views 5.2.1).

- Chooses the timbre of the three sounds every click is made of — accent, beat and subdivision —
  in every mode and for every preset. Each set has exactly those three, told apart by pitch or
  timbre and not only by volume, because in advanced mode any of them can sound anywhere.
- **The built-in sets** are one per sound of Custom sound's Metronome group, in its order:
  Knock, **Woodblock**, Marimba, Beep and Ping. Each is its sound at three pitches: the accent a
  fifth up (E6), the beat as it is (A5, the sound's base) and the subdivision a fourth down (E5), so the roles are
  told apart by pitch. A set has no files of its own; it is prepared as Custom sound is
  ([ENGINE.md §5](ENGINE.md), [ADR-0047](adr/0047-built-in-sets-are-the-metronome-sounds-at-three-pitches.md), [ADR-0068](adr/0068-metronome-sounds-at-a5-woodblock-default.md)).
- The list has two groups: **Built in**, the sets that ship with the app, and **My sets**, the
  ones the user saved from Custom sound, in the order they were saved
  ([ADR-0032](adr/0032-custom-sound-saved-as-sets.md)). It ends with **Custom**, which plays the
  custom sound below as it is now, saved or not.
- **My sets.** Each is a copy of Custom's three roles — sound, pitch and length — with a name,
  made by Save as set in Custom sound. A tap selects it and plays it, like a built-in set. Its ⋮
  menu has *Rename*; *Copy to Custom*, which writes its three roles into Custom sound, selects
  Custom and opens Custom sound, with Undo in a snackbar; and *Delete*, at once, with Undo in a
  snackbar. Deleting the set in use selects the default set. To change a set: copy it to Custom,
  edit, and save it again.
- A set's name is required and unique among My sets, compared without case; an empty or taken
  name greys out Save or Rename and says why.
- Changing it while playing applies the next time playback starts; a running metronome keeps its sound
  ([ENGINE.md §8](ENGINE.md), [ADR-0018](adr/0018-sound-changes-at-next-start.md)).
- An unknown id in storage — a set removed in a later version, or one of My sets that is gone —
  falls back to the default.
- **Why this default:** Woodblock, as the owner chose by ear: a mallet on wood, clear over music and on
  a phone speaker, the same one Custom sound starts with ([ADR-0068](adr/0068-metronome-sounds-at-a5-woodblock-default.md)).

### Custom sound

**Keys** `custom_accent_sound` · `custom_beat_sound` · `custom_subdivision_sound` ·
`custom_accent_hz` · `custom_beat_hz` · `custom_subdivision_hz` · `custom_accent_length_ms` ·
`custom_beat_length_ms` · `custom_subdivision_length_ms` · **Requirement** `SN-2` · **Control** for
each role, the sound it plays, with a ▶ beside it, and under it a pitch slider and a length slider;
a bar in the field, the ▶ and both sliders are in the role's colour ([Sound colours](#sound-colours),
views 5.2.2).

- Defines the click played when the sound set is Custom: for each role — accent, beat,
  subdivision — a recorded sound, the pitch it plays at and its length
  ([ADR-0027](adr/0027-custom-sound-recorded-sounds-and-my-sounds.md),
  [ADR-0029](adr/0029-custom-sound-length-per-role-to-uncut.md),
  [ADR-0030](adr/0030-pitch-keeps-length-signalsmith-stretch.md)).
- **The sound.** A tap on it opens a sheet with every sound in three groups: My sounds (the
  user's own, below), Metronome and Drum kit (built in). A tap on a sound chooses it and plays it
  as that role will; the sheet stays open to try others, and a tap outside closes it. My sounds
  ends with a row that opens the My sounds screen.
- **The pitch.** Every sound has its own base: the pitch it was recorded at (ADR-0066). At its base
  it plays as recorded, untouched. A drum's base is its measured pitch; a Metronome sound's is A5
  (880 Hz, [ADR-0068](adr/0068-metronome-sounds-at-a5-woodblock-default.md)); a My sound's is the pitch detected when it was added, or C4 when it has no clear pitch.
  Any other pitch moves it up or down and **keeps its length**: the Woodblock at A6 sounds an octave
  higher and still lasts 180 ms. The slider runs over the same notes for every sound, C1 to C9 (33 Hz to
  8 372 Hz), every octave the same width. A sound can only be moved three octaves either side of its
  base, and within the scale: the line under the slider says where it can go. The value shows the nearest note in parentheses, `523 Hz (C5)`, and so do
  the ends of the range. Choosing a sound sets its pitch to its base.
- **A notch marks the base** on the pitch slider, at the note the sound was recorded at, with its
  pitch under it, for example `880 Hz (A5)` for the Woodblock. The notch can sit anywhere on the scale; it is
  not the middle. It catches the knob while it is dragged: within 3 dp of it with a mouse, 6 dp with
  a finger, the knob sits on the base exactly, so the sound plays as recorded, and the value says
  `· as recorded`. A semitone is about 3.4 dp on a phone, so a finger can still choose the notes a
  whole tone from the base, and a mouse or the arrow keys the ones a semitone away.
- **The length** cuts the sound, with a short fade. Its slider runs from 5 ms to **uncut**, at the
  right end, which plays the whole sound. The end shows how long the sound lasts, and so does the
  value while the knob is there: `96 ms (uncut)`. The pitch does not change it.
- A length longer than the sound plays it whole, and reads uncut. Choosing another sound keeps the
  length, so a longer sound brings the cut back. A sound of 5 ms or less has nothing to cut, and
  its slider stays at uncut.
- A change is heard at the next start; a role's ▶ plays its sound at once, with its sound, pitch
  and length as on screen. Nothing sounds while a slider is dragged
  ([ADR-0023](adr/0023-previews-only-while-stopped.md)).
- Choosing a sound or moving any slider selects Custom, so what is heard is what is being edited.
- **Save as set**, in the header, saves the three roles as they are on screen as one of My sets
  (*Sound set* above), with a name, and selects that set. Custom itself is kept, to go on editing
  ([ADR-0032](adr/0032-custom-sound-saved-as-sets.md), views 5.2.2.1).
- The values are kept while another set is in use; choosing Custom again brings them back.
- A sound that is missing — deleted from My sounds, or not brought back by a restore — plays as
  its role's default sound, in Custom and in My sets alike.
- **Why these defaults:** Woodblock in all three roles, at A5, as the owner chose: the default sound
  set's sound, to start from. Every pitch is at its base and every length uncut, so it plays exactly as made and whole,
  with nothing processed. The three roles sound alike until a pitch is moved or another sound
  chosen; the built-in sets are the ones told apart from the start.

### My sounds

**Storage** the files and their list ([DATA-FORMAT.md §3.2](DATA-FORMAT.md#32-my-sounds)) ·
**Requirement** `SN-9` · **Control** a screen of its own, from the My sounds row of the Sound group,
under Custom sound (views 5.2.13).

- The user's own sounds, to choose in Custom sound. Not a setting in itself: the screen adds and
  deletes them.
- The screen says the pitch the sound was recorded at ("Recorded at …"): at that pitch it plays as
  recorded, and the pitch of each role moves it up or down from there. The pitch is detected once,
  when the sound is added and can be corrected in the Recorded pitch sheet, from its **Set pitch** button
  (ADR-0066); a sound with no clear pitch is treated as C4. It also gives the limits: Ogg Vorbis
  files, up to 2 seconds.
- Each sound shows its name and its length, a ▶ that plays it as recorded, and a delete button.
- **+** opens Android's file picker. A file that is not Ogg Vorbis, is broken, is over 1 MB or
  decodes to more than 2 seconds is refused, with a message that says which, and nothing is added.
  A stereo file is mixed down to one channel. The name is the file's name without its extension,
  with " (2)", " (3)"… when it is already taken.
- **Delete** removes the sound at once, with Undo in a snackbar. A role of Custom sound or of one
  of My sets that used it goes back to its default sound.
- With no sounds, the screen says so and points to +.
- My sounds and My sets are not exported in `.metronomy` files, as the sound is not part of a
  preset; Android backup carries them (§1).

### Panning

**Keys** `pan` · **Requirement** `SN-6` · **Control** three-way choice, a row of the Sound group: left,
centre, right.

- Left or right sends every click to that channel only, so one ear stays free — one earbud in,
  or headphones half on. Centre plays both channels equally.
- Applies to everything that makes sound, editor previews included: they share one render path.
  Previews are clicks that tickwave renders, played through the same output
  ([ADR-0023](adr/0023-previews-only-while-stopped.md)).
- Has no audible effect on a mono speaker.
- Three positions rather than a slider: keeping one ear free is the only use case, and the
  positions in between serve none.
- **Why this default:** anything else would leave someone who never opened the setting hearing
  only one side.

### Latency offset

**Keys** `latency_offset_speaker_ms` · `latency_offset_wired_ms` · `latency_offset_bluetooth_ms` ·
`latency_offset_web_ms` ·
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
- **On the web, one value for every output** (`latency_offset_web_ms`): the browser does not say
  which output is playing, so Audio latency names none and its slider edits that one value. The
  three per-output keys are not used there ([ADR-0040](adr/0040-web-app-lit-typescript-tickwave-in-audioworklet.md) item 10).
- **Why this default:** the visuals already follow the position each device reports for its
  output (ENGINE.md §7). The offset only corrects devices that report it wrongly — mostly
  Bluetooth.

### Audio buffer

**Keys** `audio_buffer_profile` · **Requirement** `EN-2` · **Control** four-way choice in Audio
latency: Minimum, Low latency, Balanced, Stable.

- Sets how much audio is queued ahead of the speaker ([ENGINE.md §6](ENGINE.md)). A smaller
  buffer makes Play respond sooner; a larger one survives devices that stutter. The spacing
  between clicks is exact with all four — only the delay before the first click changes.
- Minimum is offered on every device. It can drop out on slow devices, and the dialog says so in
  its one line: *Minimum can cut out on some devices* ([ENGINE.md §6](ENGINE.md), [ADR-0048](adr/0048-no-dropout-warning-minimum-buffer-everywhere.md)).
- Applies the next time playback starts. The output is never rebuilt mid-playback.
- The app does not watch for dropouts and never suggests a larger buffer: it changes only when
  the user changes it ([ADR-0048](adr/0048-no-dropout-warning-minimum-buffer-everywhere.md)).
- **Why this default:** it is the size ENGINE.md §6 picks for every device, and it meets the
  `EN-2` latency target.

### Vibration

**Keys** `vibration_mode` · `vibration_strength` · **Requirement** `SN-8` · **Control** a
three-way choice — Off, With sound, Vibration only — and a strength choice — Light, Medium,
Strong. Both are rows of the Sound group in Preferences, which stay when Vibration only hides the
other sound rows. Shown only on devices with a vibration motor; strength only where the motor
can vary its strength.

- The phone pulses with each click of the accent sound — a longer pulse — and of the beat
  sound — a shorter one. The subdivision sound never pulses; at most tempos the motor cannot keep
  up with it. In standard mode this mirrors the beat lights; in advanced mode it follows the
  cells, and a cell holding both takes the longer pulse. The count-in pulses like its clicks: in
  bars the first beat of each bar takes the longer pulse; in beats none does. A bar or beat that
  Mute bars/beats silences does not pulse either (`ST-7` to `ST-9`).
- A pulse never lasts more than half a beat, so consecutive beats stay distinct at high tempos.
  Length, not strength, marks the accent, because every motor can vary its length.
- **The beat pulses for 15 ms and the accent for 30 ms**, at every tempo. Both fit under half a
  beat up to 900 BPM, where a beat is 66.7 ms: the beat leaves 52 ms still, the accent 37 ms. So
  the accent feels the same at 60 BPM as at 900, twice as long as the beat, and is never cut by
  the half-beat rule. Below about 10 ms many motors do not start; longer pulses would be cut at
  high tempos and change how the accent feels. On phones with a slow motor (ERM), which keeps
  spinning after the pulse, pulses can blur into a hum above about 600 BPM; no length fixes that.
  Strength (Light, Medium, Strong) changes the amplitude, never the length.
- **With sound**: the click and the pulse together. Mute (`SN-5`) silences the click, not the
  pulse.
- **Vibration only**: no sound at all. The other sound rows of Preferences, the volume & mixer sheet
  and mute disappear from the app (`SN-8`). The Volume button stays,
  greyed out as disabled and with a vibration icon, so the mode shows on the main screen; a tap
  does nothing. With
  nothing to hear, Metronomy never asks for audio focus, and other apps' audio does not pause it
  (§4).
- Pulses follow the sound the way the visuals do, latency offset included
  ([ENGINE.md §7](ENGINE.md)): they are placed from the frames that have sounded, never from a
  timer. In Vibration only the engine keeps running, silent, so that there are frames to follow.
  Like the click, they continue in the background and with the screen off, and Stop on
  screen lock still applies.
- Android does not time a vibration to the sample, so a pulse can land a few milliseconds off the
  beat. The accuracy guarantee (`NF-1`) is about the click; in With sound, the click is the
  reference.
- Android can turn app vibration down or off in its own settings (Vibration & haptics).
  Metronomy cannot override that; the row's help text says so.
- Wearable pulse hardware, the rest of `SN-8`, is not covered yet (§8).
- **Why these defaults:** off, because most practice is by ear and the motor costs battery and
  buzzes on a hard surface; strong, because a light pulse is lost under an instrument's own
  vibration.

---

## 3. Visuals

### Beat animation

**Keys** `beat_animation` · **Requirement** `VI-2` · **Control** a switch, off by default.

- On, a line under the beat lights, with a ball that crosses it once per beat, in time with the
  click, so the next beat can be seen coming, not only heard (views 1.4, 1.4.1).
- Only the Metronome tab shows it. The Pattern tab has the mini-grid's playhead, and Live mode
  has none, to keep its large type.
- Animation cutoff applies only while it is on; off, that row is greyed out.
- **Why this default:** the lights already show the beat, and the main screen stays clean; a user
  who wants the ball turns it on.

### Animation cutoff

**Keys** `hide_animation_above_bpm` · **Requirement** `VI-3` · **Control** a slider in steps of
10, from its lowest value up to the current maximum BPM; at the top it reads "Never".

- Applies only while Beat animation is on; off, the row is greyed out.
- Above this tempo the beat animation is hidden. The beat lights keep lighting and stay
  tappable, because they are also the accent control (`ME-5`). Screen flash has its own switch
  and is not affected.
- Compared with the tempo **after the percentage** (`tempoAfterPercent`), after the tempo % buttons
  ([DOMAIN.md §6](DOMAIN.md)): practising at 50 % brings the animation back.
- A threshold at or above the maximum BPM never hides anything.
- **Why this default:** it equals the default maximum BPM, so nothing is hidden until the user
  raises the ceiling.

### Sound colours

**Keys** `accent_color` · `beat_color` · `subdivision_color` · **Requirement** `VI-4`, `ME-5`,
`MO-3` · **Control** three colour rows — accent, beat, subdivision — beside the Screen flash
switches, each opening a palette.

- The colour of each of the three sounds wherever it is shown: the beat lights (accented and
  normal beats), rows A, B and C of the advanced grid, the screen flash, and each role of Custom
  sound: the bar in its field, its ▶ and its pitch and length sliders, on every platform.
- The palette is a fixed set of named colours ([DATA-FORMAT.md §3](DATA-FORMAT.md#3-preferences-datastore-proto)).
  Names are stored, not raw colour values, so TalkBack can announce them and each colour can be
  tuned for the dark theme, the only one ([ADR-0035](adr/0035-dark-theme-only.md)). Two sounds may share a colour; accented and normal
  beat lights then look the same ([ADR-0056](adr/0056-accented-and-normal-lights-differ-by-colour-alone.md)).
- **Why these defaults:** orange and yellow are the colours the screens are drawn in, so an accented
  beat looks the same in the lights, in row A of the grid and in the flash; green sets the
  subdivision apart from both, and from the blue of the app's buttons and links, which a blue
  subdivision would be confused with.

### Screen flash

**Keys** `flash_screen` · `flash_on_accent` · `flash_on_beat` · `flash_on_subdivision` ·
**Requirement** `VI-4` · **Control** a switch for the flash, and one switch per sound — accent,
beat, subdivision — choosing which of them flash. There is no flash shortcut on the main screen (UI-SPEC.md §2.2).

- When on, the screen's background flashes with every click of a chosen sound, in that sound's colour
  (Sound colours). A muted beat or an empty cell never flashes, and neither does a bar or beat
  that Mute bars/beats silences (`ST-7` to `ST-9`). The same holds in live mode.
- Only the background changes: the lights, numbers, buttons and bars stay on top as they are,
  so the flash never hides a control (views 1.14).
- In standard mode this mirrors the beat lights, plus the subdivisions if they are chosen. The
  colour is the beat's state, not its place: an accented beat flashes in the accent colour wherever
  it is in the bar, a normal beat in the beat colour. In
  advanced mode it follows the cells: a cell holding several chosen sounds flashes once, in the
  colour of the first in the order accent, beat, subdivision.
- Each flash fades within half the gap to the next flash or 150 ms, whichever is shorter, so
  consecutive flashes stay distinct.
- The flash follows the audio clock and the latency offset, like every other visual
  ([ENGINE.md §7](ENGINE.md)).
- Turning it on always shows a warning first, from Preferences. It says
  that the flash can trigger seizures in people with photosensitive epilepsy, above all past
  three flashes per second — the WCAG 2.3.1 threshold, reached over 180 BPM, or much sooner with
  subdivisions chosen. The flash turns on only if the user confirms; cancelling leaves it off.
- The warning appears every time, not only the first, so no key records that it was seen.
- The rate is not capped: every chosen click flashes at any tempo, so what is seen matches what is
  heard. The warning is the safeguard.
- **Why these defaults:** a full-screen flash is intrusive and can affect people with
  photosensitivity. It is something to choose, never a default (UI-SPEC.md §8). Subdivisions
  start unchosen because they multiply the rate.

### Bar and beat counters

**Keys** `show_beat_counter` · `show_bar_counter` · `bar_counter_reset_bars` · **Requirement**
`TM-8` · **Control** three rows in the Visuals group of Preferences: Beat counter and Bar counter,
two switches, then Reset bar counter, which shows "Never" for 0 or "Every N bars" and opens a
number dialog.

- **Beat counter**: the current beat within the bar, from 1 to the beats per bar, on the main
  screen.
- **Bar counter**: bars played since Play, from 1, on the main screen.
- **Reset bar counter**: the bar counter returns to 1 after this number of bars — for counting
  phrases such as a 12-bar blues. 0 means never: the counter keeps counting up.
- **Live mode** shows both counters whatever these switches say, and never resets the bar
  counter: it counts the bars of the current item from 1 (UI-SPEC.md §6, `TM-7`).
- Neither counter advances during a count-in. Pausing keeps them. A stop returns both to 1,
  unless Keep after stop is on (below).
- The field takes 0 to 999. An empty, negative or non-numeric entry is rejected and the field
  keeps its previous value (`TM-8`).
- A new value applies at once, while playing too: the counter shows the bars played since Play
  counted in groups of the new length, so it may jump.
- **Why these defaults:** extra numbers on the main screen are clutter for most practice; people
  who count bars turn them on. The reset starts at 0, never, because counting up is what a bar
  counter does unless asked otherwise.

### Elapsed time

**Keys** `show_elapsed_time` · **Requirement** `TM-4`, `TM-7` · **Control** switch in the Visuals
group of Preferences, after the bar and beat counters.

- Shows how long the metronome has been playing, in the counters row on the main screen. Live
  mode shows it whatever this switch says, as two times (below; UI-SPEC.md §2.2, §6). The timer
  button never shows it; it keeps the stop-after countdown (`TM-3`).
- Counts played time only. It starts at 00:00 on the first beat of bar 1, so the count-in is not
  counted. It stands still while paused. Every stop — the Stop button, the stop-after timer
  running out, Stop on screen lock — returns it to 00:00, unless Keep after stop is on (below).
- Independent of the timer: it runs with Stop after off, and with a timer armed both are
  shown.
- Real time, not musical time: tempo changes, the tempo % buttons and the speed trainer do not
  change its pace.
- In live mode (`TM-7`), two times, always shown:
  - **Song**: the time of the current item. It follows the rules above, except that every stop
    returns it to 00:00, as Keep after stop does not apply in live mode. It also restarts at 00:00
    whenever the item changes. While playing, that happens at the bar boundary where the next
    item starts (UI-SPEC.md §6).
  - **Setlist**: the played time of every item since live mode opened or since the last stop,
    added up. A change of item, by hand or by an item's Stop after, does not reset it, and neither
    does a pause; a stop does, and so does leaving live mode. Count-ins and pauses are not
    counted.
- Turning the switch on while playing shows the time since Play, not since the switch.
- Shown as mm:ss — 00:00 — and as h:mm:ss from one hour. Whole seconds, rounded down, as on a stopwatch.
- Measured in audio frames, like the timer ([ENGINE.md §9](ENGINE.md)), never with a wall clock,
  so the two agree: a 5-minute timer ends exactly when the elapsed time reaches 5:00.
- Only the switch is stored. The time itself is not part of the current state (§1).
- **Why this default:** off, like the counters: extra numbers on the main screen are clutter for
  most practice.

### Keep after stop

**Keys** `keep_counters_after_stop` · **Requirement** `TM-9` · **Control** switch in the Visuals
group of Preferences, after Elapsed time.

- Decides what the bar counter, the beat counter and the elapsed time show once playback stops,
  on the main screen. Not in live mode: there a stop always returns Bar, Beat and both times to
  1 and 00:00 (UI-SPEC.md §6, `TM-7`).
  One switch for the three, so the counters row never mixes a finished session with a fresh one.
- Off: every stop returns them to their start values, 1 and 00:00.
- On: they keep the values they had at the stop until the next Play, which restarts them at 1
  and 00:00. Seeing where the session ended — "I stopped at bar 37", "I played 12 minutes" — is
  the point.
- The kept values are the final ones, from the frames actually played, not the last frame drawn
  ([ENGINE.md §7](ENGINE.md)). A 5-minute timer that runs out leaves 5:00 on screen, never 4:59.
- Pausing is unaffected: a pause always keeps them, with this switch on or off.
- The kept values are not stored. After the app is killed or restarted, they start at 1 and 00:00.
- Has no visible effect while the counters and the elapsed time are all off.
- **Why this default:** off, because a stopped metronome showing zeros is the simplest reading:
  nothing on screen belongs to a session that has ended.

---

## 4. Playback

### Maximum BPM

**Keys** `max_bpm` · **Requirement** `TP-1` · **Control** a slider in steps of 10.

- The top of the tempo range for the slider, typed entry, ±1/±5, tap tempo, the
  notification's ±5 and the speed trainer. The bottom is always 1 BPM.
- A value rather than an on/off switch: the tempo slider spans the whole range, so a lower
  ceiling keeps it precise. At 900 the same slider travel covers three times as many BPM.
- Lowering it below the current tempo brings the tempo down to the new maximum.
- A preset saved above the current maximum still loads. It plays at the maximum and the app says
  so — "Saved at 420 BPM, playing at 300. Raise Maximum BPM in Preferences." The preset is not
  changed.
- Imported files keep tempos up to 900 BPM whatever this is set to
  ([TICKWAVE-FILE.md §4](../tickwave/docs/TICKWAVE-FILE.md#4-validation)).
- **Why this default:** almost all music sits below it, and it keeps the slider fine-grained.

### Start on tap tempo

**Keys** `start_on_tap_tempo` · **Requirement** `TP-7` · **Control** switch.

- On: tapping the Tap tempo button while stopped starts playback at the second tap, at the tempo
  of the two taps: the first beat sounds then.
- Off: taps only set the tempo; Play starts.
- Tapping while playing changes only the tempo, either way, at the next click
  ([ADR-0043](adr/0043-tempo-changes-at-next-click-from-last-click.md)).
  The clicks are not moved onto the taps: tap-to-realign (`TP-8`) was dropped.
- **Why this default:** tapping a tempo and hearing it straight away is the quickest way to start.
  Off is for people who tap only to measure a tempo.

### Tempo percentages

**Keys** `tempo_percent_values` · **Requirement** `TP-9`, `TP-10` · **Control** a sub-screen
(UI-SPEC.md screen 20) with four number fields; 100 % is listed but cannot be edited.

- While playing, the main screen shows five buttons in place of the stats row: the four stored
  values and 100 %, in ascending order (UI-SPEC.md §2.2). 100 % is always there, so the full tempo is one tap away.
- A button scales the tempo by its percentage. The tempo after the percentage (`tempoAfterPercent`) may pass the
  maximum BPM — 300 BPM at 200 % plays at 600 — and stays between 1 and 900 BPM, what the engine
  can play. The engine works it out, and does it again whenever the tempo changes.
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
- **iOS:** only if a lock can be told apart from another app coming in front; otherwise the row
  is hidden and a lock does not stop the metronome. **Web:** hidden; a page cannot tell a lock from
  being hidden, so a lock does not stop the metronome ([ADR-0049](adr/0049-background-playback-on-ios-and-the-web.md)).
- **Why this default:** most users expect the metronome to keep playing through a lock so they
  can read sheet music in another app. Those who pocket the phone turn it on once.

### Keep screen awake

**Keys** `keep_screen_awake` · **Requirement** `BG-4` · **Control** switch.

- On: the screen does not time out while Metronomy is visible and the metronome is counting in,
  playing or paused. Once stopped, the normal timeout applies.
- Works only while Metronomy is the visible app; it does not hold the screen on for other apps.
- **iOS:** the same, with `isIdleTimerDisabled`. **Web:** no row; the screen always stays on while
  the metronome counts in, plays or is paused, as a screen that goes dark can stop a page's sound
  ([ADR-0042](adr/0042-tablets-use-the-web-app-native-apps-for-phones.md), [ADR-0049](adr/0049-background-playback-on-ios-and-the-web.md)).
- **Why this default:** battery. The system timeout is the user's own choice until they ask
  otherwise.

### Ignore audio focus

**Keys** `ignore_audio_focus` · **Requirement** `BG-5` · **Control** switch, with help text for
the caveat below. **On by default** ([ADR-0064](adr/0064-play-over-music-normal-notification-live-activity.md)).

- Off: Metronomy asks Android for audio focus when it starts and gives it back when it stops
  ([ENGINE.md §10](ENGINE.md)). If another app takes focus — a call, a video, a music player —
  the metronome pauses and stays paused until the user resumes it (UI-SPEC.md §3). Short sounds
  such as notifications only lower the click for a moment (system ducking).
- On, the default: Metronomy never asks for focus and keeps clicking alongside any other audio —
  for example, playing along to a recording in a music app. A call still pauses it: the app hears
  of it from the audio mode (Android 12 and later) or the call state (before), with no
  permission. Whether a call in a calling app pauses it before Android 12 is open until the first
  version is tested ([ADR-0065](adr/0065-open-headphone-buttons-on-screen-and-calls-in-calling-apps.md)).
- Caveat: some manufacturers stop background apps aggressively. If the click stops while another
  app plays, Metronomy has to be allowed to run in the background in the phone's battery
  settings. The row's help text says so (`BG-5`).
- **iOS:** On, the default, mixes Metronomy with other apps' sound (`mixWithOthers`); Off stops it
  and lets it pause the metronome. A call always pauses it, either way, and the help text says so in place
  of the caveat above. **Web:** hidden; a page has no audio focus ([ADR-0049](adr/0049-background-playback-on-ios-and-the-web.md)).
- **Why this default:** the metronome is meant to play over the music, and Play should not stop
  it. A call pauses it either way, which is what people expect from any app that makes sound.

### Notification controls

**Keys** `notification_rationale_shown` (bool, internal) · **Requirement** `BG-2` · **Control**
row with ›, Android only.

The row is visible only on Android 13 and later. Its subtitle says "Pause, tempo and stop from
outside the app". What it does depends on whether the notifications permission is granted:

- **Granted:** the row is informational; tapping it opens the system's notification settings for
  the app (`Settings.ACTION_APP_NOTIFICATION_SETTINGS`), where the user can revoke the permission
  or tune the channel.
- **Denied:** tapping opens the same system screen, where the user can grant the permission.

A **rationale sheet** (view 7.5) appears once at the first Play if the permission has not been
granted: a bottom sheet with a preview of the notification's controls — −5 · Pause · +5 · Stop —
the text "To pause, change the tempo and stop from outside the app, Metronomy shows a notification
with these controls" and a note "No other notifications are sent — ever." Two buttons: Continue,
which launches the system permission dialog, and Not now, which skips it. Choosing either sets
`notification_rationale_shown` to true; the sheet is never shown again. The metronome plays the
same with or without the permission.

- **iOS and the web:** no row, no rationale sheet. iOS shows its controls as a Live Activity
  without any permission; the web uses the browser's Media Session.

### BPM in notification

**Keys** `show_bpm_in_notification` · **Requirement** `BG-2` · **Control** switch.

- On: the notification shows the current tempo and updates as it changes (UI-SPEC.md §7).
- Off: the notification shows fixed text; its buttons keep working.
- **iOS and the web:** the same, on the Live Activity and on the Media Session's controls, where
  the browser shows them ([ADR-0049](adr/0049-background-playback-on-ios-and-the-web.md),
  [ADR-0064](adr/0064-play-over-music-normal-notification-live-activity.md)).
- **Why this default:** changing tempo from the lock screen needs the tempo on screen. Off exists
  for devices where frequent notification updates glitch.

### Media buttons

**Keys** `hardware_media_controls` · **Requirement** `BG-7` · **Control** switch.

- On: while Metronomy is on screen, play/pause on headphones, Bluetooth devices and car stereos
  starts and stops the metronome. Next and previous act like the notification's skip buttons
  (`BG-2`): next or previous item in live mode, ±5 BPM elsewhere. In the background those buttons
  are the music's: the app has no `MediaSession` ([ADR-0064](adr/0064-play-over-music-normal-notification-live-activity.md)).
  Whether Bluetooth headphones reach it on screen is open until the first version is tested
  ([ADR-0065](adr/0065-open-headphone-buttons-on-screen-and-calls-in-calling-apps.md)).
- Off: those buttons are ignored. The notification's own buttons keep working.
- A pedal that sends media keys counts as a media button, not as a pedal (§5).
- **iOS:** no row; the buttons are the music's, as the app has no remote commands (ADR-0064).
  **Web:** no row; the buttons always work. There the media controls and the headphones' buttons
  are the same commands, so turning the buttons off would take the media controls too
  ([ADR-0049](adr/0049-background-playback-on-ios-and-the-web.md)).
- **Why this default:** a play button on a headset is expected to work.

---

## 5. Controls

Pedals, keyboards and MIDI devices trigger the same actions. Key mapping and MIDI control set
which input triggers which action; the stored action names are in
[DATA-FORMAT.md §3.1](DATA-FORMAT.md#31-control-mappings).

| Action | What it does | When |
|---|---|---|
| Play / stop | Starts, or stops (not pauses), like the play button. | always |
| Previous item · Next item | Steps through the setlist. While playing, the change applies at the next bar boundary (UI-SPEC.md §6). | in live mode only |
| Tempo −5 · −1 · +1 · +5 | Like the ±5 and ±1 buttons on the main screen. | outside live mode |
| Tap tempo | One tap on the Tap tempo button, Start on tap tempo included (§4). | outside live mode |
| Mute | Turns mute on or off (`SN-5`). | always |

Previous/next and the tempo actions split by live mode the way the notification's skip buttons do
(`BG-2`): in live mode they step through the setlist, elsewhere they change the tempo.

### Keyboard and pedals

**Keys** `bluetooth_pedal_controls` · **Requirement** `EX-1` · **Control** a split row, as MIDI's:
the switch turns the keys on or off, and the text opens Key mapping (below).

- When on, keys from a pedal or a keyboard trigger the actions above, as set in Key mapping. Out
  of the box that is the `EX-1` set: the arrows, Page Up, Page Down and the D-pad step through the
  setlist; Space and D-pad centre play and stop; Shift with → and ← changes the tempo by 1,
  and with ↑ and ↓ by 5. The same keys on Android and the web
  ([ADR-0053](adr/0053-screen-readers-and-the-keyboard.md)). Menu › General › Keyboard shortcuts
  lists the keys in use, and on the web `?` opens it too.
- Keys act only on the main screen and in live mode, and only while Metronomy is on screen:
  Android delivers key presses to the visible app alone. MIDI does not have that limit.
- Keys are never taken from a text field that has focus (UI-SPEC.md §6).
- Holding a key triggers its action once. Key repeat is ignored, so a held pedal does not run
  through the setlist.
- The focused control comes first: the arrows go to the control that has the focus when it uses
  them; Space always plays and stops. Enter is not a shortcut by default: it always presses the
  focused control. A key whose action does not apply where it is
  pressed (the arrows alone outside live mode) keeps its usual job
  ([ADR-0053](adr/0053-screen-readers-and-the-keyboard.md)).
- A pedal that sends media keys counts as a media button, not as a pedal (§4).
- **Why this default:** with a physical keyboard attached — a tablet case, a Chromebook — the
  space bar and the arrows would otherwise start and skip things unexpectedly.
- **Web:** **on by default**: a computer always has a keyboard, and the keys are how it plays;
  whoever does not want them turns it off.

### Key mapping

**Keys** `key_mapping` · **Requirement** `EX-2` · **Control** the screen the text of the Keyboard and
pedals row opens, titled *Keyboard and pedals* (UI-SPEC.md screen 21), listing every action, each
with its keys. Add key waits for a key press; × removes a key; Reset
restores the default.

- Sets which keys trigger which action while Keyboard and pedals is on. An action can have several
  keys, or none.
- A key belongs to one action at most. Assigning a key already in use moves it and says so —
  "Page Down moved from Next item".
- Back, Home, Power, the app switcher key and the media keys cannot be assigned: the system keeps
  the first four, and media keys belong to Media buttons (§4). The volume keys can, for remotes
  that send them, such as Bluetooth camera remotes. While assigned they no longer change the
  volume on the main screen and in live mode, the phone's own volume buttons included.
- One mapping covers every pedal and keyboard: a key counts whatever device it comes from. A
  mapping per device is a possible refinement, not a requirement.
- A key can be assigned with Shift, which makes it another key: Shift + ↑ is not ↑.
- **Web:** the keys are the browser's (`KeyboardEvent.code`), and are stored with its names
  (DATA-FORMAT §3.1). Preferences are not exported, so the web's names never meet Android's.
- **Why this default:** the `EX-1` keys, so that turning on Keyboard and pedals works with most page
  turners without opening this screen.

### MIDI control

**Keys** `midi_control` · `midi_channel` · `midi_mapping` · **Requirement** `EX-3` · **Control** one row
in the Controls group, with its own switch that turns MIDI on or off, and a screen it opens (UI-SPEC.md
screen 22, views 5.2.7): the same switch at the top, the channel, the connected devices, and the
actions, each with its inputs and a Learn button. While it is off, all of that is greyed out and
keeps its values.

- When on, Metronomy listens to every connected MIDI device and triggers the actions above. MIDI
  control is on Android and iOS; the web has it through Web MIDI, where the browser does.
- USB devices work as soon as they are plugged in. **Android:** Bluetooth MIDI devices are chosen
  once on this screen, in Android's device picker, because Android has no system setting for them.
  Android remembers the choice — there is no key for it — and Metronomy reconnects while MIDI
  control is on. **iOS:** Bluetooth MIDI devices are paired in the system's Settings; once paired
  they connect like any other device.
- **Channel**: one MIDI channel, or all of them.
- **Mapping**: an action is triggered by a Note On or a Control Change. Learn waits for the next
  one and assigns it. As with keys, an input belongs to one action at most and moves with a
  message.
- A Note On with velocity 0 is a Note Off and is ignored. A Control Change triggers when its value
  rises from below 64 to 64 or above: once per press of a footswitch, once per sweep of a knob.
- In live mode, a Program Change selects the setlist item at that position, counting from 1 as
  most devices display it (0 on the wire is item 1), like tapping its row: while playing, at the
  next bar boundary. Outside live mode, or past the last item, it is ignored.
- MIDI keeps working while Metronomy is in the background — reading music in another app.
  **Android:** as long as the playback service runs (`BG-1`). **iOS:** as long as the audio session
  keeps the app playing ([ADR-0049](adr/0049-background-playback-on-ios-and-the-web.md)). Keys
  cannot do that.
- Metronomy neither follows nor sends MIDI clock. Its timing comes from its own audio output
  ([ENGINE.md §1](ENGINE.md)); following MIDI clock would make it depend on messages that arrive
  with jitter.
- **Why these defaults:** off, so no device is opened unasked; all channels, because few people
  know which channel their footswitch sends on; an empty mapping, because MIDI devices share no
  common layout.

---

## 6. Layout

No preferences, and no Layout group in the Preferences screen. The orientation is not a setting:
phones are portrait only, and large screens turn freely, as Android 16 requires, with the portrait
layout in a centred column (`BG-9`,
[ADR-0036](adr/0036-portrait-only-centred-column-on-large-screens.md)). The *Tablet orientation*
preference and its key `tablet_orientation` are gone; a stored value is ignored.

---

## 7. Internal keys

Stored with the preferences, never shown in the Preferences screen.

| Key | Meaning |
|---|---|
| `onboarding_completed` | Set when the first-run flow (`SE-4`) is finished or skipped. While it is false, the app opens on onboarding. |
| `split_screen_hint_shown` | Web only: set once the hint to use split screen has been shown, at the first Play on a tablet whose browser stops the sound of a hidden page (`BG-1`, [ADR-0049](adr/0049-background-playback-on-ios-and-the-web.md)). |

---

## 8. Not covered yet

- Wearable pulse hardware, the second half of `SN-8`, is P3 and not designed. Dedicated pulse
  bands speak their makers' own protocols, usually through an SDK, which `NF-8` rules out; a
  Wear OS watch would need a companion app. Once designed, it will add its entry to this document
  and its keys to DATA-FORMAT.md §3.
