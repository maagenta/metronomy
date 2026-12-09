# Domain model and glossary

The vocabulary of the app, and the types that carry it. Nothing here is Android-specific;
the types of the app live in the Kotlin `:core:model` module. The types of §5 that the engine consumes are implemented in C++, with the engine ([ADR-0016](adr/0016-cpp-audio-engine.md)).

> **The single most important idea in this document:** the app has no concept of a time
> signature. See §2.

---

## 1. Glossary

| Term | Meaning in this codebase | Not to be confused with |
|---|---|---|
| **Tempo** | Rate of beats, in beats per minute. Stored internally as `microBpm` (BPM × 1 000 000). | "Speed", which we never use as a noun |
| **Beat** | One pulse of the tempo. **Whatever note value the user decides it is** — crotchet, quaver, dotted crotchet. | A quarter note. It is not one |
| **Bar** | A group of `beatsPerBar` beats, repeating. The accent pattern spans exactly one bar. | Measure (synonym, but we say bar) |
| **Click** | One audible event. A beat may produce several clicks (subdivisions). | Beat |
| **Subdivision** | How many evenly-spaced clicks fill one beat. Set per beat; the main screen's Clicks/beat sets every beat at once ([ADR-0019](adr/0019-flexible-beat-cells.md)). | Tuplet; we do not model tuplets separately |
| **Accent state** | Per-beat emphasis in standard mode: `ACCENT`, `NORMAL` or `MUTED`. | Volume |
| **Tick** | The integer time unit of the musical grid. 720 720 ticks per beat. See §4. | A click. Most ticks are silent |
| **Frame** | One sample instant of the audio stream, 48 000 a second on most devices. Sound is written into frames, and the count of frames that have sounded is the only clock (ENGINE.md §1, §7). | A display frame, one redraw of the screen |
| **Sound** | One of the three sounds a click can play: accent, beat or subdivision. The app has no others; in the advanced grid they are rows A, B and C. | A sound set, which supplies all three: built in, or one of My sets, saved from Custom ([ADR-0032](adr/0032-custom-sound-saved-as-sets.md)) |
| **Sample** | One recorded sound that Custom plays for a sound: built in, or one of My sounds, played from its own base pitch, the pitch it was recorded at ([ADR-0066](adr/0066-each-sound-has-its-own-base-pitch-drums-as-recorded.md)); ([ADR-0027](adr/0027-custom-sound-recorded-sounds-and-my-sounds.md)). The screens call it a sound ("My sounds"). | A Sound: the accent, beat or subdivision it plays as |
| **Cell** | One click slot of a beat. It plays any of the three sounds, several at once, or none. | A tick |
| **Voice** | One line of a polyrhythm: clicks spread evenly over the bar. | An engine voice, one sound being played (ENGINE.md §5) |
| **Pattern** | The contents of one bar. The same type in both modes, and what the engine plays, as it is ([ADR-0044](adr/0044-engine-plays-the-pattern-from-the-last-tempo-change.md)). | Preset, which also holds the tempo and the practice settings |
| **Polyrhythm** | Two or three voices over one bar, written into the advanced grid by the generator (§5.3). | A mode. It is not one |
| **Preset** | A named snapshot of the music and the practice settings: tempo, metre, accents, mode, count-in, timer, tempo trainer. | Sound set, which is a global preference |
| **Setlist** | An ordered list of presets, for a rehearsal or a gig. | Preset |
| **Count-in** | Bars or beats played before the piece proper, excluded from counters and timers. | Timer |
| **Mark** | What the engine says about its own sound: from this frame on, this tempo and this rhythm, at this position (ENGINE.md §3). | A tempo marking (`TP-11`) |
| **Visual render** | The part of the app that works out and draws what moves with the sound: lights, counters, times. It follows the frames that have sounded and has no clock of its own (ENGINE.md §7). | The engine's render loop, which writes sound (ENGINE.md §5) |

---

## 2. There is no time signature

A written time signature such as `6/8` does not determine how a metronome should click,
because it does not say **what the beat is**. The user must supply three independent facts:

1. **How many beats per minute** → `bpm`
2. **How many beats per bar** → `beatsPerBar`
3. **How many clicks per beat** → `clicksPerBeat`

The app stores exactly these three numbers and makes no assumption that a beat is a
quarter note. This is what lets it express compound and irregular metres with one simple model.

### Worked examples

