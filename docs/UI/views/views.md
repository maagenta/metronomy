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
- **File**: ✓ marks a file that exists, a view, a component, a subcomponent or a rule; any other
  name is a proposal. In the tables a view's file is its mobile one; its web one has the same
  name. *prop* means a state of the parent's file, reached by changing an attribute of one of its
  components instead of drawing a new file.
- **Platform marks**: in the tree of views, two marks before the file, **mobile first and web
  second**: ✓ drawn, · not drawn yet, — not on that platform. `✓ ✓ 1-Main.html` is drawn for
  both; `✓ — 1.8-Main-vibration.only.html` is drawn for mobile and has no web view.
- **Req · Pri**: the requirements the view serves and the highest priority among them (P0 = MVP).
  *N1* to *N10* are the open points in §12 below; *UI-SPEC §12.x* are the ones in UI-SPEC.

## Platforms and folders

The views are drawn twice, once per kind of window, from one tree of views:

- [`mobile/`](mobile/): phones (the name is older than the tablets' move), 390 × 844, portrait. A
  phone's large window, a foldable opened or
  split screen, shows these same views in a centred column (ADR-0036) below 600 dp wide; from
  600 dp every view fills the width, the Metronome and Pattern tabs with their controls in two rows
  (8.2, [ADR-0062](../../adr/0062-wide-window-main-tabs-fill-the-width-two-rows.md),
  [ADR-0063](../../adr/0063-wide-window-every-screen-fills-the-width.md)). The apps are not offered to tablets in this version ([ADR-0042](../../adr/0042-tablets-use-the-web-app-native-apps-for-phones.md)).
- [`web-tablet/`](web-tablet/): the web app in the browser of a computer or a tablet, with mouse
  and keyboard or by touch, and, later, the native apps on a tablet, which draw these same views
  ([ADR-0042](../../adr/0042-tablets-use-the-web-app-native-apps-for-phones.md)). Each view fills the window: drawn at 1440 × 900, it grows and shrinks with
  it down to 1280 × 640 when wide, and to 600 px wide when upright (0.9.3 Responsive). On the
  Metronome and Pattern tabs a shorter window, as the browser's zoom makes it, keeps the tabs and
  the bar, and the middle shrinks, then scrolls ([ADR-0052](../../adr/0052-web-wcag-aa-zoom-to-200-middle-scrolls.md)). Phones do
  not open them. How they differ from the phone's views is in §15 and in
  [its README](web-tablet/README.md). The platform's mark and the components' IDs still say
  "web".
- [`web/`](web/): the views only the web app in a browser has, which the tablet apps will not
  draw: the loader while the app starts (7.6.1), where a native app has the system's splash, and
  the browser's media controls (7.8), where it has its notification or Live Activity. They take the
  web's mark in the tree, and load the web's components from `web-tablet/`
  ([its README](web/README.md)).
- [`responsive/`](responsive/): no views of its own: a page that shows the web views at every
  window size, and the rules of how they fill it ([its README](responsive/README.md)).
- [`shared/`](shared/): what both draw with: the components, the subcomponents and the assets;
  and the rules both use (§16).

The same view has **the same ID and file name in both folders**: `mobile/1.4-Main-counters.html`
and `web-tablet/1.4-Main-counters.html` are view 1.4, the Metronome tab with its counters, drawn for each
window. What a view does is written once, in UI-SPEC, and holds for both. A view only one platform
has keeps its ID in the same tree, with — in the other's mark.

Components and subcomponents go where they are used:

- In `shared/components/` (and `shared/components/subcomponents/`) while both platforms draw
  them. Every shared component is used by at least one view of each platform.
- In `mobile/components/` when only the mobile views draw them: the bottom bar (0.1.1), the
  display area (0.2.7) and the bottom sheet (0.7.1), in whose places the web has its top nav
  (0.9.1), its stage (laid out by 0.9.3) and its window (0.9.2).
- In `web-tablet/components/` (and `web-tablet/components/subcomponents/`) when only the web views draw them:
  the top nav, the window and the close button (0.0.19).
- In both, a file each with the same row and name, when the web draws it differently: the BPM
  strip (0.3.5), whose number is a field the keys type into on the web.

A component the web comes to draw differently gets a file of its own in `web-tablet/components/`, with
the same row and name, and the mobile one moves to `mobile/components/`, as the BPM strip did. A shared one that a
platform stops using moves to the other platform's folder.

Each platform's folder has its own `components/components.js`, the only script its views load:
it loads the shared components first, then the platform's own. It loads the rules (§16) too.

**Screen readers and the keyboard** (ADR-0053): the components say their names, states and values,
and `shared/rules/reading.order.js` (a rule, §16), loaded with them, puts the Metronome and
Pattern tabs in its order. A view writes its elements as they are seen, so whoever copies one
takes the order from the script. A mockup does not show what is announced while playing, nor the
keys of the actions.

## Naming

New files follow the names already in these folders:

- `-` separates levels and `.` separates words within a level: `1.5-Main-buttons.hidden.html` is
  the *buttons hidden* state of `1`, the Metronome tab.
- The first level is the area: `Main` (Metronome tab), `Patterns` (Pattern tab), `Library`,
  `Menu`, `Onboarding`, `System`. A layout goes last, after the view it changes.
- Every file is prefixed with its row ID in the map, so it sorts with the tree and can be found
  from it: `1.4-Main-counters.html` is row 1.4. Files with no row, such as the fonts in
  `shared/assets/`, `components.js` and `subcomponents.js`, have no prefix.
- A component's file in `shared/components/`, `mobile/components/` or `web-tablet/components/` takes its
  row in §0 and its name, with `.` between the words: `0.2.2-Beat.lights.js` is row 0.2.2. A
  subcomponent's file in a `subcomponents/` folder does the same with its row in §0.0:
  `0.0.5-Step.button.js`. The rows are numbered across the three folders, so a number is never
  used twice.
- A proposed name keeps the spelling of its parent's file (`Menu-Preferences-…`,
  `Menu-general-…`), so related files sort together.
- A state that changes only a value, an icon or a label is a prop of its parent's file: an
  attribute, as `bpm`, `bar` and `beat` already are. A state that moves or adds blocks gets its
  own file.

Every mockup is in the dark theme, the only one (ADR-0035). A mobile mockup uses a 390 × 844
portrait artboard: phones are portrait only, and a phone's large window shows the same layout in
a centred column, so there are no landscape or tablet versions (ADR-0036). The exception is 8.2: the
views on a wide window, drawn at 673 × 841, an opened foldable upright, and one at 840 × 650, on its
side (ADR-0062, ADR-0063). A web mockup is drawn
at 1440 × 900 and fills the browser window of a computer or a tablet (0.9.3,
[responsive/](responsive/)).

## Map

Four trees: the subcomponents, which the components are built from (§0.0); the components, which
every view is built from (§0); the rules, which draw nothing and act on a whole view (§16); and
the views themselves.

### Subcomponents

```
Subcomponents
├── Icons
│   ├── 0.0.1 Play icon ......................... ✓ 0.0.1-Play.icon.js
│   ├── 0.0.2 Stop icon ......................... ✓ 0.0.2-Stop.icon.js
│   ├── 0.0.3 Chevron ........................... ✓ 0.0.3-Chevron.js
│   ├── 0.0.17 Pause icon ....................... ✓ 0.0.17-Pause.icon.js
│   └── 0.0.18 Colours .......................... ✓ 0.0.18-Colours.js
├── Buttons
│   ├── 0.0.4 More button ....................... ✓ 0.0.4-More.button.js
│   ├── 0.0.5 Step button ....................... ✓ 0.0.5-Step.button.js
│   ├── 0.0.6 Icon button ....................... ✓ 0.0.6-Icon.button.js
│   └── 0.0.7 Play button ....................... ✓ 0.0.7-Play.button.js
├── Controls
│   ├── 0.0.8 Switch ............................ ✓ 0.0.8-Switch.js
│   ├── 0.0.12 Number field ..................... ✓ 0.0.12-Number.field.js
│   ├── 0.0.13 Segmented buttons ................ ✓ 0.0.13-Segmented.buttons.js
│   ├── 0.0.14 Checkbox ......................... ✓ 0.0.14-Checkbox.js
│   ├── 0.0.15 Slider ........................... ✓ 0.0.15-Slider.js
│   └── 0.0.16 Dropdown ......................... ✓ 0.0.16-Dropdown.js
├── Displays
│   └── 0.0.11 Countdown ........................ ✓ 0.0.11-Countdown.js
├── Fonts
│   ├── 0.0.9 Rubik font ........................ ✓ 0.0.9-Rubik.font.js
│   └── 0.0.10 Lobster font ..................... ✓ 0.0.10-Lobster.font.js
└── Web only, in web-tablet/components/subcomponents/
    └── 0.0.19 Close button ..................... ✓ 0.0.19-Close.button.js
```

### Components

```
Components (Shared Pieces)
├── 0.1  Navigation
│   ├── 0.1.1 Bottom bar ........................ ✓ 0.1.1-Bottom.bar.js (mobile only)
│   ├── 0.1.2 Top tabs .......................... ✓ 0.1.2-Top.tabs.js
│   ├── 0.1.3 Screen header ..................... ✓ 0.1.3-Screen.header.js
│   ├── 0.1.4 Selection bar ..................... ✓ 0.1.4-Selection.bar.js
│   └── 0.1.5 Pager ............................. ✓ 0.1.5-Pager.js
├── 0.2  Beat display
│   ├── 0.2.1 Counters row ...................... ✓ 0.2.1-Counters.row.js
│   ├── 0.2.2 Beat lights ....................... ✓ 0.2.2-Beat.lights.js
│   ├── 0.2.3 Animation track ................... ✓ 0.2.3-Animation.track.js
│   ├── 0.2.4 Mini-grid ......................... ✓ 0.2.4-Mini.grid.js
│   ├── 0.2.5 Rhythm grid ....................... ✓ 0.2.5-Rhythm.grid.js
│   ├── 0.2.6 Now playing ....................... ✓ 0.2.6-Now.playing.js
│   └── 0.2.7 Display area ...................... ✓ 0.2.7-Display.area.js (mobile only)
├── 0.3  Tempo
│   ├── 0.3.1 BPM readout ....................... ✓ 0.3.1-BPM.readout.js
│   ├── 0.3.2 Tempo slider ...................... ✓ 0.3.2-Tempo.slider.js
│   ├── 0.3.3 Tempo marking ..................... ✓ 0.3.3-Tempo.marking.js
│   ├── 0.3.4 Tempo % buttons ................... ✓ 0.3.4-Tempo.percent.buttons.js
│   └── 0.3.5 BPM strip ......................... ✓ 0.3.5-BPM.strip.js (mobile and web)
├── 0.4  Controls
│   ├── 0.4.1 Collapse chevron .................. ✓ 0.4.1-Collapse.chevron.js
│   ├── 0.4.2 Stats row ......................... ✓ 0.4.2-Stats.row.js
│   ├── 0.4.3 Transport row ..................... ✓ 0.4.3-Transport.row.js
│   ├── 0.4.4 Action row ........................ ✓ 0.4.4-Action.row.js
│   ├── 0.4.5 Editor transport .................. ✓ 0.4.5-Editor.transport.js
│   ├── 0.4.6 Mixer button ...................... ✓ 0.4.6-Mixer.button.js
│   ├── 0.4.7 Live transport .................... ✓ 0.4.7-Live.transport.js
│   ├── 0.4.8 Editor reset ...................... ✓ 0.4.8-Editor.reset.js
│   ├── 0.4.9 Full-screen button ................ ✓ 0.4.9-Full.screen.button.js
│   └── 0.4.10 Editor close ..................... ✓ 0.4.10-Editor.close.js
├── 0.5  Lists
│   ├── 0.5.1 Search field ...................... ✓ 0.5.1-Search.field.js
│   ├── 0.5.2 Group header ...................... ✓ 0.5.2-Group.header.js
│   ├── 0.5.3 Preset row ........................ ✓ 0.5.3-Preset.row.js
│   ├── 0.5.4 Setlist row ....................... ✓ 0.5.4-Setlist.row.js
│   ├── 0.5.5 Add button ........................ ✓ 0.5.5-Add.button.js
│   ├── 0.5.6 Link row .......................... ✓ 0.5.6-Link.row.js
│   ├── 0.5.7 Preference row .................... ✓ 0.5.7-Preference.row.js
│   ├── 0.5.8 Item row .......................... ✓ 0.5.8-Item.row.js
│   ├── 0.5.9 Row menu .......................... ✓ 0.5.9-Row.menu.js
│   ├── 0.5.10 Empty state ...................... ✓ 0.5.10-Empty.state.js
│   └── 0.5.11 Main switch ...................... ✓ 0.5.11-Main.switch.js
├── 0.6  Feedback
│   ├── 0.6.1 Long-press help ................... ✓ 0.6.1-Help.tip.js
│   ├── 0.6.2 Snackbar .......................... ✓ 0.6.2-Snackbar.js
│   ├── 0.6.3 Inline error ...................... in its view (drawn in 5.1.5)
│   ├── 0.6.4 Screen flash ...................... ✓ 0.6.4-Screen.flash.js
│   ├── 0.6.5 Dialog ............................ ✓ 0.6.5-Dialog.js
│   └── 0.6.6 Progress bar ...................... ✓ 0.6.6-Progress.bar.js
├── 0.7  Sheets
│   ├── 0.7.1 Bottom sheet ...................... ✓ 0.7.1-Bottom.sheet.js (mobile only)
│   ├── 0.7.2 Length row ........................ ✓ 0.7.2-Length.row.js
│   ├── 0.7.3 Fields row ........................ ✓ 0.7.3-Fields.row.js
│   ├── 0.7.4 Choice row ........................ ✓ 0.7.4-Choice.row.js
│   ├── 0.7.5 Check row ......................... ✓ 0.7.5-Check.row.js
│   ├── 0.7.6 Percent slider .................... ✓ 0.7.6-Percent.slider.js
│   ├── 0.7.7 Fader row ......................... ✓ 0.7.7-Fader.row.js
│   └── 0.7.8 Dropdown row ...................... ✓ 0.7.8-Dropdown.row.js
├── 0.8  Forms
│   ├── 0.8.1 Text field ........................ ✓ 0.8.1-Text.field.js
│   ├── 0.8.2 Radio list ........................ ✓ 0.8.2-Radio.list.js
│   ├── 0.8.3 Slider field ...................... ✓ 0.8.3-Slider.field.js
│   ├── 0.8.4 Latency control ................... ✓ 0.8.4-Latency.control.js
│   ├── 0.8.5 Colour row ........................ ✓ 0.8.5-Colour.row.js
│   ├── 0.8.6 Palette ........................... ✓ 0.8.6-Palette.js
│   └── 0.8.7 Input row ......................... ✓ 0.8.7-Input.row.js
└── 0.9  Web only, in web-tablet/components/
    ├── 0.9.1 Top nav ........................... ✓ 0.9.1-Top.nav.js
    └── 0.9.2 Window ............................ ✓ 0.9.2-Window.js
```

### Rules

```
Rules (draw nothing)
├── 0.2.8 Short screen .......................... ✓ 0.2.8-Short.screen.js (mobile only)
├── 0.9.3 Responsive ............................ ✓ 0.9.3-Responsive.js (web only)
├── Reading order ............................... ✓ reading.order.js
└── Wide window ................................. ✓ wide.window.js (mobile only)
```

### Views

