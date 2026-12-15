// Where the app keeps what it owns (ADR-0041 item 7): the library and the two JSON files in
// Application Support, the user's sounds beside them, and tickwave's prepared sound in Caches.

import Foundation

enum Paths {
    /// Application Support: the library, prefs.json, state.json and sounds/.
    static let support: URL = {
        let url = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        try? FileManager.default.createDirectory(at: url, withIntermediateDirectories: true)
        return url
    }()

    /// The library: the same tables as the Android app's Room database.
    static var library: String { support.appendingPathComponent("library.db").path }

    /// The user's own sounds, one Ogg Vorbis file each, named by the sound's id.
    static var sounds: URL {
        let url = support.appendingPathComponent("sounds", isDirectory: true)
        try? FileManager.default.createDirectory(at: url, withIntermediateDirectories: true)
        return url
    }

    /// tickwave's prepared sound (ADR-0038): a cache, rebuilt whenever it does not fit.
    static var prepared: URL {
        let folder = FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask)[0]
            .appendingPathComponent("tickwave", isDirectory: true)
        try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        return folder.appendingPathComponent("prepared.bin")
    }

    /// Written to a temporary name and renamed into place, so a reader never sees half a file.
    static func writeAtomically(_ data: Data, to url: URL) {
        let temporary = url.deletingLastPathComponent()
            .appendingPathComponent(url.lastPathComponent + "." + UUID().uuidString + ".tmp")
        do {
            try data.write(to: temporary)
            if FileManager.default.fileExists(atPath: url.path) {
                _ = try FileManager.default.replaceItemAt(url, withItemAt: temporary)
            } else {
                try FileManager.default.moveItem(at: temporary, to: url)
            }
        } catch {
            try? FileManager.default.removeItem(at: temporary)
        }
    }
}
