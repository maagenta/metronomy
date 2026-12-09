# Test plan

A metronome has one feature that cannot be verified by looking at the screen: whether it is
actually in time. Most of this document is about making that provable.

---

## 1. Levels

| Level | Where | Speed | Covers |
|---|---|---|---|
| **L0** Pure logic | Host unit (C++, CTest); JVM unit for the visual render | ms | tick maths, the clicks a pattern plays, tempo trainer, timer, marks, file format; where the music is at a frame (`tickwave_sync`) and what the visual render makes of it (§2.5) |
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

The claim: **no cumulative drift, ever.** Tested directly rather than inferred, in
`tickwave/tests/TimingTest.cpp` ([ADR-0044](adr/0044-engine-plays-the-pattern-from-the-last-tempo-change.md)).

```kotlin
@Test fun `ticksToFrames is the exact fraction, rounded down`() {
    for (bpm in listOf(1, 2, 40, 60, 100, 120, 123.3, 137, 199, 300, 500, 900)) {
        for (rate in listOf(44_100, 48_000, 96_000, 192_000)) {
            for (beats in listOf(1, 3, 4, 5, 7, 16)) {
                for (clicks in listOf(1, 3, 4, 7, 16)) {
                    for (n in 0..beats * clicks) {
                        val tick = n * TICKS_PER_BEAT / clicks
                        val exact = BigFraction(tick.toLong() * rate * 60 * 1_000_000,
                                                TICKS_PER_BEAT.toLong() * microBpm(bpm))
                        assertThat(ticksToFrames(tick, microBpm(bpm), rate)).isEqualTo(exact.floor())
                    }
                }
            }
        }
    }
}
```

Reference run: 55 008 positions, every one the exact frame. The error against the exact time is
under one frame (21 µs at 48 kHz), because each click is worked out from the anchor in one step
(ENGINE.md §4.3), never by adding up the clicks before it.

```kotlin
@Test fun `a million bars at 137 bpm are exact`() {
    // ticksToFrames from the anchor, in 4/4 and in 7/8: the exact frame, rounded down
}

@Test fun `thirty minutes do not drift`() {
    // NF-1: at 1, 60, 300 and 900 BPM, every click of 30 minutes on its exact frame
}

@Test fun `after a tempo change the clicks count from the new anchor`() {
    // 2 000 beats on, still exact (ADR-0043)
}
```

One million bars at 137 BPM is about three weeks of continuous playback. The requirement
(`NF-1`) asks for 30 minutes, and the test plays them.

### 2.2 Overflow

`ticksToFrames` must not overflow at the extremes: a 16-beat bar of 16 cells, 192 kHz, 1 and
900 BPM, and runs of ten billion beats. At 192 kHz its largest step is 8.3 × 10¹⁸ against a
ceiling of 9.2 × 10¹⁸ (ENGINE.md §4.2): a test pins the extremes so a future "simplification" of
the arithmetic cannot silently overflow.

### 2.3 The clicks a pattern plays

Property-based (random inputs with a fixed seed, in C++) over arbitrary valid `Pattern`s, played
by the engine with a sound one frame long, so every click leaves one frame that is not zero:

- 300 random patterns, at tempos from 37.3 to 900 BPM, rendered in blocks of random sizes: every
  cell that sounds plays on its exact frame, at `b·T + s·T/k`, with all its sounds and nothing
  else, in order
- empty cells (silence) play nothing; a cell holding `k` sounds plays the `k` together
- the same pattern plays the same clicks: the block size does not change the output
- the standard and advanced editors write **identical** patterns
- the polyrhythm generator, with two voices (A and B) or three (A, B and C), puts each voice on evenly spaced cells, starting with the first;
  voices share a cell only where they coincide; a spec that does not fit is rejected
- for every beat with `k` cells, `k` divides `TICKS_PER_BEAT` (k from 1 to 16), so every cell sits on a whole tick

### 2.4 Other pure logic

