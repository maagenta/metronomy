// The domain model (DOMAIN.md §3, §6, §7). Nothing here knows about a platform.

import Foundation

// MARK: - Constants

public enum Metronomy {
    /// Tempo is stored in micro-BPM, so that a percentage never round-trips badly (DOMAIN.md §3).
    public static let micro: Int64 = 1_000_000
    public static let tempoMin: Int64 = 1_000_000
    public static let tempoDefault: Int64 = 120_000_000
    public static let tempoDefaultMax: Int64 = 300_000_000
    public static let tempoAbsoluteMax: Int64 = 900_000_000
    /// 720 720 is lcm(1...16): every subdivision divides a beat exactly (DOMAIN.md §4).
    public static let ticksPerBeat: Int64 = 720_720
    public static let c4Hz: Double = 261.6256
    public static let a5Hz: Double = 880.0
    public static let defaultStandard = "[a, b, b, b]"

    public static func newId() -> String { UUID().uuidString.lowercased() }

    /// RFC 4122 UUID, in any case (METRONOMY-FILE.md §6.2).
    public static func isUuid(_ text: String) -> Bool {
        let pattern = "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$"
        return text.range(of: pattern, options: .regularExpression) != nil
    }

    public static func clamp<T: Comparable>(_ value: T, _ low: T, _ high: T) -> T {
        min(max(value, low), high)
    }
}

// MARK: - Small enums

public enum Mode: String, Codable, CaseIterable, Sendable {
    case standard = "Standard"
    case advanced = "Advanced"
}

public enum CountInUnit: String, Codable, Sendable {
    case bars = "Bars"
    case beats = "Beats"
}

public enum TimerUnit: String, Codable, Sendable {
    case bars = "Bars"
    case time = "Time"
}

public enum TriggerUnit: String, Codable, Sendable {
    case bars = "Bars"
    case seconds = "Seconds"
}

public enum TrainerShape: String, Codable, Sendable {
    case up = "Up"
    case down = "Down"
    case upThenDown = "UpThenDown"
}

/// The three sounds every click is made of: rows A, B and C of the advanced grid (DOMAIN.md §3).
public enum Sound: Int, Codable, CaseIterable, Sendable {
    case accent = 0
    case beat = 1
    case subdivision = 2

    public var bit: Cell { Cell(1) << Cell(rawValue) }
}

public enum Pan: String, Codable, CaseIterable, Sendable {
    case center = "CENTER"
    case left = "LEFT"
    case right = "RIGHT"

    public var gains: (left: Double, right: Double) {
        switch self {
        case .center: return (1, 1)
        case .left: return (1, 0)
        case .right: return (0, 1)
        }
    }
}

/// The audio buffer preference: how much is queued ahead of the speaker (ENGINE.md §6). On iOS it
/// is the preferred I/O buffer duration; the system gives what it can.
public enum BufferProfile: String, Codable, CaseIterable, Sendable {
    case minimum = "MINIMUM"
    case lowLatency = "LOW_LATENCY"
    case balanced = "BALANCED"
    case stable = "STABLE"

    public var seconds: Double {
        switch self {
        case .minimum: return 0.008
        case .lowLatency: return 0.015
        case .balanced: return 0.030
        case .stable: return 0.060
        }
    }
}

public enum VibrationMode: String, Codable, CaseIterable, Sendable {
    case off = "OFF"
    case withSound = "WITH_SOUND"
    case only = "ONLY"
}

public enum VibrationStrength: String, Codable, CaseIterable, Sendable {
    case light = "LIGHT"
    case medium = "MEDIUM"
    case strong = "STRONG"
}

public enum ColourName: String, Codable, CaseIterable, Sendable {
    case red = "RED"
    case orange = "ORANGE"
    case yellow = "YELLOW"
    case green = "GREEN"
    case blue = "BLUE"
    case purple = "PURPLE"
    case white = "WHITE"