```
Views
├── 1  Metronome tab ............................ ✓ ✓ 1-Main.html
│   ├── 1.1  transport states ................... ✓ ✓ 1.1-Main-playing.html
│   │   └── 1.1.1 paused ........................ ✓ ✓ 1.1.1-Main-paused.html
│   ├── 1.2–1.3  practice and mute states
│   │   ├── 1.2   timer armed ................... ✓ ✓ 1.2-Main-timer.html
│   │   ├── 1.2.1 timer armed, paused ........... ✓ ✓ 1.2.1-Main-timer-paused.html
│   │   ├── 1.2.2 count-in in bars .............. ✓ ✓ 1.2.2-Main-countIn.bars.html
│   │   └── 1.2.3 count-in in beats ............. ✓ ✓ 1.2.3-Main-countIn.beats.html
│   ├── 1.4  counters and animation ............. ✓ ✓ 1.4-Main-counters.html
│   │   ├── 1.4.1 playing ....................... ✓ ✓ 1.4.1-Main-counters-playing.html
│   │   ├── 1.4.2 with elapsed time ............. ✓ ✓ 1.4.2-Main-counters-elapsed.time.html
│   │   └── 1.4.3 elapsed time alone ............ ✓ ✓ 1.4.3-Main-counters-elapsed.time.alone.html
│   ├── 1.5  controls collapsed ................. ✓ ✓ 1.5-Main-buttons.hidden.html
│   │   └── 1.5.1 with elapsed time ............. ✓ ✓ 1.5.1-Main-buttons.hidden-elapsed.time.html
│   ├── 1.6  tempo % buttons .................... ✓ ✓ in 1.1-Main-playing.html
│   ├── 1.7  beats per bar limits
│   │   ├── 1.7.1 1 beat per bar ................ ✓ ✓ 1.7.1-Main-beats.per.bar-1.html
│   │   └── 1.7.2 16 beats per bar .............. ✓ ✓ 1.7.2-Main-beats.per.bar-16.html
│   │       └── 1.7.2.1 with counters ........... ✓ ✓ 1.7.2.1-Main-beats.per.bar-16-counters.html
│   ├── 1.8  vibration only ..................... ✓ — 1.8-Main-vibration.only.html
│   ├── 1.9  BPM entry .......................... ✓ — 1.9-Main-bpm.entry.html
│   ├── 1.11 save preset ........................ ✓ ✓ 1.11-Main-save.html (#taken)
│   │   └── 1.11.1 with a preset loaded ......... ✓ ✓ 1.11.1-Main-save-loaded.html
│   │       └── 1.11.1.1 replaced, with Undo .... ✓ ✓ 1.11.1.1-Main-save-loaded-replaced.html
│   ├── 1.12 reset .............................. ✓ ✓ 1.12-Main-reset.html
│   │   ├── 1.12.1 held ......................... ✓ ✓ 1.12.1-Main-reset-hold.html
│   │   └── 1.12.2 pattern and tempo reset ...... ✓ ✓ 1.12.2-Main-reset-tempo.html
│   ├── 1.13 long-press help .................... ✓ ✓ 1.13-Main-long.press.help.html (#light)
│   ├── 1.14 screen flash ....................... ✓ ✓ 1.14-Main-screen.flash.html (#beat, #subdivision)
│   ├── 1.15 full screen ........................ ✓ ✓ 1.15-Main-full.screen.html
│   │   └── 1.15.1 16 beats ..................... ✓ ✓ 1.15.1-Main-full.screen-16.html
│   └── 1.16 short screen ....................... ✓ — 1.16-Main-short.screen.html
│       └── 1.16.1 the fullest, scrolling ....... ✓ — 1.16.1-Main-short.screen-scrolls.html
├── 2  Pattern tab .............................. ✓ ✓ 2-Patterns.html
│   ├── 2.1  rhythm editor (grid maximized) ..... ✓ ✓ 2.1-Patterns-maximized.html
│   │   ├── 2.1.1 reset grid .................... ✓ ✓ 2.1.1-Patterns-maximized-reset.html
│   │   └── 2.1.2 with counters ................. ✓ ✓ 2.1.2-Patterns-maximized-counters.html
│   ├── 2.2  polyrhythm generator ............... ✓ ✓ 2.2-Patterns-polyrhythm.html
│   ├── 2.3  playing ............................ ✓ ✓ 2.3-Patterns-playing.html
│   ├── 2.4  full screen ........................ ✓ ✓ 2.4-Patterns-full.screen.html
│   └── 2.5  a long bar ......................... ✓ ✓ 2.5-Patterns-long.bar.html
│       └── 2.5.1 with counters ................. ✓ ✓ 2.5.1-Patterns-long.bar-counters.html
├── 3  Sheets
│   ├── 3.1  tempo trainer ...................... ✓ ✓ 3.1-Main-tempo.trainer.html
│   ├── 3.2  timer .............................. ✓ ✓ 3.2-Main-timer.html
│   └── 3.3  volume & mixer ..................... ✓ ✓ 3.3-Main-volume.html, 3.3-Patterns-volume.html
├── 4  Library
│   ├── 4.1  Presets ............................ ✓ ✓ 4.1-Library-presets.html
│   │   ├── 4.1.1 row menu ...................... ✓ ✓ 4.1.1-Library-presets-menu.html
│   │   ├── 4.1.2 multi-select .................. ✓ ✓ 4.1.2-Library-presets-select.html
│   │   ├── 4.1.3 swipe to delete ............... ✓ — 4.1.3-Library-presets-swipe.html (#deleted)
│   │   ├── 4.1.4 delete in use ................. ✓ ✓ 4.1.4-Library-presets-delete.in.use.html (#deleted, #several)
│   │   ├── 4.1.5 empty ......................... ✓ ✓ 4.1.5-Library-presets-empty.html
│   │   └── 4.1.6 no results .................... ✓ ✓ 4.1.6-Library-presets-no.results.html
│   ├── 4.2  Setlists ........................... ✓ ✓ 4.2-Library-setlists.html
│   │   ├── 4.2.1 row menu ...................... ✓ ✓ 4.2.1-Library-setlists-menu.html
│   │   ├── 4.2.2 multi-select .................. ✓ ✓ 4.2.2-Library-setlists-select.html
│   │   ├── 4.2.3 swipe to delete ............... ✓ — as 4.1.3
│   │   └── 4.2.4 empty ......................... ✓ ✓ 4.2.4-Library-setlists-empty.html
│   ├── 4.3  preset editor ...................... ✓ ✓ 4.3-Library-preset.editor.html (#taken)
│   │   ├── 4.3.1 pattern mode .................. ✓ ✓ 4.3.1-Library-preset.editor-pattern.html
│   │   │   └── 4.3.1.1 rhythm editor ........... ✓ ✓ 4.3.1.1-Library-preset.editor-pattern-rhythm.html
│   │   ├── 4.3.2 unsaved changes ............... ✓ ✓ 4.3.2-Library-preset.editor-discard.html
│   │   └── 4.3.3 new preset .................... ✓ ✓ 4.3.3-Library-preset.editor-new.html
│   ├── 4.4  setlist editor ..................... ✓ ✓ 4.4-Library-setlist.editor.html (#empty: new, #taken)
│   │   └── 4.4.1 preset chooser ................ ✓ ✓ 4.4.1-Library-setlist.editor-chooser.html
│   └── 4.5  live mode .......................... ✓ ✓ 4.5-Library-live.html
│       ├── 4.5.3 pattern item .................. ✓ ✓ 4.5.3-Library-live-pattern.html
│       ├── 4.5.5 empty setlist ................. ✓ ✓ 4.5.5-Library-live-empty.html
│       ├── 4.5.6 setlist ....................... ✓ ✓ 4.5.6-Library-live-setlist.html
│       │   └── 4.5.6.1 maximized ............... ✓ ✓ 4.5.6.1-Library-live-setlist-maximized.html
│       ├── 4.5.7 count-in ...................... ✓ ✓ 4.5.7-Library-live-countIn.html
│       ├── 4.5.8 pause between items ........... ✓ ✓ 4.5.8-Library-live-waiting.html
│       └── jump pending, timer reached: in the 4.5 mock · no ⋮ menu (N7)
├── 5  Menu
│   ├── 5.1  General ............................ ✓ ✓ 5.1-Menu-general.html
│   │   ├── 5.1.1 export ........................ ✓ ✓ 5.1.1-Menu-general-export.html (#setlists, #none)
│   │   ├── 5.1.2 importing ..................... ✓ ✓ 5.1.2-Menu-general-importing.html
│   │   ├── 5.1.3 duplicate ids ................. ✓ ✓ 5.1.3-Menu-general-duplicates.html
│   │   ├── 5.1.4 import result ................. ✓ ✓ 5.1.4-Menu-general-result.html (#clean, #newer)
│   │   ├── 5.1.5 import error .................. ✓ ✓ 5.1.5-Menu-general-error.html (#size, #reference, #limit)
│   │   ├── 5.1.6 keyboard shortcuts ............ ✓ ✓ 5.1.6-Menu-general-keyboard.shortcuts.html (#off)
│   │   ├── 5.3 help ............................ ✓ ✓ 5.3-Menu-general-help.html
│   │   └── 5.4 about ........................... ✓ ✓ 5.4-Menu-general-about.html
│   ├── 5.2  Preferences ........................ ✓ ✓ 5.2-Menu-Preferences.html
│   │   ├── 5.2.1 sound set ..................... ✓ ✓ 5.2.1-Menu-Preferences-sound.set.html (#menu, #deleted, #empty)
│   │   │   └── 5.2.1.1 rename set .............. ✓ ✓ 5.2.1.1-Menu-Preferences-sound.set-rename.html (#taken)
│   │   ├── 5.2.2 custom sound .................. ✓ ✓ 5.2.2-Menu-Preferences-custom.sound.html (#saved)
│   │   │   └── 5.2.2.1 save as set ............. ✓ ✓ 5.2.2.1-Menu-Preferences-custom.sound-save.html (#taken)
│   │   ├── 5.2.3 audio latency ................. ✓ ✓ 5.2.3-Menu-Preferences-latency.html (#bluetooth)
│   │   ├── 5.2.4 sound colours ................. ✓ ✓ 5.2.4-Menu-Preferences-sound.colours.html
│   │   │   └── 5.2.4.1 palette ................. ✓ ✓ 5.2.4.1-Menu-Preferences-sound.colours-palette.html
│   │   ├── 5.2.5 tempo percentages ............. ✓ ✓ 5.2.5-Menu-Preferences-tempo.percentages.html (#error)
│   │   ├── 5.2.6 key mapping ................... ✓ ✓ 5.2.6-Menu-Preferences-key.mapping.html (#moved)
│   │   │   └── 5.2.6.1 press a key ............. ✓ ✓ 5.2.6.1-Menu-Preferences-key.mapping-listen.html (#refused)
│   │   ├── 5.2.7 MIDI .......................... ✓ ✓ 5.2.7-Menu-Preferences-midi.html
│   │   │   ├── 5.2.7.1 learn ................... ✓ ✓ 5.2.7.1-Menu-Preferences-midi-learn.html
│   │   │   ├── 5.2.7.2 channel ................. ✓ ✓ 5.2.7.2-Menu-Preferences-midi-channel.html
│   │   │   └── 5.2.7.3 off ..................... ✓ ✓ 5.2.7.3-Menu-Preferences-midi-off.html
│   │   ├── 5.2.8 single choice ................. ✓ ✓ 5.2.8-Menu-Preferences-choice.html (#panning … #strength)
│   │   ├── 5.2.9 slider ........................ ✓ ✓ 5.2.9-Menu-Preferences-slider.html (#cutoff, #never)
│   │   ├── 5.2.10 number ....................... ✓ ✓ 5.2.10-Menu-Preferences-number.html (#error)
│   │   ├── 5.2.11 flash warning ................ ✓ ✓ 5.2.11-Menu-Preferences-flash.warning.html
│   │   ├── 5.2.12 search results ............... ✓ ✓ 5.2.12-Menu-Preferences-search.html (#none)
│   │   └── 5.2.13 my sounds .................... ✓ ✓ 5.2.13-Menu-Preferences-my.sounds.html
├── 6  Onboarding ............................... ✓ ✓ 6-Onboarding-1.html to 6-Onboarding-4.html
├── 7  System
│   ├── 7.1  notification (Android) ............. ✓ — 7.1-System-notification.html (#paused, #live, #off, #lock)
│   │   ├── 7.1.1 with music .................... ✓ — 7.1.1-System-notification-music.html
│   │   └── 7.1.2 collapsed ..................... ✓ — 7.1.2-System-notification-collapsed.html (#paused, #live)
│   ├── 7.5  notification rationale (Android) ... · — 7.5-System-notification.rationale.html
│   ├── 7.6.1 loading (web) ..................... — ✓ 7.6.1-System-loading.html
│   ├── 7.7  Live Activity (iOS) ................ ✓ — 7.7-System-live.activity.html (#paused, #live, #off)
│   │   ├── 7.7.1 with music .................... ✓ — 7.7.1-System-live.activity-music.html
│   │   └── 7.7.2 Dynamic Island ................ ✓ — 7.7.2-System-live.activity-island.html (#expanded, #live, #music)
│   ├── 7.8  media controls (web) ............... — ✓ 7.8-System-media.controls.html (#paused, #live, #off)
│   └── share sheet · file picker · MIDI picker · permission · icon
└── 8  Layouts: wide window · split screen · display size · long text
    └── 8.2  wide window ........................ ✓ — 8.2-Main-wide.window.html
        ├── 8.2.1 playing ....................... ✓ — 8.2.1-Main-playing-wide.window.html
        ├── 8.2.2 Pattern tab ................... ✓ — 8.2.2-Patterns-wide.window.html
        ├── 8.2.3 Pattern tab, playing .......... ✓ — 8.2.3-Patterns-playing-wide.window.html
        ├── 8.2.4 rhythm editor ................. ✓ — 8.2.4-Patterns-maximized-wide.window.html
        ├── 8.2.5 controls hidden ............... ✓ — 8.2.5-Main-buttons.hidden-wide.window.html
        ├── 8.2.6 full screen ................... ✓ — 8.2.6-Main-full.screen-wide.window.html
        ├── 8.2.7 Library ....................... ✓ — 8.2.7-Library-presets-wide.window.html
        ├── 8.2.8 preset editor ................. ✓ — 8.2.8-Library-preset.editor-wide.window.html
        ├── 8.2.9 Live mode ..................... ✓ — 8.2.9-Library-live-wide.window.html
        ├── 8.2.10 Preferences .................. ✓ — 8.2.10-Menu-Preferences-wide.window.html
        ├── 8.2.11 a sheet ...................... ✓ — 8.2.11-Main-volume-wide.window.html
        └── 8.2.12 on its side, playing ......... ✓ — 8.2.12-Main-playing-wide.window-side.html
```

---

## 0. Components (Shared Pieces)

