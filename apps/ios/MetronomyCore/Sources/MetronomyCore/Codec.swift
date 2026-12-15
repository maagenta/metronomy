// Reading and writing the app's JSON: a preset, the current state and the preferences. The ranges
// are those of TICKWAVE-FILE §4 and DATA-FORMAT.md §3; what an import does with a broken value is
// METRONOMY-FILE.md §6. One function applies the ranges, and the count of what it fixed is what an
// import reports (DATA-FORMAT.md §2.4).

import Foundation

public typealias JSONObject = [String: Any]

/// Counts every value an import clamped or replaced. A field left out or null is not counted.
public final class Adjustments {
    public private(set) var count = 0
    public init() {}
    func note() { count += 1 }
}

// MARK: - Typed access to a parsed JSON value

enum JSON {
    static func object(_ any: Any?) -> JSONObject? { any as? JSONObject }

    /// A real JSON boolean only: a number is not a switch.
    static func bool(_ any: Any?) -> Bool? {
        guard let number = any as? NSNumber else { return nil }
        guard CFGetTypeID(number) == CFBooleanGetTypeID() else { return nil }
        return number.boolValue
    }

    static func int(_ any: Any?) -> Int? {
        guard let number = any as? NSNumber, CFGetTypeID(number) != CFBooleanGetTypeID() else { return nil }
        return number.intValue
    }

    static func double(_ any: Any?) -> Double? {
        guard let number = any as? NSNumber, CFGetTypeID(number) != CFBooleanGetTypeID() else { return nil }
        return number.doubleValue
    }

    static func string(_ any: Any?) -> String? { any as? String }

    static func array(_ any: Any?) -> [Any]? { any as? [Any] }
}

// MARK: - The pieces a preset, the state and the preferences share

struct Reader {
    let adjustments: Adjustments?

    /// A number in a range: clamped when it is out of it, and counted when it was changed.
    func number(_ any: Any?, _ low: Int, _ high: Int, _ fallback: Int) -> Int {
        guard let any, !(any is NSNull) else { return fallback }
        guard let value = JSON.int(any) else {
            adjustments?.note()
            return fallback
        }
        let clamped = Metronomy.clamp(value, low, high)
        if clamped != value { adjustments?.note() }
        return clamped
    }

    func number(_ any: Any?, _ low: Int64, _ high: Int64, _ fallback: Int64) -> Int64 {
        guard let any, !(any is NSNull) else { return fallback }
        guard let value = JSON.int(any) else {
            adjustments?.note()
            return fallback
        }
        let clamped = Metronomy.clamp(Int64(value), low, high)
        if clamped != Int64(value) { adjustments?.note() }
        return clamped
    }

    func real(_ any: Any?, _ low: Double, _ high: Double, _ fallback: Double) -> Double {
        guard let any, !(any is NSNull) else { return fallback }
        guard let value = JSON.double(any) else {
            adjustments?.note()
            return fallback
        }
        let clamped = Metronomy.clamp(value, low, high)
        if clamped != value { adjustments?.note() }
        return clamped
    }

    /// A switch: a value that is not a boolean is replaced by the default.
    func flag(_ any: Any?, _ fallback: Bool) -> Bool {
        guard let any, !(any is NSNull) else { return fallback }
        guard let value = JSON.bool(any) else {
            adjustments?.note()
            return fallback
        }
        return value
    }

    /// One of a field's words: an unknown word is replaced by the default.
    func word<T: RawRepresentable>(_ any: Any?, _ fallback: T) -> T where T.RawValue == String {
        guard let any, !(any is NSNull) else { return fallback }
        guard let text = JSON.string(any), let value = T(rawValue: text) else {
            adjustments?.note()
            return fallback
        }
        return value
    }

    func countIn(_ any: Any?) -> CountIn {
        let object = JSON.object(any) ?? [:]
        let fallback = CountIn()
        return CountIn(
            enabled: flag(object["enabled"], fallback.enabled),
            unit: word(object["unit"], fallback.unit),
            n: number(object["n"], 1, 99, fallback.n))
    }

