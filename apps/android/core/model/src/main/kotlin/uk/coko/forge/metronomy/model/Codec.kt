package uk.coko.forge.metronomy.model

import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.buildJsonArray
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.doubleOrNull
import kotlinx.serialization.json.put
import kotlin.math.roundToInt
import kotlin.math.roundToLong

// The ranges of a preset, written once (TICKWAVE-FILE §4), and the reactions of an import
// (METRONOMY-FILE §6): the readers apply the ranges and count what they fixed; the import decides
// what to do with that (DATA-FORMAT §2.4). The same readers take the stored preferences and the
// current state back, where a number out of range is clamped and an unknown value falls back to
// its default, so a value written by another version never breaks the app (DATA-FORMAT §3).
// The web's validate.ts and prefs.ts are the same rules.

/** Counts the values an import had to clamp or replace (METRONOMY-FILE §6). */
class Adjustments {
    var count = 0
        private set

    fun note() { count++ }
}

val json: Json = Json { prettyPrint = false; ignoreUnknownKeys = true }

private fun JsonElement?.obj(): JsonObject? = this as? JsonObject
private fun JsonElement?.prim(): JsonPrimitive? = (this as? JsonPrimitive)?.takeIf { it !is JsonNull }
private fun JsonElement?.str(): String? = prim()?.takeIf { it.isString }?.content
private fun JsonElement?.num(): Double? = prim()?.takeIf { !it.isString }?.doubleOrNull?.takeIf { it.isFinite() }
private fun JsonElement?.bool(): Boolean? = prim()?.takeIf { !it.isString }?.booleanOrNull

private fun int(v: JsonElement?, lo: Int, hi: Int, fallback: Int, adj: Adjustments): Int {
    val d = v.num()
    if (d == null) {
        if (v != null && v !is JsonNull) adj.note()
        return fallback
    }
    val r = d.roundToLong().coerceIn(lo.toLong(), hi.toLong()).toInt()
    if (r.toDouble() != d) adj.note()
    return r
}

private fun bool(v: JsonElement?, fallback: Boolean): Boolean = v.bool() ?: fallback

private inline fun <reified T : Enum<T>> word(v: JsonElement?, fallback: T, adj: Adjustments): T {
    if (v == null || v is JsonNull) return fallback
    val s = v.str()
    val e = enumValues<T>().firstOrNull { it.name == s }
    if (e == null) adj.note()
    return e ?: fallback
}

fun readCountIn(v: JsonElement?, adj: Adjustments): CountIn {
    val d = CountIn()
    val o = v.obj() ?: return d
    return CountIn(
        enabled = bool(o["enabled"], d.enabled),
        unit = word(o["unit"], CountInUnit.Bars, adj),
        n = int(o["n"], 1, 99, d.n, adj),
    )
}

fun readTimer(v: JsonElement?, adj: Adjustments): TimerSpec {
    val d = TimerSpec()
    val o = v.obj() ?: return d
    return TimerSpec(
        enabled = bool(o["enabled"], d.enabled),
        unit = word(o["unit"], TimerUnit.Bars, adj),
        bars = int(o["bars"], 1, 9999, d.bars, adj),
        seconds = int(o["seconds"], 0, 5999, d.seconds, adj),
    )
}

private val INCREASES = setOf(0, 30, 60, 120, 300)

private fun readRandom(v: JsonElement?, adj: Adjustments): RandomMute {
    val d = RandomMute()
    val o = v.obj() ?: return d
    var percent = int(o["percent"], 5, 95, d.percent, adj)
    if (percent % 5 != 0) {
        percent = (percent / 5.0).roundToInt() * 5
        adj.note()
    }
    var over = o["increaseOverSeconds"].num()?.roundToInt() ?: 0
    if (over !in INCREASES) {
        adj.note()
        over = 0
    }
    return RandomMute(enabled = bool(o["enabled"], d.enabled), percent = percent, increaseOverSeconds = over)
}

fun readMute(v: JsonElement?, adj: Adjustments): MuteSpec {
    val d = MuteSpec()
    val o = v.obj() ?: return d
    val r = o["regularBars"].obj() ?: JsonObject(emptyMap())
    return MuteSpec(
        enabled = bool(o["enabled"], d.enabled),
        regularBars = RegularMute(
            enabled = bool(r["enabled"], false),
            playBars = int(r["playBars"], 1, 99, d.regularBars.playBars, adj),
            muteBars = int(r["muteBars"], 1, 99, d.regularBars.muteBars, adj),
        ),
        randomBars = readRandom(o["randomBars"], adj),
        randomBeats = readRandom(o["randomBeats"], adj),
    )
}

