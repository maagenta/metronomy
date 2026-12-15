// The preferences (DATA-FORMAT.md §3): every key, its type, its range and its default, in one place.
// What each one does is PREFERENCES.md. A value written by another version never breaks the app:
// a number out of range is clamped and an unknown word or id falls back to the default.

import Foundation

public struct Prefs: Equatable, Sendable {
    // Sound
    public var soundSet = "woodblock"
    public var customAccentSound = "metronome.woodblock"
    public var customBeatSound = "metronome.woodblock"
    public var customSubdivisionSound = "metronome.woodblock"
    public var customAccentHz: Double = Metronomy.a5Hz
    public var customBeatHz: Double = Metronomy.a5Hz
    public var customSubdivisionHz: Double = Metronomy.a5Hz
    public var customAccentLengthMs = 0
    public var customBeatLengthMs = 0
    public var customSubdivisionLengthMs = 0
    public var mySounds: [MySound] = []
    public var mySets: [MySet] = []
    public var pan = Pan.center
    public var latencyOffsetSpeakerMs = 0
    public var latencyOffsetWiredMs = 0
    public var latencyOffsetBluetoothMs = 0
    public var audioBufferProfile = BufferProfile.balanced
    public var vibrationMode = VibrationMode.off
    public var vibrationStrength = VibrationStrength.strong
    // Visuals
    public var beatAnimation = false
    public var hideAnimationAboveBpm = 300
    public var accentColor = ColourName.orange
    public var beatColor = ColourName.yellow
    public var subdivisionColor = ColourName.green
    public var flashScreen = false
    public var flashOnAccent = true
    public var flashOnBeat = true
    public var flashOnSubdivision = false
    public var showBeatCounter = false
    public var showBarCounter = false
    public var barCounterResetBars = 0
    public var showElapsedTime = false
    public var keepCountersAfterStop = false
    // Playback
    public var maxBpm = 300
    public var startOnTapTempo = true
    public var tempoPercentValues = [50, 75, 85, 95]
    public var stopOnScreenLock = false
    public var keepScreenAwake = false
    public var ignoreAudioFocus = true
    public var notificationRationaleShown = false
    public var showBpmInNotification = true
    public var hardwareMediaControls = true
    // Controls
    public var bluetoothPedalControls = false
    public var keyMapping: [ControlAction: [KeyInput]] = Prefs.defaultKeyMapping
    public var midiControl = false
    public var midiChannel = 0
    public var midiMapping: [ControlAction: [MidiInput]] = [:]
    // Internal
    public var onboardingCompleted = false
    public var splitScreenHintShown = false

    public init() {}

    /// The EX-1 keys and the tempo's (DATA-FORMAT.md §3.1): the arrows and Page Up/Down step through
    /// the setlist, Space plays and stops, Shift with the arrows moves the tempo.
    public static let defaultKeyMapping: [ControlAction: [KeyInput]] = [
        .previousItem: [KeyInput(key: "ArrowLeft"), KeyInput(key: "ArrowUp"), KeyInput(key: "PageUp")],
        .nextItem: [KeyInput(key: "ArrowRight"), KeyInput(key: "ArrowDown"), KeyInput(key: "PageDown")],
        .playStop: [KeyInput(key: "Space")],
        .tempoUp1: [KeyInput(key: "ArrowRight", shift: true)],
        .tempoDown1: [KeyInput(key: "ArrowLeft", shift: true)],
        .tempoUp5: [KeyInput(key: "ArrowUp", shift: true)],
        .tempoDown5: [KeyInput(key: "ArrowDown", shift: true)],
    ]

    /// The custom sound of a role, as the three custom_* keys hold it.
    public func customRole(_ sound: Sound) -> RoleSound {
        switch sound {
        case .accent: return RoleSound(sound: customAccentSound, hz: customAccentHz, lengthMs: customAccentLengthMs)
        case .beat: return RoleSound(sound: customBeatSound, hz: customBeatHz, lengthMs: customBeatLengthMs)
        case .subdivision: return RoleSound(sound: customSubdivisionSound, hz: customSubdivisionHz, lengthMs: customSubdivisionLengthMs)
        }
    }

