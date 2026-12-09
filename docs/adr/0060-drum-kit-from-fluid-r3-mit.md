# ADR-0060 — The Drum kit is samples of Fluid (R3), MIT; the GPL-2 renders are removed

- **Status:** Accepted; decision 2 (all moved to C4) is superseded by
  [ADR-0066](0066-each-sound-has-its-own-base-pitch-drums-as-recorded.md) (2026-12-09): the drums are
  kept as recorded, each with its own base pitch. The rest stands.
- **Date:** 2026-12-05
- **Platform:** Common
- **Amends:** [ADR-0013](0013-open-source-and-licensing.md) §4: a bundled sound may also be under a
  permissive licence compatible with Apache-2.0, as MIT is, besides self-made or CC0, and its
  origin is written beside it, not in an `ASSETS.md`
- **Settles:** open point 2 of [ADR-0027](0027-custom-sound-recorded-sounds-and-my-sounds.md), the
  origin of the built-in sounds

## Context

On 2026-12-02 the 45 sounds of the Drum kit, of unknown origin, were replaced with renders of
TimGM6mb, a SoundFont under GPL-2. A sound taken from a SoundFont is its recording, so the files
stayed under GPL-2, in a project under Apache-2.0:

- [ADR-0013](0013-open-source-and-licensing.md) §4 asks for self-made, CC0 or a compatible licence.
- iOS: in 2011 an app under GPL-2, VLC, was taken out of Apple's store, whose terms clashed with it;
  it came back offered under MPL 2.0 as well. Apple's terms of today were not checked.

Fluid (R3), by Frank Wen, is under the MIT licence. Its 45 samples carry the very names of the
Drum kit's sounds.

## Decision

1. **Each of the 45 sounds is the sample of Fluid (R3) of its name**, made by
   `tickwave/sounds/render_drums.py`: mono, the silence cut, 4 s at most, moved to C4 and normalized
   as before. The names and the ids do not change.
2. **All are moved to C4**, as the ones before, though cymbals and hi-hats go down about four
   octaves and kicks up two or three. The owner listened to them on 2026-12-05.
3. **The GPL-2 renders and their licence are removed.** The MIT notice is in
   `tickwave/sounds/drums/LICENSE-MIT.txt`, the origin in `CREDITS.txt` beside it.
4. **The apps show the MIT notice** among their open-source licences (view 5.4).
5. **The origin of a bundled sound or image is written beside it** (`DI-5`), with its licence and
   author: for the sounds, in `tickwave/sounds/README.md` and `drums/CREDITS.txt`. There is no
   `ASSETS.md`.

## Consequences

- The Drum kit sounds different from the one before; ids chosen by a user keep working.
- Sticks, Tambourine, Hi-Hat Closed, 808 Clap and 808 Closed Hat are noise and are not tuned to C4.
- The SoundFont, 148 MB, is not kept in the repository: its source and checksums are in
  `CREDITS.txt`.
- Its author says it was made in part from public-domain samples: their origin is not listed one by
  one.
- The files removed, these and the ones of unknown origin before them, stay in tickwave's git
  history. Whether to rewrite it before the repository is public is left open.
- Documents changed with this ADR: ADR-0013, ADR-0027, ADR-0046, ADR-0047, the ADR index,
  REQUIREMENTS (`DI-5`, *Sound assets*), DATA-FORMAT §1, UI-SPEC (About), views.md 5.4 and
  `tickwave/sounds/README.md`.

## Alternatives considered

| Option | Rejected because |
|---|---|
| Keep the GPL-2 renders, as an exception to ADR-0013 | The doubt with Apple's store stays, and the rule needs an exception |
| Ask TimGM6mb's authors for another licence | It depends on their answer |
| Collections under CC0 | None found that clearly covers both the acoustic kits and the 808 sounds |
| One `ASSETS.md` for every asset | It repeats what is written beside the files; the owner chose not to keep it |
| The samples at their own pitch | The pitch of every sound starts from C4 ([ADR-0030](0030-pitch-keeps-length-signalsmith-stretch.md)) |