fun readSpeedTrainer(v: JsonElement?, adj: Adjustments): SpeedTrainerSpec {
    val d = SpeedTrainerSpec()
    val o = v.obj() ?: return d
    val t = o["trigger"].obj() ?: JsonObject(emptyMap())
    return SpeedTrainerSpec(
        enabled = bool(o["enabled"], d.enabled),
        maximumTempoOn = bool(o["maximumTempoOn"], d.maximumTempoOn),
        maximumBpm = int(o["maximumBpm"], 1, 900, d.maximumBpm, adj),
        stepBpm = int(o["stepBpm"], 1, 900, d.stepBpm, adj),
        trigger = Trigger(
            unit = word(t["unit"], TriggerUnit.Bars, adj),
            bars = int(t["bars"], 1, 99, d.trigger.bars, adj),
            seconds = int(t["seconds"], 1, 600, d.trigger.seconds, adj),
        ),
        shape = word(o["shape"], Shape.Up, adj),
    )
}

/** A preset's fields read with the ranges, clamped where they are out (METRONOMY-FILE §6.1).
 *  Throws PatternException if the pattern cannot be read: a pattern is read whole, or not at all. */
fun validatePreset(o: JsonObject, id: String, name: String, adj: Adjustments): Preset {
    val mode = when (o["mode"].str()) {
        "Standard" -> Mode.Standard
        "Advanced" -> Mode.Advanced
        else -> { adj.note(); Mode.Advanced }
    }
    val pattern = o["pattern"].str() ?: throw PatternException("A preset has no pattern")
    val tempoRaw = o["tempo"].num()
    val tempo = if (tempoRaw == null) {
        adj.note(); TEMPO_DEFAULT
    } else {
        val r = tempoRaw.roundToLong().coerceIn(TEMPO_MIN, TEMPO_ABSOLUTE_MAX)
        if (r.toDouble() != tempoRaw) adj.note()
        r
    }
    return Preset(
        id = id, name = name, mode = mode, tempo = tempo, pattern = normalise(pattern),
        countIn = readCountIn(o["countIn"], adj),
        timer = readTimer(o["timer"], adj),
        mute = readMute(o["mute"], adj),
        speedTrainer = readSpeedTrainer(o["speedTrainer"], adj),
    )
}

// ---- Writing: the file's objects (METRONOMY-FILE §4), which the database stores too (ADR-0055) ----

fun CountIn.toJson(): JsonObject = buildJsonObject {
    put("enabled", enabled); put("unit", unit.name); put("n", n)
}

fun TimerSpec.toJson(): JsonObject = buildJsonObject {
    put("enabled", enabled); put("unit", unit.name); put("bars", bars); put("seconds", seconds)
}

private fun RandomMute.toJson(): JsonObject = buildJsonObject {
    put("enabled", enabled); put("percent", percent); put("increaseOverSeconds", increaseOverSeconds)
}

fun MuteSpec.toJson(): JsonObject = buildJsonObject {
    put("enabled", enabled)
    put("regularBars", buildJsonObject {
        put("enabled", regularBars.enabled); put("playBars", regularBars.playBars); put("muteBars", regularBars.muteBars)
    })
    put("randomBars", randomBars.toJson())
    put("randomBeats", randomBeats.toJson())
}

fun SpeedTrainerSpec.toJson(): JsonObject = buildJsonObject {
    put("enabled", enabled)
    put("maximumTempoOn", maximumTempoOn)
    put("maximumBpm", maximumBpm)
    put("stepBpm", stepBpm)
    put("trigger", buildJsonObject { put("unit", trigger.unit.name); put("bars", trigger.bars); put("seconds", trigger.seconds) })
    put("shape", shape.name)
}

// ---- The current state (DATA-FORMAT §1) ----

fun CurrentState.toJson(): JsonObject = buildJsonObject {
    put("mode", mode.name)
    put("standard", standard)
    if (advanced != null) put("advanced", advanced) else put("advanced", JsonNull)
    put("tempo", tempo)
    put("tempoPercent", tempoPercent)
    put("countIn", countIn.toJson())
    put("timer", timer.toJson())
    put("mute", mute.toJson())
    put("speedTrainer", speedTrainer.toJson())
    put("masterVolume", masterVolume)
    put("muted", muted)
    put("mixer", buildJsonObject { put("accent", mixer.accent); put("beat", mixer.beat); put("subdivision", mixer.subdivision) })
    if (loadedPresetId != null) put("loadedPresetId", loadedPresetId) else put("loadedPresetId", JsonNull)
}

