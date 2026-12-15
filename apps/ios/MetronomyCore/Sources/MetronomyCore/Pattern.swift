// The pattern (DOMAIN.md §5): 1 to 16 beats, each 1 to 16 cells, each cell any of the three
// sounds, several at once, or none. The same type in both modes, and what the engine plays.

import Foundation

/// One click slot: the sounds it plays together, as bits. 0 is silence.
public typealias Cell = UInt8

public struct Pattern: Equatable, Sendable {
    public static let accent: Cell = 1
    public static let beat: Cell = 2
    public static let subdivision: Cell = 4
    public static let maxBeats = 16
    public static let maxCells = 16

    public var beats: [[Cell]]

    public init(beats: [[Cell]]) {
        self.beats = beats
    }

    // MARK: Shape

    public var beatsPerBar: Int { beats.count }

    /// The clicks of the first beat: what the main screen's Clicks/beat shows (DOMAIN.md §3).
    public var clicksPerBeat: Int { beats.first?.count ?? 1 }

    public var columns: Int { beats.reduce(0) { $0 + $1.count } }

    // MARK: The notation (DATA-FORMAT.md §2.1, PROPERTIES §4.1)

    /// The one form the app writes: lower case, a cell's letters in the order a, b, c, a comma and
    /// one space between beats, a comma and no space inside a sublist.
    public func format() -> String {
        let parts = beats.map { beat -> String in
            let cells = beat.map(Pattern.cellText)
            return cells.count == 1 ? cells[0] : "[" + cells.joined(separator: ",") + "]"
        }
        return "[" + parts.joined(separator: ", ") + "]"
    }

    private static func cellText(_ cell: Cell) -> String {
        if cell == 0 { return "s" }
        var text = ""
        if cell & accent != 0 { text += "a" }
        if cell & beat != 0 { text += "b" }
        if cell & subdivision != 0 { text += "c" }
        return text
    }

    public static func parse(_ text: String) throws -> Pattern {
        var index = text.startIndex
        let end = text.endIndex

        func skipSpaces() {
            while index < end {
                let character = text[index]
                if character == " " || character == "\t" || character == "\n" || character == "\r" {
                    index = text.index(after: index)
                } else {
                    break
                }
            }
        }

        func expect(_ character: Character) throws {
            skipSpaces()
            guard index < end, text[index] == character else {
                throw PatternError("expected " + String(character))
            }
            index = text.index(after: index)
        }

        func readCell() throws -> Cell {
            skipSpaces()
            var cell: Cell = 0
            var letters = 0
            var silence = false
            while index < end {
                let character = Character(text[index].lowercased())
                if character == "a" || character == "b" || character == "c" {
                    let bit: Cell = character == "a" ? accent : (character == "b" ? beat : subdivision)
                    if silence { throw PatternError("silence mixed with a sound") }
                    if cell & bit != 0 { throw PatternError("a sound twice in one click") }
                    cell |= bit
                    letters += 1
                    index = text.index(after: index)
                } else if character == "s" {
                    if letters > 0 { throw PatternError("silence mixed with a sound") }
                    silence = true
                    letters += 1
                    index = text.index(after: index)
                } else {
                    break
                }
            }
            guard letters > 0 else { throw PatternError("an empty click") }
            return silence ? 0 : cell
        }

        func readBeat() throws -> [Cell] {
            skipSpaces()
            var cells: [Cell] = []
            if index < end, text[index] == "[" {
                index = text.index(after: index)
                while true {
                    cells.append(try readCell())
                    if cells.count > maxCells { throw PatternError("more than 16 clicks in a beat") }
                    skipSpaces()
                    if index < end, text[index] == "," {
                        index = text.index(after: index)
                        skipSpaces()
                        if index < end, text[index] == "]" { break }  // a trailing comma is allowed
                        continue
                    }
                    break
                }
                try expect("]")
            } else {
                cells.append(try readCell())
            }
            return cells
        }

        try expect("[")
        var beats: [[Cell]] = []
        while true {
            beats.append(try readBeat())
            if beats.count > maxBeats { throw PatternError("more than 16 beats") }
            skipSpaces()
            if index < end, text[index] == "," {
                index = text.index(after: index)
                skipSpaces()
                if index < end, text[index] == "]" { break }
                continue
            }
            break
        }
        try expect("]")
        skipSpaces()
        guard index == end else { throw PatternError("text after the pattern") }
        guard !beats.isEmpty else { throw PatternError("no beats") }
        return Pattern(beats: beats)
    }

    public static func tryParse(_ text: String) -> Pattern? { try? parse(text) }

    /// Two equal patterns are the same string.
    public static func normalise(_ text: String) -> String? { tryParse(text)?.format() }

    // MARK: Standard beats

    public enum BeatState: Equatable, Sendable {
        case accent, normal, muted
    }

    /// A standard beat: the first click is the accent or the beat, the rest the subdivision; a muted
    /// beat is silent, subdivisions included (ME-5).
    public static func standardBeat(_ state: BeatState, clicks: Int) -> [Cell] {
        let count = max(1, clicks)
        switch state {
        case .muted: return Array(repeating: 0, count: count)
        case .accent: return [accent] + Array(repeating: subdivision, count: count - 1)
        case .normal: return [beat] + Array(repeating: subdivision, count: count - 1)
        }
    }

