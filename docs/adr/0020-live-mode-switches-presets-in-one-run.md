# ADR-0020 — Live mode switches presets inside one run

- **Status:** Accepted; its consequence on ENGINE §10 (stopped but loaded) amended by
  [ADR-0064](0064-play-over-music-normal-notification-live-activity.md): Stop takes the service out of the foreground
- **Date:** 2026-11-10
- **Platform:** Common
- **Accepted:** 2026-11-24 by the owner, and implemented in tickwave the same day
  (`tickwave/tests/PresetTest.cpp`). What the implementation had to settle is under *Settled while
  implementing*.
- **Revised:** 2026-11-13 — the setters stay; `startPreset(preset, At)` replaces `Config` and
  `update(cfg)`; a `Preset` carries Mute bars/beats and is written with designated initializers
  (C++20, [ADR-0016](0016-cpp-audio-engine.md)); `Preset::parse` is dropped. The first version is
  under *Alternatives considered*.
- **Revised:** 2026-11-25 — `cancelPending()` joins `startPreset` (item 6), and the pause between
  items of live mode is made by the app, with the engine stopped (item 10). The engine learns
  nothing about the pause.
- **Amended by:** [ADR-0028](0028-sound-reaches-tickwave-decoded.md): `setSound()` takes a
  `SoundSet`, not the `ClickConfig` of the sketch below; nothing else here changes.
- **Supersedes:** in [ENGINE.md](../ENGINE.md), the setlist time "kept by live mode, not by the engine"
  (§9) and the stop between the presets of a setlist (§10).
- **Builds on:** [ADR-0006](0006-immutable-config-snapshots.md) (one snapshot),
  [ADR-0016](0016-cpp-audio-engine.md) (C++20),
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

Calling the setters one by one at the boundary does not help either: each applies at the next click
the audio thread reaches after the call, so an item's tempo, pattern and count-in could land on
different clicks, some of them still in the old item.

tickwave also takes each value through its own setter, each with its own handoff. The pattern's
handoff is a `try_lock`, which ENGINE §3 ("no locks, no queues, no partial states") and ADR-0006 (one
snapshot) rule out.

## Decision

1. **One run per setlist.** `play()` starts it and `stop()` ends it. Items change inside the run; the
   engine never stops between them.

2. **The setters stay, with one snapshot inside.** `setTempo`, `setTempoPercent`, `setPattern`,
   `setSound` and `setCountIn` stay, and `setTimer` and `setMute` join them. Each changes one value of
   what is sounding. Inside tickwave, a setter writes its value into the control thread's copy of the
   whole configuration and publishes that copy at once. It is a plain value with nothing on the heap
   (`Pattern` is fixed-size), so the handoff is two slots and an atomic index: no allocation, no lock,
   no queue. The audio thread reads it once per block. The snapshot of ADR-0006 becomes tickwave's own
   detail, which the app never builds, and the pattern's `try_lock` goes.

3. **When a setter applies.** Tempo and pattern at the next click (ADR-0017), and the tempo % with
   the tempo; the sound at the next `play()` (ADR-0018); count-in and timer at the next start of a
   preset; Mute bars/beats as ENGINE §9 says. Nothing restarts. A setter changes what is sounding,
   never a preset waiting in the slot (item 6).

4. **`startPreset(preset, At)`.** Another preset starts from its beginning, without a stop, at a
   musical moment:
   - `At::EndOfBar` — the first frame of the next bar. During a count-in it is the end of the
     count-in; live mode uses `Now` there (UI-SPEC §6).
   - `At::EndOfPreset` — when the timer of the preset that is sounding is reached: at that frame for
     a timer in bars; at the end of the bar where it falls for a timer in seconds (`TM-7`).
   - `At::Now` — the next block.

   At that frame the new preset's count-in sounds, if it has one, then its bar 1. The position, the
   played frames and the timer restart from there, and a mark says so (item 8). The tempo % and the
   sound are not part of a preset and stay as they are (ADR-0018).
   The first click of the new preset lands exactly where the next downbeat of the old one would have
   been: no gap, no double click.
   While stopped, `startPreset` loads the preset that the next `play()` starts, whatever the `At`.
   It returns `false` and changes nothing if a value of the preset is out of range, as the setters do.

