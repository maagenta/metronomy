# Audio engine contract

The engine is a **C++20 library**, `tickwave/`, decided in [ADR-0016](adr/0016-cpp-audio-engine.md).
It supersedes [ADR-0001](adr/0001-pure-kotlin-audio-engine.md), which chose Kotlin. The engine has no
Android or UI dependency. [ADR-0002](adr/0002-sample-domain-scheduling.md) is the idea the whole thing rests on.

The engine makes sound and nothing else. What is seen while it plays — beat lights, counters, times,
what is left of a count-in — is worked out by the app's visual render from the frames that have
sounded ([ADR-0021](adr/0021-sound-only-engine.md)), from where `tickwave_sync`, a library beside
the engine, says the music is ([ADR-0045](adr/0045-tickwave-sync-says-where-the-music-is.md)). This document covers the three parts
and says which is which: the engine (§3 to §5, §8, §9), the output (§6, §10) and the visual render
(§7).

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
> **R2.** The render loop allocates nothing, locks nothing, and never blocks: it runs inside the
> output's callback ([ADR-0024](adr/0024-android-output-oboe-callback.md)).

---

## 2. Module layout

```
tickwave        C++20         the sound: scheduler, mixer, renderer, marks, pitch change    <-- host-testable, no Android
tickwave_ogg    C++20         reads and decodes Ogg Vorbis sounds — sets, Custom's, My sounds — at load, load() (ADR-0026, -0027, -0031); optional
tickwave_sync   C++20         where the music is at a frame, from the marks: markAt(), positionAt() (ADR-0045); optional, makes no sound
:core:model     Kotlin        app domain types (DOMAIN.md)
:core:audio     Android       the output: Oboe sink (native, ADR-0024), the frame being heard, focus, service plumbing
:core:data      Android       Room, DataStore
:app            Android       Compose UI, and in it the visual render (§7)
```

In the repository, `tickwave` is its own repository, in `tickwave/`; the Android modules are in
`apps/android/` (`:app` in `app/`, `:core:audio` in `core/audio/`, and so on), the iOS and web apps
in `apps/ios/` and `apps/web/`, and the C functions over tickwave, which the three apps call (Android through JNI), in
`apps/shared/tickwave-c/` ([ADR-0046](adr/0046-apps-folder-one-per-platform-shared-c-bridge-esbuild.md)).

`tickwave` has **no Android dependency**. It renders into a float buffer handed to it by
an `AudioSink`, the output, which calls it for every block the device needs. That is what lets the
entire timing model run in millisecond-fast host tests with no device and no hardware
(TESTING.md §2–3), and it is a large part of the value of keeping the engine free of the platform.

```cpp
// The output. It owns the device stream and its audio thread, and pulls every block from the
// engine: render() is called there, with mono frames, one float per frame. The sink turns them
// into the device's channels (§6).
class AudioSink {
public:
    virtual ~AudioSink() = default;
    virtual int getSampleRate() const = 0;
    // Starts calling met.render(dst, frames) for every block the device needs. False if the
    // stream cannot open.
    virtual bool start(Metronome& met) = 0;
    virtual void stop() = 0;
    // Best-effort mapping of a stream frame to a presentation time: which frame is being heard (§7).
    // False if unavailable.
    virtual bool getTimestamp(AudioTimestamp& out) const = 0;
    // For the tests only: the app does not watch it (§6). -1 if the backend cannot count them.
    virtual int getUnderrunCount() const = 0;
};
```

Two implementations, both the app's: the Android sink, `OboeSink` (production, §6,
[ADR-0024](adr/0024-android-output-oboe-callback.md)), and `OfflineSink`, which calls `render()`
block after block, as fast as it can, and keeps the buffer: for exporting a pattern as audio
(`SN-7`, §11) and for the app's own tests of the output. tickwave's tests need no sink: they call
`render()` the same way themselves (`tickwave/tests/TestSupport.hpp`).

### Three parts

```
        the app: tempo, pattern, play …
                    │
                    ▼
              ┌──────────┐   frames    ┌────────────┐
              │ tickwave ├────────────►│ the output ├──► speaker
              └────┬─────┘             └─────┬──────┘
                   │ marks: "from frame F    │ the frame
                   │  on, this sounds"       │ being heard
                   ▼                         ▼
              ┌────────────────────────────────────┐
              │         the visual render          ├──► screen, vibration
              └────────────────────────────────────┘
```

- **tickwave** decides at which frame each click sounds and writes it there. It also writes a
  **mark** each time what sounds changes: from this frame on, this tempo and this rhythm, at this
  position (§3).
- **The output**, in `:core:audio`, takes the frames to the speaker (§6) and is the only part that
  knows which frame is being heard. Everything Android around the sound is here too: the Oboe stream,
  audio focus, the service (§10).
- **The visual render**, in `:app`, draws what moves with the sound. It has no clock: it takes the
  frame being heard, asks `tickwave_sync` where the music is at that frame, from the marks, and
  works out from that position what is seen (§7).

One question places anything new: **does it change what sounds?** If it does, it is tickwave's. If
it says where the music is, or what sounds, at a frame, it is `tickwave_sync`'s, the library beside
tickwave ([ADR-0045](adr/0045-tickwave-sync-says-where-the-music-is.md)). If it is only how that is seen or felt, it is the visual
render's, and tickwave knows nothing of it ([ADR-0021](adr/0021-sound-only-engine.md)). One thing that changes what sounds is shared: the
speed trainer. The app plans its steps and tickwave places each one on its beat
([ADR-0022](adr/0022-speed-trainer-split-app-engine.md), §9).

| Changes what sounds: tickwave | Only seen or felt: the visual render |
|---|---|
| the clicks of a count-in | what is left of the count-in, on screen |
| the timer that ends the run | the stop-after countdown |
| the speed trainer's steps, on their beat, and Mute bars/beats | the BPM readout as it moves |
| the position of the music, which `tickwave_sync` gives at any frame | beat lights, the playhead, Bar and Beat, screen flash, vibration |
| the frames played | the elapsed time, and what Keep after stop holds |

---

## 3. Threads

