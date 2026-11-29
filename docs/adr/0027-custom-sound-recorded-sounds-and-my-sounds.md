# ADR-0027 — Custom sound plays a recorded sound per role, treated as C4, and the user can add their own

- **Status:** Accepted; open point 1 settled by [ADR-0028](0028-sound-reaches-tickwave-decoded.md),
  open point 2 listed below
- **Date:** 2026-11-13
- **Platform:** Common, Android
- **Supersedes:** the synthesised tone of Custom sound in [PREFERENCES](../PREFERENCES.md#custom-sound)
  (*Custom sound*), [ENGINE §5](../ENGINE.md) (*Synth voice*), [ADR-0013](0013-open-source-and-licensing.md)
  §4 ("Custom sounds need no assets"), REQUIREMENTS (`SN-2` and *Sound assets*), UI-SPEC §4.4 and
  [views.md](../UI/views/views.md) 5.2.2.
- **Amends:** [ADR-0023](0023-previews-only-while-stopped.md) item 7 (where Custom sound's ▶ buttons
  are, and what else plays a preview).
- **Amended by:** [ADR-0029](0029-custom-sound-length-per-role-to-uncut.md): each role has its own
  length, from 5 ms to uncut, in place of the one length of item 1.
  [ADR-0030](0030-pitch-keeps-length-signalsmith-stretch.md): changing the pitch keeps the length
  (item 2); the pitch runs from C1 to C7, and every role starts at C4, uncut (item 1).
  [ADR-0032](0032-custom-sound-saved-as-sets.md): Custom can be saved as one of My sets, and
  deleting a sound also sends the roles of My sets that used it to their default (item 8).
- **Builds on:** [ADR-0026](0026-sound-sets-ogg-vorbis.md) (Ogg Vorbis, `decodeOgg`, decoded once
  at load), [ADR-0018](0018-sound-changes-at-next-start.md) (the sound changes at the next start),
  [ADR-0013](0013-open-source-and-licensing.md) (asset provenance) and
  [ADR-0005](0005-engine-module-has-no-android.md) (tickwave has no Android dependency).

## Context

Custom sound was a synthesised tone: a pitch per role (accent, beat, subdivision), 200 to
4 000 Hz, and one length for the three. No audio files were involved.

The owner wants each role of Custom to play a recorded sound chosen from a list, keeping the
pitch sliders and the length, and wants users to be able to add their own sounds and delete them.
A pitch in Hz only means something for a recorded sound if the app knows what pitch the recording
is. Most percussion has no clear note at all.

## Decision

1. **Custom sound has, per role, a recorded sound and a pitch**, and one length for the three. The
   pitch keeps its range and its defaults: 200 to 4 000 Hz; accent 2 000, beat 1 000,
   subdivision 750. The length keeps its own: 5 to 200 ms, 30 by default.
   *Superseded by [ADR-0029](0029-custom-sound-length-per-role-to-uncut.md):* each role has its
   own length, 30 ms by default, from 5 ms to uncut, which plays the whole sound.
   *Superseded by [ADR-0030](0030-pitch-keeps-length-signalsmith-stretch.md):* the pitch runs from
   C1 to C7 (32.70 to 2 093.00 Hz), and every role starts at C4 and uncut.

2. **Every sound is treated as C4 (261.63 Hz, with A4 at 440 Hz).** At C4 a sound plays as
   recorded. Any other pitch plays it faster or slower by `Hz / 261.63`: an octave up plays it
   twice as fast and half as long. The screens say "the app treats your sound as C4", not "your
   sound must be in C4": a hi-hat or a snare has no note, and for it C4 simply means "as
   recorded". Every frequency on screen shows the nearest note in parentheses: `440 Hz (A4)`.
   *Superseded by [ADR-0030](0030-pitch-keeps-length-signalsmith-stretch.md), for the speed:*
   another pitch moves the sound up or down and keeps its length, with Signalsmith Stretch. C4 is
   still "as recorded".

3. **The length cuts the sound** after its pitch change, with a short fade so the cut does not
   click. A sound shorter than the length ends on its own.

4. **The list has three groups**, in this order: **My sounds** (the user's own), **Metronome** and
   **Drum kit** (built in). The built-in sounds, 5 and 45, are the ones the owner listed and
   views 5.2.2 shows. They ship as mono Ogg Vorbis in the app's assets
   (ADR-0026); the Metronome group is made by `tickwave/sounds/generar.py`. The default is Knock,
   from Metronome, in all three roles.

   *Changed on 2026-11-29: the groups had 9 and 44 sounds. The owner took Std Snr 1, Std Kick,
   Hi-Hat Closed, Hi-Hat Foot and Hi-Hat Half-Open out of Metronome, as drum sounds. The Drum kit
   already had its own recording of each but Hi-Hat Foot, which moved to it as 034, after the
   808 hats. The default subdivision is now the Drum kit's Hi-Hat Closed. Clave ff
   was renamed Clave, with the id `metronome.clave`.*

   *Changed again on 2026-11-29: Metronome had 4 sounds. The owner added five made from scratch
   by `tickwave/sounds/generar.py`, with no recording: Woodblock, which goes first, then the
   four before (Clave, Wittner, Cow Bell, Templeblock hi), then Marimba, Beep, Ping and Knock.
   They are tuned to C4 like the rest. The ids do not change with the order, which is only the
   files' number. Woodblock is also the accent's default now, in place of Clave.*

   *Changed by [ADR-0047](0047-built-in-sets-are-the-metronome-sounds-at-three-pitches.md) on 2026-11-29: Metronome had 9 sounds. The four recordings,
   Clave, Wittner, Cow Bell and Templeblock hi, are removed, as they appear to come from another
   app. Metronome keeps the five made by `generar.py`, numbered 000 to 004: Knock, Woodblock,
   Marimba, Beep and Ping. The defaults are Knock in all three roles, in place of Woodblock,
   Wittner and Hi-Hat Closed.*

5. **Choosing a sound.** A tap on a role's sound opens a sheet with the three groups. A tap on a
   sound chooses it and plays it with that role's pitch and the length, as the run will play it.
   The sheet stays open to try others, and a tap outside closes it. My sounds ends with a row that
   opens the My sounds screen. Choosing a sound selects Custom, as moving a slider does, and the
   change is heard at the next start (ADR-0018).

6. **My sounds is its own screen**, a row of the Sound group in Preferences under Custom sound
   (views 5.2.13). It explains the C4 rule, lists the user's sounds with their length, a ▶ that
   plays each one as recorded, and a delete button, and has a + that opens Android's file picker
   (`ACTION_OPEN_DOCUMENT`, so no storage permission).

7. **What can be added:** an Ogg Vorbis file of at most 1 MB that decodes to at most 2 seconds.
   A stereo file is mixed down to one channel. The app copies it into its private storage under a
   fresh id; its name is the file's name without the extension, with " (2)", " (3)"… added when
   that name is already taken. A file that is not Ogg Vorbis, is broken, too big or too long is
   refused with a message that says which, and nothing is copied. No path is ever made from the
   file's name or contents.

8. **Deleting** removes the file and the row at once, with Undo in a snackbar. A role that used
   the sound goes back to its default sound, in the same write that removes the sound from the
   list. *Amended by [ADR-0032](0032-custom-sound-saved-as-sets.md):* so does every role of My
   sets that used it.

9. **The sound is still global** (REQUIREMENTS, *Sound: per preset or global*). A `.metronomy` file
   carries no sound, so My sounds never travel in one; Android backup carries them, with the
   preferences. A sound that is missing when the app loads, such as one whose file a restore did
   not bring, plays as its role's default.

10. **tickwave keeps nothing.** It has no storage of its own: the app reads the files, keeps the
    list and the choices, and gives tickwave the sound before each start. The app reads the bytes
    and decodes them on the IO thread with `decodeOgg`, as for the sound sets (ADR-0026). How the
    `Metronome` receives a decoded sound with its pitch and length: [ADR-0028](0028-sound-reaches-tickwave-decoded.md).

## Consequences

- Custom no longer synthesises anything. Every sound the app plays is a recorded one, and the
  engine's voices are all sample voices (ENGINE §5). tickwave's `ClickLibrary` still synthesises
  until the open point below is settled.
- The built-in sounds are third-party audio unless they were made by the project. Each needs its
  row in `ASSETS.md` with source, licence and author before release (`DI-5`, a release blocker),
  and none may come from another app (`DI-6`). ADR-0013 §4's "no third-party audio at all" holds
  only if they are self-made or CC0. **Their origin is not recorded yet.** One of them is named
  after a metronome brand (Wittner).
- The sounds the user adds are not bundled, so `DI-5` does not apply to them.
- With the default pitches, the accent plays its sound 7.6 times faster than recorded (about three
  octaves up), the beat 3.8 times and the subdivision 2.9 times. The defaults were chosen for the
  synthesised tone and kept on purpose (item 1).
- Pitch and sample-rate conversion are one step: the sound is resampled once, at load, by
  `(file rate / device rate) × (Hz / 261.63)`. Nothing changes pitch on the audio thread.
  *Both superseded by [ADR-0030](0030-pitch-keeps-length-signalsmith-stretch.md): the defaults are
  C4, and the pitch is changed first, keeping the length, then the rate is converted.*
- Every sound in use is decoded and resident before `play()` (ENGINE §3). The list in the sheet
  needs no decoding; a preview decodes its sound on the IO thread first.
- `decodeOgg` accepts mono only (ADR-0026). Item 7 needs it, or the app, to mix a stereo file down.
  *ADR-0028 item 7: `decodeOgg` mixes down when asked.*
- Documents changed with this ADR: REQUIREMENTS (`SN-2`, `SN-9`, the decisions table), PREFERENCES
  (*Sound set*, *Custom sound*, *My sounds*), DATA-FORMAT (§1, §3, §3.2, §5), DOMAIN §1, ENGINE
  (§2, §5), UI-SPEC (§1, §4.4, §9), TESTING (§2.4, §3, §7), views.md (5.2, 5.2.2, 5.2.13, §0, §11,
  §14), the mocks 5.2, 5.2.2 and 5.2.13, ADR-0013 and ADR-0023 (amended) and the ADR index. In
  tickwave, PROPERTIES-1 (`customAccentHz` and the rest of §5, C9) still describes the synthesised
  tone and is to be updated with the open point below. *Updated with ADR-0028.*

## Open points

1. ~~**How tickwave receives the sound** (PROPERTIES-1 C9, which ADR-0026 left half open): what the
   app gives `setSound()`, `preview()` and `previewSet()` — the decoded sound with its pitch and
   length, or a sound already converted — and who does the conversion, the mix-down of a stereo
   file and the cut with its fade.~~ Settled by [ADR-0028](0028-sound-reaches-tickwave-decoded.md):
   the app gives the decoded sound with its pitch and length, and tickwave does the rest.
2. **The origin of the built-in sounds**, for `ASSETS.md` (`DI-5`, `DI-6`).

## Alternatives considered

| Option | Rejected because |
|---|---|
| Keep the synthesised tone and add recorded sounds as a second kind of Custom | Two kinds of Custom to explain and to store, for a tone that the built-in sets already cover |
| Ask the user to tune each file to C4 ("must be in C4") | Most percussion has no note, so the rule could not be met; "treated as C4" always holds |
| Let the user say which note each of their sounds is | More to explain and to store, for a gain only on pitched sounds; C4 with the pitch slider gets the same result by ear |
| Pitch in semitones from the recording instead of Hz | The owner kept the Hz sliders and their range |
| A narrower pitch range for recorded sounds (C3 to C6) | The owner kept 200 to 4 000 Hz |
| Add and delete inside the sheet only, with no screen | No room to explain the C4 rule and the limits; a screen of its own is easier to find from Preferences |
| Carry My sounds in `.metronomy` files (a zip, as ADR-0010 anticipated) | The sound is global and not part of a preset, so no preset needs it |