5. **A `Preset` is a plain struct, written with designated initializers.** It holds what sounds and is
   saved with a preset: pattern, tempo, count-in, timer and Mute bars/beats. The speed trainer is the
   app's ([ADR-0022](0022-speed-trainer-split-app-engine.md)) and is not in it. Each value is named,
   fields left out keep their defaults, and a misspelt or out-of-order field is a compile error. There
   is no text form. Live mode leaves `mute` out, so it stays off: the tempo trainer does not apply in
   live mode (decided by the owner on 2026-11-13).

6. **One pending slot, not a queue.** A later `startPreset` replaces the earlier one. `stop()`
   discards it, and so does `cancelPending()`, which withdraws the preset that waits and leaves the
   run as if it had not been asked for: when the timer is reached with nothing pending, the run
   stops (ENGINE §9). `cancelPending()` does nothing with no preset waiting, and while stopped,
   where `startPreset` does not leave a preset waiting but the one the next `play()` starts. A
   preset that has already started stays: the switch is made at its own frame, and the app learns
   that it was made from the mark. The setters never touch the slot.

7. **Pause.** A pending switch waits while paused. `startPreset(preset, At::Now)` while paused puts the
   new preset at its start, still paused; `resume()` then plays its count-in.

8. **Marks** (ENGINE §3, [ADR-0021](0021-sound-only-engine.md)). The start of a preset is one more
   change that writes a mark, at the frame where the preset starts. In it `tick`, `bar` and
   `playedFrames` begin again, as after `play()`, and the mark gains two fields:
   - `preset` — 1 after `play()`, one more at each switch. When the frame being heard reaches a mark
     with a new number, the visual render moves the highlight. The song time restarts by itself,
     because `playedFrames` does.
   - `runPlayedFrames` — frames played inside bars since `play()`, count-ins and pauses excluded.
     The setlist time is made from it, so nothing has to be summed start by start.

   During a count-in `tick` is negative, as on any start (ENGINE §9).

