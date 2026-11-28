# ADR-0007 — Compose, with one source of truth per screen

- **Status:** Accepted
- **Date:** 2026-10-13
- **Platform:** Android
- **Amended:** 2026-11-02 — the Metronome and Pattern tabs, and the Library tabs, each keep one state holder (see Consequences). The decision itself is unchanged.

## Context

Several shipped bugs were one and the same bug: the maximum BPM
reset after returning from a setlist, the tempo percentage reverted to 50 % after a
lock/unlock in song mode, volume settings were lost on leaving live mode, and the controls stopped updating after loading a preset.

Each is a second copy of a value going stale. With Views, that is the default outcome:
widgets hold state, so every value exists in the model *and* in the widget, and they are
reconciled by hand.

## Decision

Jetpack Compose with Material 3, and one rule above all others:

> Every screen has exactly one state holder. Composables are a pure function of it and
> report events back. No composable owns business state; no widget is the source of truth.

Concretely:

- Screen state in a `ViewModel`, exposed as a single immutable `UiState`.
- Playback state owned by the engine/service layer and collected, never duplicated.
- `rememberSaveable` only for genuinely local, throwaway UI state (a sheet's expansion).
- Persistent user state written continuously to DataStore (DATA-FORMAT.md §1), so rotation,
  app switching and process death are all the same case and all lossless.
- Animation driven by the audio clock in `withFrameNanos`, read in the **draw** phase via
  `Canvas`/`drawBehind`, so a beat costs a draw pass and not a recomposition at 300 BPM.

## Consequences

- The four bugs above become unrepresentable rather than fixed.
- The Metronome and Pattern tabs of the bottom bar are one screen with one state holder. The mode
  is a field of the current state (DOMAIN.md §6), so switching tabs changes that field and nothing
  else.
- The Presets and Setlists tabs of Library are one screen too. The selected tab is part of its
  `UiState`, saved through its `SavedStateHandle`, so rotation and process death keep it.
- Adaptive layouts (phone portrait/landscape, tablet three-pane — `BG-9`) are a function of
  window size class, not three parallel XML trees. *Amended 2026-11-26:* one layout only, portrait,
  in a centred column on wide windows ([ADR-0036](0036-portrait-only-centred-column-on-large-screens.md)).
- Theming, dynamic colour and dark mode (`VI-6`) come from one `MaterialTheme`.
- Compose screenshot tests give cheap visual regression coverage (TESTING.md §8).
- Cost: the beat animation must be written with care to stay off the recomposition path.
  That is a known Compose idiom and is specified in UI-SPEC.md §2.2.
- Risk accepted: Compose's own frame pacing is irrelevant to audio accuracy, because audio
  does not depend on the UI thread at all ([ADR-0002](0002-sample-domain-scheduling.md)).

## Alternatives considered

| Option | Rejected because |
|---|---|
| Views + XML | The state-duplication problem this ADR exists to prevent |
| Views for the main screen, Compose elsewhere | Two idioms, two sets of bugs, the complex screen left on the worse one |
