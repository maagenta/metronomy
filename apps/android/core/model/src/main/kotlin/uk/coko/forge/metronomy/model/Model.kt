package uk.coko.forge.metronomy.model

import java.util.UUID

// The app's domain types (DOMAIN.md), with the names and shapes the database and the .metronomy
// file have (ADR-0055), and the preferences of DATA-FORMAT §3 with their own key names. The web
// app's src/shared/model.ts is the same model in TypeScript.

enum class Mode { Standard, Advanced }

enum class CountInUnit { Bars, Beats }
enum class TimerUnit { Bars, Time }
enum class TriggerUnit { Bars, Seconds }
enum class Shape { Up, Down, UpThenDown }

data class CountIn(val enabled: Boolean = false, val unit: CountInUnit = CountInUnit.Bars, val n: Int = 1)

/** Stop after: bars 1..9999, or seconds 0..5999 where 0 is no time set. */
data class TimerSpec(
    val enabled: Boolean = false,
    val unit: TimerUnit = TimerUnit.Bars,
    val bars: Int = 16,
    val seconds: Int = 0,
) {
    /** Armed: on, and in bars or with a time set (TM-1). */
    val armed: Boolean get() = enabled && (unit == TimerUnit.Bars || seconds > 0)
}

data class RegularMute(val enabled: Boolean = false, val playBars: Int = 3, val muteBars: Int = 1)

/** percent 5..95 in steps of 5; increaseOverSeconds 0, 30, 60, 120 or 300. */
data class RandomMute(val enabled: Boolean = false, val percent: Int = 20, val increaseOverSeconds: Int = 0)

data class MuteSpec(
    val enabled: Boolean = false,
    val regularBars: RegularMute = RegularMute(),
    val randomBars: RandomMute = RandomMute(),
    val randomBeats: RandomMute = RandomMute(),
)

data class Trigger(val unit: TriggerUnit = TriggerUnit.Bars, val bars: Int = 4, val seconds: Int = 30)

data class SpeedTrainerSpec(
    val enabled: Boolean = false,
    val maximumTempoOn: Boolean = false,
    val maximumBpm: Int = 135,
    val stepBpm: Int = 5,
    val trigger: Trigger = Trigger(),
    val shape: Shape = Shape.Up,
)

/** The music and the practice settings (DOMAIN §7). `tempo` in micro-BPM, `pattern` in tickwave's
 *  notation, written in the one form of DATA-FORMAT §2.1. */
data class Preset(
    val id: String,
    val name: String,
    val mode: Mode,
    val tempo: Long,
    val pattern: String,
    val countIn: CountIn = CountIn(),
    val timer: TimerSpec = TimerSpec(),
    val mute: MuteSpec = MuteSpec(),
    val speedTrainer: SpeedTrainerSpec = SpeedTrainerSpec(),
)

data class Setlist(
    val id: String,
    val name: String,
    val presetIds: List<String>,
    val pauseBetweenItemsSeconds: Int = 0, // 0..3599
)

data class Mixer(val accent: Int = 100, val beat: Int = 100, val subdivision: Int = 100) {
    val isDefault: Boolean get() = accent == 100 && beat == 100 && subdivision == 100
}

/** What the main screen is working on, persisted continuously (DOMAIN §6, DATA-FORMAT §1). */
data class CurrentState(
    val mode: Mode = Mode.Standard,
    val standard: String = DEFAULT_STANDARD,
    val advanced: String? = null,
    val tempo: Long = TEMPO_DEFAULT, // micro-BPM
    val tempoPercent: Int = 100,
    val countIn: CountIn = CountIn(),
    val timer: TimerSpec = TimerSpec(),
    val mute: MuteSpec = MuteSpec(),
    val speedTrainer: SpeedTrainerSpec = SpeedTrainerSpec(),
    val masterVolume: Int = 100,
    val muted: Boolean = false,
    val mixer: Mixer = Mixer(),
    /** The preset loaded, until another is loaded, Reset is pressed or it is deleted (UI-SPEC §2.2). */
    val loadedPresetId: String? = null,
)

