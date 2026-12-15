// The library in SQLite (DATA-FORMAT §2): the schema Room uses, the queries and the transactions of
// the Android LibraryRepository and the web's db.ts. Every write runs in one transaction and gives
// the library back. A preset that cannot be read is counted as unreadable and reported; the rest of
// the library loads (DATA-FORMAT §2.4).

import Foundation
import SQLite3

public enum LibraryError: Error, Equatable, Sendable {
    case open(String)
    case sql(String)
}

/// The library as the screens list it; "unreadable" counts presets that could not be read.
public struct Library: Equatable, Sendable {
    public var presets: [Preset]
    public var setlists: [Setlist]
    public var unreadable: Int

    public init(presets: [Preset] = [], setlists: [Setlist] = [], unreadable: Int = 0) {
        self.presets = presets
        self.setlists = setlists
        self.unreadable = unreadable
    }
}

public struct SetlistItemRow: Equatable, Sendable {
    public let id: String
    public let setlistId: String
    public let position: Int
    public let presetId: String
}

public struct PresetPlace: Sendable {
    public let preset: Preset
    public let sortIndex: Int
}

public struct SetlistPlace: Sendable {
    public let setlist: Setlist
    public let sortIndex: Int
}

/// What Undo of a delete puts back (ADR-0033).
public struct PresetUndo: Sendable {
    public let presets: [PresetPlace]
    public let items: [SetlistItemRow]
}

public struct SetlistUndo: Sendable {
    public let setlists: [SetlistPlace]
}

// MARK: - A thin SQLite wrapper

private let transient = unsafeBitCast(-1, to: sqlite3_destructor_type.self)

final class Sqlite {
    private var handle: OpaquePointer?

    init(path: String) throws {
        var opened: OpaquePointer?
        let flags = SQLITE_OPEN_READWRITE | SQLITE_OPEN_CREATE | SQLITE_OPEN_FULLMUTEX
        guard sqlite3_open_v2(path, &opened, flags, nil) == SQLITE_OK, let opened else {
            let message = opened.map { String(cString: sqlite3_errmsg($0)) } ?? "cannot open"
            if let opened { sqlite3_close(opened) }
            throw LibraryError.open(message)
        }
        handle = opened
        sqlite3_busy_timeout(opened, 3000)
        try exec("PRAGMA foreign_keys = ON")
        try migrate()
    }

    deinit {
        if let handle { sqlite3_close(handle) }
    }

    func exec(_ sql: String) throws {
        var message: UnsafeMutablePointer<CChar>?
        guard sqlite3_exec(handle, sql, nil, nil, &message) == SQLITE_OK else {
            let text = message.map { String(cString: $0) } ?? "sqlite error"
            if let message { sqlite3_free(message) }
            throw LibraryError.sql(text)
        }
    }

    private func statement(_ sql: String, _ args: [Any]) throws -> OpaquePointer {
        var statement: OpaquePointer?
        guard sqlite3_prepare_v2(handle, sql, -1, &statement, nil) == SQLITE_OK, let statement else {
            throw LibraryError.sql(String(cString: sqlite3_errmsg(handle)))
        }
        for (index, arg) in args.enumerated() {
            let position = Int32(index + 1)
            switch arg {
            case let text as String:
                sqlite3_bind_text(statement, position, text, -1, transient)
            case let value as Int:
                sqlite3_bind_int64(statement, position, sqlite3_int64(value))
            case let value as Int64:
                sqlite3_bind_int64(statement, position, sqlite3_int64(value))
            case let value as Double:
                sqlite3_bind_double(statement, position, value)
            default:
                sqlite3_bind_null(statement, position)
            }
        }
        return statement
    }

    /// Runs a statement that changes nothing.
    func run(_ sql: String, _ args: [Any] = []) throws {
        let statement = try statement(sql, args)
        defer { sqlite3_finalize(statement) }
        let code = sqlite3_step(statement)
        guard code == SQLITE_DONE || code == SQLITE_ROW else {
            throw LibraryError.sql(String(cString: sqlite3_errmsg(handle)))
        }
    }

