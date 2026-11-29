# Architecture decision records

One file per decision. Short and dated. ADRs can be edited, but when a decision changes,
prefer a **new** ADR that supersedes the old one, so the reasoning that was true at the time
stays readable.

Metronomy is made for Android, iOS and the web ([ADR-0039](0039-android-ios-and-web-on-one-engine.md)).
Each ADR says in its header which platform it is for (**Platform:**):

- **Common**: every platform. The engine, the app's rules, its screens and its files.
- **Android**, **iOS** or **Web**: that platform only.
- **Common, Android** (or another platform): a common decision with a part written for that
  platform; the other platforms decide theirs in ADRs of their own.

The numbers are one sequence for all platforms, and an ADR keeps its number and its file. Each
is listed once: the common ones, also those with a part for one platform, under Common.

## Common

| # | Decision | Status |
|---|---|---|
| [0002](0002-sample-domain-scheduling.md) | Sample-domain scheduling, not wall-clock timers | Accepted |
| [0003](0003-integer-tick-grid.md) | Integer tick grid at 720 720 ticks per beat | Accepted |
| [0004](0004-unified-bar-schedule.md) | One compiled bar schedule for every mode | Accepted; the compiled schedule superseded by 0044: the one structure is the `Pattern`, played as it is |
| [0005](0005-engine-module-has-no-android.md) | The engine module has no Android dependency | Accepted |
| [0006](0006-immutable-config-snapshots.md) | Immutable config snapshots for UI → audio | Accepted; the reverse direction amended by 0021; the snapshot built inside tickwave, by its setters, since 0020 |
| [0010](0010-json-metronomy-format.md) | JSON `.metronomy` interchange format | Accepted |
| [0011](0011-no-paid-tier.md) | No paid tier, no ads, no billing | Accepted |
| [0013](0013-open-source-and-licensing.md) | Open source, licensing, asset provenance | Accepted; the sound set format amended by 0026, Custom sound's assets by 0027, a dependency (Signalsmith Stretch) added by 0030 |
| [0014](0014-bottom-bar-navigation.md) | Bottom-bar navigation, no top app bar on the main screen | Accepted; amended by 0015 |
| [0015](0015-polyrhythm-button-in-action-row.md) | Polyrhythm button in the Pattern tab's action row | Accepted |
| [0016](0016-cpp-audio-engine.md) | C++20 audio engine (`tickwave`), supersedes 0001 | Accepted |
| [0017](0017-rhythm-changes-at-next-click.md) | Rhythm changes apply at the next click; supersedes the next-bar rule of ENGINE §8 | Accepted; tempo brought to the same rule by 0043 |
| [0018](0018-sound-changes-at-next-start.md) | Sound changes apply at the next start; supersedes the next-block rule of ENGINE §8 for sound | Accepted; EN-4 amended to match |
| [0019](0019-flexible-beat-cells.md) | One pattern format: beats with flexible cells; supersedes the rectangular grid of DOMAIN §3 and §5.2 | Accepted |
| [0020](0020-live-mode-switches-presets-in-one-run.md) | Live mode switches presets inside one run: `startPreset(preset, At)` beside the setters, a `Preset` written with designated initializers, the played frames of the whole run counted by the engine, `cancelPending()` to withdraw the preset that waits, and the pause between items made by the app with the engine stopped; supersedes the stop between presets of ENGINE §10 | Accepted 2026-11-24; implemented in tickwave; amended 2026-11-25 (`cancelPending`, the pause between items); the type of `setSound()` (`SoundSet`) by 0028 |
| [0021](0021-sound-only-engine.md) | The engine makes sound only: tickwave marks the frame from which each change holds, the output says which frame is being heard, and the visual render works out what is seen; supersedes the values the UI polled (ENGINE §3, ADR-0006) | Accepted; marks implemented, in a ring of 64; the speed trainer amended by 0022; the rule and the open points amended by 0045 |
| [0022](0022-speed-trainer-split-app-engine.md) | The speed trainer is split: the app plans the steps, the engine places each on its beat with `setTempoAt`; supersedes the whole-trainer-in-the-engine of ENGINE §2 and §9 | Accepted; implemented in tickwave |
| [0023](0023-previews-only-while-stopped.md) | Previews sound only while stopped, and tickwave plays them with `preview(sound, type)` and `previewSet(sound)`; Preferences, Sound settings and a switch between the Metronome and Pattern tabs stop playback | Accepted; implemented in tickwave; Custom sound's ▶ buttons amended by 0027 and 0029, the type of the sound (`SoundSet`) by 0028 |
| [0025](0025-mute-one-seed-a-die-per-number.md) | Mute bars/beats: one seed, given in `MuteSpec` or drawn at each `play()`, and a die per bar and per beat, independent; switching off sounds at the next click; Regular bars restarts its cycle and Increase over its rise when changed; `setMute()` validates and `getMuteSeed()` reads the seed; supersedes the cycle from bar 1 and the seeded generator of ENGINE §9 | Accepted; implemented in tickwave |
| [0026](0026-sound-sets-ogg-vorbis.md) | The built-in sound sets ship as Ogg Vorbis, decoded once at load by `tickwave_ogg` with stb_vorbis (copied and pinned in `tickwave/third_party`); the core `tickwave` keeps no dependency; the asset test checks the decoded sound; supersedes the WAV files of ADR-0013 §4 and ENGINE §5 | Accepted; how the `Metronome` receives the sound settled by 0028; the core's one dependency (Signalsmith Stretch) added by 0030; item 1, a set's own files, superseded by 0047 |
| [0027](0027-custom-sound-recorded-sounds-and-my-sounds.md) | Custom sound plays a recorded sound per role, treated as C4, with its pitch in Hz (200–4 000, the nearest note shown) and one length; built-in sounds in two groups, and My sounds, the user's own Ogg Vorbis files (up to 2 s), added and deleted in a screen of their own; tickwave keeps nothing and receives the sound from the app; supersedes the synthesised tone of PREFERENCES *Custom sound*, ENGINE §5 and ADR-0013 §4 | Accepted; open point 1 settled by 0028, open point 2 listed in the ADR; the shared length superseded by 0029; the speed change, the range and the default pitches superseded by 0030; deleting a sound amended by 0032 |
| [0028](0028-sound-reaches-tickwave-decoded.md) | The app gives tickwave each sound decoded, as a `SoundSet` (three `ClickSound`s: a shared sample, its pitch, its gain; the output's rate; one length); `setSound()` resamples rate and pitch in one step and cuts with a fade, and `play()` only swaps it in; a default set synthesised in code; `decodeOgg` can mix stereo down; resolves PROPERTIES-1 C9 and supersedes `ClickConfig` | Accepted; implemented in tickwave; the length moved to each `ClickSound` by 0029; the pitch step and the ranges amended by 0030; when and from which thread `setSound()` is called amended by 0031 |
| [0029](0029-custom-sound-length-per-role-to-uncut.md) | Each sound of Custom has its own length, from 5 ms to uncut: the slider's end plays the whole sound and shows how long it lasts at its pitch, `24 ms (uncut)`, stored as 0; `lengthMs` moves from `SoundSet` to `ClickSound`, 0 or 5–3 000; the length's own ▶ goes; supersedes the shared 5–200 ms length of ADR-0027 and ADR-0028 | Accepted; implemented in tickwave; the end at the pitch, the 30 ms default and the 3 000 ms top superseded by 0030; the overlap of long sounds settled by 0037 |
| [0030](0030-pitch-keeps-length-signalsmith-stretch.md) | Changing the pitch keeps the length: `shiftPitch` with Signalsmith Stretch (MIT, 30 ms blocks), three header files copied into tickwave's core; `setSound()` changes the pitch, then the rate, then cuts; the pitch runs from C1 to C7, stored in Hz, with a notch at C4 that catches the knob let go within 3 dp; Custom starts at C4 and uncut; the end of the length slider is the sound's own length, up to 2 000 ms; supersedes the speed change of ADR-0027, the single resampling of ADR-0028 and the end at the pitch of ADR-0029 | Accepted; implemented in tickwave; the overlap of long sounds settled by 0037 |
| [0031](0031-sound-loaded-and-prepared-ahead.md) | The sound is given in one call with designated initializers; `load()` in `tickwave_ogg` reads a file or bytes; `setSound()` prepares everything, reusing what did not change, on any thread but the audio one, also while `play()` is called; the app calls it at launch and as soon as the sound changes, never at Play; supersedes item 8 of ADR-0028 | Accepted; implemented in tickwave; preparing again at every launch superseded by 0038 |
| [0032](0032-custom-sound-saved-as-sets.md) | Custom sound can be saved as one of My sets: a named copy of its three roles, listed in Sound set after the built-in sets and before Custom, with Rename, Copy to Custom and Delete; names unique; `my_sets` in DataStore, `sound_set` = `set.<uuid>`; deleting one of My sounds sends the roles of My sets that used it to their default too; tickwave unchanged | Accepted; not implemented |
| [0033](0033-deleting-a-preset-in-use-takes-it-out-of-its-setlists.md) | Deleting a preset that setlists use asks first, naming them, then takes it out of them and deletes it in one transaction; Undo puts back the preset and each item at its place; a selection asks once; a setlist left empty stays; `ON DELETE RESTRICT` kept as a guard; supersedes the blocked delete of UI-SPEC §5 | Accepted; not implemented |
| [0034](0034-preset-and-setlist-names-are-unique.md) | Preset names are unique among presets and setlist names among setlists, trimmed and without case; a taken or empty name cannot be saved, the field says why; made-up names and imported ones get " (2)", " (3)"…; a setlist may be saved empty; checked by the app, not by a `NOCASE` index | Accepted; not implemented |
| [0035](0035-dark-theme-only.md) | The app is dark only, now and later: no light theme, no Theme preference, no dynamic colour; the app keeps its own palette, where the colours mean things; supersedes `VI-6` as written | Accepted; not implemented |
| [0036](0036-portrait-only-centred-column-on-large-screens.md) | Phones are portrait only; large screens (600 dp and up) turn freely, as Android 16 requires, and show the portrait layout in a centred column at most 480 dp wide; no landscape or tablet layout, no Tablet orientation preference; supersedes `BG-9` as written, the setlist panel of `PR-5` and UI-SPEC §2.3–2.4 | Accepted; not implemented; amended by 0042: not offered to tablets |
| [0037](0037-one-channel-sounds-prepared-in-lengths.md) | One channel: a click never sounds over the next; `setSound()` prepares each sound in lengths that halve down to the shortest gap (900 BPM × 16, 4.2 ms) with `fitLength` — the first 12 ms as recorded and the rest squeezed with Signalsmith Stretch, cut under 32 ms — and each click plays the longest that ends before the next click with a sound; a click brought forward stops the one sounding with a 1.5 ms fade; supersedes the voice slots of ENGINE §5 | Accepted; implemented in tickwave; nothing kept between launches superseded by 0038 |
| [0038](0038-prepared-sound-kept-between-launches.md) | The app keeps the sound tickwave prepared between launches: `savePrepared()` gives it as bytes, and `setSound(set, saved)` uses them when their fingerprint (a hash of the samples, the settings and `kPrepareVersion`) and CRC match, or prepares again; one file, the sound in use, in `cacheDir` on Android and in OPFS on the web, never backed up; tickwave still reads and writes no file; supersedes "nothing is kept between launches" of ADR-0037 item 6 | Accepted; implemented in tickwave |
| [0039](0039-android-ios-and-web-on-one-engine.md) | Metronomy is made for Android, iOS and the web: one product, one engine (tickwave), and each platform's output, bridge, storage, screens and background in ADRs of its own; every ADR says its platform in a `Platform` line, and the index lists them by platform; built Android first, then the web, then iOS; supersedes "iOS later" of REQUIREMENTS | Accepted; the web's architecture settled by 0040, iOS's by 0041 |
| [0042](0042-tablets-use-the-web-app-native-apps-for-phones.md) | Tablets use the web app in this version, told by the screen's short side (720 px or more), with touch, larger targets and the screen kept on while playing; the native apps are for phones (Android not offered to tablets in Google Play, iOS for iPhone only), ADR-0036's centred column staying for a phone's large windows; later, after each app's MVP, the tablet apps draw the web's views natively, in `UI/views/web-tablet/` (renamed from `web/`). Amends 0036 and 0040 item 9 | Accepted; not implemented |
| [0043](0043-tempo-changes-at-next-click-from-last-click.md) | A change of tempo or tempo % applies at the next click, at the distance of the new tempo from the last click that sounded, never earlier than now; the speed trainer's step too; resolves PROPERTIES C17 and supersedes the phase-preserving tempo change of ENGINE §8 and the tempo line of ADR-0017 | Accepted; implemented in tickwave |
| [0044](0044-engine-plays-the-pattern-from-the-last-tempo-change.md) | The engine plays the `Pattern` itself, with no compiled `BarSchedule`, and places each click from the last tempo change with `ticksToFrames`, exact and rounded down, carrying nothing from bar to bar; resolves PROPERTIES C13 and supersedes the `BarSchedule` of ADR-0004 and DOMAIN §5 and the per-bar arithmetic of ENGINE §4 | Accepted; implemented in tickwave |
| [0045](0045-tickwave-sync-says-where-the-music-is.md) | `tickwave_sync`, a library beside tickwave in its repository, says where the music is at a frame from the marks (`markAt`, `positionAt`), for every platform; the rule restated: tickwave makes the sound and says where the sound is, never what is seen; resolves PROPERTIES C15 and settles the open points of 0021 | Accepted; implemented in tickwave; a slower tempo before its click settled (PROPERTIES C20) |
| [0046](0046-apps-folder-one-per-platform-shared-c-bridge-esbuild.md) | The apps live in `apps/`, one folder per platform (`android/`, `ios/`, `web/`) and `shared/` for what they share: the C functions over tickwave, which iOS and the web call, as Swift and JavaScript cannot call C++, and the rules' test cases. The web is built with esbuild. Settles 0040 open point 3 | Accepted; the folders made, no code yet |
| [0047](0047-built-in-sets-are-the-metronome-sounds-at-three-pitches.md) | The built-in sound sets are the five Metronome sounds, one set each (Knock, the default, Woodblock, Marimba, Beep, Ping), at three pitches: the accent a fifth up (G4), the beat as it is (C4), the subdivision a fourth down (G3); a set has no files of its own. The four recordings that appear to come from another app (Clave, Wittner, Cow Bell, Templeblock hi) are removed; Custom sound's default is Knock in all three roles. Supersedes 0026 item 1 | Accepted; not implemented |

## Android

| # | Decision | Status |
|---|---|---|
| [0001](0001-pure-kotlin-audio-engine.md) | Pure Kotlin audio engine, no NDK | Superseded by 0016 |
| [0007](0007-compose-single-source-of-truth.md) | Compose with one source of truth per screen | Accepted |
| [0008](0008-foreground-service-playback.md) | Foreground service + MediaSession | Accepted |
| [0009](0009-room-and-datastore.md) | Room for the library, DataStore for settings | Accepted |
| [0012](0012-minsdk-26.md) | minSdk 26 | Accepted |
| [0024](0024-android-output-oboe-callback.md) | The Android output is Oboe with a data callback: the engine has no thread of its own and `render()` runs in Oboe's callback, so R2 says it never blocks; a disconnected stream is reopened at the run's rate; a fourth buffer profile, Minimum, only where underruns are counted; resolves PROPERTIES-1 C12 and supersedes the `AudioTrack` output of ENGINE §5 and §6 | Accepted |

With a part for Android, listed under Common: [0016](0016-cpp-audio-engine.md), [0027](0027-custom-sound-recorded-sounds-and-my-sounds.md), [0028](0028-sound-reaches-tickwave-decoded.md), [0031](0031-sound-loaded-and-prepared-ahead.md), [0032](0032-custom-sound-saved-as-sets.md), [0036](0036-portrait-only-centred-column-on-large-screens.md), [0038](0038-prepared-sound-kept-between-launches.md), [0042](0042-tablets-use-the-web-app-native-apps-for-phones.md), [0046](0046-apps-folder-one-per-platform-shared-c-bridge-esbuild.md).

## iOS

| # | Decision | Status |
|---|---|---|
| [0041](0041-ios-app-swiftui-all-native.md) | The iOS app: Swift and SwiftUI, all native, no Kotlin or Compose Multiplatform; tickwave through the C functions the web uses too; the output a RemoteIO audio unit with a render callback in C++; audio session `.playback`, Now Playing and remote commands; the system's SQLite with Room's schema, a JSON file for preferences, My sounds in `Application Support`, the prepared sound in `Library/Caches`; iOS 17 or later | Accepted; not implemented; items 2, 8 and 10 amended by 0045 |

With a part for iOS, listed under Common: [0042](0042-tablets-use-the-web-app-native-apps-for-phones.md), [0046](0046-apps-folder-one-per-platform-shared-c-bridge-esbuild.md).

## Web

| # | Decision | Status |
|---|---|---|
| [0040](0040-web-app-lit-typescript-tickwave-in-audioworklet.md) | The web app: screens in Lit and TypeScript, custom elements as in the mockups, Lit copied and pinned in the repository; tickwave in WebAssembly, unchanged, in an AudioWorklet that only renders; a Web Worker prepares the sound and sends the bytes of `savePrepared()`, and holds SQLite (`opfs-sahpool`, Room's schema) and the files in OPFS; messages, no `SharedArrayBuffer`; an installable PWA with the Media Session API; computers and tablets (ADR-0042), in the browsers with what it needs, and a phone sent to the store | Accepted; not implemented; item 9 amended by 0042, item 5 by 0045 |

With a part for the web, listed under Common: [0038](0038-prepared-sound-kept-between-launches.md), [0042](0042-tablets-use-the-web-app-native-apps-for-phones.md), [0046](0046-apps-folder-one-per-platform-shared-c-bridge-esbuild.md).

Template: Context → Decision → Consequences → Alternatives considered.
