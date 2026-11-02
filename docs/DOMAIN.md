# Domain model and glossary

The vocabulary of the app, and the types that carry it. Nothing here is Android-specific;
every type in this document lives in the pure-Kotlin `:core:model` module.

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
| **Subdivision** | `clicksPerBeat`: how many evenly-spaced clicks fill one beat. | Tuplet; we do not model tuplets separately |
| **Accent state** | Per-beat emphasis in standard mode: `ACCENT`, `NORMAL` or `MUTED`. | Volume |
| **Tick** | The integer time unit of the musical grid. 720 720 ticks per beat. See §4. | A click. Most ticks are silent |
| **Sound** | One of the three sounds a click can play: accent, beat or subdivision. The app has no others; in the advanced grid they are rows A, B and C. | A sound set, which supplies all three |
| **Cell** | One subdivision slot of the advanced grid. It plays any of the three sounds, several at once, or none. | A tick |
| **Voice** | One line of a polyrhythm: clicks spread evenly over the bar. | An engine voice, one sound being played (ENGINE.md §5) |
| **Pattern** | The contents of one bar, before it is compiled for playback. Mode-specific. | Schedule |
| **Schedule** | A compiled, mode-independent list of click events for one bar. What the engine plays. | Pattern |
| **Polyrhythm** | Two or three voices over one bar, written into the advanced grid by the generator (§5.3). | A mode. It is not one |
| **Preset** | A named snapshot of the music and the practice settings: tempo, metre, accents, mode, count-in, timer, trainer. | Sound set, which is a global preference |
| **Setlist** | An ordered list of presets, for a rehearsal or a gig. | Preset |
| **Count-in** | Bars or beats played before the piece proper, excluded from counters and timers. | Timer |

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
        val DEFAULT_MAX = Tempo(300_000_000)
        val ABSOLUTE_MAX = Tempo(900_000_000)
    }
}

enum class AccentState { ACCENT, NORMAL, MUTED }

/** One beat of a standard pattern. */
data class BeatSpec(val accent: AccentState = AccentState.NORMAL)

/** The three sounds every click is made of — rows A, B and C of the advanced grid. */
enum class Sound { ACCENT, BEAT, SUBDIVISION }

enum class Mode { STANDARD, ADVANCED }

/** Everything that determines what one bar sounds like. */
sealed interface Pattern {
    val beatsPerBar: Int
    val clicksPerBeat: Int

    data class Standard(
        override val beatsPerBar: Int,
        override val clicksPerBeat: Int,
        val beats: List<BeatSpec>,         // size == beatsPerBar
    ) : Pattern

    /** The grid. cells[b][s] holds the sounds of slot s of beat b: any of the three, or none. */
    data class Advanced(
        override val beatsPerBar: Int,
        override val clicksPerBeat: Int,
        val cells: List<List<Set<Sound>>>, // beatsPerBar rows of clicksPerBeat cells
    ) : Pattern
}

/** Input to the polyrhythm generator (§5.3). Not a pattern: its output is a Pattern.Advanced. */
data class PolyrhythmSpec(
    val beats: Int,                        // the pulse voice: 1..16 beats per bar
    val others: List<Int>,                 // one or two more voices, each 1..16 clicks per bar
)
```

### Limits

| Quantity | Range | Notes |
|---|---|---|
| `bpm` | 1 – 300, raised to 900 by preference | |
| `beatsPerBar` | 1 – 16 | |
| `clicksPerBeat` | 1 – 16 | |
| polyrhythm | 2 – 3 voices, each 1 – 16 per bar; must fit the grid (§5.3) | our limit |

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
time; the conversion lives in the engine (ENGINE.md §4) and nowhere else.

> 17-tuplets and beyond are not representable. That matches the 1–16 limit and is intentional.

---

## 5. Compiling a pattern to a schedule

Every mode compiles down to the same thing, so the engine only ever understands one structure:

```kotlin
/** One sounding event, positioned in the bar. */
data class ClickEvent(
    val tick: Int,          // 0 until TICKS_PER_BEAT * beatsPerBar
    val sound: Sound,       // which of the three
    val gain: Float,        // 0f..1f, before mixer and master volume
)

