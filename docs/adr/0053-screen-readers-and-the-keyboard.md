# ADR-0053 — Screen readers and the keyboard: the same words and order everywhere, and the same keys on Android and the web

- **Status:** Accepted; not implemented; items 8 and 9 amended on 2026-11-30: one switch, *Keyboard and pedals*, on by default on the web; the focused control first; Enter left out of the default keys; the keys listed in Menu › General; item 11 added on 2026-11-30: what is announced while playing; item 5 amended on 2026-12-10: the neighbouring BPM values are gone, the readout has only the tempo
- **Date:** 2026-11-30
- **Platform:** Common, Android, iOS, Web

## Context

`NF-6` asked for screen reader labels on every control, with the same words on TalkBack and
VoiceOver, and UI-SPEC §8 gave one example ("Beat 1, accented") and the phone's order: tempo →
metre → transport → actions. Nothing said what each control says, nor what the web does, nor how
the keyboard is used.

A reading of the views on 2026-11-30, with WebKit, of what each control exposes on the
Metronome screen (`web-tablet/1-Main.html`, `mobile/1-Main.html`) found:

- the beat lights are not buttons: only the muted one says anything ("Muted", from its icon), and
  none can be changed with a screen reader;
- the chevron ∨ cannot be reached: its checkbox is hidden from the reader and takes no focus;
- Beats per bar and Clicks per beat do not say their value: the name hides the 4 that is seen;
- on the web the tempo is read last, after the actions, and Full screen first;
- on the phone the BPM readout and the tempo slider are not read, and the step buttons say
  "minus 1";
- the mini-grid and the rhythm editor's grid are images: a rhythm cannot be written with a
  screen reader.

The keys were already set for pedals (`EX-1`, PREFERENCES *Bluetooth pedals*): the arrows and
Page Up/Down step through the setlist, Space and Enter play and stop, only while that switch is
on, off by default, so that a keyboard keeps moving the focus.

## Decision

### Screen readers

1. **Every control says its name, what it is, and its state or value**, and the three apps say
   the same words. The words are texts like any other, in `apps/shared/strings/en.json`
   ([ADR-0050](0050-one-source-of-strings-for-the-three-apps.md)), so they are written and
   translated once: for example `"beat_light": "Beat {n}, {state}"`. What it is (button, tab,
   adjustable) is the system's own word on each platform.
2. **A control that shows a value says it:** "Beats per bar, 4", "Timer, 1:30 left", "Sound set,
   Knock".
3. **The same order on the three platforms, fixed:** the beat lights (or the mini-grid), the
   tempo, the metre, the transport, the actions, then the view's options (hide the controls, full
   screen). On the web the order does not change when the bar changes shape with the window
   (ADR-0052). The tabs are read where they are seen: first on the web, at the top, and last on
   the phone, at the bottom.
4. **The hard controls:**
   - each beat light is a button with its number and state, "Beat 1, accented"; a tap moves it
     on, and the reader says the new state;
   - the tempo is adjustable, "Tempo, 74 BPM, Adagio", one BPM per swipe up or down, or per arrow
     key while it has the focus;
   - the mini-grid is a button that opens the rhythm editor and sums up the pattern: "Pattern, 7
     beats, 3 clicks per beat";
   - in the rhythm editor each cell is a switch that says where it is and whether it sounds,
     "Beat 2, click 1, accent, on", and the grid is moved through by rows and columns: TalkBack's
     and VoiceOver's table gestures, the arrow keys on the web. The A, B and C labels are buttons:
     "Play the accent sound";
   - windows and sheets say their title as they open, "Tempo trainer, dialog", and hold the
     reader until they close;
   - colours say their name, never the colour alone.
5. **What is not read:** the tempo marking on its own (it goes with the tempo), icons beside a
   name, the beat animation's line, the screen flash. What is announced while playing is item 11.

### Keyboard

6. **Everything is reached with Tab, in the order of item 3, and the focus is always seen:** a
   clear ring around the control that has it, never covered by the tabs or the bar. Enter
   activates the focused control, Space too unless a key mapping takes it (item 8). A window or a
   sheet keeps the focus inside while open; Esc closes it, and the focus goes back to the control
   that opened it.
7. **The arrows belong to the focused control when it uses them:** the tempo, a list, the tabs,
   an open dropdown, the rhythm grid. The rhythm grid is one stop of Tab; inside it the arrows
   move from cell to cell and Enter switches a cell on or off.
