# ADR-0024 — Android output through Oboe, with a data callback

- **Status:** Accepted; items 4 (Minimum only where underruns are counted) and 6 (underruns read
  to suggest a larger buffer) superseded by [ADR-0048](0048-no-dropout-warning-minimum-buffer-everywhere.md): no warning, and Minimum on
  every device
- **Date:** 2026-11-13
- **Platform:** Android
- **Resolves:** PROPERTIES-1 C12 (the Android output backend), left open by
  [ADR-0016](0016-cpp-audio-engine.md).
- **Supersedes:** in [ENGINE.md](../ENGINE.md), the `AudioTrack` output of §6, the blocking render
  loop of §5 and the `write()` of the `AudioSink` interface (§2); "blocks only on the sink write" in
  R2 ([ADR-0002](0002-sample-domain-scheduling.md)).
- **Builds on:** [ADR-0016](0016-cpp-audio-engine.md) (a C++ engine, for the lowest latency on
  Android), [ADR-0005](0005-engine-module-has-no-android.md) (tickwave has no Android dependency),
  [ADR-0012](0012-minsdk-26.md) (minSdk 26).

## Context

ADR-0016 made the engine a C++ library, and one of the owner's two reasons is **the lowest possible
latency on Android**. It left open how the sound gets from C++ to the speaker: `AudioTrack` through
JNI, or AAudio through Oboe (C12). The documents were still written for `AudioTrack`: ENGINE §5 is a
loop on the engine's own thread that renders a block and hands it to a blocking `write()`, and §6
configures an `AudioTrack`.

`AudioTrack` is a Java API: every block would cross JNI, and it never reaches Android's fastest
path (MMAP, exclusive mode), which only AAudio offers. Oboe is Google's C++ library over AAudio; it
uses AAudio from Android 8.1 (API 27) and falls back to OpenSL ES below it, with workarounds for
known device bugs.

Oboe takes audio in two ways. With a **blocking write**, the engine keeps its own thread and loop;
that thread can wake late, so the buffer has to be deeper to avoid dropouts, and a deeper buffer is
more latency. With a **data callback**, Oboe calls the app on its own high-priority thread each time
the device needs the next block, just in time, which lets the buffer be as small as the device
allows. Oboe recommends the callback for low latency.

## Decision

1. **The Android output is Oboe.** It lives in the native part of `:core:audio`, built with the NDK
   against tickwave and Oboe, beside the JNI bridge. tickwave itself depends on neither Oboe nor
   Android (ADR-0005): Oboe is the output's, not the engine's.

2. **A data callback, not a blocking write.** Oboe's callback thread is the audio thread. In each
   `onAudioReady(stream, data, frames)` the output calls tickwave's `render()` for `frames` mono
   frames, then writes them as stereo with the pan applied (ENGINE §6). tickwave has no thread of
   its own, and nothing in the callback waits: R2 becomes "the render loop allocates nothing, locks
   nothing and never blocks".

