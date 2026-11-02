# ADR-0005 — The engine module has no Android dependency

- **Status:** Accepted
- **Date:** 2026-10-13

## Context

With the engine in Kotlin ([ADR-0001](0001-pure-kotlin-audio-engine.md)), there is a choice
about where the Android API surface sits. The path of least resistance is for the engine to
own its `AudioTrack` directly.

That would make the timing model reachable only from instrumented tests: slow, flaky,
device-dependent, and run far less often than unit tests. For the part of the codebase whose
correctness is least visible by inspection, that is the wrong trade.

## Decision

```
:core:model     pure Kotlin
:core:engine    pure Kotlin   <-- no android.* imports, enforced
:core:audio     Android       AudioTrack, timestamps, focus, service
```

`:core:engine` renders into a `FloatArray` provided by an `AudioSink` interface it does not
implement. `:core:audio` provides `AudioTrackSink`; tests provide `OfflineSink`.

The `android.*` ban is enforced by a dependency rule in the build, not by convention.

## Consequences

- The entire timing model, schedule compiler, mixer, trainer, timer and count-in run in JVM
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
| Robolectric to fake `AudioTrack` | Shadows real-time audio behaviour poorly; slower than a JVM test for no gain |
| Full Kotlin Multiplatform now | Right shape, premature; ADR-0005 keeps the door open without the cost |
