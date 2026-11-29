# ADR-0045 — `tickwave_sync` says where the music is at a frame; the app shows it

- **Status:** Accepted; implemented in tickwave (2026-11-28); a slower tempo before its click
  settled on 2026-11-29 (PROPERTIES C20)
- **Date:** 2026-11-28
- **Platform:** Common
- **Amends:** [ADR-0021](0021-sound-only-engine.md): the rule that places each thing (a third
  answer, *where the music is*), item 4 (the visual render no longer works the position out itself),
  its cost (the arithmetic written twice) and its two open points, both settled here.
- **Resolves:** PROPERTIES C15.
- **Builds on:** ADR-0021 (marks and the frame heard), [ADR-0044](0044-engine-plays-the-pattern-from-the-last-tempo-change.md)
  (each click placed from the last tempo change), [ADR-0026](0026-sound-sets-ogg-vorbis.md)
  (`tickwave_ogg`, the precedent of an optional library beside the engine),
  [ADR-0039](0039-android-ios-and-web-on-one-engine.md) (three platforms, one engine),
  [ADR-0040](0040-web-app-lit-typescript-tickwave-in-audioworklet.md) and
  [ADR-0041](0041-ios-app-swiftui-all-native.md) (the web and iOS reach tickwave through C functions).

## Context

ADR-0021 split the work in three: tickwave makes the sound and writes marks, the output says which
frame is being heard, and the visual render works out the rest. To do so the visual render turns a
mark and a frame into a position, "bar 1, beat 2", with the arithmetic of ENGINE §4 run backwards.
ADR-0021 left two points open: whether tickwave ships that conversion or the app writes its own, and
which module of the app holds it, since vibration and the notification need it from the service and
not from a screen.

Since then the app has become three apps (ADR-0039): Kotlin on Android, Swift on iOS, TypeScript on
the web. The conversion is short, but it has traps that give a wrong beat every time, not a drift:

- **Negative numbers.** Before bar 1 the position is negative. Kotlin, Swift and JavaScript round a
  division towards zero, and their remainder of a negative number is negative: during a count-in,
  `−3 mod 4` gives −3, a beat light that does not exist, where the beat is 1.
- **Bars after a change of rhythm** are counted from `barTick`, not from the mark's `tick`.
- **64-bit integers.** JavaScript's numbers are exact only up to about 9 × 10¹⁵; the conversion
  multiplies numbers past that after a while at high tempos.

Written three times, each copy can fall into each trap on its own. tickwave already does this
arithmetic for its own clicks (ENGINE §4.4).

The owner set the rule on 2026-11-10: tickwave is the sound engine, and everything visual is worked
out apart. The position of the music is not visual: it is a fact about the sound. ADR-0021's own
table puts it on tickwave's side, and the beat lights on the other.

## Decision

1. **The rule, restated.** tickwave makes the sound and says where the sound is; it never says what
   is seen. Three questions place anything new:

   | Question | Where it goes |
   |---|---|
   | Does it change what sounds? | `tickwave`, the engine |
   | Does it say where the music is, or what sounds, at a frame? | `tickwave_sync` |
   | Is it how that is shown or felt? | the app: its visual render |

2. **`tickwave_sync` is a library of its own, in the tickwave repository**, beside the engine, as
   `tickwave_ogg` is: its own CMake target and header, `include/tickwave/Sync.hpp`. It uses the
   engine's `Mark` and `Pattern` and nothing else of it: it makes no sound, starts no thread, holds
   no state, reads no clock and allocates nothing. `Metronome` does not change and does not know it
   exists. An app links it only if it wants it.

3. **Two pure functions:**

   ```cpp
   namespace tickwave {

   // Where the music is at one frame.
   struct Position {
       State state;                    // of the mark that holds; the position moves only while Playing
       std::int64_t tick;              // ticks from the first beat of bar 1; negative before it
       std::int64_t bar;               // from bar 1 on, the bar sounding (0 is bar 1),
       int beat;                       //   the beat in it
       int cell;                       //   and the cell in that beat
       std::int64_t beatTick;          // where that beat starts
       std::int64_t cellTick;          // where that cell starts: a new value is the next click
       std::uint8_t sounds;            // which of the three sounds that cell plays; 0 for none
       bool muted;                     // Mute bars/beats silences it
       std::int64_t microBpm;          // the tempo
       std::int64_t playedFrames;      // played inside bars of the preset, up to this frame
       std::int64_t runPlayedFrames;   // the same, over the whole run
       int preset;                     // the preset sounding, 1 after play()
   };

   // The mark that holds for `frame`: the newest one not after it; nullptr if there is none.
   const Mark* markAt(const Mark* marks, std::size_t count, std::int64_t frame) noexcept;

   // Where the music is at `frame`, from the mark that holds for it.
   Position positionAt(const Mark& mark, std::int64_t frame, int sampleRate) noexcept;

   }  // namespace tickwave
   ```

   Implemented with these fields (PROPERTIES §10.1, `include/tickwave/Sync.hpp`), held to item 1.
   In a count-in `bar` is negative, −1 being the last bar before bar 1, and `beat` is the beat in
   it, so no reader has to divide a negative number; a count-in in beats has no bars, so each of
   its beats is a bar of one beat.

