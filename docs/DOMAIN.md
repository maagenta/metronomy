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
| **Accent state** | Per-beat emphasis: `ACCENT`, `NORMAL` or `MUTED`. | Volume |
| **Tick** | The integer time unit of the musical grid. 720 720 ticks per beat. See §4. | A click. Most ticks are silent |
| **Voice** | A sound-producing role — accent, beat, subdivision, or a polyrhythm part. | A polyphony slot (we call that a *voice slot*) |
| **Pattern** | The contents of one bar, before it is compiled for playback. Mode-specific. | Schedule |
| **Schedule** | A compiled, mode-independent list of click events for one bar. What the engine plays. | Pattern |
| **Preset** | A named snapshot of everything that affects playback. | Sound preset, which is only the sounds |
| **Song** | An ordered list of sections, each a preset played for a number of bars. | Setlist |
| **Setlist** | An ordered list of presets and/or songs, for a rehearsal or a gig. | Song |
| **Exercise** | A saved speed-trainer configuration. | Preset |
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
| 7/8 as 2+2+3 | in 3, uneven | 160 | 7 | 1 | **advanced mode** — accents on ticks 0, 2, 4 |

The last row is the boundary of the simple model: an *unequal* grouping needs a pattern,
not a number. That is what advanced rhythms mode exists for (§5.2).

> **Consequence, and a known support question:** changing `beatsPerBar` alone changes nothing
> audible unless at least one beat is accented or muted. The rhythm is determined by `bpm`
> and `clicksPerBeat`; `beatsPerBar` only says where the accent pattern repeats. This is
> correct behaviour — see `ME-6` and `FEATURES.md` §5.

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

/** A beat's emphasis plus its own subdivision override, if any. */
data class BeatSpec(
    val accent: AccentState = AccentState.NORMAL,
    val clicksOverride: Int? = null,      // null = use the bar's clicksPerBeat
)

enum class Mode { STANDARD, ADVANCED, POLYRHYTHM }

/** Everything that determines what one bar sounds like. */
sealed interface Pattern {
    val beatsPerBar: Int

    data class Standard(
        override val beatsPerBar: Int,
        val clicksPerBeat: Int,
        val beats: List<BeatSpec>,         // size == beatsPerBar
    ) : Pattern

    /** Per-beat grids. beats[b][s] is the emphasis of subdivision slot s of beat b. */
    data class Advanced(
        override val beatsPerBar: Int,
        val beats: List<List<AccentState>>,
    ) : Pattern

    /** Each voice divides the WHOLE BAR into n equal parts. e.g. listOf(3, 4) == 3:4. */
    data class Polyrhythm(
        override val beatsPerBar: Int,
        val divisions: List<Int>,          // 2..MAX_VOICES entries, each 1..16
    ) : Pattern
}
```

### Limits

| Quantity | Range | Source |
|---|---|---|
| `bpm` | 1 – 300, raised to 900 by preference | original 2.0.0, 1.2.3, 4.0.0 |
| `beatsPerBar` | 1 – 16 | original 1.2.3 |
| `clicksPerBeat` | 1 – 16 | original / store listing |
| polyrhythm divisions | 1 – 16 per voice, 2 – 4 voices | our limit |
| song section length | 1 – 100 000 bars | original 6.7.0 |

`beatsPerBar == 1` is legal and historically crash-prone — see TESTING.md.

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
Polyrhythms divide the *bar* by `n ≤ 16`, which is also exact because 720 720 is divisible
by every such `n` whatever `beatsPerBar` is.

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
    val voice: VoiceId,     // which sound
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
- `voice = ACCENT` if `s == 0 && beats[b].accent == ACCENT`,
  `BEAT` if `s == 0`, otherwise `SUBDIVISION`
- a beat whose accent is `MUTED` emits **no** events at all, including its subdivisions

### 5.2 Advanced

Same tick arithmetic, but the emphasis of each slot is read from the user's grid instead of
being derived. Standard is the special case where every beat's grid is
`[beat, sub, sub, …]`. The editor writes `Advanced`; nothing else differs.

### 5.3 Polyrhythm

For each division `d` in `divisions`, voice `v`:
`tick = k * lengthTicks / d` for `k in 0 until d`. Each voice gets a distinct sound.
Where two voices coincide (always at tick 0) both events are emitted; the mixer sums them.

### Invariants (property-tested — see TESTING.md §2)

1. `events` is sorted by `tick`, ascending.
2. Every `tick` satisfies `0 <= tick < lengthTicks`.
3. Every `tick` is reachable exactly: no rounding is performed during compilation.
4. Compilation is pure and deterministic — same `Pattern`, same `BarSchedule`.
5. A `MUTED` beat contributes zero events.
6. Compilation allocates; it therefore happens off the audio thread, once per change.

---

## 6. Playback state

```kotlin
/** The complete snapshot handed to the engine. Immutable. */
data class PlaybackConfig(
    val tempo: Tempo,
    val tempoPercent: Int = 100,     // the % practice buttons, TP-9
    val pattern: Pattern,
    val sounds: SoundBank,           // already-decoded samples; never loaded lazily
    val mixer: MixerSettings,
    val masterGain: Float,
    val pan: Float,                  // -1f..+1f
)

/** User-facing settings that do not reach the audio thread. */
data class SessionConfig(
    val countIn: CountIn?,
    val timer: TimerSpec?,
    val trainer: TrainerSpec?,
    val flashScreen: Boolean,
    val hideAnimationAboveBpm: Int,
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

---

## 7. Library entities

```kotlin
data class Preset(
    val id: Uuid, val name: String,
    val playback: PlaybackConfig, val session: SessionConfig,
)

data class Song(val id: Uuid, val name: String, val sections: List<Section>, val loop: Boolean)
data class Section(val presetId: Uuid, val lengthBars: Int)     // reference, not a copy

data class Setlist(val id: Uuid, val name: String, val items: List<SetlistItem>)
sealed interface SetlistItem { data class OfPreset(val id: Uuid); data class OfSong(val id: Uuid) }
```

### Reference semantics

Songs and setlists reference presets **by id**. Editing a preset changes every song and
setlist that uses it. This matches the original ("combine presets together to form songs")
and is what makes a preset library worth keeping.

Three consequences, all of which must be handled:

1. **Deleting** a preset that is in use must warn and name the songs/setlists affected.
2. **Exporting** a song or setlist must transitively include every preset it references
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