    /// A new pattern accents beat 1 and leaves the others normal (ME-5).
    public static func standard(beats: Int = 4, clicks: Int = 1, states: [BeatState]? = nil) -> Pattern {
        let count = Metronomy.clamp(beats, 1, maxBeats)
        var result: [[Cell]] = []
        for index in 0..<count {
            let state = states.flatMap { index < $0.count ? $0[index] : nil } ?? (index == 0 ? .accent : .normal)
            result.append(standardBeat(state, clicks: clicks))
        }
        return Pattern(beats: result)
    }

    public func beatState(at index: Int) -> BeatState {
        guard index >= 0, index < beats.count else { return .normal }
        let beat = beats[index]
        if beat.allSatisfy({ $0 == 0 }) { return .muted }
        if beat.first.map({ $0 & Pattern.accent != 0 }) == true { return .accent }
        return .normal
    }

    /// Tapping a light cycles accented → normal → muted → accented (ME-5). The beat keeps its
    /// number of clicks.
    public func cyclingBeat(at index: Int) -> Pattern {
        guard index >= 0, index < beats.count else { return self }
        let next: BeatState
        switch beatState(at: index) {
        case .accent: next = .normal
        case .normal: next = .muted
        case .muted: next = .accent
        }
        var copy = self
        copy.beats[index] = Pattern.standardBeat(next, clicks: beats[index].count)
        return copy
    }

    /// Changing beats per bar keeps the beats that remain; new beats come in normal (ME-5).
    public func settingBeats(_ count: Int) -> Pattern {
        let target = Metronomy.clamp(count, 1, Pattern.maxBeats)
        var result = Array(beats.prefix(target))
        let clicks = clicksPerBeat
        while result.count < target {
            result.append(Pattern.standardBeat(.normal, clicks: clicks))
        }
        return Pattern(beats: result)
    }

    /// The main control sets every beat to the same number of clicks (ADR-0019): in standard mode
    /// the beat is rebuilt from its state; in advanced mode the cells that still exist keep their
    /// sounds and the new ones play the subdivision.
    public func settingClicks(_ count: Int, mode: Mode) -> Pattern {
        let target = Metronomy.clamp(count, 1, Pattern.maxCells)
        var result: [[Cell]] = []
        for beat in beats {
            if mode == .standard {
                result.append(Pattern.standardBeat(beatState(at: result.count), clicks: target))
            } else {
                var cells = Array(beat.prefix(target))
                while cells.count < target { cells.append(Pattern.subdivision) }
                result.append(cells)
            }
        }
        return Pattern(beats: result)
    }

    public func togglingCell(beat: Int, cell: Int, sound: Sound) -> Pattern {
        guard beat >= 0, beat < beats.count, cell >= 0, cell < beats[beat].count else { return self }
        var copy = self
        copy.beats[beat][cell] ^= sound.bit
        return copy
    }

    /// Reset returns the pattern to its default: the standard pattern of the same size (UI-SPEC §2.2).
    public func reset() -> Pattern {
        Pattern.standard(beats: beatsPerBar, clicks: clicksPerBeat)
    }

    /// The column of a cell in the bar's line of cells, or -1.
    public func column(beat: Int, cell: Int) -> Int {
        guard beat >= 0, beat < beats.count else { return -1 }
        var column = 0
        for index in 0..<beat { column += beats[index].count }
        return column + min(max(cell, 0), beats[beat].count - 1)
    }

    // MARK: Polyrhythm (DOMAIN.md §5.3)

    /// The least common multiple; 0 when either number is 0.
    public static func lcm(_ a: Int, _ b: Int) -> Int {
        var x = abs(a), y = abs(b)
        while y != 0 { (x, y) = (y, x % y) }
        guard x != 0 else { return 0 }
        return abs(a) / x * abs(b)
    }

    /// The clicks per beat a polyrhythm needs: lcm(A, B[, C]) ÷ A, where A is the pulse.
    public static func polyClicks(a: Int, b: Int, c: Int?) -> Int {
        var common = lcm(a, b)
        if let c { common = lcm(common, c) }
        return common / a
    }

    public static func polyFits(a: Int, b: Int, c: Int?) -> Bool {
        guard a >= 1, a <= maxBeats, b >= 1, b <= maxBeats else { return false }
        if let c, c < 1 || c > maxBeats { return false }
        return polyClicks(a: a, b: b, c: c) <= maxCells
    }

    /// Writes the voices into the grid, each on its own sound: A on the accent row, B on the beat
    /// row, C on the subdivision row. Where voices coincide, the cell holds the sounds of all.
    public static func polyrhythm(a: Int, b: Int, c: Int?) throws -> Pattern {
        guard polyFits(a: a, b: b, c: c) else { throw PatternError("Does not fit the grid") }
        let clicks = polyClicks(a: a, b: b, c: c)
        let total = a * clicks
        var cells = [Cell](repeating: 0, count: total)
        func place(_ voice: Int, _ bit: Cell) {
            guard voice > 0 else { return }
            for i in 0..<voice {
                let index = i * total / voice
                if index < total { cells[index] |= bit }
            }
        }
        place(a, accent)
        place(b, beat)
        if let c { place(c, subdivision) }
        var beats: [[Cell]] = []
        for beat in 0..<a {
            beats.append(Array(cells[(beat * clicks)..<((beat + 1) * clicks)]))
        }
        return Pattern(beats: beats)
    }
}

public struct PatternError: Error, Equatable, Sendable, CustomStringConvertible {
    public let message: String
    public init(_ message: String) { self.message = message }
    public var description: String { message }
}