| Thread | Owns | May allocate | May block |
|---|---|---|---|
| Main / UI | Compose state, user input, the engine's setters and `startPreset`, the visual render (§7) | yes | no (normal UI rules) |
| **Audio** | the render loop, reading the `Pattern` for the next click, voice slots, writing the marks | **never** | **never** |
| IO | sample decoding (`tickwave_ogg`, ADR-0026), Room, file import/export | yes | yes |

One audio thread: Oboe's callback thread, which exists while the stream is open (§6, §10). The app
does not create it and does not set its priority: the system raises it to audio priority, and on
many devices AAudio gives it real-time scheduling. Where it does not, the mitigation is buffer
depth (§6), not a rewrite — and buffer depth costs latency, never accuracy.

### UI → audio communication

The UI calls the engine's setters — `setTempo`, `setPattern`, `setMute` … — and `startPreset` for
a whole preset, and `cancelPending` to withdraw the one that waits
([ADR-0020](adr/0020-live-mode-switches-presets-in-one-run.md)). Each setter
changes one value in the control thread's copy of the whole configuration and publishes that copy
at once, so the snapshot of [ADR-0006](adr/0006-immutable-config-snapshots.md) is tickwave's own
and the app never builds one. It is a plain value with nothing on the heap (`Pattern` is
fixed-size), handed over in two slots and an atomic index; a pending preset is handed over the
same way, in a slot of its own. The audio thread reads both **once per block**:

```cpp
Settings s;
if (settingsBox.take(seenSettings, s)) apply(s);   // only the values whose number changed
PendingPreset p;
if (presetBox.take(seenPresets, p)) {
    if (p.cancel) hasPending = false;               // withdrawn: the one waiting never starts
    else pending = p;                               // one slot: it replaces the one waiting
}
```

No locks, no queues, no partial states, and nothing to free. If the control thread is filling the
slot the audio thread reads, the audio thread keeps what it had and takes the new copy at the next
block. Each value carries the number of the call that set it, so the audio thread applies only
what changed, and never a value set before the preset in force started. The sound does not travel
this way: `setSound()` prepares it off the audio thread and `play()` swaps it in
([ADR-0031](adr/0031-sound-loaded-and-prepared-ahead.md)) — **sounds are never loaded on the audio
thread.**

### Audio → UI communication: marks

tickwave says one thing about the sound it has written: **marks**
([ADR-0021](adr/0021-sound-only-engine.md)). A mark means *from this frame on, this is what
sounds*. The audio thread writes one each time that changes, at the frame where the change takes
effect: a run starts, bar 1 starts after a count-in, the tempo or the rhythm in force changes (§8),
a scheduled tempo step takes effect (§9),
Mute bars/beats starts or stops silencing (§9), a pause, a resume, another preset starts
(`startPreset`, [ADR-0020](adr/0020-live-mode-switches-presets-in-one-run.md)), the end of the run
— a stop, or the timer. And between two clicks, in the block where it takes a change that makes
the next click sound later than the tempo in force would reach it — a slower tempo or tempo %, a
step down, fewer cells — or, for a step, at the click before: that mark holds the position before
the click, which writes its own mark when it sounds
([PROPERTIES C20](../tickwave/docs/PROPERTIES.md)). One such mark between two clicks.

| Field | What it says |
|---|---|
| `frame` | The first frame the mark holds for. Frames are counted from `play()`, and every frame rendered counts, paused ones too: it is the count the output reports back as heard (§7). It is not `streamFrame`, which stands still while paused (§9) |
| `state` | `Playing`, `Paused` or `Ended`. The position moves only while `Playing` |
| `microBpm` | The tempo from that frame on |
| `pattern` | The rhythm from that frame on |
| `tick` | Where the music is at `frame`, in ticks from the first beat of bar 1. Negative during a count-in, which is nothing but the beats before bar 1 (§9) |
| `bar`, `barTick` | How bars are counted from there: bar `bar` (0 is bar 1) starts at tick `barTick`, and every later bar is as long as `pattern`. A change of rhythm moves them ([ADR-0017](adr/0017-rhythm-changes-at-next-click.md)) |
| `countInBar` | The beats from one accent of the count-in to the next; 0 when it has none (§9) |
| `playedFrames` | The frames played inside bars of the preset up to `frame`: no count-in, no pause (§9). They start again with each preset |
| `muted` | Whether Mute bars/beats silences the bar or beat that starts at `frame` (§9). Its random bars and beats are drawn inside the engine, so only the mark can say so |
| `preset` | 1 after `play()`, one more at each preset started inside the run (ADR-0020). A new number in the mark for the frame heard is the next item on screen; in the newest mark, it tells live mode that the item has started |
| `runPlayedFrames` | The frames played inside bars since `play()`, over every preset of the run: no count-in, no pause. Live mode's setlist time is made from it (§7) |
| `holdTick` | The position stays before this tick while the mark holds: the next cell of `pattern` after the last click, when a change taken since makes the next click sound later. `kNoHold` in every other mark. Counted like `tick` |

- **Self-contained.** The position in a mark is absolute, never a step from the mark before. A
  reader that misses one is wrong only until the next takes effect, and nothing accumulates.
- **No lock, no callback.** The marks live in a fixed ring of 64 (`kMaxMarks`). The audio thread
  writes into it and never waits; a reader on any thread copies it and reads again if a write
  crossed the copy. Nothing is allocated. When the ring is full, the new mark is written over the
  oldest: the audio thread neither waits for room nor drops the new one. 64 is several seconds of
  marks even at 900 BPM with a mark on every beat, far more than the depth of any buffer (§6). No
  callbacks from the audio thread into the UI (coroutines, Compose).
- **A ring, not the newest mark alone.** The frame being heard is behind the frame being rendered
  by the depth of the buffer (§6), so the mark that holds for it is often not the newest.
- **Nothing made for a screen.** No counter, no formatted time, no "what is left of the count-in",
  no state for a button. Those are worked out from the marks, in §7.
- **A preview writes none.** It is not a run (§8,
  [ADR-0023](adr/0023-previews-only-while-stopped.md)).

