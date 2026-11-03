# Audio engine contract

The engine is **100 % Kotlin**. There is no C++, no NDK, no Oboe. See
[ADR-0001](adr/0001-pure-kotlin-audio-engine.md) for why that is not a compromise, and
[ADR-0002](adr/0002-sample-domain-scheduling.md) for the idea the whole thing rests on.

---

## 1. The one idea

A metronome is **not a timer that plays sounds**. It is a renderer that writes a continuous
stream of samples, with clicks placed at computed offsets inside that stream.

The DAC consumes samples at a fixed rate. If a click's first sample is written at stream
position `p`, it is heard at exactly `p / sampleRate` seconds. Nothing can make it early or
late — not GC, not thread scheduling, not CPU load. The worst any of those can do is cause an
underrun, which is an audible dropout, **never** a timing error.

This is why Kotlin is sufficient. Accuracy comes from the scheduling model, not the language.

Everything that follows is in service of two rules:

> **R1.** Beat positions are computed in integer sample arithmetic from a musical index.
> Never by accumulating a duration, never from a wall clock, never in floating point.
>
> **R2.** The render loop allocates nothing, locks nothing, and blocks only on `AudioTrack.write`.

---

## 2. Module layout

```
:core:model     pure Kotlin   domain types (DOMAIN.md)
:core:engine    pure Kotlin   scheduler, mixer, renderer, clock    <-- JVM-unit-testable
:core:audio     Android       AudioTrack sink, timestamps, focus, service plumbing
:core:data      Android       Room, DataStore
:app            Android       Compose UI
```

`:core:engine` has **no Android dependency**. It renders into a `FloatArray` handed to it by
an `AudioSink` interface. That is what lets the entire timing model run in millisecond-fast
JVM tests with no device and no hardware (TESTING.md §2–3), and it is a large part of the
value of staying in Kotlin.

```kotlin
interface AudioSink {
    val sampleRate: Int
    val channelCount: Int
    val framesPerBlock: Int
    /** Blocks until the frames are queued. Returns frames accepted, or < 0 on error. */
    fun write(buffer: FloatArray, frames: Int): Int
    /** Best-effort mapping of a stream frame index to a presentation time, for visuals. */
    fun timestamp(): AudioTimestampSnapshot?
    fun underrunCount(): Int
}
```

Two implementations: `AudioTrackSink` (production) and `OfflineSink` (tests — accepts
everything instantly and keeps the buffer for analysis).

---

## 3. Threads

| Thread | Owns | May allocate | May block |
|---|---|---|---|
| Main / UI | Compose state, user input, building `PlaybackConfig` snapshots | yes | no (normal UI rules) |
| **Audio** | the render loop, `BarSchedule` consumption, voice slots | **never** | only in `sink.write` |
| IO | sample decoding, Room, file import/export | yes | yes |

One audio thread, created when playback starts, torn down when it stops.
Priority: `Process.setThreadPriority(Process.THREAD_PRIORITY_URGENT_AUDIO)`.

Kotlin cannot obtain `SCHED_FIFO`. The mitigation is buffer depth (§6), not a rewrite —
and buffer depth costs latency, never accuracy.

### UI → audio communication

A single `AtomicReference<PlaybackConfig>`. The UI builds a complete immutable snapshot and
swaps it in. The audio thread reads it **once per block** and compares by identity:

```kotlin
val cfg = configRef.get()
if (cfg !== appliedConfig) { apply(cfg); appliedConfig = cfg }
```

No locks, no queues, no partial states. A config is only published once every sample it
references is decoded and resident — **sounds are never loaded on the audio thread.**

### Audio → UI communication

Plain `@Volatile` primitives the UI polls each frame: `currentFrame`, `barIndex`, `beatIndex`,
`firstBarFrame`, `underruns`. No callbacks from the audio thread into Kotlin coroutines or Compose.

---

## 4. The timing arithmetic

This section is normative. The numbers are verified in `SchedulerArithmeticTest`.

### 4.1 Constants

