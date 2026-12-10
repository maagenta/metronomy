# Android app

The Gradle project of the Android app, opened by Android Studio. Kotlin and Compose for the
screens, Room and DataStore for the data, Oboe for the sound
([ADR-0007](../../docs/adr/0007-compose-single-source-of-truth.md),
[ADR-0009](../../docs/adr/0009-room-and-datastore.md),
[ADR-0024](../../docs/adr/0024-android-output-oboe-callback.md)). Phones only in this version
([ADR-0042](../../docs/adr/0042-tablets-use-the-web-app-native-apps-for-phones.md)). Its screens
are the views of [`docs/UI/views/mobile/`](../../docs/UI/views/mobile/), with what UI-SPEC says
they do.

## Build, run, test

Needs Android Studio (or the command line with JDK 21), the Android SDK with API 36, NDK
28.2.13676358 and CMake 3.22.1. Gradle takes tickwave from `../../tickwave/` and the built-in
sounds from `../../tickwave/sounds/`, so both repositories must be side by side as they are here.

```sh
cd apps/android
./gradlew :app:assembleDebug        # app/build/outputs/apk/debug/app-debug.apk
./gradlew :app:installDebug         # on a phone or an emulator
./gradlew :core:model:test          # the rules' tests, on the computer
```

With Android Studio open, a build from the terminal can meet its Kotlin daemon and fail with
"JDK home directory does not exist": run it with `--no-daemon`, or with
`-Pkotlin.compiler.execution.strategy=in-process`.

## Modules

As [ENGINE §2](../../docs/ENGINE.md) lays them out:

| Folder | Module | What it holds |
|---|---|---|
| `app/` | `:app` | The Compose screens and, in them, the visual render; the controller that holds the one state of the app (UI-SPEC §8); the notification; keys and MIDI |
| `core/model/` | `:core:model` | The app's domain types ([DOMAIN.md](../../docs/DOMAIN.md)) in plain Kotlin, with no Android: the pattern and its notation, the ranges and how stored values are read back, the built-in sounds and sets, tap tempo, the `.metronomy` file |
| `core/audio/` | `:core:audio` | The Oboe output, the frame being heard, audio focus and calls, the playback service, and the JNI bridge to tickwave over the C functions of `apps/shared/tickwave-c/` |
| `core/data/` | `:core:data` | Room for presets and setlists, DataStore for the preferences and the current state ([DATA-FORMAT.md](../../docs/DATA-FORMAT.md)) |

The rules of `:core:model` are the web app's `src/shared/` written again in Kotlin, file for file:
`Pattern.kt` is `pattern.ts`, `Codec.kt` is `validate.ts` and `prefs.ts`, `Sounds.kt` is
`sounds.ts`, `MetronomyFile.kt` is the worker's `file.ts`. The controller in `app/app/` is
`app.ts`, `trainer.ts` and `live.ts`; `Visual.kt` is `clock.ts`.

The texts are not written here: `app/src/main/res/values/strings.xml` is generated from
`../shared/strings/` and never edited by hand
([ADR-0050](../../docs/adr/0050-one-source-of-strings-for-the-three-apps.md)). The keys the phone
needs and the web does not (vibration, the outputs, the notification, Stop on screen lock…) are in
the same `en.json`.

The built-in sounds are not copied here: Gradle syncs the `.ogg` files and the drums' pitches of
`tickwave/sounds/` into the app's assets at build time
([ADR-0046](../../docs/adr/0046-apps-folder-one-per-platform-shared-c-bridge-esbuild.md) item 5).

## How the sound and the screen meet