    /// The colour, as the lights, the grid rows and the flash draw it (PREFERENCES *Sound colours*).
    public var rgb: (red: Double, green: Double, blue: Double) {
        switch self {
        case .red: return (0xe5 / 255.0, 0x48 / 255.0, 0x4d / 255.0)
        case .orange: return (0xf0 / 255.0, 0x7a / 255.0, 0x12 / 255.0)
        case .yellow: return (0xe3 / 255.0, 0xcf / 255.0, 0x1a / 255.0)
        case .green: return (0x4c / 255.0, 0xc3 / 255.0, 0x8a / 255.0)
        case .blue: return (0x5a / 255.0, 0xa9 / 255.0, 0xe6 / 255.0)
        case .purple: return (0xa7 / 255.0, 0x8b / 255.0, 0xfa / 255.0)
        case .white: return (0xf2 / 255.0, 0xf2 / 255.0, 0xf2 / 255.0)
        }
    }

    /// The darker ring drawn around it.
    public var ring: (red: Double, green: Double, blue: Double) {
        switch self {
        case .red: return (0x7a / 255.0, 0x24 / 255.0, 0x27 / 255.0)
        case .orange: return (0x8a / 255.0, 0x3a / 255.0, 0x06 / 255.0)
        case .yellow: return (0x7a / 255.0, 0x6a / 255.0, 0x08 / 255.0)
        case .green: return (0x23 / 255.0, 0x66 / 255.0, 0x4a / 255.0)
        case .blue: return (0x2c / 255.0, 0x5a / 255.0, 0x7c / 255.0)
        case .purple: return (0x57 / 255.0, 0x47 / 255.0, 0x8a / 255.0)
        case .white: return (0x7d / 255.0, 0x7d / 255.0, 0x7d / 255.0)
        }
    }
}

// MARK: - Practice settings

/// Off keeps the values, so turning the switch back on restores them (DOMAIN.md §6).
public struct CountIn: Equatable, Sendable {
    public var enabled: Bool
    public var unit: CountInUnit
    public var n: Int

    public init(enabled: Bool = false, unit: CountInUnit = .bars, n: Int = 1) {
        self.enabled = enabled
        self.unit = unit
        self.n = n
    }
}

public struct TimerSpec: Equatable, Sendable {
    public var enabled: Bool
    public var unit: TimerUnit
    public var bars: Int
    public var seconds: Int

    public init(enabled: Bool = false, unit: TimerUnit = .bars, bars: Int = 16, seconds: Int = 0) {
        self.enabled = enabled
        self.unit = unit
        self.bars = bars
        self.seconds = seconds
    }

    /// 00:00 means no time is set: the timer is not armed (TM-2).
    public var armed: Bool { enabled && (unit == .bars || seconds > 0) }
}

public struct RegularMute: Equatable, Sendable {
    public var enabled: Bool
    public var playBars: Int
    public var muteBars: Int

    public init(enabled: Bool = false, playBars: Int = 3, muteBars: Int = 1) {
        self.enabled = enabled
        self.playBars = playBars
        self.muteBars = muteBars
    }
}

public struct RandomMute: Equatable, Sendable {
    public var enabled: Bool
    public var percent: Int
    public var increaseOverSeconds: Int

    public init(enabled: Bool = false, percent: Int = 20, increaseOverSeconds: Int = 0) {
        self.enabled = enabled
        self.percent = percent
        self.increaseOverSeconds = increaseOverSeconds
    }
}

/// The three can be combined: a click is silent if any of them mutes it (ST-7 to ST-9).
public struct MuteSpec: Equatable, Sendable {
    public var enabled: Bool
    public var regularBars: RegularMute
    public var randomBars: RandomMute
    public var randomBeats: RandomMute
    /// The seed of the run's dice (ADR-0025); nil lets tickwave draw one at play().
    public var seed: Int64?

    public init(enabled: Bool = false,
                regularBars: RegularMute = RegularMute(),
                randomBars: RandomMute = RandomMute(),
                randomBeats: RandomMute = RandomMute(),
                seed: Int64? = nil) {
        self.enabled = enabled
        self.regularBars = regularBars
        self.randomBars = randomBars
        self.randomBeats = randomBeats
        self.seed = seed
    }
}