fun readState(raw: JsonElement?): CurrentState {
    val d = CurrentState()
    val o = raw.obj() ?: return d
    val adj = Adjustments()
    val standard = o["standard"].str()?.takeIf { tryParse(it) != null } ?: d.standard
    val advanced = o["advanced"].str()?.takeIf { tryParse(it) != null }
    val mixer = o["mixer"].obj() ?: JsonObject(emptyMap())
    return CurrentState(
        mode = if (o["mode"].str() == "Advanced") Mode.Advanced else Mode.Standard,
        standard = standard,
        advanced = advanced,
        tempo = (o["tempo"].num()?.roundToLong() ?: d.tempo).coerceIn(TEMPO_MIN, TEMPO_ABSOLUTE_MAX),
        tempoPercent = int(o["tempoPercent"], 10, 200, 100, adj),
        countIn = readCountIn(o["countIn"], adj),
        timer = readTimer(o["timer"], adj),
        mute = readMute(o["mute"], adj),
        speedTrainer = readSpeedTrainer(o["speedTrainer"], adj),
        masterVolume = int(o["masterVolume"], 0, 150, 100, adj),
        muted = bool(o["muted"], false),
        mixer = Mixer(
            accent = int(mixer["accent"], 0, 150, 100, adj),
            beat = int(mixer["beat"], 0, 150, 100, adj),
            subdivision = int(mixer["subdivision"], 0, 150, 100, adj),
        ),
        loadedPresetId = o["loadedPresetId"].str(),
    )
}

// ---- The preferences (DATA-FORMAT §3) ----

// A pitch is kept within a wide range here: each sound's own range, three octaves either side of
// its base, is applied where it plays (playRole, ADR-0061).
private const val HZ_MIN = 1.0
private const val HZ_MAX = 20000.0

private fun hz(v: JsonElement?, d: Double): Double = v.num()?.coerceIn(HZ_MIN, HZ_MAX) ?: d
private fun length(v: JsonElement?): Int {
    val n = (v.num()?.roundToInt() ?: 0).coerceIn(0, 2000)
    return if (n in 1..4) 5 else n
}

private fun clampInt(v: JsonElement?, lo: Int, hi: Int, d: Int): Int = v.num()?.roundToInt()?.coerceIn(lo, hi) ?: d

private fun role(v: JsonElement?, d: RoleSound): RoleSound {
    val o = v.obj() ?: return d
    return RoleSound(sound = o["sound"].str() ?: d.sound, hz = hz(o["hz"], d.hz), lengthMs = length(o["length_ms"]))
}

private fun RoleSound.toJson(): JsonObject = buildJsonObject { put("sound", sound); put("hz", hz); put("length_ms", lengthMs) }

private inline fun <reified T : Enum<T>> oneOf(v: JsonElement?, d: T): T =
    enumValues<T>().firstOrNull { it.name == v.str() } ?: d

private fun keyOf(v: JsonElement): KeyInput? {
    v.num()?.let { return KeyInput(it.roundToInt(), false) }
    val o = v.obj() ?: return null
    val code = o["key"].num()?.roundToInt() ?: return null
    return KeyInput(code, bool(o["shift"], false))
}

