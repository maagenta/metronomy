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
| [0006](0006-immutable-config-snapshots.md) | Immutable config snapshots for UI → audio | Accepted; the reverse direction amended by 0021; the snapshot built inside tickwave, by its setters, since 0020 |
| [0007](0007-compose-single-source-of-truth.md) | Compose with one source of truth per screen | Accepted |
| [0008](0008-foreground-service-playback.md) | Foreground service + MediaSession | Accepted |
| [0009](0009-room-and-datastore.md) | Room for the library, DataStore for settings | Accepted |
| [0010](0010-json-metronomy-format.md) | JSON `.metronomy` interchange format | Accepted |
| [0011](0011-no-paid-tier.md) | No paid tier, no ads, no billing | Accepted |
| [0012](0012-minsdk-26.md) | minSdk 26 | Accepted |
| [0013](0013-open-source-and-licensing.md) | Open source, licensing, asset provenance | Accepted; the sound set format amended by 0026, Custom sound's assets by 0027, a dependency (Signalsmith Stretch) added by 0030 |
| [0014](0014-bottom-bar-navigation.md) | Bottom-bar navigation, no top app bar on the main screen | Accepted; amended by 0015 |
| [0015](0015-polyrhythm-button-in-action-row.md) | Polyrhythm button in the Pattern tab's action row | Accepted |
| [0016](0016-cpp-audio-engine.md) | C++20 audio engine (`tickwave`), supersedes 0001 | Accepted |
| [0017](0017-rhythm-changes-at-next-click.md) | Rhythm changes apply at the next click; supersedes the next-bar rule of ENGINE §8 | Accepted |
| [0018](0018-sound-changes-at-next-start.md) | Sound changes apply at the next start; supersedes the next-block rule of ENGINE §8 for sound | Accepted; EN-4 amended to match |
| [0019](0019-flexible-beat-cells.md) | One pattern format: beats with flexible cells; supersedes the rectangular grid of DOMAIN §3 and §5.2 | Accepted |
| [0020](0020-live-mode-switches-presets-in-one-run.md) | Live mode switches presets inside one run: `startPreset(preset, At)` beside the setters, a `Preset` written with designated initializers, the played frames of the whole run counted by the engine; supersedes the stop between presets of ENGINE §10 | Accepted 2026-11-24; implemented in tickwave |
| [0021](0021-sound-only-engine.md) | The engine makes sound only: tickwave marks the frame from which each change holds, the output says which frame is being heard, and the visual render works out what is seen; supersedes the values the UI polled (ENGINE §3, ADR-0006) | Accepted; marks implemented, in a ring of 64; open points listed in the ADR; the speed trainer amended by 0022 |
| [0022](0022-speed-trainer-split-app-engine.md) | The speed trainer is split: the app plans the steps, the engine places each on its beat with `setTempoAt`; supersedes the whole-trainer-in-the-engine of ENGINE §2 and §9 | Accepted |
| [0023](0023-previews-only-while-stopped.md) | Previews sound only while stopped, and tickwave plays them with `preview(sound, type)` and `previewSet(sound)`; Preferences, Sound settings and a switch between the Metronome and Pattern tabs stop playback | Accepted; Custom sound's ▶ buttons amended by 0027 and 0029, the type of the sound (`SoundSet`) by 0028 |
| [0024](0024-android-output-oboe-callback.md) | The Android output is Oboe with a data callback: the engine has no thread of its own and `render()` runs in Oboe's callback, so R2 says it never blocks; a disconnected stream is reopened at the run's rate; a fourth buffer profile, Minimum, only where underruns are counted; resolves PROPERTIES-1 C12 and supersedes the `AudioTrack` output of ENGINE §5 and §6 | Accepted |
| [0025](0025-mute-one-seed-a-die-per-number.md) | Mute bars/beats: one seed, given in `MuteSpec` or drawn at each `play()`, and a die per bar and per beat, independent; switching off sounds at the next click; Regular bars restarts its cycle and Increase over its rise when changed; `setMute()` validates and `getMuteSeed()` reads the seed; supersedes the cycle from bar 1 and the seeded generator of ENGINE §9 | Accepted; implemented in tickwave |
| [0026](0026-sound-sets-ogg-vorbis.md) | The built-in sound sets ship as Ogg Vorbis, decoded once at load by `tickwave_ogg` with stb_vorbis (copied and pinned in `tickwave/third_party`); the core `tickwave` keeps no dependency; the asset test checks the decoded sound; supersedes the WAV files of ADR-0013 §4 and ENGINE §5 | Accepted; how the `Metronome` receives the sound settled by 0028; the core's one dependency (Signalsmith Stretch) added by 0030 |
| [0027](0027-custom-sound-recorded-sounds-and-my-sounds.md) | Custom sound plays a recorded sound per role, treated as C4, with its pitch in Hz (200–4 000, the nearest note shown) and one length; built-in sounds in two groups, and My sounds, the user's own Ogg Vorbis files (up to 2 s), added and deleted in a screen of their own; tickwave keeps nothing and receives the sound from the app; supersedes the synthesised tone of PREFERENCES *Custom sound*, ENGINE §5 and ADR-0013 §4 | Accepted; open point 1 settled by 0028, open point 2 listed in the ADR; the shared length superseded by 0029; the speed change, the range and the default pitches superseded by 0030 |
| [0028](0028-sound-reaches-tickwave-decoded.md) | The app gives tickwave each sound decoded, as a `SoundSet` (three `ClickSound`s: a shared sample, its pitch, its gain; the output's rate; one length); `setSound()` resamples rate and pitch in one step and cuts with a fade, and `play()` only swaps it in; a default set synthesised in code; `decodeOgg` can mix stereo down; resolves PROPERTIES-1 C9 and supersedes `ClickConfig` | Accepted; not implemented; the length moved to each `ClickSound` by 0029; the pitch step and the ranges amended by 0030; when and from which thread `setSound()` is called amended by 0031 |
| [0029](0029-custom-sound-length-per-role-to-uncut.md) | Each sound of Custom has its own length, from 5 ms to uncut: the slider's end plays the whole sound and shows how long it lasts at its pitch, `24 ms (uncut)`, stored as 0; `lengthMs` moves from `SoundSet` to `ClickSound`, 0 or 5–3 000; the length's own ▶ goes; supersedes the shared 5–200 ms length of ADR-0027 and ADR-0028 | Accepted; not implemented; the end at the pitch, the 30 ms default and the 3 000 ms top superseded by 0030 |
| [0030](0030-pitch-keeps-length-signalsmith-stretch.md) | Changing the pitch keeps the length: `shiftPitch` with Signalsmith Stretch (MIT, 30 ms blocks), three header files copied into tickwave's core; `setSound()` changes the pitch, then the rate, then cuts; the pitch runs from C1 to C7, stored in Hz, with a notch at C4 that catches the knob let go within 3 dp; Custom starts at C4 and uncut; the end of the length slider is the sound's own length, up to 2 000 ms; supersedes the speed change of ADR-0027, the single resampling of ADR-0028 and the end at the pitch of ADR-0029 | Accepted; partly implemented (`shiftPitch`, with the old range) |
| [0031](0031-sound-loaded-and-prepared-ahead.md) | The sound is given in one call with designated initializers; `load()` in `tickwave_ogg` reads a file or bytes; `setSound()` prepares everything, reusing what did not change, on any thread but the audio one, also while `play()` is called; the app calls it at launch and as soon as the sound changes, never at Play; supersedes item 8 of ADR-0028 | Accepted; not implemented |

Template: Context → Decision → Consequences → Alternatives considered.
