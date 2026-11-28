# ADR-0014 — Bottom-bar navigation, no top app bar

- **Status:** Accepted; points 6 and 8 amended by [ADR-0015](0015-polyrhythm-button-in-action-row.md); point 5 amended on 2026-11-26 (the Menu's two tabs, UI-SPEC §2.2)
- **Date:** 2026-11-02
- **Platform:** Common
- **Supersedes:** none. The earlier layout (top mode row, app bar, side drawer, rotary wheel) was never recorded as a decision. It lived only in UI-SPEC.md and REQUIREMENTS.md.
- **Amends:** the mode, tempo, mute, save, library and menu requirements in REQUIREMENTS.md (`MO-1`, `TP-2`, `TP-4`–`TP-6`, `SN-5`, `PR-1`, `PR-5`, `DP-1`, `DP-2`), and adds `MO-5`.

## Context

The first layout put the mode switch in an icon row at the top of the main screen. Save and an overflow menu sat in an app bar. Presets and Setlists were bottom tabs, the menu was a side drawer, and a rotary wheel was the main tempo input. The reference app we are modelling ([ADR-0001](0001-pure-kotlin-audio-engine.md), [ADR-0011](0011-no-paid-tier.md)) has a top bar with its mode tabs.

The design guide, [`UI/views/mobile/1-Main.html`](../UI/views/mobile/1-Main.html), drops the top bar. The save, reset and volume buttons sit in a row above a four-tab bar at the bottom. The main screen is used on a music stand, one-handed ([UI-SPEC.md §2.2](../UI/UI-SPEC.md)). Every control a player uses during play is therefore in the lower part of the screen, where a thumb reaches, and nothing needs to be reached at the top.

## Decision

1. **No top app bar and no mode row** on the main screen.
2. **A bottom bar with four tabs:** Metronome (standard mode), Pattern (advanced mode), Library and Menu.
3. **Metronome and Pattern are one screen with one state holder** ([ADR-0007](0007-compose-single-source-of-truth.md)). The mode is a field of the current state (DOMAIN.md §6).
4. **Library holds Presets and Setlists** as two tabs at the top of the screen.
5. **Menu holds** Preferences, Sounds, Import, Export, Help and About, which were the side drawer. *Amended 2026-11-26:* as two top tabs, General (Import, Export, Help, About) and Preferences, where the sounds are rows of the Sound group; there is no Sounds entry.
6. **The action row** on the main screen is Save, Reset and Volume, in both modes. Volume is one volume for both modes and opens the Volume & mixer sheet, which holds the only mute control.
7. **Tempo** is set with the ±1 / ±5 buttons and the slider. A long-press on the BPM readout types a value. There is no rotary wheel. Tap tempo is a button in the stats row.
8. **The polyrhythm generator** is opened from the advanced view only.
9. **Screen flash** is switched only in Preferences. The main screen has no shortcut for it.

## Consequences

- Play, the transport and the action row sit in the lower half, above the bottom bar.
- Mute takes two taps (Volume, then the switch), and the flash has no main-screen shortcut. These are trade-offs of this layout. UI-SPEC.md §12 (items 6 and 8) keeps them open to revisit.
- Dropping the wheel removes the drag gesture for fast tempo changes. The ±1 / ±5 buttons and the slider take its role. UI-SPEC.md §12 (item 6) asks for confirmation.
- Metronome and Pattern share one state, so switching tabs changes one field. The selected Library tab is part of that screen's `UiState` ([ADR-0007](0007-compose-single-source-of-truth.md)).
- The tablet and landscape layouts were designed around the top bar and must be redone for this one (UI-SPEC.md §12, item 9). *Settled 2026-11-26:* there are none; the portrait layout, bottom bar included, sits in a centred column on wide windows ([ADR-0036](0036-portrait-only-centred-column-on-large-screens.md)).
- Not decided here: where the beat animation goes, the tempo % buttons, the scope of Reset, and how beats and clicks are changed (UI-SPEC.md §12).

## Alternatives considered

| Option | Rejected because |
|---|---|
| Top app bar with the mode icons, Save and an overflow menu, as in the app we are modelling | Puts the controls used during play at the top, out of one-handed reach. The guide moves them down. |
| Mode switch as an icon row at the top (earlier `MO-1`) | Needs the top bar. The bottom tabs carry the same switch. |
| Rotary wheel as the primary tempo input (earlier `TP-2`) | Not in the design guide. The ±1 / ±5 buttons and the slider replace it. Bringing it back would need a new ADR. |
| Presets and Setlists as their own bottom tabs (earlier `PR-5`) | With Pattern and Menu that makes five bottom destinations. Library groups both lists under one tab and keeps the bar at four. |
| Side drawer for the menu (earlier `DP-2`) | Replaced by the Menu tab, so every top-level place is on the bar. |
