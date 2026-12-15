// The formats of numbers the app shows and reads (UI-SPEC.md §2.2, PREFERENCES.md).

import Foundation

public enum Format {
    /// The Italian name of a tempo: the first marking whose upper bound is above the BPM, so 120 is
    /// Allegro and 119 Moderato (TP-11).
    public static func tempoMarking(bpm: Int) -> String {
        let marks: [(limit: Int, name: String)] = [
            (20, "Larghissimo"), (40, "Grave"), (60, "Largo"), (66, "Larghetto"), (76, "Adagio"),
            (108, "Andante"), (120, "Moderato"), (156, "Allegro"), (176, "Vivace"), (200, "Presto"),
        ]
        for mark in marks where bpm < mark.limit { return mark.name }
        return "Prestissimo"
    }

    /// mm:ss, and h:mm:ss from one hour (PREFERENCES *Elapsed time*).
    public static func clock(_ seconds: Int) -> String {
        let value = max(0, seconds)
        let hours = value / 3600
        let minutes = (value % 3600) / 60
        let secs = value % 60
        if hours > 0 {
            return String(format: "%d:%02d:%02d", hours, minutes, secs)
        }
        return String(format: "%02d:%02d", minutes, secs)
    }

    /// m:ss, the minutes not padded: "0:05", "3:00".
    public static func short(_ seconds: Int) -> String {
        let value = max(0, seconds)
        return String(format: "%d:%02d", value / 60, value % 60)
    }

    /// mm:ss, as the fields show it.
    public static func field(_ seconds: Int) -> String { clock(seconds) }

    /// Reads "m:ss" or 1 to 4 digits as seconds; nil when it is not a time or is over `max`.
    public static func readTime(_ text: String, max: Int) -> Int? {
        let trimmed = text.trimmingCharacters(in: .whitespaces)
        if trimmed.isEmpty { return nil }
        if trimmed.contains(":") {
            let parts = trimmed.split(separator: ":", omittingEmptySubsequences: false)
            guard parts.count == 2, !parts[0].isEmpty, parts[1].count == 2,
                  let minutes = Int(parts[0]), let seconds = Int(parts[1]),
                  minutes >= 0, seconds >= 0, seconds <= 59 else { return nil }
            let total = minutes * 60 + seconds
            return total <= max ? total : nil
        }
        guard trimmed.count <= 4, let value = Int(trimmed), value >= 0, value <= max else { return nil }
        return value
    }

    /// A whole number in a range; nil when the text is not one or is out of it.
    public static func readInt(_ text: String, low: Int, high: Int) -> Int? {
        let trimmed = text.trimmingCharacters(in: .whitespaces)
        guard !trimmed.isEmpty, trimmed.allSatisfy({ $0.isNumber }), let value = Int(trimmed),
              value >= low, value <= high else { return nil }
        return value
    }

    /// "96 bpm, 4 beats per bar": the name the app makes up for a preset (UI-SPEC.md §2.2).
    public static func presetSummary(bpm: Int, beatsPerBar: Int) -> String {
        bpm.description + " bpm, " + beatsPerBar.description + " beats per bar"
    }
}
