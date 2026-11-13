# Test plan

A metronome has one feature that cannot be verified by looking at the screen: whether it is
actually in time. Most of this document is about making that provable.

---

## 1. Levels

| Level | Where | Speed | Covers |
|---|---|---|---|
| **L0** Pure logic | Host unit (C++, CTest); JVM unit for the visual render | ms | tick maths, schedule compilation, tempo trainer, timer, marks, file format; the visual render's arithmetic (§2.5) |
| **L1** Offline render | Host unit (C++, CTest) | ms | the real render path, onset positions, gains, limiter |
| **L2** UI | Robolectric / Compose | s | screens, state retention, interaction rules |
| **L3** Instrumented | device / emulator | min | the Oboe stream, service, notification, focus, Room migrations |
| **L4** Acoustic | lab, manual | hours | end-to-end against an external reference |
| **L5** Regression checklist | manual | — | the list in §7, before each release |

The decisive property of the engine is that **L0 and L1 need no device**. The whole
timing model is a pure function; it is tested in milliseconds, exhaustively, in CI on every
commit. This is the main practical argument for
[ADR-0016](adr/0016-cpp-audio-engine.md), which supersedes [ADR-0001](adr/0001-pure-kotlin-audio-engine.md), and it should not be given up lightly.

The visual render shares that property. What it shows is a pure function of the engine's marks and
the frame being heard ([ENGINE.md §7](ENGINE.md), [ADR-0021](adr/0021-sound-only-engine.md)), so it
is tested with no device and no audio (§2.5).

---

## 2. L0 — timing, the important part

The code in this section is conceptual: it is written in Kotlin to show what is tested. The real
tests are C++ tests in `tickwave/tests/`, run by CTest. The exception is §2.5: the visual render is
Kotlin, and its tests run on the JVM.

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

Property-based (random inputs with a fixed seed, in C++) over arbitrary valid `Pattern`s:

- events sorted ascending by tick
- `0 <= tick < lengthTicks` for all
- event count equals the analytically expected count
- empty cells (silence) contribute zero events; a cell holding `k` sounds, `k` events at
  the same tick
- compilation is pure: same input, equal output, twice
- beats with different numbers of cells compile to the right tick for every cell (`b·T + s·T/k`), and the standard and advanced editors compile to
  **identical** schedules
- the polyrhythm generator, with two voices (A and B) or three (A, B and C), puts each voice on evenly spaced cells, starting with the first;
  voices share a cell only where they coincide; a spec that does not fit is rejected
- for every beat with `k` cells, `k` divides `TICKS_PER_BEAT` (k from 1 to 16), so every cell sits on a whole tick

### 2.4 Other pure logic

| Area | Tests |
|---|---|
| Scheduled tempo step (engine, [ADR-0022](adr/0022-speed-trainer-split-app-engine.md)) | lands on the first click of its beat and writes its mark; a newer step replaces the pending one; `cancelTempoAt` clears it; a tempo change by hand on the same click wins and drops the step; survives a pause; `play()` and `stop()` clear it; the tempo % applies on top |
| Speed trainer (app, JVM, ADR-0022) | step sequence up / down / up-then-down; bounds respected; maximum off follows the Max BPM preference and keeps its typed value; **seconds trigger with bar shorter than 1 s**; seconds shorter than a beat step once per beat; switching between bars and seconds restores each unit's number; 1 BPM steps at 900 BPM; a tempo change by hand keeps the step's beat with the new tempo as its base; a rhythm change moves the step to a first beat; switched off, the tempo stays |
| Mute bars/beats | regular cycle from bar 1; a seeded random sequence repeats; the share of silent bars and beats tends to the percentage; Increase over rises from 0 % and stops at it; combined modes silence the union; a silent beat silences its subdivisions; count-in never muted; position, timer and scheduled tempo steps unaffected |
| Timer | bars and seconds; 9999 bars and 99:59; 00:00 is not armed; expiry frame, with an `Ended` mark at it; pause exactly on a beat does not advance it |
| Played frames | zero until bar 1, count-in excluded; do not move while paused; each run starts from zero; same pace across tempo changes and speed trainer steps; exactly N s at the expiry frame of an N-second timer |
| Count-in | bars and beats, 1 and 99; accent on the first beat of each bar in bars, none in beats; the position stays below zero until bar 1, and the timer does not run |
| Marks | one at each change and only then: start, bar 1 after a count-in, tempo, rhythm, pause, resume, end; `frame` and `tick` are those of the click rendered there; bars counted from `barTick` after a change of rhythm ([ADR-0017](adr/0017-rhythm-changes-at-next-click.md)); `playedFrames` as in the row above; a reader racing the audio thread never sees half a mark; a full ring drops the oldest |
| Tempo % | `90 % of 137` stays 123.3 in micro-BPM; round-trips; applies in every mode |
| Tap tempo | averaging window, outlier rejection, phase alignment (`TP-8`) |
| `.metronomy` | round-trip every fixture; validation table (DATA-FORMAT.md §4.5) exhaustively; **fuzz**: 10 000 mutated inputs must never throw anything but the declared `ImportException` |

