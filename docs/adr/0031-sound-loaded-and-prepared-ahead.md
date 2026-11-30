# ADR-0031 — The sound is given in one call, files are read with `load()`, and `setSound()` prepares it as soon as it changes, on any thread but the audio one

- **Status:** Accepted; implemented in tickwave (2026-11-28)
- **Date:** 2026-11-13
- **Platform:** Common, Android
- **Supersedes:** in [ADR-0028](0028-sound-reaches-tickwave-decoded.md), item 8 (the app calls
  `setSound()` before a `play()` whenever the sound changed) and the consequence that `setSound()`
  may run on the IO thread "as long as no other control call runs at the same time"; in
  PROPERTIES-1 §13.4, `setSound` on the control thread only.
- **Builds on:** ADR-0028 (`SoundSet` and `ClickSound`), [ADR-0029](0029-custom-sound-length-per-role-to-uncut.md)
  (a length per role), [ADR-0030](0030-pitch-keeps-length-signalsmith-stretch.md) (the three steps
  of preparing a sound), [ADR-0018](0018-sound-changes-at-next-start.md) (the sound changes at the
  next start), [ADR-0023](0023-previews-only-while-stopped.md) (previews) and
  [ADR-0026](0026-sound-sets-ogg-vorbis.md) (decoding in `tickwave_ogg`).

## Context

The owner asked for a simpler way to write the sound, one block with a file, a pitch and a length
per role:

```
sound = {
  .accent      { file = 'sound.wav',   pitch = '265', length = 200 }
  .beat        { file = 'sound-b.wav', pitch = '265', length = 200 }
  .subdivision { file = 'sound.wav',   pitch = '265', length = 200 }
}
```

The owner also asked when the sounds are processed. Preparing them takes a few milliseconds
(ADR-0030); done at Play, it would delay the first click.

## Decision

1. **One call, written as one block.** C++20 designated initializers already give the owner's
   shape with the `SoundSet` and `ClickSound` of ADR-0028 and ADR-0029, which do not change. The
   fields name their unit (`hz`, `lengthMs`) and take numbers, not text, so the compiler checks
   them. A field left out keeps its default: as recorded (`kC4Hz`), uncut (0), gain 1.

   ```cpp
   met.setSound({
       .sampleRate  = 48000,                                                          // the output's rate
       .accent      = { .sample = tickwave::load("knock.ogg"), .hz = 523.25f },       // an octave up, uncut
       .beat        = { .sample = tickwave::load("woodblock.ogg"), .lengthMs = 60 },  // as recorded, cut at 60 ms
       .subdivision = { .sample = tickwave::load("beep.ogg") },                       // as recorded and whole
   });
   ```

2. **`load()` reads a sound, in `tickwave_ogg`.** It decodes the file, mixes a stereo file down
   to mono (`Channels::MixDown`), and returns the sound ready for `.sample`, shared and never
   copied. It throws `std::invalid_argument` where `decodeOgg` does, and when a path cannot be
   read.

   ```cpp
   std::shared_ptr<const DecodedSound> load(const char* path);                          // a file on disk: tests, desktop
   std::shared_ptr<const DecodedSound> load(const unsigned char* data, std::size_t size);  // bytes already read: Android
   ```

   A `SoundSet` takes the loaded sound, not a file name, for two reasons: on Android the built-in
   sounds live inside the APK and have no path, so the app reads their bytes through
   `AAssetManager`; and the core does not decode (ADR-0026 item 4).

3. **`setSound()` prepares everything, before `play()`**: the pitch, the rate and the cut
   (ADR-0030 item 4). A role whose sound and pitch are the same as in the last prepared sound
   keeps its pitched result, and only the cut is done again; one sound at one pitch in two roles
   is pitched once.

4. **`setSound()` runs on any thread but the audio one, also while `play()` is called.** It
   prepares without touching what `play()` and `render()` read, and hands over the result when it
   is finished. `play()` takes the last sound fully prepared; one still being prepared is heard
   from the `play()` after it, as ADR-0018 already says of every sound change. Two `setSound()`
   calls at once run one after the other, and the last one wins. `preview()` and `previewSet()`
   prepare their sound the same way and reuse what `setSound()` already prepared.

5. **When the app calls it:** at launch, from the saved preferences, and as soon as a sound, a
   pitch or a length changes (a slider let go, a sound chosen), on the IO thread. Never at Play:
   `play()` only puts in use what is ready, so the first click is not delayed (`EN-2`, `EN-6`).
   The app keeps each decoded sound in its cache by id (ADR-0028 item 8) and reads the bytes itself:
   the built-in ones through `AAssetManager`, My sounds from `filesDir/sounds/`.
   *Amended by [ADR-0038](0038-prepared-sound-kept-between-launches.md):* at launch the app
   gives `setSound()` the bytes of the sound prepared before, kept in its cache, and the sound is
   prepared again only if they do not match.

Example, as the app does it when the beat's pitch is let go at 800 Hz:

```cpp
// IO thread
auto beat = cache.get("metronome.woodblock");                // load(bytes, size) the first time
met.setSound({
    .sampleRate  = outputRate,
    .accent      = { .sample = accent },
    .beat        = { .sample = beat, .hz = 800.0f },          // only this one is pitched again
    .subdivision = { .sample = subdivision },
});
// Later, on the control thread: met.play() starts at once with the beat at 800 Hz.
```

## Consequences

- The app does not have to order its calls around `setSound()`. tickwave keeps a lock between
  `setSound()`, `preview()` and `play()`, all off the audio thread; `render()` never takes it
  (R2).
- A Play pressed during a preparation, a few milliseconds, plays the previous sound for that run.
- Memory: the decoded sound and its pitched copy are kept for each role in use, for the reuse in
  item 3. A 2-second sound at 48 kHz is about 384 KB as floats; the three roles take a few MB at
  most.
- Implemented in tickwave on 2026-11-28: `load()` (item 2), the reuse of item 3 and the threads
  of item 4, with `setSound()` run against `play()` under ThreadSanitizer
  (`tickwave/tests/SoundTest.cpp`). When the app calls it (item 5) is the app's and comes with it.
- Documents changed with this ADR: ENGINE §5, REQUIREMENTS (decisions table), the ADR index and
  ADR-0028 (notes); in tickwave, the README and PROPERTIES-1 (§5.2, §13.1, §13.3, §13.4, §13.5).

## Alternatives considered

| Option | Rejected because |
|---|---|
| `file = "sound.wav"` inside the `SoundSet` | The APK's sounds have no path, and the core would have to decode (ADR-0026) |
| Pitch and length as text, `'265'` | The compiler cannot check text, and nothing says the unit |
| Prepare the sound at Play | Delays the first click by the preparation |
| A separate `prepare()` the app calls before `setSound()` | One more step to get wrong; `setSound()` can do it on the IO thread itself |
| `setSound()` on the control thread only, in turn with `play()` (ADR-0028) | Play would wait for the preparation |