8. **The keys of the actions are the same on Android and the web**, and act only while a switch
   is on, on the main screens and in live mode, never in a text field:
   The switch is *Keyboard and pedals* on both, as a Bluetooth pedal sends keys too:
   - **Android:** off by default, as before: a keyboard on a phone is rare, and a tablet case's
     would start and skip things unexpectedly.
   - **Web:** **on by default**: a computer always has a keyboard, and the keys are how it plays.
     Whoever does not want them turns it off.

   Its row in Preferences is split, as MIDI's: the switch turns the keys on or off, and the text
   opens the screen that assigns them (Key mapping, titled *Keyboard and pedals*), every action
   with its keys, assigned or not.

   **The focused control comes first:** the arrows go to the control that has the focus when it
   uses them (a list, the tempo, the rhythm grid); Space always plays and stops. A key whose
   action does not apply where it is pressed, the arrows alone outside live mode, keeps its usual
   job. **Enter is never a shortcut by default:** it always presses the focused control, so
   someone moving with Tab never starts the metronome by mistake. It can still be assigned in Key
   mapping.

   The default mapping gains the tempo:

   | Keys | Action |
   |---|---|
   | ← ↑ Page Up | Previous item |
   | → ↓ Page Down | Next item |
   | Space | Play / stop |
   | Shift + → | Tempo +1 |
   | Shift + ← | Tempo −1 |
   | Shift + ↑ | Tempo +5 |
   | Shift + ↓ | Tempo −5 |

   The arrows alone stay with the setlist, as a pedal sends them; with Shift they change the
   tempo, the same on every keyboard layout, unlike `+`, which needs Shift on some layouts and
   sits elsewhere on others.
9. **The keys in use are listed in Menu › General › *Keyboard shortcuts***, on every platform, and
   on the web also by `?`: a sheet to read, apart from the screen that assigns them. It shows only
   the keys that work now, as keycaps, grouped (Playback, Tempo, Live mode, Everywhere), with the
   person's own keys, not the defaults. With the switch off it lists only the keys that always
   work, the system's (Tab, Enter and Space on the focused control, Esc), and a small line at the
   foot offers *Turn on*; *Change keys*, small at the foot, opens the screen that assigns them.
   On the web its window is as tall as its content.
10. **On the web the keys are stored with the browser's names** (`KeyboardEvent.code`:
    `ArrowLeft`, `Space`, `PageUp`), not Android's codes. Preferences are not exported
    (PREFERENCES), so each platform keeps its own names and nothing has to translate between
    them.

### While playing

11. **The reader announces what changes, never the beat.** Each beat would cover everything else
    the reader says, and the beat is heard anyway. What is announced:
    - **what the person changes** when the control is not the one with the focus: the tempo % buttons,
      +5 and −5, Shift with the arrows, a pedal, beats per bar, clicks per beat. "Tempo 125",
      "Beats per bar, 3". When the change comes from the focused control, the system already
      says the new value (item 4) and nothing is added;
    - **what the app changes by itself**, rare events that someone who cannot see has no other
      way to learn: the tempo trainer raising or lowering the tempo, "Tempo 130, trainer"; live
      mode moving to the next item, "Item 3, Blues in A"; the timer ending and stopping the
      metronome, "Timer done, stopped".

    Not announced: the beats, the count-in's numbers (they are heard), the bars of the timer
    counting down. Several changes close together, such as three taps on +5, announce only the
    last. Announcements are polite: they wait for what the reader is saying and never cut it,
    with each platform's own way: TalkBack's live region, VoiceOver's announcement,
    `aria-live="polite"` on the web. The words are in `en.json`, like the labels.

## Consequences

- WCAG 2.2 AA's rule on single-key shortcuts (2.1.4) holds: the keys can be turned off, with the
  switch; Shift with an arrow is not a single key anyway.
- The views do not yet follow this: the lights, the chevron, the dropdowns' values, the web's
  reading order, the mini-grid, the rhythm grid and the web's windows are brought to it in their
  own change. The list of keys (item 9) is drawn: views 5.1.6, with `#off`. *Done on 2026-12-05:
  each of them is in its component, with the tempo's adjustable controls, and the reading order of
  both platforms, the phone's too, is put by one script,
  `UI/views/shared/rules/reading.order.js`, loaded by every view, which moves what a view writes
  as it is seen. A mockup does not show what is announced while playing (item 11) nor the keys of
  the actions (item 8). Not tried with TalkBack or VoiceOver.*
- `en.json` grows with the screen reader's words as the screens are built, as ADR-0050 says.
- A key in the mapping is now a key with or without Shift (DATA-FORMAT §3.1).
- Documents changed with this ADR: REQUIREMENTS (`NF-6`, the decisions table), UI-SPEC §6 and
  §8 (item 11: §8), PREFERENCES (*Keyboard and pedals*, formerly *Bluetooth pedals*, and *Key mapping*), DATA-FORMAT §3.1, and the ADR index.

## Alternatives considered

| Option | Rejected because |
|---|---|
| The web follows its own visual order | The bar changes shape with the window, so the order would change with it; the same order everywhere is easier to learn and to test |
| The arrows alone change the tempo on the main screens | They step through the setlist, and a pedal sends them: a pedal would change the tempo |
| `+` and `−` for the tempo | `+` needs Shift on an English keyboard and sits elsewhere on others; one key also falls under 2.1.4 |
| Space always plays and stops, even with the switch off | A keyboard user expects Space to press the focused button; the switch already keeps the two apart |
| The rhythm grid as one image with a summary | Someone who cannot see could not write a rhythm |
| Announce every beat, or every bar, while playing | It covers everything else the reader says, and the beat is already heard |
| Announce only what the person changes | The tempo trainer, live mode and the timer change things by themselves, and someone who cannot see would not know |
