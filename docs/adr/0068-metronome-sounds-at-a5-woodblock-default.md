# ADR-0068 — The Metronome sounds are made at A5, Knock and Woodblock are remade, and Woodblock is the default

- **Status:** Accepted; implemented in tickwave's sounds, `tickwave-cli`, the web app and the Android app
  on 2026-12-10
- **Date:** 2026-12-10
- **Platform:** Common (tickwave's sounds, the web app, Android; iOS when it has sound code)
- **Amends:** [ADR-0047](0047-built-in-sets-are-the-metronome-sounds-at-three-pitches.md) item 2
  (the default set is `woodblock`, not `knock`), item 3 (the sets play E6, A5 and E5, not G4, C4
  and G3) and item 5 (Custom sound's defaults are Woodblock at A5).
  [ADR-0066](0066-each-sound-has-its-own-base-pitch-drums-as-recorded.md) item 1 (the Metronome
  sounds' base is A5, not C4) and item 3 (their range is three octaves either side of A5, A2 to
  A8, not C1 to C7).
- **Builds on:** ADR-0030 (`shiftPitch` keeps the length), ADR-0066 (each sound has a base; at its
  base it plays as recorded)

## Context

The five Metronome sounds (Knock, Woodblock, Marimba, Beep and Ping) were synthesized at C4,
261.63 Hz, by `tickwave/sounds/generate.py`. C4 is low for a metronome:

- Phone speakers give little below 300 to 500 Hz, so a click at C4 sounds weak and dull there.
- Most instruments, voices and the bass have their strength below 1 kHz, so a low click is masked by
  the music it should be heard over.
- A metronome is usually heard around 800 Hz to 1.2 kHz, with a short attack that reaches the
  ear's most sensitive band, 2 to 4 kHz. A tone that stays in that band sounds shrill, so the base
  stays below it.

The owner also did not like Woodblock's sound, wanted a much drier Knock, and listened to several
versions of each at A5 before choosing.

## Decision

1. **The Metronome sounds are made at A5 (880 Hz)**, not shifted there: `generate.py` synthesizes
   each one at that pitch (`BASE = 880.0`), so they sound clean. Their base is A5. A is the note
   instruments tune to, so the click sits well with what is played.

2. **Woodblock is remade as a mallet strike**: a pulse of half a sine, 0.6 ms, through three
   resonant band-passes at 1, 2.65 and 4.4 times the base (q 60, 35 and 20). It lasts 180 ms, not
   300 ms.

3. **Knock is remade as a very dry tick**: two decaying sines (1 and 2.1 times the base, 6 and 3 ms)
   and a burst of noise around 3 kHz. It lasts 40 ms, not 180 ms. Marimba, Beep and Ping keep
   their design, at A5.

4. **The sets work as before, from the new base**: the accent a fifth up, E6 (1 318.51 Hz); the
   beat at the base, A5 (880 Hz), as recorded; the subdivision a fourth down, E5 (659.26 Hz).

   ```ts
   // apps/web/src/shared/sounds.ts
   accent:      playRole(prefs, { sound: builtIn.sound, hz: E6_HZ, length_ms: 0 }),
   beat:        playRole(prefs, { sound: builtIn.sound, hz: A5_HZ, length_ms: 0 }),  // as recorded
   subdivision: playRole(prefs, { sound: builtIn.sound, hz: E5_HZ, length_ms: 0 }),
   ```

5. **A Metronome sound's range is three octaves either side of A5**, A2 (110 Hz) to A8
   (7 040 Hz), as for every other sound (ADR-0066): the slider's notch is at A5.

6. **Woodblock is the default**: the default set is `woodblock`, Custom sound starts with
   Woodblock at A5 in all three roles, and a sound or set that names nothing falls back to
   Woodblock (DATA-FORMAT §3). Knock stays first in the list; only the default changes.

7. **Imported sounds are unchanged**: one with no clear pitch is still treated as C4 (ADR-0066
   item 5).

## Consequences

- Every built-in set sounds an octave and a sixth higher than before, and is heard better on a
  phone and over music.
- A saved Custom sound or My set keeps its pitches in Hz (ADR-0066): a role saved at C4 on a
  Metronome sound now plays it shifted down from A5, lower than its new base. The defaults moved, a
  saved setting did not. No published version has them, so nothing is migrated.
- The prepared sound kept between launches (ADR-0038) is prepared again, since the samples and the
  bases changed and both are in its fingerprint.
- Knock lasts 40 ms: its length slider runs from 5 ms to 40 ms (uncut), and a saved length longer
  than that plays it whole (ADR-0029 item 4).
- `tickwave-cli` uses Woodblock without `--sound` too (`defaultSet()`, prepared at build time). It
  still treats every sound as C4, so it writes the set's pitches as 392, 261.626 and 196 Hz, and
  the Woodblock, made at A5, sounds at E6, A5 and E5.
- Documents changed with this ADR: REQUIREMENTS, PREFERENCES, DATA-FORMAT, ENGINE, TESTING,
  UI-SPEC, views.md and the mock views of the sound preferences, ADR-0047, ADR-0066, the ADR index;
  in tickwave, `sounds/README.md`, `generate.py`, PROPERTIES and the CLI's README, MANUAL, COMMANDS
  and PROPERTIES-CLI.

## Alternatives considered

| Option | Rejected because |
|---|---|
| Keep the sounds at C4 and set the sets an octave or two up | Every built-in set would pass through `shiftPitch`, which blurs a short attack; made at A5, the beat is untouched |
| C5 (523 Hz) | Still low on a phone speaker |
| C6 (1 047 Hz) | Close to where a held tone starts to sound shrill; A5 was chosen by ear |
| The accent an octave up (A6) | The fifth is the interval the sets already had; the mechanism is unchanged |
| A base for each Metronome sound | One base for the five keeps the sets alike and the code simple |
| Keep Knock as the default | The owner chose Woodblock |