```kotlin
const val TICKS_PER_BEAT = 720_720          // lcm(1..16); see DOMAIN.md §4
// 720_720 / gcd(720_720, 60_000_000) = 3003
// 60_000_000 / gcd(720_720, 60_000_000) = 250_000
private const val TICK_NUM = 250_000L
private const val TICK_DEN = 3_003L
```

### 4.2 Position of an event within its bar

```kotlin
/** Exact sample offset of a tick from the start of its bar. */
fun tickToFrame(tick: Int, microBpm: Long, sampleRate: Int): Long =
    (tick.toLong() * sampleRate * TICK_NUM) / (TICK_DEN * microBpm)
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

```kotlin
// num / den == samples per bar, exactly
private var num = beatsPerBar.toLong() * sampleRate * 60_000_000L
private var den = microBpm
private var barStartFrame = 0L
private var rem = 0L

fun advanceBar() {
    val t = rem + num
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

```kotlin
fun run() {
    val buf = FloatArray(sink.framesPerBlock * sink.channelCount)   // allocated once
    while (running) {
        val cfg = configRef.get()
        if (cfg !== applied) apply(cfg)          // may recompile the bar schedule
        renderBlock(buf)
        if (sink.write(buf, sink.framesPerBlock) < 0) break
    }
}

private fun renderBlock(buf: FloatArray) {
    java.util.Arrays.fill(buf, 0f)
    val blockStart = streamFrame
    val blockEnd = blockStart + framesPerBlock

    // 1. start any voices whose event falls inside this block
    while (nextEventFrame in blockStart until blockEnd) {
        startVoice(nextEvent, offsetInBlock = (nextEventFrame - blockStart).toInt())
        advanceToNextEvent()                     // crosses the bar boundary if needed
    }
    // 2. render every active voice slot into the block
    for (i in 0 until MAX_VOICES) if (slotActive[i]) renderVoice(i, buf)
    // 3. master gain, pan, soft limiter
    finish(buf)

    streamFrame = blockEnd
}
```

### Allocation rules on the audio thread

Forbidden: `List`/`Map` iteration via iterators, lambdas that capture, boxing, varargs,
string building, logging, exceptions, `Collection.forEach`, autoboxed `Long` arithmetic in
generic containers, lazy sample loading.

Required: pre-sized primitive arrays, indexed `for` loops, parallel arrays for voice slots.

The schedule the loop walks is an `Array<ClickEvent>` with primitive fields — flattened at
`apply()` time into `IntArray tick`, `IntArray voice`, `FloatArray gain` so the inner loop
touches no object headers.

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

## 6. `AudioTrackSink`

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
| Sound set | next block; already-sounding voices finish on the old sound | No click |
| Accent / mute of a beat | next bar | Avoids a half-applied accent pattern |
| `beatsPerBar`, `clicksPerBeat`, pattern, mode | next bar | Avoids truncated bars; keeps accents aligned |
| Start / stop | immediately | — |

Phase-preserving tempo change: keep the current position within the bar as a *fraction*,
recompute `num`/`den`, and rebase `barStartFrame` so that fraction is unchanged.

Changing clicks per beat while playing must never leave the metronome stuck. Next-bar application makes that class of bug structurally impossible.

---

## 9. Count-in, timer, trainer

All three are driven from the **beat boundary callback inside the engine**, never from a
wall clock.

- **Count-in** — N bars or N beats before bar 1. Emits plain beat clicks. Counters and the
  timer do not advance during it.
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

---

## 10. Lifecycle

The engine is owned by a foreground `Service` so that playback survives the UI
(`BG-1`, [ADR-0008](adr/0008-foreground-service-playback.md)).

```
stopped --start--> [count-in] --> playing <--pause/resume--> paused --stop--> stopped
```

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
- [ ] Did I add a lock, a queue, or a coroutine touched by the audio thread?
- [ ] Does a new parameter have a defined application point in §8?
- [ ] Is there a JVM test that proves it, with no device? (TESTING.md §2)