    func timer(_ any: Any?) -> TimerSpec {
        let object = JSON.object(any) ?? [:]
        let fallback = TimerSpec()
        return TimerSpec(
            enabled: flag(object["enabled"], fallback.enabled),
            unit: word(object["unit"], fallback.unit),
            bars: number(object["bars"], 1, 9999, fallback.bars),
            seconds: number(object["seconds"], 0, 5999, fallback.seconds))
    }

    private func regular(_ any: Any?) -> RegularMute {
        let object = JSON.object(any) ?? [:]
        let fallback = RegularMute()
        return RegularMute(
            enabled: flag(object["enabled"], fallback.enabled),
            playBars: number(object["playBars"], 1, 99, fallback.playBars),
            muteBars: number(object["muteBars"], 1, 99, fallback.muteBars))
    }

    private func random(_ any: Any?) -> RandomMute {
        let object = JSON.object(any) ?? [:]
        let fallback = RandomMute()
        let raw = number(object["percent"], 5, 95, fallback.percent)
        let percent = Int((Double(raw) / 5.0).rounded()) * 5
        if percent != raw { adjustments?.note() }
        let increase: Int
        if let value = JSON.int(object["increaseOverSeconds"]), [0, 30, 60, 120, 300].contains(value) {
            increase = value
        } else if object["increaseOverSeconds"] == nil || object["increaseOverSeconds"] is NSNull {
            increase = fallback.increaseOverSeconds
        } else {
            adjustments?.note()
            increase = 0
        }
        return RandomMute(
            enabled: flag(object["enabled"], fallback.enabled),
            percent: percent,
            increaseOverSeconds: increase)
    }

    func mute(_ any: Any?) -> MuteSpec {
        let object = JSON.object(any) ?? [:]
        let fallback = MuteSpec()
        return MuteSpec(
            enabled: flag(object["enabled"], fallback.enabled),
            regularBars: regular(object["regularBars"]),
            randomBars: random(object["randomBars"]),
            randomBeats: random(object["randomBeats"]))
    }

    func speedTrainer(_ any: Any?) -> SpeedTrainerSpec {
        let object = JSON.object(any) ?? [:]
        let fallback = SpeedTrainerSpec()
        let triggerObject = JSON.object(object["trigger"]) ?? [:]
        let trigger = StepTrigger(
            unit: word(triggerObject["unit"], fallback.trigger.unit),
            bars: number(triggerObject["bars"], 1, 99, fallback.trigger.bars),
            seconds: number(triggerObject["seconds"], 1, 600, fallback.trigger.seconds))
        return SpeedTrainerSpec(
            enabled: flag(object["enabled"], fallback.enabled),
            maximumTempoOn: flag(object["maximumTempoOn"], fallback.maximumTempoOn),
            maximumBpm: number(object["maximumBpm"], 1, 900, fallback.maximumBpm),
            stepBpm: number(object["stepBpm"], 1, 900, fallback.stepBpm),
            trigger: trigger,
            shape: word(object["shape"], fallback.shape))
    }
}

// MARK: - Presets

public enum PresetCodec {
    /// A preset of the file or of the database (ADR-0055). A pattern it cannot read rejects the
    /// whole preset, and with it the file; every other value is clamped.
    public static func read(_ json: JSONObject, adjustments: Adjustments? = nil) throws -> Preset {
        let reader = Reader(adjustments: adjustments)
        guard let text = JSON.string(json["pattern"]) else {
            throw PatternError("A preset has no pattern")
        }
        let pattern = try Pattern.parse(text)
        let id = JSON.string(json["id"]) ?? Metronomy.newId()
        return Preset(
            id: id,
            name: JSON.string(json["name"]) ?? "",
            mode: reader.word(json["mode"], .advanced),
            tempo: reader.number(json["tempo"], Metronomy.tempoMin, Metronomy.tempoAbsoluteMax, Metronomy.tempoDefault),
            pattern: pattern,
            countIn: reader.countIn(json["countIn"]),
            timer: reader.timer(json["timer"]),
            mute: reader.mute(json["mute"]),
            speedTrainer: reader.speedTrainer(json["speedTrainer"]))
    }

    public static func write(_ preset: Preset) -> JSONObject {
        var json: JSONObject = [
            "id": preset.id,
            "name": preset.name,
            "mode": preset.mode.rawValue,
            "tempo": preset.tempo,
            "pattern": preset.pattern.format(),
        ]
        json["countIn"] = writeCountIn(preset.countIn)
        json["timer"] = writeTimer(preset.timer)
        json["mute"] = writeMute(preset.mute)
        json["speedTrainer"] = writeSpeedTrainer(preset.speedTrainer)
        return json
    }

