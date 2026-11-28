# ADR-0018 — Sound changes apply at the next start

- **Status:** Accepted
- **Date:** 2026-11-05
- **Platform:** Common
- **Supersedes:** the "next block" rule of [ENGINE.md §8](../ENGINE.md) for the sound set and the custom
  sound (the rule for mixer, volume and pan is unchanged).

## Context

ENGINE §8 and PREFERENCES applied a change of sound set or custom sound at the next block, and the
clicks that were already sounding finished with the old sound. That needs a new sound library to be
built and published while the engine plays, which is what [ADR-0006](0006-immutable-config-snapshots.md)
describes.

The owner of the project decided that a change of sound takes effect at the next start.

## Decision

- A change of sound set or custom sound (accent, beat and subdivision pitch, and length) takes effect
  the next time playback starts.
- The preview click (SN-2) plays the edited sound at once, even while playing. It does not change the
  sound of the metronome that is running.
- Tempo, rhythm, mixer, volume and pan keep their rules in ENGINE §8 and ADR-0017.

## Consequences

- Changing the sound while playing needs a stop and a start. The engine does not publish new sound
  buffers while it runs, so the render path stays as simple as before.
- The preview click is a separate sound library, created when the preview is played. It does not
  touch the running engine.
- **[REQUIREMENTS EN-4](../REQUIREMENTS.md)** was amended on 2026-11-05. It no longer covers the sound:
  the live-change requirement now covers BPM, beats per bar and subdivision only (P0, same ID).
- PREFERENCES §1, §2 (*Sound set*, *Custom sound*) are updated to match this rule.

## Alternatives considered

| Option | Rejected because |
|---|---|
| Next block (ENGINE §8 before this ADR) | Needs a published sound library while the engine plays. Not chosen by the owner for now; can be revisited (C2 in PROPERTIES-1) |