| Written | How it is felt | `bpm` | `beatsPerBar` | `clicksPerBeat` | Audible result |
|---|---|---|---|---|---|
| 4/4, ♩=80 | in 4 | 80 | 4 | 1 | crotchets |
| 4/4, ♩=80 | in 4 | 80 | 4 | 2 | quavers |
| 4/4, ♩=80 | in 4 | 80 | 4 | 4 | semiquavers |
| 4/4, ♩=80 | in 4, triplets | 80 | 4 | 3 | triplet quavers |
| 3/4, ♩=120 | in 3 | 120 | 3 | 1 | waltz |
| 6/8, ♪=80 | in 6 | 80 | 6 | 1 | six quaver beats |
| 6/8, ♩.=80 | in 2 | 80 | 2 | 3 | two dotted-crotchet beats, quavers audible |
| 12/8, ♩.=60 | in 4 | 60 | 4 | 3 | four dotted-crotchet beats |
| 2/2 (cut common), ♩=100 | in 2 | 50 | 2 | 2 | minim beats, crotchets audible |
| 7/8, ♪=160 | in 7, even | 160 | 7 | 1 | seven equal quavers |
| 7/8 as 2+2+3 | in 3, uneven | 160 | 7 | 1 | accents on beats 1, 3 and 5 |

The last row needs nothing more than accents: an *unequal* grouping is a choice of which beats
to accent. What numbers and per-beat accents cannot express is a pattern *inside* the beat —
swing, a shuffle, an off-beat accent. That is what advanced mode is for (§5.2).

> **Consequence, and a known support question:** changing `beatsPerBar` alone changes nothing
> audible unless at least one beat is accented or muted. The rhythm is determined by `bpm`
> and `clicksPerBeat`; `beatsPerBar` only says where the accent pattern repeats. This is
> correct behaviour — see `ME-6`.

---

## 3. Core types

```kotlin
/** Tempo. Stored at micro-BPM so that percentage multipliers never round-trip badly. */
@JvmInline value class Tempo(val microBpm: Long) {
    val bpm: Double get() = microBpm / 1_000_000.0
    companion object {
        val MIN = Tempo(1_000_000)         // 1 BPM
        val DEFAULT = Tempo(120_000_000)   // 120 BPM: the first launch, New preset, and holding Reset
        val DEFAULT_MAX = Tempo(300_000_000)
        val ABSOLUTE_MAX = Tempo(900_000_000)
    }
}

enum class AccentState { ACCENT, NORMAL, MUTED }

/** The three sounds every click is made of — rows A, B and C of the advanced grid. */
enum class Sound { ACCENT, BEAT, SUBDIVISION }

enum class Mode { STANDARD, ADVANCED }

/** One cell (one click slot): the sounds it plays together. An empty set is silence. */
typealias Cell = Set<Sound>

/** One beat: one cell, or several cells that split the beat equally (1 to 16). */
typealias Beat = List<Cell>

/** Everything that determines what one bar sounds like. Beats per bar and clicks per beat are
 *  not stored: they are the sizes of this list and of each beat. The same type in both modes. */
data class Pattern(val beats: List<Beat>)      // 1 to 16 beats; each beat 1 to 16 clicks

/** Input to the polyrhythm generator (§5.3). Not a pattern: its output is a Pattern. */
data class PolyrhythmSpec(
    val beats: Int,                        // voice A, the pulse: 1..16 beats per bar
    val voiceB: Int,                       // voice B: clicks per bar, 1..16
    val voiceC: Int?,                      // voice C: clicks per bar, 1..16; null = two voices
)
```

### Limits

| Quantity | Range | Notes |
|---|---|---|
| `bpm` | 1 – 300, raised to 900 by preference | |
| `beatsPerBar` | 1 – 16 | |
| clicks per beat | 1 – 16, set per beat. The main screen's Clicks/beat sets every beat to the same number | [ADR-0019](adr/0019-flexible-beat-cells.md) |
| polyrhythm | 2 or 3 voices: A is 1 – 16 beats per bar; B and C (C optional) are 1 – 16 clicks per bar; clicks per beat must be 16 or less (§5.3) | our limit |

`beatsPerBar == 1` is legal and historically crash-prone — see TESTING.md.

A new standard pattern accents beat 1 and leaves the others normal. When `beatsPerBar` changes,
the beats that remain keep their state and new beats come in normal (`ME-5`).

---

## 4. Musical time: the tick grid

All musical positions are integers. The unit is the **tick**.

```kotlin
const val TICKS_PER_BEAT = 720_720   // = lcm(1..16)
```