    public mutating func setCustomRole(_ role: RoleSound, for sound: Sound) {
        switch sound {
        case .accent:
            customAccentSound = role.sound
            customAccentHz = role.hz
            customAccentLengthMs = role.lengthMs
        case .beat:
            customBeatSound = role.sound
            customBeatHz = role.hz
            customBeatLengthMs = role.lengthMs
        case .subdivision:
            customSubdivisionSound = role.sound
            customSubdivisionHz = role.hz
            customSubdivisionLengthMs = role.lengthMs
        }
    }

    /// The five tempo % buttons while playing: the four stored values and 100 %, in ascending order
    /// (TP-9).
    public var percentButtons: [Int] { (tempoPercentValues + [100]).sorted() }

    public func mySet(id: String) -> MySet? {
        let wanted = id.hasPrefix("set.") ? String(id.dropFirst(4)) : id
        return mySets.first { $0.id == wanted }
    }

    public func mySound(id: String) -> MySound? {
        let wanted = id.hasPrefix("user.") ? String(id.dropFirst(5)) : id
        return mySounds.first { $0.id == wanted }
    }
}

public enum PrefsCodec {
    public static func read(_ json: JSONObject) -> Prefs {
        let reader = Reader(adjustments: nil)
        var prefs = Prefs()

        // Sound
        prefs.mySounds = readMySounds(json["my_sounds"])
        prefs.mySets = readMySets(json["my_sets"])
        if let value = JSON.string(json["sound_set"]), isKnownSet(value, prefs: prefs) {
            prefs.soundSet = value
        }
        prefs.customAccentSound = soundId(json["custom_accent_sound"], prefs.customAccentSound)
        prefs.customBeatSound = soundId(json["custom_beat_sound"], prefs.customBeatSound)
        prefs.customSubdivisionSound = soundId(json["custom_subdivision_sound"], prefs.customSubdivisionSound)
        prefs.customAccentHz = reader.real(json["custom_accent_hz"], 1, 20_000, prefs.customAccentHz)
        prefs.customBeatHz = reader.real(json["custom_beat_hz"], 1, 20_000, prefs.customBeatHz)
        prefs.customSubdivisionHz = reader.real(json["custom_subdivision_hz"], 1, 20_000, prefs.customSubdivisionHz)
        prefs.customAccentLengthMs = length(json["custom_accent_length_ms"], prefs.customAccentLengthMs)
        prefs.customBeatLengthMs = length(json["custom_beat_length_ms"], prefs.customBeatLengthMs)
        prefs.customSubdivisionLengthMs = length(json["custom_subdivision_length_ms"], prefs.customSubdivisionLengthMs)
        prefs.pan = reader.word(json["pan"], prefs.pan)
        prefs.latencyOffsetSpeakerMs = reader.number(json["latency_offset_speaker_ms"], -200, 500, 0)
        prefs.latencyOffsetWiredMs = reader.number(json["latency_offset_wired_ms"], -200, 500, 0)
        prefs.latencyOffsetBluetoothMs = reader.number(json["latency_offset_bluetooth_ms"], -200, 500, 0)
        prefs.audioBufferProfile = reader.word(json["audio_buffer_profile"], prefs.audioBufferProfile)
        prefs.vibrationMode = reader.word(json["vibration_mode"], prefs.vibrationMode)
        prefs.vibrationStrength = reader.word(json["vibration_strength"], prefs.vibrationStrength)

        // Visuals
        prefs.beatAnimation = reader.flag(json["beat_animation"], prefs.beatAnimation)
        prefs.hideAnimationAboveBpm = reader.number(json["hide_animation_above_bpm"], 30, 900, prefs.hideAnimationAboveBpm)
        prefs.accentColor = reader.word(json["accent_color"], prefs.accentColor)
        prefs.beatColor = reader.word(json["beat_color"], prefs.beatColor)
        prefs.subdivisionColor = reader.word(json["subdivision_color"], prefs.subdivisionColor)
        prefs.flashScreen = reader.flag(json["flash_screen"], prefs.flashScreen)
        prefs.flashOnAccent = reader.flag(json["flash_on_accent"], prefs.flashOnAccent)
        prefs.flashOnBeat = reader.flag(json["flash_on_beat"], prefs.flashOnBeat)
        prefs.flashOnSubdivision = reader.flag(json["flash_on_subdivision"], prefs.flashOnSubdivision)
        prefs.showBeatCounter = reader.flag(json["show_beat_counter"], prefs.showBeatCounter)
        prefs.showBarCounter = reader.flag(json["show_bar_counter"], prefs.showBarCounter)
        prefs.barCounterResetBars = reader.number(json["bar_counter_reset_bars"], 0, 999, prefs.barCounterResetBars)
        prefs.showElapsedTime = reader.flag(json["show_elapsed_time"], prefs.showElapsedTime)
        prefs.keepCountersAfterStop = reader.flag(json["keep_counters_after_stop"], prefs.keepCountersAfterStop)

        // Playback
        let maxBpm = reader.number(json["max_bpm"], 300, 900, prefs.maxBpm)
        prefs.maxBpm = (maxBpm / 10) * 10
        prefs.startOnTapTempo = reader.flag(json["start_on_tap_tempo"], prefs.startOnTapTempo)
        prefs.tempoPercentValues = percentValues(json["tempo_percent_values"])
        prefs.stopOnScreenLock = reader.flag(json["stop_on_screen_lock"], prefs.stopOnScreenLock)
        prefs.keepScreenAwake = reader.flag(json["keep_screen_awake"], prefs.keepScreenAwake)
        prefs.ignoreAudioFocus = reader.flag(json["ignore_audio_focus"], prefs.ignoreAudioFocus)
        prefs.notificationRationaleShown = reader.flag(json["notification_rationale_shown"], prefs.notificationRationaleShown)
        prefs.showBpmInNotification = reader.flag(json["show_bpm_in_notification"], prefs.showBpmInNotification)
        prefs.hardwareMediaControls = reader.flag(json["hardware_media_controls"], prefs.hardwareMediaControls)

        // Controls
        prefs.bluetoothPedalControls = reader.flag(json["bluetooth_pedal_controls"], prefs.bluetoothPedalControls)
        prefs.keyMapping = readKeyMapping(json["key_mapping"])
        prefs.midiControl = reader.flag(json["midi_control"], prefs.midiControl)
        prefs.midiChannel = reader.number(json["midi_channel"], 0, 16, prefs.midiChannel)
        prefs.midiMapping = readMidiMapping(json["midi_mapping"])

        // Internal
        prefs.onboardingCompleted = reader.flag(json["onboarding_completed"], prefs.onboardingCompleted)
        prefs.splitScreenHintShown = reader.flag(json["split_screen_hint_shown"], prefs.splitScreenHintShown)
        return prefs
    }