### 2.5 The visual render

Not the engine: the part of the app that works out what is seen ([ENGINE.md §7](ENGINE.md)). Its
arithmetic takes marks and a frame and gives a position, so these are JVM unit tests with marks
written by hand. They need no engine, no audio and no screen.

| Area | Tests |
|---|---|
| Position | bar, beat and cell from a mark and a frame, at the frame of every click of the bar and one frame before it; 1 and 900 BPM; 1 and 16 beats; 16 cells; a mark that is hours old stays inside `Long` |
| Choosing the mark | the newest mark not after the frame heard; a frame before the first mark shows the start; a missed mark is put right by the next one |
| Counters | Bar and Beat from the position; the reset every N bars, and 0 for never; no reset in live mode; neither moves before bar 1 or under a `Paused` mark |
| Count-in | what is left, from the ticks before bar 1: 4, 3, 2, 1 in beats and 4.4, 4.3 … 1.1 in bars; Bar, Beat and the times do not move |
| Elapsed time | `playedFrames` plus the frames heard since the mark; frozen while paused; zero after stop; 59:59 → 1:00:00 |
| Live mode times | song time restarts at the bar boundary where the next item starts, and on a jump while stopped; setlist time adds up every item, survives item changes and pauses, ignores Keep after stop, resets on stop and on leaving live mode; count-ins and pauses excluded from both |
| Keep after stop | off: counters and elapsed time back to 1 and 00:00 on stop; on: final values held until the next play, then 1 and 00:00; an N-second timer leaves exactly N s, from the `Ended` mark; pause unaffected either way |
| Transport state | `IDLE`, `COUNT_IN`, `PLAYING` and `PAUSED` from `state` and the sign of the position; an `Ended` mark returns to `IDLE` |
| Latency offset | moves every one of the above by the same frames, and nothing in the audio |
| Flash and vibration | one for each click of a chosen sound, at the frame of that click; none for a muted beat, an empty cell, or a bar or beat silenced by Mute bars/beats (a `muted` mark) |

---

## 3. L1 — offline render

`OfflineSink` calls `render()` block after block, as fast as it can, into a growable buffer, so the real `renderBlock` runs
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
  frame 0
- **Sound assets**: every bundled WAV is mono, at 44.1 or 48 kHz, starts on its first sample
  with no leading silence, ends at zero and peaks within the agreed range — so a regenerated or
  hand-edited file cannot shift the timing unnoticed
