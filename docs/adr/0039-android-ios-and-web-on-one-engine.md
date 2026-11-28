# ADR-0039 — Metronomy is made for Android, iOS and the web, on one engine

- **Status:** Accepted; the web's architecture settled by [ADR-0040](0040-web-app-lit-typescript-tickwave-in-audioworklet.md), iOS's by [ADR-0041](0041-ios-app-swiftui-all-native.md); built Android first, then the web, then iOS
- **Date:** 2026-11-27
- **Platform:** Common
- **Supersedes:** in REQUIREMENTS, the decision "iOS later" and `DP-4`'s "iOS sibling app"; in
  the documentation's README, "An Android metronome".
- **Builds on:** [ADR-0005](0005-engine-module-has-no-android.md) (the engine has no Android
  dependency), [ADR-0010](0010-json-metronomy-format.md) (a platform-neutral file),
  [ADR-0016](0016-cpp-audio-engine.md) (tickwave in C++20) and
  [ADR-0021](0021-sound-only-engine.md) (the engine makes sound only).

## Context

The documents describe an Android app, with iOS left open for later: the engine is C++ behind a
seam and the file format is platform-neutral, "so the door stays open without paying for it
now". The web has a test, `web-test/`, that runs tickwave compiled to WebAssembly in an
AudioWorklet, and its screens are drawn in `UI/views/web` (now `UI/views/web-tablet`, ADR-0042). The owner decided that the app is
made for the three.

## Decision

1. **One product on three platforms: Android, iOS and the web.** The same features, the same
   rules (DOMAIN, PREFERENCES, UI-SPEC), the same sounds and the same `.metronomy` file, which
   each of the three reads and writes.

2. **One engine.** tickwave is the same code on the three; a platform adds only what is its own:
   the audio output that calls `render()`, the bridge from its language to tickwave, its storage,
   its screens, and playing in the background.

3. **Each ADR says which platform it is for.** A line in its header, `**Platform:**`, says
   `Common`, `Android`, `iOS` or `Web`; a common decision with a part written for one platform
   says both, such as `Common, Android`. The numbers stay one sequence, and no ADR moves or is
   renamed. The index lists the ADRs under Common, Android, iOS and Web.

4. **Each platform's architecture goes in its own ADRs**, tagged with that platform. Until they
   are written, a part of a common document written for Android (the storage of DATA-FORMAT, the
   output of ENGINE §6, the cache of ADR-0038) is Android's, and iOS and the web decide theirs.

5. **Built in this order: Android, then the web, then iOS.** Android is the platform the
   documents describe most. The web follows: `web-test/` already plays tickwave in a browser,
   and the C functions written for it are the ones iOS calls (ADR-0041). iOS comes last; it
   needs a Mac and a paid Apple developer account to be published. A platform starts when the
   one before it has the MVP (REQUIREMENTS); the screens and rules it shares follow the common
   documents, not the code of the one before.

## Consequences

- `DP-4` reads files written by the app on another of the three platforms; the format already
  allows it (ADR-0010).
- The Android ADRs (0001, 0007, 0008, 0009, 0012, 0024) stay as they are; each of iOS and the web
  needs its counterparts: the output, the bridge, the storage, the background and the minimum
  versions.
- Documents changed with this ADR: the documentation's README, REQUIREMENTS (`DP-4` and the
  decisions table) and the ADR index; every ADR gets its `Platform` line.

## Open points

1. The architecture of the web: output, bridge, storage, screens, background. *Settled by
   [ADR-0040](0040-web-app-lit-typescript-tickwave-in-audioworklet.md).*
2. The architecture of iOS: the same. *Settled by [ADR-0041](0041-ios-app-swiftui-all-native.md).*
3. The minimum versions: iOS, and the browsers supported. *Settled: iOS 17 in
   [ADR-0041](0041-ios-app-swiftui-all-native.md); the browsers of a computer in ADR-0040.*
4. The order in which the three are built. *Settled: item 5.*

## Alternatives considered

| Option | Rejected because |
|---|---|
| Android only, iOS later (as before) | The owner decided the three |
| ADRs in a folder per platform | 477 links in 44 files would change, ADRs that span platforms would have to be split, and the numbers would repeat |
| One codebase for the three screens (Kotlin Multiplatform, Flutter, a web view) | Not decided here: each platform's ADRs choose its screens |