The other half comes from the output, not from tickwave: the frame being heard (§7).

---

## 4. The timing arithmetic

This section is normative. The numbers are verified by the tickwave tests
(`tickwave/tests/TimingTest.cpp`). The engine plays the `Pattern` itself and places every click
from the last tempo change ([ADR-0044](adr/0044-engine-plays-the-pattern-from-the-last-tempo-change.md)).

### 4.1 Constants and the position of a click

```cpp
constexpr int64_t kTicksPerBeat = 720'720;   // lcm(1..16); see DOMAIN.md §4
```

Cell `s` of the `k` cells of beat `b` is at tick `b × kTicksPerBeat + s × kTicksPerBeat / k`, a
whole number for every `k` from 1 to 16. The next click is the first cell after the last click
scheduled, read from the `Pattern`: at most one beat away, crossing into the next bar when the bar
ends. A silent cell is a click that plays nothing. Ticks count from the first beat of the preset,
the count-in included; the marks count them from bar 1 (§3).

### 4.2 Ticks to frames

```cpp
// The frames in `ticks` at a tempo, exact and rounded down:
// ticks × 60 × sampleRate × 10⁶ / (kTicksPerBeat × microBpm).
int64_t ticksToFrames(int64_t ticks, int64_t microBpm, int64_t sampleRate) {
    const int64_t P = 60 * sampleRate * 1'000'000;      // a beat is P / microBpm frames
    const int64_t whole = P / microBpm, part = P % microBpm;
    const int64_t beats = ticks / kTicksPerBeat, rest = ticks % kTicksPerBeat;
    const int64_t scaled = beats * part;
    return beats * whole + scaled / microBpm
         + ((scaled % microBpm) * kTicksPerBeat + rest * P) / (kTicksPerBeat * microBpm);
}
```

`ticks` is split into whole beats and the rest of a beat, so that no step overflows: each whole
beat is `whole` frames and `part / microBpm` of one, and the last line adds the fractions left and
the rest. The result is the exact fraction, rounded down.

**The ceiling is 192 kHz.** The largest step, `rest × P` plus what is left of the beats, is
8.3 × 10¹⁸ at 192 kHz, against a 64-bit ceiling of 9.2 × 10¹⁸; a `SoundSet` asks for 192 000 Hz at
most ([ADR-0028](adr/0028-sound-reaches-tickwave-decoded.md)). `beats × part` stays under the
ceiling for more than ten billion beats at any tempo: 21 years at 900 BPM. Verified by test.

### 4.3 The anchor

```
frame(click) = anchorFrame + ticksToFrames(click.tick − anchorTick, microBpm, sampleRate)
```

The anchor is the frame and tick where the tempo in force began: the start of a run or of a
preset, or the click where a tempo change applied
([ADR-0043](adr/0043-tempo-changes-at-next-click-from-last-click.md)). Every click is worked out
from the anchor in one step, never from the click before it and never bar by bar, so its error is
under one frame and does not build up, however long the run. A tempo change moves the anchor to a
frame, a whole number, so nothing builds up across changes either.

Example: at 137 BPM and 48 kHz a beat is 21 021.897… frames. Beat 1 000 000 lands on frame
21 021 897 810, the exact fraction rounded down, because it is worked out in one step and not by
adding up a million beats.

### 4.4 Frames to ticks

Where the sound is between two clicks (a pause, the end of a timer in seconds, a mark written
there) is the same conversion backwards, from the anchor and rounded down:

```
tick(frame) = anchorTick + ⌊(frame − anchorFrame) × 3003 × microBpm / (250 000 × sampleRate)⌋
```

reduced by `gcd(720 720, 60 000 000) = 240`, with the product worked out in 128 bits, and never past
the next click. This is the only place physical time becomes musical time inside the engine.

`tickwave_sync`, which follows the sound from the marks (§7,
[ADR-0045](adr/0045-tickwave-sync-says-where-the-music-is.md)), does not use this formula. It takes
the exact inverse of `ticksToFrames` (§4.2): the last tick whose frame, worked out as the engine
works it out, is not after the frame asked for, so a click counts as sounded from its own frame on.
The formula above can fall one frame short of that. At 120 BPM and 48 kHz a frame is 30.03 ticks,
and the second of seven cells, at tick 102 960, sounds at frame 3 428: there the formula gives tick
102 942, before the cell, and the inverse 102 972, past it. Its product is worked out in 128 bits
too.

---

## 5. The render loop

The engine has no loop and no thread of its own. The output's audio thread calls `render()` each
time the device needs the next block (§6, [ADR-0024](adr/0024-android-output-oboe-callback.md)),
with a buffer the output reserved once and a number of frames the output chooses, which can change
from call to call:

```cpp
// Called by the output, on its audio thread, for every block. Never waits (R2).
void render(float* buf, int frames) {
    Settings s;
    if (settingsBox.take(seenSettings, s)) apply(s);   // §3; a new pattern or tempo waits for the next click
    renderBlock(buf, frames);
}

void renderBlock(float* buf, int frames) {
    std::fill(buf, buf + frames, 0.0f);
    val blockStart = streamFrame
    val blockEnd = blockStart + frames

    // 1. start the clicks that fall inside this block; each stops the one before it
    while (nextClickFrame >= blockStart && nextClickFrame < blockEnd) {
        startVoice(nextClick, int(nextClickFrame - blockStart));   // offset inside the block
        nextClick = nextClickAfter(nextClick)    // the Pattern's next cell, into the next bar if needed (§4)
    }
    // 2. render the click sounding, and any still fading out where a click cut it
    for (int i = 0; i < MAX_VOICES; ++i) if (slotActive[i]) renderVoice(i, buf);
    // 3. master gain, soft limiter
    finish(buf);

    streamFrame = blockEnd;
}
```

The engine writes **one channel**: one float per frame. Turning it into the device's channels is
the output's job (§6).

A preview (`preview`, §8) is one more click through this same loop, so the master gain, the mixer
and the limiter apply to it ([ADR-0023](adr/0023-previews-only-while-stopped.md)).

A change that takes effect inside the block — a tempo, a rhythm, a pause, the end of the run —
also writes its mark (§3): one copy into the fixed ring, with no allocation and no lock.