    public static func write(_ prefs: Prefs) -> JSONObject {
        let json: JSONObject = [
            "sound_set": prefs.soundSet,
            "custom_accent_sound": prefs.customAccentSound,
            "custom_beat_sound": prefs.customBeatSound,
            "custom_subdivision_sound": prefs.customSubdivisionSound,
            "custom_accent_hz": prefs.customAccentHz,
            "custom_beat_hz": prefs.customBeatHz,
            "custom_subdivision_hz": prefs.customSubdivisionHz,
            "custom_accent_length_ms": prefs.customAccentLengthMs,
            "custom_beat_length_ms": prefs.customBeatLengthMs,
            "custom_subdivision_length_ms": prefs.customSubdivisionLengthMs,
            "my_sounds": prefs.mySounds.map { [
                "id": $0.id, "name": $0.name, "length_ms": $0.lengthMs, "base_hz": $0.baseHz,
            ] },
            "my_sets": prefs.mySets.map { set -> JSONObject in
                func role(_ r: RoleSound) -> JSONObject {
                    ["sound": r.sound, "hz": r.hz, "length_ms": r.lengthMs]
                }
                return [
                    "id": set.id, "name": set.name,
                    "accent": role(set.accent), "beat": role(set.beat), "subdivision": role(set.subdivision),
                ]
            },
            "pan": prefs.pan.rawValue,
            "latency_offset_speaker_ms": prefs.latencyOffsetSpeakerMs,
            "latency_offset_wired_ms": prefs.latencyOffsetWiredMs,
            "latency_offset_bluetooth_ms": prefs.latencyOffsetBluetoothMs,
            "audio_buffer_profile": prefs.audioBufferProfile.rawValue,
            "vibration_mode": prefs.vibrationMode.rawValue,
            "vibration_strength": prefs.vibrationStrength.rawValue,
            "beat_animation": prefs.beatAnimation,
            "hide_animation_above_bpm": prefs.hideAnimationAboveBpm,
            "accent_color": prefs.accentColor.rawValue,
            "beat_color": prefs.beatColor.rawValue,
            "subdivision_color": prefs.subdivisionColor.rawValue,
            "flash_screen": prefs.flashScreen,
            "flash_on_accent": prefs.flashOnAccent,
            "flash_on_beat": prefs.flashOnBeat,
            "flash_on_subdivision": prefs.flashOnSubdivision,
            "show_beat_counter": prefs.showBeatCounter,
            "show_bar_counter": prefs.showBarCounter,
            "bar_counter_reset_bars": prefs.barCounterResetBars,
            "show_elapsed_time": prefs.showElapsedTime,
            "keep_counters_after_stop": prefs.keepCountersAfterStop,
            "max_bpm": prefs.maxBpm,
            "start_on_tap_tempo": prefs.startOnTapTempo,
            "tempo_percent_values": prefs.tempoPercentValues,
            "stop_on_screen_lock": prefs.stopOnScreenLock,
            "keep_screen_awake": prefs.keepScreenAwake,
            "ignore_audio_focus": prefs.ignoreAudioFocus,
            "notification_rationale_shown": prefs.notificationRationaleShown,
            "show_bpm_in_notification": prefs.showBpmInNotification,
            "hardware_media_controls": prefs.hardwareMediaControls,
            "bluetooth_pedal_controls": prefs.bluetoothPedalControls,
            "key_mapping": writeKeyMapping(prefs.keyMapping),
            "midi_control": prefs.midiControl,
            "midi_channel": prefs.midiChannel,
            "midi_mapping": writeMidiMapping(prefs.midiMapping),
            "onboarding_completed": prefs.onboardingCompleted,
            "split_screen_hint_shown": prefs.splitScreenHintShown,
        ]
        return json
    }

