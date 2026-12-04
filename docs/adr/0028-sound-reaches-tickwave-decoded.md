# ADR-0028 — The app gives tickwave each sound decoded, with its pitch and length; tickwave prepares it in `setSound()`

- **Status:** Accepted; implemented in tickwave (2026-11-28)
- **Date:** 2026-11-13
- **Platform:** Common, Android
- **Resolves:** PROPERTIES-1 C9 (the half [ADR-0026](0026-sound-sets-ogg-vorbis.md) left open: how the
  `Metronome` receives a decoded sound), ADR-0026's open conversion for a device at neither 44.1
  nor 48 kHz, and [ADR-0027](0027-custom-sound-recorded-sounds-and-my-sounds.md)'s first open point.
- **Supersedes:** `ClickConfig` as the sound `setSound()`, `preview()` and `previewSet()` take
  ([ADR-0023](0023-previews-only-while-stopped.md), PROPERTIES-1 §13), and the synthesis in
  `play()`.
- **Amended by:** [ADR-0029](0029-custom-sound-length-per-role-to-uncut.md): `lengthMs` moves from
  `SoundSet` to each `ClickSound`, and runs 0 or 5–3 000 ms (items 1 and 6).
  [ADR-0030](0030-pitch-keeps-length-signalsmith-stretch.md): the pitch is changed with Signalsmith
  Stretch, keeping the length, before the rate is converted; the pitch runs from C1 to C7 and the
  length up to 2 000 ms (items 1, 3 and 6).
  [ADR-0031](0031-sound-loaded-and-prepared-ahead.md): `load()` reads a sound; `setSound()` runs on
  any thread but the audio one, also while `play()` is called, and the app calls it as soon as the
  sound changes (item 8).
- **Builds on:** ADR-0026 (`decodeOgg`, decoded once at load), ADR-0027 (a recorded sound per role,
  treated as C4, a shared length), [ADR-0018](0018-sound-changes-at-next-start.md) (the sound changes
  at the next start), ADR-0023 (previews swap the sound safely), [ADR-0005](0005-engine-module-has-no-android.md)
  (tickwave has no Android dependency) and ENGINE §1 (R2: the render loop never allocates or frees).

## Context

tickwave keeps nothing between one launch of the app and the next: no files, no preferences. The
app keeps the preferences and the files. Before a run, something has to bring tickwave the three
sounds it will play.

Today `setSound()` takes a `ClickConfig`, the parameters of a synthesised tone, and `play()`
synthesises the three clicks from it. Since ADR-0027 every sound is recorded: a sound set's three
files, or the three chosen in Custom, each with a pitch (Hz, treated as C4) and a shared length.
`decodeOgg` already turns a file's bytes into samples, in `tickwave_ogg`, outside the core.

Three shapes were put to the owner: the app gives tickwave the decoded sounds and tickwave does
the rest (A); tickwave keeps a registry of sounds by id (B); the app hands over sounds already
converted (C). The owner chose A.

## Decision

1. **The sound is a `SoundSet`: three `ClickSound`s, the output's rate and one length.** It
   replaces `ClickConfig`. A `ClickSound` holds a decoded sample, shared and never copied, the pitch
   it plays at and its gain. A built-in set and Custom both arrive this way: a set plays each
   sound as recorded (`hz = kC4Hz`) and whole (`lengthMs = 0`).

   ```cpp
   namespace tickwave {

   constexpr float kC4Hz = 261.6256f;                       // at this pitch a sound plays as recorded
   constexpr float kMinPitchHz = 200.0f, kMaxPitchHz = 4000.0f;
   constexpr float kMinLengthMs = 5.0f, kMaxLengthMs = 200.0f;
   constexpr float kCutFadeMs = 2.0f;                       // the fade at the cut

   struct DecodedSound {                                    // moves from OggDecoder.hpp to the core
       int sampleRate = 0;                                  // the file's own rate
       std::vector<float> samples;                          // mono, one float per frame
   };

   struct ClickSound {                                      // what one click type plays
       std::shared_ptr<const DecodedSound> sample;          // never null
       float hz = kC4Hz;                                    // kC4Hz: as recorded
       float gain = 1.0f;                                   // not validated
   };

   struct SoundSet {                                        // the three sounds of a run
       int sampleRate = 48000;                              // the output's rate
       ClickSound accent, beat, subdivision;
       float lengthMs = 0.0f;                               // 0: whole; 5–200: cut, with a fade
   };

   SoundSet defaultSoundSet(int sampleRate = 48000);        // three synthesised clicks (item 5)

   }  // namespace tickwave
   ```

   *Amended by [ADR-0029](0029-custom-sound-length-per-role-to-uncut.md):* `lengthMs` is a field of
   each `ClickSound`, not of the `SoundSet`, and `kMaxLengthMs` is 3 000: each sound has its own
   cut, and 0 still plays it whole.
   *Amended by [ADR-0030](0030-pitch-keeps-length-signalsmith-stretch.md):* `kMinPitchHz` and
   `kMaxPitchHz` are `kC4Hz / 8` and `kC4Hz * 8` (C1 to C7), and `kMaxLengthMs` is 2 000. They live
   in `tickwave/PitchShift.hpp`, and `DecodedSound` in `tickwave/DecodedSound.hpp`.