enum class ColourName(val hex: Long, val ring: Long) {
    RED(0xFFE5484D, 0xFF7A2427),
    ORANGE(0xFFF07A12, 0xFF8A3A06),
    YELLOW(0xFFE3CF1A, 0xFF7A6A08),
    GREEN(0xFF4CC38A, 0xFF23664A),
    BLUE(0xFF5AA9E6, 0xFF2C5A7C),
    PURPLE(0xFFA78BFA, 0xFF57478A),
    WHITE(0xFFF2F2F2, 0xFF7D7D7D),
}

data class RoleSound(val sound: String, val hz: Double, val lengthMs: Int)

/** A role as it plays: the pitch it is at, and the pitch its sound was recorded at (ADR-0061). */
data class PlayRole(val sound: String, val hz: Double, val lengthMs: Int, val base: Double)

data class MySound(val id: String, val name: String, val lengthMs: Int, val baseHz: Double)

data class MySet(val id: String, val name: String, val accent: RoleSound, val beat: RoleSound, val subdivision: RoleSound)

enum class Pan { CENTER, LEFT, RIGHT }
enum class BufferProfile(val bursts: Int) { MINIMUM(2), LOW_LATENCY(4), BALANCED(8), STABLE(16) }
enum class VibrationMode { OFF, WITH_SOUND, ONLY }
enum class VibrationStrength { LIGHT, MEDIUM, STRONG }

enum class Action {
    PLAY_STOP, PREVIOUS_ITEM, NEXT_ITEM, TEMPO_DOWN_5, TEMPO_DOWN_1, TEMPO_UP_1, TEMPO_UP_5, TAP_TEMPO, MUTE,
}

/** A key: an Android KeyEvent code, and whether Shift is held (DATA-FORMAT §3.1). */
data class KeyInput(val code: Int, val shift: Boolean = false)

enum class MidiType { NOTE, CC }
data class MidiInput(val type: MidiType, val number: Int)

/** The preferences of DATA-FORMAT §3, under their own keys. */
data class Prefs(
    val soundSet: String = "woodblock",
    val customAccentSound: String = "metronome.woodblock",
    val customBeatSound: String = "metronome.woodblock",
    val customSubdivisionSound: String = "metronome.woodblock",
    val customAccentHz: Double = A5_HZ,
    val customBeatHz: Double = A5_HZ,
    val customSubdivisionHz: Double = A5_HZ,
    val customAccentLengthMs: Int = 0,
    val customBeatLengthMs: Int = 0,
    val customSubdivisionLengthMs: Int = 0,
    val mySounds: List<MySound> = emptyList(),
    val mySets: List<MySet> = emptyList(),
    val pan: Pan = Pan.CENTER,
    val latencyOffsetSpeakerMs: Int = 0,
    val latencyOffsetWiredMs: Int = 0,
    val latencyOffsetBluetoothMs: Int = 0,
    val audioBufferProfile: BufferProfile = BufferProfile.BALANCED,
    val vibrationMode: VibrationMode = VibrationMode.OFF,
    val vibrationStrength: VibrationStrength = VibrationStrength.STRONG,
    val beatAnimation: Boolean = false,
    val hideAnimationAboveBpm: Int = 300,
    val accentColor: ColourName = ColourName.ORANGE,
    val beatColor: ColourName = ColourName.YELLOW,
    val subdivisionColor: ColourName = ColourName.GREEN,
    val flashScreen: Boolean = false,
    val flashOnAccent: Boolean = true,
    val flashOnBeat: Boolean = true,
    val flashOnSubdivision: Boolean = false,
    val showBeatCounter: Boolean = false,
    val showBarCounter: Boolean = false,
    val barCounterResetBars: Int = 0,
    val showElapsedTime: Boolean = false,
    val keepCountersAfterStop: Boolean = false,
    val maxBpm: Int = 300,
    val startOnTapTempo: Boolean = true,
    val tempoPercentValues: List<Int> = listOf(50, 75, 85, 95),
    val stopOnScreenLock: Boolean = false,
    val keepScreenAwake: Boolean = false,
    val ignoreAudioFocus: Boolean = true,
    /** The rationale for the notifications permission was shown once (UI-SPEC §7). */
    val notificationRationaleShown: Boolean = false,
    val showBpmInNotification: Boolean = true,
    val hardwareMediaControls: Boolean = true,
    val bluetoothPedalControls: Boolean = false,
    val keyMapping: Map<Action, List<KeyInput>> = defaultKeyMapping(),
    val midiControl: Boolean = false,
    val midiChannel: Int = 0,
    val midiMapping: Map<Action, List<MidiInput>> = emptyMap(),
    val onboardingCompleted: Boolean = false,
)