    /// Runs a query; "row" is called for each row.
    func query(_ sql: String, _ args: [Any] = [], row: (OpaquePointer) -> Void) throws {
        let statement = try statement(sql, args)
        defer { sqlite3_finalize(statement) }
        while true {
            let code = sqlite3_step(statement)
            if code == SQLITE_ROW {
                row(statement)
            } else if code == SQLITE_DONE {
                break
            } else {
                throw LibraryError.sql(String(cString: sqlite3_errmsg(handle)))
            }
        }
    }

    func count(_ sql: String, _ args: [Any] = []) throws -> Int {
        var value = 0
        try query(sql, args) { statement in value = Int(sqlite3_column_int64(statement, 0)) }
        return value
    }

    func transaction<T>(_ body: () throws -> T) throws -> T {
        try exec("BEGIN IMMEDIATE")
        do {
            let result = try body()
            try exec("COMMIT")
            return result
        } catch {
            try? exec("ROLLBACK")
            throw error
        }
    }

    private func migrate() throws {
        let version = try count("PRAGMA user_version")
        guard version == 0 else { return }
        try exec("""
        CREATE TABLE preset(
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          createdAt INTEGER NOT NULL,
          updatedAt INTEGER NOT NULL,
          sortIndex INTEGER NOT NULL,
          beatsPerBar INTEGER NOT NULL,
          mode TEXT NOT NULL,
          tempo INTEGER NOT NULL,
          pattern TEXT NOT NULL,
          countIn TEXT NOT NULL,
          timer TEXT NOT NULL,
          mute TEXT NOT NULL,
          speedTrainer TEXT NOT NULL
        );
        CREATE TABLE setlist(
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          createdAt INTEGER NOT NULL,
          updatedAt INTEGER NOT NULL,
          sortIndex INTEGER NOT NULL,
          pauseBetweenItemsSeconds INTEGER NOT NULL DEFAULT 0
        );
        CREATE TABLE setlistItem(
          id TEXT PRIMARY KEY,
          setlistId TEXT NOT NULL REFERENCES setlist(id) ON DELETE CASCADE,
          position INTEGER NOT NULL,
          presetId TEXT NOT NULL REFERENCES preset(id) ON DELETE RESTRICT,
          UNIQUE(setlistId, position)
        );
        CREATE INDEX setlistItem_setlist ON setlistItem(setlistId, position);
        CREATE INDEX setlistItem_preset ON setlistItem(presetId);
        PRAGMA user_version = 1;
        """)
    }
}

// MARK: - Reading columns

private func text(_ statement: OpaquePointer, _ column: Int32) -> String {
    guard let pointer = sqlite3_column_text(statement, column) else { return "" }
    return String(cString: pointer)
}

private func number(_ statement: OpaquePointer, _ column: Int32) -> Int64 {
    sqlite3_column_int64(statement, column)
}

// MARK: - The repository

public final class LibraryRepository {
    private let db: Sqlite
    private let queue = DispatchQueue(label: "uk.coko.forge.metronomy.library")

    /// "path" is the database file; ":memory:" keeps it in memory, for tests.
    public init(path: String) throws {
        db = try Sqlite(path: path)
    }

    public func load() -> Library { queue.sync { read() } }

    // MARK: Presets

    /// A new preset at the end, or right under "after" (a copy); an existing one in its place,
    /// keeping its id, so it stays in its setlists.
    @discardableResult
    public func savePreset(_ preset: Preset, after: String? = nil) -> Library {
        queue.sync {
            try? db.transaction { try savePresetIn(preset, after) }
            return read()
        }
    }

