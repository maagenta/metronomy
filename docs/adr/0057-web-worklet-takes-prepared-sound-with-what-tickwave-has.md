# ADR-0057 — The web's AudioWorklet takes a new sound with the methods tickwave has, with the metronome stopped

- **Status:** Accepted; not implemented
- **Date:** 2026-12-04
- **Platform:** Web
- **Amends:** [ADR-0040](0040-web-app-lit-typescript-tickwave-in-audioworklet.md): tickwave gets
  no new method, and the AudioWorklet may prepare a sound while stopped

## Context

On the web a Web Worker prepares the sound and sends the AudioWorklet the bytes of
`savePrepared()` ([ADR-0040](0040-web-app-lit-typescript-tickwave-in-audioworklet.md) item 4).
The worklet can only take them with `setSound(set, saved)`, which also checks them
([ADR-0038](0038-prepared-sound-kept-between-launches.md)), and it has about 2.7 ms for each
block. ADR-0040 therefore asked tickwave for one more method before the web is built: one that
puts the bytes in use without the `SoundSet`, checking only that they are whole.

Two things change the picture:

- **The sound only changes while stopped.** The sound's rows are in Preferences, opening it stops
  playback, and a preview only sounds while stopped
  ([ADR-0023](0023-previews-only-while-stopped.md)). With nothing sounding, a late block is not
  heard.
- **What `setSound(set, saved)` costs**, measured on 2026-12-04 on a Mac, native code (`-O2`), not
  WebAssembly: three sounds of the same length, whole and at C4, at 48 kHz.

  | Each sound | `restore`, which `setSound(set, saved)` runs | Of that, the CRC-32 |
  |---|---|---|
  | 0.1 s | 0.4 ms | 0.3 ms |
  | 0.5 s | 2.0 ms | 1.5 ms |
  | 2 s, the longest | 8.1 ms | 6.2 ms |

  Most of it is the check that the bytes are whole, which the method ADR-0040 asked for would
  have kept.

## Decision

1. **tickwave gets no new method.** Its API does not change.
2. **A new sound reaches the worklet with `setSound(set, saved)`.** The Worker decodes and
   prepares, and sends the worklet the decoded sounds and the bytes of `savePrepared()`,
   transferred. The C functions over tickwave
   ([ADR-0046](0046-apps-folder-one-per-platform-shared-c-bridge-esbuild.md)) build the
   `SoundSet` there.
3. **A preview uses `preview()` and `previewSet()` as they are.** For a sound that is not the one
   in use, the worklet prepares it itself, which can take up to about 0.4 s (ADR-0040). The
   worklet keeps each decoded sound it was sent, by id, so what is already prepared is taken
   again ([ADR-0031](0031-sound-loaded-and-prepared-ahead.md)).
4. **The app calls these on the worklet only while stopped.** tickwave asks for `setSound()` on
   any thread but the audio one ([ADR-0031](0031-sound-loaded-and-prepared-ahead.md)); the web is
   an exception, because the call runs between two blocks, never at the same time as `render()`,
   and nothing is sounding.
5. **It is tried when the web exists**, on a computer and on a tablet. If the delay of a preview
   bothers, or anything is heard, a method that takes the prepared bytes is decided then.

## Consequences

- The web can be built with tickwave as it is.
- A preview of a long sound that is not in use may be heard late, and a Play pressed while the
  worklet is busy waits until it ends.
- If the sound could ever change while playing, whether by a new screen or by a Play that reaches
  the app with Preferences open, a click could be late or lost.
- The decoded sounds are in memory twice, in the Worker and in the worklet.
- The times in a browser and on a tablet are not known; they are expected to be longer than the
  table's.
- Documents changed with this ADR: ADR-0040, the ADR index and
  [PROPERTIES-1](../../tickwave/docs/PROPERTIES.md) §15 (C21).

## Alternatives considered

| Option | Rejected because |
|---|---|
| The method ADR-0040 asked for: the bytes without the `SoundSet`, checking that they are whole | The check is most of the time, 6.2 ms of 8.1 ms for the longest sounds |
| The bytes without any check, two more methods to preview from bytes, and a `getSound()` that may have no sound to give | Three methods and a change of `getSound()`, in an engine the three apps share, for a delay nobody has heard yet |
| Preparing every sound in the worklet | Up to about 0.4 s at each change and at launch; the Worker already prepares |