const val MICRO = 1_000_000L
const val TEMPO_MIN = 1 * MICRO
const val TEMPO_DEFAULT = 120 * MICRO
const val TEMPO_ABSOLUTE_MAX = 900 * MICRO
const val C4_HZ = 261.6256
/** The base of the Metronome sounds: they are made at A5 (ADR-0068). */
const val A5_HZ = 880.0
const val DEFAULT_STANDARD = "[a, b, b, b]"

// KeyEvent codes, named here so the model needs no Android (DATA-FORMAT §3.1).
object KeyCodes {
    const val DPAD_UP = 19
    const val DPAD_DOWN = 20
    const val DPAD_LEFT = 21
    const val DPAD_RIGHT = 22
    const val DPAD_CENTER = 23
    const val SPACE = 62
    const val PAGE_UP = 92
    const val PAGE_DOWN = 93
    /** BACK, HOME, POWER, APP_SWITCH and the MEDIA_* keys: refused when assigning, dropped on read. */
    val REFUSED: Set<Int> = setOf(4, 3, 26, 187, 79, 85, 86, 87, 88, 89, 90, 91, 126, 127, 128, 129, 130, 222)
}

/** The default key mapping (DATA-FORMAT §3.1, the EX-1 keys and the tempo's). */
fun defaultKeyMapping(): Map<Action, List<KeyInput>> = mapOf(
    Action.PREVIOUS_ITEM to listOf(KeyInput(KeyCodes.DPAD_LEFT), KeyInput(KeyCodes.DPAD_UP), KeyInput(KeyCodes.PAGE_UP)),
    Action.NEXT_ITEM to listOf(KeyInput(KeyCodes.DPAD_RIGHT), KeyInput(KeyCodes.DPAD_DOWN), KeyInput(KeyCodes.PAGE_DOWN)),
    Action.PLAY_STOP to listOf(KeyInput(KeyCodes.SPACE), KeyInput(KeyCodes.DPAD_CENTER)),
    Action.TEMPO_UP_1 to listOf(KeyInput(KeyCodes.DPAD_RIGHT, true)),
    Action.TEMPO_DOWN_1 to listOf(KeyInput(KeyCodes.DPAD_LEFT, true)),
    Action.TEMPO_UP_5 to listOf(KeyInput(KeyCodes.DPAD_UP, true)),
    Action.TEMPO_DOWN_5 to listOf(KeyInput(KeyCodes.DPAD_DOWN, true)),
)

fun bpmOf(micro: Long): Double = micro.toDouble() / MICRO
fun microOf(bpm: Double): Long = Math.round(bpm * MICRO)
fun newId(): String = UUID.randomUUID().toString()

/** Names: 1 to 120 characters after trim (METRONOMY-FILE §6.2); compared without case. */
fun cleanName(s: String): String = s.trim().take(120)
fun sameName(a: String, b: String): Boolean = a.trim().lowercase() == b.trim().lowercase()

/** The first free " (2)", " (3)"… for a name already taken (ADR-0034). */
fun freeName(name: String, taken: List<String>, fallback: String = "Preset"): String {
    val base = cleanName(name).ifEmpty { fallback }
    if (taken.none { sameName(it, base) }) return base
    val stem = base.replace(Regex(" \\((\\d+)\\)$"), "")
    var n = 2
    while (true) {
        val candidate = "$stem ($n)"
        if (taken.none { sameName(it, candidate) }) return candidate
        n++
    }
}

private val UUID_RE = Regex("^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$", RegexOption.IGNORE_CASE)
fun isUuid(s: String?): Boolean = s != null && UUID_RE.matches(s)
