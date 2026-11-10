# Audio engine contract

The engine is a **C++17 library**, `tickwave/`, decided in [ADR-0016](adr/0016-cpp-audio-engine.md).
It supersedes [ADR-0001](adr/0001-pure-kotlin-audio-engine.md), which chose Kotlin. The engine has no
Android or UI dependency. [ADR-0002](adr/0002-sample-domain-scheduling.md) is the idea the whole thing rests on.

---

## 1. The one idea

A metronome is **not a timer that plays sounds**. It is a renderer that writes a continuous
stream of samples, with clicks placed at computed offsets inside that stream.

The DAC consumes samples at a fixed rate. If a click's first sample is written at stream
position `p`, it is heard at exactly `p / sampleRate` seconds. Nothing can make it early or
late — not GC, not thread scheduling, not CPU load. The worst any of those can do is cause an
underrun, which is an audible dropout, **never** a timing error.

Accuracy comes from the scheduling model, not the language.

Everything that follows is in service of two rules:

> **R1.** Beat positions are computed in integer sample arithmetic from a musical index.
> Never by accumulating a duration, never from a wall clock, never in floating point.
>
> **R2.** The render loop allocates nothing, locks nothing, and blocks only on `AudioTrack.write`.

---

## 2. Module layout

```
tickwave        C++17         scheduler, mixer, renderer, clock    <-- host-testable, no Android
:core:model     Kotlin        app domain types (DOMAIN.md)
:core:audio     Android       platform sink (backend open, see ADR-0016), timestamps, focus, service plumbing
:core:data      Android       Room, DataStore
:app            Android       Compose UI
```

`tickwave` has **no Android dependency**. It renders into a float buffer handed to it by
an `AudioSink` interface. That is what lets the entire timing model run in millisecond-fast
host tests with no device and no hardware (TESTING.md §2–3), and it is a large part of the
value of keeping the engine free of the platform.

```cpp
class AudioSink {
public:
    virtual ~AudioSink() = default;
    virtual int sampleRate() const = 0;
    virtual int channelCount() const = 0;
    virtual int framesPerBlock() const = 0;
    // Blocks until the frames are queued. Returns frames accepted, or < 0 on error.
    virtual int write(const float* buffer, int frames) = 0;
    // Best-effort mapping of a stream frame to a presentation time, for visuals. False if unavailable.
    virtual bool timestamp(AudioTimestamp& out) const = 0;
    virtual int underrunCount() const = 0;
};
```

Two implementations: the Android sink (production; its backend is still open, see ADR-0016) and `OfflineSink` (tests — accepts
everything instantly and keeps the buffer for analysis).

---

## 3. Threads

| Thread | Owns | May allocate | May block |
|---|---|---|---|
| Main / UI | Compose state, user input, building `PlaybackConfig` snapshots | yes | no (normal UI rules) |
| **Audio** | the render loop, `BarSchedule` consumption, voice slots | **never** | only in `sink.write` |
| IO | sample decoding, Room, file import/export | yes | yes |

One audio thread, created when playback starts, torn down when it stops.
Priority: `THREAD_PRIORITY_URGENT_AUDIO`, set through the platform layer.

An app cannot obtain `SCHED_FIFO`, in C++ or in Kotlin. The mitigation is buffer depth (§6), not a rewrite —
and buffer depth costs latency, never accuracy.

### UI → audio communication

A single atomic pointer to an immutable `PlaybackConfig` snapshot. The UI builds a complete snapshot and
swaps it in. The audio thread reads it **once per block** and compares by identity:

```cpp
const PlaybackConfig* cfg = configRef.load(std::memory_order_acquire);
if (cfg != appliedConfig) { apply(*cfg); appliedConfig = cfg; }
```

No locks, no queues, no partial states. The audio thread never frees a snapshot: superseded ones are released outside it (the mechanism is still open). A config is only published once every sample it
references is decoded and resident — **sounds are never loaded on the audio thread.**

### Audio → UI communication

Plain `@Volatile` primitives the UI polls each frame: `currentFrame`, `barIndex`, `beatIndex`,
`firstBarFrame`, `underruns`. No callbacks from the audio thread into the UI (coroutines, Compose).

---

## 4. The timing arithmetic

This section is normative. The numbers are verified by the tickwave tests (`tickwave/tests/`).

### 4.1 Constants

```cpp
constexpr int32_t TICKS_PER_BEAT = 720'720;          // lcm(1..16); see DOMAIN.md §4
// 720'720 / gcd(720'720, 60'000'000) = 3003
// 60'000'000 / gcd(720'720, 60'000'000) = 250'000
constexpr int64_t TICK_NUM = 250'000;
constexpr int64_t TICK_DEN = 3'003;
```

