# Test plan

A metronome has one feature that cannot be verified by looking at the screen: whether it is
actually in time. Most of this document is about making that provable.

---

## 1. Levels

| Level | Where | Speed | Covers |
|---|---|---|---|
| **L0** Pure logic | JVM unit | ms | tick maths, schedule compilation, trainer, timer, song sequencing, file format |
| **L1** Offline render | JVM unit | ms | the real render path, onset positions, gains, limiter |
| **L2** UI | Robolectric / Compose | s | screens, state retention, interaction rules |
| **L3** Instrumented | device / emulator | min | AudioTrack, service, notification, focus, Room migrations |
| **L4** Acoustic | lab, manual | hours | end-to-end against an external reference |
| **L5** Regression checklist | manual | — | the list in §7, before each release |

The decisive property of the Kotlin engine is that **L0 and L1 need no device**. The whole
timing model is a pure function; it is tested in milliseconds, exhaustively, in CI on every
commit. This is the main practical argument for
[ADR-0001](adr/0001-pure-kotlin-audio-engine.md) and it should not be given up lightly.

---

## 2. L0 — timing, the important part

### 2.1 Drift

The claim: **no cumulative drift, ever.** Tested directly rather than inferred.

```kotlin
@Test fun `tickToFrame never drifts from exact rational position`() {
    for (bpm in listOf(1, 2, 40, 60, 100, 120, 137, 199, 300, 500, 900)) {
        for (beats in listOf(1, 3, 4, 5, 7, 16)) {
            for (clicks in listOf(1, 3, 4, 7, 16)) {
                for (n in 0..beats * clicks) {
                    val tick = n * TICKS_PER_BEAT / clicks
                    val got = tickToFrame(tick, bpm * 1_000_000L, 48_000)
                    val exact = BigFraction(tick.toLong() * 48_000 * 60 * 1_000_000,
                                            TICKS_PER_BEAT.toLong() * bpm * 1_000_000)
                    assertThat(abs(got - exact)).isLessThan(1.0)   // samples
                }
            }
        }
    }
}
```

Reference run of this arithmetic: worst-case error **0.995 samples** (21 µs at 48 kHz),
non-accumulating.

```kotlin
@Test fun `bar boundaries do not accumulate error over a million bars`() {
    // remainder-carry algorithm, ENGINE.md 4.3
    // reference result: < 1 sample after 1_000_000 bars at 137 BPM
}
```

One million bars at 137 BPM is about three weeks of continuous playback. The requirement
(`NF-1`) asks for 30 minutes.

### 2.2 Overflow

`tickToFrame` must not overflow at the extremes: 16 beats/bar × 16 clicks, 192 kHz, 1 BPM.
Assert the computed numerator against `Long.MAX_VALUE` with margin — the reference reduction
leaves 16× headroom, and a test pins that so a future "simplification" of the arithmetic
cannot silently remove it.

### 2.3 Schedule compilation

Property-based (kotest / jqwik) over arbitrary valid `Pattern`s:

- events sorted ascending by tick
- `0 <= tick < lengthTicks` for all
- event count equals the analytically expected count
- `MUTED` beats contribute zero events
- compilation is pure: same input, equal output, twice
- standard mode and the equivalent advanced grid compile to **identical** schedules
- polyrhythm voices coincide exactly at tick 0 and nowhere unintended
- every tick divides exactly — assert `tick * clicks % TICKS_PER_BEAT == 0`

### 2.4 Other pure logic

| Area | Tests |
|---|---|
| Speed trainer | step sequence up / down / up-then-down; bounds respected; **seconds trigger with bar shorter than 1 s** (3.7.1); 1 BPM steps at 900 BPM |
| Timer | bars and seconds; expiry frame; pause exactly on a beat does not advance it (6.10.1) |
| Count-in | bars and beats; counters do not advance |
| Tempo % | `90 % of 137` stays 123.3 in micro-BPM; round-trips; applies in every mode (6.0.8) |
| Song sequencing | section advance at bar boundary; loop; a 100 000-bar section is a counter, never a list (4.4.0 OOM) |
| Tap tempo | averaging window, outlier rejection, phase alignment (`TP-8`) |
| `.mbeats` | round-trip every fixture; validation table (DATA-FORMAT.md §4.5) exhaustively; **fuzz**: 10 000 mutated inputs must never throw anything but the declared `ImportException` |

---

## 3. L1 — offline render

`OfflineSink` accepts writes instantly into a growable buffer, so the real `renderBlock` runs
deterministically with no hardware.

```kotlin
@Test fun `onsets land within one sample of the schedule at 137 bpm`() {
    val pcm = renderOffline(config(bpm = 137, beats = 4, clicks = 3), seconds = 60)
    val onsets = detectOnsets(pcm, threshold = 0.05f)
    val expected = expectedFrames(config, seconds = 60)
    assertThat(onsets).hasSize(expected.size)
    onsets.zip(expected).forEach { (a, e) -> assertThat(abs(a - e)).isAtMost(1L) }
}
```

Also at this level:

- **First beat is never clipped** — assert a non-zero sample within the attack window of
  frame 0 (regressions in 4.6.0 and 6.8.1)
- **No NaN or Inf** anywhere in the output, under any config
- **Limiter**: master gain at 150 % does not produce samples outside ±1.0 (`SN-4`, 6.8.1)
- **Panning** does not silence a channel at centre, and editor previews still sound when
  panned hard (6.9.0)
- **Mute** removes exactly the intended events and nothing else
- **Parameter change at a bar boundary** produces no discontinuity — assert no sample-to-sample
  jump above a threshold across the seam
- **Voice stealing** at 4 polyrhythm voices × 16 subdivisions does not drop a downbeat