    private func savePresetIn(_ preset: Preset, _ after: String?) throws {
        let now = Int64(Date().timeIntervalSince1970 * 1000)
        let existing = try presetRow(preset.id)
        if existing != nil {
            try db.run("""
                UPDATE preset SET name = ?, updatedAt = ?, beatsPerBar = ?, mode = ?, tempo = ?, pattern = ?,
                countIn = ?, timer = ?, mute = ?, speedTrainer = ? WHERE id = ?
                """, [preset.name, now, preset.pattern.beatsPerBar, preset.mode.rawValue, preset.tempo,
                      preset.pattern.format(), Self.json(PresetCodec.writeCountIn(preset.countIn)),
                      Self.json(PresetCodec.writeTimer(preset.timer)), Self.json(PresetCodec.writeMute(preset.mute)),
                      Self.json(PresetCodec.writeSpeedTrainer(preset.speedTrainer)), preset.id])
            return
        }
        let index: Int
        if let after {
            let i = Int(try presetRow(after)?.sortIndex ?? -1) + 1
            try db.run("UPDATE preset SET sortIndex = sortIndex + 1 WHERE sortIndex >= ?", [i])
            index = i
        } else {
            index = Int(try db.count("SELECT COALESCE(MAX(sortIndex), -1) FROM preset")) + 1
        }
        try db.run("""
            INSERT INTO preset(id, name, createdAt, updatedAt, sortIndex, beatsPerBar, mode, tempo, pattern,
                               countIn, timer, mute, speedTrainer)
            VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, [preset.id, preset.name, now, now, index, preset.pattern.beatsPerBar, preset.mode.rawValue,
                  preset.tempo, preset.pattern.format(), Self.json(PresetCodec.writeCountIn(preset.countIn)),
                  Self.json(PresetCodec.writeTimer(preset.timer)), Self.json(PresetCodec.writeMute(preset.mute)),
                  Self.json(PresetCodec.writeSpeedTrainer(preset.speedTrainer))])
    }

    /// Deletes presets and takes them out of their setlists in one transaction, closing the gaps
    /// (ADR-0033). Returns what Undo puts back.
    public func deletePresets(_ ids: [String]) -> (Library, PresetUndo) {
        queue.sync {
            var presets: [PresetPlace] = []
            var items: [SetlistItemRow] = []
            try? db.transaction {
                for id in ids {
                    guard let row = try presetRow(id) else { continue }
                    if let preset = Self.preset(from: row) {
                        presets.append(PresetPlace(preset: preset, sortIndex: Int(row.sortIndex)))
                    }
                    let own = try itemsWith(id)
                    items.append(contentsOf: own)
                    for item in own {
                        try db.run("DELETE FROM setlistItem WHERE id = ?", [item.id])
                    }
                    try db.run("DELETE FROM preset WHERE id = ?", [id])
                }
                // Close the gaps: positions stay dense and 0-based (DATA-FORMAT §2.2).
                for setlistId in Set(items.map { $0.setlistId }) { try renumber(setlistId) }
            }
            return (read(), PresetUndo(presets: presets, items: items))
        }
    }

    private func renumber(_ setlistId: String) throws {
        let items = try itemsOf(setlistId)
        // Two passes, so the UNIQUE(setlistId, position) never meets two rows at once.
        for (index, item) in items.enumerated() {
            try db.run("UPDATE setlistItem SET position = ? WHERE id = ?", [-1 - index, item.id])
        }
        for (index, item) in items.enumerated() {
            try db.run("UPDATE setlistItem SET position = ? WHERE id = ?", [index, item.id])
        }
    }

    /// Undo of deletePresets: each preset and each item back at its place.
    @discardableResult
    public func restorePresets(_ undo: PresetUndo) -> Library {
        queue.sync {
            let now = Int64(Date().timeIntervalSince1970 * 1000)
            try? db.transaction {
                // A delete leaves its places free, so each comes back to its own; the others move
                // only if something took that place since.
                for place in undo.presets.sorted(by: { $0.sortIndex < $1.sortIndex }) {
                    if try db.count("SELECT COUNT(*) FROM preset WHERE sortIndex = ?", [place.sortIndex]) > 0 {
                        try db.run("UPDATE preset SET sortIndex = sortIndex + 1 WHERE sortIndex >= ?", [place.sortIndex])
                    }
                    try savePresetIn(place.preset, nil, sortIndex: place.sortIndex, now: now)
                }
                for (setlistId, items) in Dictionary(grouping: undo.items, by: { $0.setlistId }) {
                    guard try setlistRow(setlistId) != nil else { continue }
                    var current = try itemsOf(setlistId).map { ($0.id, $0.presetId) }
                    for item in items.sorted(by: { $0.position < $1.position }) {
                        let position = min(item.position, current.count)
                        current.insert((item.id, item.presetId), at: position)
                    }
                    try writeItems(setlistId, current)
                }
            }
            return read()
        }
    }

    private func savePresetIn(_ preset: Preset, _ after: String?, sortIndex: Int, now: Int64) throws {
        try db.run("""
            INSERT INTO preset(id, name, createdAt, updatedAt, sortIndex, beatsPerBar, mode, tempo, pattern,
                               countIn, timer, mute, speedTrainer)
            VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, [preset.id, preset.name, now, now, sortIndex, preset.pattern.beatsPerBar, preset.mode.rawValue,
                  preset.tempo, preset.pattern.format(), Self.json(PresetCodec.writeCountIn(preset.countIn)),
                  Self.json(PresetCodec.writeTimer(preset.timer)), Self.json(PresetCodec.writeMute(preset.mute)),
                  Self.json(PresetCodec.writeSpeedTrainer(preset.speedTrainer))])
    }

