# ADR-0025 — Mute bars/beats: one seed, a die per bar and per beat

- **Status:** Accepted
- **Date:** 2026-11-13
- **Platform:** Common
- **Supersedes:** in [ENGINE.md](../ENGINE.md) §9, "Regular bars cycles through play N, mute M from
  bar 1" and "the random generator is seedable"; in PROPERTIES-1 §9.3, the rule that every change
  applies at the next bar or beat.
- **Builds on:** [ADR-0002](0002-sample-domain-scheduling.md) (R1, R2),
  [ADR-0017](0017-rhythm-changes-at-next-click.md) (bars counted from the bar that is sounding),
  [ADR-0020](0020-live-mode-switches-presets-in-one-run.md) (presets inside one run; live mode leaves
  Mute bars/beats off), [ADR-0021](0021-sound-only-engine.md) (`muted` in the marks) and
  [ADR-0024](0024-android-output-oboe-callback.md) (`render()` runs in the output's callback).

## Context

Mute bars/beats (`ST-7` to `ST-9`) silences clicks to practise internal time. Regular bars plays N
bars and mutes M, over and over. Random bars and Random beats silence bars or beats at random, up
to a percentage, optionally rising to it from 0 % over a time (Increase over). The three combine.

ENGINE §9 said that each bar or beat is decided as it begins, that Regular bars cycles from bar 1,
and that the random generator is seedable. That left four questions:

- **Where the randomness comes from, and how a test repeats it.** TESTING §2.4 asks for a seeded
  sequence that repeats. `/dev/random` exists only on Unix and cannot be repeated;
  `std::random_device` is portable but cannot be repeated either.
- **Whether bars and beats share it.** With one generator drawing numbers in sequence, switching
  Random beats on would use up numbers and change which bars Random bars silences.
- **What a change does while playing.** Switching off in the middle of a silent bar left it silent
  to its end: up to 6 s at 40 BPM in 4/4. Changing N or M of Regular bars, counted from bar 1, could
  land in the middle of a silence.
- **Who chooses the seed**, the app or the library.

## Decision

1. **One seed, and a die for each bar and each beat.** Bars and beats are numbered from bar 1, the
   count-in left out: bars as the marks count them across a change of rhythm (ADR-0017), beats one
   after another, whatever the bar they fall in. When a bar begins, Random bars rolls the bars die
   for its number; when a beat begins, Random beats rolls the beats die for its number. The die is a
   hash of the seed, the mode, the preset and the number, from 0 to 9999. The bar or beat is silent
   when the roll is below the chance in force, in hundredths of a percent: 20 % is 2000, and
   Increase over scales it while it rises.

   ```cpp
   std::uint64_t mix(std::uint64_t x) noexcept {          // splitmix64
       x += 0x9E3779B97F4A7C15;
       x = (x ^ (x >> 30)) * 0xBF58476D1CE4E5B9;
       x = (x ^ (x >> 27)) * 0x94D049BB133111EB;
       return x ^ (x >> 31);
   }

   constexpr std::uint64_t kBarsDie = 1, kBeatsDie = 2;

   // 0..9999. The same seed, mode, preset and number always give the same roll.
   std::int64_t roll(std::uint64_t seed, std::uint64_t die, std::int64_t preset, std::int64_t n) noexcept {
       return mix(seed ^ mix(die ^ mix(static_cast<std::uint64_t>(preset) ^ mix(static_cast<std::uint64_t>(n))))) % 10000;
   }

   bool barSilent = roll(seed, kBarsDie, preset, bar) < chance;   // chance: 0..10000
   ```

   - **Nothing to remember.** The die keeps no state: nothing is allocated (R2), a pause has nothing
     to save, and the seed and the number are all a test needs to know the result.
   - **Bars and beats never interfere.** The two dice are two independent draws from the same seed:
     switching one mode on, or changing it, never changes what the other silences. Bar 5 and beat 5
     roll different dice.
   - **The preset.** When a run starts another preset (ADR-0020), the numbering starts again from
     its bar 1. The die takes the preset's number, the mark's `preset` (1 after `play()`), so a
     preset started inside a run does not repeat the silences of the run's start.
   - **No loop.** Nothing is generated ahead and replayed: the roll for bar 1 000 000 is worked out
     when bar 1 000 000 begins. A sequence of rolls does not come round again before 2⁶⁴ numbers,
     far past the position counter (about 27 000 years at 900 BPM).
   - The subdivisions of a beat roll nothing: they follow their beat.

2. **The seed is part of `MuteSpec`, and tickwave draws one when it is not given.** `MuteSpec` gains
   `std::optional<std::uint64_t> seed`. Given, it is used. Empty, tickwave draws a new seed at each
   `play()`, on the control thread, never on the audio thread: `std::random_device`, portable, mixed
   with the clock against implementations that return a fixed sequence. So an app that sets nothing
   gets a different exercise each run, and a test, or an app that wants to repeat a run, sets it.
   - `setMute()` while playing, with the seed empty, keeps the run's seed. Moving a slider never
     draws again.
   - `setMute()` with a seed: that seed from the next bar or beat, and at every `play()` after it,
     until a `setMute()` with the seed empty.
   - `getMuteSeed()` returns the seed in use, also after `stop()`, so a user's report can carry the
     seed of the run that went wrong and the run can be repeated. Empty before the first `play()`:
     0 is a valid seed, so it cannot mean "none".

3. **When a change applies.**
   - **Switching on, or changing a value** (a percentage, Increase over, N, M, the seed): at the next
     bar for Regular bars and Random bars, at the next beat for Random beats. A bar or a beat sounds,
     or is silent, as a whole.
   - **Switching off** Mute bars/beats, or unticking the mode that silences what is sounding: at the
     next click. Silence that outlasts the switch sounds broken.

4. **Regular bars starts its cycle again** when it is switched on, when Mute bars/beats is switched
   on with it ticked, and when N or M changes: at the bar where the change applies, playing its N
   bars first. A change of rhythm does not restart it, and neither does any other mode.

   ```
   bar           5  6  7  8  9  10 │ 11 12 13 14 15 16
   3+1           ♪  ♪  ♪  ✕  ♪  ♪  │                      2+2 from bar 11:
   from bar 1                      │ ✕  ✕  ♪  ♪  ✕  ✕     silent at once
   restarted                       │ ♪  ♪  ✕  ✕  ♪  ♪     plays its 2 first
   ```

5. **`setMute()` validates.** It returns `false` and changes nothing if N or M is outside 1–99, a
   percentage is outside 5–95 or not a multiple of 5, or Increase over is not 0, 30, 60, 120 or 300
   seconds. metronomy corrects the values of an imported file before they reach the engine
   (METRONOMY-FILE §6), so a `false` is a bug in the app.

6. **Increase over starts its rise again** at the bar (Random bars) or beat (Random beats) where the
   mode is switched on, itself or through Mute bars/beats with it ticked, or where its Increase over
   time changes. The rise is measured in played frames from there. A change of the percentage alone
   does not restart it: the rise goes on where it was, towards the new percentage. At bar 1 of a run,
   and of a preset started inside one, every rise starts from 0 %.

   ```
   Random bars 20 %, Increase over 2 min, switched on at 5:00 of a run
   played        5:00   6:00   7:00   8:00
   from bar 1    20 %   20 %   20 %   20 %     the 2 min passed long ago: no rise at all
   restarted      0 %   10 %   20 %   20 %     the rise that was asked for

   The percentage raised from 20 % to 30 % at 1:00 of a 2 min rise
   played        0:00   1:00   2:00
   chance         0 %   10 % → 15 %   30 %     the rise goes on, towards 30 %
   ```

7. **Not in live mode.** The tempo trainer does not apply in live mode (ADR-0020): metronomy sends
   Mute bars/beats off there and plans no speed trainer steps. Each preset keeps its own settings
   for when it is played outside live mode.

## Consequences

- TESTING §2.4 gains: the same seed gives the same silences; switching Random beats on changes no
  silenced bar; a change without a seed draws nothing again; switching off sounds at the next click;
  Regular bars restarts with a change of N or M; `setMute()` rejects every out-of-range value;
  `getMuteSeed()` after `stop()`; a preset started inside a run does not repeat the run's start;
  Increase over rises from 0 % when a mode is switched on while playing, and a change of percentage
  keeps the rise where it was.
- Increase over is measured in played frames from where its rise starts (item 6). Played frames
  restart with each preset (ADR-0020), and so does every rise.
- tickwave gains `MuteSpec::seed`, `setMute()` and `getMuteSeed()`, implemented on 2026-11-24 with
  ADR-0020 (`tickwave/tests/MuteTest.cpp`).
- Documents changed with this ADR: ENGINE §8 (two rows) and §9; PROPERTIES-1 §9, §9.3, §13.1, §13.4
  and §14; TESTING §2.4; DATA-FORMAT §4.5 (Increase over on import); REQUIREMENTS (the tempo
  trainer, §6); UI-SPEC §4.2 and §6; DOMAIN (`TempoTrainerSpec`); the ADR index.

## Alternatives considered

| Option | Rejected because |
|---|---|
| `/dev/random` | Unix only, and a test cannot repeat it |
| One generator drawing numbers in sequence | Switching one mode on uses up numbers and changes what the other silences; a pause or a change must remember where the sequence was |
| Two seeds, one per mode | The independence comes from the two dice, not from two numbers: two seeds set to the same value, with no dice apart, would give bar 5 and beat 5 the same roll. Tests and reports would have to carry two |
| The app always chooses the seed | An app that forgets gets the same silences every run, and every app repeats the same code |
| A list of silences generated once and looped | A musician practising for ten minutes would learn it, and the exercise would stop working |
| Regular bars counted from bar 1 after a change | A change can land in the middle of a silence: from 3+1 to 2+2 at bar 11 is silent at once |
| Switching off at the next bar | Up to a whole bar of silence after the switch: 6 s at 40 BPM in 4/4 |
| Increase over measured from bar 1 | A mode switched on after its time has passed starts at the full percentage at once, with no rise; changing the time mid-run makes the chance jump |
| Restarting the rise on a change of percentage too | A small adjustment of the target would drop the chance back to 0 % |
