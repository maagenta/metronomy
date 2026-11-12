# ADR-0020 — Live mode switches presets inside one run

- **Status:** Proposed
- **Date:** 2026-11-10
- **Supersedes:** in [ENGINE.md](../ENGINE.md), the setlist time "kept by live mode, not by the engine"
  (§9) and the stop between the presets of a setlist (§10); in tickwave, the per-value setters
  (`setTempo`, `setTempoPercent`, `setPattern`, `setSound`, `setCountIn`).
- **Builds on:** [ADR-0006](0006-immutable-config-snapshots.md) (one snapshot),
  [ADR-0017](0017-rhythm-changes-at-next-click.md) (next click),
  [ADR-0018](0018-sound-changes-at-next-start.md) (sound at the next play),
  [ADR-0021](0021-sound-only-engine.md) (the engine makes sound only, and says what it did with
  marks) and the transport `play` / `pause` / `resume` / `stop` of 2026-11-10.

## Context

Live mode plays a setlist ([UI-SPEC §6](../UI/UI-SPEC.md), `TM-7`). Each item has its own tempo,
pattern, count-in and timer. While playing, ⏮, ⏭, a tap on a row, a pedal (`EX-1`) or the item's own
timer move to another item **at the end of the bar**. The new item starts with its count-in; Bar, Beat
and the song time restart; the setlist time goes on.

With the engine as it is, an item change is a `stop()` and a `play()`. That has three problems:

- The stop is audible. The first click of the new item comes when the UI gets round to it, not on the
  beat.
- The UI cannot hit the bar boundary. It is not a real-time thread, and what it follows is the frame
  being heard (ENGINE §7), which is behind the frame being rendered. It lands a block late at best.
- The setlist time has to be summed by the UI, start by start (ENGINE §9).

tickwave also takes each value through its own setter, each with its own handoff. The pattern's
handoff is a `try_lock`, which ENGINE §3 ("no locks, no queues, no partial states") and ADR-0006 (one
snapshot) rule out.

## Decision

1. **One run per setlist.** `play()` starts it and `stop()` ends it. Items change inside the run; the
   engine never stops between them.

2. **One snapshot.** The app describes everything in a `tickwave::Config`: a `Preset` (pattern, tempo,
   count-in, timer) and the `ClickConfig` sound. It is passed whole with `update(cfg)`, which replaces
   the setters. `Config` is a plain value with nothing on the heap (`Pattern` is fixed-size), so the
   handoff is two slots and an atomic index: no allocation, no lock, no queue. The audio thread reads
   it once per block.

3. **`update(cfg)`, without `At`.** The values of what is sounding change. Tempo and pattern at the
   next click (ADR-0017); the sound at the next `play()` (ADR-0018); count-in and timer at the next
   start of a preset. Nothing restarts.

4. **`update(cfg, At)`.** Another preset starts from its beginning, without a stop, at a musical
   moment:
   - `At::EndOfBar` — the first frame of the next bar. During a count-in it is the end of the
     count-in; live mode uses `Now` there (UI-SPEC §6).
   - `At::EndOfPreset` — when the timer of the preset that is sounding is reached: at that frame for
     a timer in bars; at the end of the bar where it falls for a timer in seconds (`TM-7`).
   - `At::Now` — the next block.

   At that frame the new preset's count-in sounds, if it has one, then its bar 1. The position, the
   played frames and the timer restart from there, and a mark says so (item 7). The sound does not
   change (ADR-0018).
   The first click of the new preset lands exactly where the next downbeat of the old one would have
   been: no gap, no double click.

5. **One pending slot, not a queue.** A later `update(cfg, At)` replaces the earlier one. `stop()`
   discards it. When the timer is reached and nothing is pending, the run stops (ENGINE §9).
   `update(cfg)` without `At` never touches the slot.

6. **Pause.** A pending switch waits while paused. `update(cfg, At::Now)` while paused puts the new
   preset at its start, still paused; `resume()` then plays its count-in.

7. **Marks** (ENGINE §3, [ADR-0021](0021-sound-only-engine.md)). The start of a preset is one more
   change that writes a mark, at the frame where the preset starts. In it `tick`, `bar` and
   `playedFrames` begin again, as after `play()`, and the mark gains two fields:
   - `preset` — 1 after `play()`, one more at each switch. When the frame being heard reaches a mark
     with a new number, the visual render moves the highlight. The song time restarts by itself,
     because `playedFrames` does.
   - `runPlayedFrames` — frames played inside bars since `play()`, count-ins and pauses excluded.
     The setlist time is made from it, so nothing has to be summed start by start.

   During a count-in `tick` is negative, as on any start (ENGINE §9).

8. **Who uses `At`.** Only live mode: ⏮, ⏭, a row or a pedal while playing → `EndOfBar`; the item
   after one with a timer → `EndOfPreset`, armed when that item starts (the last item arms nothing,
   so the run stops); during a count-in or paused → `Now`. The main screen uses `update(cfg)` only.
   Live mode learns that an item has started from the newest mark, without waiting to hear it
   (ENGINE §7).

### API

