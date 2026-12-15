// The .metronomy file (METRONOMY-FILE.md): export and import. The import treats the file as
// untrusted input (§7): a size cap before parsing, a staging model, validation, then one
// transaction; no path is ever made from its contents, and nothing is written when it fails.
// The Android MetronomyFile.kt and the web's src/worker/file.ts are the same code.

import Foundation

public enum MetronomyFileError: Error, Equatable, Sendable {
    case notMetronomy
    case tooBig
    case reference
    case limit
}

/// What a file holds once it is read and validated, before anything is written.
public struct StagedFile: Sendable {
    public let presets: [Preset]
    public let setlists: [Setlist]
    /// How many values were clamped or replaced (METRONOMY-FILE §6).
    public let adjusted: Int
    /// The file's formatVersion is higher than this app knows (§5).
    public let newer: Bool
}

public struct ImportCheck: Equatable, Sendable {
    public var presets: Int
    public var setlists: Int
    public var duplicatePresets: Int
    public var duplicateSetlists: Int
}

public struct ImportResult: Equatable, Sendable {
    public var presets: Int
    public var setlists: Int
    public var adjusted: Int
    public var renamed: Int
    public var newer: Bool
}

/// What the import writes, in one transaction: the presets, then the setlists.
public struct ImportPlan: Sendable {
    public let presets: [Preset]
    public let setlists: [Setlist]
    public let result: ImportResult
}

public enum MetronomyFile {
    public static let maxFileBytes = 5 * 1024 * 1024
    public static let maxPresets = 2000
    public static let maxItems = 500
    public static let formatVersion = 1
    public static let mimeType = "application/vnd.metronomy.beats+json"
    public static let fileExtension = "metronomy"
    private static let formatName = "metronomy.export"

    // MARK: Export

    public static func export(presets: [Preset], setlists: [Setlist], versionCode: Int, now: Date = Date()) -> String {
        let stamp = ISO8601DateFormatter().string(from: now)
        let root: JSONObject = [
            "format": formatName,
            "formatVersion": formatVersion,
            "exportedAt": stamp,
            "app": ["name": "Metronomy", "versionCode": versionCode] as JSONObject,
            "presets": presets.map { PresetCodec.write($0) },
            "setlists": setlists.map { setlist -> JSONObject in
                [
                    "id": setlist.id,
                    "name": setlist.name,
                    "pauseBetweenItemsSeconds": setlist.pauseBetweenItemsSeconds,
                    "items": setlist.presetIds.map { ["presetId": $0] as JSONObject },
                ]
            },
        ]
        guard let data = try? JSONSerialization.data(withJSONObject: root, options: [.prettyPrinted, .sortedKeys]),
              let text = String(data: data, encoding: .utf8) else { return "{}\n" }
        return text + "\n"
    }

    /// Exporting a setlist includes every preset it lists (§4).
    public static func chosen(library: [Preset], setlists: [Setlist],
                              presetIds: Set<String>, setlistIds: Set<String>) -> ([Preset], [Setlist]) {
        let lists = setlists.filter { setlistIds.contains($0.id) }
        var ids = presetIds
        for list in lists { ids.formUnion(list.presetIds) }
        return (library.filter { ids.contains($0.id) }, lists)
    }

    // MARK: Import

