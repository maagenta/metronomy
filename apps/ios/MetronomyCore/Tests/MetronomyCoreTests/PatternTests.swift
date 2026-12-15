import XCTest
@testable import MetronomyCore

final class PatternTests: XCTestCase {

    func testNotationRoundTrip() throws {
        let text = "[a, [b,c,c], b, b]"
        let pattern = try Pattern.parse(text)
        XCTAssertEqual(pattern.format(), text)
        XCTAssertEqual(pattern.beatsPerBar, 4)
        XCTAssertEqual(pattern.clicksPerBeat, 1)
        XCTAssertEqual(pattern.columns, 6)
        XCTAssertEqual(pattern.beats[1], [Pattern.beat, Pattern.subdivision, Pattern.subdivision])
    }

    func testCanonicalForm() {
        XCTAssertEqual(Pattern.normalise("[A,[B,C],B]"), "[a, [b,c], b]")
        XCTAssertEqual(Pattern.normalise("  [ a , b ]  "), "[a, b]")
        XCTAssertEqual(Pattern.normalise("[s, a]"), "[s, a]")
        XCTAssertNil(Pattern.normalise("[aa]"))
        XCTAssertNil(Pattern.normalise("[as]"))
        XCTAssertNil(Pattern.normalise("a, b"))
        XCTAssertNil(Pattern.normalise("[]"))
        XCTAssertNil(Pattern.normalise("[a] x"))
        XCTAssertEqual(Pattern.normalise("[[a,]]"), "[a]", "a trailing comma is allowed, and a one-cell beat is written bare")
    }

    func testLimits() {
        let seventeen = "[" + Array(repeating: "b", count: 17).joined(separator: ", ") + "]"
        XCTAssertNil(Pattern.normalise(seventeen))
        let seventeenCells = "[[" + Array(repeating: "c", count: 17).joined(separator: ",") + "]]"
        XCTAssertNil(Pattern.normalise(seventeenCells))
        let sixteen = "[" + Array(repeating: "b", count: 16).joined(separator: ", ") + "]"
        XCTAssertNotNil(Pattern.normalise(sixteen))
    }

    func testStandardBeats() {
        let pattern = Pattern.standard(beats: 4, clicks: 2)
        XCTAssertEqual(pattern.format(), "[[a,c], [b,c], [b,c], [b,c]]")
        XCTAssertEqual(pattern.beatState(at: 0), .accent)
        XCTAssertEqual(pattern.beatState(at: 1), .normal)
        let muted = pattern.cyclingBeat(at: 1)
        XCTAssertEqual(muted.beatState(at: 1), .muted)
        XCTAssertEqual(muted.beats[1], [0, 0], "a muted beat keeps its clicks and is silent")
        XCTAssertEqual(muted.cyclingBeat(at: 1).beatState(at: 1), .accent)
        XCTAssertEqual(pattern.cyclingBeat(at: 9), pattern, "out of range changes nothing")
    }

    func testSettingBeatsAndClicks() {
        let pattern = Pattern.standard(beats: 4, clicks: 1)
        XCTAssertEqual(pattern.settingBeats(2).format(), "[a, b]")
        XCTAssertEqual(pattern.settingBeats(6).beatsPerBar, 6)
        XCTAssertEqual(pattern.settingBeats(6).beatState(at: 5), .normal)
        XCTAssertEqual(pattern.settingClicks(3, mode: .standard).format(),
                       "[[a,c,c], [b,c,c], [b,c,c], [b,c,c]]")
        let advanced = Pattern.tryParse("[[a,c], [b,c], [b,c], [b,c]]")!
        XCTAssertEqual(advanced.settingClicks(3, mode: .advanced).format(),
                       "[[a,c,c], [b,c,c], [b,c,c], [b,c,c]]")
        XCTAssertEqual(advanced.settingClicks(1, mode: .advanced).format(), "[a, b, b, b]")
    }

    func testTogglingCell() {
        let pattern = Pattern.standard(beats: 1, clicks: 2)
        let toggled = pattern.togglingCell(beat: 0, cell: 1, sound: .accent)
        XCTAssertEqual(toggled.format(), "[[a,ac]]")
        XCTAssertEqual(toggled.togglingCell(beat: 0, cell: 1, sound: .accent), pattern)
        XCTAssertEqual(pattern.togglingCell(beat: 5, cell: 0, sound: .accent), pattern)
    }

    func testReset() {
        let pattern = Pattern.tryParse("[[a,c,c], [s], [b,c]]")!
        XCTAssertEqual(pattern.reset().format(), "[[a,c,c], [b,c,c], [b,c,c]]",
                       "the standard pattern of the same beats and clicks")
    }

    func testColumn() {
        let pattern = Pattern.tryParse("[[a,c], [b,c,c], b]")!
        XCTAssertEqual(pattern.column(beat: 0, cell: 1), 1)
        XCTAssertEqual(pattern.column(beat: 1, cell: 2), 4)
        XCTAssertEqual(pattern.column(beat: 2, cell: 0), 5)
        XCTAssertEqual(pattern.column(beat: 7, cell: 0), -1)
    }

    func testPolyrhythm() throws {
        let pattern = try Pattern.polyrhythm(a: 3, b: 2, c: nil)
        XCTAssertEqual(pattern.beatsPerBar, 3)
        XCTAssertEqual(pattern.clicksPerBeat, 2)
        XCTAssertEqual(pattern.columns, 6)
        XCTAssertEqual(pattern.beats[0][0], Pattern.accent | Pattern.beat)
        XCTAssertEqual(pattern.beats[0][1], 0)
        XCTAssertEqual(pattern.beats[1][0], Pattern.accent)
        XCTAssertEqual(pattern.beats[1][1], Pattern.beat)
        XCTAssertEqual(pattern.beats[2][0], Pattern.accent)
        XCTAssertEqual(pattern.beats[2][1], 0)
        XCTAssertEqual(Pattern.polyClicks(a: 3, b: 2, c: nil), 2)
        XCTAssertTrue(Pattern.polyFits(a: 3, b: 2, c: nil))
        XCTAssertFalse(Pattern.polyFits(a: 3, b: 4, c: 5))
        XCTAssertThrowsError(try Pattern.polyrhythm(a: 3, b: 4, c: 5))
    }
}
