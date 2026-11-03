# Views

Every view of the app as one hierarchy, so that each can be mocked up in HTML in this folder.

This file lists what has to be drawn, where it is reached from and which mockup holds it. What a
view does is defined in [UI-SPEC.md](../UI-SPEC.md), what each preference does in
[PREFERENCES.md](../../PREFERENCES.md), and the priorities come from
[REQUIREMENTS.md](../../REQUIREMENTS.md).

## How to read it

- **ID** is the place in the hierarchy: `4.4.1` is reached from `4.4`.
- **Type**: *Tab* (bottom bar), *Top tab*, *Screen* (opens on top, full screen), *Sheet* (modal
  bottom sheet), *Dialog*, *Menu*, *Snackbar*, *Overlay*, *Inline* (a message inside its view),
  *State* (the same view in another condition), *System* (drawn by Android, not mocked).
- **File**: ✓ marks a mockup that exists; any other name is a proposal. *prop* means a state of
  the parent's file, switched by a prop instead of drawn as a new file.
- **Req · Pri**: the requirements the view serves and the highest priority among them (P0 = MVP).
  *N1* to *N10* are the open points in §12 below; *UI-SPEC §12.x* are the ones in UI-SPEC.

## Naming

New files follow the names already in this folder:

- `-` separates levels and `.` separates words within a level: `1.5-Main-buttons.hidden.html` is
  the *buttons hidden* state of `1`, the Metronome tab.
- The first level is the area: `Main` (Metronome tab), `Patterns` (Pattern tab), `Library`,
  `Menu`, `Onboarding`, `System`. A layout or a theme goes last: `-landscape`, `-light`.
- Every file is prefixed with its row ID in the map, so it sorts with the tree and can be found
  from it: `1.4-Main-counters.html` is row 1.4. Files with no row, such as the runtime
  and fonts in `assets/`, have no prefix.
- A proposed name keeps the spelling of its parent's file (`Menu-Preferences-…`,
  `Menu-general-…`), so related files sort together.
- A state that changes only a value, an icon or a label is a prop of its parent's file, as `bpm`,
  `bar` and `beat` already are. A state that moves or adds blocks gets its own file.

Every mockup so far uses a 390 × 844 artboard in the dark theme.

## Map

```
Metronomy
├── 0  Shared: bottom bar · long-press help · snackbar · inline error · screen flash
├── 1  Metronome tab ............................ ✓ 1-Main.html
│   ├── 1.1  transport states ................... ✓ 1.1-Main-playing.html
│   ├── 1.2–1.3  practice and mute states
│   ├── 1.4  counters and animation ............. ✓ 1.4-Main-counters.html
│   │   ├── 1.4.1 playing ....................... ✓ 1.4.1-Main-counters-playing.html
│   │   ├── 1.4.2 with elapsed time ............. ✓ 1.4.2-Main-counters-elapsed.time.html
│   │   └── 1.4.3 elapsed time alone ............ ✓ 1.4.3-Main-counters-elapsed.time.alone.html
│   ├── 1.5  controls collapsed ................. ✓ 1.5-Main-buttons.hidden.html
│   │   └── 1.5.1 with elapsed time ............. ✓ 1.5.1-Main-buttons.hidden-elapsed.time.html
│   ├── 1.6  tempo % buttons .................. ✓ in 1.1-Main-playing.html
│   ├── 1.7  slider hidden
│   ├── 1.8  1 and 16 beats per bar
│   ├── 1.9  vibration only
│   ├── 1.10 BPM entry .......................... dialog
│   ├── 1.11 beats and clicks input ............. dialog or inline
│   ├── 1.12 save preset ........................ dialog
│   └── 1.13 reset .............................. dialog or snackbar
├── 2  Pattern tab .............................. ✓ 2-Patterns.html
│   ├── 2.1  rhythm editor (grid maximized) ..... ✓ 2.1-Patterns-maximized.html
│   │   ├── 2.1.1 wide bar
│   │   ├── 2.1.2 reset grid .................... dialog or snackbar
│   │   └── 2.1.3 with counters ................. ✓ 2.1.3-Patterns-maximized-counters.html
│   ├── 2.2  polyrhythm generator ............... sheet
│   └── 2.3  playing ............................ ✓ 2.3-Patterns-playing.html
├── 3  Sheets: speed trainer · timer · volume & mixer
├── 4  Library
│   ├── 4.1  Presets ............................ ✓ 4.1-Library-presets.html
│   │   └── row menu · multi-select · swipe to delete · delete blocked · empty · no results
│   ├── 4.2  Setlists ........................... ✓ 4.2-Library-setlists.html
│   │   └── row menu · multi-select · swipe to delete · empty
│   ├── 4.3  preset editor ...................... screen
│   │   ├── 4.3.1 pattern mode
│   │   └── 4.3.2 unsaved changes ............... dialog
│   ├── 4.4  setlist editor ..................... screen
│   │   └── 4.4.1 preset chooser
│   └── 4.5  live mode .......................... full screen
│       └── jump pending · timer · pattern item · ⋮ menu · empty setlist
├── 5  Menu
│   ├── 5.1  General ............................ ✓ 5.1-Menu-general.html
│   │   ├── Data: 5.1.1 export: choose items → share sheet
│   │   │         5.1.2–5.1.5 import: importing → duplicate ids → result or error
│   │   └── App:  5.3 help · 5.4 about
│   ├── 5.2  Preferences ........................ ✓ 5.2-Menu-Preferences.html
│   │   ├── 5.2.1–5.2.7  sound set · custom sound · audio latency · sound colours (+ palette)
│   │   │                · tempo % · key mapping (+ press a key) · MIDI mapping (+ learn)
│   │   ├── 5.2.8–5.2.11 dialogs: single choice · slider · number · flash warning
│   │   └── 5.2.12 search results
├── 6  Onboarding
├── 7  System: notification · share sheet · file picker · MIDI picker · permission · icon
└── 8  Layouts: phone landscape · tablet · split screen · light theme · large font · long text
```

