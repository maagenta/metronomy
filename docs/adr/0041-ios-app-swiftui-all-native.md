# ADR-0041 — The iOS app: Swift and SwiftUI, all native; tickwave through C, its output a C++ render callback

- **Status:** Accepted; not implemented; items 2, 8 and 10 amended by [ADR-0045](0045-tickwave-sync-says-where-the-music-is.md): `tickwave_sync` beside tickwave; items 4 and 5 completed by [ADR-0049](0049-background-playback-on-ios-and-the-web.md): what each BG requirement does on iOS; items 4 and 5 amended by [ADR-0064](0064-play-over-music-normal-notification-live-activity.md): the session mixes by default, and a Live Activity in place of Now Playing
- **Date:** 2026-11-27
- **Platform:** iOS
- **Settles:** open point 2 of [ADR-0039](0039-android-ios-and-web-on-one-engine.md), the
  architecture of iOS, and its minimum version (open point 3).
- **Builds on:** ADR-0039 (one product, one engine), [ADR-0021](0021-sound-only-engine.md) (the
  screen follows the frames heard), [ADR-0024](0024-android-output-oboe-callback.md) (Android's
  output, the counterpart of this one), [ADR-0031](0031-sound-loaded-and-prepared-ahead.md) and
  [ADR-0038](0038-prepared-sound-kept-between-launches.md) (the sound prepared ahead and kept),
  [ADR-0040](0040-web-app-lit-typescript-tickwave-in-audioworklet.md) (the web's C functions).

## Context

The owner chose an iOS app of its own, in SwiftUI, and all of it native. Two ways of sharing code
with Android were weighed: Compose Multiplatform, which draws the Android screens on iOS with its
own renderer, not with iOS's controls; and Kotlin Multiplatform for the logic only, which Swift
calls through a generated layer.

## Decision

1. **Swift and SwiftUI, all native.** No Kotlin Multiplatform, no Compose Multiplatform: the
   screens and the logic are Swift. The rules are those of the common documents (DOMAIN,
   PREFERENCES, UI-SPEC, DATA-FORMAT, METRONOMY-FILE), written again in Swift.

2. **tickwave through C functions.** Swift imports C as it is, while tickwave's C++20 types
   (`std::span`, `shared_ptr`, designated initializers) do not cross into Swift cleanly. The C
   functions are the same ones the web calls (ADR-0040): one C API over tickwave, used by both.
   It covers `tickwave_sync` too: `markAt` and `positionAt` ([ADR-0045](0045-tickwave-sync-says-where-the-music-is.md)).

3. **The output: an Audio Unit (RemoteIO) with a render callback in C++.** The callback calls
   `render()` and nothing else: no Swift and no Objective-C run in it, since either can allocate
   or take a lock without saying so (R2). As on Android (ADR-0024), `play()` and `stop()` never run
   during `render()` (PROPERTIES-1 §13.4).

4. **The audio session.** Category `.playback`, so it sounds with the silent switch on and in
   the background (the `audio` background mode); a short I/O buffer is asked for. A call or
   another app's audio that interrupts it pauses it. *(ADR-0064: with Ignore audio focus on, the
   default, the session mixes with others' sound, so only a call interrupts it.)* A new route (headphones plugged in, a
   Bluetooth speaker) can bring a new rate: the app then calls `setSound()` again, as on Android
   (PROPERTIES-1 §2).

5. **Lock screen and control centre:** Now Playing and the remote commands
   (`MPNowPlayingInfoCenter`, `MPRemoteCommandCenter`) for Play and Pause, the counterpart of
   Android's MediaSession ([ADR-0008](0008-foreground-service-playback.md)). iOS needs no
   foreground service: the audio session keeps the app playing. *Completed by [ADR-0049](0049-background-playback-on-ios-and-the-web.md): the
   tempo and the pattern in Now Playing, Stop and next and previous track as well, and what
   BG-1 to BG-8 do on iOS. Amended by [ADR-0064](0064-play-over-music-normal-notification-live-activity.md): a Live
   Activity on the lock screen and in the Dynamic Island, with its buttons as App Intents, and
   no Now Playing or remote commands, which iOS does not give an app that mixes with others; the
   app gains a widget extension.*

6. **The sound is prepared off the audio and the main threads,** on a background queue
   (ADR-0031). The built-in sounds are `.ogg` files in the app bundle, which have a path, so
   `load(path)` reads them as they are.

