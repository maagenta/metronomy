// The built-in sounds (tickwave/sounds/README.md) and the built-in sound sets (ADR-0047). A file
// NNN_Name.ogg shows as Name, with spaces for "_"; its id is the group and the name in lower case,
// with spaces and dashes as "_" (DATA-FORMAT §3.2). An id never changes once shipped. The Android
// Sounds.kt and the web's src/shared/sounds.ts are the same list.

import Foundation

public enum SoundGroup: String, Sendable {
    case metronome
    case drums
}

public struct BuiltInSound: Equatable, Sendable, Identifiable {
    public let id: String
    public let name: String
    public let group: SoundGroup
    /// Where the file is in the app's bundle: "metronome/001_Woodblock.ogg".
    public let file: String
    public let baseHz: Double
}

public struct BuiltInSet: Equatable, Sendable, Identifiable {
    public let id: String
    public let name: String
    public let sound: String
}

/// A role as it plays: its pitch kept within its playable range (ADR-0061, ADR-0066).
public struct PlayRole: Equatable, Sendable {
    public var sound: String
    public var hz: Double
    public var lengthMs: Int
    public var baseHz: Double

    public init(sound: String, hz: Double, lengthMs: Int, baseHz: Double) {
        self.sound = sound
        self.hz = hz
        self.lengthMs = lengthMs
        self.baseHz = baseHz
    }
}

/// A run's sound: the three roles.
public struct SoundSpec: Equatable, Sendable {
    public var accent: PlayRole
    public var beat: PlayRole
    public var subdivision: PlayRole

    public init(accent: PlayRole, beat: PlayRole, subdivision: PlayRole) {
        self.accent = accent
        self.beat = beat
        self.subdivision = subdivision
    }

    public var roles: [PlayRole] { [accent, beat, subdivision] }
}

public enum Sounds {
    public static let metronomeStems: [String] = [
        "000_Knock", "001_Woodblock", "002_Marimba", "003_Beep", "004_Ping",
    ]

    public static let drumStems: [String] = [
        "000_Sticks", "001_Clap", "002_Rim_Tap", "003_Cow_Bell", "004_Tambourine", "005_Std_Snr_1",
        "006_Crsh_1", "007_BellRide", "008_Ride1", "009_Std_Kick", "010_Hi_Studio", "011_Low_Studio",
        "012_Md_Studio", "013_Hi-Hat_Closed", "014_Hi-Hat_Half-Open", "015_Piccolo_1-1", "016_Std_Kick_3",
        "017_Snr_1-2", "018_Std_Kick_1", "019_Std_Kick_2", "020_RmPwr_2-1", "021_Power_Snare_1",
        "022_Tom_Low", "023_Tom_Med", "024_Tom_Hi", "025_Power_Bass_Drum_2", "026_Electronic_Snr_1",
        "027_Elec_Kick2", "028_ElectTom", "029_808_Kick_2", "030_808_Snare_1", "031_808_Clap",
        "032_808_Closed_Hat", "033_808_Open_Hat", "034_Hi-Hat_Foot", "035_808_Tom_3", "036_808_Tom_4",
        "037_808_Tom_6", "038_808_Ride", "039_808_Cowbell", "040_Snr_2-1", "041_Std_Kick_7",
        "042_Std_Kick_5", "043_Brush_Snr_1", "044_Brush_Snr_2",
    ]