---

## 0. Shared pieces

| ID | View | Type | File | Req · Pri | What to draw |
|---|---|---|---|---|---|
| 0.1 | Bottom bar | Component | ✓ in every tab file | `MO-1`, `PR-5` · P0 | Metronome · Pattern · Library · Menu, the current tab highlighted. Live mode replaces it with its own transport row; on the other screens that open on top it is open (N3). |
| 0.2 | Long-press help | Overlay | `0.2-Main-tooltip.html` | `SE-3` · P2 | One tooltip for any control, icon or preference row. |
| 0.3 | Snackbar | Snackbar | `0.3-Main-snackbar.html` | — | One template for: undo after a delete; "Saved at 420 BPM, playing at 300. Raise Maximum BPM in Preferences."; the one-time hint to raise the audio buffer, linking to its row; "Page Down moved from Next item". |
| 0.4 | Inline error | Inline | in its view | UI-SPEC §8 · P1 | A specific message, never a toast that says "Error": audio device failure on the main screen and in Live mode, import failure in 5.1.5. |
| 0.5 | Screen flash | Overlay | `0.5-Main-flash.html` | `VI-4` · P2 | The whole screen in the colour of the sound that clicked, fading before the next click. Also in Live mode. |

## 1. Metronome tab

Route `metronome`, standard mode. The Pattern tab shares this layout
([ADR-0014](../../adr/0014-bottom-bar-navigation.md)), so 1.1–1.3, 1.6, 1.7 and 1.9–1.13 apply to
it too; its collapsed state is 2.1. The sheets this tab opens are in §3.