### 4.2 Position of an event within its bar

```cpp
// Exact sample offset of a tick from the start of its bar.
int64_t tickToFrame(int32_t tick, int64_t microBpm, int32_t sampleRate) {
    return (int64_t(tick) * sampleRate * TICK_NUM) / (TICK_DEN * microBpm);
}
```

Derivation: `frames = tick × sampleRate × 60 × 10⁶ / (TICKS_PER_BEAT × microBpm)`, reduced by
`gcd(720 720, 60 000 000) = 240`.

**Why the reduction matters:** unreduced, the numerator overflows `Long` at large bars. Reduced,
the worst case is `11 531 520 ticks × 192 000 Hz × 250 000 = 5.5 × 10¹⁷`, against a `Long` ceiling
of `9.2 × 10¹⁸` — **16× headroom** at 192 kHz with a 16-beat bar. Verified by test.

Error versus exact rational arithmetic: **< 1 sample** (< 21 µs at 48 kHz), non-accumulating,
because each position is computed from its own `tick` and not from the previous one.

### 4.3 Bar boundaries

`samplesPerBar` is almost always fractional. Rounding it per bar would reintroduce exactly the
drift that rounding produces. Instead carry the remainder:

```cpp
// num / den == samples per bar, exactly
int64_t num = int64_t(beatsPerBar) * sampleRate * 60'000'000;
int64_t den = microBpm;
int64_t barStartFrame = 0;
int64_t rem = 0;

void advanceBar() {
    const int64_t t = rem + num;
    barStartFrame += t / den
    rem = t % den
}
```

Error after one million bars: **< 1 sample**, and bounded — it is the current remainder, not
an accumulation. Verified by test at prime tempi.

On a tempo change, recompute `den`, set `rem = 0`, and keep `barStartFrame`. The one-off
discontinuity is sub-sample.

### 4.4 Absolute frame of an event

```
frameOf(event) = barStartFrame + tickToFrame(event.tick, microBpm, sampleRate)
```

Both terms are `Long` frame indices in the output stream. This is the only place musical time
becomes physical time.

---

## 5. The render loop

```cpp
void run() {
    std::vector<float> buf(sink.framesPerBlock() * sink.channelCount());   // reserved once, before the loop
    while (running) {
        const PlaybackConfig* cfg = configRef.load(std::memory_order_acquire);
        if (cfg != applied) { apply(*cfg); applied = cfg; }   // may recompile the bar schedule
        renderBlock(buf.data());
        if (sink.write(buf.data(), sink.framesPerBlock()) < 0) break
    }
}

void renderBlock(float* buf) {
    std::fill(buf, buf + framesPerBlock * channelCount, 0.0f);
    val blockStart = streamFrame
    val blockEnd = blockStart + framesPerBlock

    // 1. start any voices whose event falls inside this block
    while (nextEventFrame >= blockStart && nextEventFrame < blockEnd) {
        startVoice(nextEvent, int(nextEventFrame - blockStart));   // offset inside the block
        advanceToNextEvent()                     // crosses the bar boundary if needed
    }
    // 2. render every active voice slot into the block
    for (int i = 0; i < MAX_VOICES; ++i) if (slotActive[i]) renderVoice(i, buf);
    // 3. master gain, pan, soft limiter
    finish(buf);

    streamFrame = blockEnd;
}
```

### Allocation rules on the audio thread

Forbidden: heap allocation (`new`, `malloc`, growing `std::vector`, `std::string`,
`std::function`), locks (`std::mutex`, or anything that waits), exceptions, logging, lazy sample
loading, and any object created on the audio thread.

Required: pre-sized primitive arrays, indexed `for` loops, parallel arrays for voice slots.

The schedule the loop walks is an array of `ClickEvent` with primitive fields — flattened at
`apply()` time into `int32_t tick[]`, `int32_t voice[]`, `float gain[]` so the inner loop
touches no objects.

### Voice slots

Fixed pool, `MAX_VOICES = 16`. Oldest-first stealing when exhausted. Two kinds:

- **Synth voice** — an enveloped oscillator. Cheap, and pitch and length are free parameters,
  which is exactly what the custom-sounds feature needs (`SN-2`). No assets required.
- **Sample voice** — a `FloatArray` holding one of the three sounds of a built-in sound set
  (`SN-1`). The sets ship as WAV files rendered offline by a script in the repository, at 44.1
  and 48 kHz; the file for the device's rate is loaded, and any other rate is converted once, at
  load. Played as is: nothing changes its pitch on the audio thread.

The branch between them is hoisted out of the per-sample loop.

### Cost

