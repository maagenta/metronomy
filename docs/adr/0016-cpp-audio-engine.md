# ADR-0016 — C++20 audio engine (supersedes ADR-0001)

- **Status:** Accepted
- **Date:** 2026-11-05
- **Platform:** Common, Android
- **Supersedes:** [ADR-0001](0001-pure-kotlin-audio-engine.md) (pure Kotlin engine, no NDK)
- **Amended:** 2026-11-10 — tickwave makes sound and nothing else; what is seen while it plays is worked out by the app ([ADR-0021](0021-sound-only-engine.md)). The decision itself is unchanged.
- **Amended:** 2026-11-13 — C++20 instead of C++17, decided by the owner, so that tickwave's plain
  structs (a `Preset` of [ADR-0020](0020-live-mode-switches-presets-in-one-run.md), a `MuteSpec`) can
  be written with designated initializers, `{.tempo = bpm(74), .countIn = {.n = 2}}`: each value
  named, fields left out keep their defaults, and a misspelt or out-of-order field is a compile error.
  The Android NDK supports C++20. The decision itself is unchanged.
- **Amended:** 2026-11-13 — the Android output backend, left open here, is Oboe with a data callback
  ([ADR-0024](0024-android-output-oboe-callback.md)). The decision itself is unchanged.

## Context

ADR-0001 decided that the audio engine would be written in Kotlin, with no NDK and no C++.
Its main arguments were that timing accuracy comes from the scheduling model and not from the
language ([ADR-0002](0002-sample-domain-scheduling.md)), that the timing model can be tested on
the JVM with no device, and that one language and one toolchain are simpler.

On 2026-11-05 the project owner decided that the engine is a C++17 library (C++20 since
2026-11-13). The owner gave two reasons, recorded here on 2026-11-13:

- **tickwave is meant to be used outside Android.** A C++ library with no Android dependency
  ([ADR-0005](0005-engine-module-has-no-android.md)) can be built into other programs and
  platforms, such as a desktop app written in C++, as well as into the Android app.
- **The lowest possible latency on Android.** A native engine can write to Android's native audio
  output (AAudio, directly or through Oboe) from its own thread. ADR-0001 judged that latency
  unnecessary; the owner wants it.

The engine already exists as the `tickwave/` library, with its tests run by CTest.

The timing rules do not depend on the language. They are R1 and R2 in ADR-0002 and the arithmetic
in ENGINE.md §4, and they stay in force. ADR-0002, ADR-0003 and ADR-0004 are unchanged.

## Decision

The audio engine is a **C++20 library**, `tickwave`. It covers the scheduler, the renderer, the
mixer, the voices and the timing arithmetic, and the logic for the timer, count-in and speed
tempo trainer (ENGINE.md §3 to §5, §8 and §9).

- The library has no Android or UI dependency. It renders into buffers handed to it through an
  `AudioSink` interface, as [ADR-0005](0005-engine-module-has-no-android.md) requires, now in C++.
- The Android app (Kotlin, Compose, Room, DataStore) calls the engine through a JNI boundary.
  The exact shape of that boundary is decided separately. The Android output is Oboe, with a
  data callback ([ADR-0024](0024-android-output-oboe-callback.md)).
- Everything that decides what the user sees and stores stays in Kotlin: presets, setlists,
  preferences and the file format ([ADR-0009](0009-room-and-datastore.md),
  [ADR-0010](0010-json-metronomy-format.md)). So does what is seen while the engine plays: lights,
  counters and times are worked out by the app from the frames that have sounded
  ([ADR-0021](0021-sound-only-engine.md)).
- R1 (positions are integer arithmetic computed from an index) and R2 (the render loop allocates
  nothing, locks nothing and never blocks, since it runs in the output's callback, ADR-0024) apply.

## Consequences

- The costs that ADR-0001 listed for a native engine now apply and are accepted: a JNI boundary,
  ABI splits and an NDK build.
- The test strategy changes from JVM unit tests to host C++ tests run by CTest. They still need no
  device, and they still run on every commit in milliseconds. TESTING.md must say so.
- R2 is enforced by a C++ test: the render path runs under an allocation counter after warm-up,
  in place of the JVM allocation recorder.
- The `AtomicReference<PlaybackConfig>` of [ADR-0006](0006-immutable-config-snapshots.md) becomes an
  atomic pointer to an immutable snapshot. The decision of ADR-0006 does not change. How superseded
  snapshots are released is still open (PROPERTIES-1, C14).
- The licence split of [ADR-0013](0013-open-source-and-licensing.md) refers to the library, not to a
  Kotlin module.

## Alternatives considered

| Option | Note |
|---|---|
| Pure Kotlin engine | Decided in ADR-0001; superseded by this ADR |
| Oboe / AAudio as the output backend | Rejected for latency in ADR-0001; the lowest latency is now one of the reasons for this ADR (Context). Chosen in [ADR-0024](0024-android-output-oboe-callback.md), with a data callback |