public struct StepTrigger: Equatable, Sendable {
    public var unit: TriggerUnit
    public var bars: Int
    public var seconds: Int

    public init(unit: TriggerUnit = .bars, bars: Int = 4, seconds: Int = 30) {
        self.unit = unit
        self.bars = bars
        self.seconds = seconds
    }
}

public struct SpeedTrainerSpec: Equatable, Sendable {
    public var enabled: Bool
    public var maximumTempoOn: Bool
    public var maximumBpm: Int
    public var stepBpm: Int
    public var trigger: StepTrigger
    public var shape: TrainerShape

    public init(enabled: Bool = false,
                maximumTempoOn: Bool = false,
                maximumBpm: Int = 135,
                stepBpm: Int = 5,
                trigger: StepTrigger = StepTrigger(),
                shape: TrainerShape = .up) {
        self.enabled = enabled
        self.maximumTempoOn = maximumTempoOn
        self.maximumBpm = maximumBpm
        self.stepBpm = stepBpm
        self.trigger = trigger
        self.shape = shape
    }
}

/// One fader per click type (SN-3). Global, like the volume: not saved in a preset.
public struct MixerSettings: Equatable, Sendable {
    public var accent: Int
    public var beat: Int
    public var subdivision: Int

    public init(accent: Int = 100, beat: Int = 100, subdivision: Int = 100) {
        self.accent = accent
        self.beat = beat
        self.subdivision = subdivision
    }

    public var isDefault: Bool { accent == 100 && beat == 100 && subdivision == 100 }

    public func value(for sound: Sound) -> Int {
        switch sound {
        case .accent: return accent
        case .beat: return beat
        case .subdivision: return subdivision
        }
    }

    public mutating func set(_ value: Int, for sound: Sound) {
        switch sound {
        case .accent: accent = value
        case .beat: beat = value
        case .subdivision: subdivision = value
        }
    }
}

// MARK: - Library entities

/// The music and the practice settings. Sound, volume, mixer and pan are global (DOMAIN.md §7).
public struct Preset: Equatable, Sendable, Identifiable {
    public var id: String
    public var name: String
    public var mode: Mode
    public var tempo: Int64
    public var pattern: Pattern
    public var countIn: CountIn
    public var timer: TimerSpec
    public var mute: MuteSpec
    public var speedTrainer: SpeedTrainerSpec

    public init(id: String = Metronomy.newId(),
                name: String,
                mode: Mode = .standard,
                tempo: Int64 = Metronomy.tempoDefault,
                pattern: Pattern = Pattern.standard(),
                countIn: CountIn = CountIn(),
                timer: TimerSpec = TimerSpec(),
                mute: MuteSpec = MuteSpec(),
                speedTrainer: SpeedTrainerSpec = SpeedTrainerSpec()) {
        self.id = id
        self.name = name
        self.mode = mode
        self.tempo = tempo
        self.pattern = pattern
        self.countIn = countIn
        self.timer = timer
        self.mute = mute
        self.speedTrainer = speedTrainer
    }
}

public struct Setlist: Equatable, Sendable, Identifiable {
    public var id: String
    public var name: String
    /// References, not copies (DOMAIN.md §7).
    public var presetIds: [String]
    public var pauseBetweenItemsSeconds: Int

    public init(id: String = Metronomy.newId(),
                name: String,
                presetIds: [String] = [],
                pauseBetweenItemsSeconds: Int = 0) {
        self.id = id
        self.name = name
        self.presetIds = presetIds
        self.pauseBetweenItemsSeconds = pauseBetweenItemsSeconds
    }
}

// MARK: - Current state

/// What the main screen is working on. Persisted continuously (DATA-FORMAT.md §1).
public struct CurrentState: Equatable, Sendable {
    public var mode: Mode
    public var standard: Pattern
    public var advanced: Pattern?
    public var tempo: Int64
    public var tempoPercent: Int
    public var countIn: CountIn
    public var timer: TimerSpec
    public var mute: MuteSpec
    public var speedTrainer: SpeedTrainerSpec
    public var masterVolume: Int
    public var muted: Bool
    public var mixer: MixerSettings
    /// The preset the main screen has loaded, until another is loaded, Reset is pressed or it is
    /// deleted (UI-SPEC.md §2.2).
    public var loadedPresetId: String?