The pieces that more than one view draws. In the app each is built once, as one composable, and
reused wherever the tables below say, so it looks and behaves the same in every view. Its
reference file is named after its row, and the values to replicate are in its inline styles. How
the reference files are built and loaded is in [the mockups' README](shared/assets/README.md).
The file is in [`shared/components/`](shared/components/), but for the bottom bar (0.1.1), the
display area (0.2.7) and the bottom sheet (0.7.1), in [`mobile/components/`](mobile/components/);
the web's own (§0.9), in [`web-tablet/components/`](web-tablet/components/); and the BPM strip
(0.3.5), which has one in each (*Platforms and folders*). What draws nothing is not a component
but a rule (§16).

What more than one component draws inside itself, such as the Play button or ⋮, is a
subcomponent (§0.0). The words in backticks in the tables, such as `playing` or `collapsed`, are a
component's states and settings, named as in its reference file.

**Used in** lists the mobile files that use a component now, and after *later* the proposals that
will. The web file of the same view uses the same shared components, with the top nav and the
window in place of the bottom bar and the bottom sheet.
**Req** lists the requirements UI-SPEC §2.2 gives the piece, or its view's where it has none.

### 0.0 Subcomponents

The pieces that more than one component draws inside itself, and the fonts. A view never places
a subcomponent on its own: it comes with the component that holds it, and looks and behaves the
same in each. Its reference file is in
[`shared/components/subcomponents/`](shared/components/subcomponents/), named after its row.

**Kind** is what the piece is in the app:

- **Icon**: a vector drawn inside another piece. It does nothing on its own.
- **Button**: a tap does something, given in the table.
- **Control**: holds a value that a tap changes.
- **Display**: shows a value that changes by itself; a tap does nothing.
- **Font**: a typeface, used wherever its name is set: Rubik by every view, and so by every
  component; Lobster by three components. In the app it belongs to the theme's typography, not to a
  component.

None holds the app's state: as everywhere, the screen's ViewModel does (UI-SPEC §8, State). A
subcomponent shows what it is given and reports its taps. **Material 3** names the standard piece
to start from, styled rather than rebuilt. **Used in** lists the components or subcomponents
that hold it (for Rubik, every file), and after *later* the views that will.

| ID | Subcomponent | Kind | File | Used in | Material 3 | Req | Behaviour in the app |
|---|---|---|---|---|---|---|---|
| 0.0.1 | Play icon | Icon | ✓ `0.0.1-Play.icon.js` | 0.0.7, 0.4.7, 5.2.2, 5.2.13 | `Icon` | — | The triangle on the Play button while stopped, and on Live mode's Play/Pause key while not playing. |
| 0.0.2 | Stop icon | Icon | ✓ `0.0.2-Stop.icon.js` | 0.0.7, 0.4.7 | `Icon` | — | The square on the Play button while playing, and on Live mode's Stop key. |
| 0.0.3 | Chevron | Icon | ✓ `0.0.3-Chevron.js` | 0.5.6, 0.5.7, 5.2.2 | `Icon` | — | The grey › at the end of a row that opens another screen. The row takes the tap; the › only marks it. |
| 0.0.4 | More button | Button | ✓ `0.0.4-More.button.js` | 0.5.3, 0.5.4, 0.8.2 | `IconButton`, `DropdownMenu` | `PR-6` | ⋮ at the end of a Library row. A tap opens the row's menu: edit, copy, delete, in place of inline icons (UI-SPEC §5). |
| 0.0.5 | Step button | Button | ✓ `0.0.5-Step.button.js` | 0.3.1 | `FilledTonalButton` | `TP-4` | −1, +1, −5 or +5 beside the BPM readout: a tap moves the tempo by that step. A light accent tint with no border, the number in the accent colour and the sign smaller than the number (14 against 22). Readable at arm's length on a music stand, and a fast double tap must not double-apply (UI-SPEC §2.2). |
| 0.0.6 | Icon button | Button | ✓ `0.0.6-Icon.button.js` | 0.1.3, 0.4.3, 0.4.4, 5.2.13 | `IconButton` | `NF-6` | A grey icon in a 48 dp touch target, with a TalkBack label; light grey in the screen header. In the transport and action rows it has a name under the icon (`name`): 64 × 56 dp, the icon in a 40 dp box so every name sits on one line, icon and name a lighter grey; the name follows the button, "Timer", then "Pause" while playing and "Resume" while paused. What a tap does is each button's own: Back, Setlist, tempo trainer, timer, Pause, Save, Reset, Polyrhythm, Volume (UI-SPEC §2.2). |
| 0.0.7 | Play button | Button | ✓ `0.0.7-Play.button.js` | 0.4.3, 0.4.5 | `FilledIconButton` | `NF-2` | The largest control, in the accent colour (UI-SPEC §2.2). Play while stopped, Stop while playing and while paused: Resume is the button on the right (0.4.3). Playback starts at once on press. |
| 0.0.8 | Switch | Control | ✓ `0.0.8-Switch.js` | 0.5.7 | `Switch` | — | On or off; a tap flips it. In Preferences the change applies at once, while playing too (PREFERENCES.md). |
| 0.0.9 | Rubik font | Font | ✓ `0.0.9-Rubik.font.js` | every file | `Typography` | — | The app's typeface, upright and italic, weights 300 to 900: every text but the tempo marking, the group headers and the sheet titles. |
| 0.0.10 | Lobster font | Font | ✓ `0.0.10-Lobster.font.js` | 0.3.3, 0.5.2, 0.7.1 | `Typography` | — | The display typeface of the tempo marking, the group headers and the sheet titles. |
| 0.0.11 | Countdown | Display | ✓ `0.0.11-Countdown.js` | 0.4.3 | `Text`, `AnimatedContent` | `TM-5` | What is left of the count-in, counting down to 1, in the accent colour and in the Pause button's place: 4, 3, 2, 1 in beats; 4.4, 4.3 … 1.1 in bars. The longer the text, the smaller the type. TalkBack reads it as a timer. Gone on the first beat of bar 1. Live mode shows the count-in in the counters row instead (0.2.1, 4.5.7). |
| 0.0.12 | Number field | Control | ✓ `0.0.12-Number.field.js` | 0.7.2, 0.7.3; later 1.9, 5.2.5, 5.2.10 | `OutlinedTextField` | — | A field for a whole number or a time as 00:00. A tap opens the number keyboard. |
| 0.0.13 | Segmented buttons | Control | ✓ `0.0.13-Segmented.buttons.js` | 0.7.2, 0.7.4 | `SingleChoiceSegmentedButtonRow` | — | Options of which one is always chosen, side by side, the chosen one filled. A tap chooses another. |
| 0.0.14 | Checkbox | Control | ✓ `0.0.14-Checkbox.js` | 0.5.3, 0.5.4, 0.7.5 | `Checkbox` | `ST-7`–`ST-9` | Ticked or not; a tap flips it. Several can be ticked at once. |
| 0.0.15 | Slider | Control | ✓ `0.0.15-Slider.js` | 0.7.6, 0.7.7, 5.2.2 | `Slider` | `SN-3`–`SN-4`, `ST-8`, `ST-9` | A track with its thumb, filled up to the value, from `min` to `max`; it fills the width it is given. The fill and the thumb are blue, or a sound's colour (`color`, Sound colours) where the slider belongs to one sound: the faders of 0.7.7 and the pitch and length of 5.2.2. With a notch (the pitch of 5.2.2), a mark across the track that catches the knob while it is dragged near it; the knob glows while it sits there. |
| 0.0.16 | Dropdown | Control | ✓ `0.0.16-Dropdown.js` | 0.4.2 | `DropdownMenu` | `TP-6`, `TP-7` | The chosen value, drawn as the stats row's numbers; a tap opens its options as a 4 × 4 grid, built from those given; opening one grid closes the others. It opens under the value; past the bottom of the screen it opens above the whole column instead, when there is more room there, as in the web's bottom bar. A grid that would still cross a screen edge shrinks to fit and scrolls along each axis it lost. |
| 0.0.18 | Colours | Icon | ✓ `0.0.18-Colours.js` | 0.8.5, 0.8.6, 5.2.2 | `Icon` | `VI-4` | The seven named colours of Sound colours (red, orange, yellow, green, blue, purple, white) and a round swatch of one. The names are stored, not the values, so TalkBack can say them. |
| 0.0.17 | Pause icon | Icon | ✓ `0.0.17-Pause.icon.js` | 0.4.3, 0.4.7 | `Icon` | `TM-6` | The two bars on the Pause button while playing, and on Live mode's Play/Pause key while playing. |
| 0.0.19 | Close button | Button | ✓ `0.0.19-Close.button.js` (web) | 0.9.2 | `IconButton` | `NF-6` | The small round × at the top right of a web window: a click closes it, as Esc and a click on the scrim do. Grey, lighter on a round background under the mouse, with its name as the tooltip. |

### 0.1 Navigation

| ID | Component | File | Used in | Req | What it draws |
|---|---|---|---|---|---|
| 0.1.1 | Bottom bar | ✓ `0.1.1-Bottom.bar.js` (mobile) | every file | `MO-1`, `PR-5` | Metronome · Pattern · Library · Menu, the `active` tab in blue. Live mode replaces it with its own transport (0.4.7); the other screens that open on top have none (N3). |
| 0.1.2 | Top tabs | ✓ `0.1.2-Top.tabs.js` | 4.1, 4.2, 5.1, 5.1.1, 5.2, 8.2.7, 8.2.10 | `PR-5` | The `tabs` across the top, the `selected` one underlined in blue, as wide as the view. |
| 0.1.3 | Screen header | ✓ `0.1.3-Screen.header.js` | 4.3, 4.3.1, 4.3.2, 4.4, 4.4.1, 4.5, 4.5.7, 5.1.1, 5.2.1, 5.2.2, 5.2.13; later the other screens that open on top, which have no bottom bar (N3) | `PR-4` | ← Back, the `heading` on one line, cut with … when it does not fit, and the screen's `action` at the right: in Live mode, Setlist, which opens the setlist sheet (4.5.6). Icon buttons (0.0.6) in light grey. `action-text` makes it a text button in blue instead: Save in the editors, Add 3 in the chooser; `action-disabled` greys it out. |
| 0.1.4 | Selection bar | ✓ `0.1.4-Selection.bar.js` | 4.1.2, 4.2.2 | `PR-6` | In place of the top tabs, as wide as the view, while rows are selected: ×, "2 selected", Select all and Delete (greyed out at 0). A long-press on a row starts it. |
| 0.1.5 | Pager | ✓ `0.1.5-Pager.js` | 6 | `SE-4` | The frame of an Onboarding page: Skip at the top right, and at the foot a dot per page, the current one a blue bar, with Next, or Done on the last page, where Skip goes. |

### 0.2 Beat display

| ID | Component | File | Used in | Req | What it draws |
|---|---|---|---|---|---|
| 0.2.1 | Counters row | ✓ `0.2.1-Counters.row.js` | 1.4–1.5.1, 1.7.2.1, 2.1.2, 2.5.1, 4.5, 4.5.7, 4.5.8 | `TM-8`, `TM-4`, `TM-7`, `TM-5`, `TM-10` | Time · Bar · Beat, whichever are in `show`, in equal columns; one alone is centred. `time-row` gives Time a row of its own, as in 1.5.1; `value-size` sets the size of the values. In Live mode, `time-label` names Time Song, and `setlist` puts the setlist time beside it, its value in grey (4.5); `count-in` puts what is left of the count-in in place of Beat's value, in yellow, under the label Count-in, the type smaller as it grows longer (4.5.7); `next-in` puts what is left of the pause between items there instead, always as mm:ss, in blue and in a smaller type, under the label Next in (4.5.8). |
| 0.2.2 | Beat lights | ✓ `0.2.2-Beat.lights.js` | every Metronome file, 4.5, 4.5.7; later 4.3, 6 | `VI-1`, `ME-5`, `ME-1` | One light per beat, 1 to 16: one row up to 7, a single light centred, compact from 8 and on two rows from 9 (UI-SPEC §2.2). `muted` beats in grey with the mute icon. `playing` lights the current beat at `bpm`. `current` draws a still frame: that beat as the one being played, with no animation (1.14). `columns` sets the most lights a row, all of one size, the last row starting at the left: 4 on the phone and 8 on the web, in full screen (1.15). Each light is coloured by its beat's state, from `accents` (default beat 1) and `muted`: accent orange, normal yellow, muted grey. Each is a button that says its number and state; a picture in Live mode (ADR-0053). |
| 0.2.3 | Animation track | ✓ `0.2.3-Animation.track.js` | 1.4–1.4.2, 1.5, 1.5.1, 1.7.2.1 | `VI-2`, `VI-3` | The line under the lights; `playing` adds the ball, one crossing per beat. Shown only with Beat animation on, off by default, in the Metronome tab. |
| 0.2.4 | Mini-grid | ✓ `0.2.4-Mini.grid.js` | 2, 2.3, 2.5, 2.5.1, 8.2.2, 8.2.3, 4.5 (a pattern item, from its mock script); later 4.3.1, 4.5.3 | `MO-3` | The pattern in place of the lights: rows A/B/C (`row-a`, `row-b`, `row-c`) in the sound colours, one column per slot, cells with 2 px corners, and the `playhead` (4 px corners). Beats and clicks 1 to 16: over 32 columns, blocks of whole beats, their rows shrinking to `max-height` (150 px; the phone's full screen gives more; 136 px with the counters, from 0.2.7, and never closer than 12 px to the button or the tempo's numbers), down to 2 px, the blocks then 4 px apart (ADR-0058, ADR-0059, ADR-0070). A button that sums up the pattern; a picture in full screen (ADR-0053). |
| 0.2.5 | Rhythm grid | ✓ `0.2.5-Rhythm.grid.js` | 2.1, 2.1.2, 8.2.4 | `MO-3` | The grid maximized, as wide as the view: the A/B/C labels, beat numbers and separators, 39 px cells, and the `playhead`; beats and clicks 1 to 16, in one line that scrolls sideways. The pinned A, B and C take the colour of what is behind the grid (`--grid-surface`). Each cell is a switch, in a grid of three rows that is one stop of Tab, moved with the arrows; A, B and C are buttons (ADR-0053). |
| 0.2.6 | Now playing | ✓ `0.2.6-Now.playing.js` | 4.5, 4.5.7; later 4.5.3 | `PR-4` | Live mode's current item, over the beat display: its place in the setlist (`position` / `count`), its `name`, large, and "74 bpm, 4 beats per bar", worded as the preset row words it (0.5.3). The longer the name, the smaller the type, from 32 down to 22 px, then it is cut with …; the line keeps its height, so the lights never move from item to item. |
| 0.2.7 | Display area | ✓ `0.2.7-Display.area.js` (mobile only) | every phone file of the Metronome and Pattern tabs but the rhythm editor's (2.1), the controls hidden (1.5, 1.5.1) and full screen, and the sheets over them (3) | `VI-9`, `VI-1`, `MO-3` | The top of the tab, one height whatever it holds: the counters, the lights or the mini-grid and the animation, written inside it. It centres them between the full-screen button and the tempo, so the tempo and the controls never move; with counters, they take the button's line and the mini-grid is 136 px at most; the animation's line sits just above the tempo (ADR-0059). The mini-grid keeps 12 px of air under the button (or the counters) and over the numbers, and sets its `max-height` from that room. The tempo and the controls are at the same place in Metronome and Pattern, with at least 24 px above the bottom bar when there is room: 58 px at 390 × 844 (ADR-0070). |

### 0.3 Tempo

| ID | Component | File | Used in | Req | What it draws |
|---|---|---|---|---|---|
| 0.3.1 | BPM readout | ✓ `0.3.1-BPM.readout.js` | every Metronome file, 2, 2.3, 2.5, 2.5.1, 8.2.2, 8.2.3; later 4.3, 6 | `TP-5`, `TP-4` | The tempo, large, on its own, and ±1 / ±5 (0.0.5) on either side. The tempo is one thing to move with the arrows (ADR-0053). |
| 0.3.2 | Tempo slider | ✓ `0.3.2-Tempo.slider.js` | as 0.3.1 | `TP-3` | The track and its thumb at `bpm`. The arrows move it (ADR-0053). |
| 0.3.3 | Tempo marking | ✓ `0.3.3-Tempo.marking.js` | as 0.3.1 | `TP-11` | The Italian name of the tempo, right-aligned, in Lobster (0.0.10). Not read on its own: it goes with the tempo (ADR-0053). |
| 0.3.4 | Tempo % buttons | ✓ `0.3.4-Tempo.percent.buttons.js` | 1.1, 1.2.2, 1.2.3, 1.4.1–1.4.3, 1.7.1–1.7.2.1, 2.3, 2.5.1, 8.2.1, 8.2.3 | `TP-9` | Five buttons in place of the stats row while playing, the active `percent` filled: 10 px corners, a 1 px light on top and a 1 px shade at the bottom. |
| 0.3.5 | BPM strip | ✓ `0.3.5-BPM.strip.js` (mobile and web) | 1.5, 1.5.1, 2.1, 2.1.2, 8.2.4, 8.2.5; on the web also the bar of 1, 2, 3 and the preset editor, 4.3 to 4.3.3 | `MO-3` | The − BPM + strip of the rhythm editor. The web's has its parts centred, − and + as buttons, and its number is a field: a click or Tab selects it, the digits typed replace it, three at most, and Enter applies it, kept between 1 and `max`; Esc puts the old one back; ↑ ↓ and Page Up / Page Down move it by 1 and 5. Each new tempo is its `bpm` and a `change` event; `typing` draws it being typed. |

### 0.4 Controls

| ID | Component | File | Used in | Req | What it draws |
|---|---|---|---|---|---|
| 0.4.1 | Collapse chevron | ✓ `0.4.1-Collapse.chevron.js` | every Metronome and Pattern file, 8.2–8.2.3 | `VI-8` | The chevron that hides the stats, transport and action rows; the small one of the `maximized` grid (2.1, 2.1.2) and of the collapsed controls (1.5, 1.5.1); `collapsed`, pointing up, on the web's tab when its bar is hidden. A button, named by what it does where it is (ADR-0053). |
| 0.4.2 | Stats row | ✓ `0.4.2-Stats.row.js` | 1, 1.4, 1.8, 2, 2.5, 3.1, 3.2, 8.2–8.2.3; later 4.3 | `TP-6`, `TP-7` | Beats/bar and Clicks/beat as dropdowns (0.0.16), each listing 1 to 16, with the chosen value shown; Tap tempo, while stopped. The three labels are small light capitals (12 sp, 3 sp apart), so the number under each is what stands out. In the web bar their columns are 108 and 124 px wide, and Tap tempo's 96, to fit the spaced words. |
| 0.4.3 | Transport row | ✓ `0.4.3-Transport.row.js` | every Metronome file, 2, 2.3, 2.5, 2.5.1, 8.2–8.2.3; later 4.3 | `ST-5`, `TM-1`, `TM-3`, `TM-5` | Tempo trainer · Play (0.0.7) · Timer, in three equal columns under those of the stats row (0.4.2), each grey button with its name under it (0.0.6); `playing`: Stop and Pause; with `paused`, ▶ (Resume) in Pause's place; with `count-in`, what is left of it (0.0.11) in place of Pause (1.2.2, 1.2.3). `timer-left`: what is left of Stop after under that button, in blue after a small hourglass, "1:30" or "12 bars"; a tap does nothing (1.2, 1.2.1). |
| 0.4.4 | Action row | ✓ `0.4.4-Action.row.js` | 1–1.4.3, 1.7.1–1.8, 2, 2.3, 2.5, 2.5.1, 3.1, 3.2, 8.2–8.2.3; later 4.3 | `PR-1`, `MO-5`, `MO-4`, `SN-4`, `SN-5`, `SN-8` | Save · Reset · Volume, icon buttons (0.0.6) with their names under them, in three equal columns under those of the stats row (0.4.2); with Polyrhythm before Volume in the Pattern tab (`polyrhythm`), four. In Vibration only, Volume is greyed out with a vibration icon (`vibration`, 1.8). |
| 0.4.5 | Editor transport | ✓ `0.4.5-Editor.transport.js` | 1.5, 1.5.1, 2.1, 2.1.2, 8.2.4, 8.2.5 | `MO-3` | Beats/bar · Play (0.0.7) · Clicks/beat, under the maximized grid, and in the collapsed controls of the Metronome tab (1.5). Its labels are written as the stats row's (0.4.2). |
| 0.4.6 | Mixer button | ✓ `0.4.6-Mixer.button.js` | 2.1, 2.1.1, 2.1.2, 4.3.1.1, 8.2.4 | not in the docs | The Mixer button of the rhythm editor; it opens the Volume & mixer sheet (3.3) over it (N8). Beside Reset (0.4.8) at the top left, as on the web, with × (0.4.10) at the right; at the top right in a preset's editor (4.3.1.1), which has no ×. |
| 0.4.7 | Live transport | ✓ `0.4.7-Live.transport.js` | 4.5, 4.5.7; later 4.5.3 | `PR-4`, `TM-6` | Previous · Play/Pause · Stop · Stop setlist · Next, five equal 72 px keys across the foot of Live mode, in place of the bottom bar. Stop takes the current item back to its start; Stop setlist, a bar beside the square, takes the setlist back to its first item. Play/Pause in the accent colour, with Pause (0.0.17) while `playing`; dimmed and off during a `count-in`, as there is no pause then (UI-SPEC §3). The others grey with light icons. Previous and Next are greyed out on the `first` and the `last` item. A jump made while playing waits for the next bar, its key ringed in blue until then (`queued`, 4.5.1). |
| 0.4.8 | Editor reset | ✓ `0.4.8-Editor.reset.js` | 2.1, 2.1.1, 2.1.2, 4.3.1.1 | `MO-5` | ↺ at the top left of the rhythm editor, with Mixer (0.4.6) beside it: the grid back to the standard pattern at once, with Undo (2.1.1) (N8). |
| 0.4.9 | Full-screen button | ✓ `0.4.9-Full.screen.button.js` | every Metronome and Pattern file but the rhythm editor's (2.1), and the web views drawn over them (3, 5, 6) | `VI-9` | Four corners at the top right of the tab: the beat display alone, full screen (1.15, 2.4). `exit`, the corners turned in, in the same place in full screen: back to the tab. Placed absolutely; the phone puts it 12 px from the top and the right, the web under the top nav. |
| 0.4.10 | Editor close | ✓ `0.4.10-Editor.close.js` | 2.1, 2.1.1, 2.1.2, 8.2.4 | `MO-3` | × at the top right of the rhythm editor: it closes the editor and goes back to the Pattern tab, as ∧ does, where a window has its × (0.0.19). On the web, under the top nav at the right of the view. Not in a preset's rhythm editor (4.3.1.1), whose ← goes back. |

### 0.5 Lists

| ID | Component | File | Used in | Req | What it draws |
|---|---|---|---|---|---|
| 0.5.1 | Search field | ✓ `0.5.1-Search.field.js` | 4.1, 4.1.1–4.1.4, 4.1.6, 4.2, 4.2.1, 4.2.2, 5.2, 8.2.7, 8.2.10; later 4.4.1 | `PR-6` | The rounded search field under the top tabs, as wide as the view less 16 at each side. With `value`, what was typed, a blue edge and × to clear it (4.1.6). |
| 0.5.2 | Group header | ✓ `0.5.2-Group.header.js` | 5.1, 5.2, 5.2.1; later 5.2.3–5.2.7 | `SE-2` | The blue Lobster (0.0.10) title over a group of rows. |
| 0.5.3 | Preset row | ✓ `0.5.3-Preset.row.js` | 4.1, 4.1.1–4.1.4, 4.4.1, 5.1.1; later 4.5.6 | `PR-5`, `PR-6` | Name, mode icon, "96 bpm, 4 beats per bar" and ⋮ (0.0.4). With `select`, a checkbox (0.0.14) before the name in place of ⋮, ticked rows a shade lighter: the preset chooser (4.4.1), and later multi-select (4.1.2). |
| 0.5.4 | Setlist row | ✓ `0.5.4-Setlist.row.js` | 4.2, 4.2.1, 4.2.2, 5.1.1 | `PR-3`, `PR-6`, `DP-1` | Name and ⋮ (0.0.4); every second row a shade darker. With `select`, a checkbox (0.0.14) before the name in place of ⋮, a ticked row a shade lighter; `detail` adds a grey line under the name, "6 presets" (5.1.1). |
| 0.5.5 | Add button | ✓ `0.5.5-Add.button.js` | 4.1, 4.1.1, 4.1.3–4.1.6, 4.2, 5.2.13 | `PR-3` | The round + button over the list. |
| 0.5.6 | Link row | ✓ `0.5.6-Link.row.js` | 4.4, 5.1, 5.3, 5.4 | `DP-1`, `DP-2`, `SE-5`, `PR-3` | An icon, a title, a subtitle and › (0.0.3): the row opens a screen. With `plain`, no ›: the row does something in place, as Create new preset in 4.4.. More icons for Help, About and Donate: guide, feedback, privacy, licences, code, donate (a heart); with `external`, ↗ in place of ›, for a row that opens the browser or another app. |
| 0.5.7 | Preference row | ✓ `0.5.7-Preference.row.js` | 3.1, 3.2, 4.4, 4.5.6, 5.2; later 5.2.1–5.2.7 | `SE-1`, `TM-10` | A title, an optional subtitle, and a value, a switch (0.0.8) or › (0.0.3); with both a switch and a link, a split row: the text opens the screen and the switch, behind a divider, turns it on or off (MIDI); or the title alone, over other controls in a sheet. With `icon="rest"`, an icon before the title, the quarter rest of music notation (the zigzag with a curl), as the pause between items has it in 4.5.6. |
| 0.5.8 | Item row | ✓ `0.5.8-Item.row.js` | 4.4, 4.5.6 | `PR-4`, `PR-3` | A row of the setlist sheet in Live mode: the item's place, its name, cut with … when it does not fit, and its tempo. The current item has a blue ▶ before its place and a lighter row; `queued` rings the place of an item that a jump waits for (4.5.1). With `handle`, a row of the setlist editor (4.4): no ▶ column, and a ≡ at the right to drag it. |
| 0.5.9 | Row menu | ✓ `0.5.9-Row.menu.js` | 4.1.1, 4.2.1, 5.2.1 | `PR-6`, `SN-1` | The menu that a row's ⋮ (0.0.4) opens, under it at the right: one line per action. A tap on an action does it; a tap anywhere else closes it. Drawn first for My sets: Rename, Copy to Custom, Delete. |
| 0.5.10 | Empty state | ✓ `0.5.10-Empty.state.js` | 4.1.5, 4.1.6, 4.2.4, 4.5.5 | `PR-5`, `PR-6` | A large grey icon in a circle (presets, setlists or search), a heading and a line that says what to do, centred under the tabs. One design for both lists and for a search that finds nothing. `action` adds a filled blue button: Add presets in 4.5.5. |
| 0.5.11 | Main switch | ✓ `0.5.11-Main.switch.js` | 5.2.7–5.2.7.3 | `EX-3` | The switch at the top of a screen that turns the whole feature on or off, as Android's settings have it: a wide rounded bar, tinted while on. |

### 0.6 Feedback

All drawn: 0.6.3 in its view (5.1.5), the others as components.

| ID | Component | Type | File | Req · Pri | What to draw |
|---|---|---|---|---|---|
| 0.6.1 | Long-press help | Overlay | ✓ `0.6.1-Help.tip.js` | `SE-3` · P2 | A light card with the control's name in bold and what it does, and an arrow pointing at the control, above it or `below` it. The same card for any control, icon, light or preference row; holding never does the control's own action (1.13). A tap or a click anywhere closes it, so it never stays over what a control opens, on every platform. |
| 0.6.2 | Snackbar | Snackbar | ✓ `0.6.2-Snackbar.js` | — | Drawn for 1.12 and 2.1.1: a light bar over the foot of the view, on a phone centred on the bottom bar where there is one, on the web just above the bar of controls where there is one, with a `message` and one `action` in blue, two lines at most with the same room inside as one: a long `name`, where `{name}` stands in the message, is cut with …. One template for: undo after a delete or a Reset; "Saved at 420 BPM, playing at 300. Raise Maximum BPM in Preferences."; "Page Down moved from Next item"; on the web, once, at the first Play, the hint to use split screen, only on a tablet whose browser stops the sound of a hidden page (ADR-0049). |
| 0.6.3 | Inline error | Inline | in its view (5.1.5) | UI-SPEC §8 · P1 | A specific message, never a toast that says "Error": audio device failure on the main screen and in Live mode, import failure in 5.1.5.. Drawn in 5.1.5: under the row that started it, a dark red card with a red bar at the left, ⓘ, what failed in bold, why, and × to close it |
| 0.6.4 | Screen flash | Overlay | ✓ `0.6.4-Screen.flash.js` | `VI-4` · P2 | The screen's background in the colour of the sound that clicked (0.0.18), at its brightest; the lights, numbers, buttons and bottom bar stay on top, uncovered. It fades within half the gap to the next flash or 150 ms. Also in Live mode (1.14). With `follow`, it runs in time with the beat lights and takes each beat's colour from its light, that is from the beat's state, accented or normal, wherever it is; a muted beat does not flash. `subdivision`: a subdivision click, in the subdivision colour. |
| 0.6.5 | Dialog | Dialog | ✓ `0.6.5-Dialog.js` | 1.11, 4.1.4, 4.3.2, 5.1.2–5.1.4, 5.2.1.1, 5.2.2.1, 5.2.8–5.2.11 | A modal card over a scrim: a title, the text it holds and text buttons at the bottom right, the cancelling one first and the `primary` one in bold blue; `icon="warning"` puts a triangle over a centred title (5.2.11). Drawn first for 4.3.2.; `disabled` greys out a button that cannot be pressed yet, as Save while a name is taken (5.2.2.1) |
| 0.6.6 | Progress bar | Progress | ✓ `0.6.6-Progress.bar.js` | 5.1.2 | UI-SPEC §10 · P2 | A thin blue bar over a grey track, filled to `value` (0–100); without a value, a short stretch slides along it. |

### 0.7 Sheets

| ID | Component | File | Used in | Req | What it draws |
|---|---|---|---|---|---|
| 0.7.1 | Bottom sheet | ✓ `0.7.1-Bottom.sheet.js` (mobile) | 3.1, 3.2, 5.2.2; later 2.2, 3.3, 4.5.6 | UI-SPEC §4.2 | A modal sheet over the view and the bottom bar: the scrim, the drag handle, the `heading` in Lobster (0.0.10) and its content, which scrolls when it does not fit. It closes by swiping it down, tapping outside it or the back gesture. |
| 0.7.2 | Length row | ✓ `0.7.2-Length.row.js` | 3.1, 3.2 | `TM-1`, `TM-2`, `TM-5`, `ST-1`, `ST-2` | How long, under the switch row it belongs to, and only while that switch is on (`off`): a number field (0.0.12), showing the `time` when the `unit` is Time, and the `units` to choose from (0.0.13). Turning the switch off keeps its values. |
| 0.7.3 | Fields row | ✓ `0.7.3-Fields.row.js` | 3.1; later 5.2.5 | `ST-3` | Number fields (0.0.12) side by side, each with its name above it; with `inline`, one row per field, its name on the left and its field on the right. |
| 0.7.4 | Choice row | ✓ `0.7.4-Choice.row.js` | 3.1 | `ST-4`, `ST-8`, `ST-9` | Options across the sheet (0.0.13), under the row that names them or beside its own `name`; only while its switch is on (`off`), if it has one. |
| 0.7.5 | Check row | ✓ `0.7.5-Check.row.js` | 3.1, 5.1.1 | `ST-7`–`ST-9` | A checkbox (0.0.14) with its name; ticked or not (`on`). On the right, the percentage it mutes, if it has one. Unticking hides the rows under it and keeps their values. |
| 0.7.6 | Percent slider | ✓ `0.7.6-Percent.slider.js` | 3.1 | `ST-8`, `ST-9` | A slider (0.0.15) for the percentage that the check row above it shows. |
| 0.7.7 | Fader row | ✓ `0.7.7-Fader.row.js` | 3.3 | `SN-3`–`SN-4` | A name on the left and a fader (0.0.15) filling the rest: Accent, Beat, Subdivision and Master in Metronome mode; A, B, C and Master in Pattern mode. Only the name changes. Tapping the name plays that sound. |
| 0.7.8 | Dropdown row | ✓ `0.7.8-Dropdown.row.js` | 2.2 | `MO-4` | A name on the left and, on the right, a dropdown (0.0.16) with the chosen value. In 2.2 the mock restyles it: the name sits above the dropdown, centred, in a three-column row. |

### 0.8 Forms

| ID | Component | File | Used in | Req | What it draws |
|---|---|---|---|---|---|
| 0.8.1 | Text field | ✓ `0.8.1-Text.field.js` | 1.11, 4.3, 4.3.1, 4.3.2, 4.4, 5.2.1.1, 5.2.2.1, 5.2.10 | `PR-1`, `PR-3` | A one-line field with its label on the top edge; a `helper` line or an `error` (red) under it; `focused` draws the blue edge; `placeholder` for an empty one; `surface` the colour behind the label inside a dialog; `numeric` the number keyboard and `suffix` a word at the right (5.2.10). The name of a preset or a setlist. |
| 0.8.2 | Radio list | ✓ `0.8.2-Radio.list.js` | 5.1.3, 5.2.1, 5.2.8 | `EN-2`, `SN-6`, `SN-8`, `EX-3` | The options of a single-choice dialog, one row each with a round mark, the chosen one in blue; a tap chooses and closes. A small `note` under it; it scrolls past about seven rows (MIDI channel).. With `more`, the options it names end with ⋮ (0.0.4): the user's own sets in 5.2.1 |
| 0.8.3 | Slider field | ✓ `0.8.3-Slider.field.js` | 5.2.9 | `TP-1`, `VI-3` | The value large in blue over a slider (0.0.15), with the lowest and highest value at its ends; `max-label` replaces the top, and the value, with a word (Never). A small `note` under it. |
| 0.8.4 | Latency control | ✓ `0.8.4-Latency.control.js` | 5.2.3 | `EN-5` | The name of the active output, the offset large, and a slider (0.0.15) from −200 to +500 ms with a Play button (0.0.7) beside it, so the click sounds while it is adjusted. It edits that output's offset only. |
| 0.8.5 | Colour row | ✓ `0.8.5-Colour.row.js` | 5.2.4, 5.2.4.1 | `VI-4`, `ME-5` | Accent, Beat or Subdivision, and the chosen colour at the right as its name and a swatch (0.0.18). A tap opens the palette. |
| 0.8.6 | Palette | ✓ `0.8.6-Palette.js` | 5.2.4.1 | `VI-4` | The seven colours (0.0.18) as a grid of swatches with their names, the chosen one ringed in white with a tick; a tap chooses and closes. |
| 0.8.7 | Input row | ✓ `0.8.7-Input.row.js` | 5.2.6, 5.2.6.1, 5.2.7, 5.2.7.1 | `EX-2`, `EX-3` | An action, when it applies (Live mode, Outside live mode), and its inputs as chips with ×, then a button that adds one: Add key or Learn. `waiting` makes the button Listening…. |

### 0.9 Web

The pieces only the web views draw, in [`web-tablet/components/`](web-tablet/components/). They take the place
of the bottom bar and of the bottom sheet, which only the mobile views draw (§15).

| ID | Component | File | Used in | Req | What it draws |
|---|---|---|---|---|---|
| 0.9.1 | Top nav | ✓ `0.9.1-Top.nav.js` | every web file but Live mode (4.5) | `MO-1`, `PR-5` | The bar across the top of the web view: the app's logo, alone with no tile, and its name at the left, Metronome · Pattern · Library in the middle, the `active` one in blue and underlined, and Menu at the right, which opens the Menu window; `active="menu"` while it is open. The keys 1, 2 and 3 open the tabs. |
| 0.9.2 | Window | ✓ `0.9.2-Window.js` | web 2.2, 3.1–3.3, 4.3–4.4.1, 4.5.6, 4.5.6.1, 5.1–5.4 | UI-SPEC §4.2, §9, §10 | What opens over a web view in place of a sheet or a screen: a card in the middle over a scrim, the `heading` at the top left, ← before it with `back`, an `action-text` button and the close button (0.0.19) at the top right. Esc and a click on the scrim close it. Its content is a column, as the mobile screen it replaces, and scrolls under the title. `width` and `height` set its size: the Menu keeps 640 × 804 for every screen under it. Dialogs (0.6.5) open over it. It holds the keyboard and the screen reader while open, and Esc closes it (ADR-0053). |

## 1. Metronome tab

Route `metronome`, standard mode. The Pattern tab shares this layout
([ADR-0014](../../adr/0014-bottom-bar-navigation.md)), so 1.1–1.3, 1.6 and 1.8–1.12 apply to
it too; its collapsed state is 2.1. The sheets this tab opens are in §3.

| ID | View | Type | File | Req · Pri | What to draw |
|---|---|---|---|---|---|
| 1 | Metronome tab | Tab | ✓ `1-Main.html` | `MO-2` · P0 | Beat lights; BPM readout; ±1 / ±5; slider; tempo marking; collapse chevron; Beats/bar, Clicks/beat, Tap tempo; tempo trainer · Play · timer; Save · Reset · Volume. The file shows the stopped state (▶). |
| 1.1 | Transport states | State | ✓ `1.1-Main-playing.html`; the others prop | UI-SPEC §3, `TM-5`, `TM-6` · P0 | Stopped (▶); count-in, with what is left of it in place of Pause (1.2.2, 1.2.3); playing, with the current beat lit; paused, after Pause or lost audio focus. The file shows playing: Stop in place of Play, Pause in place of the timer, the tempo % buttons in place of the stats row. Paused: 1.1.1. Stop after armed: 1.2. |
| 1.1.1 | Paused | State | ✓ `1.1.1-Main-paused.html` | `TM-6` · P0 | After Pause or lost audio focus: ▶ (Resume) in Pause's place, Stop still in the centre, the lights standing on their beat; the counters and the elapsed time stand still (N1). |
| 1.2 | Practice states | State | ✓ `1.2-Main-timer.html` (timer armed); the trainer on is a prop | `ST-5`, `TM-3` · P1 | Tempo trainer on, by either of its switches: an active state nobody can miss. Timer armed: remaining bars or time under Pause while playing, drawn in 1.2. Elapsed time is not here but in 1.4. |
| 1.2.1 | Timer armed, paused | State | ✓ `1.2.1-Main-timer-paused.html` | `TM-3`, `TM-6` · P1 | 1.2 paused, as 1.1.1: "⧗ 1:30" under ▶, standing still until Resume (N10). |
| 1.2.2 | Count-in in bars | State | ✓ `1.2.2-Main-countIn.bars.html` | `TM-5` · P1 | Playing, with Stop in place of Play: bar and beat left, counting down to 1 in place of Pause (4.4, 4.3 … 1.1 in 4/4); on the first beat of bar 1 the Pause button comes back. The first beat of each bar is accented. The file counts 4 bars at 74 BPM, then shows Pause. |
| 1.2.3 | Count-in in beats | State | ✓ `1.2.3-Main-countIn.beats.html` | `TM-5` · P1 | As 1.2.2, with only the beats left (4, 3, 2, 1) and no accent. The file counts 4 beats at 74 BPM, then shows Pause. |
| 1.3 | Muted | State | prop | `SN-5`, `VI-5` · P0 | The Volume button shows the mute; the lights keep running. |
| 1.4 | Counters and animation | State | ✓ `1.4-Main-counters.html` | `TM-8`, `TM-4`, `VI-2` · P0 | Time (the elapsed time, 00:00), Bar and Beat above the lights, left to right; the animation track below them, just above the tempo, one crossing per beat. Each of the three can be on alone. The file shows Bar and Beat, stopped. Stopped: 00:00, 1 and 1, or the final values with Keep after stop (`TM-9`). |
| 1.4.1 | Counters playing | State | ✓ `1.4.1-Main-counters-playing.html` | `TM-8` · P2 | Bar and Beat while playing, as 1.1. |
| 1.4.2 | Counters with elapsed time | State | ✓ `1.4.2-Main-counters-elapsed.time.html` | `TM-4`, `TM-8` · P2 | Time · Bar · Beat in three equal columns. |
| 1.4.3 | Elapsed time alone | State | ✓ `1.4.3-Main-counters-elapsed.time.alone.html` | `TM-4` · P2 | Time on its own, centred, with Bar and Beat off; playing. |
| 1.5 | Controls collapsed | State | ✓ `1.5-Main-buttons.hidden.html` | `VI-8` · P2 | The chevron hides the tempo trainer, the timer, the action row and the readout, slider and marking. The controls left take the shape of the rhythm editor's (2.1): the small ∧, Beats/bar · Play or Stop · Clicks/beat (0.4.5) and − BPM + across the screen (0.3.5); the counters, the lights and the animation grow above. Beats/bar and Clicks/beat go to 16 here, as in the stats row. |
| 1.5.1 | Collapsed, with elapsed time | State | ✓ `1.5.1-Main-buttons.hidden-elapsed.time.html` | `TM-4` · P2 | Time takes its own row above Bar and Beat: at that size 00:00 does not fit a third of the width. Playing, with the current beat lit. |
| 1.6 | Tempo % buttons | State | ✓ in `1.1-Main-playing.html` | `TP-9` · P1 | Five buttons, four editable and a fixed 100 %, in place of Beats/bar, Clicks/beat and Tap tempo while playing; the active one filled. No swipe. A tap animates the tempo slider to the new tempo: not drawn, the mockups are static. |
| 1.7 | Beats per bar limits | State | prop `beats-per-bar` | `ME-1` · P0 | The two ends of the 1–16 range, below. |
| 1.7.1 | 1 beat per bar | State | ✓ `1.7.1-Main-beats.per.bar-1.html` | `ME-1`, `VI-2` · P0 | One light, centred, lit for the first half of every beat, and a smooth animation, a case that is easy to regress (UI-SPEC §2.2). Playing. |
| 1.7.2 | 16 beats per bar | State | ✓ `1.7.2-Main-beats.per.bar-16.html` | `ME-1`, `NF-6` · P0 | Two compact rows of eight (UI-SPEC §2.2): full width with 3 px side margins, 48 dp per light, 24 px between rows; the current beat keeps its size with a 2 px white ring, so it neither overlaps nor is cut off (ADR-0069). Playing. |
| 1.7.2.1 | 16 beats with counters | State | ✓ `1.7.2.1-Main-beats.per.bar-16-counters.html` | `ME-1`, `TM-4`, `TM-8`, `VI-2` · P2 | 1.7.2 with Time · Bar · Beat above the two rows of lights and the animation track below them, as 1.4.2: the fullest the display area (0.2.7) gets with lights, the tempo and the controls where they are without them. Playing. |
| 1.8 | Vibration only | State | ✓ `1.8-Main-vibration.only.html` | `SN-8` · P3 | The Volume button stays in the action row, greyed out as disabled, with a vibration icon in place of the speaker: it shows the mode and does nothing on a tap. |
| 1.9 | BPM entry | Sheet | ✓ `1.9-Main-bpm.entry.html` | `TP-5` · P1 | Opened by a long-press on the readout. A number field; letters rejected, values outside 1 to Maximum BPM clamped. |
| 1.11 | Save preset | Dialog | ✓ `1.11-Main-save.html` | `PR-1` · P1 | A name field, filled in with a generated name such as "74 bpm, 4 beats per bar", as Library-presets shows, with " (2)" when that name is taken. A name another preset has cannot be saved: the field says why and Save is greyed out (#taken, ADR-0034). With a preset loaded, the name starts as its name, and keeping it replaces it, with Undo: 1.11.1, 1.11.1.1 (N4). |
| 1.11.1 | Save, a preset loaded | Dialog | ✓ `1.11.1-Main-save-loaded.html` | `PR-1` · P1 | Waltz practice loaded and its tempo raised: the name starts as "Waltz practice". Keeping it replaces the preset at once, with Undo (1.11.1.1); another name makes a new one and leaves it as it was (N4). |
| 1.11.1.1 | Replaced | Snackbar | ✓ `1.11.1.1-Main-save-loaded-replaced.html` | `PR-1` · P1 | No dialog: the preset is replaced at once, keeping its id and its place in its setlists, and the snackbar (0.6.2) says "Waltz practice replaced" with Undo, which puts the old version back (N4). |
| 1.12 | Reset | Snackbar | ✓ `1.12-Main-reset.html` | `MO-5` · P1 | No confirmation: the pattern resets at once and the snackbar (0.6.2) offers Undo. Held 1.5 s, the tempo too (1.12.1, 1.12.2). |
| 1.12.1 | Reset held | Overlay | ✓ `1.12.1-Main-reset-hold.html` | `MO-5`, `SE-3` · P1 | The help card (0.6.1) over Reset and a ring around it, filling: at 0.5 s both appear, and 1 s later the ring is full. Let go early and nothing changes. The ring is drawn in the view. |
| 1.12.2 | Pattern and tempo reset | Snackbar | ✓ `1.12.2-Main-reset-tempo.html` | `MO-5` · P1 | The ring full: standard pattern, 120 BPM, a short buzz, and "Pattern and tempo reset" with Undo for both. |
| 1.13 | Long-press help | Overlay | ✓ `1.13-Main-long.press.help.html` | `SE-3` · P2 | Tap tempo held: the help card (0.6.1) above it, and no tap counted. #light: a beat light held, the card under it. The same card on every screen. |
| 1.14 | Screen flash | Overlay | ✓ `1.14-Main-screen.flash.html` | `VI-4` · P2 | A still frame while playing, at the moment beat 1 sounds: an accent, so the background is the accent's colour, orange, under the controls (0.6.4). The colour is the beat's state, wherever the beat is. #beat: beat 2, a normal beat, yellow. #subdivision: the second click of beat 2, with Flash on subdivision on: green, while the light of beat 2 stays lit. |
| 1.15 | Full screen | State | ✓ `1.15-Main-full.screen.html` | `VI-9` · P2 | The Full-screen button (0.4.9) at the top right shows the lights alone, playing, as large as the width allows: no counters, no controls, no bottom bar. The lights stay across, at most 4 a row (`columns="4"`). The same button, its corners turned in, in the same place, goes back to the tab; Back does too. |
| 1.15.1 | Full screen, 16 beats | State | ✓ `1.15.1-Main-full.screen-16.html` | `VI-9` · P2 | Four rows of four, every light the size of 1.15's, the last row starting at the left; 5 to 15 beats fill the rows the same way. |
| 1.16 | Short screen | State | ✓ `1.16-Main-short.screen.html` | `NF-6`, `MO-2` · P2 | The Metronome tab on an Android phone of 360 × 640 dp, 592 without the system's bars: the gaps, the tempo's numbers and the icons smaller, as 16 lights need, every button 48 (ADR-0061). |
| 1.16.1 | Short screen, scrolling | State | ✓ `1.16.1-Main-short.screen-scrolls.html` | `NF-6`, `ME-1` · P3 | 16 lights, the counters and the animation on 320 × 520: every step taken, targets of 44, and what is above the bottom bar scrolls (ADR-0061). |

## 2. Pattern tab

Route `metronome`, advanced mode. As §1, with the mini-grid in place of the beat lights. The
polyrhythm button appears only here, in the action row between Reset and Volume
([ADR-0015](../../adr/0015-polyrhythm-button-in-action-row.md)).

| ID | View | Type | File | Req · Pri | What to draw |
|---|---|---|---|---|---|
| 2 | Pattern tab | Tab | ✓ `2-Patterns.html` | `MO-3` · P1 | The mini-grid in place of the lights: three rows in the sound colours, one column per slot, and a playhead. Action row: Save · Reset · Polyrhythm · Volume. The file shows the stopped state. |
| 2.1 | Rhythm editor | State | ✓ `2.1-Patterns-maximized.html` | `MO-3` · P1 | The grid maximized: A/B/C labels (a tap plays the sound), beat numbers and separators, playhead; a Mixer button; Beats/bar · Play · Clicks/beat; a − BPM + strip. A tap on a cell turns that sound on or off. While playing, the grid scrolls by itself to follow the playhead (UI-SPEC §4.1); the static mockup cannot show it. It opens with the chevron ∨, as 1.5, or a tap on the mini-grid; ∧ goes back, and so does × at the top right (0.4.10). Reset (0.4.8) and Mixer beside it at the top left, as on the web; Polyrhythm stays in the Pattern tab (N8). |
| 2.1.1 | Reset grid | Snackbar | ✓ `2.1.1-Patterns-maximized-reset.html` | `MO-5` · P1 | Back to the standard pattern (DOMAIN §5.2). Its button is ↺ at the top left of the editor (0.4.8, N8); no confirmation, and the Undo snackbar as in 1.12. |
| 2.1.2 | Editor with counters | State | ✓ `2.1.2-Patterns-maximized-counters.html` | `TM-4`, `TM-8` · P2 | The counters row, Time · Bar · Beat, across the top between Mixer and ×. |
| 2.2 | Polyrhythm generator | Sheet | ✓ `2.2-Patterns-polyrhythm.html` | `MO-4` · P1 | Three pickers in one centred row: Voice A (the pulse, beats per bar), Voice B and Voice C, each number in the colour of its row in the mini-grid; Voice C is optional, "-" by default, which makes it a two-voice polyrhythm; a caption such as "4 over 6", and below it the clicks per beat, lcm(A, B, C) ÷ A (2 here); only combinations that fit are offered; a line saying the grid will be replaced with no undo; Generate. Voice A writes row A, B row B, C row C (UI-SPEC §12.3). |
| 2.3 | Pattern playing | State | ✓ `2.3-Patterns-playing.html` | `MO-3` · P1 | As 1.1, in the Pattern tab: Stop, Pause, the tempo % buttons, and the playhead on the mini-grid. |
| 2.4 | Pattern full screen | State | ✓ `2.4-Patterns-full.screen.html` | `VI-9` · P2 | As 1.15, in the Pattern tab: the mini-grid alone, playing, across the whole width, and the same button to go back. |
| 2.5 | A long bar | State | ✓ `2.5-Patterns-long.bar.html` | `MO-3` · P1 | 16 beats of 9 clicks: the mini-grid in six blocks, the tallest it gets, 150 px, cut between beats (ADR-0058), clear of the full-screen button, the tempo and the controls where they are with one block (ADR-0059). |
| 2.5.1 | A long bar with counters | State | ✓ `2.5.1-Patterns-long.bar-counters.html` | `MO-3`, `TM-4`, `TM-8` · P2 | 2.5 playing with Time · Bar · Beat on the button's line: the mini-grid under them with lower rows, 136 px at most, the playhead in its block. |

## 3. Sheets

Modal bottom sheets, opened from the Metronome and Pattern tabs; 3.1 and 3.2 also from the preset
editor, and 3.2 from Live mode. Changes apply at once and the back gesture keeps them
(UI-SPEC §4.2).

| ID | View | Type | File | Req · Pri | What to draw |
|---|---|---|---|---|---|
| 3.1 | Tempo trainer | Sheet | ✓ `3.1-Main-tempo.trainer.html` | `ST-1`–`ST-4`, `ST-7`–`ST-9`, `TM-5` · P1 | Over view 1, stopped; it scrolls when it does not fit. Speed trainer, on or off: step BPM as one row, then Step every (N bars or N seconds), then Maximum tempo, a switch with a maximum BPM text field (off: the Max BPM preference); the start is the current tempo; up, down, or up then down. Mute bars/beats, on or off, with three checkboxes that can be combined: Regular bars (play N, mute M), Random bars and Random beats (up to a percentage of the time, and Increase over: Off, 30 s, 1 m, 2 m, 5 m). Count-in in bars or beats, the same setting as the timer's. Defaults (UI-SPEC §4.2): step 5 BPM, every 4 bars (1 to 99) or 30 seconds (1 to 600), each unit keeping its own number, maximum 135 BPM with its switch off, up; play 3 and mute 1, each 1 to 99; random 20 %, from 5 to 95 % in steps of 5. The file shows every switch and checkbox on, with the default numbers. |
| 3.2 | Timer | Sheet | ✓ `3.2-Main-timer.html` | `TM-1`, `TM-2`, `TM-5` · P1 | Over view 1, stopped. Count-in: a switch and, while on, 1 to 99 bars or beats. Stop after: a switch and, while on, 1 to 9999 bars or a time up to 99:59; off, it never stops by itself. Turning a switch off keeps its values. No elapsed-time switch: it is a preference (5.2). The file shows Count-in at 1 bar and Stop after on Time at 00:00, which means no time is set; bars are `unit` and `value`, and a switch turned off is `switch="off"` with `off` on its length row. |
| 3.3 | Volume & mixer | Sheet | ✓ `3.3-Main-volume.html`; Pattern mode ✓ `3.3-Patterns-volume.html` | `SN-3`–`SN-5` · P0 | Mute, the only one in the app; master volume from 0 to 150 %; accent, beat and subdivision faders, each 0 to 150 % and each name playing its sound (A, B and C in Pattern mode). Under the faders, a full-width **Restore mixer** button, greyed out when they all sit at 100 %: it sets the click faders back to 100 % at once, with no confirmation and an Undo snackbar (0.6.2), as Reset does (1.12). Master and mute are not touched. Gone in Vibration only. |

## 4. Library

Route `library`. Presets and Setlists are the top tabs of one screen, and the selected tab
survives rotation ([ADR-0007](../../adr/0007-compose-single-source-of-truth.md)). Shared list
behaviour is in UI-SPEC §5.

| ID | View | Type | File | Req · Pri | What to draw |
|---|---|---|---|---|---|
| 4 | Library | Tab | — | `PR-5` · P1 | Top tabs Presets · Setlists over a search field and a list. |
| 4.1 | Presets | Top tab | ✓ `4.1-Library-presets.html` | `PR-5` · P1 | Rows: name, mode icon, "96 bpm, 4 beats per bar", ⋮. A tap loads the preset; while playing, it starts at the end of the bar, with its count-in (ADR-0020). The tap also switches to its tab, Metronome or Pattern (N5). The + opens New preset (4.3.3); presets also come from Save (1.11) and from Create new preset in the setlist editor (4.4) (N6). |
| 4.1.1 | Row menu | Menu | ✓ `4.1.1-Library-presets-menu.html` | `PR-6` · P2 | Edit (4.3) · Copy, right under it, named "Funk groove (2)" · Delete, at once with Undo, or after a dialog when setlists use it (4.1.4). The row menu (0.5.9) under the ⋮. |
| 4.1.2 | Multi-select | State | ✓ `4.1.2-Library-presets-select.html` | `PR-6` · P2 | A long-press starts it. The selection bar (0.1.4) in place of the tabs; a checkbox on every row, the ticked ones lighter; a tap ticks instead of loading. Delete deletes all with one Undo; if some are in setlists, one dialog asks first (4.1.4#several). |
| 4.1.3 | Swipe to delete | State | ✓ `4.1.3-Library-presets-swipe.html` | `PR-6` · P2 | The row dragged left over red, with a bin and Delete; past half the width it goes, before that it springs back. Then the undo snackbar (0.6.2, #deleted). Drawn on the last row, as it must work there too. |
| 4.1.4 | Delete a preset in use | Dialog | ✓ `4.1.4-Library-presets-delete.in.use.html` | `PR-3` · P1 | "Funk groove is in 2 setlists": deleting it also takes it out of them, naming them. Cancel · Delete. Delete removes it from the setlists too, and the snackbar offers Undo, which puts each item back where it was (#deleted). A selection asks once, listing each preset with its setlists (#several). DOMAIN §7, ADR-0033. |
| 4.1.5 | Empty | State | ✓ `4.1.5-Library-presets-empty.html` | `PR-5` · P1 | No search; the empty state (0.5.10): "No presets yet" and how to make one: Save on the Metronome or Pattern tab, or + (N6). |
| 4.1.6 | No results | State | ✓ `4.1.6-Library-presets-no.results.html` | `PR-6` · P2 | The search keeps "samba" with ×, and the empty state (0.5.10) says nothing matches it and to clear the search. |
| 4.2 | Setlists | Top tab | ✓ `4.2-Library-setlists.html` | `PR-3`, `PR-5` · P1 | Rows: name, ⋮; a + button. A tap opens Live mode (4.5). On the web and the tablet apps, from 720 px wide, two panes: the list at the left and, at the right, the chosen setlist (here With the band, chosen) with Edit, Start live and its items; a tap then chooses a row and Start live opens 4.5 (UI-SPEC §2.4, ADR-0054). |
| 4.2.1 | Row menu | Menu | ✓ `4.2.1-Library-setlists-menu.html` | `PR-6` · P2 | Edit (4.4) · Copy, with the same items and pause · Delete, never blocked; its presets stay. |
| 4.2.2 | Multi-select | State | ✓ `4.2.2-Library-setlists-select.html` | `PR-6` · P2 | As 4.1.2; the + goes while selecting, and Delete is never blocked. |
| 4.2.3 | Swipe to delete | State | as 4.1.3 | `PR-6` · P2 | As 4.1.3. Deleting a setlist is never blocked. |
| 4.2.4 | Empty | State | ✓ `4.2.4-Library-setlists-empty.html` | `PR-3` · P1 | As 4.1.5: "No setlists yet", what a setlist is, and "Tap + to make one"; the + stays. |
| 4.3 | Preset editor | Screen | ✓ `4.3-Library-preset.editor.html` | `PR-1` · P1 | Name field; mode switch; beat lights; tempo controls; beats and clicks; tap tempo; Play; tempo trainer and timer (3.1, 3.2), since a preset saves them; Save. New and edit. Opened from 4.1.1, 4.4 and 4.5. A name another preset has, or an empty one, cannot be saved: the field says why and Save is greyed out (#taken, ADR-0034). |
| 4.3.1 | Pattern mode | State | ✓ `4.3.1-Library-preset.editor-pattern.html` | `MO-3` · P1 | The grid in place of the lights; a tap on it opens the rhythm editor (4.3.1.1). |
| 4.3.1.1 | Rhythm editor | Screen | ✓ `4.3.1.1-Library-preset.editor-pattern-rhythm.html` | `MO-3` · P1 | 2.1 over the preset editor, full screen with no bottom bar: ← and the preset's name; Reset and Mixer across the top; ← brings back the grid as left, saved by the preset editor's Save (N12). |
| 4.3.2 | Unsaved changes | Dialog | ✓ `4.3.2-Library-preset.editor-discard.html` | not in the docs | Back with unsaved edits, in 4.3 and 4.4: Save, Discard or Cancel. |
| 4.3.3 | New preset | Screen | ✓ `4.3.3-Library-preset.editor-new.html` | `PR-1` · P1 | 4.3 headed New preset, from + in Presets (4.1) or Create new preset in the setlist editor (4.4): every control at its default and the name worked out from the tempo and the beats, "120 bpm, 4 beats per bar" (N6). |
| 4.4 | Setlist editor | Screen | ✓ `4.4-Library-setlist.editor.html` | `PR-3`, `PR-6` · P1 | Name field; the pause between items, the row of 4.5.6, saved with the setlist (`TM-10`); a Select presets row (4.4.1); a Create new preset row (4.3); the chosen presets, reordered by dragging and removed by swiping, the last one included; Save. New (empty) and edit. It may be saved with no items; a name another setlist has cannot (#taken, ADR-0034). |
| 4.4.1 | Preset chooser | Screen | ✓ `4.4.1-Library-setlist.editor-chooser.html` | `PR-3`, `PR-6` · P1 | Search, preset rows with checkboxes, Add. |
| 4.5 | Live mode | Screen | ✓ `4.5-Library-live.html` | `PR-4`, `TM-4`, `TM-7`, `TM-8` · P1 | Full screen, with no bottom bar. The screen header (0.1.3): ←, the setlist name, and Setlist, which opens 4.5.6. The current item (0.2.6): its place, 2 / 5, its name, and its tempo and beats per bar. The beat lights, or the mini-grid for a pattern item (4.5.3); Bar and Beat, large; the Song and Setlist times; the live transport (0.4.7): Previous · Play/Pause · Stop · Stop setlist · Next. Bar, Beat and both times are always shown, whatever their preferences. On the web and the tablet apps the setlist is a panel on the right of the stage (landscape, 1000 px wide or more) or under it (upright), and Setlist is not shown (ADR-0054). Stop returns Bar, Beat and Song to 1 and 00:00, and the Setlist time keeps adding up; Stop setlist returns to the first item, with all four at 1 and 00:00 (`TM-7`). The file shows item 2 of 5 stopped. Mock only (`shared/assets/live.mode.js`): the transport works through a sample setlist, with its count-ins, its Stop afters that move on to the next item, and its pattern item. |
| 4.5.1 | Jump pending | State | prop `queued` | `PR-4` · P1 | A jump made while playing waits for the next bar: its key, Previous or Next, stays ringed in blue until the item changes. A row tapped in the setlist sheet (4.5.6) waits the same way, shown as queued there. |
| 4.5.2 | Timer reached | State | in the 4.5 mock | `TM-7` · P2 | No stop-after countdown is shown. When an item's Stop after is reached, the next item starts at the end of that bar, with its count-in if it has one, or after the pause between items if the setlist has one (4.5.8); on the last item, playback stops, at the exact frame for a timer in seconds, even in the middle of a bar. In the mock, Slow blues moves on after 12 bars. |
| 4.5.3 | Pattern item | State | ✓ `4.5.3-Library-live-pattern.html` | `PR-4` · P1 | An advanced preset shows the mini-grid in place of the lights, with its playhead while playing. The 4.5 mock reaches it with Next: Funk groove, item 3. Drawn static at bar 3, playing, with the slot being played outlined. |
| 4.5.4 | ~~⋮ menu~~ | — | — | — | Dropped: the header has Setlist and no ⋮; Live mode edits nothing but the pause between items (N7, UI-SPEC §6). |
| 4.5.5 | Empty setlist | State | ✓ `4.5.5-Library-live-empty.html` | `PR-4` · P1 | No item, lights, counters or transport: the empty state (0.5.10) says the setlist has no presets, and Add presets opens its editor (4.4). Setlist goes from the header. A setlist may be saved empty, and deleting its last preset leaves it empty (ADR-0033, ADR-0034). |
| 4.5.6 | Setlist | Sheet | ✓ `4.5.6-Library-live-setlist.html` | `PR-4`, `TM-10` · P1 | Opened by Setlist in the header, over 4.5 (on the web and the tablet apps, a landscape window under 1000 px wide only; wider, or upright, the items are a panel of 4.5, ADR-0054): the items in order, each with its position, name and BPM, the current one highlighted. A tap on a row jumps to it, at the next bar while playing (4.5.1), and that is all a row does: no long-press edit (N7). Rows show no beats per bar: the current item shows them above (UI-SPEC §12.2). Fixed under the title, above the items, the pause between items: an icon, its name and its value as m:ss, 0:05 in the file, or Off at 0; a tap opens an mm:ss field, up to 59:59, saved when confirmed (UI-SPEC §6). The same row is in the setlist editor (4.4). The file draws the sheet over item 2 of 5, stopped; the items do not scroll yet and the field is not drawn. |
| 4.5.6.1 | Setlist maximized | State | ✓ `4.5.6.1-Library-live-setlist-maximized.html` | `PR-4` · P1 | The sheet dragged up to full screen, for a long setlist: one of 500 items must stay usable (§9). Drawn with 20 items, opened on the current one, 14; the handle, the title and the pause row stay at the top, square corners. |
| 4.5.7 | Count-in | State | ✓ `4.5.7-Library-live-countIn.html` | `TM-5`, `PR-4` · P1 | What is left of the count-in in place of Beat's value, in yellow, under the label Count-in: 2.4, 2.3 … 1.1 in bars, 4, 3, 2, 1 in beats. Bar, Song and Setlist stand still, and the Pause key is dimmed and off until the item starts (UI-SPEC §3). It plays on Play and whenever the item changes while playing. The file shows item 2 counting in its 2 bars after item 1 moved on by its Stop after, so the setlist time holds at 02:24; it plays from there. In the mock, Previous or Next during a count-in move at once, and the new item counts in from its start. |
| 4.5.8 | Pause between items | State | ✓ `4.5.8-Library-live-waiting.html` | `TM-10` · P2 | The wait of UI-SPEC §3.1: item 3, Funk groove, already highlighted and shown, and Next in, the seconds left of the pause, in place of Beat's value, in blue so as not to be taken for the yellow count-in (the colour is open). Bar, Beat and Song at 1 and 00:00 and the Setlist time standing still, at 03:03 in the file; Pause on, Previous and Next start an item at once. The counters row (0.2.1) draws it with `next-in`. The file is static: item 3 of 5, Funk groove, with the 5 not counting down. |

## 5. Menu

Route `menu`. Two top tabs, General and Preferences, where UI-SPEC §2.2 and ADR-0014 list six
entries: Preferences, Sounds, Import, Export, Help and About. Sounds lives inside
Preferences; the other four are rows of General, under the Lobster group headers **Data**
(Import, Export) and **App** (Help, About, and Donate, which opens the browser), as in Preferences.

| ID | View | Type | File | Req · Pri | What to draw |
|---|---|---|---|---|---|
| 5 | Menu | Tab | — | ADR-0014 · P1 | Top tabs General · Preferences. |
| 5.1 | General | Top tab | ✓ `5.1-Menu-general.html` | `DP-1`, `DP-2`, `SE-5` · P2 | Group **Data**: Import, Export. Group **App**: Help, Keyboard shortcuts, About, Donate. Each row has an icon, a subtitle and ›; Donate has a heart and ↗, and opens forge.coko.uk/donate in the browser (ADR-0011). |
| 5.1.1 | Export | Screen | ✓ `5.1.1-Menu-general-export.html` | `DP-1` · P2 | Over the tabs, with ← Back and no bottom bar (N3). Top tabs Presets and Setlists, each row with a checkbox, and Select all for the tab shown; what is ticked is kept across tabs. A bar at the foot counts what is chosen and how many presets the file holds, as a setlist brings its own. Export, greyed out while nothing is ticked (#none), opens the share sheet (7.2). #setlists shows the other tab. |
| 5.1.2 | Importing | Dialog | ✓ `5.1.2-Menu-general-importing.html` | `DP-2` · P2 | The file's name and a progress bar (0.6.6), with no buttons; it shows only if the import takes more than 300 ms. After the file picker (7.3), or after a `.metronomy` file is opened from another app, which opens the app on Menu > General: every import state is drawn over 5.1. |
| 5.1.3 | Duplicate ids | Dialog | ✓ `5.1.3-Menu-general-duplicates.html` | `DP-2` · P2 | How many presets and setlists of the file are already in the library (same id); Add copies, the default, or Merge, which replaces them (METRONOMY-FILE §7), with a line that says what each does. Cancel · Import. A copy, or any imported name already taken, gets " (2)" (ADR-0034). |
| 5.1.4 | Import result | Dialog | ✓ `5.1.4-Menu-general-result.html` | `DP-2` · P2 | "Imported 12 presets and 2 setlists.", then "2 values were out of range and were adjusted." when there were any (METRONOMY-FILE §6; #clean, none), or that a file from a newer version had parts skipped (METRONOMY-FILE §5, #newer); and how many names were taken and got " (2)" (ADR-0034). Close · Show in Library. |
| 5.1.5 | Import error | Inline | ✓ `5.1.5-Menu-general-error.html` | `DP-3` · P1 | The inline error (0.6.3) under the Import row: the file's name, why, and "Nothing was imported." Not a Metronomy file or damaged; over 5 MB (#size); a broken reference (#reference); over the limits of presets or items (#limit). |
| 5.1.6 | Keyboard shortcuts | Screen | ✓ `5.1.6-Menu-general-keyboard.shortcuts.html` | `EX-1`, `NF-6` · P1 | Opened by its row in General, and on the web by ?. The keys in use, as keycaps, grouped: Playback, Tempo, Live mode, Everywhere; on the web the window is as tall as its content. #off: Keyboard and pedals is off, so only Everywhere, the keys that always work, and a small line at the foot with Turn on. Change keys, small at the foot, opens 5.2.6 ([ADR-0053](../../adr/0053-screen-readers-and-the-keyboard.md)). |
| 5.2 | Preferences | Top tab | ✓ `5.2-Menu-Preferences.html` | `SE-1`, `SE-2` · P1 | Search; the groups Sound, Visuals, Playback and Controls; rows that show a value, a switch or ›. Rows that do not apply are hidden: vibration without a motor, the sound rows in Vibration only. |
| 5.2.1 | Sound set | Screen | ✓ `5.2.1-Menu-Preferences-sound.set.html` | `SN-1` · P0 | A single choice; a tap on a row plays it. Two groups (ADR-0032): Built in, one set per Metronome sound (Knock, Woodblock, the default, Marimba, Beep, Ping; ADR-0047, ADR-0068), and My sets, the ones saved from Custom sound, each with ⋮ (0.5.9): Rename, Copy to Custom, Delete with Undo (#menu, #deleted); the list ends with Custom. With no sets saved, My sets holds only Custom and says how to add one (#empty). |
| 5.2.1.1 | Rename set | Dialog | ✓ `5.2.1.1-Menu-Preferences-sound.set-rename.html` | `SN-1` · P2 | The name, selected; Cancel · Rename. An empty name or one another set has greys out Rename and says why (#taken). |
| 5.2.2 | Custom sound | Screen | ✓ `5.2.2-Menu-Preferences-custom.sound.html` | `SN-2` · P1 | For each sound (accent, beat, subdivision): a field with a bar in the sound's colour, the sound it plays and its group, a round ▶ beside it, its triangle in the sound's colour, that plays it with its pitch and length ([ADR-0023](../../adr/0023-previews-only-while-stopped.md)), and under it, in the sound's colour too, a pitch slider from C1 to C9 (33–8 372 Hz), the same notes for every sound, with a notch at the sound's base, every octave the same width, whose value and range show the nearest note, `880 Hz (A5)`, with the notch at the Woodblock's A5, a mark across the track labelled under it, that catches the knob while it is dragged, within 3 dp with a mouse and 6 dp with a finger, so the sound plays as recorded: while it sits there the knob glows in the sound's colour, the notch takes that colour, the value adds `· as recorded`, and a phone buzzes as it catches; and a length slider from 5 ms to uncut, whose end shows how long the whole sound lasts, `96 ms (uncut)`, and moves with the sound, not the pitch: the pitch keeps the length ([ADR-0029](../../adr/0029-custom-sound-length-per-role-to-uncut.md), [ADR-0030](../../adr/0030-pitch-keeps-length-signalsmith-stretch.md)). The colours are the user's, from Sound colours (5.2.4), the same on every platform; the mock shows the defaults, orange, yellow and green, and the values above the sliders stay blue. By default every role is the Woodblock, at A5 and uncut (ADR-0068). In the mock the pitch sliders can be dragged to try the notch, and `#edited` shows the accent an octave up, A6, and the beat cut at 60 ms. The screen scrolls. A tap on a field opens a sheet (0.7.1) with every sound in three groups, My sounds, Metronome and Drum kit, the chosen one in blue with ✓; a tap on a sound chooses and plays it, and My sounds ends with a row to 5.2.13. Every sound plays as recorded at its own base ([ADR-0066](../../adr/0066-each-sound-has-its-own-base-pitch-drums-as-recorded.md)). Nothing sounds while a slider is dragged. Any change selects Custom. In the mock, `#accent`, `#beat` or `#subdivision` opens that sheet. Save as set in the header opens 5.2.2.1; the snackbar after it (#saved). |
| 5.2.2.1 | Save as set | Dialog | ✓ `5.2.2.1-Menu-Preferences-custom.sound-save.html` | `SN-2` · P2 | A name, "Set 1" selected, and a helper line: it keeps the sound, the pitch and the length of each role. Save makes one of My sets and selects it (ADR-0032). An empty or taken name greys out Save and says why (#taken). |
| 5.2.3 | Audio latency | Screen | ✓ `5.2.3-Menu-Preferences-latency.html` | `EN-5` · P2 | The active output (speaker, wired/USB, Bluetooth); an offset slider from −200 to +500 ms with Start/Stop beside it; help text that names Bluetooth as the usual cause. On the web no output is named: one value for every output (ADR-0040 item 10). |
| 5.2.4 | Sound colours | Screen | ✓ `5.2.4-Menu-Preferences-sound.colours.html` | `VI-4`, `ME-5` · P2 | Accent, beat and subdivision rows with their colour. A preview of the lights and the grid would help. |
| 5.2.4.1 | Palette | Dialog | ✓ `5.2.4.1-Menu-Preferences-sound.colours-palette.html` | `VI-4` · P2 | Seven named colours: red, orange, yellow, green, blue, purple, white. |
| 5.2.5 | Tempo percentages | Screen | ✓ `5.2.5-Menu-Preferences-tempo.percentages.html` | `TP-10` · P2 | Four number fields and a fixed 100 %, in the normal colour, as it is information (UI-SPEC §8). A rejected value (outside 10–200, repeated, or 100) says why and keeps the old one. |
| 5.2.6 | Key mapping | Screen | ✓ `5.2.6-Menu-Preferences-key.mapping.html` | `EX-2` · P3 | Titled Keyboard and pedals, opened by the text of that row. The nine actions, each with its keys as chips with ×, and Add key; Reset. |
| 5.2.6.1 | Press a key | Dialog | ✓ `5.2.6.1-Menu-Preferences-key.mapping-listen.html` | `EX-2` · P3 | Waits for a key. Back, Home, Power, the app switcher and media keys are refused, with the reason. |
| 5.2.7 | MIDI | Screen | ✓ `5.2.7-Menu-Preferences-midi.html` | `EX-3` · P3 | Everything about MIDI, opened by the MIDI row of Preferences, whose own switch turns it on or off. Use MIDI at the top (0.5.11); Channel (5.2.7.2); the connected devices and Add Bluetooth device (7.4); the actions with their Note or CC inputs and a Learn button. |
| 5.2.7.1 | Learn | State | ✓ `5.2.7.1-Menu-Preferences-midi-learn.html` | `EX-3` · P3 | Waiting for the next Note On or CC. |
| 5.2.7.2 | Channel | Dialog | ✓ `5.2.7.2-Menu-Preferences-midi-channel.html` | `EX-3` · P3 | All, or one of 1 to 16, in the single-choice dialog of 5.2.8. |
| 5.2.7.3 | MIDI off | State | ✓ `5.2.7.3-Menu-Preferences-midi-off.html` | `EX-3` · P3 | Use MIDI off, the default: a line says what it is for, and the rest is greyed out, keeping its values. |
| 5.2.8 | Single choice | Dialog | ✓ `5.2.8-Menu-Preferences-choice.html` | `EN-2`, `SN-6`, `SN-8`, `EX-3` · P1 | One template for Panning, Audio buffer, Vibration and Vibration strength, and the MIDI channel (5.2.7.2). Audio buffer adds one line: Minimum can cut out on some devices, and a larger buffer delays the start, never the spacing (ADR-0048). |
| 5.2.9 | Slider | Dialog | ✓ `5.2.9-Menu-Preferences-slider.html` | `TP-1`, `VI-3` · P0 | Maximum BPM, 300–900; Animation cutoff, whose top reads "Never". Both move in steps of 10. |
| 5.2.10 | Number | Dialog | ✓ `5.2.10-Menu-Preferences-number.html` | `TM-8` · P2 | The bar counter reset, 0 to 999 bars; a line says that 0 means never. An empty or invalid entry is rejected and the old value kept. |
| 5.2.11 | Flash warning | Dialog | ✓ `5.2.11-Menu-Preferences-flash.warning.html` | `VI-4` · P2 | The photosensitivity warning, every time the flash is turned on. Cancel leaves it off. |
| 5.2.12 | Search results | State | ✓ `5.2.12-Menu-Preferences-search.html` | not in the docs · P2 | "flash" typed: the rows whose title or subtitle hold it, under their group header, the rest gone; × clears. Nothing inside a sub-screen is searched. #none: the empty state (0.5.10), with words to try. |
| 5.2.13 | My sounds | Screen | ✓ `5.2.13-Menu-Preferences-my.sounds.html` | `SN-9` · P2 | A line saying each sound plays as recorded at the pitch it was recorded at (found when it was added, ADR-0066), and the limits: Ogg Vorbis, up to 2 seconds. The user's sounds, each with its name, its length, a ▶ that plays it as recorded and a delete button; + (0.5.5) opens the file picker (7.3). States in the mock: `#empty`, with no sounds, and `#error`, a refused file with its reason inline. Deleting offers Undo in a snackbar (0.6.2, not drawn) ([ADR-0027](../../adr/0027-custom-sound-recorded-sounds-and-my-sounds.md)). |
| 5.3 | Help | Screen | ✓ `5.3-Menu-general-help.html` | `SE-5`, `ME-4` · P2 | Time signatures first: why the app asks three numbers, a table of written metres with their BPM, Beats/bar and Clicks/beat (DOMAIN §2), and that Beats/bar alone changes nothing audible (ME-6). A tip for long-press help. User guide (↗, the browser) and Show the introduction again (6). |
| 5.4 | About | Screen | ✓ `5.4-Menu-general-about.html` | `SE-5` · P2 | Icon, name and version; free, open source, no ads, accounts or network. Send feedback (email to contact@forge.coko.uk), Privacy policy, Source code (Apache-2.0), all ↗; Open-source licences, the Drum kit's sounds among them (ADR-0060), Android's standard list, not drawn. |

## 6. First run

| ID | View | Type | File | Req · Pri | What to draw |
|---|---|---|---|---|---|
| 6 | Onboarding | Screen flow | ✓ `6-Onboarding-1.html` to `6-Onboarding-4.html` | `SE-4` · P2 | Shown while `onboarding_completed` is false; Skip on every page, Done on the last. It must cover the two modes, the polyrhythm generator and the main controls. For example: the Metronome tab, with lights that cycle accent → normal → muted; the Pattern tab and its grid; the polyrhythm generator; tempo trainer, timer, volume, Save and Library.. Drawn: 1 Your metronome (lights, readout, slider), 2 Patterns (a shuffle in the grid), 3 Polyrhythms (3 against 2), 4 Practise and keep (the transport and action rows); each a picture made of the app's own parts in a card, a title in Lobster and two or three sentences, in the pager (0.1.5). Replayed from Help (5.3). |

## 7. System surfaces

The system draws these: Android, iOS or the browser. Three have content of ours to design, the same words and buttons on each: Android's notification, the iOS Live Activity and the web's media controls (ADR-0064). The music keeps its own player, lock screen controls and headphone buttons beside them.

| ID | View | Type | File | Req · Pri | What to draw |
|---|---|---|---|---|---|
| 7.1 | Notification (Android) | System | ✓ `7.1-System-notification.html` | `BG-1`, `BG-2` · P0 | A normal notification, not a media one (ADR-0064), expanded in the shade: Android draws the frame (the Ink circle with the logo's silhouette, "Metronomy · now", the chevron) and the app draws what is inside: "120 BPM", "4 beats per bar · Metronome", −5 · Pause · +5 and Stop. Paused shows Play and says Paused (#paused); Live mode shows the item, "With the band · 2 / 5 · 74 BPM", and Previous · Pause · Next and Stop (#live); fixed text "Metronome · Playing" with BPM in notification off (#off); the same card on the lock screen (#lock). A tap opens the app. Stop takes it away; swiped away, which Android 14 allows while it plays, it stays away until the next Play. No "4/4", which UI-SPEC §7 sketches: the app has no time signature (DOMAIN §2). |
| 7.1.1 | With music | System | ✓ `7.1.1-System-notification-music.html` | `BG-2` · P0 | A music app's player at the top of the shade and the notification of 7.1 under it, each with its own buttons: the music's player and the headphones play the music, the notification changes the metronome. |
| 7.1.2 | Collapsed | System | ✓ `7.1.2-System-notification-collapsed.html` | `BG-2` · P0 | Under another notification, one row: the icon in its larger circle, the tempo and the mode, −5 · Pause · +5 as 40 dp keys; Stop is in the expanded one. #paused; Live mode's item, "2 / 5 · 74 BPM", and Previous · Pause · Next (#live). |
| 7.2 | Share sheet | System | — | `DP-1` | After Export (5.1.1). |
| 7.3 | File picker | System | — | `DP-2`, `SN-9` | Import; adding a sound in My sounds (5.2.13). |
| 7.4 | Bluetooth MIDI picker | System | — | `EX-3` | From 5.2.7. |
| 7.5 | Notification permission | System | — | `BG-1` · P0 | Android 13 and later, asked at the right moment ([ADR-0008](../../adr/0008-foreground-service-playback.md)), most likely the first Play. The notification of 7.1 needs it, as a normal notification ([ADR-0064](../../adr/0064-play-over-music-normal-notification-live-activity.md)); refused, the metronome plays the same, with no notification. |
| 7.6 | Icon and splash | Asset | — | `DI-6` · P0 | Our own launcher icon: the isometric logo on Ink `#282725`, in the shape the phone gives it (a circle or a rounded square; on iOS the rounded square). Android 12 and later also shows it on the splash screen, with no icon background, so the logo stands alone on the app's background. See the App icon section of `design/logo/index.html`. |
| 7.6.1 | Loading (web) | Screen | ✓ `web/7.6.1-System-loading.html` | `DI-6` · P2 | Web only, in a browser: the tablet apps have the system's splash (7.6), as the phones do. In its place: the logo and "Metronomy" in Lobster, dim, fill with their real colours from left to right as one sweep, the same line on screen cutting both, the percentage under them. The value is the real start (the app's code, the database, the sound engine, the sounds), eased so its steps do not show; at 100 % it fades out over the app. A start under 800 ms shows nothing. Plain HTML and CSS in index.html, as it shows before the code has loaded (UI-SPEC §8, Loading). |
| 7.7 | Live Activity (iOS) | System | ✓ `7.7-System-live.activity.html` | `BG-1`, `BG-2` · P0 | What 7.1 is on the iPhone, in place of Now Playing (ADR-0064): a card on the lock screen and at the top of the notification centre, drawn by the app with the logo alone and the app's colours. The same title, text and buttons as 7.1; Pause orange, as the Play button. #paused, #live, #off as in 7.1. It starts with Play and ends with Stop; cleared from the lock screen, the metronome plays on and the next Play shows it again. |
| 7.7.1 | With music | System | ✓ `7.7.1-System-live.activity-music.html` | `BG-2` · P0 | The music keeps Now Playing on the lock screen, and the card of 7.7 is under it. |
| 7.7.2 | Dynamic Island | System | ✓ `7.7.2-System-live.activity-island.html` | `BG-2` · P1 | With another app in front, here sheet music: the logo and the tempo, small, by themselves; never with Metronomy in front. It opens only when touched and held (#expanded): the tempo, the text and the four buttons; in Live mode Previous · Pause · Next · Stop (#live). A tap outside shrinks it, a tap on it opens the app, a swipe to one side hides it. With music (#music) iOS shares the island: one in the island, the other in a circle beside it. |
| 7.8 | Media controls (web) | System | ✓ `web/7.8-System-media.controls.html` | `BG-2` · P1 | The browser's controls for the page's Media Session, with another tab in front: "120 BPM", "4 beats per bar · Metronome" and the logo on an Ink square as its artwork; the browser's ⏮ ⏸ ⏭, ⏮ and ⏭ as −5 and +5, or the previous and next item in Live mode (#live). #paused, #off as in 7.1. The computer's own controls and the media keys do the same (ADR-0049 item 3). |

## 8. Layouts

| ID | View | Type | File | Req · Pri | What to draw |
|---|---|---|---|---|---|
| 8.1 | ~~Phone landscape~~ | — | — | `BG-9` | Dropped: phones are portrait only (ADR-0036, UI-SPEC §2.3). |
| 8.2 | Wide window | Layout | ✓ `8.2-Main-wide.window.html` | `BG-9`, `PR-5` · P1 | The Metronome tab on an opened foldable, upright, 673 × 841. From 600 dp wide the Metronome and Pattern tabs and the bottom bar fill the width, and the stats, transport and action rows become two rows of five (rule wide.window.js, §16): Beats/bar, Clicks/beat, Play, Trainer, Volume above; Tap tempo, Timer, Play, Save, Reset below, Play taking both rows. Stopped, the room of the tempo % buttons is kept empty above them, so nothing moves with Play. Every other view fills the width too, a dialog keeping its phone size; no setlist panel (ADR-0062, ADR-0063, UI-SPEC §2.4). Tablets use the web app (ADR-0042). |
| 8.2.1 | Wide window, playing | Layout | ✓ `8.2.1-Main-playing-wide.window.html` | `BG-9`, `TP-9` · P1 | Nothing hidden: the tempo % buttons across the width in the room 8.2 keeps, Beats/bar, Clicks/beat and Tap tempo where they were. Stop in the middle, Pause on its left (ADR-0062). |
| 8.2.2 | Wide window, Pattern tab | Layout | ✓ `8.2.2-Patterns-wide.window.html` | `BG-9`, `MO-3` · P1 | The two rows of 8.2, Polyrhythm over Play in the middle column, Play in the lower row only; every other button where it is on the Metronome tab. The mini-grid keeps its phone size (ADR-0062). |
| 8.2.3 | Wide window, Pattern tab, playing | Layout | ✓ `8.2.3-Patterns-playing-wide.window.html` | `BG-9`, `TP-9` · P1 | 8.2.1 on the Pattern tab. |
| 8.2.4 | Wide window, rhythm editor | Layout | ✓ `8.2.4-Patterns-maximized-wide.window.html` | `BG-9`, `MO-3` · P1 | 2.1 across the width: the grid shows about 5 beats of 3 clicks at once; Beats/bar at the left, Play in the middle at 115 %, Clicks/beat at the right, the small ∧ centred over them, − 74 + across the width (ADR-0063). Reset and Mixer at the top left, × at the top right (0.4.10). |
| 8.2.5 | Wide window, controls hidden | Layout | ✓ `8.2.5-Main-buttons.hidden-wide.window.html` | `BG-9`, `VI-8` · P1 | 1.5 across the width: the controls of 8.2.4; the counters, the lights and the animation at their phone size, centred (ADR-0062 item 6). |
| 8.2.6 | Wide window, full screen | Layout | ✓ `8.2.6-Main-full.screen-wide.window.html` | `BG-9`, `VI-9` · P1 | 1.15: the lights as large as the width allows, at most 4 a row. |
| 8.2.7 | Wide window, Library | Layout | ✓ `8.2.7-Library-presets-wide.window.html` | `BG-9`, `PR-5` · P1 | 4.1 across the width: the tabs, the search field and the rows; one list, no panes (ADR-0063 item 7). |
| 8.2.8 | Wide window, preset editor | Layout | ✓ `8.2.8-Library-preset.editor-wide.window.html` | `BG-9`, `PR-1` · P2 | 4.3 across the width, its controls in the two rows of 8.2. |
| 8.2.9 | Wide window, Live mode | Layout | ✓ `8.2.9-Library-live-wide.window.html` | `BG-9`, `PR-4` · P2 | 4.5 across the width; the setlist stays in its sheet (4.5.6), with no panel beside the stage. |
| 8.2.10 | Wide window, Preferences | Layout | ✓ `8.2.10-Menu-Preferences-wide.window.html` | `BG-9` · P2 | 5.2 across the width, each value at the right end of its row. |
| 8.2.11 | Wide window, a sheet | Layout | ✓ `8.2.11-Main-volume-wide.window.html` | `BG-9`, `SN-3`–`SN-5` · P2 | 3.3: the sheet across the width, as on a phone. A dialog keeps its phone size, centred. |
| 8.2.12 | Opened foldable on its side, playing | Layout | ✓ `8.2.12-Main-playing-wide.window-side.html` | `BG-9`, `NF-6` · P2 | 8.2.1 at 840 × 650: no layout of its own and no tablet view; the short screen's steps (0.2.8, ADR-0061) shrink it to fit. |
| 8.3 | Split screen | Layout | — | `BG-8` · P3 | A half-height window. 1.5 is close to what fits. |
| 8.4 | ~~Light theme~~ | — | — | `VI-6` | Dropped: the app is dark only, now and later; no Theme preference and no dynamic colour (ADR-0035, N9). |
| 8.5 | 200 % display size | Accessibility | — | P2 | The main screen first: the readout, ±1 / ±5 and the stats row must not clip. The system's text size is not followed, so there is no large font to draw (`VI-7` dropped, ADR-0051). |
| 8.6 | ~~Long translations~~ | Localisation | — | `NF-7` | For a later version: this one is English only (`NF-7`). When the other languages come, German and Russian labels on the stats row, the sheets and the preference rows. |

Every view fills a wide window (8.2, ADR-0062, ADR-0063); the Metronome and Pattern tabs, the
rhythm editor and the hidden controls lay their controls out for it, and the rest only stretch. An
opened foldable on its side keeps that layout (8.2.12). No landscape or tablet layout of the apps ships in this version ([ADR-0036](../../adr/0036-portrait-only-centred-column-on-large-screens.md)); tablets use the web app ([ADR-0042](../../adr/0042-tablets-use-the-web-app-native-apps-for-phones.md)).
These layouts are of the mobile views. The web app's wide window is not one of them: it has views
of its own, in [`web-tablet/`](web-tablet/) (*Platforms and folders*).

## 9. Edge states

Worth a mockup, or at least a check, wherever they apply:

- 1 BPM, and the top of the range (300, or 900 with the preference), in the readout.
- 8 beats per bar, where the row first turns compact, and 9, where the second row starts
  (UI-SPEC §2.2). 1 and 16 are 1.7.1 and 1.7.2; any playing file shows 8 or 9 with
  `beats-per-bar="8"` or `"9"`.
- A 16 × 16 grid, maximized and as the mini-grid, which then has 8 blocks of 32 columns; any
  grid file shows it with `beats-per-bar="16" clicks-per-beat="16"`.
- A 120-character name in Library rows, the editors and the Live mode header.
- A 500-item setlist in Live mode.
- The tempo trainer on, the timer armed and a count-in running, all at once.
- Bar, Beat and an elapsed time past one hour (h:mm:ss) in one counters row, at 200 % display size.

## 10. Building blocks

The blocks drawn so far are the components in §0, each with the files that use it and the
proposals that will.

Drawn with the editors (4.3 to 4.4.1): the dialog (0.6.5) and the text field (0.8.1). Drawn with Save and Reset (1.11, 1.12): the snackbar (0.6.2).

Drawn with My sets (5.2.1): the row menu (0.5.9), which 4.1.1 and 4.2.1 can use.

Drawn with Import and Export (5.1.1 to 5.1.5): the progress bar (0.6.6) and the inline error (0.6.3, in its view); the
checkbox row is the check row (0.7.5).

A new block becomes a component in §0 when it is drawn, or a subcomponent (§0.0) if only components draw it.

## 11. Where the mockups and the docs disagree

To settle one way or the other before building:

1. **Menu.** Settled: two top tabs, General and Preferences, now in UI-SPEC §2.2 and ADR-0014.
2. **Sound settings.** Settled: no screen; Sound set, Custom sound, My sounds and Panning are rows
   of the Sound group in Preferences (UI-SPEC screen 8 retired, §4.4, §9).
3. **MIDI.** Settled: one MIDI row in Preferences, with its own switch, opens one MIDI screen with
   the main switch, the channel, the devices and the actions (UI-SPEC screen 22, §9; 5.2.7). Bar &
   beat counters (screen 19) are settled: UI-SPEC has them as rows.
4. **Audio buffer.** Settled: a row of its own, out of Audio latency (UI-SPEC §4.5, §9).
5. **Rhythm editor.** Settled: a state of the Pattern tab, with the bottom bar, Reset and Mixer
   (UI-SPEC screen 2, §4.1, N8).
6. **Collapsed controls.** Settled: in UI-SPEC §2.2 and REQUIREMENTS `VI-8` (1.5).
7. **Beat animation.** Settled: under the lights, behind the Beat animation preference, off by
   default, so `1-Main.html` has none and 1.4 to 1.5.1 and 1.7.2.1 draw it on (UI-SPEC §2.2).
8. **Create buttons.** Settled: both lists have a + button, Presets opening New preset (4.3.3),
   instead of a "Create new…" row (UI-SPEC §5, N6).
9. **Preferences search.** Settled: in UI-SPEC §9 and REQUIREMENTS `SE-6` (5.2.12).
10. **Beat lights.** Settled: accented and normal lights differ only in colour, orange and
    yellow, by the beat's state (beat 1 accented by default), as drawn
    ([ADR-0056](../../adr/0056-accented-and-normal-lights-differ-by-colour-alone.md)).
11. **Pause.** Settled: it takes the timer button's place while playing, ▶ there while paused, and
    the stop-after countdown sits under it (UI-SPEC §2.2, N1, N10).
12. **Volume button.** Fixed: its label is Volume.
13. **Stale links.** Fixed: they now point to `views/mobile/1-Main.html`.
14. **Elapsed time** is now a preference (`TM-4`). `5.2-Menu-Preferences.html` has its Elapsed
    time and Keep after stop rows (Visuals, after Reset bar counter); the Time cell is drawn in
    1.4.2, 1.4.3, 1.5.1 and 2.1.2.
15. **Live mode** (4.5) is drawn to a new design. The setlist rows are in a sheet that Setlist
    opens from the header (4.5.6), where UI-SPEC §6 lists them on the screen and has ⋮ in the
    header. The tempo is in the item's line, not oversized in the beat display. The setlist time
    sits beside the song time, which answers UI-SPEC §12.10 for the mock. The transport, the
    counters, the times, the count-in and the Stop after are settled in UI-SPEC §6.

## 12. Open points

UI-SPEC §12 is all resolved; item 9, tablet and landscape, by ADR-0036. These are new, from the
mockups:

| # | Question | Blocks |
|---|---|---|
| N1 | ~~Where Pause, Resume and Stop sit while playing and while paused~~ Resolved: Stop in the centre; Pause on the right, in the timer's place, and ▶ (Resume) there while paused (1.1.1, UI-SPEC §2.2) | — |
| N2 | ~~Where Help and About go in the Menu~~ Resolved: rows of the General tab | — |
| N3 | ~~Whether the bottom bar stays on screens that open on top~~ Resolved: none; a screen header with ← Back and the back gesture (UI-SPEC §2.2) | — |
| N4 | ~~Whether Save can update the preset that was loaded~~ Resolved: keeping its name replaces it at once, with Undo in a snackbar; another name makes a new one (1.11.1, 1.11.1.1, UI-SPEC §2.2) | — |
| N5 | ~~What a tap on a preset does~~ Resolved: it loads the preset and switches to its tab, Metronome or Pattern; while playing, `startPreset` at the end of the bar (ADR-0020) | — |
| N6 | ~~Whether Presets gets a + button~~ Resolved: yes, as Setlists; it opens the preset editor as New preset (4.3.3) (UI-SPEC §5) | — |
| N7 | ~~Live mode: long-press on a setlist row, and ⋮ beside Setlist~~ Resolved: a row only jumps; no long-press edit and no ⋮. The pause between items is edited in the Setlist sheet and in the setlist editor (4.4) (UI-SPEC §6) | — |
| N8 | ~~How the rhythm editor opens, where Reset goes, Polyrhythm, what Mixer opens~~ Resolved: the chevron ∨ or a tap on the mini-grid; Reset at the top left (0.4.8); no Polyrhythm, which stays in the Pattern tab; Mixer opens Volume & mixer (3.3) (UI-SPEC §4.1) | — |
| N9 | ~~Light theme: every view, or a few reference views~~ Resolved: no light theme at all ([ADR-0035](../../adr/0035-dark-theme-only.md)) | — |
| N10 | ~~Where the stop-after countdown goes while playing~~ Resolved: under Pause, in blue after a small hourglass, "1:30" or "12 bars"; a tap does nothing (1.2, UI-SPEC §2.2) | — |
| N11 | ~~Where Live mode shows the stop-after countdown~~ Resolved: it shows none, and the timer moves on to the next item (`TM-7`) | — |
| N12 | ~~How the grid is edited inside the preset editor~~ Resolved: a tap on its mini-grid opens the rhythm editor over it, full screen with ← (4.3.1.1) | — |
| N13 | ~~Duplicate names, empty setlists, names of imported copies~~ Resolved: names unique per kind, without case; a taken one cannot be saved, made-up and imported ones get " (2)"; a setlist may be empty ([ADR-0034](../../adr/0034-preset-and-setlist-names-are-unique.md)) | — |
| N14 | ~~Deleting a preset that a setlist uses: blocked or warn~~ Resolved: it asks, naming the setlists, then takes it out of them and deletes it, with Undo ([ADR-0033](../../adr/0033-deleting-a-preset-in-use-takes-it-out-of-its-setlists.md)) | — |

## 13. Suggested order

1. The missing blocks (§10), as components (§0): dialog, snackbar.
2. P0: 1.1–1.3 as props; 3.3; 5.2.1; 5.2.9; 7.1.
3. P1, main tabs: 1.9, 1.11, 1.12, then 2.1.1 and 2.2.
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
| 5 | Tempo trainer | 3.1 |
| 6 | Volume & mixer | 3.3 |
| 7 | ~~Sound settings~~ the sound rows of Preferences | 5.2.1, 5.2.1.1, 5.2.2, 5.2.2.1, 5.2.13, the Panning row of 5.2 |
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
| 21 | MIDI | the MIDI row of 5.2, 5.2.7–5.2.7.3 |
| §7 | Notification | 7.1 |

## 15. The web views

The web views, in [`web-tablet/`](web-tablet/), are the mobile ones laid out for the window of a computer, used
with a mouse and a keyboard, or of a tablet, used by touch, drawn at 1440 × 900 and filling the
window at any size (0.9.3 Responsive, [responsive/](responsive/)). They do what the mobile view of the same ID does (UI-SPEC); what
changes is where things sit and how they are reached:

- **Navigation**: the top nav (0.9.1) in place of the bottom bar: the app's name, the three tabs,
  and Menu at the right. Live mode keeps its screen header and has no top nav, as on a phone.
- **Metronome and Pattern tabs** (1, 2, 3): the beat display alone, the lights or the mini-grid
  with the counters and the animation when they are on, at 220 % in the middle, and every control
  in a bar across the foot: Save, Reset (Polyrhythm in Pattern) and Volume, then Tempo trainer and
  Timer; Play in the middle of the view; Beats/bar and Clicks/beat against the tempo, the rhythm
  editor's − 74 + at 65 %, with an arrow that opens the tempo slider in a card over the bar (1,
  `#slider`); and Tap tempo in the right corner, each group set apart by a divider. While playing,
  Stop takes Play's place, Pause the timer's, and the tempo % buttons those of Beats/bar and
  Clicks/beat; Tap tempo goes, as on a phone. A tab over Play hides the whole bar, Play and Stop
  with it, leaving only the tab at the foot to bring it back; Space still plays and stops (1.5).
- **Full screen** (1.15, 2.4): the button sits at the top right of the stage, under the top nav;
  in full screen the lights, or the mini-grid, fill the whole window, with no top nav and no bar,
  and the browser goes full screen too. The lights go up to 8 a row, as the window is wide, so 9 to
  16 beats take two rows (1.15.1). The same button, in its corner, and Esc go back.
- **Rhythm editor** (2.1): the grid in one line across the view, scrolling sideways when the bar
  does not fit, and its own bar across the foot: Mixer and
  Reset at the left, Beats/bar · Play · Clicks/beat in the middle, the tempo at the right, and ∧ on
  a tab in the middle of the bar's top edge, right over Play.
- **Windows** (0.9.2): the Menu, with General and Preferences and every screen under them, the
  sheets (2.2, 3.1–3.3, 4.5.6) and the editors of Library (4.3, 4.4) open in a window with ×
  over the view they come from. Esc and a click on the scrim close it. Dialogs stay dialogs.
- **Library** (4.1, 4.2): a column 880 px wide in the middle. Multi-select starts with Ctrl-click
  (⌘-click on a Mac) or Shift-click, in place of the long-press; a right-click on a row opens its
  menu. There is no swipe to delete (4.1.3, 4.2.3).
- **Live mode** (4.5): the whole view, the stage at 140 % and the five keys across the foot.
- **No text selection** (UI-SPEC §8): a double click or a drag selects nothing, and a long press
  by touch opens no copy menu; only the text fields, the number fields and the BPM strip's number
  can be selected.
- **Nothing is dragged**: a link, an icon, a picture or text cannot be dragged out of the page,
  as a browser lets them be; only the app's own drags work (the sliders, the order of a setlist).
- **Click, not tap**: the texts say click. The long-press help (1.13) is shown on hover, after
  0.7 s; holding a button down shows it too, and Reset held down still resets the tempo
  (1.12.1). A click anywhere closes it at once, and it does not come back while the mouse stays on
  the control. The controls that open something are marked `aria-haspopup`, so a screen reader
  says so: Beats/bar and Clicks/beat (a list), the tempo slider's arrow, Trainer, Timer, Save,
  Polyrhythm, Volume, Mixer and Menu.
- **The tempo is typed in place**: the number of the tempo in the bar is a field, the web's BPM
  strip (0.3.5), in every view with a bar, the rhythm editor's too, and in the preset editor
  (4.3 and those under it), where − BPM + takes the place of the readout, the slider and the
  tempo marking, under Play and larger, at 90 %. A click on it, or Tab, selects it, the digits typed replace it, and Enter
  applies it, kept between 1 and the Maximum BPM; Esc puts the old one back, and ↑ ↓ and Page Up /
  Page Down move it by 1 and 5. So there is no BPM entry (1.9) on the web (web 1, `#typing`).
- **What the browser cannot do** is left out: vibration (1.8), the phones' system surfaces (7), the
  browser's media controls (7.8) aside, and the preferences Vibration, Vibration strength, Stop on
  screen lock, Keep screen awake, Ignore audio focus and Media buttons (5.2, ADR-0049); Keyboard and pedals is on by default there. Import and My sounds use
  the browser's file chooser; Export downloads the file.
- **Loading** (7.6.1): while the app starts, the logo and its name fill from left to right with the
  percentage under them, and fade out when it is ready; a phone's apps have the system's splash in
  its place (7.6).
- **Onboarding** (6): the four pages in a card over the Metronome tab; under 928 px wide the card is
  stacked, the picture above and the text below, the picture keeping the top right of the card to
  Skip.
- **On a tablet** ([ADR-0042](../../adr/0042-tablets-use-the-web-app-native-apps-for-phones.md)): the same views, by touch. A long press on a row of Library
  starts multi-select or opens its menu, as on a phone; every control takes a finger, at least
  44 × 44 px; the help of a control shows while it is held down (1.13). The screen stays on while
  the metronome plays, on computers too. Not drawn: the views are those of the web.

How tickwave plays in the browser is settled by
[ADR-0040](../../adr/0040-web-app-lit-typescript-tickwave-in-audioworklet.md). How a view fills
the window is in [responsive/](responsive/), with the gaps still seen there. How Library and Live
mode use a wide window is settled by
[ADR-0054](../../adr/0054-live-mode-and-library-use-a-wide-window.md): the setlist beside the
stage, the chosen setlist beside the list.

## 16. Rules

A rule draws nothing: no view writes a tag for it, and it acts on a whole view, on its layout or
on its order. The app has to do the same, in its own code. What only makes a mockup work, such as
the page in [responsive/](responsive/) or Live mode's script
(`shared/assets/live.mode.js`), is not a rule.

0.2.8 and the wide window are in [`mobile/rules/`](mobile/rules/), 0.9.3 in
[`web-tablet/rules/`](web-tablet/rules/) and the reading order in
[`shared/rules/`](shared/rules/). 0.2.8 and 0.9.3 keep the numbers they had among the components,
and the numbers are not used for anything else. A new rule has no number and goes in the `rules/`
folder of its platform, or in `shared/rules/` when both use it; the `components.js` of that
platform, or the shared one, loads it.

| ID | Rule | File | Used in | Req | What it does |
|---|---|---|---|---|---|
| 0.2.8 | Short screen | ✓ `0.2.8-Short.screen.js` (mobile only) | 1.16, 1.16.1 | `NF-6`, `MO-2` | On a view smaller than 390 × 844 it takes the steps of ADR-0061, one at a time and only as far as 16 lights need, with the counters and the animation the view has: gaps, tempo numbers, icons, the whole screen down to 44 dp targets, and scrolling above the bottom bar. The display area keeps that height, and a mini-grid gets it less the counters' row and 12 px of air on each side (ADR-0070). The steps taken are `data-short` on the view's outer box. |
| 0.9.3 | Responsive | ✓ `0.9.3-Responsive.js` | every web file | ADR-0040 item 9, ADR-0052 | The stylesheet and the script that make a web view fill the browser window. Wide (landscape, 1280 px or more), at least 1280 × 640, the bar in one row; upright (portrait, or narrower), at least 600 px wide, the bars in two rows. Below 720 px wide the logo loses its name and the bars regroup for a 7" tablet. The lights grow and shrink with the window; the mini-grid fills the space; the rhythm editor's grid is one line that scrolls sideways, its cells sized by the window (ADR-0058). Under 640 px high, as the zoom makes it, the Metronome and Pattern tabs keep the tabs and the bar, and the middle shrinks, then scrolls. The rules, and a table of every view at every size, are in [responsive/](responsive/). |
| — | Reading order | ✓ `reading.order.js` | the Metronome and Pattern tabs of both platforms | ADR-0053, `NF-6` | The order in which a screen reader and Tab go through the tab: the lights or the mini-grid, the tempo, the metre, the transport, the actions, then the view's options (hide the controls, full screen). The three tabs of the app are read where they are seen: first on the web, last on the phone. Each element stays where it is seen. |
| — | Wide window | ✓ `wide.window.js` (mobile only) | 8.2–8.2.12 | `BG-9`, ADR-0062, ADR-0063 | Marks a view 600 px wide or more `data-wide`. On the rhythm editor and the hidden controls it spreads Beats/bar, Play (115 %) and Clicks/beat across the width, centres the small ∧ and − BPM + (ADR-0063). A row of beat lights, but in full screen, is never more than 292 px apart between centres, and is centred when it would be; it keeps 60 px free at each side, the full-screen button's margin and touch target. On a Metronome or Pattern view 600 px wide or more, the stats, transport and action rows become two rows of five columns: Beats/bar, Clicks/beat, Play (Polyrhythm on the Pattern tab), Trainer, Volume above; Tap tempo, Timer, Play, Save, Reset below, Play taking both rows when there is no Polyrhythm. The tempo % buttons, written by a playing view, are a row across the width above them; on a stopped view their room is kept empty, so nothing moves with Play. A narrower view keeps the phone's three rows. |