9. **Who uses `startPreset`.** Live mode: ⏮, ⏭, a row or a pedal while playing → `EndOfBar`; the item
   after one with a timer → `EndOfPreset`, armed when that item starts, and only while the pause
   between items is 0 (item 10) (the last item arms nothing,
   so the run stops where its timer ends: for a timer in seconds at that exact frame, even in the
   middle of a bar, as outside live mode — ENGINE §9, [TESTING §2.4](../TESTING.md): "exactly
   N s"); during a count-in or paused → `Now`; the first item, before Play → any. The main screen
   uses the setters. A Library preset tapped while playing → `EndOfBar`, like a row in
   Live mode: it starts from its beginning, with its count-in (N5).
   Live mode learns that an item has started from the newest mark, without waiting to hear it
   (ENGINE §7).

10. **A pause between items is the app's.** A setlist has a pause between items, in whole seconds,
    0 meaning none (`TM-10`). The engine knows nothing of it: it is silence while the engine is
    stopped, and the app counts it. It applies to the change that the timer of an item makes, not to
    ⏮, ⏭ or a row, which start their item at once (item 9). The app reads the pause when an item
    starts, and again whenever it is changed while the item plays:
    - **Pause 0:** the app arms the next item with `startPreset(next, EndOfPreset)`, as in item 9,
      and the switch is continuous.
    - **Pause above 0:** it arms nothing. The timer ends the run, the engine writes `Ended` and is
      stopped, and the app counts the pause on its own clock (UI-SPEC §3.1). When it reaches 0 the app
      calls `startPreset(next, At::Now)` and `play()`: the engine, stopped, loads the item and plays
      its count-in and bar 1.
    - **Changed while an item plays:** from 0 to above 0 the app calls `cancelPending()`, so the
      engine stops at the timer instead of switching; from above 0 to 0 it arms the next item with
      `startPreset(next, EndOfPreset)`. The change then holds from the very next change of item. It
      comes too late only if the engine has already switched, and the app sees that in the mark.
    - **A jump of the user** (⏮, ⏭, a row) leaves its own preset pending, `EndOfBar`. The app
      withdraws only what it armed itself, never the user's jump, and starts no pause while one is
      pending: the engine switches at the end of the bar without writing `Ended`.

    So a run is one per setlist only for the items joined with no pause. A pause ends the run, and
    the next item starts another: `preset` and `runPlayedFrames` begin again, and the app adds up the
    setlist time over the runs, as it did before this ADR but only across a pause. The pause itself
    is not counted. A timer in seconds then ends its item at that exact frame, even in the middle
    of a bar, as the last item of a setlist does.

### API

```cpp
namespace tickwave {

struct CountIn { bool enabled = false; CountInUnit unit = CountInUnit::Bars; int n = 1; };
struct Timer   { bool enabled = false; TimerUnit unit = TimerUnit::Bars; int bars = 16; int seconds = 0; };

struct RegularMute { bool enabled = false; int playBars = 3; int muteBars = 1; };             // 1–99 each
struct RandomMute  { bool enabled = false; int percent = 20; int increaseOverSeconds = 0; };  // 5–95 %, in 5s; 0, 30, 60, 120, 300
struct MuteSpec {                                      // Mute bars/beats (ENGINE §9)
    bool enabled = false;
    RegularMute regularBars;
    RandomMute randomBars;
    RandomMute randomBeats;
    std::optional<std::uint64_t> seed;                 // empty: tickwave draws one at play()
};

struct Preset {
    Pattern pattern;                                   // [a, b, b, b]
    std::int64_t tempo = bpm(120);                     // 1–900 BPM, in micro-BPM, as setTempo
    CountIn countIn;
    Timer timer;
    MuteSpec mute;                                     // off; live mode leaves it off
};

enum class At { EndOfBar, EndOfPreset, Now };

struct Mark {                                          // the mark of ADR-0021, with two more fields
    // frame, state, microBpm, pattern, tick, bar, barTick, countInBar, playedFrames, and:
    int preset = 1;                                    // 1 after play(), +1 at each switch
    std::int64_t runPlayedFrames = 0;                  // in bars since play(): the setlist time
};

class Metronome {
public:
    // The values of what is sounding (item 3): as today, plus setTimer and setMute.
    bool setTempo(std::int64_t tempo) noexcept;
    bool setTempoPercent(int percent) noexcept;
    void setPattern(const Pattern& pattern);
    void setSound(const ClickConfig& sound);
    bool setCountIn(CountInUnit unit, int n) noexcept;
    void setCountIn(bool enabled) noexcept;
    bool setTimer(const Timer& timer) noexcept;        // new; false if a value is out of range
    bool setMute(const MuteSpec& mute) noexcept;       // new; false if a value is out of range

    // Another preset, from its beginning, at `when` (item 4). false if a value is out of range.
    bool startPreset(const Preset& preset, At when) noexcept;

    // Withdraws the preset that waits (item 6). Nothing if none waits, or while stopped.
    void cancelPending() noexcept;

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
const tickwave::Preset slowBlues{
    .pattern = Pattern::parse("[a, b, s, b]"),
    .tempo   = bpm(74),
    .countIn = {.enabled = true, .n = 2},              // unit left out: bars
    .timer   = {.enabled = true, .bars = 12},
};                                                     // mute left out: off, as live mode wants
// funkGroove and encore are written the same way.

met.startPreset(slowBlues, At::Now);           // stopped: the preset that play() starts
met.play();                                    // the count-in, then bar 1
met.startPreset(funkGroove, At::EndOfPreset);  // armed: Funk groove when the 12 bars are up
met.startPreset(funkGroove, At::EndOfBar);     // ⏭ pressed: the same, at the end of this bar instead
met.startPreset(encore, At::Now);              // ⏭ again, during Funk groove's count-in: at once
met.stop();                                    // whatever is pending is dropped
```

A pause between items (item 10), with the same setlist and a pause of 5 s:

```cpp
// Slow blues starts. The pause is 0, so the app arms Funk groove:
met.startPreset(funkGroove, At::EndOfPreset);
// The pause is changed to 5 s while Slow blues plays: the app takes the arming back.
met.cancelPending();
// The 12 bars are up: the engine stops and writes Ended. The app counts 5, 4, 3, 2, 1 on its own
// clock, with nothing sounding, and then:
met.startPreset(funkGroove, At::Now);          // stopped: the preset that play() starts
met.play();                                    // its count-in, then bar 1 (a new run)
// Changed back to 0 while Slow blues plays: the app arms Funk groove again with EndOfPreset.
```

The main screen, while playing:

```cpp
met.setTempo(bpm(130));                        // the next click is at 130
mute.randomBeats.percent = 30;                 // the app keeps its whole MuteSpec and changes one value
met.setMute(mute);                             // sent whole: what is left out would go back to its default
```

## Consequences

- An item change is sample-exact and silent in between: the next downbeat is the new item's first
  click, or the first beat of its count-in.
- The engine counts the played frames of the whole run as well as those of the preset. The visual
  render makes the setlist time from `runPlayedFrames` and the song time from `playedFrames`
  (ENGINE §7); it sums nothing.
- ENGINE §9's "playback stops when `streamFrame` reaches the timer" gains one exception: unless a
  preset is pending (item 6). That preset then starts at the end of the bar where the timer is
  reached, which for a timer in bars is the timer's own frame (item 4).
- ENGINE §10: the service no longer passes through "stopped" between items. "Stopped-but-loaded"
  remains for the time between runs. *([ADR-0064](0064-play-over-music-normal-notification-live-activity.md): no longer; at Stop the
  service leaves the foreground, as nothing passes through Stop between items.)*
- Two ways in, each for one thing: a setter changes a value of what is sounding; `startPreset` starts
  what comes next. They never compete for the same value.
- tickwave gains `Preset` (with `CountIn`, `Timer` and `MuteSpec`), `At`, `startPreset`, `setTimer`,
  `setMute` and two fields in the mark. It keeps the setters; each publishes one snapshot, and the
  pattern's `try_lock` goes. Tests: the switch frame for the three `At`; the mark and the count-in on
  a switch; the slot replaced and discarded; a setter while a preset is pending changes what sounds
  and not the pending preset; `startPreset` while stopped and while paused; the timer with and without
  a pending preset; block-size independence; `render` still allocation-free; a `Preset` written with
  designated initializers keeps the defaults of the fields left out.
- Documents updated on acceptance, 2026-11-24: ENGINE §3 (the two fields), §7 (the setlist time,
  from the mark), §8 (one row: another preset, at the `At` moment), §9 and §10; tickwave README and
  PROPERTIES-1 (§13.1 and §13.4 with `setTimer`, `setMute` and `startPreset`, `PREVIOUS_ITEM` /
  `NEXT_ITEM` in §11, and the two fields in §10). UI-SPEC §6 and `TM-7` gain one line: the tempo
  trainer does not apply in live mode.
- Cost: each setter copies the whole configuration on the control thread, a few hundred bytes with
  no heap.
- The pause between items (2026-11-25) adds to tickwave one call, `cancelPending()`, and one field
  in the handoff slot (`cancel`). Tests in `PresetTest.cpp`: the run ends at the timer in bars and
  in seconds after a withdrawal, at the exact frame; at the end of the bar if the timer in seconds
  had been reached; the whole slot is dropped, also when a preset was asked for and withdrawn with
  no block between; nothing pending changes nothing; a preset already started stays; while paused;
  while stopped; a preset asked for again after a withdrawal; the getters keep the values asked for;
  the split run of live mode; `render` and `cancelPending` allocation-free.
- Documents updated 2026-11-25: ENGINE §3, §8 and §9; tickwave README and PROPERTIES-1 (§7.1, §13.1
  and §13.4); TESTING §2.4; UI-SPEC §3.1 and §6; `TM-10`; DOMAIN §7 and DATA-FORMAT (the pause is
  saved with the setlist).

## Settled while implementing (2026-11-24)

- **What the getters return.** `getTempo()`, `getPattern()` and the values the next `play()` starts
  with are the last ones asked for, by a setter or by `startPreset`. So a preset tapped while
  playing is also what Play starts after a Stop. A setter called while a preset is pending changes
  what is sounding until the preset starts (item 3), so the getter can then differ from what
  sounds.
- **A value set before `startPreset`** never applies once the preset has started, even if the audio
  thread takes it late; a value set after it applies to what is sounding then. Each value carries
  the number of the call that set it (ENGINE §3).
- **A timer reached with a preset pending,** whatever its `At` (item 6): the preset starts at the
  end of the bar where the timer is reached.
- **`stop()` writes an `Ended` mark,** at the frame where it stops, as the end of a timer does, so
  every run ends with one.
- **The ring holds 64 marks** (`kMaxMarks`), and the oldest is written over
  ([ADR-0021](0021-sound-only-engine.md), ENGINE §3).
- **Threads.** Every setter is safe while `render()` runs, and so are `startPreset`, `pause` and
  `resume`. `play()` and `stop()` still must not run during `render()`.
- **`setTimer` and `setCountIn`** apply at the next `play()`; a preset started inside the run
  brings its own (item 3). `TimerUnit` is `Bars` or `Time`, as DOMAIN's `TimerSpec`.

## Settled while implementing `cancelPending` (2026-11-25)

- **It goes through the same handoff as `startPreset`,** as one more value of the slot, so the audio
  thread sees the two in order. It takes only the newest value, so a preset asked for and
  withdrawn before the next block never starts, and a withdrawal followed by a new request leaves
  the new one.
- **It is a no-op when nothing waits,** and while stopped, with no return value: the control thread
  cannot know whether the audio thread has already taken the preset, so a result would mislead.
  What happened is read from the marks.
- **A preset that has started stays.** If the switch was made before the withdrawal reached the
  audio thread, the mark with the next `preset` number says so, and the app starts no pause.
- **A timer in seconds already reached with the preset waiting** (see "A timer reached with a
  preset pending", above) ends the run at the end of that bar when the preset is withdrawn, not at the timer's frame, which
  has gone.
- **The values asked for stay.** `cancelPending()` does not touch what the getters return or what
  the next `play()` starts: they remain those of the preset withdrawn, until something asks for
  others. The app asks for the item it wants (`startPreset(…, At::Now)`) before each `play()`.
- **Threads.** Safe while `render()` runs, like `startPreset`; only the control thread calls it.

## Alternatives considered

| Option | Rejected because |
|---|---|
| `stop()` and `play()` per item | A hole between items; the switch cannot land on the bar boundary; the setlist time summed by the UI |
| The UI publishes the new config at the bar boundary | The UI is not a real-time thread, and it follows the frame being heard, not the one being rendered: it lands a block late at best |
| A second `Metronome` for the count-in, or a cross-fade | Two schedulers to keep in phase; twice the state |
| The whole setlist in the engine, as a queue of presets | ENGINE §3 and ADR-0006 reject queues; the engine would hold UI state (order, cursor); a tap or a pedal must override the next item at once, and one slot does that |
| A `next` field inside the preset | Ties a preset to one setlist order; a preset is reusable on its own. Rejected by the owner |
| One `Config` passed whole with `update(cfg)` and `update(cfg, At)`, in place of the setters (the first version of this ADR) | The app would build and send the whole configuration for every single change. Rejected by the owner, who keeps the setters; their handoff is still one snapshot, inside tickwave |
| `Preset::parse`, a text form of a preset | Its errors show only when it runs. Designated initializers read as well, and the compiler checks them |
| The pause between items inside the engine: `startPreset(preset, At, silenceSeconds)`, or `setGap(seconds)` | The engine would learn a live-mode idea (a pause between items of a setlist), and ADR-0021 keeps it to sound. The pause needs no sample accuracy: a few milliseconds of the app's clock are not heard in seconds of silence |
| The pause as a silent preset the app puts between two items | It needs a preset with no clicks and a timer, and a mark the screen must ignore; more moving parts than a stopped engine and a clock |
| The pause made by the app, but arming the next item late, a moment before the timer | It needs no new call, but the app must work out how much is left from the marks and a change in the last moment holds only from the next item. `cancelPending()` is one small call that makes the change hold at once |
| Reading the pause only when each item starts, with no withdrawal | The change would hold from the next item, and an item already armed could not be unarmed; the musician sets 5 s and the next change has none |

## Open

- Whether Stop moves the cursor back to the first item. UI only; nothing for the engine.