    public init(mode: Mode = .standard,
                standard: Pattern = Pattern.standard(),
                advanced: Pattern? = nil,
                tempo: Int64 = Metronomy.tempoDefault,
                tempoPercent: Int = 100,
                countIn: CountIn = CountIn(),
                timer: TimerSpec = TimerSpec(),
                mute: MuteSpec = MuteSpec(),
                speedTrainer: SpeedTrainerSpec = SpeedTrainerSpec(),
                masterVolume: Int = 100,
                muted: Bool = false,
                mixer: MixerSettings = MixerSettings(),
                loadedPresetId: String? = nil) {
        self.mode = mode
        self.standard = standard
        self.advanced = advanced
        self.tempo = tempo
        self.tempoPercent = tempoPercent
        self.countIn = countIn
        self.timer = timer
        self.mute = mute
        self.speedTrainer = speedTrainer
        self.masterVolume = masterVolume
        self.muted = muted
        self.mixer = mixer
        self.loadedPresetId = loadedPresetId
    }

    /// The pattern of the mode the main screen shows.
    public var pattern: Pattern {
        get { mode == .standard ? standard : (advanced ?? standard) }
        set {
            if mode == .standard { standard = newValue } else { advanced = newValue }
        }
    }

    /// The tempo after the percentage, rounded for the readout (DOMAIN.md §6).
    public var shownBpm: Int {
        let value = Double(tempo) / Double(Metronomy.micro) * Double(tempoPercent) / 100.0
        return Int(value.rounded())
    }

    public var bpm: Int { Int((Double(tempo) / Double(Metronomy.micro)).rounded()) }
}

// MARK: - Sounds

public struct RoleSound: Equatable, Sendable {
    public var sound: String
    public var hz: Double
    public var lengthMs: Int

    public init(sound: String, hz: Double, lengthMs: Int) {
        self.sound = sound
        self.hz = hz
        self.lengthMs = lengthMs
    }
}

public struct MySound: Equatable, Sendable, Identifiable {
    public var id: String
    public var name: String
    public var lengthMs: Int
    public var baseHz: Double

    public init(id: String, name: String, lengthMs: Int, baseHz: Double) {
        self.id = id
        self.name = name
        self.lengthMs = lengthMs
        self.baseHz = baseHz
    }
}

public struct MySet: Equatable, Sendable, Identifiable {
    public var id: String
    public var name: String
    public var accent: RoleSound
    public var beat: RoleSound
    public var subdivision: RoleSound

    public init(id: String = Metronomy.newId(),
                name: String,
                accent: RoleSound,
                beat: RoleSound,
                subdivision: RoleSound) {
        self.id = id
        self.name = name
        self.accent = accent
        self.beat = beat
        self.subdivision = subdivision
    }
}

// MARK: - Controls

public enum ControlAction: String, Codable, CaseIterable, Sendable {
    case playStop = "PLAY_STOP"
    case previousItem = "PREVIOUS_ITEM"
    case nextItem = "NEXT_ITEM"
    case tempoDown5 = "TEMPO_DOWN_5"
    case tempoDown1 = "TEMPO_DOWN_1"
    case tempoUp1 = "TEMPO_UP_1"
    case tempoUp5 = "TEMPO_UP_5"
    case tapTempo = "TAP_TEMPO"
    case mute = "MUTE"
}

/// A key of a keyboard or a pedal: its name, with Shift or without.
public struct KeyInput: Equatable, Hashable, Sendable {
    public var key: String
    public var shift: Bool

    public init(key: String, shift: Bool = false) {
        self.key = key
        self.shift = shift
    }
}

public enum MidiInputType: String, Codable, Sendable {
    case note = "NOTE"
    case controlChange = "CC"
}

public struct MidiInput: Equatable, Hashable, Sendable {
    public var type: MidiInputType
    public var number: Int

    public init(type: MidiInputType, number: Int) {
        self.type = type
        self.number = number
    }
}