    private func writeItems(_ setlistId: String, _ items: [(String, String)]) throws {
        try db.run("DELETE FROM setlistItem WHERE setlistId = ?", [setlistId])
        for (index, item) in items.enumerated() {
            try db.run("INSERT INTO setlistItem(id, setlistId, position, presetId) VALUES(?, ?, ?, ?)",
                       [item.0, setlistId, index, item.1])
        }
    }

    // MARK: Setlists

    @discardableResult
    public func saveSetlist(_ setlist: Setlist, after: String? = nil) -> Library {
        queue.sync {
            try? db.transaction { try saveSetlistIn(setlist, after) }
            return read()
        }
    }

    private func saveSetlistIn(_ setlist: Setlist, _ after: String?) throws {
        let now = Int64(Date().timeIntervalSince1970 * 1000)
        if try setlistRow(setlist.id) != nil {
            try db.run("UPDATE setlist SET name = ?, pauseBetweenItemsSeconds = ?, updatedAt = ? WHERE id = ?",
                       [setlist.name, setlist.pauseBetweenItemsSeconds, now, setlist.id])
        } else {
            let index: Int
            if let after {
                let i = Int(try setlistRow(after)?.sortIndex ?? -1) + 1
                try db.run("UPDATE setlist SET sortIndex = sortIndex + 1 WHERE sortIndex >= ?", [i])
                index = i
            } else {
                index = Int(try db.count("SELECT COALESCE(MAX(sortIndex), -1) FROM setlist")) + 1
            }
            try db.run("""
                INSERT INTO setlist(id, name, createdAt, updatedAt, sortIndex, pauseBetweenItemsSeconds)
                VALUES(?, ?, ?, ?, ?, ?)
                """, [setlist.id, setlist.name, now, now, index, setlist.pauseBetweenItemsSeconds])
        }
        try writeItems(setlist.id, setlist.presetIds.map { (Metronomy.newId(), $0) })
    }

    @discardableResult
    public func setPause(setlistId: String, seconds: Int) -> Library {
        queue.sync {
            try? db.run("UPDATE setlist SET pauseBetweenItemsSeconds = ?, updatedAt = ? WHERE id = ?",
                        [seconds, Int64(Date().timeIntervalSince1970 * 1000), setlistId])
            return read()
        }
    }