    /// Reads and validates a file's bytes. Nothing is written; the caller plans and writes.
    public static func stage(_ data: Data) throws -> StagedFile {
        guard data.count <= maxFileBytes else { throw MetronomyFileError.tooBig }
        guard String(data: data, encoding: .utf8) != nil else { throw MetronomyFileError.notMetronomy }
        guard let parsed = try? JSONSerialization.jsonObject(with: data, options: []),
              let root = JSON.object(parsed) else { throw MetronomyFileError.notMetronomy }
        guard JSON.string(root["format"]) == formatName else { throw MetronomyFileError.notMetronomy }
        guard let rawVersion = root["formatVersion"], !(rawVersion is NSNull), let version = JSON.int(rawVersion) else {
            throw MetronomyFileError.notMetronomy
        }
        let rawPresets = JSON.array(root["presets"]) ?? []
        let rawSetlists = JSON.array(root["setlists"]) ?? []
        guard rawPresets.count <= maxPresets else { throw MetronomyFileError.limit }

        let adjustments = Adjustments()
        var presets: [Preset] = []
        for raw in rawPresets {
            guard let object = JSON.object(raw) else { throw MetronomyFileError.notMetronomy }
            guard let rawId = JSON.string(object["id"]), Metronomy.isUuid(rawId) else {
                throw MetronomyFileError.notMetronomy
            }
            var json = object
            json["id"] = rawId.lowercased()
            if let rawName = JSON.string(object["name"]) {
                if rawName.trimmingCharacters(in: .whitespacesAndNewlines).count > Names.maxLength {
                    adjustments.note()
                }
                json["name"] = Names.clean(rawName)
            } else {
                json["name"] = ""
            }
            // A pattern the notation refuses rejects the whole file (METRONOMY-FILE §6.1).
            guard let preset = try? PresetCodec.read(json, adjustments: adjustments) else {
                throw MetronomyFileError.notMetronomy
            }
            presets.append(preset)
        }

        let known = Set(presets.map { $0.id })
        var setlists: [Setlist] = []
        for raw in rawSetlists {
            guard let object = JSON.object(raw) else { throw MetronomyFileError.notMetronomy }
            guard let rawId = JSON.string(object["id"]), Metronomy.isUuid(rawId) else {
                throw MetronomyFileError.notMetronomy
            }
            let items = JSON.array(object["items"]) ?? []
            guard items.count <= maxItems else { throw MetronomyFileError.limit }
            var presetIds: [String] = []
            for entry in items {
                guard let item = JSON.object(entry), let rawPresetId = JSON.string(item["presetId"]),
                      Metronomy.isUuid(rawPresetId) else { throw MetronomyFileError.notMetronomy }
                let lower = rawPresetId.lowercased()
                guard known.contains(lower) else { throw MetronomyFileError.reference }
                presetIds.append(lower)
            }
            var pause = 0
            if let rawPause = object["pauseBetweenItemsSeconds"], !(rawPause is NSNull),
               let value = JSON.double(rawPause) {
                pause = Int(value.rounded())
                if pause < 0 || pause > 3599 {
                    pause = Metronomy.clamp(pause, 0, 3599)
                    adjustments.note()
                }
            }
            let name = JSON.string(object["name"]).map { Names.clean($0) } ?? ""
            setlists.append(Setlist(id: rawId.lowercased(), name: name, presetIds: presetIds,
                                    pauseBetweenItemsSeconds: pause))
        }
        return StagedFile(presets: presets, setlists: setlists, adjusted: adjustments.count,
                          newer: version > formatVersion)
    }

    public static func check(_ staged: StagedFile, library: [Preset], setlists: [Setlist]) -> ImportCheck {
        let presetIds = Set(library.map { $0.id })
        let setlistIds = Set(setlists.map { $0.id })
        return ImportCheck(
            presets: staged.presets.count,
            setlists: staged.setlists.count,
            duplicatePresets: staged.presets.filter { presetIds.contains($0.id) }.count,
            duplicateSetlists: staged.setlists.filter { setlistIds.contains($0.id) }.count)
    }

    /// With Add copies, duplicates get fresh ids and the references are rewritten; with Merge, they
    /// replace what the library holds (§7 item 6). Taken names get " (2)" (ADR-0034).
    public static func plan(_ staged: StagedFile, library: [Preset], setlists: [Setlist], merge: Bool) -> ImportPlan {
        let presetIds = Set(library.map { $0.id })
        let setlistIds = Set(setlists.map { $0.id })
        var remap: [String: String] = [:]
        var renamed = 0

        var presetNames = library.map { (id: $0.id, name: $0.name) }
        var presets: [Preset] = []
        for var preset in staged.presets {
            var id = preset.id
            if presetIds.contains(id) && !merge {
                id = Metronomy.newId()
                remap[preset.id] = id
            }
            let others = presetNames.filter { !merge || $0.id != id }.map { $0.name }
            let bpm = Int((Double(preset.tempo) / Double(Metronomy.micro)).rounded())
            let name = Names.free(preset.name.isEmpty ? bpm.description + " bpm" : preset.name, taken: others)
            if name != preset.name { renamed += 1 }
            presetNames.append((id: id, name: name))
            preset.id = id
            preset.name = name
            presets.append(preset)
        }

        var setlistNames = setlists.map { (id: $0.id, name: $0.name) }
        var lists: [Setlist] = []
        for var setlist in staged.setlists {
            var id = setlist.id
            if setlistIds.contains(id) && !merge { id = Metronomy.newId() }
            let others = setlistNames.filter { !merge || $0.id != id }.map { $0.name }
            let name = Names.free(setlist.name.isEmpty ? "Setlist" : setlist.name, taken: others, fallback: "Setlist")
            if name != setlist.name { renamed += 1 }
            setlistNames.append((id: id, name: name))
            setlist.id = id
            setlist.name = name
            setlist.presetIds = setlist.presetIds.map { remap[$0] ?? $0 }
            lists.append(setlist)
        }

        let result = ImportResult(presets: presets.count, setlists: lists.count,
                                  adjusted: staged.adjusted, renamed: renamed, newer: staged.newer)
        return ImportPlan(presets: presets, setlists: lists, result: result)
    }
}