    static func writeCountIn(_ value: CountIn) -> JSONObject {
        ["enabled": value.enabled, "unit": value.unit.rawValue, "n": value.n]
    }

    static func writeTimer(_ value: TimerSpec) -> JSONObject {
        ["enabled": value.enabled, "unit": value.unit.rawValue, "bars": value.bars, "seconds": value.seconds]
    }

    static func writeMute(_ value: MuteSpec) -> JSONObject {
        func regular(_ v: RegularMute) -> JSONObject {
            ["enabled": v.enabled, "playBars": v.playBars, "muteBars": v.muteBars]
        }
        func random(_ v: RandomMute) -> JSONObject {
            ["enabled": v.enabled, "percent": v.percent, "increaseOverSeconds": v.increaseOverSeconds]
        }
        return [
            "enabled": value.enabled,
            "regularBars": regular(value.regularBars),
            "randomBars": random(value.randomBars),
            "randomBeats": random(value.randomBeats),
        ]
    }

    static func writeSpeedTrainer(_ value: SpeedTrainerSpec) -> JSONObject {
        [
            "enabled": value.enabled,
            "maximumTempoOn": value.maximumTempoOn,
            "maximumBpm": value.maximumBpm,
            "stepBpm": value.stepBpm,
            "trigger": [
                "unit": value.trigger.unit.rawValue,
                "bars": value.trigger.bars,
                "seconds": value.trigger.seconds,
            ],
            "shape": value.shape.rawValue,
        ]
    }
}

// MARK: - The current state (DATA-FORMAT.md §1)

public enum StateCodec {
    public static func read(_ json: JSONObject) -> CurrentState {
        let reader = Reader(adjustments: nil)
        var state = CurrentState()
        state.mode = JSON.string(json["mode"]) == Mode.advanced.rawValue ? .advanced : .standard
        if let text = JSON.string(json["standard"]), let pattern = Pattern.tryParse(text) {
            state.standard = pattern
        }
        if let text = JSON.string(json["advanced"]), let pattern = Pattern.tryParse(text) {
            state.advanced = pattern
        }
        state.tempo = reader.number(json["tempo"], Metronomy.tempoMin, Metronomy.tempoAbsoluteMax, state.tempo)
        state.tempoPercent = reader.number(json["tempoPercent"], 10, 200, state.tempoPercent)
        state.countIn = reader.countIn(json["countIn"])
        state.timer = reader.timer(json["timer"])
        state.mute = reader.mute(json["mute"])
        state.speedTrainer = reader.speedTrainer(json["speedTrainer"])
        state.masterVolume = reader.number(json["masterVolume"], 0, 150, state.masterVolume)
        state.muted = reader.flag(json["muted"], state.muted)
        if let mixer = JSON.object(json["mixer"]) {
            state.mixer = MixerSettings(
                accent: reader.number(mixer["accent"], 0, 150, 100),
                beat: reader.number(mixer["beat"], 0, 150, 100),
                subdivision: reader.number(mixer["subdivision"], 0, 150, 100))
        }
        state.loadedPresetId = JSON.string(json["loadedPresetId"])
        return state
    }

    public static func write(_ state: CurrentState) -> JSONObject {
        var json: JSONObject = [
            "mode": state.mode.rawValue,
            "standard": state.standard.format(),
            "tempo": state.tempo,
            "tempoPercent": state.tempoPercent,
            "countIn": PresetCodec.writeCountIn(state.countIn),
            "timer": PresetCodec.writeTimer(state.timer),
            "mute": PresetCodec.writeMute(state.mute),
            "speedTrainer": PresetCodec.writeSpeedTrainer(state.speedTrainer),
            "masterVolume": state.masterVolume,
            "muted": state.muted,
            "mixer": [
                "accent": state.mixer.accent,
                "beat": state.mixer.beat,
                "subdivision": state.mixer.subdivision,
            ],
        ]
        if let advanced = state.advanced { json["advanced"] = advanced.format() }
        if let loaded = state.loadedPresetId { json["loadedPresetId"] = loaded }
        return json
    }
}
