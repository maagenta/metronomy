# ADR-0006 — Immutable config snapshots for UI → audio communication

- **Status:** Accepted
- **Date:** 2026-10-13
- **Platform:** Common
- **Amended:** 2026-11-10 — the reverse direction, from audio to UI, is no longer a set of loose values: the engine writes marks ([ADR-0021](0021-sound-only-engine.md)). The decision itself, the snapshot from UI to audio, is unchanged.
- **Amended:** 2026-11-24 — the snapshot is built inside tickwave: each setter publishes the whole configuration at once, in two slots and an atomic index, and the app calls the setters instead of building one ([ADR-0020](0020-live-mode-switches-presets-in-one-run.md), ENGINE.md §3).

## Context

The UI thread changes tempo, metre, accents, sounds and gains while the audio thread is
rendering. Shared mutable state across that boundary gives torn reads — a beats-per-bar of 7
paired with an accent array of length 4 is a crash, and the window is one audio block wide,
so it reproduces roughly never and only on a user's device.

The usual fixes do not fit. A lock on the audio thread risks priority inversion against the
UI thread and can stall a render past its deadline. A command queue works but spreads the
"what is the current state" question across a growing set of message types.

## Decision

A single atomic reference to an immutable `PlaybackConfig` snapshot: an atomic pointer in the C++ engine ([ADR-0016](0016-cpp-audio-engine.md)). `PlaybackConfig` is deeply immutable and always
internally consistent. The UI builds a whole new one and swaps it in. The audio thread reads
it **once per block** and compares by identity:

```kotlin
val cfg = configRef.get()
if (cfg !== applied) { apply(cfg); applied = cfg }
```

The reverse direction is the engine's marks: what sounds from which frame, written by the audio
thread into a fixed ring that the app reads when it draws (ENGINE.md §3,
[ADR-0021](0021-sound-only-engine.md)). A mark is read whole, for the same reason a config is
swapped whole. No callbacks from audio into coroutines or Compose.

## Consequences

- Torn reads are structurally impossible. There is no partially-updated state to observe.
- The audio thread never blocks on the UI thread. One atomic load per block, no contention.
- Changes land on a block boundary (~10 ms) or a musical boundary, per the table in
  ENGINE.md §8 — predictable rather than "whenever the setter ran".
- **A config may only be published once everything it references is resident.** Decoded
  samples in particular: a sound set is loaded on the IO thread and only then does the new
  config become visible. Lazy loading on the audio thread is forbidden.
- Cost: an allocation per user change on the UI thread. A `PlaybackConfig` is a handful of
  small objects, changes are human-paced, and the allocation is on the thread that is allowed
  to allocate.
- Garbage from superseded configs is collected normally — and a GC pause on the UI thread is
  harmless, which is the point of keeping it off the audio thread.

## Alternatives considered

| Option | Rejected because |
|---|---|
| Lock-protected mutable state | Priority inversion; a blocked render is a dropout |
| Lock-free SPSC command queue | Works, but state becomes implicit in a message history |
| Per-field `@Volatile` | The torn-read problem, exactly |
| `StateFlow` collected by the audio thread | Coroutine machinery allocates and suspends; wrong tool for a realtime thread |