### Allocation rules on the audio thread

Forbidden: heap allocation (`new`, `malloc`, growing `std::vector`, `std::string`,
`std::function`), locks (`std::mutex`, or anything that waits), exceptions, logging, lazy sample
loading, and any object created on the audio thread.

Required: pre-sized primitive arrays, indexed `for` loops, parallel arrays for voice slots.

The loop reads the `Pattern` itself: a fixed array of cells, a plain value copied whole with the
settings (§3), so finding the next click touches no object and allocates nothing. There is no
compiled schedule ([ADR-0044](adr/0044-engine-plays-the-pattern-from-the-last-tempo-change.md)).

### One channel

One click sounds at a time ([ADR-0037](adr/0037-one-channel-sounds-prepared-in-lengths.md)). A
click plays its sounds together, so a cell `abc` still sums three, and a new click stops the one
sounding. Each sound is prepared in several lengths, and each click plays the longest that ends
before the next click with a sound, so normally there is nothing left to stop. What tickwave
cannot know when the click starts — a tempo or a pattern set later, a preset started now — can
bring the next click sooner: then the one sounding fades out over 1.5 ms from there. There is no
voice stealing. `MAX_VOICES` is 4 (`Metronome::kMaxVoices`): the click sounding and those still
fading out.

One kind of voice, the **sample voice**: a float array holding one of the three sounds of the
run, in one of its lengths. Once decoded it is a plain float array, so the file format adds no
latency and costs nothing while playing. Played as is: nothing changes its pitch or its length
on the audio thread. The sound comes from one of two places:

- **A built-in sound set** (`SN-1`). Each is one of Custom sound's Metronome sounds at three
  pitches: the accent a fifth up (E6), the beat as it is (A5, its base), the subdivision a fourth down (E5)
  ([ADR-0047](adr/0047-built-in-sets-are-the-metronome-sounds-at-three-pitches.md), [ADR-0068](adr/0068-metronome-sounds-at-a5-woodblock-default.md)). It has no files of its own: its sound is decoded
  once, at load, by `tickwave_ogg` (stb_vorbis, [ADR-0026](adr/0026-sound-sets-ogg-vorbis.md)), and
  prepared as Custom sound is, below; any other rate is converted once, by `setSound()`
  ([ADR-0028](adr/0028-sound-reaches-tickwave-decoded.md)).
- **Custom sound** (`SN-2`, [ADR-0027](adr/0027-custom-sound-recorded-sounds-and-my-sounds.md)): for
  each role, a recorded sound — built in, or one of the user's own (`SN-9`) — decoded at load the
  same way. Each sound has its own base, the pitch it was recorded at (ADR-0066): a drum's measured,
  the Metronome's A5, an import's detected (`detectPitch`). Each sound is prepared once, in three
  steps: its pitch is changed with `shiftPitch(sound, hz, base)` (Signalsmith Stretch, 30 ms blocks),
  which keeps its length, unless it is at its base; it is converted to the device's rate; and it is
  cut at its own length, with a short fade, unless that length is uncut
  ([ADR-0029](adr/0029-custom-sound-length-per-role-to-uncut.md),
  [ADR-0030](adr/0030-pitch-keeps-length-signalsmith-stretch.md)). By default every role is at its
  base and uncut, so nothing is processed. The synthesised tone Custom used before ADR-0027 is gone.

**Its lengths.** `setSound()` then makes each sound in shorter versions, each half as long as
the one before, down to the shortest gap between two clicks: 900 BPM with 16 clicks per beat,
4.2 ms. Each keeps its first 12 ms as they are and squeezes the rest in time with Signalsmith
Stretch, at the same pitch; under 32 ms it is cut instead; it ends with a fade. The Woodblock, 180 ms,
plays whole at 120 BPM, its 90 ms version at 400 BPM and its 45 ms one at 900 BPM. The versions
are in RAM, at most twice the whole sound together
([ADR-0037](adr/0037-one-channel-sounds-prepared-in-lengths.md)).

tickwave keeps nothing between launches of the app; the app keeps the sound it prepared, as
bytes `savePrepared()` gives it, in its cache, and hands them back at launch to
`setSound(set, saved)`, which uses them if they were made from the same sound and prepares again
if not ([ADR-0038](adr/0038-prepared-sound-kept-between-launches.md)). The app reads each sound with `load()` and
gives the three to `setSound()` as a `SoundSet` — each with its pitch, gain and length, plus the
output's rate — at launch and as soon as one changes, on the IO thread. `setSound()` changes the
pitch, converts the rate and cuts, reusing what did not change; it runs on any thread but the
audio one, also while `play()` is called, and `play()` only swaps in the last sound fully
prepared, so the first click is not delayed and the render loop reads plain float arrays and frees
nothing ([ADR-0028](adr/0028-sound-reaches-tickwave-decoded.md),
[ADR-0031](adr/0031-sound-loaded-and-prepared-ahead.md)). Until the app calls it, a `Metronome`
plays a default set synthesised in code, so the host tests need no files.

### Cost

One click of up to three sounds × 48 000 frames/s ≈ 0.15 M multiply-adds per second, in one
channel — well under 0.1 % of one modern phone core. Making the lengths costs a few
milliseconds per sound, in `setSound()`, never while playing. The DSP budget is a non-issue; this is why the
language was never the constraint.

---

## 6. Android output: `OboeSink`

> The C++ engine does not own the output. `OboeSink` is the Android implementation of
> `AudioSink`, in the native part of `:core:audio`, built with the NDK against tickwave and Oboe
> ([ADR-0024](adr/0024-android-output-oboe-callback.md)). Oboe uses AAudio from Android 8.1
> (API 27) and OpenSL ES below it. tickwave itself depends on neither (ADR-0005).

