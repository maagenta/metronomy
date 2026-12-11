# ADR-0066 — Each sound has its own base pitch: the drums are kept as recorded, and an imported sound's pitch is detected

- **Status:** Accepted; implemented in tickwave and the web app on 2026-12-09, not yet committed. Not
  yet in the native apps, which have no custom sound code.
- **Date:** 2026-12-09
- **Platform:** Common (tickwave, the bridge, the web app); Android and iOS later
- **Supersedes:** [ADR-0060](0060-drum-kit-from-fluid-r3-mit.md) decision 2 (all drums moved to C4).
  In [ADR-0027](0027-custom-sound-recorded-sounds-and-my-sounds.md) item 2, "every sound is treated
  as C4". In [ADR-0030](0030-pitch-keeps-length-signalsmith-stretch.md) item 1, "every role starts at
  C4" and the range C1 to C7 for every sound, with the slider centred on each sound's base.
- **Amends:** [ADR-0038](0038-prepared-sound-kept-between-launches.md): `kPrepareVersion` is 2, and
  the base of a sound is part of what is prepared.
- **Builds on:** ADR-0030 (`shiftPitch` keeps the length), ADR-0032 (My sets keep three roles),
  [ADR-0047](0047-built-in-sets-are-the-metronome-sounds-at-three-pitches.md) (the Metronome sounds
  and their sets are unchanged: their base stays C4).
- **Amended by:** [ADR-0068](0068-metronome-sounds-at-a5-woodblock-default.md): the Metronome sounds' base is A5, and their range A2 to A8 (items 1
  and 3).

## Context

ADR-0060 moved every drum to C4. The drums sound wrong at C4: the hi-hats and cymbals were moved
about four octaves down, which smeared them, and raising them later cannot bring back what was lost.
A hi-hat has no note, but the drums that have a pitch, kicks, toms and snares, have one, and the
render measured it and then threw it away. Each sound should play as recorded, and the slider should
start from the pitch it was recorded at.

Imported sounds (My sounds, ADR-0027) were always treated as C4, so a recorded kick and a recorded
hi-hat behaved alike. The app has no way to know the pitch of a file a user adds.

## Decision

1. **Each sound has a base: the pitch it was recorded at.** The Metronome sounds are C4, as they were;
   they were not measured. *Amended on 2026-12-10 by [ADR-0068](0068-metronome-sounds-at-a5-woodblock-default.md): they are made at A5, their base.* A Drum kit sound's base is measured by `tickwave/sounds/render_drums.py`
   and written to `drums/pitches.json`. An imported sound's base is detected when it is added (item 5).
   A sound with no clear pitch has a base too: the lowest peak it has, for the drums; C4 for an import.

2. **The drums are kept as recorded.** `render_drums.py` no longer shifts any sound. It writes each one
   as the SoundFont has it, cut and normalized, and measures its base. The base is the lowest strong
   peak (within 3 dB of the loudest, over the first 250 ms, with parabolic refinement).

3. **A role plays at its pitch, relative to the sound's base.** `shiftPitch(sound, hz, base)` changes
   the pitch by `hz / base`, keeping the length. At `hz == base` the sound is untouched, so a sound
   plays as recorded at its own base. A sound's pitch is kept within three octaves either side of its
   base, from `base / 8` to `base * 8`, and within the scale C1 to C9 (33 Hz to 8 372 Hz). The Metronome
   sounds keep the range they had, C1 to C7. *Amended by [ADR-0068](0068-metronome-sounds-at-a5-woodblock-default.md): three octaves either side of A5, A2
   to A8, like every other sound.*

4. **The pitch slider is one fixed scale, C1 to C9, the same notes at the same places for every sound.**
   A notch marks the sound's base at its own note; the sound's playable range, three octaves either side of
   the base and within the scale, is the part the knob can reach. (This replaces the centred slider first
   written here, which moved its notes for each sound.) Choosing a sound sets its
   pitch to the base, so the sound plays as recorded until the slider moves. Saved pitches are still
   pitches in Hz, so a saved setting plays at the same pitch as before; only the sound it shifts has
   changed.

5. **An imported sound's base is detected once, when it is added, and can be corrected.** The My sounds screen's **Set pitch** sheet sets it on a log slider from 20 Hz to 8 kHz. tickwave's `detectPitch` gives the
   pitch and the flatness (0 for a pure tone, near 1 for noise: the same measure as the script). The
   app takes the pitch as the base unless the flatness is at or above 0.6 (`NO_CLEAR_PITCH`) or no
   pitch was found; then the base is C4. The base is stored with the sound in My sounds (DATA-FORMAT
   §3.2).

6. **The prepared sound includes the base.** The key of the prepared sound contains each role's base,
   and `kPrepareVersion` is 2, so kept bytes from version 1 are prepared again (ADR-0038).

7. **The detector is in tickwave, once.** The app calls it through the bridge (`tw_sample_detect`).
   The render script measures with its own copy of the same method, and a check compares the two on
   the 45 drum files: within 1.5 cents for 44 of them, and 6.5 cents for Sticks, a 0.18 s sound in a
   lossy file.

## Consequences

- The drums play as they were recorded. The hi-hats and cymbals no longer change when a drum is set,
  until the slider moves.
- The bases of kicks and snares are measured, not heard. Their flatness is 0.1 to 0.3 for kicks and
  about 0.7 for snares, so a snare's base is its body tone, not a clean pitch. The bases are not yet
  checked by ear.
- A user's own file is measured by a simple method, not a tuner: a loop, a chord or a noise can get a
  base that means little. The flatness rule catches the noisy ones only.
- My sounds added before this change have no base and are C4, as they were.
- The web app's `my_sounds` entries gain `base_hz`, and `custom_*_hz` may now be above C7 or below C1
  (the prefs clamp is 1 to 20 000 Hz; each sound's own range applies where it plays).
- The native apps are unchanged until they have custom sounds; then they use the same bridge
  functions.
- The mockups of Custom sound and My sounds were updated in their words; their Knock slider is already
  right, since the Knock's base is C4. The Recorded pitch sheet has no mockup of its own yet.

## Alternatives considered

| Option | Rejected because |
|---|---|
| Keep every sound at C4, with the drums' hi-hats and cymbals as they are | They sound wrong; a shift of four octaves destroys them |
| Clamp each pitch to C1 to C7 and keep the fixed slider | A sound recorded above C7 (several hi-hats) would not play as recorded at its default |
| A slider in cents relative to the base | Changes what a saved pitch means: a saved 440 Hz would no longer play at 440 Hz |
| Detect the pitch of imports in the app only, in Swift or Kotlin or JavaScript | Three copies of the method; tickwave is the one place for it, and the render script uses the same method |
| Store the base in `RoleSound` (My sets' roles) | Duplicates what the sound holds; a My set's roles keep the three sounds and their pitches only |