| ID | View | Type | File | Req · Pri | What to draw |
|---|---|---|---|---|---|
| 1 | Metronome tab | Tab | ✓ `1-Main.html` | `MO-2` · P0 | Beat lights; BPM readout with its neighbours; ±1 / ±5; slider; tempo marking; collapse chevron; Beats/bar, Clicks/beat, Tap tempo; trainer · Play · timer; Save · Reset · Volume. The file shows the stopped state (▶). |
| 1.1 | Transport states | State | ✓ `1.1-Main-playing.html`; the others prop | UI-SPEC §3, `TM-5`, `TM-6` · P0 | Stopped (▶); count-in, with the timer button flashing; playing, with the current beat lit; paused, after Pause or lost audio focus. Where Pause and Resume sit is open (N1). The file shows playing: Stop in place of Play, Pause in place of the timer (N10), the tempo % buttons in place of the stats row. |
| 1.2 | Practice states | State | prop | `ST-5`, `TM-3` · P1 | Trainer on: an active state nobody can miss. Timer armed: remaining bars or time on the timer button. Elapsed time is not here but in 1.4. |
| 1.3 | Muted | State | prop | `SN-5`, `VI-5` · P0 | The Volume button shows the mute; the lights keep running. |
| 1.4 | Counters and animation | State | ✓ `1.4-Main-counters.html` | `TM-8`, `TM-4`, `VI-2` · P0 | Time (the elapsed time, 00:00), Bar and Beat above the lights, left to right; the animation track below them, one crossing per beat. Each of the three can be on alone. The file shows Bar and Beat, stopped. Stopped: 00:00, 1 and 1, or the final values with Keep after stop (`TM-9`). |
| 1.4.1 | Counters playing | State | ✓ `1.4.1-Main-counters-playing.html` | `TM-8` · P2 | Bar and Beat while playing, as 1.1. |
| 1.4.2 | Counters with elapsed time | State | ✓ `1.4.2-Main-counters-elapsed.time.html` | `TM-4`, `TM-8` · P2 | Time · Bar · Beat in three equal columns. |
| 1.4.3 | Elapsed time alone | State | ✓ `1.4.3-Main-counters-elapsed.time.alone.html` | `TM-4` · P2 | Time on its own, centred, with Bar and Beat off; playing. |
| 1.5 | Controls collapsed | State | ✓ `1.5-Main-buttons.hidden.html` | not in the docs | The chevron hides the stats row, the trainer, the timer and the action row. Play stays, centred, and the counters and the elapsed time grow. |
| 1.5.1 | Collapsed, with elapsed time | State | ✓ `1.5.1-Main-buttons.hidden-elapsed.time.html` | `TM-4` · P2 | Time takes its own row above Bar and Beat: at that size 00:00 does not fit a third of the width. Playing, with the current beat lit. |
| 1.6 | Tempo % buttons | State | ✓ in `1.1-Main-playing.html` | `TP-9` · P1 | Five buttons, four editable and a fixed 100 %, in place of Beats/bar, Clicks/beat and Tap tempo while playing; the active one filled. No swipe. A tap animates the tempo slider to the new tempo: not drawn, the mockups are static. |
| 1.7 | Slider hidden | State | prop | `TP-12` · P2 | The marking stays and the gap closes. |
| 1.8 | 1 and 16 beats per bar | State | prop `beatsPerBar` (capped at 8 today) | `ME-1`, `NF-6` · P0 | At 16 the lights wrap or scroll and never drop below 48 dp. At 1, one light and a smooth animation. |
| 1.9 | Vibration only | State | prop | `SN-8` · P3 | No Volume button in the action row. |
| 1.10 | BPM entry | Dialog | `1.10-Main-bpm.entry.html` | `TP-5` · P1 | Opened by a long-press on the readout. A number field; letters rejected, values outside 1 to Maximum BPM clamped. |
| 1.11 | Beats and clicks input | Dialog or inline | `1.11-Main-beats.and.clicks.html` | `ME-1`, `ME-2` · P0 | 1–16 for each. Steppers, as REQUIREMENTS says, or a picker on tap: open (UI-SPEC §12.1). |
| 1.12 | Save preset | Dialog | `1.12-Main-save.html` | `PR-1` · P1 | A name field, filled in with a generated name such as "74 bpm, 4 beats per bar", as Library-presets shows. Whether it can update the preset that was loaded is open (N4). |
| 1.13 | Reset | Dialog or snackbar | `1.13-Main-reset.html` | `MO-5` · P1 | A confirmation, an undo snackbar, or nothing: open (UI-SPEC §12.7). |

## 2. Pattern tab

Route `metronome`, advanced mode. As §1, with the mini-grid in place of the beat lights. The
polyrhythm button appears only here, in the action row between Reset and Volume
([ADR-0015](../../adr/0015-polyrhythm-button-in-action-row.md)).

| ID | View | Type | File | Req · Pri | What to draw |
|---|---|---|---|---|---|
| 2 | Pattern tab | Tab | ✓ `2-Patterns.html` | `MO-3` · P1 | The mini-grid in place of the lights: three rows in the sound colours, one column per slot, and a playhead. Action row: Save · Reset · Polyrhythm · Volume. The file shows the stopped state. |
| 2.1 | Rhythm editor | State | ✓ `2.1-Patterns-maximized.html` | `MO-3` · P1 | The grid maximized: A/B/C labels (a tap plays the sound), beat numbers and separators, playhead; a Mixer button; Beats/bar · Play · Clicks/beat; a − BPM + strip. A tap on a cell turns that sound on or off. The mockup reaches it with the chevron, as 1.5; UI-SPEC opens the editor as its own screen by tapping the mini-grid (N8). |
| 2.1.1 | Wide bar | State | prop `beatsPerBar`, `clicksPerBeat` (capped at 8 today) | `MO-3` · P1 | Up to 16 × 16 = 256 cells, scrolling sideways with the row labels pinned. |
| 2.1.2 | Reset grid | Dialog or snackbar | `2.1.2-Patterns-maximized-reset.html` | `MO-5` · P1 | Back to the standard pattern converted to a grid (DOMAIN §5.2). Where its button sits is open (N8); whether it asks is open as in 1.13. |
| 2.1.3 | Editor with counters | State | ✓ `2.1.3-Patterns-maximized-counters.html` | `TM-4`, `TM-8` · P2 | The counters row, Time · Bar · Beat, across the top beside Mixer. |
| 2.2 | Polyrhythm generator | Sheet | `2.2-Patterns-polyrhythm.html` | `MO-4` · P1 | A pulse picker (beats per bar) and one or two more voices, read "3 over 4" or "3 and 5 over 4"; only combinations that fit are offered; a line saying the grid will be replaced with no undo; Accept. Which voice takes which row is open (UI-SPEC §12.3). |
| 2.3 | Pattern playing | State | ✓ `2.3-Patterns-playing.html` | `MO-3` · P1 | As 1.1, in the Pattern tab: Stop, Pause, the tempo % buttons, and the playhead on the mini-grid. |