```cpp
oboe::AudioStreamBuilder builder;
builder.setDirection(oboe::Direction::Output)
    ->setPerformanceMode(oboe::PerformanceMode::LowLatency)
    ->setSharingMode(oboe::SharingMode::Exclusive)   // AAudio falls back to shared if refused
    ->setFormat(oboe::AudioFormat::Float)
    ->setChannelCount(oboe::ChannelCount::Stereo)
    ->setUsage(oboe::Usage::Media)
    ->setContentType(oboe::ContentType::Music)
    ->setDataCallback(this)                         // onAudioReady, below
    ->setErrorCallback(this);                       // a disconnected stream (§10)
    // No sample rate: the stream opens at the device's native rate. A stream reopened
    // mid-run asks for the run's rate instead (§10).
    // No frames per callback: Oboe calls once per burst, the lowest latency.
builder.openStream(stream);
stream->setBufferSizeInFrames(bursts * stream->getFramesPerBurst());   // the profile, below
```

The rate the stream opened at, `stream->getSampleRate()`, is the one the app gives tickwave in
`SoundSet::sampleRate`, with `setSound()`, before `play()`
([ADR-0028](adr/0028-sound-reaches-tickwave-decoded.md)). If the next stream opens at another rate,
the app calls `setSound()` again, and the sound is prepared for it.

Nothing waits: Oboe calls `onAudioReady` on its audio thread each time the device needs the next
block, which paces the engine.

### The callback: mono to stereo, and panning

The engine hands over one channel (§5). The stream is stereo, so the callback duplicates each
sample into both channels and applies the pan preference there (`SN-6`):

```cpp
oboe::DataCallbackResult OboeSink::onAudioReady(oboe::AudioStream*, void* data, int32_t frames) {
    met.render(mono, frames);                       // tickwave, R2: never waits
    auto* out = static_cast<float*>(data);
    // gainLeft, gainRight: 1 and 1 centred; 1 and 0 left; 0 and 1 right
    for (int32_t i = 0; i < frames; ++i) {
        out[2 * i]     = mono[i] * gainLeft;
        out[2 * i + 1] = mono[i] * gainRight;
    }
    return oboe::DataCallbackResult::Continue;
}
```

`mono` is reserved once, as long as the stream's buffer capacity, since the number of frames per
call can vary. A change of pan applies at the next block. Previews are clicks that tickwave renders
(`preview`, [ADR-0023](adr/0023-previews-only-while-stopped.md)), so they go through the same
callback and are panned too (PREFERENCES *Panning*).

### Buffer sizing

The stream reports the device burst, `getFramesPerBurst()` (commonly 96–256 frames). Then:

| Preference | Buffer | Typical latency | For |
|---|---|---|---|
| Minimum | 2 bursts | ~8–12 ms | capable devices; can cut out on others |
| Low latency | 4 bursts | ~15–20 ms | capable devices |
| **Balanced (default)** | 8 bursts | ~30–40 ms | everything |
| Stable | 16 bursts | ~60–80 ms | devices that glitch |

The profile sets the buffer size when the stream opens; Oboe still calls once per burst, and the
stream takes the size it can (`setBufferSizeInFrames` returns the size it set). Minimum is
offered on every device, Android 8.0 (OpenSL ES) included; it can drop out on slow devices, and
its dialog says so ([ADR-0024](adr/0024-android-output-oboe-callback.md), [ADR-0048](adr/0048-no-dropout-warning-minimum-buffer-everywhere.md)).

> **Latency is not accuracy.** The buffer delays when the first click is *heard* after Play is
> pressed. It has no effect whatsoever on the spacing between clicks. A user on Bluetooth
> headphones will hear a 150–250 ms offset and a perfectly steady pulse. Say this in the UI
> rather than chasing it in the engine.

Opening at the device's native sample rate avoids the system resampler, which is the single
biggest latency win available and costs nothing. Exclusive mode can also take AAudio's MMAP path,
straight to the hardware, where the device has it.

### Underruns

The app does not watch for them, on any platform, and never suggests a larger buffer: the buffer
changes only when the user changes Audio buffer ([ADR-0048](adr/0048-no-dropout-warning-minimum-buffer-everywhere.md)). Only the tests count
them, with `getUnderrunCount()`, which reads `stream->getXRunCount()` where
`isXRunCountSupported()` says the backend counts them (AAudio does; OpenSL ES, on Android 8.0,
does not) (TESTING §4, §8).

---

## 7. The visual render

What is seen and felt while the metronome plays — beat lights, the pendulum, the playhead, screen
flash, the counters, the times, what is left of a count-in, vibration — is not the engine's work
([ADR-0021](adr/0021-sound-only-engine.md)). The **visual render**, in `:app`, works it out. It
has no clock of its own: animation on its own timer would drift against the audio and look wrong
at exactly the moments people are watching it.

Each time the screen draws, it needs two things.

**The frame being heard**, from the output. The stream's `getTimestamp(CLOCK_MONOTONIC)` yields
a `(position, timestamp)` pair — the frame that was actually presented, and when, in nanoseconds
of the same monotonic clock Compose's frame times use. Inside a Compose `withFrameNanos` callback:

```
presentedFrame ≈ ts.position + (frameTimeNanos - ts.timestamp) * sampleRate / 1e9
```

counted from the first frame of the run, like the marks. A timestamp is not always available
(early after start, some devices). Fall back to the frames rendered so far minus the buffer size,
and re-acquire.

**Where the music is at that frame**, from `tickwave_sync`, the library beside tickwave that
follows the sound ([ADR-0045](adr/0045-tickwave-sync-says-where-the-music-is.md)). `markAt` finds the mark that holds for the
frame, the newest one whose `frame` is not after it (§3), and `positionAt` works out the position
from it: the last tick whose frame has been reached, the exact inverse of `ticksToFrames` (§4.4), in
64-bit integers with the product in 128 bits:

```cpp
const tickwave::Mark* mark = tickwave::markAt(marks, count, presentedFrame);
tickwave::Position pos = tickwave::positionAt(*mark, presentedFrame, sampleRate);
// pos.bar, pos.beat, pos.cell, pos.tick, pos.cellTick, pos.sounds, pos.muted, pos.playedFrames …
```