    // MARK: Pieces

    private static func isKnownSet(_ value: String, prefs: Prefs) -> Bool {
        if value == "custom" { return true }
        if value.hasPrefix("set.") { return prefs.mySet(id: value) != nil }
        return Sounds.builtInSetIds.contains(value)
    }

    private static func soundId(_ any: Any?, _ fallback: String) -> String {
        guard let text = JSON.string(any) else { return fallback }
        return Sounds.isKnownSoundId(text) || text.hasPrefix("user.") ? text : fallback
    }

    /// 0 is uncut; 1 to 4 are raised to 5 ms (DATA-FORMAT.md §3).
    private static func length(_ any: Any?, _ fallback: Int) -> Int {
        guard let value = JSON.int(any) else { return fallback }
        let clamped = Metronomy.clamp(value, 0, 2000)
        if clamped >= 1 && clamped <= 4 { return 5 }
        return clamped
    }

    /// Exactly four values, each 10 to 200, all different and none 100; anything else is the default.
    private static func percentValues(_ any: Any?) -> [Int] {
        guard let list = JSON.array(any), list.count == 4 else { return [50, 75, 85, 95] }
        let values = list.compactMap { JSON.int($0) }
        guard values.count == 4 else { return [50, 75, 85, 95] }
        guard values.allSatisfy({ $0 >= 10 && $0 <= 200 && $0 != 100 }), Set(values).count == 4 else {
            return [50, 75, 85, 95]
        }
        return values
    }

