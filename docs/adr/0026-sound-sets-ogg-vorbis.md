# ADR-0026 — Built-in sound sets ship as Ogg Vorbis, decoded at load with stb_vorbis

- **Status:** Accepted; item 1 superseded by [ADR-0047](0047-built-in-sets-are-the-metronome-sounds-at-three-pitches.md): a set has no files of its
  own, it is a Metronome sound at three pitches. Items 2 to 4 still hold
- **Date:** 2026-11-13
- **Platform:** Common
- **Supersedes:** "WAV files" as the format of the built-in sound sets, in
  [ADR-0013](0013-open-source-and-licensing.md) §4, [ENGINE.md](../ENGINE.md) §5 (*Sample voice*),
  REQUIREMENTS (*Sound assets*), PREFERENCES (*Sound set*), DATA-FORMAT §1 and TESTING §3 (*Sound
  assets*).
- **Answers half of:** PROPERTIES-1 C9. tickwave decodes the files (`tickwave_ogg`); how the
  `Metronome` receives a decoded set is still open. *Settled since by
  [ADR-0028](0028-sound-reaches-tickwave-decoded.md): as a `SoundSet`, which `setSound()` also
  converts to the device's rate.*
- **Builds on:** [ADR-0013](0013-open-source-and-licensing.md) (licences, asset provenance, rules for
  a dependency), [ADR-0005](0005-engine-module-has-no-android.md) (tickwave has no Android
  dependency), [ADR-0016](0016-cpp-audio-engine.md) (the C++ engine), and ENGINE §3 (sounds are
  never loaded on the audio thread).

## Context

The documents said the built-in sets ship as WAV files: three per set (accent, beat,
subdivision), mono, at 44.1 and 48 kHz, rendered by a script in the repository. WAV needs no
decoder, and the sound is exactly what the script wrote.

The owner's estimate for the sets the app will ship is **about 2.9 MB as WAV and about 500 KB as
Ogg Vorbis**. The sounds are not 30 ms beeps: percussion with a tail is a few hundred milliseconds
long. Every installed copy carries those megabytes.

Ogg Vorbis is open and patent-free, but it is lossy and needs a decoder. Decoding allocates and
takes time, so it can only happen while loading, never on the audio thread (ENGINE §3).

## Decision

1. **The built-in sets ship as Ogg Vorbis files**: three per set, mono, at 44.1 and 48 kHz, as
   before. The script renders each sound and encodes it with libvorbis, at a quality written in
   the script. The files are still self-made, so `DI-5` is met by construction, with one
   `ASSETS.md` row per set as ADR-0013 §4 asks.

2. **Decoded once, at load, on the IO thread**, with tickwave's `decodeOgg`. It takes the file's
   bytes and gives back the sample rate and one float per frame. A config is published only once
   its sounds are decoded (ENGINE §3), so the audio thread never sees a file. After decoding, a
   sample voice is the same float array it was with WAV: **no latency is added, and playing costs
   nothing more**.

   ```cpp
   // IO thread, before play(): the bytes of one asset, read through AAssetManager
   tickwave::DecodedSound s = tickwave::decodeOgg(bytes.data(), bytes.size());
   // s.sampleRate is the file's (44 100 or 48 000); s.samples is mono, as long as the file says
   ```

3. **The decoder is stb_vorbis**, copied into `tickwave/third_party/stb_vorbis/` and pinned:
   v1.24, commit `9600522`, with its SHA-256 in that folder's README. It is one C file under MIT or
   public domain, which fits Apache-2.0 for tickwave and GPL-3.0 for the app (ADR-0013).
   *Since 2026-11-26 the whole repository is Apache-2.0 (ADR-0013 §1).* The file is
   not edited. It is built as its own target, with only what is needed: input from memory, float
   output, whole files.

4. **The core stays without dependencies.** `tickwave` (the `Metronome`, `Pattern` and
   `ClickLibrary`) does not use stb_vorbis. Decoding lives in the optional library `tickwave_ogg`,
   which the app links beside it. `decodeOgg` accepts mono files only and rejects anything else
   with `std::invalid_argument`.
   *Amended by [ADR-0030](0030-pitch-keeps-length-signalsmith-stretch.md):* the core now has one
   dependency, Signalsmith Stretch, three header files copied into `third_party/`, for the pitch.
   Decoding still lives in `tickwave_ogg` only.

5. **The asset test checks the decoded sound, not the file** (TESTING §3): what plays is what
   comes out of the decoder, and lossy coding can change a sound's length or its first frames.

## Consequences

- The sets shrink from about 2.9 MB to about 500 KB (the owner's estimate). The code grows by
  about 40–55 KB per CPU architecture (stb_vorbis measured on arm64: 37 KB at `-Os`, 53 KB at
  `-O2`).
- **Ogg Vorbis pays only for sounds longer than a few hundred milliseconds.** Each file carries
  about 4 KB of headers: a 30 ms click is 2.9 KB as WAV and 4.2 KB as Ogg. If the sets end up as
  short clicks, this decision should be revisited.
- The sound is no longer bit-exact. In tickwave's test, a 30 ms click comes back with the same
  length, starting on the same frame, with a correlation of 0.999 to the original. The asset test
  (item 5) guards each shipped file the same way.
- `decodeOgg` rejects a file cut inside its headers, but not one cut inside its audio: that file
  decodes as far as it goes. The asset test's length check catches it.
- Decoding costs some CPU once per set, at load, never while playing. It has not been measured on
  a device yet.
- A new dependency, justified here as ADR-0013 §3 asks: open source, licence-compatible, and
  load-bearing, since the assets cannot be read without it. stb_vorbis changed five times in the two
  weeks before v1.24, so it is pinned to one commit and updated only through the steps in
  `tickwave/third_party/stb_vorbis/README.md`.
- Still open: how the `Metronome` receives a decoded set (the rest of C9), and the conversion
  ENGINE §5 asks for when the device runs at neither 44.1 nor 48 kHz. *Both settled by
  [ADR-0028](0028-sound-reaches-tickwave-decoded.md).*
- Documents changed with this ADR: ENGINE §2, §3 and §5; REQUIREMENTS (*Sound assets*); PREFERENCES
  (*Sound set*); DATA-FORMAT §1; TESTING §3; ADR-0013 and ADR-0023, amended; the ADR index;
  tickwave's README. PROPERTIES-1 (`soundSet`, `sampleConversion`, SN-1 in §14, C9, §13) still
  says WAV and is to be updated.

## Alternatives considered

| Option | Rejected because |
|---|---|
| WAV, the previous decision | About 2.9 MB for the planned sets, against about 500 KB. No decoder and an exact sound, which keeps it the better choice for short clicks |
| FLAC, with dr_flac | Exact sound, but only about 40 % smaller than WAV on comparable short percussion sounds (3.37 MB to 2.02 MB), against more than 80 % for Ogg Vorbis |
| libogg and libvorbis, the reference decoder | Two libraries to build with CMake and the NDK, for the same result as one file |
| Android's decoder (NDK `AMediaExtractor` and `AMediaCodec`) | Nothing to ship, but Android only: tickwave and its tests run on the host (ADR-0005), and the asset test would need a device |
| Opus | Needs libopus, libogg and opusfile, and always decodes at 48 kHz, so the 44.1 kHz files would be converted |
| Decoding in the app, outside tickwave | Each platform would bring its own decoder. In `tickwave_ogg`, the host tests and every platform share one |
| Fetching stb_vorbis at build time (CMake `FetchContent`) or as a git submodule | Network on every clean build, or an extra step when cloning, for one file that changes rarely once pinned |
