# ADR-0047 — The built-in sound sets are the Metronome sounds at three pitches; the recordings of unknown origin are removed

- **Status:** Accepted; not implemented (the sounds are in `tickwave/sounds/metronome`). Items 2, 3
  and 5 amended by [ADR-0068](0068-metronome-sounds-at-a5-woodblock-default.md): the sounds are at A5, the sets at E6, A5 and E5, and Woodblock is the default
- **Date:** 2026-11-29
- **Platform:** Common
- **Supersedes:** in [ADR-0026](0026-sound-sets-ogg-vorbis.md), item 1: a set no longer has three
  files of its own, rendered by a script at 44.1 and 48 kHz. Items 2 to 4 (decoded once at load,
  with stb_vorbis, in `tickwave_ogg`) still hold, for the sounds the sets use.
- **Amends:** [ADR-0027](0027-custom-sound-recorded-sounds-and-my-sounds.md) item 4 (the Metronome
  group and Custom sound's defaults); [ADR-0013](0013-open-source-and-licensing.md) §4 (the sets
  are still self-made, through their sounds); the built-in set of
  [ADR-0028](0028-sound-reaches-tickwave-decoded.md)'s example and the consequence of
  [ADR-0030](0030-pitch-keeps-length-signalsmith-stretch.md) that a set is never processed;
  [ADR-0032](0032-custom-sound-saved-as-sets.md) item 6 (the default set is now `knock`).
- **Builds on:** ADR-0027 (every built-in sound treated as C4), ADR-0030 (`shiftPitch` keeps the
  length), [ADR-0032](0032-custom-sound-saved-as-sets.md) (a set is three roles, each a sound, a
  pitch and a length), [ADR-0038](0038-prepared-sound-kept-between-launches.md) (the prepared sound
  kept between launches).

## Context

`SN-1` asks for built-in sound sets, each with three sounds, accent, beat and subdivision, told
apart by pitch or timbre and not only by volume. The documents said how the sets ship (three Ogg
Vorbis files each, rendered by a script, ADR-0026) but not which sets there are. REQUIREMENTS named
wood block, beep, cowbell, hi-hats, kick and snare, djembe; view 5.2.1 showed six names that were
not fixed. Neither the script nor any file existed.

Custom sound's Metronome group had nine sounds. Four of them were recordings that appear to come
from another metronome app: their originals sit in a folder unpacked from that app's package, and
nothing says they may be shipped (`DI-5`, ADR-0013). The other five, Knock, Woodblock, Marimba, Beep and Ping, were made from scratch on
2026-11-29 by `tickwave/sounds/generate.py`, with no recording.

The owner wants one built-in set per Metronome sound. Each set's three roles can then be the same
sound at three pitches, which tickwave already does for Custom sound (ADR-0030).

## Decision

1. **The four recordings are removed** from the Metronome group. The group keeps its five
   self-made sounds, numbered 000 to 004: Knock, which goes first, Woodblock, Marimba, Beep and
   Ping. The Drum kit stays as it is, as the owner chose; its origin is still to be recorded
   before release (ADR-0013). *Replaced and recorded
   on 2026-12-05 by [ADR-0060](0060-drum-kit-from-fluid-r3-mit.md).*

2. **One built-in set per Metronome sound**, in the group's order: Knock, Woodblock, Marimba, Beep
   and Ping, with the ids `knock`, `woodblock`, `marimba`, `beep` and `ping`. **Knock is the
   default**, in place of Woodblock, as the owner chose: the sound Custom sound starts with too.
   *Amended on 2026-12-10 by [ADR-0068](0068-metronome-sounds-at-a5-woodblock-default.md): Woodblock is the default.*

3. **Each set is its sound at three pitches**: the accent a fifth up, G4 (392.00 Hz); the beat as
   it is, C4; the subdivision a fourth down, G3 (196.00 Hz), an octave under the accent. Every role
   is uncut and at gain 1. The roles are told apart by pitch, as `SN-1` asks. The owner chose the
   fifth over the octave (C5, C4, C3): the smaller shift blurs the attack less.
   *Amended on 2026-12-10 by [ADR-0068](0068-metronome-sounds-at-a5-woodblock-default.md): the sounds are made at A5, so the sets play E6, A5 and E5,
   the same intervals.*

   ```cpp
   // The Marimba set: the sound Custom sound lists, at three pitches
   auto marimba = cache.get("metronome.marimba");
   met.setSound({
       .sampleRate  = 48000,
       .accent      = { .sample = marimba, .hz = 392.00f },  // G4
       .beat        = { .sample = marimba },                 // C4: as it is, untouched
       .subdivision = { .sample = marimba, .hz = 196.00f },  // G3
   });
   ```

4. **A set has no files of its own.** It is a sound and three pitches, written in the app's code:
   like one of My sets (ADR-0032) that ships with the app. It is prepared as Custom sound is:
   `setSound()` shifts the accent and the subdivision with `shiftPitch` and leaves the beat
   untouched, and ADR-0038 keeps the result between launches.

5. **Custom sound's defaults are Knock in all three roles**, at C4 and uncut, as the owner chose,
   in place of the defaults before. *Amended on 2026-12-10 by [ADR-0068](0068-metronome-sounds-at-a5-woodblock-default.md): Woodblock at A5.*

## Consequences

- No sound set files, no rendering script and no pair of rates: the Metronome files are 44.1 kHz,
  and `setSound()` converts them to the output's rate, as it does for Custom sound (ADR-0028).
- Choosing a built-in set costs two `shiftPitch` calls, a few milliseconds each (ADR-0030), once;
  ADR-0038 keeps the prepared sound between launches.
- At its defaults, Custom sound's three roles sound alike: Knock at C4 in each. They are told apart
  once a pitch is moved or another sound chosen.
- A saved preference naming a removed sound falls back to its role's default, as
  DATA-FORMAT §3 says for any unknown id. No published version has them, so nothing else is needed.
- Documents changed with this ADR: REQUIREMENTS (`SN-1` and the Sound assets row), PREFERENCES
  (Sound set, Custom sound), DATA-FORMAT §1, §3 and §3.2, ENGINE §5, TESTING §3, ADR-0013, ADR-0026,
  ADR-0027, ADR-0028, ADR-0030, ADR-0032, the ADR index, views.md, and the views 5.2, 5.2.1,
  5.2.1.1, 5.2.2, 5.2.2.1 and 5.2.8 to 5.2.11; in tickwave, `sounds/` and PROPERTIES.

## Alternatives considered

| Option | Rejected because |
|---|---|
| Three files per set, rendered by a script (ADR-0026) | The sets would repeat sounds the app already ships; one set per Metronome sound needs only a pitch per role |
| An octave between the roles (C5, C4, C3) | A bigger shift, which blurs the attack more; the owner chose the fifth |
| Keep the four recordings | They appear to come from another app, and nothing says they may be shipped (`DI-5`) |
| Sets of other timbres (kick and snare, hi-hats, djembe) | The owner chose one set per Metronome sound |
