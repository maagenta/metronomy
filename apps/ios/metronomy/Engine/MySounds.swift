// The user's own sounds (SN-9, PREFERENCES *My sounds*): Ogg Vorbis files of up to 2 seconds, kept in
// Application Support/sounds under their id, with the pitch they were recorded at.

import Foundation
import MetronomyCore

enum MySounds {
    static let maxBytes = 1024 * 1024
    static let maxLengthMs = 2000

    static func url(id: String) -> URL {
        Paths.sounds.appendingPathComponent(id + ".ogg")
    }

    static func data(id: String) -> Data? {
        try? Data(contentsOf: url(id: id))
    }

    /// A file the user chose, checked and stored: its length and its recorded pitch.
    static func add(data: Data, name: String) throws -> MySound {
        guard data.count <= maxBytes else { throw SoundError.tooBig }
        let probe = try SoundBank.probe(data)
        guard probe.lengthMs <= maxLengthMs else { throw SoundError.tooLong }
        let id = Metronomy.newId()
        Paths.writeAtomically(data, to: url(id: id))
        let base = Sounds.importedBase(hz: probe.hz, flatness: probe.flatness)
        return MySound(id: id, name: Names.clean(name), lengthMs: probe.lengthMs, baseHz: base)
    }

    /// A sound with no file left (deleted outside the app): it is dropped rather than played.
    static func exists(id: String) -> Bool {
        FileManager.default.fileExists(atPath: url(id: id).path)
    }

    static func remove(id: String) {
        try? FileManager.default.removeItem(at: url(id: id))
    }
}