    public func deleteSetlists(_ ids: [String]) -> (Library, SetlistUndo) {
        queue.sync {
            let before = read()
            var removed: [SetlistPlace] = []
            try? db.transaction {
                for id in ids {
                    guard let setlist = before.setlists.first(where: { $0.id == id }) else { continue }
                    removed.append(SetlistPlace(setlist: setlist, sortIndex: Int(try setlistRow(id)?.sortIndex ?? 0)))
                    try db.run("DELETE FROM setlist WHERE id = ?", [id])
                }
            }
            return (read(), SetlistUndo(setlists: removed))
        }
    }

    @discardableResult
    public func restoreSetlists(_ undo: SetlistUndo) -> Library {
        queue.sync {
            let now = Int64(Date().timeIntervalSince1970 * 1000)
            try? db.transaction {
                var known: Set<String> = []
                try db.query("SELECT id FROM preset") { known.insert(text($0, 0)) }
                for place in undo.setlists.sorted(by: { $0.sortIndex < $1.sortIndex }) {
                    if try db.count("SELECT COUNT(*) FROM setlist WHERE sortIndex = ?", [place.sortIndex]) > 0 {
                        try db.run("UPDATE setlist SET sortIndex = sortIndex + 1 WHERE sortIndex >= ?", [place.sortIndex])
                    }
                    try db.run("""
                        INSERT INTO setlist(id, name, createdAt, updatedAt, sortIndex, pauseBetweenItemsSeconds)
                        VALUES(?, ?, ?, ?, ?, ?)
                        """, [place.setlist.id, place.setlist.name, now, now, place.sortIndex,
                              place.setlist.pauseBetweenItemsSeconds])
                    try writeItems(place.setlist.id,
                                   place.setlist.presetIds.filter { known.contains($0) }.map { (Metronomy.newId(), $0) })
                }
            }
            return read()
        }
    }

    /// Writes an import in one transaction: the presets, then the setlists (METRONOMY-FILE §7).
    @discardableResult
    public func writeImport(presets: [Preset], setlists: [Setlist]) -> Library {
        queue.sync {
            try? db.transaction {
                for preset in presets { try savePresetIn(preset, nil) }
                for setlist in setlists { try saveSetlistIn(setlist, nil) }
            }
            return read()
        }
    }

    // MARK: Rows

    private struct PresetRow {
        let id: String
        let name: String
        let createdAt: Int64
        let updatedAt: Int64
        let sortIndex: Int64
        let beatsPerBar: Int64
        let mode: String
        let tempo: Int64
        let pattern: String
        let countIn: String
        let timer: String
        let mute: String
        let speedTrainer: String
    }

    private struct SetlistRow {
        let id: String
        let name: String
        let createdAt: Int64
        let updatedAt: Int64
        let sortIndex: Int64
        let pause: Int64
    }

    private func presetRow(_ id: String) throws -> PresetRow? {
        var row: PresetRow?
        try db.query("""
            SELECT id, name, createdAt, updatedAt, sortIndex, beatsPerBar, mode, tempo, pattern,
                   countIn, timer, mute, speedTrainer FROM preset WHERE id = ?
            """, [id]) { statement in row = Self.presetRow(statement) }
        return row
    }

    private static func presetRow(_ statement: OpaquePointer) -> PresetRow {
        PresetRow(id: text(statement, 0), name: text(statement, 1), createdAt: number(statement, 2),
                  updatedAt: number(statement, 3), sortIndex: number(statement, 4),
                  beatsPerBar: number(statement, 5), mode: text(statement, 6), tempo: number(statement, 7),
                  pattern: text(statement, 8), countIn: text(statement, 9), timer: text(statement, 10),
                  mute: text(statement, 11), speedTrainer: text(statement, 12))
    }

    private func setlistRow(_ id: String) throws -> SetlistRow? {
        var row: SetlistRow?
        try db.query("SELECT id, name, createdAt, updatedAt, sortIndex, pauseBetweenItemsSeconds FROM setlist WHERE id = ?",
                     [id]) { statement in row = Self.setlistRow(statement) }
        return row
    }

