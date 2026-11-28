# ADR-0037 — One channel: each click plays a version of its sound that ends before the next click

- **Status:** Accepted; implemented in tickwave on the synthesised click (2026-11-27)
- **Date:** 2026-11-27
- **Platform:** Common
- **Supersedes:** in [ENGINE §5](../ENGINE.md#5-the-render-loop), the voice slots
  (`MAX_VOICES = 16`, oldest-first stealing); in TESTING §3, the voice-stealing test; in
  PROPERTIES-1, `maxVoices`, `voiceStealingPolicy` and conflict C4; the overlap of long sounds in
  the consequences of ADR-0029 and ADR-0030; and, for these versions only, the time-stretching
  ruled out by ENGINE §11 and ADR-0030.
- **Builds on:** [ADR-0029](0029-custom-sound-length-per-role-to-uncut.md) (each sound's own
  length, cut first), [ADR-0030](0030-pitch-keeps-length-signalsmith-stretch.md) (Signalsmith
  Stretch, 30 ms blocks) and [ADR-0031](0031-sound-loaded-and-prepared-ahead.md) (`setSound()`
  prepares the sound, never `play()`).

## Context

A click plays until its sound ends. A recorded sound lasts from about 90 ms (808 Closed Hat) to
1 s, while 900 BPM leaves 66.7 ms between beats and 900 BPM with 16 clicks per beat 4.2 ms. So
clicks overlap, and tickwave summed them in a pool of voices (64 in the code, 16 in ENGINE §5),
dropping the oldest when it ran out.

The owner asked for one channel instead: a click never sounds over the next. Cutting each sound
where the next click comes would end it on a hard edge, so the owner asked for the sound to be
prepared ahead in a shorter version, worked with Signalsmith so it keeps its quality, and for
versions in between, so a tempo just over the sound's length does not jump to the shortest one.
A test on the Clave (362 ms) at 900 BPM compared three ways of making it 66.7 ms long: cut with
a fade, squeezed whole, and the attack kept with the rest squeezed. The last kept the attack as
recorded and the decay natural.

## Decision

1. **One channel.** At any moment one click sounds. A click plays its sounds together — a cell
   `abc` still plays the three, summed — and a new click stops the one sounding. A cell `s` or a
   click silenced by Mute bars/beats is not a click: it stops nothing.

2. **Each sound in several lengths, prepared in `setSound()`.** Version 0 is the whole sound,
   as prepared until now (its pitch and its own cut, ADR-0029 and ADR-0030). Each version after
   it is half as long as the one before, down to the shortest gap between two clicks: 900 BPM ×
   16 clicks per beat, 240 clicks per second, `sampleRate / 240` frames. Each is made from the
   whole sound by `fitLength()`:
   - its first **12 ms**, the attack, as recorded;
   - the rest **squeezed in time** into what is left, with Signalsmith Stretch (30 ms blocks, as
     ADR-0030), pitch unchanged, joined to the attack with a 3 ms crossfade at the same loudness;
   - where that is too short for Signalsmith's blocks (under 32 ms), **cut** instead;
   - a fade of at most 4 ms at the end, so it ends on 0.

   Example, the Clave of 362 ms: 362, 181, 91, 45, 23, 11, 6 and 3 ms.

3. **Each click plays the longest version that fits.** When a click is scheduled, tickwave looks
   at the next click that has a sound, at the tempo and pattern held for it, and plays each sound
   of the click in its longest version that ends before then; if none does, the shortest. At
   120 BPM the Clave plays whole, at 250 BPM its 181 ms version, at 900 BPM its 45 ms one.

4. **What tickwave cannot know yet cuts, with a fade.** A tempo or a pattern set after a click
   started can bring the next click sooner; a preset started with `At::Now` too. Then the next
   click stops the one sounding, which fades out over **1.5 ms** from there. A click that Mute
   bars/beats silences counted as a click when the one before chose its version, which then
   plays shorter than it could.

5. **`setSound()` prepares, `play()` takes.** The versions are made in `setSound()`, on the
   control thread, and `play()` puts in use the sound last prepared, so Play does not wait for
   them. A `Metronome` has its default sound prepared from the start. An invalid sound throws
   and leaves the one prepared before.

6. **Memory, not disk.** The versions live in RAM, in the `ClickLibrary`, for as long as the
   sound is in use. Halving makes them all together at most twice the whole sound: a 2-second
   sound at 48 kHz takes about 770 KB with its versions, the three sounds about 2.3 MB. The
   synthesised default click, 30 ms, takes about 11 KB each. Nothing is kept between launches:
   the app calls `setSound()` again at launch (ADR-0031).
   *Superseded by [ADR-0038](0038-prepared-sound-kept-between-launches.md):* the app keeps the
   prepared sound in its cache, as bytes tickwave gives it, and hands them back at launch.

## Consequences

- No voice stealing, so no accent can be lost to it, and the sum of clicks never grows with the
  tempo. `Metronome::kMaxVoices` is 4: the click sounding and those still fading out where a
  click cut them. Clicks whose end falls inside the block are mixed as soon as the next click is
  scheduled, so 4 hold at any block size, also 240 clicks in one block.
- A sound longer than the gap is no longer heard whole: its tail is squeezed. A long ring,
  such as an open hi-hat, at a fast tempo sounds like a shorter instrument, not a cut one.
- From just over the sound's length down, the version heard can be up to half the gap shorter
  than the gap: at 200 BPM (300 ms) the Clave plays its 181 ms version.
- `render()` still allocates nothing and locks nothing (R2): the versions are plain float arrays
  made before the run; choosing one is a loop over at most a dozen lengths.
- `fitLength()` is in `tickwave` (`include/tickwave/FitLength.hpp`), next to `shiftPitch`.
- Implemented on today's input, the synthesised `ClickConfig`; recorded sounds come with
  ADR-0028 and ADR-0031, and get their versions the same way. Making the versions in `setSound()`
  is the part of ADR-0031 item 3 done now; the threads of ADR-0031 item 4 are not.
- Documents changed with this ADR: ENGINE §5 and §11, TESTING §3, REQUIREMENTS (decisions table), the ADR
  index; in tickwave, the README, PROPERTIES-1 (§1, §5.2, §6, §13.1, §13.3, C4) and
  `third_party/signalsmith/README.md`.

## Alternatives considered

| Option | Rejected because |
|---|---|
| Keep the voice pool, 16 or 64 voices | Clicks pile up at fast tempos, and stealing can drop an accent (PROPERTIES-1 C4) |
| One channel, cutting each sound where the next click comes | Ends the sound on an edge: the Clave is still at about −30 dB at 66 ms |
| Only two lengths: the whole sound and one for 900 BPM | From the sound's length to 900 BPM everything plays the 900 BPM one: the Clave at 170 BPM would last 66 ms of the 350 it has room for |
| A version for every tempo, or made while playing | Many more versions, or Signalsmith on the audio thread (R2) |
| Squeeze the whole sound, attack included | The attack loses its edge; it is what makes a click a click |