- **No NaN or Inf** anywhere in the output, under any config
- **Limiter**: master gain at 150 % does not produce samples outside ±1.0
- **Mono to stereo** (the output's duplication, ENGINE.md §6, tested on the host with the
  engine's output): both channels equal the mono signal at centre, one is silent when panned
  hard, and editor previews still sound when panned hard
- **Mute** removes exactly the intended events and nothing else
- **Parameter change at the next click** produces no discontinuity — assert no sample-to-sample
  jump above a threshold across the seam
- **Voice stealing** with all three sounds in every cell, at 16 clicks per beat, does not drop a
  downbeat
- **Preview** ([ADR-0023](adr/0023-previews-only-while-stopped.md)): sounds only while stopped,
  and returns `false` while playing or paused; the master volume, the fader of its sound and the
  limiter apply; a new preview cuts the one sounding; `play()` cuts it; it writes no mark;
  `isPreviewing()` turns false when its click ends; `previewSet()` plays accent, beat and
  subdivision 250 ms apart, stays previewing until the last ends, and a new preview cuts the rest;
  previews sent in a burst from another thread while `render()` runs never read a freed sound
  (ThreadSanitizer)

### Allocation
A host test runs the render loop for 10 000 blocks under an allocation counter and asserts
**zero** allocations after warm-up. This is the test that keeps ENGINE.md §5 honest; without
it the no-allocation rule decays within a month.

---

## 4. L3 — instrumented

| Area | Assertion |
|---|---|
| Oboe stream | `getXRunCount()` stays 0 over 5 min at the Balanced buffer on the reference device |
| Timestamp | `getTimestamp()` jitter < 5 ms; visuals derived from it stay within one frame of audio |
| Buffer profiles | all four profiles start, play and stop cleanly (Minimum where it is offered); on the reference device `getXRunCount()` stays 0 over 5 min at Minimum too |
| Android 8.0 | on API 26, where Oboe uses OpenSL ES, Minimum is not offered, the other three play and stop cleanly, a stored Minimum plays as Low latency, and no larger buffer is ever suggested (no underrun count there, [ADR-0024](adr/0024-android-output-oboe-callback.md)) |
| Sample rates | 44.1 / 48 / 96 kHz devices all produce correct onsets |
| Service | playback survives backgrounding, screen off, and 10 min idle |
| Service | playback **stops** when the task is removed or the process is killed |
| Focus | ducking behaviour with and without `ignore_audio_focus` (`BG-5`) |
| Notification | ±5 and stop work from the lock screen |
| Media buttons | headset play/pause, and the preference that disables it |
| Pedals | arrow, d-pad, page-up/down, space/enter in live mode |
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

Budget devices are not optional. Audio bugs are often device-specific (a first beat muffled on one budget phone).

---

## 7. Regression checklist

Every entry is a bug that was actually shipped and fixed somewhere. They are the cheapest test
cases available — someone has already proven each one is reachable.

### Timing and audio
- [ ] Tempo is exact, not "slightly out" — measure, do not eyeball
- [ ] First beat is not cut off or muffled
- [ ] Changing a beat's number of cells while playing does not stick; the next click is recalculated
- [ ] Double-tapping ±1 / ±5 gives the right value, without applying twice
- [ ] Volume above 100 % does not distort harshly
- [ ] Hard panning does not break previews in the beat editor

### Boundaries and input
- [ ] 1 beat per bar: no crash, smooth animation
- [ ] 8, 9 and 16 beats per bar: lights stay 48 dp apart, wrap after 8, and the current-beat ring
      is neither cut at the screen edge nor overlapping the other row
- [ ] Typing an absurd BPM clamps rather than crashes
- [ ] Bar-counter reset: 0 never resets; an empty or negative entry is rejected
- [ ] Huge speed-trainer values do not crash

### State
- [ ] Max BPM survives returning from a setlist
- [ ] Lock then unlock does not reset the tempo % to 50
- [ ] Volume settings survive leaving live mode
- [ ] Controls keep updating after loading a preset
- [ ] Back out of the timer sheet keeps the new settings
- [ ] Rotating inside an editor keeps edits
- [ ] In the maximized grid, a bar wider than the screen scrolls to follow the playhead, back to
      beat 1 on each new bar; scrolling by hand stops following until the playhead is visible again
- [ ] List scroll position survives app switching

### Tempo trainer and timer
- [ ] "Every N seconds" works when a bar is under 1 s
- [ ] Pause exactly on a beat does not keep the timer counting
- [ ] Elapsed time skips the count-in and pauses, and reads 00:00 after Stop
- [ ] With Keep after stop on, the counters and the time keep their values after Stop, and reset on Play
- [ ] Count-in controls are hidden where they do not apply
- [ ] Turning Count-in or Stop after off and on restores its values
- [ ] Count-in shows 4, 3, 2, 1 in beats and 4.4, 4.3 … 1.1 in bars, then the Pause button
- [ ] Random bars and Random beats do not always pick the same bars or beats
- [ ] Unticking a mute checkbox hides its controls, and ticking it again restores its values
- [ ] The tempo trainer icon is active with either switch on

### Lists and files
- [ ] Swipe-delete works on the **last** setlist item
- [ ] Short playlist then long playlist in live mode does not crash
- [ ] Importing a preset does not crash
- [ ] No path traversal from file content — **security test, not a unit test**
- [ ] Every list has its empty state

### Platform
- [ ] Editors close with the back gesture on current Android
- [ ] Split-screen works
- [ ] Sound stops if the app is killed by battery optimisation
- [ ] Pressing play as the app backgrounds does not crash

---

## 8. CI

| Stage | Runs | Gate |
|---|---|---|
| Every push | L0 + L1 + lint + the allocation test | must pass |
| Every push | Compose screenshot tests | diffs reviewed |
| Every PR to main | L2 + L3 on an emulator | must pass |
| Nightly | L3 on physical devices; 1-hour soak with underrun count | reported |
| Release | L4 acoustic + §7 checklist signed off | manual gate |

Coverage targets: `tickwave` and `:core:io` **90 %** line coverage, enforced.
Elsewhere, coverage is reported but not gated — the engine and the parser are where a silent
failure is expensive, and everywhere else a coverage gate mostly produces tests that assert
nothing.