3. **The stream.** Output, `PerformanceMode::LowLatency`, `SharingMode::Exclusive` (AAudio falls
   back to shared when exclusive is refused), float samples, stereo, usage media and content type
   music. At `play()` the sample rate is left unset, so the stream opens at the device's native
   rate (a stream reopened mid-run asks for the run's rate instead, item 7); the
   output reads it and the app passes it to tickwave in `SoundSet::sampleRate`, with `setSound()`,
   before `play()` ([ADR-0028](0028-sound-reaches-tickwave-decoded.md)).
   The frames per callback are left unset, so Oboe calls once per burst; their number can vary from
   call to call, and `render()` takes any size.

4. **Four buffer profiles** set `setBufferSizeInFrames(bursts × getFramesPerBurst())` when the stream
   opens: Minimum, 2 bursts, new; Low latency, 4; Balanced, 8, the default; Stable, 16 (ENGINE §6,
   PREFERENCES *Audio buffer*). The three that existed keep their sizes, so no one who chose one
   risks new dropouts. Minimum is for the lowest latency the callback allows (Oboe's own examples
   use 2 bursts). It can drop out on slow devices, so it is offered only where the app can count
   underruns (`isXRunCountSupported()`, item 6) and suggest a larger buffer when they rise. Today
   that leaves it out on Android 8.0, where Oboe uses OpenSL ES; a stored Minimum there (a backup
   restored on another device) plays as Low latency. *Superseded by [ADR-0048](0048-no-dropout-warning-minimum-buffer-everywhere.md):
   Minimum is offered on every device, with a line that says it can cut out.*

5. **The frame being heard** comes from `getTimestamp(CLOCK_MONOTONIC)`: the frame that was
   presented and when, in the same clock as the frame times Compose draws with (ENGINE §7). When no
   timestamp is available, the fallback is the frames rendered so far minus the buffer size.

6. **Underruns** come from `getXRunCount()`, read once per second, where `isXRunCountSupported()`
   says the backend counts them (AAudio does; OpenSL ES does not). Where it does not, no larger
   buffer is ever suggested. *Superseded by [ADR-0048](0048-no-dropout-warning-minimum-buffer-everywhere.md): the app does not read them
   while playing; only the tests count them.*

7. **A disconnected stream is reopened at the run's sample rate.** AAudio does not reroute a stream
   when the device changes (headphones unplugged, a Bluetooth device connected): it disconnects it,
   and Oboe reports that through its error callback. The output opens a new stream and the run goes
   on, without a stop. The new stream asks for the sample rate the run started with
   (`setSampleRate`, with `setSampleRateConversionQuality` so Oboe converts when the new device runs
   at another rate). tickwave notices nothing: its sounds and its positions were made for that rate,
   so the tempo and the pitch stay exact. The conversion may cost a little latency, and the stream
   may lose the exclusive path, until the next `play()`, which opens at the new device's native
   rate. Rebuilding tickwave at the new rate mid-run would mean making the sounds again, which
   allocates, and moving every position; stopping the run would cut the exercise each time
   something is plugged in.

   Example: a run starts on the phone speaker, at 48 000 Hz; Bluetooth headphones at 44 100 Hz are
   connected. Without the conversion, tickwave's 48 000 frames a second would play at 44 100: 120 BPM
   would sound as 110.25, and every click almost a semitone and a half lower.

   The frame being heard goes on from where it was. The new stream counts its frames from 0, so the
   output keeps the frames tickwave had rendered when the new stream's first callback came, and adds
   them to the new stream's position: `heard = renderedBefore + position`. One minute into a run at
   48 000 Hz, that is 2 880 000 + the new stream's count; read alone, the 0 would send the lights
   back to bar 1. What the old stream had queued and not yet played is lost, up to its buffer (about
   32 ms with Balanced), with any click in it, and opening the new stream leaves a short silence: one
   stumble when a device is plugged in or out, after which the beat is exact again. Nothing can
   recover sound that was queued on a device that is gone.

8. **`AudioSink` pulls instead of being pushed to.** It owns the stream and its thread, and calls
   `render()` for every block the device needs. It loses `write()` and `getFramesPerBlock()`, and
   gains `start()` and `stop()`. `OfflineSink`, in the tests, calls `render()` block after block,
   as fast as it can, and keeps everything for analysis (TESTING §3).

```cpp
// The native part of :core:audio. mono is reserved once, as long as the stream's buffer capacity.
oboe::DataCallbackResult OboeSink::onAudioReady(oboe::AudioStream*, void* data, int32_t frames) {
    met.render(mono, frames);                         // tickwave: mono, never waits (R2)
    auto* out = static_cast<float*>(data);
    for (int32_t i = 0; i < frames; ++i) {            // mono to stereo, with the pan (SN-6)
        out[2 * i]     = mono[i] * gainLeft;
        out[2 * i + 1] = mono[i] * gainRight;
    }
    return oboe::DataCallbackResult::Continue;
}
```

## Consequences

- The latency is as low as each device allows, and on AAudio devices the stream can take the MMAP
  path. On Android 8.0 (API 26), Oboe uses OpenSL ES: higher latency, no underrun count, and so no
  Minimum profile.
- `render()` runs on a thread the app does not create. tickwave's thread rules hold unchanged: the
  control thread calls the setters, `play()` and the rest; the audio thread calls `render()`
  (PROPERTIES-1 §13.4). `play()` and `stop()` still must not run during `render()`.
- AAudio does not reroute a stream when the device changes, as `AudioTrack` did. The output has a
  duty it did not have: open a new stream, at the run's rate (item 7).
- A new dependency: Oboe, Apache-2.0, which fits the licences of
  [ADR-0013](0013-open-source-and-licensing.md) (Apache-2.0 for tickwave, GPL-3.0 for the app).
  *Since 2026-11-26 the whole repository is Apache-2.0 (ADR-0013 §1).*
- Documents changed with this ADR: ENGINE §1 (R2), §2 (layout and `AudioSink`), §3 (the audio
  thread), §5 (the render callback), §6 (the Oboe output), §7 (the timestamp) and §10 (the stream's
  lifecycle); REQUIREMENTS `EN-2`, `EN-3` and `NF-5`; TESTING §3 and §4; PREFERENCES *Audio buffer*,
  UI-SPEC §4.5 and DATA-FORMAT (the fourth profile); ADR-0002, ADR-0005, ADR-0012 and ADR-0016,
  amended; PROPERTIES-1 §2, §12, §13.4, §14 (`EN-2`), §16 and C12; the ADR index.

## Alternatives considered

| Option | Rejected because |
|---|---|
| `AudioTrack` through JNI, with a blocking write | Every block crosses JNI, and it never reaches the MMAP path; ADR-0001 chose it when the lowest latency was not a goal |
| Oboe with a blocking write | Keeps the loop of the old ENGINE §5, but the engine's thread can wake late, so the buffer must be deeper: more latency, against the reason for ADR-0016 |
| AAudio directly, without Oboe | No fallback on API 26, where AAudio is not recommended, and none of Oboe's device workarounds |