    /// The drums' bases: each sound's pitch as recorded (tickwave/sounds/drums/pitches.json). The
    /// Metronome sounds are A5 as recorded (ADR-0068).
    public static let drumBases: [String: Double] = [
        "000_Sticks": 4047.69, "001_Clap": 517.78, "002_Rim_Tap": 1205.77, "003_Cow_Bell": 471.33,
        "004_Tambourine": 6364.68, "005_Std_Snr_1": 195.43, "006_Crsh_1": 3669.66, "007_BellRide": 2866.58,
        "008_Ride1": 3512.7, "009_Std_Kick": 39.52, "010_Hi_Studio": 121.07, "011_Low_Studio": 82.96,
        "012_Md_Studio": 102.96, "013_Hi-Hat_Closed": 4419.79, "014_Hi-Hat_Half-Open": 515.14,
        "015_Piccolo_1-1": 203.32, "016_Std_Kick_3": 34.12, "017_Snr_1-2": 199.59, "018_Std_Kick_1": 47.32,
        "019_Std_Kick_2": 37.03, "020_RmPwr_2-1": 163.87, "021_Power_Snare_1": 184.7, "022_Tom_Low": 103.81,
        "023_Tom_Med": 123.44, "024_Tom_Hi": 137.81, "025_Power_Bass_Drum_2": 59.99,
        "026_Electronic_Snr_1": 113.38, "027_Elec_Kick2": 67.38, "028_ElectTom": 149.6,
        "029_808_Kick_2": 51.78, "030_808_Snare_1": 165.05, "031_808_Clap": 772.07,
        "032_808_Closed_Hat": 6678.32, "033_808_Open_Hat": 6112.09, "034_Hi-Hat_Foot": 248.2,
        "035_808_Tom_3": 151.07, "036_808_Tom_4": 172.15, "037_808_Tom_6": 245.91, "038_808_Ride": 6123.51,
        "039_808_Cowbell": 759.34, "040_Snr_2-1": 212.49, "041_Std_Kick_7": 41.92, "042_Std_Kick_5": 62.25,
        "043_Brush_Snr_1": 293.83, "044_Brush_Snr_2": 165.15,
    ]

    public static let all: [BuiltInSound] = {
        func entry(_ group: SoundGroup, _ stem: String) -> BuiltInSound {
            let name = String(stem.dropFirst(4)).replacingOccurrences(of: "_", with: " ")
            let folder = group == .metronome ? "metronome" : "drums"
            let base = group == .drums ? (drumBases[stem] ?? Metronomy.c4Hz) : Metronomy.a5Hz
            let slug = name.lowercased()
                .replacingOccurrences(of: " ", with: "_")
                .replacingOccurrences(of: "-", with: "_")
            return BuiltInSound(id: folder + "." + slug, name: name, group: group,
                                file: folder + "/" + stem + ".ogg", baseHz: base)
        }
        return metronomeStems.map { entry(.metronome, $0) } + drumStems.map { entry(.drums, $0) }
    }()

    public static func builtIn(id: String) -> BuiltInSound? {
        all.first { $0.id == id }
    }

    public static func isKnownSoundId(_ id: String) -> Bool {
        builtIn(id: id) != nil
    }

    public static func sounds(in group: SoundGroup) -> [BuiltInSound] {
        all.filter { $0.group == group }
    }

    public static let e6Hz: Double = 1318.5102
    public static let e5Hz: Double = 659.2551

    /// The default sound and set: Woodblock (ADR-0068).
    public static let roleDefault = "metronome.woodblock"
    public static let setDefault = "woodblock"

    /// The five built-in sets: a Metronome sound at three pitches, E6, A5 and E5: a fifth up, its
    /// base, a fourth down (ADR-0047, ADR-0068).
    public static let sets: [BuiltInSet] = [
        BuiltInSet(id: "knock", name: "Knock", sound: "metronome.knock"),
        BuiltInSet(id: "woodblock", name: "Woodblock", sound: "metronome.woodblock"),
        BuiltInSet(id: "marimba", name: "Marimba", sound: "metronome.marimba"),
        BuiltInSet(id: "beep", name: "Beep", sound: "metronome.beep"),
        BuiltInSet(id: "ping", name: "Ping", sound: "metronome.ping"),
    ]

    public static let builtInSetIds: Set<String> = Set(sets.map { $0.id })

    /// The sound of a sound set id: a built-in set, "custom", or one of My sets ("set.<uuid>").
    /// An unknown id falls back to the default set (DATA-FORMAT §3).
    public static func spec(_ prefs: Prefs, setId: String? = nil) -> SoundSpec {
        let wanted = setId ?? prefs.soundSet
        if let set = sets.first(where: { $0.id == wanted }) {
            return SoundSpec(
                accent: playRole(prefs, RoleSound(sound: set.sound, hz: e6Hz, lengthMs: 0)),
                beat: playRole(prefs, RoleSound(sound: set.sound, hz: Metronomy.a5Hz, lengthMs: 0)),
                subdivision: playRole(prefs, RoleSound(sound: set.sound, hz: e5Hz, lengthMs: 0)))
        }
        if wanted == "custom" { return customSpec(prefs) }
        if let mine = prefs.mySet(id: wanted) {
            return SoundSpec(accent: playRole(prefs, mine.accent), beat: playRole(prefs, mine.beat),
                              subdivision: playRole(prefs, mine.subdivision))
        }
        return spec(prefs, setId: setDefault)
    }