## 3. Sheets

Modal bottom sheets, opened from the Metronome and Pattern tabs; 3.1 and 3.2 also from the preset
editor, and 3.2 from Live mode. Changes apply at once and the back gesture keeps them
(UI-SPEC §4.2).

| ID | View | Type | File | Req · Pri | What to draw |
|---|---|---|---|---|---|
| 3.1 | Speed trainer | Sheet | `3.1-Main-trainer.html` | `ST-1`–`ST-7` · P1 | On or off; start, end and step BPM as text fields; a step every N bars or N seconds; up, down, or up then down; count-in in bars or beats, the same setting as the timer's; random muting of bars or beats. |
| 3.2 | Timer | Sheet | `3.2-Main-timer.html` | `TM-1`–`TM-3`, `TM-5`, `TM-6` · P1 | Count-in switch and length, in bars or beats; Stop after: Off, N bars, or minutes and seconds. No elapsed-time switch: it is a preference (5.2). |
| 3.3 | Volume & mixer | Sheet | `3.3-Main-volume.html` | `SN-3`–`SN-5` · P0 | Mute, the only one in the app; master volume from 0 to 150 %; accent, beat and subdivision faders, each name playing its sound. Gone in Vibration only. |

## 4. Library

Route `library`. Presets and Setlists are the top tabs of one screen, and the selected tab
survives rotation ([ADR-0007](../../adr/0007-compose-single-source-of-truth.md)). Shared list
behaviour is in UI-SPEC §5.

| ID | View | Type | File | Req · Pri | What to draw |
|---|---|---|---|---|---|
| 4 | Library | Tab | — | `PR-5` · P1 | Top tabs Presets · Setlists over a search field and a list. |
| 4.1 | Presets | Top tab | ✓ `4.1-Library-presets.html` | `PR-5` · P1 | Rows: name, mode icon, "96 bpm, 4 beats per bar", ⋮. A tap loads the preset (N5). There is no create button: presets come from Save (N6). |
| 4.1.1 | Row menu | Menu | `4.1.1-Library-presets-menu.html` | `PR-6` · P2 | Edit · Copy · Delete. |
| 4.1.2 | Multi-select | State | `4.1.2-Library-presets-select.html` | `PR-6` · P2 | Selected rows marked, their count, and Delete. |
| 4.1.3 | Swipe to delete | State | `4.1.3-Library-presets-swipe.html` | `PR-6` · P2 | The row sliding away and the undo snackbar (0.3). It works on the last row too. |
| 4.1.4 | Delete blocked | Dialog | `4.1.4-Library-presets-delete.blocked.html` | `PR-3` · P1 | Names the setlists that use the preset (DOMAIN §7). |
| 4.1.5 | Empty | State | `4.1.5-Library-presets-empty.html` | `PR-5` · P1 | A designed empty state, in the same style as 4.2.4. |
| 4.1.6 | No results | State | prop | `PR-6` · P2 | A search that matches nothing. |
| 4.2 | Setlists | Top tab | ✓ `4.2-Library-setlists.html` | `PR-3`, `PR-5` · P1 | Rows: name, ⋮; a + button. A tap opens Live mode (4.5). |
| 4.2.1 | Row menu | Menu | `4.2.1-Library-setlists-menu.html` | `PR-6` · P2 | Edit · Copy · Delete. |
| 4.2.2 | Multi-select | State | `4.2.2-Library-setlists-select.html` | `PR-6` · P2 | As 4.1.2. |
| 4.2.3 | Swipe to delete | State | as 4.1.3 | `PR-6` · P2 | As 4.1.3. Deleting a setlist is never blocked. |
| 4.2.4 | Empty | State | `4.2.4-Library-setlists-empty.html` | `PR-3` · P1 | As 4.1.5. |
| 4.3 | Preset editor | Screen | `4.3-Library-preset.editor.html` | `PR-1` · P1 | Name field; mode switch; beat lights; tempo controls; beats and clicks; tap tempo; Play; trainer and timer (3.1, 3.2), since a preset saves them; Save. New and edit. Opened from 4.1.1, 4.4 and 4.5. |
| 4.3.1 | Pattern mode | State | `4.3.1-Library-preset.editor-pattern.html` | `MO-3` · P1 | The grid in place of the lights. |
| 4.3.2 | Unsaved changes | Dialog | `4.3.2-Library-preset.editor-discard.html` | not in the docs | Back with unsaved edits, in 4.3 and 4.4: Save, Discard or Cancel. |
| 4.4 | Setlist editor | Screen | `4.4-Library-setlist.editor.html` | `PR-3`, `PR-6` · P1 | Name field; a Select presets row (4.4.1); a Create new preset row (4.3); the chosen presets, reordered by dragging and removed by swiping, the last one included; Save. New (empty) and edit. |
| 4.4.1 | Preset chooser | Screen | `4.4.1-Library-setlist.editor-chooser.html` | `PR-3`, `PR-6` · P1 | Search, preset rows with checkboxes, Add. |
| 4.5 | Live mode | Screen | `4.5-Library-live.html` | `PR-4` · P1 | Full screen: ← setlist name ⋮; an oversized beat display with the lights or the mini-grid, BPM and, if on, the bar counter and the song time; the setlist time, smaller, placement open (UI-SPEC §12.10); rows with position, name and BPM, the current one highlighted; ⏮ · Play/Stop · ⏭ · stop-after with its countdown. A tap on a row jumps to it; a long-press edits it (N7). Whether rows show beats per bar is open (UI-SPEC §12.2). |
| 4.5.1 | Jump pending | State | prop | `PR-4` · P1 | A row tapped while playing waits for the next bar: show it as queued. |
| 4.5.2 | Timer running | State | prop | `TM-7` · P2 | Remaining bars or time on the stop-after control; with the elapsed time on, the song time in the beat display and the setlist time. |
| 4.5.3 | Pattern item | State | prop | `PR-4` · P1 | An advanced preset shows the mini-grid. |
| 4.5.4 | ⋮ menu | Menu | `4.5.4-Library-live-menu.html` | — | Contents not specified (N7). |
| 4.5.5 | Empty setlist | State | prop | `PR-4` · P1 | A setlist with no presets yet, pointing to its editor. |

