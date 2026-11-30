# ADR-0029 — Each sound of Custom has its own length, from 5 ms to uncut

- **Status:** Accepted; implemented in tickwave (2026-11-28)
- **Date:** 2026-11-13
- **Platform:** Common
- **Supersedes:** the one length shared by the three sounds, 5 to 200 ms, of
  [ADR-0027](0027-custom-sound-recorded-sounds-and-my-sounds.md) (item 1) and of
  [ADR-0028](0028-sound-reaches-tickwave-decoded.md) (`SoundSet.lengthMs`, items 1 and 6).
- **Amends:** [ADR-0023](0023-previews-only-while-stopped.md) item 7: the length's own ▶ goes.
- **Amended by:** [ADR-0030](0030-pitch-keeps-length-signalsmith-stretch.md): the pitch no longer
  changes the length, so the end of the slider is the sound's own length (item 3); each length
  starts uncut (item 1); `kMaxLengthMs` is 2 000 (item 7). Items 2, 4, 5 and 6 stand.
- **Builds on:** ADR-0027 (a recorded sound per role, treated as C4, cut after its pitch change),
  ADR-0028 (the app gives tickwave each sound decoded; `setSound()` resamples and cuts) and
  [ADR-0018](0018-sound-changes-at-next-start.md) (the sound changes at the next start).

## Context

Custom sound had one length for its three sounds, 5 to 200 ms, 30 by default, kept from the
synthesised tone it replaced. Since ADR-0027 each role plays a recorded sound, and recorded sounds
differ: a hi-hat rings for a few hundred milliseconds, a rim tap is over in a few dozen. One length
cuts them all the same, and 200 ms never lets a long sound ring out.

The owner wants each sound to have its own length, from 5 ms up to the whole sound, with the
length of the whole sound shown at the end of the slider.

## Decision

1. **Each role has its own length**: accent, beat and subdivision, each under its own pitch.
   Three preferences, `custom_accent_length_ms`, `custom_beat_length_ms` and
   `custom_subdivision_length_ms`, replace `custom_length_ms`. Each keeps 30 ms by default.
   Nothing has shipped, so there is nothing to migrate.

2. **The slider runs from 5 ms to uncut.** Its right end plays the whole sound and shows how long
   that is, at the end of the slider and as the value while the knob sits there:
   `24 ms (uncut)`. Uncut is stored as `0`; anywhere else the slider stores whole milliseconds.

3. **The whole sound is measured at its pitch**, because the cut comes after the pitch change
   (ADR-0027 item 3): its recorded length × 261.63 / Hz. A 400 ms recording at 523 Hz (C5) lasts
   200 ms, so its slider runs from 5 ms to `200 ms (uncut)`. Moving the pitch moves that end; a
   length in milliseconds stays put, so its knob moves along the slider.
   *Superseded by [ADR-0030](0030-pitch-keeps-length-signalsmith-stretch.md):* the pitch keeps the
   length, so the end is the recorded length and does not move with the pitch: Knock reads
   `180 ms (uncut)` at any pitch.

4. **A length longer than the sound plays it whole**, and the slider reads uncut. The length is
   kept: lowering the pitch again, or choosing a longer sound, brings the cut back. Choosing
   another sound keeps the length as it is: 30 ms stays 30 ms, and uncut stays uncut. A sound
   that lasts 5 ms or less at its pitch has nothing to cut, and its slider stays at uncut.

5. **The screen takes each sound's length from the decoded sound**, frames ÷ rate, which the app
   keeps in its cache by id (ADR-0028 item 8). The three chosen sounds were decoded for the last
   start, and a sound tapped in the sheet is decoded for its preview anyway.

6. **Each role's ▶ plays its sound with its pitch and its length.** The length's own ▶, which
   played the beat, goes with the shared slider.