```cpp
namespace tickwave {

struct Preset {
    Pattern pattern;                                   // [a, b, b, b]
    std::int64_t tempo = bpm(120);                     // 1–900 BPM, in micro-BPM, as setTempo
    struct { bool enabled = false; CountInUnit unit = CountInUnit::Bars; int n = 1; } countIn;
    struct { bool enabled = false; TimerUnit unit = TimerUnit::Bars; int bars = 16; int seconds = 0; } timer;
    // Text form, like Pattern::parse (open, see below):
    // Preset::parse(R"({ pattern: "[a, b, b, b]", bpm: 74, countIn: "2 bars", timer: "12 bars" })")
};

struct Config {
    Preset preset;
    ClickConfig sound;                                 // at the next play() (ADR-0018)
};

enum class At { EndOfBar, EndOfPreset, Now };

struct Mark {                                          // the mark of ADR-0021, with two more fields
    // frame, state, microBpm, pattern, tick, bar, barTick, countInBar, playedFrames, and:
    int preset = 1;                                    // 1 after play(), +1 at each switch
    std::int64_t runPlayedFrames = 0;                  // in bars since play(): the setlist time
};

class Metronome {
public:
    void update(const Config& cfg);                    // the same preset, new values
    void update(const Config& cfg, At when);           // another preset, from its beginning
    void play();                                       // starts the run: count-in, then bar 1
    void pause() noexcept;
    void resume() noexcept;
    void stop() noexcept;                              // ends the run; drops the pending preset

    // What sounds from which frame (ADR-0021). Any thread; copies the newest marks, oldest first.
    std::size_t marks(Mark* out, std::size_t max) const noexcept;

    void render(float* dst, std::size_t frames) noexcept;
};

}  // namespace tickwave
```

Live mode, with the setlist of the mock ([views.md](../UI/views/views.md) 4.5):

```cpp
met.update(slowBlues);                      // 74 BPM, [a, b, s, b], count-in 2 bars, 12 bars
met.play();                                 // the count-in, then bar 1
met.update(funkGroove, At::EndOfPreset);    // armed: Funk groove when the 12 bars are up
met.update(funkGroove, At::EndOfBar);       // ⏭ pressed: the same, at the end of this bar instead
met.update(encore, At::Now);                // ⏭ again, during Funk groove's count-in: at once
met.stop();                                 // whatever is pending is dropped
```

## Consequences

- An item change is sample-exact and silent in between: the next downbeat is the new item's first
  click, or the first beat of its count-in.
- The engine counts the played frames of the whole run as well as those of the preset. The visual
  render makes the setlist time from `runPlayedFrames` and the song time from `playedFrames`
  (ENGINE §7); it sums nothing.
- ENGINE §9's "playback stops when `streamFrame` reaches the timer" gains one exception: unless a
  preset is pending with `EndOfPreset`.
- ENGINE §10: the service no longer passes through "stopped" between items. "Stopped-but-loaded"
  remains for the time between runs.
- tickwave gains `Config`, `Preset`, `At`, `update` and two fields in the mark, and loses the setters:
  one way to set the values, and the pattern's `try_lock` goes with them. Tests: the switch frame for
  the three `At`; the mark and the count-in on a switch; the slot replaced and discarded; the timer
  with and without a pending preset; pause with a pending preset; block-size independence; `render`
  still allocation-free.
- Documents to update when this ADR is accepted: ENGINE §3 (the two fields), §7 (the setlist time,
  from the mark), §8 (one row: another preset, at the `At` moment), §9 and §10; tickwave README and
  PROPERTIES-1 (§13.1 and §13.4, `PREVIOUS_ITEM` / `NEXT_ITEM` in §11, and the two fields in §10).
  UI-SPEC §6 and `TM-7` already describe this behaviour and do not change.
- Cost: the app builds a whole `Config` for every change, which ADR-0006 already asks of
  `PlaybackConfig`.

## Alternatives considered

| Option | Rejected because |
|---|---|
| `stop()` and `play()` per item | A hole between items; the switch cannot land on the bar boundary; the setlist time summed by the UI |
| The UI publishes the new config at the bar boundary | The UI is not a real-time thread, and it follows the frame being heard, not the one being rendered: it lands a block late at best |
| A second `Metronome` for the count-in, or a cross-fade | Two schedulers to keep in phase; twice the state |
| The whole setlist in the engine, as a queue of presets | ENGINE §3 and ADR-0006 reject queues; the engine would hold UI state (order, cursor); a tap or a pedal must override the next item at once, and one slot does that |
| A `next` field inside the preset | Ties a preset to one setlist order; a preset is reusable on its own. Rejected by the owner |
| Keep the setters and add only the switch | Two ways to set the same values, and the pattern's `try_lock` stays |

## Open

- The last item with a timer in seconds: stop at the exact frame (ENGINE §9,
  [TESTING §2.4](../TESTING.md): "exactly N s") or at the end of the bar, as `TM-7` does for the other
  items.
- Whether Stop moves the cursor back to the first item. UI only; nothing for the engine.
- N5 ([views.md](../UI/views/views.md)): a tap on a Library preset while playing: `update(cfg)`, or
  `update(cfg, At::EndOfBar)`.
- `Preset::parse`: ship the text form, or only the struct.