fun readPrefs(raw: JsonElement?, builtInSetIds: Set<String>): Prefs {
    val d = Prefs()
    val o = raw.obj() ?: return d
    val mySounds = (o["my_sounds"] as? JsonArray).orEmpty().mapNotNull { it.obj() }.mapNotNull { s ->
        val id = s["id"].str() ?: return@mapNotNull null
        MySound(id, s["name"].str() ?: "Sound", clampInt(s["length_ms"], 0, 2000, 0), hz(s["base_hz"], C4_HZ))
    }
    val sets = mutableListOf<MySet>()
    for (s in (o["my_sets"] as? JsonArray).orEmpty().mapNotNull { it.obj() }) {
        val id = s["id"].str() ?: continue
        var name = s["name"].str()?.trim().orEmpty()
        if (name.isEmpty() || sets.any { sameName(it.name, name) }) {
            var n = 1
            while (sets.any { sameName(it.name, "Set $n") }) n++
            name = "Set $n"
        }
        val r = RoleSound(Sounds.ROLE_DEFAULT, A5_HZ, 0)
        sets.add(MySet(id, name, role(s["accent"], r), role(s["beat"], r), role(s["subdivision"], r)))
    }
    val setIds = builtInSetIds + "custom" + sets.map { "set.${it.id}" }
    val soundSet = o["sound_set"].str()?.takeIf { it in setIds } ?: d.soundSet

    val rawPercents = o["tempo_percent_values"] as? JsonArray
    val percents = if (rawPercents != null && rawPercents.size == 4) {
        rawPercents.mapIndexed { i, v -> clampInt(v, 10, 200, d.tempoPercentValues[i]) }
    } else d.tempoPercentValues
    val okPercents = percents.toSet().size == 4 && 100 !in percents
    val maxBpm = (clampInt(o["max_bpm"], 300, 900, 300) / 10.0).roundToInt() * 10

    val keyRaw = o["key_mapping"].obj()
    val keyMapping: Map<Action, List<KeyInput>> = if (keyRaw == null) d.keyMapping else {
        val seen = mutableSetOf<KeyInput>()
        buildMap {
            for (action in Action.entries) {
                val list = keyRaw[action.name] as? JsonArray ?: continue
                // An input stays with the first action; the system's keys are dropped.
                put(action, list.mapNotNull(::keyOf).filter { it.code !in KeyCodes.REFUSED && seen.add(it) })
            }
        }
    }
    val midiRaw = o["midi_mapping"].obj()
    val midiMapping: Map<Action, List<MidiInput>> = if (midiRaw == null) emptyMap() else {
        val taken = mutableSetOf<MidiInput>()
        buildMap {
            for (action in Action.entries) {
                val list = midiRaw[action.name] as? JsonArray ?: continue
                put(action, list.mapNotNull { it.obj() }.mapNotNull { m ->
                    val type = when (m["type"].str()) { "NOTE" -> MidiType.NOTE; "CC" -> MidiType.CC; else -> null }
                    val number = m["number"].num()?.roundToInt()?.coerceIn(0, 127)
                    if (type == null || number == null) null else MidiInput(type, number)
                }.filter { taken.add(it) })
            }
        }
    }

    return Prefs(
        soundSet = soundSet,
        customAccentSound = o["custom_accent_sound"].str() ?: d.customAccentSound,
        customBeatSound = o["custom_beat_sound"].str() ?: d.customBeatSound,
        customSubdivisionSound = o["custom_subdivision_sound"].str() ?: d.customSubdivisionSound,
        customAccentHz = hz(o["custom_accent_hz"], d.customAccentHz),
        customBeatHz = hz(o["custom_beat_hz"], d.customBeatHz),
        customSubdivisionHz = hz(o["custom_subdivision_hz"], d.customSubdivisionHz),
        customAccentLengthMs = length(o["custom_accent_length_ms"]),
        customBeatLengthMs = length(o["custom_beat_length_ms"]),
        customSubdivisionLengthMs = length(o["custom_subdivision_length_ms"]),
        mySounds = mySounds,
        mySets = sets,
        pan = oneOf(o["pan"], d.pan),
        latencyOffsetSpeakerMs = clampInt(o["latency_offset_speaker_ms"], -200, 500, 0),
        latencyOffsetWiredMs = clampInt(o["latency_offset_wired_ms"], -200, 500, 0),
        latencyOffsetBluetoothMs = clampInt(o["latency_offset_bluetooth_ms"], -200, 500, 0),
        audioBufferProfile = oneOf(o["audio_buffer_profile"], d.audioBufferProfile),
        vibrationMode = oneOf(o["vibration_mode"], d.vibrationMode),
        vibrationStrength = oneOf(o["vibration_strength"], d.vibrationStrength),
        beatAnimation = bool(o["beat_animation"], d.beatAnimation),
        hideAnimationAboveBpm = clampInt(o["hide_animation_above_bpm"], 30, 900, d.hideAnimationAboveBpm),
        accentColor = oneOf(o["accent_color"], d.accentColor),
        beatColor = oneOf(o["beat_color"], d.beatColor),
        subdivisionColor = oneOf(o["subdivision_color"], d.subdivisionColor),
        flashScreen = bool(o["flash_screen"], d.flashScreen),
        flashOnAccent = bool(o["flash_on_accent"], d.flashOnAccent),
        flashOnBeat = bool(o["flash_on_beat"], d.flashOnBeat),
        flashOnSubdivision = bool(o["flash_on_subdivision"], d.flashOnSubdivision),
        showBeatCounter = bool(o["show_beat_counter"], d.showBeatCounter),
        showBarCounter = bool(o["show_bar_counter"], d.showBarCounter),
        barCounterResetBars = clampInt(o["bar_counter_reset_bars"], 0, 999, 0),
        showElapsedTime = bool(o["show_elapsed_time"], d.showElapsedTime),
        keepCountersAfterStop = bool(o["keep_counters_after_stop"], d.keepCountersAfterStop),
        maxBpm = maxBpm,
        startOnTapTempo = bool(o["start_on_tap_tempo"], d.startOnTapTempo),
        tempoPercentValues = if (okPercents) percents else d.tempoPercentValues,
        stopOnScreenLock = bool(o["stop_on_screen_lock"], d.stopOnScreenLock),
        keepScreenAwake = bool(o["keep_screen_awake"], d.keepScreenAwake),
        ignoreAudioFocus = bool(o["ignore_audio_focus"], d.ignoreAudioFocus),
        notificationRationaleShown = bool(o["notification_rationale_shown"], d.notificationRationaleShown),
        showBpmInNotification = bool(o["show_bpm_in_notification"], d.showBpmInNotification),
        hardwareMediaControls = bool(o["hardware_media_controls"], d.hardwareMediaControls),
        bluetoothPedalControls = bool(o["bluetooth_pedal_controls"], d.bluetoothPedalControls),
        keyMapping = keyMapping,
        midiControl = bool(o["midi_control"], d.midiControl),
        midiChannel = clampInt(o["midi_channel"], 0, 16, 0),
        midiMapping = midiMapping,
        onboardingCompleted = bool(o["onboarding_completed"], d.onboardingCompleted),
    )
}