7. **In tickwave, `lengthMs` moves from `SoundSet` to `ClickSound`**, and its range becomes 0 or
   5 to 3 000 ms. 3 000 covers the longest sound: 2 seconds (ADR-0027 item 7) played at 200 Hz
   lasts 2.6 s. `setSound()` cuts each sound at its own `lengthMs`, with the same fade (ADR-0028
   item 3); a length longer than the prepared sound leaves it whole. `setSound()` throws, and the
   previews return `false`, when a `lengthMs` is neither 0 nor 5–3 000.

   ```cpp
   constexpr float kMinLengthMs = 5.0f, kMaxLengthMs = 3000.0f;

   struct ClickSound {                                      // what one click type plays
       std::shared_ptr<const DecodedSound> sample;          // never null
       float hz = kC4Hz;                                    // kC4Hz: as recorded
       float gain = 1.0f;                                   // not validated
       float lengthMs = 0.0f;                               // 0: whole; 5–3 000: cut, with a fade
   };

   struct SoundSet {                                        // the three sounds of a run
       int sampleRate = 48000;                              // the output's rate
       ClickSound accent, beat, subdivision;                // no length of its own any more
   };
   ```

Example, with the three sounds decoded as in ADR-0028:

```cpp
tickwave::SoundSet custom;
custom.sampleRate  = 48000;
custom.accent      = { .sample = knock,     .hz = 2000.0f, .lengthMs = 30.0f };  // cut at 30 ms
custom.beat        = { .sample = woodblock, .hz = 1000.0f, .lengthMs = 30.0f };
custom.subdivision = { .sample = beep,      .hz =  750.0f };                     // 0: uncut
met.setSound(custom);                                                          // heard at the next play()
```

## Consequences

- Three keys in place of one. The screen gains two sliders and scrolls on a phone (views 5.2.2).
- The end of each length slider depends on the sound and its pitch, so the screen redraws it when
  either changes.
- **Long sounds overlap.** An uncut sound rings into the clicks after it. tickwave has 16 voices
  and steals the oldest (ENGINE §5): at 240 BPM with four clicks per beat, 16 clicks a second, an
  uncut 1-second sound fills all 16, and each new click cuts the oldest short. The 200 ms top
  kept this away; now the user chooses. *Superseded by
  [ADR-0037](0037-one-channel-sounds-prepared-in-lengths.md): one click sounds at a time, so
  sounds no longer pile up. Each click plays the longest version of its sound that ends before
  the next click; only a click that comes sooner than planned cuts the one sounding, with a
  1.5 ms fade. `Metronome::kMaxVoices` is 4: the click sounding and those still fading out.*
- A new preview cuts the one sounding with no fade (ADR-0023 item 4). An uncut preview can last
  up to 2.6 s, so a second tap is more likely to land while the first still sounds.
- Memory does not change: a prepared sound is never longer than the whole sound, which ADR-0028
  already counted.
- Implemented in tickwave on 2026-11-28 (item 7): each `ClickSound` has its own `lengthMs`, 0 or
  5 to 2 000 ms (ADR-0030), cut with a 2 ms fade, and a length longer than the sound leaves it
  whole (`tickwave/tests/SoundTest.cpp`). The sliders and the ▶ (items 2, 5 and 6) are the app's
  and come with it.
- Documents changed with this ADR: PREFERENCES (*Custom sound*), DATA-FORMAT §3, REQUIREMENTS
  (`SN-2` and the decisions table), UI-SPEC §4.4, ENGINE §5, TESTING §3, views.md 5.2.2, the mocks
  5.2 and 5.2.2, ADR-0023, ADR-0027 and ADR-0028 (notes) and the ADR index; in tickwave,
  PROPERTIES-1 (§5, §5.2, §6, §13.3, §14).

## Alternatives considered

| Option | Rejected because |
|---|---|
| One length for the three (ADR-0027) | The owner wants each sound to have its own; a rim tap and a hi-hat need different cuts |
| Keep the top at 200 ms | A long sound, such as a crash or an 808 kick, could never ring out |
| One fixed top for every sound, such as 2 000 ms | For a short sound most of the slider would do nothing: a 100 ms sound would use about 5 % of it |
| The top at the recorded length, before the pitch | The cut comes after the pitch change, so the part above the length at that pitch would do nothing: at the default 2 000 Hz, 87 % of the slider |
| A separate Uncut switch per role | One more control per role, for what the end of the slider already says |
| The length as a percentage of the sound | What is heard, and what tickwave takes, is milliseconds; a percentage would change meaning with every change of pitch or sound |
