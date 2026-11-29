# ADR-0021 — The engine makes sound only; the visual render follows the frames heard

- **Status:** Accepted; the speed trainer amended by
  [ADR-0022](0022-speed-trainer-split-app-engine.md); the rule, item 4 and the open points amended by
  [ADR-0045](0045-tickwave-sync-says-where-the-music-is.md)
- **Date:** 2026-11-10
- **Platform:** Common
- **Supersedes:** in [ENGINE.md](../ENGINE.md), the values the UI polled from the engine (§3:
  `currentFrame`, `barIndex`, `beatIndex`, `firstBarFrame`) and the engine's part in the elapsed time
  and the counters (§7, §9); in [ADR-0006](0006-immutable-config-snapshots.md), the reverse direction,
  from audio to UI.
- **Builds on:** [ADR-0002](0002-sample-domain-scheduling.md) (no timer anywhere),
  [ADR-0005](0005-engine-module-has-no-android.md) (the output is not the engine's) and
  [ADR-0016](0016-cpp-audio-engine.md) (the engine is tickwave).

## Context

ENGINE.md used the word *engine* for three things: the library that writes the clicks, the Android
output with its service and its audio focus, and the clock the screen reads. tickwave was being
designed from that document, so its list of properties (PROPERTIES-1) filled up with things that make
no sound: what is left of a count-in, the counters, the elapsed time, the screen lock, the foreground
service.

The engine also gave its position as loose values for the UI to poll: `currentFrame`, `barIndex`,
`beatIndex`, `firstBarFrame`. They say where the engine is **rendering**. The speaker is behind that
by the depth of the buffer: 30–40 ms by default and 150–250 ms over Bluetooth (ENGINE §6). A number
taken from those values changes on screen before its click is heard, while the beat lights, drawn from
the frame being heard (ENGINE §7), change on time.

On 2026-11-10 the owner set the rule: tickwave is the sound engine and nothing else, and everything
visual is worked out apart.

## Decision

Three parts, and one question to tell them apart: **does it change what sounds?**

*Amended by [ADR-0045](0045-tickwave-sync-says-where-the-music-is.md):* a second question, *does it say where the music is at a
frame?*, places that in `tickwave_sync`, a library beside tickwave. Only how it is shown or felt
is the visual render's.

```
        the app: tempo, pattern, play …
                    │
                    ▼
              ┌──────────┐   frames    ┌────────────┐
              │ tickwave ├────────────►│ the output ├──► speaker
              └────┬─────┘             └─────┬──────┘
                   │ marks: "from frame F    │ the frame
                   │  on, this sounds"       │ being heard
                   ▼                         ▼
              ┌────────────────────────────────────┐
              │         the visual render          ├──► screen, vibration
              └────────────────────────────────────┘
```

1. **tickwave makes the sound and nothing else.** It decides at which frame each click sounds and
   writes it there. Whatever changes what is heard is its work: tempo, rhythm, the clicks of a
   count-in, the timer that ends the run, the speed trainer, Mute bars/beats. (Amended by
   [ADR-0022](0022-speed-trainer-split-app-engine.md): the app plans the speed trainer's steps, and
   tickwave places each one on its beat.)

2. **tickwave says what it did with marks.** A mark means *from this frame on, this is what sounds*:
   the tempo and the rhythm in force, and where the music is at that frame. It writes one each time
   that changes, at the frame where the change takes effect. It publishes nothing made for a screen:
   no counter, no formatted time, no "what is left of the count-in", no state for a button.

3. **The output says which frame is being heard.** `:core:audio` takes the frames to the speaker and
   owns everything Android around them: the track, audio focus, the service
   ([ADR-0008](0008-foreground-service-playback.md)). It is the only part that knows how many frames
   have sounded.

4. **The visual render does the rest.** It is part of the app and has no clock of its own. Each time
   the screen draws, it takes the frame being heard, finds the mark that holds for it, and works out
   the position of the sound with the arithmetic of ENGINE §4 run backwards. Beat lights, the
   playhead, screen flash, the counters, the elapsed time, what is left of a count-in and the state
   the buttons show are all functions of that position (ENGINE §7). Vibration is placed the same way.
   *Amended by [ADR-0045](0045-tickwave-sync-says-where-the-music-is.md):* the visual render does not work the position out itself.
   It asks `tickwave_sync` (`markAt`, `positionAt`) with the frame heard, and works out from the
   position it gets what is seen.

5. **What must react to a change reads the newest mark; what is seen reads the mark for the frame
   heard.** The two differ by the depth of the buffer.

Where each thing goes:

| Changes what sounds: tickwave | Only seen or felt: the visual render |
|---|---|
| the clicks of a count-in | what is left of the count-in, on screen |
| the timer that ends the run | the stop-after countdown |
| the speed trainer's steps, on their beat (ADR-0022), and Mute bars/beats | the BPM readout as it moves |
| the position of the music | beat lights, the playhead, Bar and Beat, screen flash, vibration |
| the frames played | the elapsed time, and what Keep after stop holds |

### A mark

```cpp
namespace tickwave {

enum class State { Playing, Paused, Ended };

// From `frame` on, this is what sounds.
struct Mark {
    std::int64_t frame = 0;          // counted from play(); every frame rendered counts
    State state = State::Playing;    // the position moves only while Playing
    std::int64_t microBpm = 0;       // the tempo from here on
    Pattern pattern;                 // the rhythm from here on
    std::int64_t tick = 0;           // ticks from the first beat of bar 1; negative in a count-in
    std::int64_t bar = 0;            // bar `bar` (0 is bar 1) starts at tick `barTick`
    std::int64_t barTick = 0;
    int countInBar = 0;              // beats between two accents of the count-in; 0 = none
    std::int64_t playedFrames = 0;   // inside bars up to `frame`: no count-in, no pause
    bool muted = false;              // Mute bars/beats silences what starts at `frame`
};

class Metronome {
public:
    // Any thread. Copies the newest marks into `out`, oldest first; returns how many.
    std::size_t marks(Mark* out, std::size_t max) const noexcept;
};

}  // namespace tickwave
```

- **When.** A run starts; bar 1 starts after a count-in; the tempo or the rhythm in force changes;
  Mute bars/beats starts or stops silencing; a
  pause; a resume; the run ends.
- **Self-contained.** The position in a mark is absolute, never a step from the mark before. A reader
  that misses one is wrong only until the next takes effect, and nothing accumulates.
- **No lock, no callback.** The marks live in a small fixed ring. The audio thread writes into it and
  never waits; a reader copies it and reads again if a write crossed the copy. Nothing is allocated.
- **A count-in is not a state.** It is the beats before bar 1, so `tick` is negative during it.

Example: the tempo goes from 120 to 60 BPM while playing, at 48 000 Hz. tickwave applies it at the
next click, which falls on frame 48 000, and writes a mark there with 60 BPM. When the output says
frame 60 000 is being heard, the visual render sees 12 000 frames since the mark; at 60 BPM a beat is
48 000 frames, so the sound is a quarter of the way into that beat.

## Consequences

- What is seen cannot drift from what is heard and cannot run ahead of it: both come from one count of
  frames, and the screen reads the frame being heard, not the one being rendered.
- A mark is read whole. The loose values could be read one by one from different blocks.
- tickwave's list of properties shrinks to what makes sound, and every new thing on screen stops
  asking for a new value from the engine.
- The elapsed time and the counters are no longer engine features. tickwave keeps the count of played
  frames, which its timer needs anyway, and puts it in each mark.
- The values that Keep after stop holds come from the `Ended` mark, so an expired timer still leaves
  its exact duration on screen (`TM-9`).
- Tests: tickwave is tested for its marks, on the host, like the rest of its timing. The visual
  render's arithmetic is a pure function of marks and a frame, tested on the JVM with no device and no
  audio ([TESTING.md §2.5](../TESTING.md)). *Since ADR-0045, the position is `tickwave_sync`'s,
  tested on the host against tickwave's render; the app tests what it makes of it.*
- [ADR-0020](0020-live-mode-switches-presets-in-one-run.md) adds two fields to the
  mark, `preset` and `runPlayedFrames`, in place of the polled values it listed.
- Documents changed with this ADR: ENGINE (§2, §3, §5 to §12), REQUIREMENTS (`EN-3` and the
  decisions table), DOMAIN (§1, §4, §6), TESTING (§1, §2, §2.4, §2.5), PREFERENCES (*Vibration*,
  *Keep after stop*, §8), UI-SPEC §3, docs/README and adr/README, ADR-0006, ADR-0016 and ADR-0020;
  in tickwave, the README, PROPERTIES.md (part D) and PROPERTIES-1.
- Cost: the arithmetic between ticks and frames is written in both directions, once in tickwave and
  once in the app, and the app has to follow the rules a mark implies, such as bars counted from
  `barTick`. *Since ADR-0045 both directions are tickwave's: the conversion back is `tickwave_sync`.*

## Alternatives considered

| Option | Rejected because |
|---|---|
| Two engines: tickwave for the sound and a second one for the screen | Two things deciding when a beat happens. They drift apart, or disagree after a change |
| The visual render on its own timer, started at Play | The system clock and the audio clock are different crystals, and an underrun delays the sound but not the timer. [ADR-0002](0002-sample-domain-scheduling.md) forbids it |
| Keep the polled values | They describe the frame being rendered, not the one being heard; four values read one by one can belong to different blocks; each new thing on screen asks for one more, and the count-in's remainder was the next |
| tickwave answers what is on screen: counters, times, what is left of the count-in | Display rules in the sound engine: the bar counter's reset, Keep after stop, 4.4 … 1.1. They would still describe the wrong frame |
| The visual render works from the config alone, with no marks | It cannot know at which frame a change took effect: tempo and rhythm change at a click that only the engine knows (ENGINE §8, [ADR-0017](0017-rhythm-changes-at-next-click.md)), and the speed trainer and the timer act inside it. A wrong guess leaves the screen off by a fixed amount |

## Open

- ~~The exact fields of a mark and the size of the ring are settled when tickwave implements them.~~
  Settled 2026-11-24, when tickwave implemented them: the fields above, `preset` and
  `runPlayedFrames` from ADR-0020, and a ring of 64 whose oldest mark is written over (ENGINE §3).
- ~~Whether tickwave also ships the conversion from a mark and a frame to a position, as a pure function
  tested against `render` on the host, or the app writes its own.~~ Settled 2026-11-28 by
  [ADR-0045](0045-tickwave-sync-says-where-the-music-is.md): tickwave ships it, in the library `tickwave_sync`.
- ~~Which module holds the visual render's arithmetic. Vibration and the notification use it from the
  service, so it cannot live inside a screen.~~ Settled by ADR-0045: none of the app's;
  `tickwave_sync` is called from the service and from the screens alike.
- ~~Screen flash and vibration during bars and beats silenced by Mute bars/beats.~~ Decided
  2026-11-11: they stop with the sound. The mark carries `muted`, because the random bars and beats
  are drawn inside tickwave.