    public static func customSpec(_ prefs: Prefs) -> SoundSpec {
        SoundSpec(accent: playRole(prefs, prefs.customRole(.accent)),
                  beat: playRole(prefs, prefs.customRole(.beat)),
                  subdivision: playRole(prefs, prefs.customRole(.subdivision)))
    }

    /// The pitch a sound was recorded at (ADR-0061): a built-in sound's, a My sound's, else C4.
    public static func baseOf(_ prefs: Prefs, id: String) -> Double {
        if let built = builtIn(id: id) { return built.baseHz }
        if let mine = prefs.mySound(id: id) { return mine.baseHz }
        return Metronomy.c4Hz
    }

    // The pitch scale of every pitch slider: C1 to C9, the same notes at the same places for every
    // sound (ADR-0066).
    public static let scaleMinHz: Double = 32.7032   // C1
    public static let scaleMaxHz: Double = 8372.0186 // C9
    public static let scaleCents: Int = 9600         // eight octaves above C1

    public static func scaleCents(_ hz: Double) -> Int {
        let cents = (1200.0 * log2(hz / scaleMinHz)).rounded()
        return Metronomy.clamp(Int(cents), 0, scaleCents)
    }

    public static func scaleHz(_ cents: Double) -> Double {
        scaleMinHz * pow(2.0, cents / 1200.0)
    }

    // A margin inside the limits: float rounding must not put a pitch just outside the engine's range.
    private static let inside: Double = 1.00001

    /// The pitches a sound can be played at: three octaves either side of its base (ADR-0061), and
    /// on the scale (ADR-0066).
    public static func playableRange(_ base: Double) -> (low: Double, high: Double) {
        (max(base / 8.0, scaleMinHz) * inside, min(base * 8.0, scaleMaxHz) / inside)
    }

    /// A role as it plays: its pitch kept within its playable range (ADR-0061, ADR-0066).
    public static func playRole(_ prefs: Prefs, _ role: RoleSound) -> PlayRole {
        let base = baseOf(prefs, id: role.sound)
        let range = playableRange(base)
        return PlayRole(sound: role.sound, hz: Metronomy.clamp(role.hz, range.low, range.high),
                        lengthMs: role.lengthMs, baseHz: base)
    }

    /// The base of an imported sound from its detected pitch (ADR-0061). A sound with no clear pitch
    /// is treated as C4: as recorded.
    public static let noClearPitch: Double = 0.6

    public static func importedBase(hz: Double, flatness: Double) -> Double {
        guard hz > 0, flatness < noClearPitch else { return Metronomy.c4Hz }
        return (hz * 100).rounded() / 100.0
    }

    /// A sound id that names nothing plays as its role's default (DATA-FORMAT §3).
    public static func resolve(_ prefs: Prefs, id: String) -> String {
        if builtIn(id: id) != nil { return id }
        if id.hasPrefix("user."), prefs.mySound(id: id) != nil { return id }
        return roleDefault
    }

    public static func setName(_ prefs: Prefs, setId: String? = nil, custom: String = "Custom") -> String {
        let wanted = setId ?? prefs.soundSet
        if let set = sets.first(where: { $0.id == wanted }) { return set.name }
        if wanted == "custom" { return custom }
        return prefs.mySet(id: wanted)?.name ?? "Woodblock"
    }

    private static let notes = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]

    public static func noteName(_ hz: Double) -> String {
        let midi = (69.0 + 12.0 * log2(hz / 440.0)).rounded()
        let value = Int(midi)
        let index = ((value % 12) + 12) % 12
        let octave = (value - index) / 12 - 1
        return notes[index] + octave.description
    }

    public static func pitchText(_ hz: Double) -> String {
        Int(hz.rounded()).description + " Hz (" + noteName(hz) + ")"
    }
}
