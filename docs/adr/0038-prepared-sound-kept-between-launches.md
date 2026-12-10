# ADR-0038 — The app keeps the sound tickwave prepared between launches, as bytes in its cache

- **Amended by:** [ADR-0066](0066-each-sound-has-its-own-base-pitch-drums-as-recorded.md):
  `kPrepareVersion` is 2, and the base of each role is part of the key.
  [ADR-0067](0067-web-asks-to-keep-its-data-at-the-first-save.md): on the web `persist()` is
  asked for at the first save, not at the first launch.
- **Status:** Accepted; implemented in tickwave (2026-11-28)
- **Date:** 2026-11-27
- **Platform:** Common, Android, Web
- **Supersedes:** in [ADR-0037](0037-one-channel-sounds-prepared-in-lengths.md) item 6, "Nothing
  is kept between launches"; in [ADR-0031](0031-sound-loaded-and-prepared-ahead.md) item 5, that
  the app prepares the sound again at every launch.
- **Builds on:** [ADR-0027](0027-custom-sound-recorded-sounds-and-my-sounds.md) item 10 (tickwave
  keeps nothing, the app stores), [ADR-0028](0028-sound-reaches-tickwave-decoded.md) (`SoundSet`),
  [ADR-0031](0031-sound-loaded-and-prepared-ahead.md) (`setSound()` prepares, `play()` takes) and
  ADR-0037 (each sound in several lengths).

## Context

`setSound()` prepares the three sounds: pitch, rate, cut (ADR-0030) and, since ADR-0037, every
length of each. The app calls it at launch and whenever the sound changes (ADR-0031). Measured on
the development Mac, Release build, for the three sounds together:

| Each sound lasts | `setSound()` takes |
|---|---|
| 30 ms (today's synthesised click) | 0.6 ms |
| 362 ms (a recorded sound) | 13.5 ms |
| 1 s | 38 ms |
| 2 s (the longest of My sounds) | 78 ms |

A slow phone can take 3 to 5 times as long: up to about 0.4 s with three sounds of 2 s. Until
that preparation ends, a `Metronome` holds only its default sound, so a Play pressed in that time
plays the synthesised click instead of the user's sound.

Decoding is not the slow part: the 50 built-in Ogg files decode in 38 ms all together, Knock in
0.5 ms. Keeping the sounds decoded on disk would save little and take 12 times the space
(390 KB as Ogg, 4.6 MB as floats). The owner asked to keep the result of the preparation instead:
made on the first launch, kept in the app's cache, and replaced when the sound changes.

## Decision

1. **tickwave hands out the prepared sound as bytes, and takes it back.** It still reads and
   writes no file (ADR-0027 item 10): the app stores the bytes where its platform keeps a cache.
   Two methods are added to `Metronome`:

   ```cpp
   // The sound setSound() last prepared, every length of the three, as bytes for the app to keep.
   // Allocates: off the audio thread, on the thread that may call setSound().
   std::vector<std::uint8_t> savePrepared() const;

   // As setSound(set), but first looks at `saved`, bytes savePrepared() gave before. If they were
   // made from this same `set`, by this same preparation, and are whole, it uses them and prepares
   // nothing: returns true. Otherwise it prepares as setSound(set) does and returns false, and the
   // app saves the new bytes. Bad bytes never throw; an invalid `set` throws as setSound() does.
   bool setSound(const SoundSet& set, std::span<const std::uint8_t> saved);
   ```

   `setSound(set)` stays as it is. Both take a `SoundSet` (ADR-0028).

2. **The bytes say what made them.** They hold, little-endian, as on every target (ARM, x86,
   WebAssembly):
   - a mark, `TWPS`, and the format's version;
   - the **fingerprint**: a 64-bit hash (FNV-1a) of everything the preparation reads — the samples
     and rate of each sound, its pitch, its length, the output's rate — and of
     `kPrepareVersion`, a number tickwave raises whenever the same input would come out
     different (a change to `fitLength`, `shiftPitch`, the rate conversion, Signalsmith Stretch
     or the rule of the lengths);
   - the output's rate, and for each of the three sounds its lengths and their samples;
   - a CRC-32 of all the above, last.

   `setSound(set, saved)` computes the fingerprint of `set` and uses the bytes only if the mark,
   the version, the fingerprint and the CRC match and every length is the one the rule of
   ADR-0037 gives. The fingerprint is tickwave's and is made from the samples, not from the
   sounds' ids, so a sound that changed under the same id, or a tickwave that prepares
   differently, is never served from old bytes.

3. **One file, the sound in use.** Only what `setSound()` prepared is kept, not what a preview
   prepares. Changing the sound replaces the file; the sounds tried before are not kept. Its
   size is that of the sound in RAM (ADR-0037 item 6): about 2.3 MB for three sounds of 2 s at
   48 kHz, about 34 KB for the synthesised click.

4. **Android: the cache directory.** `cacheDir/tickwave/prepared.bin`, on the IO thread:
   - **At launch:** the app builds the `SoundSet` from the preferences (decoding each sound,
     a few ms), reads the file (empty if there is none, refused above 16 MB), and calls
     `setSound(set, bytes)`. If it returns `false`, it writes `savePrepared()`.
   - **When the sound changes** (ADR-0031 item 5): `setSound(set)`, then it writes
     `savePrepared()` over the file.
   - **Written whole or not at all:** to a temporary name, then renamed into place. A write that
     fails (a full disk) is ignored: the next launch prepares again.

   Android may empty the cache when storage runs low, the user can with *Clear cache*, and some
   makers' cleaners do; uninstalling removes it. Then the next launch prepares the sound and
   writes the file again. It is not backed up ([DATA-FORMAT §5](../DATA-FORMAT.md#5-backup)
   excludes caches) and never travels in a `.metronomy` file.

5. **Web: the Origin Private File System.** The same file, `tickwave/prepared.bin`, in the
   page's private file system (OPFS), copied out of and into the WebAssembly memory as a
   `Uint8Array`. Where the browser has no OPFS, nothing is kept and the sound is prepared at
   every visit. The web app asks for persistent storage (`navigator.storage.persist()`) for its
   own data; this file never depends on getting it. A browser may still delete it — under
   storage pressure when not persistent, Safari after 7 days of use without a visit unless the
   page is on the home screen, a private window when it closes, the user when clearing site
   data — and the next visit prepares again. Browsers change these rules: they are checked
   again when the web version is built.
   *Amended by [ADR-0040](0040-web-app-lit-typescript-tickwave-in-audioworklet.md):* on the web the bytes also carry the
   sound from the Web Worker that prepares it to the AudioWorklet that plays it, and
   `persist()` is asked for at the first launch.
   *Amended by [ADR-0067](0067-web-asks-to-keep-its-data-at-the-first-save.md):* at the first
   save of something that cannot be made again, not at the first launch.

   *On iOS* ([ADR-0041](0041-ios-app-swiftui-all-native.md)): `Library/Caches/tickwave/prepared.bin`, left out of
   the backup and emptied by iOS when storage runs low, with the same steps as on Android.

## Consequences

- From the second launch, the sound is ready in the time it takes to read the file, a few ms,
  instead of up to about 0.4 s on a slow phone with long sounds; the first launch, and the one
  after the cache is emptied, take as long as today.
- tickwave still keeps nothing: the bytes are the app's, as the decoded sounds are.
- The app decodes the sounds at every launch, so the fingerprint can be made from their samples:
  a few ms, the price of never playing an old sound.
- An output that switches between two rates (the speaker at 48 kHz, Bluetooth headphones at
  44.1 kHz) prepares and writes again at each switch, since the app calls `setSound()` again
  when the rate changes ([PROPERTIES-1 §2](../../tickwave/docs/PROPERTIES.md)). If that turns out
  common, one file per rate can be kept later.
- A tickwave update that raises `kPrepareVersion` makes every kept file stale once: the first
  launch after it prepares again.
- The bytes are untrusted input, as an imported file is: a cut, damaged or forged file is
  refused and the sound prepared, never a crash, never an allocation larger than the bytes say.
- Implemented in tickwave on 2026-11-28: `savePrepared()` and `setSound(set, saved)`, items 1 and
  2, with their tests, golden and forged bytes included (`tickwave/tests/SavedSoundTest.cpp`). The
  file, on Android and on the web (items 4 and 5), is the app's and comes with it.
- Documents changed with this ADR: ENGINE §5, DATA-FORMAT §1 and §5, TESTING §3, REQUIREMENTS
  (decisions table), the ADR index and notes in ADR-0031 and ADR-0037; in tickwave, the README
  and PROPERTIES-1 (§5.2, §13.1, §13.4).

## Alternatives considered

| Option | Rejected because |
|---|---|
| Prepare at every launch and keep nothing (ADR-0037 item 6) | Up to about 0.4 s on a slow phone before the user's sound is ready, and a Play pressed meanwhile plays the default click |
| Keep the sounds decoded, not prepared | Decoding is not the slow part (0.7 ms for the 362 ms sound, against 13.5 ms to prepare it), and floats take 12 times the space of Ogg |
| A key made by the app from the sounds' ids and settings | A built-in sound re-rendered in an update keeps its id, and the app cannot know when tickwave prepares differently: an old sound would play |
| `filesDir` (Android) instead of the cache | It can always be made again, so it belongs where *Clear cache* frees it |
| One file for every sound set used | The space grows with every set tried, and only the one in use is needed at launch |
| tickwave reads and writes the file itself | The core touches no files (ADR-0027 item 10), and OPFS is reached from JavaScript, asynchronously |
