# Metronomy — documentation

An Android metronome modelled on **Metronome Beats / Metronome Beats Pro** by Stonekick.
Kotlin throughout, including the audio engine. No NDK, no C++.
Open source, every feature free, no ads, no billing, no tracking.

## Map

| Doc | What it answers | Read it when |
|---|---|---|
| [FEATURES.md](FEATURES.md) | What the original app does, feature by feature, with the version each arrived in | Deciding scope, hunting edge cases |
| [REQUIREMENTS.md](REQUIREMENTS.md) | What **we** will build, prioritised, with acceptance criteria | Planning a milestone |
| [DOMAIN.md](DOMAIN.md) | The vocabulary and the data model: beat, bar, click, tick, accent, preset, song | Before naming anything |
| [ENGINE.md](ENGINE.md) | The audio engine contract: threading, scheduling, the exact timing arithmetic | Touching anything that makes sound |
| [DATA-FORMAT.md](DATA-FORMAT.md) | Room schema, the `.mbeats` file format, validation and import safety | Persisting or exchanging data |
| [UI-SPEC.md](UI-SPEC.md) | Screen inventory, layouts, transport state machine, interaction rules | Building a screen |
| [TESTING.md](TESTING.md) | How timing accuracy is proven, plus a regression suite seeded from the original's bug history | Writing tests, before a release |
| [adr/](adr/) | The decisions, and why | When you want to change one |

## Reading order for someone new

`FEATURES.md` → `DOMAIN.md` → `adr/0001` and `adr/0002` → `ENGINE.md`.

Those four explain the product and the one idea the whole implementation rests on:
**beats are rendered at computed sample offsets inside a continuous PCM stream, never fired by a timer.**

## Status

Specification only. No code yet.

## Conventions

- Requirement IDs (`EN-1`, `TP-6`, …) come from REQUIREMENTS.md and are cited across the other docs.
- Feature IDs (`F-###`) come from FEATURES.md.
- ADRs are numbered, immutable once accepted, and superseded rather than edited.
- Version references like *(6.5.0)* point at the original app's changelog, not ours.
