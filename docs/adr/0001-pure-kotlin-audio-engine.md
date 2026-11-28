# ADR-0001 — Pure Kotlin audio engine, no NDK

- **Status:** Superseded by [ADR-0016](0016-cpp-audio-engine.md) (2026-11-05): the engine is a C++17 library. This record is kept as it was.
- **Date:** 2026-10-13
- **Platform:** Android
- **Supersedes:** the C++/Oboe recommendation in the first REQUIREMENTS.md draft

## Context

Timing accuracy is the product. A metronome that drifts is worthless, and the app we are
modelling ships a native engine.

The received wisdom is that managed-language audio on Android is unviable: garbage
collection pauses the world, and a JVM thread cannot obtain `SCHED_FIFO`, so it can be
preempted at any moment.

That argument conflates two different properties:

- **Latency** — how long after pressing Play the first click is heard.
- **Accuracy** — how evenly spaced the clicks are.

GC and thread scheduling affect the first. They do not affect the second, provided the
clicks are *rendered into the audio stream* rather than *fired by a timer*.

## Decision

The engine is written entirely in Kotlin. Output goes through `android.media.AudioTrack` in
`MODE_STREAM`, `ENCODING_PCM_FLOAT`, `PERFORMANCE_MODE_LOW_LATENCY`, written with blocking
writes from one dedicated thread at `THREAD_PRIORITY_URGENT_AUDIO`.

No C++, no NDK, no Oboe, no JNI.

## Why this is not a compromise

1. **Accuracy comes from the scheduling model, not the language.** Clicks are written at
   computed sample offsets in a continuous stream. The DAC consumes samples at a fixed rate,
   so a click written at position `p` is heard at `p / sampleRate` — exactly, always. See
   [ADR-0002](0002-sample-domain-scheduling.md).

2. **The arithmetic is exact and was verified before this was accepted.** Worst-case
   positional error is **under one sample** (21 µs at 48 kHz) and non-accumulating; bar-boundary
   drift after a million bars is also under one sample. There is 16× `Long` headroom at
   192 kHz. See ENGINE.md §4.

3. **The DSP load is negligible.** 16 voices × 48 kHz × 2 channels is about 1.5 M
   multiply-adds per second — roughly 0.1 % of one modern phone core. JIT-compiled Kotlin over
   `FloatArray` is far more than fast enough. CPU was never the constraint.

4. **GC is survivable.** The render loop allocates nothing after warm-up (enforced by an
   allocation test, TESTING.md §3). A 30–60 ms output buffer absorbs any pause ART produces.
   A missed deadline causes an underrun — a dropout — and **never** a timing error.

5. **It makes the timing testable.** `:core:engine` is pure Kotlin with no Android
   dependency, so the whole model runs in millisecond-fast JVM unit tests on every commit:
   exhaustive drift tests, property-based schedule tests, offline render with onset detection,
   fuzzed import. A C++ engine makes all of that materially harder — and timing is precisely
   what most needs testing. This is the strongest argument, not the weakest.

6. **One language, one toolchain.** No JNI boundary, no ABI splits, smaller APK, faster
   builds, and any contributor can work on any part of the app.

## Consequences

Accepted costs:

- **No `SCHED_FIFO`.** Mitigated by buffer depth, which costs latency, not accuracy.
- **Start latency ~20–60 ms** rather than ~10–20 ms. Perceptible as a small delay after
  pressing Play; inaudible in the pulse itself. (Smaller than folklore suggests: `AudioTrack`
  with `PERFORMANCE_MODE_LOW_LATENCY` takes the same fast mixer path as AAudio on most
  devices.)
- Bluetooth output adds 150–250 ms regardless of engine. We surface this in the UI.

Obligations this creates:

- The no-allocation rule in the render loop is **load-bearing** and must stay under test.
- Buffer depth is a user-facing preference (Low latency / Balanced / Stable).
- Underrun counts are monitored and reported.

Revisit only if measured underrun rates on the device matrix exceed what a Stable buffer
fixes. The remedy would be a bigger buffer, not a rewrite.

## Alternatives considered

| Option | Rejected because |
|---|---|
| Oboe / AAudio via NDK | Buys latency we do not need, at the cost of a JNI boundary, ABI splits and untestable timing logic |
| `SoundPool` | No control over scheduling; cannot place a sound at a sample offset |
| `ExoPlayer` / `MediaPlayer` | Built for streams of content, not for synthesis on a grid |
| `Handler.postDelayed` / coroutine `delay` | Rejected outright — see [ADR-0002](0002-sample-domain-scheduling.md) |