## 5. Menu

Route `menu`. Two top tabs, General and Preferences, where UI-SPEC §2.2 and ADR-0014 list six
entries: Preferences, Sounds, Import, Export, Help and About. Sounds lives inside
Preferences; the other four are rows of General, under the Lobster group headers **Data**
(Import, Export) and **App** (Help, About), as in Preferences.

| ID | View | Type | File | Req · Pri | What to draw |
|---|---|---|---|---|---|
| 5 | Menu | Tab | — | ADR-0014 · P1 | Top tabs General · Preferences. |
| 5.1 | General | Top tab | ✓ `5.1-Menu-general.html` | `DP-1`, `DP-2`, `SE-5` · P2 | Group **Data**: Import, Export. Group **App**: Help, About. Each row has an icon, a subtitle and ›. |
| 5.1.1 | Export | Screen | `5.1.1-Menu-general-export.html` | `DP-1` · P2 | Presets and setlists with checkboxes and Select all; a line saying a setlist brings its presets; Export, off until something is chosen, which opens the share sheet (7.2). |
| 5.1.2 | Importing | State | `5.1.2-Menu-general-importing.html` | `DP-2` · P2 | "Importing…" with a progress bar, after the file picker (7.3) or after a `.metronomy` file is opened from another app. |
| 5.1.3 | Duplicate ids | Dialog | `5.1.3-Menu-general-duplicates.html` | `DP-2` · P2 | Add copies, the default, or Merge, which overwrites by id (DATA-FORMAT §4.6). |
| 5.1.4 | Import result | Dialog | `5.1.4-Menu-general-result.html` | `DP-2` · P2 | "Imported 12 presets. 2 values were out of range and were adjusted.", and what a newer file version made the app skip (DATA-FORMAT §4.4, §4.5). |
| 5.1.5 | Import error | Inline | `5.1.5-Menu-general-error.html` | `DP-3` · P1 | A malformed file, one over 5 MB, or one with a broken reference: a specific message, and nothing imported. |
| 5.2 | Preferences | Top tab | ✓ `5.2-Menu-Preferences.html` | `SE-1`, `SE-2` · P1 | Search; the groups Sound, Visuals, Playback, Controls and Layout; rows that show a value, a switch or ›. Rows that do not apply are hidden: tablet orientation on a phone, vibration without a motor, the sound rows in Vibration only. |
| 5.2.1 | Sound set | Screen or dialog | `5.2.1-Menu-Preferences-sound.set.html` | `SN-1` · P0 | A single choice; a tap on a row plays it; the list ends with Custom. |
| 5.2.2 | Custom sound | Screen | `5.2.2-Menu-Preferences-custom.sound.html` | `SN-2` · P1 | A pitch slider for each sound (accent, beat, subdivision; 200–4 000 Hz) and one length slider (5–200 ms), each with a preview. Any change selects Custom. |
| 5.2.3 | Audio latency | Screen | `5.2.3-Menu-Preferences-latency.html` | `EN-5` · P2 | The active output (speaker, wired/USB, Bluetooth); an offset slider from −200 to +500 ms with Start/Stop beside it; help text that names Bluetooth as the usual cause. |
| 5.2.4 | Sound colours | Screen | `5.2.4-Menu-Preferences-sound.colours.html` | `VI-4`, `ME-5` · P2 | Accent, beat and subdivision rows with their colour. A preview of the lights and the grid would help. |
| 5.2.4.1 | Palette | Dialog | `5.2.4.1-Menu-Preferences-sound.colours-palette.html` | `VI-4` · P2 | Seven named colours: red, orange, yellow, green, blue, purple, white. |
| 5.2.5 | Tempo percentages | Screen | `5.2.5-Menu-Preferences-tempo.percentages.html` | `TP-10` · P2 | Four number fields and a fixed 100 %. A rejected value (outside 10–200, repeated, or 100) says why and keeps the old one. |
| 5.2.6 | Key mapping | Screen | `5.2.6-Menu-Preferences-key.mapping.html` | `EX-2` · P3 | The nine actions, each with its keys as chips with ×, and Add key; Reset. |
| 5.2.6.1 | Press a key | Dialog | `5.2.6.1-Menu-Preferences-key.mapping-listen.html` | `EX-2` · P3 | Waits for a key. Back, Home, Power, the app switcher and media keys are refused, with the reason. |
| 5.2.7 | MIDI mapping | Screen | `5.2.7-Menu-Preferences-midi.mapping.html` | `EX-3` · P3 | The connected devices and Add Bluetooth device (7.4); the actions with their Note or CC inputs and a Learn button. |
| 5.2.7.1 | Learn | State | prop | `EX-3` · P3 | Waiting for the next Note On or CC. |
| 5.2.8 | Single choice | Dialog | `5.2.8-Menu-Preferences-choice.html` | `EN-2`, `VI-6`, `BG-9`, `SN-6`, `SN-8`, `EX-3` · P1 | One template for Panning, Audio buffer, Vibration, Vibration strength, Theme, MIDI channel and Tablet orientation. Audio buffer adds one line: a larger buffer delays the start, never the spacing. |
| 5.2.9 | Slider | Dialog | `5.2.9-Menu-Preferences-slider.html` | `TP-1`, `VI-3` · P0 | Maximum BPM, 300–900; Animation cutoff, whose top reads "Never". Both move in steps of 10. |
| 5.2.10 | Number | Dialog | `5.2.10-Menu-Preferences-number.html` | `TM-8` · P2 | The bar counter reset, 0 to 999 bars; a line says that 0 means never. An empty or invalid entry is rejected and the old value kept. |
| 5.2.11 | Flash warning | Dialog | `5.2.11-Menu-Preferences-flash.warning.html` | `VI-4` · P2 | The photosensitivity warning, every time the flash is turned on. Cancel leaves it off. |
| 5.2.12 | Search results | State | prop | not in the docs | Matching rows under their group, and a no-match state. |
| 5.3 | Help | Screen | `5.3-Menu-general-help.html` | `SE-5`, `ME-4` · P2 | User guide; how a written time signature maps to BPM, beats and clicks (DOMAIN §2). Links open the browser. |
| 5.4 | About | Screen | `5.4-Menu-general-about.html` | `SE-5` · P2 | Version; privacy policy; a feedback contact; open-source licences (not in the docs). |

