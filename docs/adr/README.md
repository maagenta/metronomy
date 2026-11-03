# Architecture decision records

One file per decision. Short and dated. ADRs can be edited, but when a decision changes,
prefer a **new** ADR that supersedes the old one, so the reasoning that was true at the time
stays readable.

| # | Decision | Status |
|---|---|---|
| [0001](0001-pure-kotlin-audio-engine.md) | Pure Kotlin audio engine, no NDK | Accepted |
| [0002](0002-sample-domain-scheduling.md) | Sample-domain scheduling, not wall-clock timers | Accepted |
| [0003](0003-integer-tick-grid.md) | Integer tick grid at 720 720 ticks per beat | Accepted |
| [0004](0004-unified-bar-schedule.md) | One compiled bar schedule for every mode | Accepted |
| [0005](0005-engine-module-has-no-android.md) | The engine module has no Android dependency | Accepted |
| [0006](0006-immutable-config-snapshots.md) | Immutable config snapshots for UI → audio | Accepted |
| [0007](0007-compose-single-source-of-truth.md) | Compose with one source of truth per screen | Accepted |
| [0008](0008-foreground-service-playback.md) | Foreground service + MediaSession | Accepted |
| [0009](0009-room-and-datastore.md) | Room for the library, DataStore for settings | Accepted |
| [0010](0010-json-metronomy-format.md) | JSON `.metronomy` interchange format | Accepted |
| [0011](0011-no-paid-tier.md) | No paid tier, no ads, no billing | Accepted |
| [0012](0012-minsdk-26.md) | minSdk 26 | Accepted |
| [0013](0013-open-source-and-licensing.md) | Open source, licensing, asset provenance | Accepted |
| [0014](0014-bottom-bar-navigation.md) | Bottom-bar navigation, no top app bar on the main screen | Accepted; amended by 0015 |
| [0015](0015-polyrhythm-button-in-action-row.md) | Polyrhythm button in the Pattern tab's action row | Accepted |

Template: Context → Decision → Consequences → Alternatives considered.