The position moves only while the mark is `Playing`; otherwise it stays where the mark put it. It
matches the clicks tickwave played to within one frame. When a change moves the next click later,
the mark that holds the position (`holdTick`, §3) keeps it before that click, so nothing on screen
moves on, lights, flashes or vibrates before the click sounds. The visual render makes no conversion of
its own: on Android and iOS it calls `tickwave_sync` through the C functions over tickwave, Android's
JNI passing its values to them, and on the web as a WebAssembly module of its own on the page.

Everything on screen is a function of that position:

| What is shown | Worked out from |
|---|---|
| The current beat, the pendulum, the mini-grid's playhead (`VI-1`, `VI-2`) | `beat` and `cell`, and `tick` for what moves between clicks |
| Screen flash (`VI-4`) and vibration (`SN-8`) | a new `cellTick` whose `sounds` include a chosen sound; none while `muted` |
| Bar and Beat (`TM-8`) | `bar` and `beat`. The bar counter's reset is applied here, not in tickwave |
| What is left of a count-in (`TM-5`) | `bar` and `beat` while `tick` is negative: `-bar` is the bars still to go, −1 being the last before bar 1, and the mark's `countInBar` less `beat` the beats left in that bar. A count-in in beats is a bar of one beat each, so `-bar` alone. Nothing negative is left to divide |
| The elapsed time (`TM-4`) | `playedFrames`, which already counts the frames heard since the mark |
| Live mode's song and setlist times (`TM-7`) | The song time as the elapsed time: `playedFrames` starts again with each item. The setlist time the same way from `runPlayedFrames`, which adds up every item of the run ([ADR-0020](adr/0020-live-mode-switches-presets-in-one-run.md)). A stop ends the run, so what the setlist time keeps across a Stop is live mode's, taken from the `Ended` mark |
| The current item in live mode | `preset`: the item changes on screen when the frame heard reaches a mark with a new number |
| The stop-after countdown (`TM-3`) | the timer that was set, less the bars or the frames played so far |
| The BPM readout while the speed trainer moves it | `microBpm` |
| The transport state ([UI-SPEC §3](UI/UI-SPEC.md)) | `state`. `COUNT_IN` is `Playing` with a negative `tick`; an `Ended` mark is the way back to `IDLE` when the timer runs out |

The result is animation locked to what the speaker is doing, including the hardware output
latency, for free. If the audio stalls, the frame being heard stops advancing and everything on
screen waits with it.

Rendering: beat lights, the pendulum and the advanced mini-grid's playhead are drawn in a
`Canvas` / `drawBehind` reading a
single `MutableFloatState`, so a frame costs a draw pass and not a recomposition. The elapsed time
is shown in whole seconds and recomposes only when the second changes.

**After a stop.** When `keep_counters_after_stop` holds the counters and the elapsed time
(`TM-9`), the values kept are those of the `Ended` mark — the position and the played frames at
the frame where the run ended — not those of the last frame drawn. An expired timer leaves its
exact duration on screen.

**Reacting is not showing.** Whatever must react to a change in order to feed the sound — live
mode arming the item after the one that has just started, which a new `preset` in the newest mark
tells it (ADR-0020) — reads the newest mark, without waiting for its frame to be heard. Whatever is
seen or felt reads the mark for the frame being heard.

**Vibration** (`SN-8`) is not drawn, but it is placed the same way, from the frames heard, and by
the service, so that it goes on with the screen off.