4. **The arithmetic is the exact inverse of `ticksToFrames`, from the mark**: `tick` is the last
   tick whose frame, worked out as the engine works it out, has been reached, in 64-bit integers
   with the product in 128 bits, so a run of hours stays exact. It is not the formula of ENGINE
   §4.4, which the engine uses between clicks and which can fall one frame short of a click; ENGINE
   §4.4 gives the example. It gives the clicks the engine played to within one frame: exactly from
   a mark where the tempo began, at most one frame early from a mark written at another click (a
   change of rhythm, bar 1), and at most one frame late from one written between clicks (a resume),
   since the engine places each click from the last tempo change (ADR-0044). One frame is 21 µs at
   48 kHz; a screen draws every 16 ms.

5. **Nothing for a screen.** No formatted time, no "what is left of the count-in", no counter reset,
   no Keep after stop, no colour, no state for a button. The latency offset (`EN-5`) is the app's:
   it takes it off the frame before asking. The frame heard comes from the output, as before;
   `tickwave_sync` does not know where it comes from.

6. **Each platform calls it**, with the frame heard, each time it draws, and from wherever else
   follows the sound:
   - **Android:** through the JNI bridge, from the service (vibration, the notification) and from the
     screens.
   - **iOS:** through the C functions over tickwave (ADR-0041), which gain `markAt` and `positionAt`,
     in the same XCFramework.
   - **The web:** the page loads `tickwave_sync` as a WebAssembly module of its own, small and
     without the engine, through the same C functions. It is built in the same build as the
     worklet's tickwave, so both read a mark's bytes the same way. The worklet posts each new mark to
     the page as soon as it is written, as bytes (ADR-0040 item 5).

7. **Tests, on the host, against the real sound.** `tests/SyncTest.cpp` links tickwave and renders
   runs with a count-in in bars and in beats, faster and slower tempos, a change of rhythm, a pause,
   presets, Mute bars/beats and a timer, at 1 to 900 BPM. At the frame of every click, `positionAt`
   gives that click, to within one frame, and exactly from the start of a run; between clicks, the
   click before. `tests/SyncAloneTest.cpp` links `tickwave_sync` without the engine, with marks
   written by hand: `markAt`, the count-in, and the arithmetic against an exact reference in 128
   bits, up to a billion beats from a mark at 44.1 to 192 kHz. The apps test only what they make of
   a position (TESTING §2.5).

Example, at 120 BPM in 4/4 and 48 kHz, a beat is 24 000 frames. tickwave writes a mark at frame
96 000, where bar 1 starts. The output says frame 120 000 is being heard. The app calls
`markAt`, which gives that mark, and `positionAt`, which gives bar 0 (bar 1), beat 1 (the second),
cell 0: the app lights the second beat. On Android, iOS and the web the same code gives that answer.

## Consequences

- The conversion is written once, in C++, beside the arithmetic it reverses, and tested against the
  clicks tickwave renders. The three apps cannot disagree on where the music is.
- ADR-0021's cost, the arithmetic written twice, in tickwave and in the app, is gone, and so is the
  question of which module of the app holds it: no module of the app does.
- tickwave's engine stays sound only. Its API, `Metronome`, is unchanged; `countInLeft` and the like
  stay out (item 5).
- The web gets 64-bit integers for the conversion, which TypeScript would not have.
- Two WebAssembly modules on the web, the worklet's and the page's, must come from the same build.
- Documents changed with this ADR: ADR-0021 (amended), ADR-0040 (item 5), ADR-0041 (items 2, 8 and
  10), ENGINE (§2, §4.4, §7), TESTING §2.5, REQUIREMENTS (decisions table), the ADR index; in
  tickwave, PROPERTIES (the libraries, §10.1, C15).
- Implemented on 2026-11-28: `include/tickwave/Sync.hpp` and `src/Sync.cpp`, with `src/MulDiv.hpp`,
  the 128-bit product, now shared with the engine; `kTicksPerBeat` is public, in `Mark.hpp`, and
  `Pattern`'s default constructor is in its header, so that a `Mark` can be made from the headers
  alone. The C functions come with each platform's bridge.

## Open points

1. ~~**A slower tempo, before its click** (PROPERTIES C20). A change of tempo applies at the next
   click (ADR-0043), and its mark is written there; until then the mark before holds, and the
   position runs on at the tempo before. Slowing down, it reaches the next click before it sounds:
   from 120 to 60 BPM just after a click, half a second early. The same with a change of rhythm to
   fewer cells. The fix is the engine's, a mark written as soon as it takes the change: the owner
   decides.~~ Settled on 2026-11-29 by the owner, with the engine's fix: in the block where tickwave
   takes a change that makes the next click sound later (for a step of the speed trainer, at the
   click before), it writes a mark with a new field, `holdTick`, the next cell of the pattern in
   force, and `positionAt` keeps the position before it until the click writes its own mark. One
   such mark between two clicks; a faster change needs none. A larger drop was worse than written
   here: from 120 to 30 BPM the position reached bar 2 and jumped back. `tests/SyncTest.cpp`
   checks every frame of each case (TESTING §2.5).

## Alternatives considered

| Option | Rejected because |
|---|---|
| The conversion inside the engine, as a method or a function of `tickwave` | It serves only those who follow the sound, and on the web the page cannot reach the worklet's engine: it would load the whole engine a second time to call one function |
| Each app writes its own, checked against a file of runs that tickwave's tests write | Three copies in three languages, each able to fall into each trap; TypeScript has no 64-bit integers; the file ties them to the sound only where a test covers it |
| Each app writes its own, with nothing shared | Nothing ties the three to what sounds; a wrong beat in one is found by eye |
| A module of its own in the root repository | The arithmetic is tickwave's own (ENGINE §4.4) and must be built with the same `Mark`; apart, the two could drift out of step |