    private static func setlistRow(_ statement: OpaquePointer) -> SetlistRow {
        SetlistRow(id: text(statement, 0), name: text(statement, 1), createdAt: number(statement, 2),
                   updatedAt: number(statement, 3), sortIndex: number(statement, 4), pause: number(statement, 5))
    }

    private func itemsOf(_ setlistId: String) throws -> [SetlistItemRow] {
        var items: [SetlistItemRow] = []
        try db.query("SELECT id, setlistId, position, presetId FROM setlistItem WHERE setlistId = ? ORDER BY position",
                     [setlistId]) { statement in
            items.append(SetlistItemRow(id: text(statement, 0), setlistId: text(statement, 1),
                                        position: Int(number(statement, 2)), presetId: text(statement, 3)))
        }
        return items
    }

    private func itemsWith(_ presetId: String) throws -> [SetlistItemRow] {
        var items: [SetlistItemRow] = []
        try db.query("SELECT id, setlistId, position, presetId FROM setlistItem WHERE presetId = ? ORDER BY setlistId, position",
                     [presetId]) { statement in
            items.append(SetlistItemRow(id: text(statement, 0), setlistId: text(statement, 1),
                                        position: Int(number(statement, 2)), presetId: text(statement, 3)))
        }
        return items
    }

    private func read() -> Library {
        var presets: [Preset] = []
        var unreadable = 0
        var rows: [PresetRow] = []
        try? db.query("""
            SELECT id, name, createdAt, updatedAt, sortIndex, beatsPerBar, mode, tempo, pattern,
                   countIn, timer, mute, speedTrainer FROM preset ORDER BY sortIndex, name
            """) { rows.append(Self.presetRow($0)) }
        for row in rows {
            if let preset = Self.preset(from: row) {
                presets.append(preset)
            } else {
                unreadable += 1
            }
        }
        var bySetlist: [String: [String]] = [:]
        try? db.query("SELECT setlistId, presetId FROM setlistItem ORDER BY setlistId, position") { statement in
            bySetlist[text(statement, 0), default: []].append(text(statement, 1))
        }
        var setlists: [Setlist] = []
        var listRows: [SetlistRow] = []
        try? db.query("SELECT id, name, createdAt, updatedAt, sortIndex, pauseBetweenItemsSeconds FROM setlist ORDER BY sortIndex, name") {
            listRows.append(Self.setlistRow($0))
        }
        for row in listRows {
            setlists.append(Setlist(id: row.id, name: row.name, presetIds: bySetlist[row.id] ?? [],
                                    pauseBetweenItemsSeconds: Int(row.pause)))
        }
        return Library(presets: presets, setlists: setlists, unreadable: unreadable)
    }

    private static func preset(from row: PresetRow) -> Preset? {
        guard let pattern = Pattern.tryParse(row.pattern) else { return nil }
        func object(_ text: String) -> JSONObject? {
            guard let data = text.data(using: .utf8),
                  let parsed = try? JSONSerialization.jsonObject(with: data, options: []) else { return nil }
            return parsed as? JSONObject
        }
        guard let countIn = object(row.countIn), let timer = object(row.timer), let mute = object(row.mute),
              let trainer = object(row.speedTrainer) else { return nil }
        let reader = Reader(adjustments: nil)
        return Preset(
            id: row.id,
            name: row.name,
            mode: row.mode == Mode.standard.rawValue ? .standard : .advanced,
            tempo: Metronomy.clamp(row.tempo, Metronomy.tempoMin, Metronomy.tempoAbsoluteMax),
            pattern: pattern,
            countIn: reader.countIn(countIn),
            timer: reader.timer(timer),
            mute: reader.mute(mute),
            speedTrainer: reader.speedTrainer(trainer))
    }

    private static func json(_ object: JSONObject) -> String {
        guard let data = try? JSONSerialization.data(withJSONObject: object, options: [.sortedKeys]),
              let text = String(data: data, encoding: .utf8) else { return "{}" }
        return text
    }
}
