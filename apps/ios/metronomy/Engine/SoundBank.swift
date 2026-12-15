// The sounds tickwave plays (ADR-0028, ADR-0031): the built-in Ogg Vorbis files of the app bundle
// and the user's own, decoded with tickwave's own decoder, each with the pitch it was recorded at.

import Foundation
import MetronomyCore
import Tickwave

/// Why a file offered as a sound was refused (PREFERENCES *My sounds*).
enum SoundError: Error {
    case tooBig
    case notOgg
    case tooLong
}

struct SoundProbe {
    var lengthMs: Int
    var hz: Double
    var flatness: Double
}

final class SoundBank {
    private let bundle: Bundle
    /// Decoded samples by sound id, kept for the life of the app: decoding an Ogg file is the slow
    /// part, and the same three sounds are asked for again and again (every change of pitch, every
    /// preview). tickwave holds its own reference to each, so they are never released here.
    private var cache: [String: OpaquePointer] = [:]
    private let lock = NSLock()

    init(bundle: Bundle = .main) {
        self.bundle = bundle
    }

    deinit {
        for sample in cache.values { tw_sample_release(sample) }
    }

    /// The bytes of a sound: "metronome.woodblock" from the bundle, "user.<uuid>" from disk.
    func data(for soundId: String) -> Data? {
        if soundId.hasPrefix("user.") {
            return MySounds.data(id: String(soundId.dropFirst(5)))
        }
        guard let built = Sounds.builtIn(id: soundId) else { return nil }
        let parts = built.file.split(separator: "/")
        guard let name = parts.last.map(String.init) else { return nil }
        let stem = String(name.dropLast(4))
        let folder = parts.count > 1 ? String(parts[0]) : ""
        // The project adds tickwave/sounds/ as a folder of resources; older layouts put the groups
        // at the root of the bundle.
        for candidate in ["sounds/" + folder, folder, "tickwave/sounds/" + folder] {
            if let url = bundle.url(forResource: stem, withExtension: "ogg", subdirectory: candidate) {
                return try? Data(contentsOf: url)
            }
        }
        return try? Data(contentsOf: bundle.bundleURL.appendingPathComponent("sounds/" + built.file))
    }

    /// A decoded sample with the pitch it was recorded at, or nil when the sound cannot be read.
    private func sample(_ role: PlayRole) -> OpaquePointer? {
        lock.lock()
        if let cached = cache[role.sound] {
            tw_sample_set_base(cached, role.baseHz)
            lock.unlock()
            return cached
        }
        lock.unlock()
        guard let data = data(for: role.sound) else { return nil }
        let decoded: OpaquePointer? = data.withUnsafeBytes { raw in
            tw_sample_decode(raw.bindMemory(to: UInt8.self).baseAddress, Int32(data.count))
        }
        guard let decoded else { return nil }
        lock.lock()
        if let existing = cache[role.sound] {
            tw_sample_release(decoded)
            tw_sample_set_base(existing, role.baseHz)
            lock.unlock()
            return existing
        }
        cache[role.sound] = decoded
        tw_sample_set_base(decoded, role.baseHz)
        lock.unlock()
        return decoded
    }

    /// The three samples of a sound set, each at the pitch it was recorded at. A role whose sound
    /// cannot be read falls back to the default one. The samples belong to the bank.
    func samples(for spec: SoundSpec) -> [OpaquePointer?] {
        spec.roles.map { role in
            sample(role) ?? sample(PlayRole(sound: Sounds.roleDefault, hz: role.hz,
                                            lengthMs: role.lengthMs, baseHz: Metronomy.a5Hz))
        }
    }

    /// How long a sound lasts and the pitch it really has (ADR-0061).
    static func probe(_ data: Data) throws -> SoundProbe {
        let sample: OpaquePointer? = data.withUnsafeBytes { raw in
            tw_sample_decode(raw.bindMemory(to: UInt8.self).baseAddress, Int32(data.count))
        }
        guard let sample else { throw SoundError.notOgg }
        defer { tw_sample_release(sample) }
        let length = tw_sample_length(sample)
        let rate = max(1, tw_sample_rate(sample))
        var hz: Double = 0
        var flatness: Double = 1
        _ = tw_sample_detect(sample, &hz, &flatness)
        return SoundProbe(lengthMs: Int((Double(length) * 1000.0 / Double(rate)).rounded()), hz: hz, flatness: flatness)
    }
}