    private static func readMySounds(_ any: Any?) -> [MySound] {
        guard let list = JSON.array(any) else { return [] }
        return list.compactMap { entry in
            guard let object = JSON.object(entry), let id = JSON.string(object["id"]) else { return nil }
            let reader = Reader(adjustments: nil)
            return MySound(
                id: id,
                name: JSON.string(object["name"]) ?? "Sound",
                lengthMs: reader.number(object["length_ms"], 0, 20_000, 0),
                baseHz: reader.real(object["base_hz"], 1, 20_000, Metronomy.c4Hz))
        }
    }

    private static func readMySets(_ any: Any?) -> [MySet] {
        guard let list = JSON.array(any) else { return [] }
        let reader = Reader(adjustments: nil)
        var sets: [MySet] = []
        var names: [String] = []
        var number = 1
        for entry in list {
            guard let object = JSON.object(entry), let id = JSON.string(object["id"]) else { continue }
            func role(_ key: String) -> RoleSound {
                let roleObject = JSON.object(object[key]) ?? [:]
                return RoleSound(
                    sound: soundId(roleObject["sound"], Sounds.roleDefault),
                    hz: reader.real(roleObject["hz"], 1, 20_000, Metronomy.a5Hz),
                    lengthMs: length(roleObject["length_ms"], 0))
            }
            var name = Names.clean(JSON.string(object["name"]) ?? "")
            if name.isEmpty || names.contains(where: { Names.same($0, name) }) {
                name = "Set " + number.description
                number += 1
            }
            names.append(name)
            sets.append(MySet(id: id, name: name, accent: role("accent"), beat: role("beat"),
                              subdivision: role("subdivision")))
        }
        return sets
    }

    private static func readKeyMapping(_ any: Any?) -> [ControlAction: [KeyInput]] {
        guard let object = JSON.object(any) else { return Prefs.defaultKeyMapping }
        var mapping: [ControlAction: [KeyInput]] = [:]
        var used: Set<KeyInput> = []
        for action in ControlAction.allCases {
            guard let list = JSON.array(object[action.rawValue]) else { continue }
            var inputs: [KeyInput] = []
            for entry in list {
                var input: KeyInput?
                if let key = JSON.string(entry) {
                    input = KeyInput(key: key)
                } else if let object = JSON.object(entry), let key = JSON.string(object["key"]) {
                    input = KeyInput(key: key, shift: JSON.bool(object["shift"]) ?? false)
                }
                guard let input, !used.contains(input) else { continue }
                used.insert(input)
                inputs.append(input)
            }
            if !inputs.isEmpty { mapping[action] = inputs }
        }
        return mapping
    }

    private static func writeKeyMapping(_ mapping: [ControlAction: [KeyInput]]) -> JSONObject {
        var json: JSONObject = [:]
        for (action, inputs) in mapping {
            json[action.rawValue] = inputs.map { input -> Any in
                input.shift ? ["key": input.key, "shift": true] : input.key
            }
        }
        return json
    }

    private static func readMidiMapping(_ any: Any?) -> [ControlAction: [MidiInput]] {
        guard let object = JSON.object(any) else { return [:] }
        var mapping: [ControlAction: [MidiInput]] = [:]
        var used: Set<MidiInput> = []
        for action in ControlAction.allCases {
            guard let list = JSON.array(object[action.rawValue]) else { continue }
            var inputs: [MidiInput] = []
            for entry in list {
                guard let object = JSON.object(entry), let type = JSON.string(object["type"]),
                      let kind = MidiInputType(rawValue: type),
                      let number = JSON.int(object["number"]), number >= 0, number <= 127 else { continue }
                let input = MidiInput(type: kind, number: number)
                guard !used.contains(input) else { continue }
                used.insert(input)
                inputs.append(input)
            }
            if !inputs.isEmpty { mapping[action] = inputs }
        }
        return mapping
    }

    private static func writeMidiMapping(_ mapping: [ControlAction: [MidiInput]]) -> JSONObject {
        var json: JSONObject = [:]
        for (action, inputs) in mapping {
            json[action.rawValue] = inputs.map { ["type": $0.type.rawValue, "number": $0.number] }
        }
        return json
    }
}