16 simultaneous voices × 48 000 frames/s × 2 channels ≈ 1.5 M multiply-adds per second —
roughly 0.1 % of one modern phone core. The DSP budget is a non-issue; this is why the
language was never the constraint.

---

## 6. Android output: `AudioTrackSink`

> The C++ engine does not own the output. `AudioTrackSink` is the Android implementation of
> `AudioSink` in `:core:audio`. The code below is the `AudioTrack` configuration it uses. How C++
> reaches it (JNI to `AudioTrack`, or AAudio/Oboe) is still an open decision (see ADR-0016).

```kotlin
AudioTrack.Builder()
    .setAudioAttributes(AudioAttributes.Builder()
        .setUsage(AudioAttributes.USAGE_MEDIA)
        .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
        .build())
    .setAudioFormat(AudioFormat.Builder()
        .setEncoding(AudioFormat.ENCODING_PCM_FLOAT)
        .setSampleRate(deviceNativeSampleRate)       // PROPERTY_OUTPUT_SAMPLE_RATE
        .setChannelMask(AudioFormat.CHANNEL_OUT_STEREO)
        .build())
    .setTransferMode(AudioTrack.MODE_STREAM)
    .setPerformanceMode(AudioTrack.PERFORMANCE_MODE_LOW_LATENCY)   // API 26+
    .setBufferSizeInBytes(bufferFrames * 2 * 4)
    .build()
```

Writes use `WRITE_BLOCKING`, which paces the loop for us.

### Buffer sizing

Query `AudioManager.PROPERTY_OUTPUT_FRAMES_PER_BUFFER` for the device burst (commonly 96–256
frames). Then:

| Preference | Buffer | Typical latency | For |
|---|---|---|---|
| Low latency | 4 bursts | ~15–20 ms | capable devices |
| **Balanced (default)** | 8 bursts | ~30–40 ms | everything |
| Stable | 16 bursts | ~60–80 ms | devices that glitch |

Write one burst per iteration so the thread wakes often enough to keep the queue full.

> **Latency is not accuracy.** The buffer delays when the first click is *heard* after Play is
> pressed. It has no effect whatsoever on the spacing between clicks. A user on Bluetooth
> headphones will hear a 150–250 ms offset and a perfectly steady pulse. Say this in the UI
> rather than chasing it in the engine.

Matching the device's native sample rate avoids the system resampler, which is the single
biggest latency win available and costs nothing.

### Underruns

Poll `getUnderrunCount()` once per second. On a sustained rise: surface a one-time suggestion
to raise the buffer preference, and record it in diagnostics. Never auto-switch mid-playback.

---

## 7. Visual synchronisation

Animation must **not** run on its own timer; it would drift against the audio and look wrong
at exactly the moments people are watching it.

`AudioTrack.getTimestamp()` yields a `(framePosition, nanoTime)` pair — the frame that was
actually presented, and when. The UI, inside a Compose `withFrameNanos` callback, computes:

```
presentedFrame ≈ ts.framePosition + (frameTimeNanos - ts.nanoTime) * sampleRate / 1e9
```

and maps that frame back through the schedule to a musical position. The result is animation
locked to what the speaker is doing, including the hardware output latency, for free.

Rendering: beat lights, the pendulum and the advanced mini-grid's playhead are drawn in a
`Canvas` / `drawBehind` reading a
single `MutableFloatState`, so a frame costs a draw pass and not a recomposition.

A timestamp is not always available (early after start, some devices). Fall back to
`streamFrame` minus the configured buffer depth, and re-acquire.

Screen flash (`VI-4`), the bar/beat counters (`TM-8`), the elapsed time (`TM-4`) and vibration
(`SN-8`) read the same clock.

