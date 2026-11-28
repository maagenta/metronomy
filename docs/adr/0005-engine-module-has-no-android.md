# ADR-0005 — The engine module has no Android dependency

- **Status:** Accepted
- **Date:** 2026-10-13
- **Platform:** Common
- **Amended:** 2026-11-05 — the engine is a C++17 library ([ADR-0016](0016-cpp-audio-engine.md)). The rule below still holds, with C++ headers in place of Android imports.
- **Amended:** 2026-11-13 — the Android sink uses Oboe, in the native part of `:core:audio` ([ADR-0024](0024-android-output-oboe-callback.md)). tickwave still depends on neither Oboe nor Android.

## Context

With the engine in C++ ([ADR-0016](0016-cpp-audio-engine.md)), there is a choice
about where the Android API surface sits. The path of least resistance is for the engine to
own its `AudioTrack` directly.

That would make the timing model reachable only from instrumented tests: slow, flaky,
device-dependent, and run far less often than unit tests. For the part of the codebase whose
correctness is least visible by inspection, that is the wrong trade.

## Decision

```
tickwave        C++20         <-- no Android headers or libraries, enforced
:core:model     Kotlin        app domain types
:core:audio     Android       platform sink (Oboe, native, ADR-0024), timestamps, focus, service
```

`tickwave` renders into a float buffer provided by an `AudioSink` interface it does not
implement. `:core:audio` provides the Android sink; tests provide `OfflineSink`.

The ban on Android headers is enforced by a dependency rule in the build, not by convention.

## Consequences

- The entire timing model, schedule compiler, mixer, tempo trainer, timer and count-in run in host
  unit tests measured in milliseconds. CI runs them on every commit (TESTING.md §2–3).
- Offline rendering is free, which gives three things at no extra cost: onset-detection tests
  of the real render path, audio export (`SN-7`), and deterministic reproduction of any
  reported timing problem.
- `AudioSink` is a seam for future outputs — a desktop test harness, or a future iOS/KMP
  target — without touching the engine.
- Cost: the sink interface has to be designed rather than assumed, and the sample rate is an
  input to the engine instead of something it queries. Both are small and both are good
  hygiene anyway.

## Alternatives considered

| Option | Rejected because |
|---|---|
| Engine owns `AudioTrack` | Makes the most important logic testable only on a device |
| Robolectric to fake `AudioTrack` | Shadows real-time audio behaviour poorly; slower than a host test for no gain |
| Full Kotlin Multiplatform now | Right shape, premature; ADR-0005 keeps the door open without the cost |