720 720 is the least common multiple of 1 through 16, so **every** subdivision the app
supports divides a beat exactly, with no remainder and no floating point:

| Subdivision | Ticks per click |
|---|---|
| 1 | 720 720 |
| 2 | 360 360 |
| 3 | 240 240 |
| 5 | 144 144 |
| 7 | 102 960 |
| 11 | 65 520 |
| 13 | 55 440 |
| 16 | 45 045 |

A bar is `TICKS_PER_BEAT × beatsPerBar` ticks — at most 11 531 520, comfortably inside `Int`.
Polyrhythms are written into the advanced grid (§5.3), so every click sits on a cell and needs
nothing more.

Tempo does not appear in this grid at all. Ticks are musical position; samples are physical
time; the conversion is the engine's (ENGINE.md §4). The visual render makes it backwards, from
the frames that have sounded to ticks, to know where the sound is (ENGINE.md §7). Nothing else
converts.

> 17-tuplets and beyond are not representable. That matches the 1–16 limit and is intentional.

---

## 5. How a pattern becomes clicks

Every mode writes the same `Pattern`, and the engine plays it as it is: there is no compile step
and no schedule ([ADR-0044](adr/0044-engine-plays-the-pattern-from-the-last-tempo-change.md)). In tickwave the `Pattern` is a plain value of
fixed size: 1 to 16 beats, each of 1 to 16 cells, each cell a set of 0 to 3 of the three sounds.
Read from its text with `Pattern::parse` (PROPERTIES §4.1), off the audio thread; then copied whole
to it, with the other settings.

### 5.1 Standard

For beat `b` with `k` clicks, and click `s` of that beat:

- `tick = b * TICKS_PER_BEAT + s * TICKS_PER_BEAT / k`
- the click plays the sounds of its cell (§5.2). A cell with no sounds is silence and plays nothing.
- Muting a beat (ME-5) silences all its clicks, subdivisions included
  ([ADR-0019](adr/0019-flexible-beat-cells.md)).

### 5.2 Advanced

A click is a cell. It plays every sound it holds — none, one, two or all three, at the same
tick; the mixer sums them. Any beat can have any number of cells, from 1 to 16, and any cell can hold
any sounds, in any position ([ADR-0019](adr/0019-flexible-beat-cells.md)).

The standard pattern and the advanced grid are this same pattern. There is no conversion step, so
`toAdvanced()` is no longer needed. The Reset of the rhythm editor (UI-SPEC.md §4.1) and of the main
screen (§2.2) returns the pattern to its default.

When the Clicks/beat control changes, every beat gets that number of cells. The new cells play the subdivision sound
([ADR-0019](adr/0019-flexible-beat-cells.md)).

### 5.3 Polyrhythm generator

Polyrhythm is not a mode. The generator turns a `PolyrhythmSpec` into a `Pattern` and
replaces the advanced pattern with it:

- `beatsPerBar = beats`: voice A, the pulse, is the number of beats. Voice B is clicks per bar;
  voice C is clicks per bar too, or `null` when it is left out, which gives a two-voice polyrhythm.
- `clicksPerBeat = lcm(beats, B, C) / beats`, leaving out C when it is `null`. It is the smallest
  uniform grid in which every voice lands on a cell, and it equals `L / gcd(L, beats)` with `L` the
  least common multiple of the voices other than A. Example: A 4, B 3, C 5 gives lcm 60 and
  60 / 4 = 15 clicks per beat. Without A in the lcm the division would not be whole.
- A voice of `n` clicks per bar sits on every `(beatsPerBar × cellsPerBeat / n)`-th cell,
  starting with the first.
- Each voice is written on its own row — one of the three sounds. Where voices coincide, in the
  first cell of a bar or further in, the cell holds the sounds of all of them and all of them play.
- A spec whose `clicksPerBeat` would pass 16 does not fit and is not offered, so a spec fits only
  when `clicksPerBeat` is 16 or less: 3 and 5 over 4 fit (15 clicks per beat), 7 and 8 over 9 do not
  (56), and 5 and 7 over 1 do not (35).

Voice A writes row A, Voice B row B and Voice C row C, in the order of the pickers (UI-SPEC.md
§12.3, view 2.2). Where the generator
is opened from is decided in [ADR-0015](adr/0015-polyrhythm-button-in-action-row.md).

### Invariants (property-tested — see TESTING.md §2)

On the clicks the engine plays, for any valid `Pattern`:

1. They come in tick order, one after another, bar after bar.
2. Each is at `b × TICKS_PER_BEAT + s × TICKS_PER_BEAT / k` within its bar, and every tick is
   reachable exactly: no rounding happens in ticks.
3. Each sounds on its exact frame, worked out from the last tempo change (ENGINE.md §4).
4. The same `Pattern` at the same tempo always plays the same clicks.
5. An empty cell (silence) plays nothing; a cell holding `k` sounds plays the `k` at the same
   tick.
6. Nothing is built or allocated on the audio thread: the `Pattern` is copied to it as it is.

---

## 6. Playback state

What sounds is not handed to the engine as one value. The app calls tickwave's setters with the
current state (below) and the sound preferences ([PREFERENCES.md](PREFERENCES.md)): `setTempo` and
`setTempoPercent`, `setPattern` with the active mode's pattern, `setSound` with the three sounds
in a `SoundSet`, decoded and prepared ahead ([ADR-0028](adr/0028-sound-reaches-tickwave-decoded.md),
[ADR-0031](adr/0031-sound-loaded-and-prepared-ahead.md)), and `setMasterVolume` and
`setMixerFader`, in percent. tickwave keeps its own copy of them, the snapshot of ENGINE.md §3
([ADR-0020](adr/0020-live-mode-switches-presets-in-one-run.md)); the app builds none. No pan: the
engine writes mono, and the output pans when it duplicates it (ENGINE.md §6).

```kotlin
// The practice settings, saved with a preset as `countIn`, `timer`, `mute` and `speedTrainer`, flat
// in `Preset` (§7), as they are in tickwave's `Preset`, in a row of the preset table and in the
// file (ADR-0055). They change what sounds — the count-in's clicks, the stop, the tempo steps, the
// silenced bars. The engine needs the count-in, the timer and Mute bars/beats (ENGINE.md §9). They
// reach it through its setters, and a whole preset through `startPreset` (ADR-0020). The speed
// trainer stays in the app, which sends the engine one scheduled step at a time (`setTempoAt`,
// ADR-0022).

/** Off keeps the values, so turning the switch back on restores them. */
data class CountIn(
    val enabled: Boolean,            // default false
    val unit: CountInUnit,           // BARS | BEATS; default BARS
    val n: Int,                      // 1..99; default 1
)
data class TimerSpec(
    val enabled: Boolean,            // default false
    val unit: TimerUnit,             // BARS | TIME; default BARS
    val bars: Int,                   // 1..9999; default 16
    val seconds: Int,                // 0..5999 (99:59); default 0, no time set
) {
    val armed get() = enabled && (unit == TimerUnit.BARS || seconds > 0)
}

// The speed trainer and Mute bars/beats are two settings, each with its own switch; off keeps the
// values. The Tempo trainer sheet (view 3.1) holds both, and its button is lit when either is on.
// Neither applies in live mode (ADR-0020): the app sends Mute bars/beats off and plans no steps.

/** Planned by the app, which schedules one step ahead in the engine (ADR-0022). The start is the
 *  tempo when the speed trainer is switched on; switched off, the tempo stays where it is. */
data class SpeedTrainerSpec(
    val enabled: Boolean,            // default false
    val maximumTempoOn: Boolean,     // default false; off: the maximum is the Max BPM preference,
                                     // and maximumBpm keeps its value
    val maximumBpm: Int,             // 1..maxBpm; default 135
    val stepBpm: Int,                // 1..maxBpm; default 5
    val trigger: StepTrigger,
    val shape: Shape,                // UP | DOWN | UP_THEN_DOWN; default UP
)

/** When the speed trainer steps. Each unit keeps its own number, so switching units restores it.
 *  A step lands on a beat, so it never comes more often than once per beat: with fewer seconds
 *  than a beat lasts, the trainer steps at every beat. */
data class StepTrigger(
    val unit: StepUnit,              // BARS | SECONDS; default BARS
    val bars: Int,                   // 1..99; default 4
    val seconds: Int,                // 1..600 (10 min); default 30
)

/** The three can be combined: a click is silent if any of them mutes it. */
data class MuteSpec(
    val enabled: Boolean,            // default false
    val regularBars: RegularMute,
    val randomBars: RandomMute,
    val randomBeats: RandomMute,
)
data class RegularMute(
    val enabled: Boolean,            // default false
    val playBars: Int,               // 1..99; default 3
    val muteBars: Int,               // 1..99; default 1
)
data class RandomMute(
    val enabled: Boolean,            // default false
    val percent: Int,                // 5..95, in steps of 5; default 20
    val increaseOverSeconds: Int,    // 0 (off) | 30 | 60 | 120 | 300; default 0
)

/**
 * One fader per click type (SN-3). Global, like the volume: not saved in a preset. The count-in's
 * clicks do not go through them: only the master volume and mute reach those.
 * Restore mixer sets all three back to the defaults below; master volume and mute are not part of it.
 */
data class MixerSettings(
    val accent: Int,                 // 0..150 %; default 100
    val beat: Int,                   // 0..150 %; default 100
    val subdivision: Int,            // 0..150 %; default 100
)
```

