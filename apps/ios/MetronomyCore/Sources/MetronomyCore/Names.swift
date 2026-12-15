// Names and ids (ADR-0034, METRONOMY-FILE.md §6.2).

import Foundation

public enum Names {
    public static let maxLength = 120

    public static func clean(_ name: String) -> String {
        String(name.trimmingCharacters(in: .whitespacesAndNewlines).prefix(maxLength))
    }

    /// Trimmed and compared without regard to case.
    public static func same(_ a: String, _ b: String) -> Bool {
        clean(a).lowercased() == clean(b).lowercased()
    }

    /// The name, or the first free "stem (n)" from n = 2 up when it is taken.
    public static func free(_ name: String, taken: [String], fallback: String = "Preset") -> String {
        let base = clean(name).isEmpty ? fallback : clean(name)
        func isFree(_ candidate: String) -> Bool {
            !taken.contains { same($0, candidate) }
        }
        if isFree(base) { return base }
        // "Funk (2)" with "Funk (2)" taken becomes "Funk (3)", not "Funk (2) (2)".
        var stem = base
        if let range = base.range(of: " \\([0-9]+\\)$", options: .regularExpression) {
            stem = String(base[base.startIndex..<range.lowerBound])
        }
        var n = 2
        while true {
            let candidate = stem + " (" + n.description + ")"
            if isFree(candidate) { return candidate }
            n += 1
        }
    }

    /// Whether a name is taken by another object of the same kind.
    public static func isTaken(_ name: String, among taken: [String]) -> Bool {
        taken.contains { same($0, name) }
    }
}
