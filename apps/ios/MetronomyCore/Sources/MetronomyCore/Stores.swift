// The preferences and the current state as JSON files in Application Support (ADR-0041 item 7,
// DATA-FORMAT §1 and §3): one typed value each, with a single writer. They hold the JSON of
// DATA-FORMAT §3, with its key names, and are read back with the model's readers, which clamp what
// is out of range and replace what is unknown, so a value written by another version never breaks
// the app. Written to a temporary name and renamed into place.

import Foundation

public final class Stores {
    private let directory: URL
    private let queue = DispatchQueue(label: "uk.coko.forge.metronomy.stores")

    public init(directory: URL) {
        self.directory = directory
        try? FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
    }

    public var prefsURL: URL { directory.appendingPathComponent("prefs.json") }
    public var stateURL: URL { directory.appendingPathComponent("state.json") }

    public func loadPrefs() -> Prefs {
        read(prefsURL) { PrefsCodec.read($0) } ?? Prefs()
    }

    public func loadState() -> CurrentState {
        read(stateURL) { StateCodec.read($0) } ?? CurrentState()
    }

    /// The latest value wins: writes are queued, one at a time, in the order they were asked for.
    public func savePrefs(_ prefs: Prefs) {
        let object = PrefsCodec.write(prefs)
        queue.async { [weak self] in self?.write(object, to: self?.prefsURL) }
    }

    public func saveState(_ state: CurrentState) {
        let object = StateCodec.write(state)
        queue.async { [weak self] in self?.write(object, to: self?.stateURL) }
    }

    /// For tests and for a write that must be on disk when it returns.
    public func savePrefsNow(_ prefs: Prefs) {
        queue.sync { write(PrefsCodec.write(prefs), to: prefsURL) }
    }

    public func saveStateNow(_ state: CurrentState) {
        queue.sync { write(StateCodec.write(state), to: stateURL) }
    }

    private func read<T>(_ url: URL, _ decode: (JSONObject) -> T) -> T? {
        guard let data = try? Data(contentsOf: url),
              let parsed = try? JSONSerialization.jsonObject(with: data, options: []),
              let object = parsed as? JSONObject else { return nil }
        return decode(object)
    }

    private func write(_ object: JSONObject, to url: URL?) {
        guard let url else { return }
        guard let data = try? JSONSerialization.data(withJSONObject: object, options: [.sortedKeys]) else { return }
        let temporary = url.deletingLastPathComponent().appendingPathComponent(url.lastPathComponent + ".tmp")
        do {
            try data.write(to: temporary)
            _ = try FileManager.default.replaceItemAt(url, withItemAt: temporary)
        } catch {
            try? FileManager.default.removeItem(at: temporary)
            try? data.write(to: url)
        }
    }
}