2. **The methods keep their names and take a `SoundSet`:** `setSound(const SoundSet&)`,
   `const SoundSet& getSound()`, `preview(const SoundSet&, ClickType)` and
   `previewSet(const SoundSet&)`. Their rules do not change: `setSound()` is heard at the next
   `play()` (ADR-0018); the previews sound only while stopped and swap the sound with the two
   atomic flags of ADR-0023.

3. **`setSound()` prepares the sound, on the control thread, and `play()` only swaps it in.**
   For each click type it:
   - converts the sample to the output's rate and to its pitch **in one resampling**, by
     `(sample rate / output rate) × (hz / kC4Hz)`. The resampler is a windowed sinc. When a sound
     plays faster, it first removes what would fold back above the new Nyquist frequency, so a
     sound three octaves up does not alias. The first frame of the result is the first frame of
     the recording: the onset does not move;
   - cuts it at `lengthMs`, if not 0, with a linear fade over the last `kCutFadeMs` that ends at
     zero. A shorter sound ends on its own.

   The result is a `ClickLibrary`, which `play()` takes in place of the one before. `play()` stays
   as fast as it is now, because the work is done before. `preview()` and `previewSet()` prepare
   their sound the same way before the swap.

   *Amended by [ADR-0030](0030-pitch-keeps-length-signalsmith-stretch.md):* the pitch is no longer
   part of the resampling. `setSound()` first changes it with `shiftPitch` (Signalsmith Stretch),
   which keeps the length, then converts the rate, then cuts. *And by
   [ADR-0031](0031-sound-loaded-and-prepared-ahead.md):* `setSound()` may run on any thread but the
   audio one, not only the control thread.

4. **`render()` never touches a `shared_ptr`.** It reads only the prepared float arrays of the
   `ClickLibrary` in use. Every `shared_ptr` is copied and released on the control thread, and a
   superseded `ClickLibrary` is freed there too: in `play()`, which never runs at the same time as
   `render()`, or in `preview()` after the swap. The render loop frees nothing (R2).

5. **A `Metronome` sounds with no files.** Until `setSound()` is called it plays
   `defaultSoundSet()`: three clicks synthesised in code — today's tones, 1 500, 1 000 and 750 Hz,
   30 ms with a 1 ms attack, at gains 1.0, 0.7 and 0.45 — played as recorded. The host tests and
   the README example keep working. Synthesis survives only for this; the app always calls
   `setSound()` before its first `play()`.
   *Changed on 2026-12-04:* `defaultSoundSet()` is no longer part of the API. It is an emergency
   sound, in `tickwave::detail` (`tickwave/detail/DefaultSound.hpp`), for tickwave and its tests.

6. **`setSound()` throws `std::invalid_argument`**, and `preview()` and `previewSet()` return
   `false`, when: the output rate is not between 1 and 192 000 Hz; a `sample` is null, empty or has
   no rate; an `hz` is outside 200–4 000; or `lengthMs` is neither 0 nor 5–200.
   *Amended by [ADR-0029](0029-custom-sound-length-per-role-to-uncut.md):* a `lengthMs`, one per
   `ClickSound`, is neither 0 nor 5–3 000. *And by
   [ADR-0030](0030-pitch-keeps-length-signalsmith-stretch.md):* an `hz` is outside C1–C7
   (32.70–2 093.00), or a `lengthMs` is neither 0 nor 5–2 000.

7. **`decodeOgg` mixes stereo down when asked.** A third argument says what to do with two
   channels: `Channels::MonoOnly`, the default, rejects them as today, and the sound set asset test
   keeps it; `Channels::MixDown` averages them, for My sounds (ADR-0027). More than two channels is
   always rejected.

   ```cpp
   tickwave::DecodedSound s = tickwave::decodeOgg(bytes.data(), bytes.size(), tickwave::Channels::MixDown);
   ```

8. **What the app does.** On the IO thread it reads the bytes — assets through `AAssetManager`, My
   sounds from `filesDir/sounds/` — and decodes them, keeping each decoded sound in a cache by its
   id so a preview does not decode it again. It builds the `SoundSet` from the preferences and
   calls `setSound()` before a `play()` whenever the sound, or the output's rate, has changed since
   the last call. For a sound set it picks the file at the device's rate (44.1 or 48 kHz); any other
   rate is converted by `setSound()`.
   *Amended by [ADR-0031](0031-sound-loaded-and-prepared-ahead.md):* the app decodes with `load()`
   and calls `setSound()` at launch and as soon as a sound, a pitch or a length changes, on the IO
   thread, never at Play.

Examples:

```cpp
// IO thread: decode once, keep in the app's cache by id
auto knock = std::make_shared<const tickwave::DecodedSound>(tickwave::decodeOgg(b.data(), b.size()));

// Custom sound, from the preferences
tickwave::SoundSet custom;
custom.sampleRate  = 48000;                    // the output's rate
custom.accent      = { knock, 2000.0f };       // sound + pitch; 261.63 would play it as recorded
custom.beat        = { woodblock, 1000.0f };
custom.subdivision = { beep, 750.0f };
custom.lengthMs    = 30.0f;
met.setSound(custom);                          // prepared now, heard at the next play()

// The sheet of 5.2.2: a tap on Tom Hi for the accent plays it as the accent would sound
tickwave::SoundSet trial = met.getSound();
trial.accent.sample = cache.at("drums.tom_hi");
met.preview(trial, tickwave::ClickType::Accent);

// My sounds: ▶ plays a sound as recorded and whole
tickwave::SoundSet asRecorded = met.getSound();
asRecorded.beat = { cache.at("user.3f2a…"), tickwave::kC4Hz };
asRecorded.lengthMs = 0.0f;
met.preview(asRecorded, tickwave::ClickType::Beat);

// A built-in set: each sound as recorded and whole
tickwave::SoundSet woodblock{ 48000, { wbAccent }, { wbBeat }, { wbSubdivision } };
met.setSound(woodblock);
```

*Changed by [ADR-0047](0047-built-in-sets-are-the-metronome-sounds-at-three-pitches.md): a built-in set has no sounds of its own. It is one Metronome
sound at three pitches, `{ 48000, { wb, 392.00f }, { wb }, { wb, 196.00f } }`, prepared as Custom is.*

## Consequences

- One path for every sound: sets and Custom are both a `SoundSet`, prepared the same way, so C9 is
  closed and so is the conversion ADR-0026 left open.
- **The API changes.** `ClickConfig` goes; `ClickLibrary` is built from a `SoundSet`;
  `DecodedSound` moves to a core header so the core can take it without depending on
  `tickwave_ogg`. tickwave's tests and README change with it.
- Pitch, rate conversion, cut and fade live in tickwave and are tested on the host, once, for
  every platform.
- `attackMs` remains only in the default set. The first click stays intact (`EN-6`) because a
  recording starts on its first frame (the asset test) and the resampler does not move it.
- Memory: a 2-second sound at 48 kHz is about 384 KB as floats. With each original kept beside its
  prepared copy, three such sounds take a little over 2 MB.
- `setSound()` now does real work: three resamplings of at most a few seconds of sound. It is
  expected to take a few milliseconds; to be measured on a device. The app may call it from the IO
  thread, as long as no other control call runs at the same time.
  *Superseded by [ADR-0031](0031-sound-loaded-and-prepared-ahead.md): it may run at the same time
  as `play()`, which takes the last sound fully prepared.*
- Implemented in tickwave on 2026-11-28, items 1 to 7 with the amendments of ADR-0029, ADR-0030
  and ADR-0031, and tested (`tickwave/tests/SoundTest.cpp`, `ClickLibraryTest.cpp`,
  `OggDecoderTest.cpp`). One difference from item 2: `getSound()` returns a copy, not a
  reference, because `setSound()` can change the sound from another thread (ADR-0031). Item 8 is
  the app's and comes with it.
- Documents changed with this ADR: ENGINE §5, REQUIREMENTS (decisions table), TESTING §3,
  ADR-0023, ADR-0026 and ADR-0027 (notes), the ADR index; in tickwave, PROPERTIES-1 (the
  introduction, §2, §5 and the new §5.2, §6, §13, §14, C6, C9) and the README.

## Alternatives considered

| Option | Rejected because |
|---|---|
| B: tickwave keeps a registry of sounds by id (`addSample`, `removeSample`), and `setSound()` names them | A second list to keep equal to the app's; tickwave keeps nothing between launches, so the app would register every sound again at each one |
| C: the app hands over three sounds already converted, pitched and cut | Pitch, conversion and fade would live in the app, untested on the host and written again for each platform; ADR-0026 kept decoding in tickwave for the same reason |
| tickwave takes the file's bytes and decodes them in `setSound()` | The core would depend on `tickwave_ogg` (ADR-0026, item 4), and decoding would run on the control thread |
| Prepare the sound in `play()`, as today | Delays the first click by the resampling (`EN-2`) |
| Change the pitch on the audio thread, per click | Work in the render loop for a result that never changes during a run |
| Linear interpolation | Aliases when a sound plays faster: at the default 2 000 Hz the accent plays 7.6 times faster |
| A resampling library (libsamplerate, speexdsp) | A dependency for one function that runs once per sound, outside the render loop (ADR-0013 §3) |
| Keep `ClickConfig` beside `SoundSet`, for a synthesised Custom | Custom no longer synthesises (ADR-0027); the default set covers what synthesis is still for |