## 6. First run

| ID | View | Type | File | Req · Pri | What to draw |
|---|---|---|---|---|---|
| 6 | Onboarding | Screen flow | `6-Onboarding-1.html` to `6-Onboarding-4.html` | `SE-4` · P2 | Shown while `onboarding_completed` is false; Skip on every page, Done on the last. It must cover the two modes, the polyrhythm generator and the main controls. For example: the Metronome tab, with lights that cycle accent → normal → muted; the Pattern tab and its grid; the polyrhythm generator; trainer, timer, volume, Save and Library. |

## 7. System surfaces

Android draws these. Only the notification has content of ours to design.

| ID | View | Type | File | Req · Pri | What to draw |
|---|---|---|---|---|---|
| 7.1 | Notification | System | `7.1-System-notification.html` | `BG-1`, `BG-2` · P0 | "Metronomy · 120 BPM · 4/4" with −5 · ⏸ · +5 · Stop; previous and next instead of ±5 in Live mode; fixed text when `show_bpm_in_notification` is off; paused; on the lock screen. A tap opens the app. UI-SPEC §7 writes "4/4", but the app has no time signature (DOMAIN §2). |
| 7.2 | Share sheet | System | — | `DP-1` | After Export (5.1.1). |
| 7.3 | File picker | System | — | `DP-2` | Import. |
| 7.4 | Bluetooth MIDI picker | System | — | `EX-3` | From 5.2.7. |
| 7.5 | Notification permission | System | — | `BG-1` · P0 | Android 13 and later, asked at the right moment ([ADR-0008](../../adr/0008-foreground-service-playback.md)), most likely the first Play. |
| 7.6 | Icon and splash | Asset | — | `DI-6` · P0 | Our own launcher icon, which Android 12 and later also shows on the splash screen. |