/** A compiled bar. Immutable, sorted by tick, safe to hand to the audio thread. */
class BarSchedule(
    val beatsPerBar: Int,
    val lengthTicks: Int,
    val events: Array<ClickEvent>,   // sorted ascending by tick
)
```

### 5.1 Standard

For beat `b` and subdivision slot `s` of `clicksPerBeat`:

- `tick = b * TICKS_PER_BEAT + s * TICKS_PER_BEAT / clicksPerBeat`
- `sound = ACCENT` if `s == 0 && beats[b].accent == ACCENT`,
  `BEAT` if `s == 0`, otherwise `SUBDIVISION`
- a beat whose accent is `MUTED` emits **no** events at all, including its subdivisions

### 5.2 Advanced

Same tick arithmetic. Each cell emits one event per sound it holds — none, one, two or all
three, at the same tick; the mixer sums them.

Standard is exactly the grid where every beat that is not muted holds `ACCENT` or `BEAT` in its
first cell and `SUBDIVISION` in every other cell, and a muted beat's cells are all empty. That
rule converts a standard pattern into a grid (`toAdvanced()`). It seeds the grid the first time
advanced mode is opened (§6) and backs the Reset of both the rhythm editor (UI-SPEC.md §4.1) and the main screen (§2.2), and a property test
checks that both forms compile to the same schedule (TESTING.md §2.3).

### 5.3 Polyrhythm generator

Polyrhythm is not a mode. The generator turns a `PolyrhythmSpec` into a `Pattern.Advanced` and
replaces the advanced pattern with it:

- `beatsPerBar = beats`. With `L` the least common multiple of `others`,
  `clicksPerBeat = L / gcd(L, beats)` — the smallest grid in which every voice lands on a cell.
- A voice of `n` clicks per bar sits on every `(beatsPerBar × clicksPerBeat / n)`-th cell,
  starting with the first.
- Each voice is written on its own row — one of the three sounds. Where voices coincide, always
  on the first cell, the cell holds both sounds and both play.
- A spec whose `clicksPerBeat` would pass 16 does not fit and is not offered. Two voices always
  fit; three not always: 3 and 5 over 4 fit, 7 and 8 over 9 do not.

Which voice takes which row, and where the generator is opened from, are still open
(UI-SPEC.md §12).

### Invariants (property-tested — see TESTING.md §2)

1. `events` is sorted by `tick`, ascending.
2. Every `tick` satisfies `0 <= tick < lengthTicks`.
3. Every `tick` is reachable exactly: no rounding is performed during compilation.
4. Compilation is pure and deterministic — same `Pattern`, same `BarSchedule`.
5. A `MUTED` beat and an empty cell contribute zero events; a cell holding `k` sounds
   contributes `k` events at the same tick.
6. Compilation allocates; it therefore happens off the audio thread, once per change.

---

## 6. Playback state

```kotlin
/** The complete snapshot handed to the engine. Immutable. Assembled from the current state
 *  and the global sound preferences — see PREFERENCES.md. */
data class PlaybackConfig(
    val tempo: Tempo,
    val tempoPercent: Int = 100,     // the % practice buttons, TP-9
    val pattern: Pattern,            // the active mode's pattern (Current state, below)
    val sounds: SoundBank,           // synth parameters and any decoded samples; never loaded lazily
    val mixer: MixerSettings,
    val masterGain: Float,
    val pan: Float,                  // -1f, 0f or +1f: the three-way pan preference
)

/** Practice settings that do not reach the audio thread. Saved with a preset. */
data class SessionConfig(
    val countIn: CountIn?,
    val timer: TimerSpec?,
    val trainer: TrainerSpec?,
)

sealed interface CountIn { data class Bars(val n: Int) : CountIn; data class Beats(val n: Int) : CountIn }
sealed interface TimerSpec { data class Bars(val n: Int) : TimerSpec; data class Seconds(val n: Int) : TimerSpec }

data class TrainerSpec(
    val startBpm: Int, val endBpm: Int, val stepBpm: Int,
    val trigger: Trigger,            // EveryBars(n) | EverySeconds(n)
    val shape: Shape,                // UP | DOWN | UP_THEN_DOWN
    val muteBars: MuteSpec? = null,  // randomised muting
)
```

`effectiveTempo = tempo × tempoPercent / 100`, computed in micro-BPM so that 90 % of 137 BPM
is 123.3 BPM exactly rather than drifting to an integer. The UI displays the rounded value.

### Current state

```kotlin
/** What the main screen is working on. Persisted continuously (DATA-FORMAT.md §1). */
data class CurrentState(
    val mode: Mode,
    val standard: Pattern.Standard,
    val advanced: Pattern.Advanced?,       // null until advanced mode is first opened
    val tempo: Tempo,
    val tempoPercent: Int,
    val session: SessionConfig,
    val masterVolume: Int,                 // 0..150 %, SN-4
    val muted: Boolean,
    val mixer: MixerSettings,
)
```

Both patterns are kept at once: switching modes changes `mode` and nothing else, so neither is
lost. The first time advanced mode is opened, its grid starts as `standard.toAdvanced()` (§5.2).
Each pattern keeps its own beats per bar and clicks per beat; tempo and the session settings are
shared by both modes.

---

## 7. Library entities

```kotlin
/** The music and the practice settings. Sound, volume, mixer and pan are global (PREFERENCES.md). */
data class Preset(
    val id: Uuid, val name: String,
    val tempo: Tempo, val pattern: Pattern, val session: SessionConfig,
)

data class Setlist(val id: Uuid, val name: String, val presetIds: List<Uuid>)     // references, not copies
```

Loading a preset replaces the pattern of its mode, switches to that mode, and leaves the other
mode's pattern alone (§6).

### Reference semantics

Setlists reference presets **by id**. Editing a preset changes every setlist that uses it.
This is what makes a preset library worth keeping.

Three consequences, all of which must be handled:

1. **Deleting** a preset that is in use must warn and name the setlists affected.
2. **Exporting** a setlist must transitively include every preset it references
   (DATA-FORMAT.md §4.3).
3. **Importing** must re-link references to the ids as they land in the local database.

---

## 8. Naming rules for the codebase

- `bpm` is a user-facing integer. `microBpm` is the stored value. Never a `Float` tempo.
- `tick` is musical position; `frame` is a sample index; `nanos` is wall clock. Never mix
  the three in one variable name, and never store a musical position as a duration.
- `click` for an audible event, `beat` for a pulse. A function called `onBeat` must not fire
  on subdivisions.
- `gain` is linear 0..1+; `volume` is the user-facing 0–150 % control. Convert at the boundary.
- Anything named `*Config` or `*Schedule` is immutable and safe to publish to the audio thread.