| Area | Tests |
|---|---|
| Scheduled tempo step (engine, [ADR-0022](adr/0022-speed-trainer-split-app-engine.md)) | lands on the first click of its beat and writes its mark; a newer step replaces the pending one; `cancelTempoAt` clears it; a tempo change by hand on the same click wins and drops the step; survives a pause; `play()` and `stop()` clear it; the tempo % applies on top |
| Speed trainer (app, JVM, ADR-0022) | step sequence up / down / up-then-down; bounds respected; maximum off follows the Max BPM preference and keeps its typed value; **seconds trigger with bar shorter than 1 s**; seconds shorter than a beat step once per beat; switching between bars and seconds restores each unit's number; 1 BPM steps at 900 BPM; a tempo change by hand keeps the step's beat with the new tempo as its base; a rhythm change moves the step to a first beat; switched off, the tempo stays |
| Mute bars/beats ([ADR-0025](adr/0025-mute-one-seed-a-die-per-number.md), `tickwave/tests/MuteTest.cpp`) | regular cycle from bar 1, and again from the bar where it is switched on or N or M changes, playing its N bars first; a change of rhythm does not restart it; the same seed gives the same silent bars and beats; switching Random beats on changes no silenced bar, and the other way round; a change with no seed draws nothing again; a seed given while playing applies from the next bar or beat; with no seed, two runs draw different seeds and `getMuteSeed()` returns each, also after `stop()`, and nothing before the first `play()`; a preset started inside a run does not repeat the silences of the run's start; the share of silent bars and beats tends to the percentage; Increase over rises from 0 % and stops at it, and starts again from 0 % when the mode is switched on or its time changes while playing, but not when only the percentage changes; switching on applies at the next bar or beat, switching off or unticking the mode that silences what is sounding at the next click; `setMute()` rejects every out-of-range value and changes nothing; combined modes silence the union; a silent beat silences its subdivisions; count-in never muted; position, timer and scheduled tempo steps unaffected; the die allocates nothing |
| Timer | bars and seconds; 9999 bars and 99:59; 00:00 is not armed; expiry frame, with an `Ended` mark at it; pause exactly on a beat does not advance it; set while playing, it waits for the next `play()`; with a preset pending, that preset starts at the timer's frame for one in bars and at the end of the bar for one in seconds ([ADR-0020](adr/0020-live-mode-switches-presets-in-one-run.md)) |
| Played frames | zero until bar 1, count-in excluded; do not move while paused; each run starts from zero; same pace across tempo changes and speed trainer steps; exactly N s at the expiry frame of an N-second timer |
| Count-in | bars and beats, 1 and 99; accent on the first beat of each bar in bars, none in beats; the position stays below zero until bar 1, and the timer does not run; the mixer's faders do not reach its clicks, at 0 % or at 40 %, while the master volume and mute do (`tickwave/tests/MixTest.cpp`, PROPERTIES C7) |
| Marks | one at each change and only then: start, bar 1 after a count-in, tempo, rhythm, Mute bars/beats starting or stopping, pause, resume, another preset, end, by `stop()` or by the timer; and one, between two clicks, where a change that makes the next click sound later is taken, with `holdTick` on the next cell, however many such changes come before the click, none for a faster one, and the click's own mark after it, also when the change was withdrawn (PROPERTIES C20); `frame` and `tick` are those of the click rendered there; bars counted from `barTick` after a change of rhythm ([ADR-0017](adr/0017-rhythm-changes-at-next-click.md)); `playedFrames` as in the row above, and `runPlayedFrames` over the whole run; a reader racing the audio thread never sees half a mark, and settings set from another thread never sound half set; a full ring of 64 drops the oldest (`tickwave/tests/MarksTest.cpp`) |
| Presets inside one run ([ADR-0020](adr/0020-live-mode-switches-presets-in-one-run.md), `tickwave/tests/PresetTest.cpp`) | the switch frame for `EndOfBar` (the next downbeat; during a count-in, its end), `EndOfPreset` (a timer in bars or in seconds, and never without a timer) and `Now` (the next block); the new preset's first click takes the downbeat's place, with no gap and no double click; the mark and the count-in on a switch; `playedFrames` starts again and `runPlayedFrames` goes on, count-ins and pauses left out; a later `startPreset` replaces the pending one, and `stop()` drops it; a setter while a preset is pending changes what sounds and not the pending preset; the tempo % stays across a switch; `startPreset` while stopped is what `play()` starts, and while paused it waits, or with `Now` is put at its start, still paused; each preset rolls its own dice; an out-of-range value changes nothing; the example of the ADR; block-size independence; `render` and the calls made while it runs allocate nothing; `cancelPending()` (2026-11-25): after it the run ends at a timer in bars, and at the exact frame of a timer in seconds, or at the end of the bar if that timer had been reached with the preset waiting; it drops the whole slot, also a preset asked for with no block rendered since; with nothing pending the sound and the marks are the same as without the call; a preset that has already started stays; it holds while paused; while stopped the preset loaded for `play()` stays; a preset asked for again after it starts; the getters keep the values of the preset withdrawn; the run of live mode split by a pause (arm, withdraw, the engine stops at the timer, `startPreset(…, Now)` and `play()` start the next item) |
| Short-screen step ([ADR-0061](adr/0061-short-phone-screens-shrink-in-steps-down-to-44.md) item 7) | `chooseStep` against ADR-0061's table: each screen size tried there, with the counters and the animation off and on, gives the step written there; a screen 390 × 844 or larger keeps every size; the step does not change with the beats per bar, the pattern, the tab or playing; it is worked out again when the window or those Preferences change, and not otherwise |
| Tempo % | `90 % of 137` stays 123.3 in micro-BPM; round-trips; applies in every mode |
| Tap tempo | the average of the last 5 taps, the first tempo at the second tap; a new count after 2 s without a tap; a tap more than 25 % out of time set aside, and two that agree on a new tempo starting a new count; rounding and the tempo range; tap-to-start at the second tap (`TP-7`); while playing, a tap changes only the tempo, at the next click, and moves no click (`TP-8` was dropped) |
| My sounds ([ADR-0027](adr/0027-custom-sound-recorded-sounds-and-my-sounds.md), DATA-FORMAT §3.2) | a valid mono and a valid stereo file are added, the stereo one as one channel; a file that is not Ogg Vorbis, is cut inside its headers, is over 1 MB or decodes to more than 2 s is refused with its own reason and leaves no file and no entry; a name already taken gets " (2)"; no path is made from the file's name (a name with `../` is only shown); deleting a sound sends every role that used it to its default in one write, and Undo puts both back; an unknown or missing sound id loads as the role's default; the same fuzzer as `.metronomy` never makes adding throw anything but the declared error |
| `.metronomy` | round-trip every fixture; validation (the ranges of TICKWAVE-FILE §4 and the reactions of METRONOMY-FILE.md §6) exhaustively; **fuzz**: 10 000 mutated inputs must never throw anything but the declared `ImportException` |