## 8. Layouts and themes

| ID | View | Type | File | Req · Pri | What to draw |
|---|---|---|---|---|---|
| 8.1 | Phone landscape | Layout | `8.1-Main-landscape.html`, `8.1-Patterns-landscape.html`, `8.1-Library-live-landscape.html` | `BG-9` · P1 | Two columns: visuals and transport on the left, tempo and stats on the right, the lights at the top (UI-SPEC §2.3, provisional). |
| 8.2 | Tablet | Layout | `8.2-Tablet-landscape.html`, `8.2-Tablet-portrait.html` | `BG-9`, `PR-5` · P1 | Setlists · metronome · presets in landscape; no presets panel in portrait. To be redone around the bottom bar (UI-SPEC §12.9). |
| 8.3 | Split screen | Layout | — | `BG-8` · P3 | A half-height window. 1.5 is close to what fits. |
| 8.4 | Light theme | Theme | `8.4-<file>-light.html` | `VI-6` · P1 | Every mockup so far is dark. Dynamic colour applies on Android 12 and later (PREFERENCES §3, Theme). Which views get a light version is open (N9). |
| 8.5 | Largest font, 200 % display | Accessibility | — | `VI-7` · P2 | The main screen first: the readout, ±1 / ±5 and the stats row must not clip. |
| 8.6 | Long translations | Localisation | — | `NF-7` · P2 | German and Russian labels on the stats row, the sheets and the preference rows. |

Whether tablet and landscape ship in v1 is still open (REQUIREMENTS, Open questions).

## 9. Edge states

Worth a mockup, or at least a check, wherever they apply:

- 1 BPM, and the top of the range (300, or 900 with the preference), in the readout and its
  neighbours.
- 1 and 16 beats per bar, and a 16 × 16 grid, both maximized and as the mini-grid, which then has
  256 columns across the screen. The current files cap both values at 8.
- A 120-character name in Library rows, the editors and the Live mode header.
- A 500-item setlist in Live mode.
- The trainer on, the timer armed and a count-in running, all at once.
- Bar, Beat and an elapsed time past one hour (h:mm:ss) in one counters row, at the largest font.

## 10. Building blocks

| Block | Drawn in | Reused by |
|---|---|---|
| Bottom bar | every tab file | 1, 2, 4, 5 |
| Top tabs and search field | `Library-*`, `Menu-*` | 4.4.1, 5.1.1 |
| List rows with ⋮, the + button | `Library-presets`, `Library-setlists` | 4.4, 4.4.1, 4.5, 5.1.1 |
| Preference rows (value, switch, ›) and group headers | `Menu-Preferences` | 5.2.1–5.2.7 |
| Tempo block: readout, ±1 / ±5, slider, marking | `Main`, `Patterns` | 4.3, 6 |
| Beat lights, mini-grid, full grid, counters, animation track | `Main*`, `Patterns*` | 4.3, 4.5, 6 |
| Transport and action rows | `Main`, `Patterns` | 4.3 |

Not drawn yet, and needed by most of the views above: bottom sheet, dialog, menu, snackbar,
tooltip, a header with ← for screens that open on top, text field, stepper, checkbox row, drag
handle, progress bar.

## 11. Where the mockups and the docs disagree

To settle one way or the other before building:

1. **Menu.** Two top tabs, General and Preferences, where UI-SPEC §2.2 and ADR-0014 list six
   entries. All six are covered (Help and About are rows of General), but the shape
   differs: record it in ADR-0014 or UI-SPEC.
2. **Sound settings** (UI-SPEC screen 7) is no longer a screen: Sound set, Custom sound and
   Panning are rows of the Sound group in Preferences.
3. **MIDI control** (screen 21) is rows in Preferences, not a sub-screen. Only MIDI mapping keeps
   one. Bar & beat counters (screen 18) are settled: UI-SPEC now has them as rows too.
4. **Audio buffer** is its own row; UI-SPEC §4.5 puts it inside Audio latency.
5. **Rhythm editor** (screen 2, route `editor/rhythm`) is drawn as the maximized Pattern tab,
   reached by the chevron, with the bottom bar still there and a Mixer button the spec does not
   have.
