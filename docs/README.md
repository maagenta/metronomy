# Metronomy — documentation

A metronome for Android, iOS and the web ([ADR-0039](adr/0039-android-ios-and-web-on-one-engine.md)).
Kotlin for the Android app: UI, data and file format; Lit and TypeScript for the web app ([ADR-0040](adr/0040-web-app-lit-typescript-tickwave-in-audioworklet.md)); Swift and SwiftUI for the iOS app ([ADR-0041](adr/0041-ios-app-swiftui-all-native.md)). The audio engine is a C++20 library, `tickwave` ([ADR-0016](adr/0016-cpp-audio-engine.md)).
The engine makes the sound and nothing else; what is seen while it plays is the app's work ([ADR-0021](adr/0021-sound-only-engine.md)).
Open source, every feature free, no ads, no billing, no tracking.

## Map

| Doc | What it answers | Read it when |
|---|---|---|
| [REQUIREMENTS.md](REQUIREMENTS.md) | What **we** will build, prioritised, with acceptance criteria | Planning a milestone |
| [DOMAIN.md](DOMAIN.md) | The vocabulary and the data model: beat, bar, click, tick, accent, preset, setlist | Before naming anything |
| [ENGINE.md](ENGINE.md) | The audio engine contract: threading, scheduling, the exact timing arithmetic; and how the output and the screen follow the sound | Touching anything that makes sound, or that moves with it |
| [DATA-FORMAT.md](DATA-FORMAT.md) | Room schema, preference keys and defaults, the `.metronomy` file format, validation and import safety | Persisting or exchanging data |
| [PREFERENCES.md](PREFERENCES.md) | What every preference does, where it appears and why it has its default | Building the Preferences screen, or anything a preference changes |
| [UI-SPEC.md](UI/UI-SPEC.md) | Screen inventory, layouts, transport state machine, interaction rules | Building a screen |
| [TESTING.md](TESTING.md) | How timing accuracy is proven, plus a regression suite seeded from known past bugs | Writing tests, before a release |
| [UI/views](UI/views/shared/assets/README.md) | The design mockups of the screens: the guide for its layout (a reference, not code) | Building the main screen |
| [RELEASING.md](RELEASING.md) | How each platform is numbered, tagged and published, and the Downloads release on GitHub | Publishing a version |
| [CHANGELOG.md](../CHANGELOG.md) | What changed for users in each published version, per platform, and what is being written for the next | Publishing a version, or after a change users will notice |
| [adr/](adr/) | The decisions, and why | When you want to change one |

## Reading order for someone new

`DOMAIN.md` → `adr/0002` and `adr/0016` → `ENGINE.md`.

Those four explain the product and the one idea the whole implementation rests on:
**beats are rendered at computed sample offsets inside a continuous PCM stream, never fired by a timer.**

Then `adr/0021`: the engine only makes that sound, and the screen follows the frames that have sounded.

## Status

Specification for the app. The engine library has code in `tickwave/`; the apps have their folders
in `apps/` ([ADR-0046](adr/0046-apps-folder-one-per-platform-shared-c-bridge-esbuild.md)): the web
app has its code, in `apps/web/`, and the C functions over tickwave are in
`apps/shared/tickwave-c/`; Android and iOS have none yet.

## Conventions

- Requirement IDs (`EN-1`, `TP-6`, …) come from REQUIREMENTS.md and are cited across the other docs.
- ADRs are numbered. They can be edited, but a changed decision is recorded as a new, superseding ADR.