### 2.5 The visual render

Not the engine: the part of the app that works out what is seen ([ENGINE.md §7](ENGINE.md)). The
position comes from `tickwave_sync`, tested on the host against tickwave's own render
([ADR-0045](adr/0045-tickwave-sync-says-where-the-music-is.md)): the first two rows. The rest is what
the app makes of a position: JVM unit tests with positions and marks written by hand, with no
engine, no audio and no screen. iOS and the web test the same rows in their own languages.

| Area | Tests |
|---|---|
| Position (`tickwave_sync`: `tickwave/tests/SyncTest.cpp` against the render, `SyncAloneTest.cpp` with marks written by hand and an exact 128-bit reference) | runs rendered by tickwave with a count-in in bars and in beats, changes of tempo and rhythm, pauses, presets, Mute bars/beats and timers: at the frame of every click, `positionAt` gives that click to within one frame, and exactly from the start of a run; between clicks the click before; the count-in's beats need no division of a negative number; 1 and 900 BPM; 1 and 16 beats; 16 cells; the arithmetic against an exact reference up to a billion beats from a mark, at 44.1 to 192 kHz; after a slower tempo, a much slower one, one in a count-in, fewer cells, a step down, a change withdrawn and a pause, no frame is on a cell that has not sounded (PROPERTIES C20) |
| Choosing the mark (`tickwave_sync`) | `markAt` gives the newest mark not after the frame heard, the newer of two on one frame, and none before the first mark; from the count-in's mark alone, as when the mark of bar 1 was missed, the same clicks after bar 1 |
| Counters | Bar and Beat from the position; the reset every N bars, and 0 for never; no reset in live mode; neither moves before bar 1 or under a `Paused` mark |
| Count-in | what is left, from the position's negative `bar` and its `beat`, with no division: 4, 3, 2, 1 in beats and 4.4, 4.3 … 1.1 in bars; Bar, Beat and the times do not move |
| Elapsed time | the position's `playedFrames`, which already holds the frames heard since the mark, shown as it is and never added to; frozen while paused; zero after stop; 59:59 → 1:00:00 |
| Live mode times | song time restarts at the bar boundary where the next item starts, and on a jump while stopped; setlist time adds up every item, survives item changes and pauses, ignores Keep after stop, resets on stop and on leaving live mode; count-ins and pauses excluded from both |
| Keep after stop | off: counters and elapsed time back to 1 and 00:00 on stop; on: final values held until the next play, then 1 and 00:00; an N-second timer leaves exactly N s, from the `Ended` mark; pause unaffected either way |
| Transport state | `IDLE`, `COUNT_IN`, `PLAYING` and `PAUSED` from `state` and the sign of the position; an `Ended` mark returns to `IDLE` |
| Latency offset | moves every one of the above by the same frames, and nothing in the audio |
| Flash and vibration | one for each click of a chosen sound, at the frame of that click; none for a muted beat, an empty cell, or a bar or beat silenced by Mute bars/beats (a `muted` mark) |