6. **Collapsed controls** (`1.5-Main-buttons.hidden.html`) are in neither UI-SPEC nor REQUIREMENTS.
7. **Beat animation.** UI-SPEC §12.4 says the guide has no place for it. Two mockups now put it
   under the lights; `Main.html` still has none.
8. **Create buttons.** UI-SPEC §5 puts a "Create new…" row at the top of each list. Setlists has a
   + button instead, and Presets has neither.
9. **Preferences search** is new.
10. **Beat lights.** Accented and normal lights differ only in colour. UI-SPEC §2.2 and `NF-6`
    also want a difference in shape: filled, outlined or hollow.
11. **Pause.** The playing mockups put it where the timer button was. UI-SPEC §3 and `TM-6` want
    it whenever playing, and UI-SPEC §2.2 has the timer button show the countdown then (N10).
12. **Volume button** is labelled "Sound" in the markup.
13. **Stale links.** Fixed: they now point to `views/Main.html`.
14. **Elapsed time** is now a preference (`TM-4`). `5.2-Menu-Preferences.html` has its Elapsed
    time and Keep after stop rows (Visuals, after Reset bar counter); the Time cell is drawn in
    1.4.2, 1.4.3, 1.5.1 and 2.1.3.

## 12. Open points

UI-SPEC §12 items 1, 2, 3, 7, 9 and 10 are still open and are cited in the tables above. These
are new, from the mockups:

| # | Question | Blocks |
|---|---|---|
| N1 | Where Pause, Resume and Stop sit while playing and while paused | 1.1, 4.5 |
| N2 | ~~Where Help and About go in the Menu~~ Resolved: rows of the General tab | — |
| N3 | Whether the bottom bar stays on screens that open on top, and how they go back | 4.3, 4.4, 4.4.1, 5.1.1, 5.2.1–5.2.7 |
| N4 | Whether Save can update the preset that was loaded, or always makes a new one | 1.12 |
| N5 | What a tap on a preset does: load it and switch to its tab? | 4.1 |
| N6 | Whether Presets gets a + button that opens the preset editor | 4.1, 4.3 |
| N7 | In Live mode, what a long-press opens (the preset editor or a sheet) and what ⋮ holds | 4.5, 4.5.4 |
| N8 | Whether the maximized grid is the rhythm editor, reached by the chevron, by a tap on the mini-grid, or both; where Reset goes in it, and whether it repeats the Polyrhythm button of the action row; what Mixer opens | 2.1, 2.1.2, 2.2 |
| N9 | Light theme: every view, or a few reference views | 8.4 |
| N10 | Where the stop-after countdown (`TM-3`) and the count-in flash (`TM-5`) go while playing, now that the playing mockups put Pause in place of the timer button | 1.1, 1.2 |

## 13. Suggested order

1. The missing blocks (§10): bottom sheet, dialog, snackbar, header with ←.
2. P0: 1.1–1.3 and 1.8 as props; 1.11; 3.3; 5.2.1; 5.2.9; 7.1.
3. P1, main tabs: 3.1, 3.2, 1.10, 1.12, 1.13, then 2.1.1, 2.1.2 and 2.2.
4. P1, Library: 4.1.4, 4.1.5, 4.2.4, 4.3, 4.4, 4.4.1, 4.5.
5. P1, the rest: 5.2.2, 5.2.8, 8.1, 8.2, 8.4.
6. P2 and P3, in table order.

## 14. Coverage of UI-SPEC §1

| UI-SPEC | Screen | Here |
|---|---|---|
| 1 | Main: standard and advanced | 1, 2 |
| 2 | Rhythm editor | 2.1 |
| 3 | Polyrhythm generator | 2.2 |
| 4 | Timer | 3.2 |
| 5 | Speed trainer | 3.1 |
| 6 | Volume & mixer | 3.3 |
| 7 | Sound settings | 5.2.1, 5.2.2, the Panning row of 5.2 |
| 8 | Preferences | 5.2 |
| 9 | Library: Presets | 4.1 |
| 10 | Library: Setlists | 4.2 |
| 11 | Setlist editor | 4.4 |
| 12 | Live mode | 4.5 |
| 13 | Export / import | 5.1 |
| 14 | Onboarding | 6 |
| 15 | Help & about | 5.3, 5.4 |
| 16 | Preset editor | 4.3 |
| 17 | Audio latency | 5.2.3 |
| 18 | Bar & beat counters | rows of 5.2, 5.2.10 |
| 19 | Tempo percentages | 5.2.5 |
| 20 | Key mapping | 5.2.6 |
| 21 | MIDI control | rows of 5.2, 5.2.7 |
| §7 | Notification | 7.1 |
