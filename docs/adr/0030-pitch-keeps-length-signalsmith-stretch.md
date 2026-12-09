# ADR-0030 — Changing the pitch keeps the length: Signalsmith Stretch, copied into tickwave; C1 to C7; Custom starts at C4, uncut

- **Status:** Accepted; implemented in tickwave (2026-11-28)
- **Date:** 2026-11-13
- **Superseded in part by:** [ADR-0066](0066-each-sound-has-its-own-base-pitch-drums-as-recorded.md)
  (2026-12-09): `shiftPitch` takes the sound's base, and its range is three octaves either side of that
  base, C1 to C7 only for a C4 base. Item 1's "every role starts at C4" is each sound's own base.
- **Platform:** Common
- **Supersedes:** in [ADR-0027](0027-custom-sound-recorded-sounds-and-my-sounds.md), item 2's
  speed change ("faster or slower by `Hz / 261.63`: an octave up plays it twice as fast and half as
  long") and item 1's range and default pitches; in
  [ADR-0028](0028-sound-reaches-tickwave-decoded.md), item 3's single resampling of rate × pitch and
  item 1's `kMinPitchHz` / `kMaxPitchHz`; in [ADR-0029](0029-custom-sound-length-per-role-to-uncut.md),
  item 1's default of 30 ms, item 3 (the whole sound measured at its pitch) and item 7's
  `kMaxLengthMs` of 3 000; the non-goal "time-stretching, pitch-tracking, tuner" of
  [ENGINE §11](../ENGINE.md), for the pitch.
- **Amends:** [ADR-0026](0026-sound-sets-ogg-vorbis.md) item 4 (the core now has one dependency)
  and [ADR-0013](0013-open-source-and-licensing.md) §3 (a new dependency, justified here).
- **Builds on:** ADR-0027 (every sound treated as C4), ADR-0028 (`setSound()` prepares the sound
  before `play()`), ADR-0029 (a length per role, from 5 ms to uncut) and
  [ADR-0005](0005-engine-module-has-no-android.md) (tickwave has no Android dependency).

## Context

Until now the pitch played a sound faster or slower, like a record at another speed: higher was
also shorter. At the default 2 000 Hz the accent played 7.6 times faster than recorded. The owner
wants the pitch to change and the length to stay.

That needs a pitch shifter: an algorithm that cuts the sound into short overlapping blocks, moves
the frequencies of each and joins them again. It blurs the attack a little, and more the bigger
the shift. The owner listened to the three default sounds of the time, all recorded, from
three octaves down to three up with five methods: Rubber Band R2 with crispness 6, Rubber Band
R3, Signalsmith Stretch with its default 120 ms blocks, Signalsmith Stretch with 30 ms blocks, and
the resampling the app used. The owner chose **Signalsmith Stretch with 30 ms blocks**.

Rubber Band is GPL, or paid: tickwave or the app would have to be GPL. Signalsmith Stretch is MIT.

## Decision

1. **Changing the pitch keeps the length.** `shiftPitch(sound, hz)`, in tickwave's core
   (`tickwave/PitchShift.hpp`), plays a decoded sound at `hz` instead of C4 and gives back exactly
   as many frames as it took. It uses Signalsmith Stretch with 30 ms blocks, a new block every
   7.5 ms, and treats what lies above 8 kHz as noise rather than tone, so cymbals do not turn
   metallic. At `kC4Hz` it gives the sound back untouched.

   ```cpp
   auto knock  = tickwave::decodeOgg(bytes.data(), bytes.size());   // 180 ms
   auto higher = tickwave::shiftPitch(knock, 523.25f);               // an octave up, still 180 ms
   ```

2. **The library is copied, not linked.** Three header files, as they are:
   `signalsmith-stretch.h`, and `stft.h` and `fft.h` from Signalsmith's `linear` library. They
   live in `tickwave/third_party/signalsmith/`, with both MIT licence texts, and are pinned there
   to one commit each with their SHA-256, as stb_vorbis is
   (`tickwave/third_party/signalsmith/README.md`). They need nothing but the C++ standard
   library: the external FFTs they can use (Accelerate, PFFFT) stay off. They are included as
   `SYSTEM`, so tickwave's strict warnings do not apply to them, and only `src/PitchShift.cpp`
   includes them.

3. **It goes in the core.** `setSound()` needs it, and its MIT licence fits Apache-2.0 and either
   licence ADR-0013 §1 leaves open for the app, so nothing has to be kept apart.
   *Settled since: Apache-2.0 for the whole repository, on 2026-11-26.* The core now has
   one dependency, header-only and copied. Decoding stays in the optional `tickwave_ogg`
   (ADR-0026 item 4).

4. **`setSound()` prepares each sound in three steps**, in place of the single resampling of
   ADR-0028 item 3:
   1. `shiftPitch` at the file's own rate, unless `hz` is `kC4Hz`;
   2. conversion to the output's rate with the windowed sinc of ADR-0028, unless the rates are
      equal. Its ratio is now the two rates alone, at most 192 / 44.1;
   3. the cut at `lengthMs`, with the fade of ADR-0028, unless it is 0.

5. **The pitch runs from C1 to C7**: `kMinPitchHz = kC4Hz / 8` (32.70 Hz) to
   `kMaxPitchHz = kC4Hz * 8` (2 093.00 Hz), three octaves each way, the range the owner listened
   to. The slider gives each octave the same width, with C4 in the middle: a slider even in Hz
   would squeeze the three octaves below C4 into its first 11 %. The pitch is stored in Hz as a
   decimal number, so C4 is stored exactly.

   **A notch marks C4**, a short mark across the track with `262 Hz (C4)` under it. Let go less
   than 3 dp from it, and the knob settles on C4 exactly, so the sound plays as recorded,
   untouched. A dragged knob seldom lands on 261.63 Hz by itself, and only exactly C4 skips
   Signalsmith. On a phone a semitone is about 4 dp of the track, so 3 dp catch the knob within
   about two thirds of a semitone and every note, C#4 and B3 included, can still be chosen. The
   notch catches only when the knob is let go, not while it moves.

6. **Custom starts at C4, uncut.** Each role's default pitch is `kC4Hz` and its default length
   is 0. The default sound, Knock (180 ms) in all three roles
   ([ADR-0047](0047-built-in-sets-are-the-metronome-sounds-at-three-pitches.md)), plays exactly as
   made and whole, and Signalsmith does not run until a pitch is moved. At their defaults the
   roles sound alike until a pitch is moved or another sound chosen.

7. **The end of the length slider is the sound's own length**, as recorded: the pitch no longer
   moves it. Knock reads `180 ms (uncut)` at any pitch. `kMaxLengthMs` becomes 2 000, the
   longest sound allowed (ADR-0027 item 7); a length longer than the sound still plays it whole.

## Consequences

- **The pitch is exact going up and less exact going down**, the lower the result ends. Measured
  on a sine with the 30 ms blocks: from one to three octaves up, within 3 cents; one octave down,
  within 8 cents; two down, within 26; three down, up to 70 cents (0.7 of a semitone), for a result
  near 100 Hz. Short blocks tell low frequencies apart less finely; they are also what keeps the
  attack sharp. Percussion has no clear note, so this shows most on pitched sounds taken far down.
- **The attack stays in place.** In tickwave's test, a click taken three octaves up moves its
  onset by 0.38 ms; the test allows 2 ms.
- **Artifacts grow with the shift**, which is why the range stops at three octaves. A sound at C4
  is never processed, so the sound sets and the defaults are not affected at all. *Since
  [ADR-0047](0047-built-in-sets-are-the-metronome-sounds-at-three-pitches.md), a built-in set is its sound at three pitches: its accent and
  its subdivision are shifted, a fifth up and a fourth down; its beat is not.*
- `shiftPitch` allocates and takes a few milliseconds per sound, so it runs only where loading
  happens, never on the audio thread ([ADR-0031](0031-sound-loaded-and-prepared-ahead.md) says
  when). Not yet measured on a device.
- Signalsmith can also change a sound's tempo. tickwave does not use that; changing how long a
  sound lasts by stretching it stays out of scope (ENGINE §11).
- **Uncut sounds do not overlap at fast tempos.** One click sounds at a time
  ([ADR-0037](0037-one-channel-sounds-prepared-in-lengths.md)): at 16 clicks a second, 62.5 ms
  apart, each click plays a version of its sound short enough to end before the next, Knock's
  45 ms one.
- A new preview cuts the one still sounding (ADR-0023 item 4); an uncut preview can last up to
  2 s.
- Implemented in tickwave on 2026-11-28: `shiftPitch` runs from C1 to C7, and `setSound()`
  prepares each sound in the three steps of item 4. Its test measures three octaves down in cents,
  within the 70 cents measured here (36 cents at C1 today), and the attack three octaves up moves
  0.38 ms (`tickwave/tests/PitchShiftTest.cpp`). Custom's defaults and its sliders (items 6 and 7)
  are the app's and come with it.
- Documents changed with this ADR: PREFERENCES (*Custom sound*), DATA-FORMAT §3, REQUIREMENTS
  (`SN-2` and the decisions table), UI-SPEC §4.4, ENGINE (§2, §5, §11), TESTING §3, views.md 5.2.2
  and its mock, ADR-0013, ADR-0026, ADR-0027, ADR-0028 and ADR-0029 (notes), the ADR index; in
  tickwave, the README and PROPERTIES-1 (§5, §5.2, §13.3, §14).

## Open points

1. ~~**Getting back to C4 exactly.** A dragged slider seldom lands on 261.63 Hz, and only exactly
   C4 leaves the sound untouched. A notch at C4, steps of a semitone, or a way to reset are all
   open.~~ Settled the same day by the owner: a notch at C4 (item 5).

## Alternatives considered

| Option | Rejected because |
|---|---|
| Keep the resampling: higher is shorter | The owner wants the pitch to keep the length |
| Rubber Band, R2 with crispness 6, or R3 | GPL or a paid licence: tickwave or the app would have to be GPL. Listened to; not preferred |
| A small module written from Rubber Band's code | A rewrite of GPL code is still GPL, and ADR-0013 §2 allows no copied source |
| Signalsmith with its default 120 ms blocks | Blurs the attack more; the owner preferred 30 ms by ear |
| Signalsmith as a git submodule | Needs the network to clone, and breaks if their repository goes; the copy is pinned and checked by SHA-256 |
| The three files merged into one shorter file | The same code; no SHA-256 check, harder to update, and easy to break by trimming |
| Signalsmith in an optional library beside the core | Its MIT licence needs no separation, and `setSound()` needs it |
| A pitch range of 200–4 000 Hz | From C4 it went half an octave down and almost four up; the owner chose three each way |
| Steps of a semitone, so C4 is always exact | Loses the tuning between notes, and the owner kept the pitch in Hz (ADR-0027) |
| A button to reset the pitch to C4 | One more control per role, for what the notch does on the slider itself |
| A notch that catches while the knob moves | Makes the notes next to C4 hard to reach; catching on release is enough |
| Defaults of 2 000, 1 000 and 750 Hz, cut at 30 ms | Kept from the synthesised tone: three octaves up is where Signalsmith adds most artifacts, and 30 ms would cut all three sounds |