### Allocation
A JVM test runs the render loop for 10 000 blocks under an allocation recorder and asserts
**zero** allocations after warm-up. This is the test that keeps ENGINE.md §5 honest; without
it the no-allocation rule decays within a month.

---

## 4. L3 — instrumented

| Area | Assertion |
|---|---|
| AudioTrack | `getUnderrunCount()` stays 0 over 5 min at the Balanced buffer on the reference device |
| Timestamp | `getTimestamp()` jitter < 5 ms; visuals derived from it stay within one frame of audio |
| Buffer profiles | all three profiles start, play and stop cleanly |
| Sample rates | 44.1 / 48 / 96 kHz devices all produce correct onsets |
| Service | playback survives backgrounding, screen off, and 10 min idle (`BG-1`, 5.1.0) |
| Service | playback **stops** when the task is removed or the process is killed (4.5.0) |
| Focus | ducking behaviour with and without `ignore_audio_focus` (`BG-5`) |
| Notification | ±5 and stop work from the lock screen (3.7.0) |
| Media buttons | headset play/pause, and the preference that disables it (3.3.0) |
| Pedals | arrow, d-pad, page-up/down, space/enter in live mode (6.1.0, 6.8.0) |
| Room | every migration from each released version, against a fixture DB |
| Import | an attachment opens the app and imports (DATA-FORMAT.md §4.7) |

---

## 5. L4 — acoustic verification

Done at each release that touches the engine, and whenever a device is added to the matrix.

1. Play 10 minutes at 120 BPM into a recorder that is **not** the device under test.
2. Detect onsets in the recording; fit the inter-onset intervals.
3. Assert mean interval = 500 ms ± 0.05 % and standard deviation < 1 ms.
4. Repeat at 40 and 300 BPM, and once over Bluetooth to record the **latency** figure —
   which is expected to be large and is not a failure (ENGINE.md §6).

A second phone running a reference metronome, left to run for 30 minutes alongside ours, is a
cheap and surprisingly sensitive check: phase drift between two clicks is audible long before
it is measurable by eye.

---

## 6. Device matrix

| Tier | Devices | Why |
|---|---|---|
| Reference | one current Pixel | baseline, low latency path |
| Must pass | one mid-range Samsung, one budget device ≤ 4 GB RAM | the glitch cases |
| Must pass | one tablet | layouts (`BG-9`) |
| Smoke | emulator, API 26 and current | min and max SDK |

Budget devices are not optional. Several of the original's audio bugs were device-specific
(Galaxy S7's muffled first beat, 4.6.0).

---

## 7. Regression checklist

Every entry is a bug the original app actually shipped and fixed. They are the cheapest test
cases available — someone has already proven each one is reachable.

### Timing and audio
- [ ] Tempo is exact, not "slightly out" — measure, do not eyeball (1.2.3)
- [ ] First beat is not cut off or muffled (4.6.0, 6.8.1)
- [ ] Changing clicks per beat while playing does not stick (2.0.3)
- [ ] Double-tapping ±BPM gives the right value on the wheel (3.5.1)
- [ ] Volume above 100 % does not distort harshly (6.8.1)
- [ ] Hard panning does not break previews in the beat editor (6.9.0)

### Boundaries and input
- [ ] 1 beat per bar: no crash, smooth animation (3.0.1, 6.12.0)
- [ ] Typing an absurd BPM clamps rather than crashes (4.4.0)
- [ ] A zero-bar song section is rejected at entry (4.3.1)
- [ ] A 100 000-bar section does not exhaust memory (4.4.0, 6.7.0)
- [ ] Zero bars in the bar-counter reset dialog is rejected (3.2.0)
- [ ] Huge speed-trainer values do not crash (2.3.4)

### State
- [ ] Max BPM survives returning from a setlist or song (4.3.1)
- [ ] Lock then unlock in song mode does not reset the tempo % to 50 (6.0.9)
- [ ] Volume settings survive leaving song or live mode (4.4.1)
- [ ] Controls keep updating after loading a preset (4.8.1)
- [ ] Back out of the timer sheet keeps the new settings (4.2.0)
- [ ] Rotating inside an editor keeps edits (4.6.0)
- [ ] List scroll position survives app switching (4.5.0)

### Trainer and timer
- [ ] "Every N seconds" works when a bar is under 1 s (3.7.1)
- [ ] Pause exactly on a beat does not keep the timer counting (6.10.1)
- [ ] Count-in controls are hidden where they do not apply (4.6.0)
- [ ] Randomised muting does not always pick the same beats (4.6.0)

### Lists and files
- [ ] Swipe-delete works on the **last** song item (4.4.0)
- [ ] Short playlist then long playlist in live mode does not crash (4.4.0)
- [ ] Importing a preset does not crash (4.6.4)
- [ ] No path traversal from file content (4.6.2) — **security test, not a unit test**
- [ ] Every list has its empty state (4.6.0)

### Platform
- [ ] Editors close with the back gesture on current Android (6.0.7)
- [ ] Split-screen works (4.1.0)
- [ ] Sound stops if the app is killed by battery optimisation (4.5.0)
- [ ] Pressing play as the app backgrounds does not crash (3.7.1)

---

## 8. CI

| Stage | Runs | Gate |
|---|---|---|
| Every push | L0 + L1 + lint + the allocation test | must pass |
| Every push | Compose screenshot tests | diffs reviewed |
| Every PR to main | L2 + L3 on an emulator | must pass |
| Nightly | L3 on physical devices; 1-hour soak with underrun count | reported |
| Release | L4 acoustic + §7 checklist signed off | manual gate |

Coverage targets: `:core:engine` and `:core:io` **90 %** line coverage, enforced.
Elsewhere, coverage is reported but not gated — the engine and the parser are where a silent
failure is expensive, and everywhere else a coverage gate mostly produces tests that assert
nothing.