fun Prefs.toJson(): JsonObject = buildJsonObject {
    put("sound_set", soundSet)
    put("custom_accent_sound", customAccentSound)
    put("custom_beat_sound", customBeatSound)
    put("custom_subdivision_sound", customSubdivisionSound)
    put("custom_accent_hz", customAccentHz)
    put("custom_beat_hz", customBeatHz)
    put("custom_subdivision_hz", customSubdivisionHz)
    put("custom_accent_length_ms", customAccentLengthMs)
    put("custom_beat_length_ms", customBeatLengthMs)
    put("custom_subdivision_length_ms", customSubdivisionLengthMs)
    put("my_sounds", buildJsonArray {
        for (s in mySounds) add(buildJsonObject { put("id", s.id); put("name", s.name); put("length_ms", s.lengthMs); put("base_hz", s.baseHz) })
    })
    put("my_sets", buildJsonArray {
        for (s in mySets) add(buildJsonObject {
            put("id", s.id); put("name", s.name)
            put("accent", s.accent.toJson()); put("beat", s.beat.toJson()); put("subdivision", s.subdivision.toJson())
        })
    })
    put("pan", pan.name)
    put("latency_offset_speaker_ms", latencyOffsetSpeakerMs)
    put("latency_offset_wired_ms", latencyOffsetWiredMs)
    put("latency_offset_bluetooth_ms", latencyOffsetBluetoothMs)
    put("audio_buffer_profile", audioBufferProfile.name)
    put("vibration_mode", vibrationMode.name)
    put("vibration_strength", vibrationStrength.name)
    put("beat_animation", beatAnimation)
    put("hide_animation_above_bpm", hideAnimationAboveBpm)
    put("accent_color", accentColor.name)
    put("beat_color", beatColor.name)
    put("subdivision_color", subdivisionColor.name)
    put("flash_screen", flashScreen)
    put("flash_on_accent", flashOnAccent)
    put("flash_on_beat", flashOnBeat)
    put("flash_on_subdivision", flashOnSubdivision)
    put("show_beat_counter", showBeatCounter)
    put("show_bar_counter", showBarCounter)
    put("bar_counter_reset_bars", barCounterResetBars)
    put("show_elapsed_time", showElapsedTime)
    put("keep_counters_after_stop", keepCountersAfterStop)
    put("max_bpm", maxBpm)
    put("start_on_tap_tempo", startOnTapTempo)
    put("tempo_percent_values", buildJsonArray { tempoPercentValues.forEach { add(JsonPrimitive(it)) } })
    put("stop_on_screen_lock", stopOnScreenLock)
    put("keep_screen_awake", keepScreenAwake)
    put("ignore_audio_focus", ignoreAudioFocus)
    put("notification_rationale_shown", notificationRationaleShown)
    put("show_bpm_in_notification", showBpmInNotification)
    put("hardware_media_controls", hardwareMediaControls)
    put("bluetooth_pedal_controls", bluetoothPedalControls)
    put("key_mapping", buildJsonObject {
        for ((action, keys) in keyMapping) put(action.name, buildJsonArray {
            for (k in keys) add(if (k.shift) buildJsonObject { put("key", k.code); put("shift", true) } else JsonPrimitive(k.code))
        })
    })
    put("midi_control", midiControl)
    put("midi_channel", midiChannel)
    put("midi_mapping", buildJsonObject {
        for ((action, inputs) in midiMapping) put(action.name, buildJsonArray {
            for (m in inputs) add(buildJsonObject { put("type", m.type.name); put("number", m.number) })
        })
    })
    put("onboarding_completed", onboardingCompleted)
}