7. **Storage, with nothing but the system:**
   - **Presets and setlists:** the SQLite that iOS includes, with Room's schema (DATA-FORMAT §2),
     so the queries, the transactions (ADR-0033) and the migrations match Android's.
   - **Preferences and the current state:** one JSON file in `Application Support`, written to a
     temporary name and renamed into place, as DataStore keeps one typed object on Android
     (DATA-FORMAT §3).
   - **My sounds:** `Application Support/sounds/<uuid>.ogg`, with the rules of DATA-FORMAT §3.2;
     included in the device's backup.
   - **The prepared sound:** `Library/Caches/tickwave/prepared.bin` (ADR-0038). iOS leaves caches
     out of the backup and may empty them when storage runs low; then it is prepared again.

8. **The beat display** is drawn with `CADisplayLink`. The frame being heard comes from the time
   stamp of the render callback plus the output's latency and buffer
   (`AVAudioSession.outputLatency`, `ioBufferDuration`), as ADR-0021 asks. Where the music is at
   that frame comes from `tickwave_sync` (ADR-0045).

9. **Files.** `.metronomy` is declared as the app's document type: exported with the share sheet,
   opened from Files or from another app.

10. **tickwave is built for iOS as an XCFramework** with its CMake build; no source changes.
    `tickwave_sync` goes in the same XCFramework.

11. **iOS 17 or later**, which runs on the iPhone XS and XR (2018) and every later iPhone. It
    brings SwiftUI's `@Observable`, so a screen reads the state it shows with no extra code.
    iOS is built last (ADR-0039 item 5); the minimum is looked at again when its code starts.

12. **Accessibility as on Android** (2026-11-29; UI-SPEC §8, `NF-6`): VoiceOver reads the same
    labels as TalkBack, in the same order; touch targets are 48 pt, not Apple's 44, as the iPhone
    uses the same views; Reduce Motion applies to the app's own movements and leaves the beat
    lights, the beat animation and the pattern's animations as they are. The text keeps the
    app's own sizes ([ADR-0051](0051-text-keeps-its-own-sizes.md)).

## Consequences

- Each rule is written in Kotlin for Android, in Swift for iOS and in TypeScript for the web. The
  test cases that state a rule (the validation of a preset, whose ranges are in TICKWAVE-FILE §4 and reactions in METRONOMY-FILE §6, the unique names of
  ADR-0034, the transaction of ADR-0033) are kept as data files that the three test suites read,
  so the three cannot differ without a test failing. They live in `apps/shared/test-cases/`
  ([ADR-0046](0046-apps-folder-one-per-platform-shared-c-bridge-esbuild.md)).
- The C API over tickwave is written once, for iOS and the web; `web-test/bridge.cpp` is its
  first draft. It lives in `apps/shared/tickwave-c/` (ADR-0046).
- The latency offset (PREFERENCES) can be one value per output, as on Android: iOS says which
  output is in use (the route's port type).
- No dependency is added: SQLite, the audio unit and the media controls are part of iOS.
- Documents changed with this ADR: the documentation's README, REQUIREMENTS (decisions table),
  the ADR index and notes in ADR-0038 and ADR-0039.

## Open points

1. The minimum iOS version (ADR-0039 open point 3). *Settled: iOS 17, item 11.*
2. iPad: whether the centred column of [ADR-0036](0036-portrait-only-centred-column-on-large-screens.md)
   applies as written. *Settled by [ADR-0042](0042-tablets-use-the-web-app-native-apps-for-phones.md): the app is for iPhone only; the iPad uses the web
   app.*

## Alternatives considered

| Option | Rejected because |
|---|---|
| Compose Multiplatform for the screens | It draws every pixel itself, not with iOS's controls: scrolling, text selection and menus imitate iOS's; the owner wants it native |
| Kotlin Multiplatform for the logic, SwiftUI for the screens | Swift calls Kotlin through a generated layer and the build needs one more tool; the owner wants the app all native |
| Calling tickwave's C++ from Swift directly | Its C++20 types do not import cleanly; C functions do, and the web needs them anyway |
| `AVAudioEngine` with an `AVAudioSourceNode` | Its render block is a Swift or Objective-C block; RemoteIO takes a plain C callback |
| A SQLite library (GRDB) | A dependency where the system's SQLite is enough |
| SwiftData or Core Data | A schema unlike Room's: the data layer would not match Android's |