---

## 3. L1 — offline render

tickwave's tests call `render()` block after block, as fast as they can, into a growable buffer
(`renderAll` in `tickwave/tests/TestSupport.hpp`), so the real render loop runs deterministically
with no hardware. The app's `OfflineSink` does the same through the output's interface (ENGINE.md
§2).

```kotlin
@Test fun `onsets land within one sample of their exact frames at 137 bpm`() {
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
- **Sound assets**: every Metronome sound, which the built-in sound sets also use (ADR-0047),
  decoded with `decodeOgg` as the app does (ADR-0026), is mono, at 44.1 kHz, exactly as long as
  `tickwave/sounds/generate.py` made it, starts on its first sample with no leading silence, ends
  near zero and peaks within the agreed range — so a regenerated, re-encoded or cut file cannot
  shift the timing unnoticed. The test checks the
  decoded sound, not the file, because lossy coding can move what plays
- **Custom sound's built-in sounds** (ADR-0027): every one decodes with `decodeOgg`, is mono,
  lasts at most 2 seconds and starts with no leading silence, so a re-encoded file cannot shift the
  click
- **Pitch change** (`tickwave/tests/PitchShiftTest.cpp`, ADR-0030): `shiftPitch` gives back
  exactly as many frames as it took, at any pitch; the range is C1 to C7; a 440 Hz sine one and
  three octaves up comes out within 1 % of 880 and 3 520 Hz; going down it is less exact, because
  short blocks resolve low frequencies less finely: within 10 cents an octave down, and within
  70 cents three octaves down, at C1 (36 cents measured); a click three octaves up keeps its
  attack within 2 ms of where it was (0.38 ms measured); at 261.63 Hz the sound comes back
  untouched; a sound shorter than one block still works; nothing is NaN; a pitch outside C1–C7 or
  an empty sound throws. With a base of its own (ADR-0066), a sound comes back untouched at its base,
  the range is three octaves either side of that base, and a NaN base is out of range
- **Pitch detection** (`tickwave/tests/PitchDetectTest.cpp`, ADR-0066): a 196 Hz sine is found within
  2 cents with flatness below 0.01; the lowest of a 110 Hz tone and its octave is 110 Hz; white noise
  has flatness above 0.5; silence has no pitch; an empty sound throws. The shipped drums are checked
  against the render script's measurement by hand: within 1.5 cents for 44 of 45, 6.5 cents for Sticks
- **Custom sound's pitch and length** (ADR-0027, ADR-0029, ADR-0030): a sound at 261.63 Hz at the
  output's rate is used as decoded; at 523.25 Hz it is an octave higher and as long as recorded; a
  44.1 kHz file on a 48 kHz output is pitched at its own rate first, then converted; each sound is
  cut at its own length with a fade that ends at zero, so three different lengths give three
  different clicks; a length of 0, or one longer than the sound, leaves it whole
- **Preparing ahead** (ADR-0031): `setSound()` on one thread while `play()` runs on another never
  crashes or mixes two sounds (ThreadSanitizer); `play()` uses the last sound fully prepared; a
  second `setSound()` with only a new length does not pitch the sound again
- **Ogg decoding** (`tickwave/tests/OggDecoderTest.cpp`, on files made from a formula by
  `tests/data/make_fixtures.sh`): a mono click comes back at its own rate, with its length, on its
  first frame and with the same shape; stereo, non-Ogg bytes and a file cut inside its headers are
  rejected; with `Channels::MixDown` a stereo file comes back as the average of its two channels,
  and three channels are still rejected ([ADR-0028](adr/0028-sound-reaches-tickwave-decoded.md))
- **`setSound()` and the `SoundSet`** (ADR-0028): every invalid case (rate, null or empty sample,
  pitch outside its base's three octaves, a length neither 0 nor 5–2 000) throws and changes nothing, and `preview()`
  returns `false` for the same; the first frame of a resampled sound is the first frame of the
  recording; a 23 kHz sine in a 48 kHz file converted to 44.1 kHz comes out below −60 dB, because
  it would fold back; `play()` after `setSound()` allocates nothing; a `Metronome` with no
  `setSound()` plays the default set; two `SoundSet`s sharing one sample keep it alive while
  either is in use, and `render()` never releases one (ThreadSanitizer, allocation counter)
- **No NaN or Inf** anywhere in the output, under any config
- **Limiter**: master gain at 150 % does not produce samples outside ±1.0
- **Mono to stereo** (the output's duplication, ENGINE.md §6, tested on the host with the
  engine's output): both channels equal the mono signal at centre, one is silent when panned
  hard, and editor previews still sound when panned hard
- **Mute** removes exactly the intended events and nothing else
- **Parameter change at the next click** produces no discontinuity — assert no sample-to-sample
  jump above a threshold across the seam
- **One channel** ([ADR-0037](adr/0037-one-channel-sounds-prepared-in-lengths.md),
  `tickwave/tests/OneChannelTest.cpp`): with all three sounds in a cell and up to 16 clicks per
  beat at 900 BPM, no two clicks sound at once and none is dropped, also in a block of a second;
  each click plays, whole, the longest length that ends before the next click with a sound, and
  an `s` does not shorten the click before it; a click brought forward by a tempo change stops the
  one sounding with a 1.5 ms fade; the block size does not change the output; `render()`
  allocates nothing while clicks cut one another. `fitLength` keeps the attack as recorded, ends
  on 0 and cuts what is too short to squeeze; the lengths halve down to the shortest gap;
  `setSound()` while playing waits for the next `play()`, and an invalid sound keeps the one
  prepared
- **Prepared sound kept between launches** ([ADR-0038](adr/0038-prepared-sound-kept-between-launches.md)):
  `setSound(set, savePrepared())` returns `true` and renders the same output, sample for sample,
  as `setSound(set)`; a change to any sample, pitch, length or rate of `set` returns `false` and
  prepares again; empty, cut, damaged (one bit flipped), wrongly versioned or forged bytes return
  `false`, never throw or crash, and never allocate more than their size says (fuzzed with the
  `.metronomy` fuzzer, §2.4); a golden test fails if the prepared default set changes while
  `kPrepareVersion` does not. On the device: a missing or stale file is written again at launch,
  and the file is replaced when the sound changes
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
| Buffer profiles | all four profiles start, play and stop cleanly; on the reference device `getXRunCount()` stays 0 over 5 min at Minimum too |
| Android 8.0 | on API 26, where Oboe uses OpenSL ES, all four profiles, Minimum included, play and stop cleanly at the size the stream takes (no underrun count there, [ADR-0024](adr/0024-android-output-oboe-callback.md), [ADR-0048](adr/0048-no-dropout-warning-minimum-buffer-everywhere.md)) |
| Sample rates | 44.1 / 48 / 96 kHz devices all produce correct onsets |
| Service | playback survives backgrounding, screen off, and 10 min paused; at Stop the service leaves the foreground and the notification goes (ADR-0064) |
| Service | playback **stops** when the task is removed or the process is killed |
| Focus | ducking behaviour with and without `ignore_audio_focus` (`BG-5`); on, the default, Play leaves a music app playing and a phone call still pauses the metronome, on API 26 and current; whether a call in a calling app pauses it ([ADR-0065](adr/0065-open-headphone-buttons-on-screen-and-calls-in-calling-apps.md)) ([ADR-0064](adr/0064-play-over-music-normal-notification-live-activity.md)) |
| Notification | ±5 and stop work from the lock screen; with a music app playing, the notification sits under the music's player and each keeps its buttons; refused the permission (API 33+), the metronome plays with no notification; whether Android 14 lets it be swiped away while it plays and, swiped away, that it stays away until the next Play (ADR-0064) |
| Media buttons | headset play/pause with Metronomy on screen, wired and Bluetooth (ADR-0065), and the preference that disables it; in the background they play and pause the music, not the metronome (ADR-0064) |
| Pedals | arrow, d-pad, page-up/down, space/enter in live mode |
| Room | every migration from each released version, against a fixture DB |
| Import | an attachment opens the app and imports (METRONOMY-FILE.md §8) |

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
| Must pass | one foldable, opened | the centred column, at most 480 dp wide, on a window narrower than 600 dp, such as split screen (`BG-9`); the Metronome and Pattern tabs across the width, their controls in two rows, and nothing moving with Play (ADR-0062); every other screen across the width, a dialog at its phone size, 2 beat lights 292 dp apart and centred, no light under the full-screen button, and on its side the same layout, shrunk as a short screen but with 48 dp targets, at any beats per bar (ADR-0063); tablets use the web app, not this one (ADR-0042) |
| Smoke | emulator, API 26 and current | min and max SDK |
| Must pass (web) | one iPad with Safari, one Android tablet with Chrome, one 7" tablet (600 px, upright and on its side), one computer | whether the sound goes on in split screen, with another app in front, with the screen locked, in a hidden tab and a minimised window, with Web Audio alone and through the `<audio>` element (`BG-1`); the Media Session controls (`BG-2`, `BG-7`); [ADR-0049](adr/0049-background-playback-on-ios-and-the-web.md) |
| Must pass (iOS) | one current iPhone | whether a lock can be told apart from leaving the app (`BG-3`); that Now Playing is not given while the session mixes, and the Live Activity's buttons from the lock screen and the Dynamic Island while a music app plays, its updates as the tempo changes, and after 8 hours (`BG-2`, [ADR-0064](adr/0064-play-over-music-normal-notification-live-activity.md)); [ADR-0049](adr/0049-background-playback-on-ios-and-the-web.md) |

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
- [ ] Adding a sound that is not Ogg Vorbis, is broken, over 1 MB or over 2 s says which and adds nothing
- [ ] Deleting one of My sounds that a role uses: that role plays its default sound at the next start
- [ ] Deleting one of My sounds that a saved set uses: that role of the set plays its default sound, and Undo brings it back
- [ ] Deleting the set in use selects the default set; Undo selects it again
- [ ] Save as set, then a change in Custom: the saved set still sounds as it was saved
- [ ] Deleting a preset that is in two setlists takes it out of both, the other items close the gap, and Undo puts it back at the same positions
- [ ] A preset or setlist name that is taken, in another case too, cannot be saved; an imported one gets " (2)"

### Platform
- [ ] Editors close with the back gesture on current Android
- [ ] Split-screen works
- [ ] Sound stops if the app is killed by battery optimisation
- [ ] Pressing play as the app backgrounds does not crash
- [ ] Web: the sound goes on with the page hidden and with the screen locked, on a computer and on each tablet (`BG-1`)
- [ ] iOS: with a music app playing, the Live Activity shows the tempo on the lock screen and in the Dynamic Island, its buttons work there, and the headphones still play and pause the music (`BG-2`, ADR-0064)
- [ ] Android: with a music app playing, the notification's buttons work from the lock screen and the music keeps its player (`BG-2`, ADR-0064)

---

## 8. CI

| Stage | Runs | Gate |
|---|---|---|
| Every push | L0 + L1 + lint + the allocation test | must pass |
| Every push | `apps/shared/strings/generate.py --check`: Android's and iOS's string files match the shared strings ([ADR-0050](adr/0050-one-source-of-strings-for-the-three-apps.md)) | must pass |
| Every push | Compose screenshot tests | diffs reviewed |
| Every PR to main | L2 + L3 on an emulator | must pass |
| Nightly | L3 on physical devices; 1-hour soak with underrun count | reported |
| Release | L4 acoustic + §7 checklist signed off | manual gate |

Coverage targets: `tickwave` and `:core:io` **90 %** line coverage, enforced.
Elsewhere, coverage is reported but not gated — the engine and the parser are where a silent
failure is expensive, and everywhere else a coverage gate mostly produces tests that assert
nothing.
