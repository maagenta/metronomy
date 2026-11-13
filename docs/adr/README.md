# Architecture decision records

One file per decision. Short and dated. ADRs can be edited, but when a decision changes,
prefer a **new** ADR that supersedes the old one, so the reasoning that was true at the time
stays readable.

| # | Decision | Status |
|---|---|---|
| [0001](0001-pure-kotlin-audio-engine.md) | Pure Kotlin audio engine, no NDK | Superseded by 0016 |
| [0002](0002-sample-domain-scheduling.md) | Sample-domain scheduling, not wall-clock timers | Accepted |
| [0003](0003-integer-tick-grid.md) | Integer tick grid at 720 720 ticks per beat | Accepted |
| [0004](0004-unified-bar-schedule.md) | One compiled bar schedule for every mode | Accepted |
| [0005](0005-engine-module-has-no-android.md) | The engine module has no Android dependency | Accepted |
| [0006](0006-immutable-config-snapshots.md) | Immutable config snapshots for UI → audio | Accepted; the reverse direction amended by 0021 |
| [0007](0007-compose-single-source-of-truth.md) | Compose with one source of truth per screen | Accepted |
| [0008](0008-foreground-service-playback.md) | Foreground service + MediaSession | Accepted |
| [0009](0009-room-and-datastore.md) | Room for the library, DataStore for settings | Accepted |
| [0010](0010-json-metronomy-format.md) | JSON `.metronomy` interchange format | Accepted |
| [0011](0011-no-paid-tier.md) | No paid tier, no ads, no billing | Accepted |
| [0012](0012-minsdk-26.md) | minSdk 26 | Accepted |
| [0013](0013-open-source-and-licensing.md) | Open source, licensing, asset provenance | Accepted |
| [0014](0014-bottom-bar-navigation.md) | Bottom-bar navigation, no top app bar on the main screen | Accepted; amended by 0015 |
| [0015](0015-polyrhythm-button-in-action-row.md) | Polyrhythm button in the Pattern tab's action row | Accepted |
| [0016](0016-cpp-audio-engine.md) | C++20 audio engine (`tickwave`), supersedes 0001 | Accepted |
| [0017](0017-rhythm-changes-at-next-click.md) | Rhythm changes apply at the next click; supersedes the next-bar rule of ENGINE §8 | Accepted |
| [0018](0018-sound-changes-at-next-start.md) | Sound changes apply at the next start; supersedes the next-block rule of ENGINE §8 for sound | Accepted; EN-4 amended to match |
| [0019](0019-flexible-beat-cells.md) | One pattern format: beats with flexible cells; supersedes the rectangular grid of DOMAIN §3 and §5.2 | Accepted |
| [0020](0020-live-mode-switches-presets-in-one-run.md) | Live mode switches presets inside one run: `startPreset(preset, At)` beside the setters, a `Preset` written with designated initializers, the played frames of the whole run counted by the engine; supersedes the stop between presets of ENGINE §10 | Proposed; open points listed in the ADR |
| [0021](0021-sound-only-engine.md) | The engine makes sound only: tickwave marks the frame from which each change holds, the output says which frame is being heard, and the visual render works out what is seen; supersedes the values the UI polled (ENGINE §3, ADR-0006) | Accepted; open points listed in the ADR; the speed trainer amended by 0022 |
| [0022](0022-speed-trainer-split-app-engine.md) | The speed trainer is split: the app plans the steps, the engine places each on its beat with `setTempoAt`; supersedes the whole-trainer-in-the-engine of ENGINE §2 and §9 | Accepted |
| [0023](0023-previews-only-while-stopped.md) | Previews sound only while stopped, and tickwave plays them with `preview(sound, type)`; Preferences, Sound settings and a switch between the Metronome and Pattern tabs stop playback | Accepted; open points listed in the ADR |
| [0024](0024-android-output-oboe-callback.md) | The Android output is Oboe with a data callback: the engine has no thread of its own and `render()` runs in Oboe's callback, so R2 says it never blocks; a disconnected stream is reopened at the run's rate; a fourth buffer profile, Minimum, only where underruns are counted; resolves PROPERTIES-1 C12 and supersedes the `AudioTrack` output of ENGINE §5 and §6 | Accepted |

Template: Context → Decision → Consequences → Alternatives considered.