The manual latency offset (`EN-5`), converted to frames, is subtracted from `presentedFrame` for
all of them, so a positive offset shows each beat later. It moves the visuals only; audio is never
shifted. The value used is the one for the active output — speaker, wired or Bluetooth
([PREFERENCES.md](PREFERENCES.md#latency-offset)).

---

## 8. Semantics of a parameter change

| Change | Takes effect | Why |
|---|---|---|
| Tempo, tempo % | next click, at the new distance from the last click that sounded, and never earlier than now ([ADR-0043](adr/0043-tempo-changes-at-next-click-from-last-click.md)) | A tempo nudge mid-bar must not stutter; tempo and rhythm follow one rule |
| Scheduled tempo step (`setTempoAt`) | at the first click of its beat (§9) | The speed trainer's steps land on the beat the app chose ([ADR-0022](adr/0022-speed-trainer-split-app-engine.md)) |
| Volume, mixer | next block (~10 ms) | Inaudible |
| Sound set, custom sound | next start ([ADR-0018](adr/0018-sound-changes-at-next-start.md)) | A run keeps one sound; a change while playing needs a stop and a start |
| Accent / mute of a beat | next click ([ADR-0017](adr/0017-rhythm-changes-at-next-click.md)) | Each click sounds with one version of the rhythm |
| `beatsPerBar`, `clicksPerBeat`, pattern | next click ([ADR-0017](adr/0017-rhythm-changes-at-next-click.md)) | Immediate, like tempo; bars count from the bar that is sounding |
| Mute bars/beats: switched on, or a value changed (percentage, Increase over, N, M, seed) | next bar for Regular and Random bars, next beat for Random beats; a change to Regular bars restarts its cycle there (§9) | A bar or beat sounds, or is silent, as a whole ([ADR-0025](adr/0025-mute-one-seed-a-die-per-number.md)) |
| Mute bars/beats: switched off, or the mode that silences what is sounding unticked | next click (§9) | Silence that outlasts the switch sounds broken: a bar lasts 6 s at 40 BPM in 4/4 (ADR-0025) |
| Count-in, timer | next start of a preset: the next `play()`, or a preset's own count-in and timer with `startPreset` ([ADR-0020](adr/0020-live-mode-switches-presets-in-one-run.md)) | A count-in only sounds at a start, and the timer counts from bar 1 |
| Another preset (`startPreset`) | at its `At`: the first frame of the next bar (during a count-in, its end), the end of the timer of the preset that is sounding, or the next block; while stopped, at the next `play()` (ADR-0020) | Its first click takes the place of the next downbeat: no gap, no double click. The tempo % and the sound stay |
| Withdraw the pending preset (`cancelPending`) | the next block; a preset that has already started stays (ADR-0020) | It only takes back what has not happened: the switch is made at its own frame, and the app learns that it was made from the mark |
| Play, pause, resume, stop | immediately | — |
| Preview (`preview`) | immediately, and only while stopped ([ADR-0023](adr/0023-previews-only-while-stopped.md)) | It is heard to adjust a sound, so it never sounds over a run |

The mode never reaches the engine: it gets the pattern only
([ADR-0004](adr/0004-unified-bar-schedule.md)). On the main screen, switching between the
Metronome and Pattern tabs stops playback (ADR-0023).

**Preview.** `preview(sound, type)` plays one sound of `sound` once, now. It does not change the
sound of the next run, which only `setSound()` does (ADR-0018). A new preview cuts the one
sounding, with no fade; `play()` cuts it too. While playing or paused it returns `false` and does
nothing. `previewSet(sound)` follows the same rules and plays the accent, beat and subdivision of
`sound` in a row, 250 ms apart, for a tap on a sound set; a new preview or `play()` cuts what is
left. `isPreviewing()` is true while a preview click still has samples to write, up to the end of
the last of the three.

`preview()` swaps the sound itself, on the control thread, with two atomic flags: *swapping*, which
it sets, and *mixing*, which `render()` sets for the length of each block. It waits while *mixing*
is set, one block at most, then frees the old sound and puts the new one in place. While
*swapping* is set, `render()` leaves the preview sound alone. `render()` never waits, allocates or
frees (ADR-0023).

Tempo change: the next click comes at the distance of the new tempo from the last click that
sounded, or at once if that moment has gone by; the clicks after it follow the new tempo. At 60 BPM,
a change to 120 BPM half a second after a click sounds the next click at once
([ADR-0043](adr/0043-tempo-changes-at-next-click-from-last-click.md)). The beat is not restarted,
and the bars go on as they were counted.

Changing clicks per beat while playing must never leave the metronome stuck. The next click is always computed from the last click that sounded, under the new rhythm, so no change can point at a position that does not exist ([ADR-0017](adr/0017-rhythm-changes-at-next-click.md)).

A change of tempo or rhythm writes a mark at the frame where it takes effect (§3). That is how the
visual render keeps its place across the change (§7). One that makes the next click sound later
also writes one where it is taken, which holds the position until that click (§3).

---

## 9. Count-in, timer, tempo trainer

All of them are driven from the **beat boundary callback inside the engine**, never from a
wall clock.

- **Count-in** — N bars or N beats before bar 1. In bars, the first beat of each bar clicks with
  the accent sound and the rest with the beat sound; in beats, all click with the beat sound.
  The timer does not run during it. The position counts up to bar 1 from below zero (§3), which
  is how the visual render knows that Bar, Beat and the times do not move yet (§7). The mixer's
  faders do not apply to its clicks, only the master volume and mute, so a fader at 0 % never
  takes the count-in away ([PROPERTIES C7](../tickwave/docs/PROPERTIES.md)).
- **Timer** — a target in bars or in seconds, counted from bar 1. In bars it is reached at the
  first frame of the bar after the last, the bars counted as in the marks (§3); in seconds, when
  the played frames (below) reach it, at that exact frame, even in the middle of a bar. Playback
  stops there and an `Ended` mark is written at that frame (§3), unless a preset is pending
  (`startPreset`, [ADR-0020](adr/0020-live-mode-switches-presets-in-one-run.md)): then that preset
  starts at the end of the bar where the timer is reached, which for a timer in bars is that same
  frame. `cancelPending` takes that preset back, and the timer then ends the run as if none had
  been asked for; a timer in seconds that was already reached with the preset waiting ends the
  run at the end of that bar, since its own frame has gone. Pausing exactly on a beat must not
  advance it: the timer is evaluated from frames, not from beat events.
- **Played frames** (`TM-4`) — the frames played since the first frame of bar 1. `streamFrame`
  does not advance while paused (the timer depends on that too), so the count-in and pauses are
  left out by construction, and each run starts from zero. They count frames, not beats, so tempo
  changes do not affect their pace. Every mark carries the count (§3). The elapsed time on screen
  is made from it by the visual render, and so are the values that Keep after stop holds (§7): the
  engine counts frames and shows nothing. They start again with each preset started inside the
  run; the run's own count goes on in `runPlayedFrames`, from which live mode makes its setlist
  time (`TM-7`, ADR-0020), with nothing to add up start by start.
- **Scheduled tempo step** (`setTempoAt`) — the engine's part of the speed trainer
  ([ADR-0022](adr/0022-speed-trainer-split-app-engine.md)): a base tempo that starts at the first
  click of a given beat, counted from bar 1 as in the marks (§3). It is checked at **every beat**,
  so a step lands on its beat however late the app's thread wakes.
  - There is only one pending step: a newer one replaces it, and `cancelTempoAt()` clears it.
  - It changes the base tempo, as a tempo change does: the tempo % still applies on top (§8).
  - A step is a change of tempo like any other: it writes its mark (§3).
  - A tempo change by hand does not clear it. If both land on the same click, the user's wins and
    the step is dropped.
  - It survives a pause, since the beat does not move. `play()` and `stop()` clear it.

  The speed trainer itself — maximum, step, every N bars or N seconds, up, down or up-then-down,
  what happens when it is switched off or the tempo is changed by hand — is the app's. The app
  starts from the current tempo, keeps one step scheduled ahead and works out each beat, the
  seconds trigger included: with per-beat steps it stays correct when a bar is shorter than one
  second, and it never steps more often than once per beat (ADR-0022).

- **Mute bars/beats** — decides whether a bar or beat sounds, as it begins
  ([ADR-0025](adr/0025-mute-one-seed-a-die-per-number.md)). A click is silent if any of the three
  modes mutes it, and a silent beat takes its subdivisions with it.
  - **Regular bars** plays N bars and mutes M, over and over. Its cycle starts at bar 1, and again
    at the bar where a change applies when it is switched on or N or M changes, playing its N bars
    first. A change of rhythm does not restart it.
  - **Random bars and Random beats** roll a die when each bar or beat begins. Bars and beats are
    numbered from bar 1, the count-in left out; beats one after another, whatever their bar. The
    die is a hash of the seed, the mode (bars or beats), the preset (the mark's `preset`: 1 after
    `play()`, one more at each preset started inside the run, ADR-0020, so that one does not
    repeat the run's start) and the number: 0 to 9999, the same every time for the same four. The bar or beat is silent when the roll is below the chance in
    force, in hundredths of a percent: the set percentage, or, with Increase over, a straight rise
    to it from 0 % over that much played time, measured in played frames (above) from where the
    rise starts: bar 1, or the bar or beat where the mode is switched on or its Increase over time
    changes. A change of the percentage alone keeps the rise where it was, towards the new
    percentage. The two dice are
    independent, so one mode never changes what the other silences. The die keeps no state and
    allocates nothing (R2).
  - **The seed** comes in the mute settings (`MuteSpec::seed`). When none is given, the engine draws
    one at each `play()`, on the control thread (`std::random_device`, mixed with the clock). A
    change of settings with no seed keeps the run's seed, so moving a slider never draws again.
    `getMuteSeed()` returns the seed in use, also after `stop()`, so a run can be repeated.
  - **Changes while playing**: switching on, or changing a value, applies at the next bar or beat;
    switching off, or unticking the mode that silences what is sounding, at the next click (§8).

  Only the sound stops: the position, the timer and the scheduled tempo steps carry on, so the beat
  lights and the counters carry on too (§7). Screen flash and vibration stop with the sound: the mark
  says what is silent (`muted`, §3). The count-in is never muted.

The speed trainer and Mute bars/beats together are the **tempo trainer**. Mute bars/beats is the
engine's whole; the speed trainer is planned by the app and placed on the beat by the engine. The
tempo trainer does not apply in live mode
([ADR-0020](adr/0020-live-mode-switches-presets-in-one-run.md)): the app sends Mute bars/beats off
there and plans no steps.

---

## 10. Lifecycle

The engine is owned by a foreground `Service` so that playback survives the UI
(`BG-1`, [ADR-0008](adr/0008-foreground-service-playback.md)). Everything in this section is the
service's and the output's, in `:core:audio`. tickwave knows nothing of Android: it is told to
play, pause, resume and stop.

```
stopped --play--> [count-in] --> playing <--pause/resume--> paused --stop--> stopped
```

- Play always starts a run from the beginning, also from paused. Pause keeps the position
  (`streamFrame` stands still, §9); resume goes on from it, with no count-in.
- Audio focus is requested on start and **abandoned on stop**, unless the
  ignore-audio-focus preference is set (`BG-5`). It is set by default, so by default focus is
  not requested and the metronome plays over the music; a call still pauses it, heard from the
  audio mode or the call state ([ADR-0064](adr/0064-play-over-music-normal-notification-live-activity.md)).
- The service has no `MediaSession`: its notification is a normal one, with the app's own
  buttons (ADR-0064).
- A setlist plays as one run: its items change inside it, without a stop
  ([ADR-0020](adr/0020-live-mode-switches-presets-in-one-run.md)). While paused the service stays
  foregrounded so it is not reaped; at Stop it leaves the foreground and its notification goes,
  and the next Play starts both again (ADR-0064).
- `onTaskRemoved` / process death must stop the stream — a metronome still clicking after the
  app is swept away is the worst possible bug.
- Close the Oboe stream on stop; do not hold an exclusive low-latency stream open while idle.
- A preview while stopped ([ADR-0023](adr/0023-previews-only-while-stopped.md)) opens the stream,
  whose callback calls `render()` while `isPreviewing()` is true. Whether it is closed after each
  preview or kept open while a sound screen is showing, so the first click is not delayed, is the
  output's choice.
- A change of device (headphones unplugged, a Bluetooth device connected) disconnects the stream:
  AAudio does not reroute it. Oboe reports it through the error callback, and the output opens a
  new stream and the run goes on, without a stop. The new stream asks for the run's sample rate,
  and Oboe converts if the new device runs at another (`setSampleRateConversionQuality`), so
  tickwave's sounds and positions stay exact: at 44 100 Hz without conversion, 120 BPM made for
  48 000 Hz would sound as 110.25. The next `play()` opens at the new device's native rate. The
  frame being heard (§7) goes on from where it was: the new stream counts from 0, so the output
  adds the frames tickwave had rendered when the new stream's first callback came. What the old
  stream had queued and not yet played is lost (about 32 ms with Balanced), and opening the new
  one leaves a short silence: one stumble, after which the beat is exact again
  ([ADR-0024](adr/0024-android-output-oboe-callback.md)).

---

## 11. Non-goals

- Recording or input. (Audio *export* of a pattern, `SN-7`, is offline rendering through
  `OfflineSink` on the IO thread — not an engine feature.)
- Anything seen or felt. Lights, counters, times and vibration are the visual render's (§7): the
  engine publishes marks (§3) and nothing made for a screen.
- Reading or writing MIDI files. MIDI *control* (`EX-3`) is input handling, not audio.
- Time-stretching as a feature (making a sound last longer or shorter at the user's choice),
  pitch-tracking, tuner. Out of scope. Changing a sound's pitch while keeping its length is in
  scope, for Custom sound ([ADR-0030](adr/0030-pitch-keeps-length-signalsmith-stretch.md)), and so
  are the shorter versions tickwave makes of each sound so that a click ends before the next
  ([ADR-0037](adr/0037-one-channel-sounds-prepared-in-lengths.md), §5).
- Sub-millisecond latency. Not needed; see §6.

---

## 12. Checklist for anyone touching this module

- [ ] Does my change allocate inside `renderBlock` or anything it calls? (Check with
      allocation tracking, not by eye.)
- [ ] Did I introduce a `Float`/`Double` into a *position* calculation? Positions are `Long`
      frames and `Int` ticks. Floats are for sample values only.
- [ ] Did I add a lock, a queue, or an object owned by the UI that the audio thread touches?
- [ ] Does it change what sounds? If it is only seen or felt, it does not belong in the engine
      (§2, §7).
- [ ] Does a new parameter have a defined application point in §8, and does it write its mark
      there if it moves the tempo, the rhythm or the position (§3)?
- [ ] Is there a host test that proves it, with no device? (TESTING.md §2)