`tempoAfterPercent = tempo × tempoPercent / 100`, computed by the engine from what `setTempo` and
`setTempoPercent` set, in micro-BPM so that 90 % of 137 BPM is 123.3 BPM exactly rather than
drifting to an integer. The UI displays the rounded value.

### Current state

```kotlin
/** What the main screen is working on. Persisted continuously (DATA-FORMAT.md §1). */
data class CurrentState(
    val mode: Mode,
    val standard: Pattern,
    val advanced: Pattern?,                // null until advanced mode is first opened
    val tempo: Tempo,
    val tempoPercent: Int,
    val countIn: CountIn,
    val timer: TimerSpec,
    val mute: MuteSpec,
    val speedTrainer: SpeedTrainerSpec,
    val masterVolume: Int,                 // 0..150 %, starts at 100 %, SN-4
    val muted: Boolean,
    val mixer: MixerSettings,
)
```

Both patterns are kept at once: switching modes changes `mode` and stops playback
([ADR-0023](adr/0023-previews-only-while-stopped.md)), and neither pattern is lost. The first time advanced mode is opened, its grid starts as a copy of the standard pattern (§5.2).
Each pattern keeps its own beats and cells; tempo and the practice settings (`countIn`,
`timer`, `mute` and `speedTrainer`) are shared by both modes.

---

## 7. Library entities

```kotlin
/** The music and the practice settings. Sound, volume, mixer and pan are global (PREFERENCES.md).
 *  Every field has the same name and shape in a row of the preset table (DATA-FORMAT §2) and in an
 *  entry of `presets` in the file (METRONOMY-FILE §3), and, but `id`, `name`, `mode` and
 *  `speedTrainer`, in tickwave's `Preset`: ADR-0055. The app runs the speed trainer; tickwave has
 *  none. */
data class Preset(
    val id: Uuid, val name: String, val mode: Mode,
    val tempo: Tempo, val pattern: Pattern,
    val countIn: CountIn, val timer: TimerSpec,
    val mute: MuteSpec, val speedTrainer: SpeedTrainerSpec,
)

data class Setlist(
    val id: Uuid, val name: String,
    val presetIds: List<Uuid>,                  // references, not copies
    val pauseBetweenItemsSeconds: Int = 0,      // 0..3599 (59:59); 0 is none (TM-10): the setlist's, not a preset's
)
```

The pause between items belongs to the setlist: it is set for an occasion, and a preset is reused
across setlists. It is the app's, not the engine's (ADR-0020 item 10).

Loading a preset replaces the pattern of its mode, switches to that mode, and leaves the other
mode's pattern alone (§6).

### Reference semantics

Setlists reference presets **by id**. Editing a preset changes every setlist that uses it.
This is what makes a preset library worth keeping.

Three consequences, all of which must be handled:

1. **Deleting** a preset that is in use must warn and name the setlists affected; on Delete it is
   taken out of them in the same write, and Undo puts it back where it was
   ([ADR-0033](adr/0033-deleting-a-preset-in-use-takes-it-out-of-its-setlists.md)).
2. **Exporting** a setlist must transitively include every preset it references
   (METRONOMY-FILE.md §4).
3. **Importing** must re-link references to the ids as they land in the local database.

---

## 8. Naming rules for the codebase

- `bpm` is a user-facing integer. `microBpm` is the stored value. Never a `Float` tempo.
- `tick` is musical position; `frame` is a sample index; `nanos` is wall clock. Never mix
  the three in one variable name, and never store a musical position as a duration.
- `click` for an audible event, `beat` for a pulse. A function called `onBeat` must not fire
  on subdivisions.
- `gain` is linear 0..1+; `volume` is the user-facing 0–150 % control. Convert at the boundary.
- Anything named `*Config`, and the `Pattern`, is immutable. Nothing the app holds is shared with
  the audio thread: tickwave copies what its setters are given (ENGINE.md §3).