| Thread | What runs there |
|---|---|
| Oboe's callback (`core/audio/src/main/cpp/output.cpp`) | `tw_render` for every block, mono to stereo with the pan; `tw_play` and `tw_stop` are handed to it and run between two blocks, as Metronome.hpp asks |
| Main | The setters and `startPreset`; the controller's follower, a loop every 4 ms that reads the newest mark (live mode, the speed trainer, the timer's end) and pulses the vibration, with the screen off too; and Compose's frame loop, the visual render, which asks for the frame heard at each frame (`getTimestamp(CLOCK_MONOTONIC)`) and where the music is there (`tickwave_sync`) |
| The loader (IO, one at a time) | Decoding the sounds and preparing them (`setSound`), with the prepared bytes kept in `cacheDir/tickwave/prepared.bin` (ADR-0038) |

The stream opens at Play, at the device's own rate, and closes 1.5 s after a stop or a preview. A
change of device reopens it mid-run at the run's rate (ENGINE §10). The playback service
(`PlaybackService`, in `:core:audio`) holds the process from Play to Stop with a normal
notification (ADR-0064) that the app draws: collapsed, the tempo and −5 · Pause · +5.

## What is there

- **Metronome and Pattern tabs** (1, 2): the lights or the mini-grid following the sound, the
  counters, the beat animation, the screen flash, the readout with ±1 and ±5 (held: BPM entry), the
  slider and the marking, the tempo % buttons while playing, the count-in and Stop after in Pause's
  place, Pause and Resume, tap tempo, Save, Reset (held 1.5 s: the tempo too) with Undo, the
  controls hidden, full screen, long-press help on every control.
- **Rhythm editor** (2.1), one line scrolling sideways and following the playhead; **Polyrhythm**,
  **Tempo trainer**, **Timer**, **Volume & mixer**, **BPM entry** and **Save** (2.2, 3.1 to 3.3,
  1.9, 1.11).
- **Library** (4.1, 4.2): presets and setlists, search, row menu, swipe to delete, long press to
  select, delete with Undo and the dialog for presets in setlists, copy; **preset editor** (4.3) with
  the rhythm editor over it and Save your changes; **setlist editor** with the pause between items,
  the chooser, Create new preset and drag to reorder (4.4).
- **Live mode** (4.5): one run per setlist with `startPreset`, the count-in, the timer moving to the
  next item, the pause between items counted by the app (WAITING), ⏮ ⏭ and rows at the end of the
  bar, Stop and Stop setlist, the song and setlist times, the Setlist sheet.
- **Menu** (5.1, 5.2): import, from the picker or a file opened with the app, with its dialogs and
  inline errors; export through the share sheet; Help, Keyboard shortcuts, About and the licences,
  Donate; Preferences with search, Sound set with My sets, Custom sound (the C1 to C9 pitch slider
  with its notch, the length), My sounds, Audio latency per output, Sound colours, Tempo
  percentages, Keyboard and pedals, MIDI, vibration, and the Playback rows of the phone.
- **Onboarding** (6), the **notification** (7.1), the foreground service, audio focus and calls,
  Stop on screen lock, Keep screen awake, media buttons on screen, keys and pedals, USB MIDI, the
  backup rules (DATA-FORMAT §5), portrait on phones.

## Not done yet

- **Tried on the emulator only** (API 35, x86_64): no phone yet, so no listening test of the
  latency, the Bluetooth reopening, a call, or the vibration (TESTING §4, §8).
- **Wide windows** (ADR-0062, ADR-0063): every screen is the phone's, in a centred column at most
  480 dp wide; the two rows of five and the screens across the width are still to come. **Short
  screens** shrink in two steps (the gaps under 700 dp, a scroll under 600 dp), not yet the steps of
  ADR-0061.
- DataStore keeps the preferences and the current state as the JSON of DATA-FORMAT §3, read back by
  the model's readers, not as Proto.
- Bluetooth MIDI devices are not chosen in the app yet: USB devices and those Android already
  connected are listened to.
- The tests are the model's only (`:core:model:test`): no instrumented tests, no migration test
  (the schema is at version 1, exported in `core/data/schemas/`), and `apps/shared/test-cases/` is
  still empty.
- The fonts' licence text is still to be put beside them (`DI-5`); audio export (`SN-7`) is not
  designed.