The manual latency offset (`EN-5`), converted to frames, is subtracted from `presentedFrame` for
all of them, so a positive offset shows each beat later. It moves the visuals only; audio is never
shifted. The value used is the one for the active output — speaker, wired or Bluetooth
([PREFERENCES.md](PREFERENCES.md#latency-offset)).

---

## 8. Semantics of a parameter change

| Change | Takes effect | Why |
|---|---|---|
| Tempo, tempo % | immediately, **phase-preserving** — the current beat is not restarted | A tempo nudge mid-bar must not stutter |
| Volume, mixer, pan | next block (~10 ms) | Inaudible |
| Sound set, custom sound | next start ([ADR-0018](adr/0018-sound-changes-at-next-start.md)) | A run keeps one sound; a change while playing needs a stop and a start |
| Accent / mute of a beat | next click ([ADR-0017](adr/0017-rhythm-changes-at-next-click.md)) | Each click sounds with one version of the rhythm |
| `beatsPerBar`, `clicksPerBeat`, pattern, mode | next click ([ADR-0017](adr/0017-rhythm-changes-at-next-click.md)) | Immediate, like tempo; bars count from the bar that is sounding |
| Play, pause, resume, stop | immediately | — |

Phase-preserving tempo change: keep the current position within the bar as a *fraction*,
recompute `num`/`den`, and rebase `barStartFrame` so that fraction is unchanged.

Changing clicks per beat while playing must never leave the metronome stuck. The next click is always computed from the last click that sounded, under the new rhythm, so no change can point at a position that does not exist ([ADR-0017](adr/0017-rhythm-changes-at-next-click.md)).

---

## 9. Count-in, timer, tempo trainer

All of them are driven from the **beat boundary callback inside the engine**, never from a
wall clock.

- **Count-in** — N bars or N beats before bar 1. In bars, the first beat of each bar clicks with
  the accent sound and the rest with the beat sound; in beats, all click with the beat sound.
  Counters and the timer do not advance during it.
- **Timer** — a target expressed in bars or seconds, converted to an absolute frame on start.
  Playback stops when `streamFrame` reaches it. Pausing exactly on a beat must not advance it
 : the timer is evaluated from frames, not from beat events.
- **Elapsed time** (`TM-4`) — frames played since `firstBarFrame`, the first frame of bar 1,
  over the sample rate. `streamFrame` does not advance while paused (the timer depends on that
  too), so the count-in and pauses are left out by construction, and a stop resets it with the
  stream. It counts frames, not beats, so tempo changes do not affect its pace. The UI shows it
  through the visual clock (§7), in whole seconds, and recomposes only when the second changes.
  When `keep_counters_after_stop` holds the values after a stop (`TM-9`), the UI takes them from
  the last `currentFrame` written, not the last presented frame, so an expired timer leaves its
  exact duration on screen. The engine itself always starts from zero. Live mode's setlist time
  (`TM-7`) is the sum of those values over every start, kept by live mode, not by the engine.
- **Speed trainer** — evaluated at **every beat**, comparing elapsed frames to the step
  trigger. Evaluating per bar breaks "every N seconds" mode when a bar is shorter than one second. Per-beat evaluation makes it correct by construction.

`UP_THEN_DOWN` reverses at the ceiling and stops at the floor.

- **Mute bars/beats** — decides whether a bar or beat sounds, as it begins. Regular bars cycles
  through play N, mute M from bar 1. Random bars draws once per bar and Random beats once per beat,
  with the chance of being silent equal to the percentage in force. That is the set percentage, or,
  with Increase over, a straight rise to it from 0 % over that much played time, measured in frames
  from `firstBarFrame`. A click is silent if any of the three mutes it, and a silent beat takes its
  subdivisions with it. Only the sound stops: the clock, counters, timer, speed trainer and beat
  lights carry on. The count-in is never muted. The random generator is seedable, so tests can
  repeat a sequence, and does not allocate.

The speed trainer and Mute bars/beats together are the **tempo trainer**.

---

## 10. Lifecycle

The engine is owned by a foreground `Service` so that playback survives the UI
(`BG-1`, [ADR-0008](adr/0008-foreground-service-playback.md)).

```
stopped --play--> [count-in] --> playing <--pause/resume--> paused --stop--> stopped
```

- Play always starts a run from the beginning, also from paused. Pause keeps the position
  (`streamFrame` stands still, §9); resume goes on from it, with no count-in.
- Audio focus is requested on start and **abandoned on stop**, unless the
  ignore-audio-focus preference is set (`BG-5`).
- The service stays foregrounded while stopped-but-loaded so it is not reaped between presets
  in a setlist.
- `onTaskRemoved` / process death must stop the track — a metronome still clicking after the
  app is swept away is the worst possible bug.
- Release the `AudioTrack` on stop; do not hold a fast track open while idle.

---

## 11. Non-goals

- Recording or input. (Audio *export* of a pattern, `SN-7`, is offline rendering through
  `OfflineSink` on the IO thread — not an engine feature.)
- Reading or writing MIDI files. MIDI *control* (`EX-3`) is input handling, not audio.
- Time-stretching, pitch-tracking, tuner. Out of scope.
- Sub-millisecond latency. Not needed; see §6.

---

## 12. Checklist for anyone touching this module

- [ ] Does my change allocate inside `renderBlock` or anything it calls? (Check with
      allocation tracking, not by eye.)
- [ ] Did I introduce a `Float`/`Double` into a *position* calculation? Positions are `Long`
      frames and `Int` ticks. Floats are for sample values only.
- [ ] Did I add a lock, a queue, or an object owned by the UI that the audio thread touches?
- [ ] Does a new parameter have a defined application point in §8?
- [ ] Is there a host test that proves it, with no device? (TESTING.md §2)
