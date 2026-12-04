// The web views index.html shows, one table per tab. Only the views that change the layout are
// here: a view that only changes a state (playing, paused, a button lit) looks like one already
// listed, and the screens under the Menu share its window. A view is one line; `file` is in
// ../web-tablet/, with its #mark when it has one.
window.RESPONSIVE_VIEWS = [
  {
    id: "metronome", name: "Metronome", views: [
      { id: "1", file: "1-Main.html", name: "Main" },
      { id: "1", file: "1-Main.html#slider", name: "Tempo slider open" },
      { id: "1.2", file: "1.2-Main-timer.html", name: "Timer: the widest bar" },
      { id: "1.4.1", file: "1.4.1-Main-counters-playing.html", name: "Counters, playing" },
      { id: "1.5", file: "1.5-Main-buttons.hidden.html", name: "Bar hidden" },
      { id: "1.7.1", file: "1.7.1-Main-beats.per.bar-1.html", name: "1 beat per bar" },
      { id: "1.7.2.1", file: "1.7.2.1-Main-beats.per.bar-16-counters.html", name: "16 beats and counters: the fullest stage" },
      { id: "1.13", file: "1.13-Main-long.press.help.html", name: "Help on hover" },
      { id: "1.15.1", file: "1.15.1-Main-full.screen-16.html", name: "Full screen, 16 beats" },
    ],
  },
  {
    id: "pattern", name: "Pattern", views: [
      { id: "2", file: "2-Patterns.html", name: "Pattern" },
      { id: "2.1", file: "2.1-Patterns-maximized.html", name: "Rhythm editor" },
      { id: "2.1.2", file: "2.1.2-Patterns-maximized-counters.html", name: "Rhythm editor with counters" },
      { id: "2.4", file: "2.4-Patterns-full.screen.html", name: "Full screen" },
      { id: "2.5", file: "2.5-Patterns-long.bar.html", name: "A long bar" },
      { id: "2.5.1", file: "2.5.1-Patterns-long.bar-counters.html", name: "A long bar with counters" },
    ],
  },
  {
    id: "windows", name: "Windows", views: [
      { id: "3.1", file: "3.1-Main-tempo.trainer.html", name: "Tempo trainer: a tall window" },
      { id: "2.2", file: "2.2-Patterns-polyrhythm.html", name: "Polyrhythm" },
      { id: "5.2", file: "5.2-Menu-Preferences.html", name: "Preferences: the Menu window" },
      { id: "5.2.2", file: "5.2.2-Menu-Preferences-custom.sound.html", name: "Custom sound" },
      { id: "5.2.6", file: "5.2.6-Menu-Preferences-key.mapping.html", name: "Key mapping: a wide table" },
      { id: "6", file: "6-Onboarding-1.html", name: "Onboarding: a card, stacked under 928 px" },
    ],
  },
  {
    id: "library", name: "Library", views: [
      { id: "4.1", file: "4.1-Library-presets.html", name: "Presets" },
      { id: "4.1.2", file: "4.1.2-Library-presets-select.html", name: "Multi-select" },
      { id: "4.1.5", file: "4.1.5-Library-presets-empty.html", name: "Empty" },
      { id: "4.3", file: "4.3-Library-preset.editor.html", name: "Preset editor" },
      { id: "4.3.1", file: "4.3.1-Library-preset.editor-pattern.html", name: "Preset editor, Pattern" },
      { id: "4.3.1.1", file: "4.3.1.1-Library-preset.editor-pattern-rhythm.html", name: "Preset editor, rhythm" },
      { id: "4.4", file: "4.4-Library-setlist.editor.html", name: "Setlist editor" },
      { id: "4.4.1", file: "4.4.1-Library-setlist.editor-chooser.html", name: "Preset chooser" },
      { id: "4.5", file: "4.5-Library-live.html", name: "Live mode" },
      { id: "4.5.3", file: "4.5.3-Library-live-pattern.html", name: "Live mode, Pattern" },
      { id: "4.5.6", file: "4.5.6-Library-live-setlist.html", name: "Live mode, setlist" },
      { id: "4.5.6.1", file: "4.5.6.1-Library-live-setlist-maximized.html", name: "Live mode, a long setlist" },
    ],
  },
];
