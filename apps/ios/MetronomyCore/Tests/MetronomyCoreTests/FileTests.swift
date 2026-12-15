import XCTest
@testable import MetronomyCore

final class MetronomyFileTests: XCTestCase {

    func testExportAndStage() throws {
        let one = makePreset(name: "One", tempo: 120 * Metronomy.micro, pattern: "[a, b, b, b]")
        let two = makePreset(name: "Two", tempo: 96 * Metronomy.micro, pattern: "[[a,c,c], [b,c,c]]")
        let setlist = Setlist(name: "Friday", presetIds: [one.id, two.id], pauseBetweenItemsSeconds: 5)
        let text = MetronomyFile.export(presets: [one, two], setlists: [setlist], versionCode: 7)
        XCTAssertTrue(text.hasSuffix("\n"))
        let staged = try MetronomyFile.stage(Data(text.utf8))
        XCTAssertEqual(staged.presets.count, 2)
        XCTAssertEqual(staged.presets.map { $0.id }, [one.id, two.id])
        XCTAssertEqual(staged.presets[1].pattern.format(), "[[a,c,c], [b,c,c]]")
        XCTAssertEqual(staged.setlists.count, 1)
        XCTAssertEqual(staged.setlists[0].presetIds, [one.id, two.id])
        XCTAssertEqual(staged.setlists[0].pauseBetweenItemsSeconds, 5)
        XCTAssertEqual(staged.adjusted, 0)
        XCTAssertFalse(staged.newer)
    }

    func testStageRejects() {
        func expect(_ text: String, _ error: MetronomyFileError, file: StaticString = #filePath, line: UInt = #line) {
            XCTAssertThrowsError(try MetronomyFile.stage(Data(text.utf8)), file: file, line: line) { thrown in
                XCTAssertEqual(thrown as? MetronomyFileError, error, file: file, line: line)
            }
        }
        expect("{}", .notMetronomy)
        expect("not json", .notMetronomy)
        expect("{\"format\":\"metronomy.export\",\"formatVersion\":\"1\"}", .notMetronomy)
        expect("{\"format\":\"metronomy.export\",\"formatVersion\":1,\"presets\":[{\"id\":\"x\",\"pattern\":\"[a]\"}]}", .notMetronomy)
        let id = UUID().uuidString.lowercased()
        expect("{\"format\":\"metronomy.export\",\"formatVersion\":1,\"presets\":[{\"id\":\"\(id)\",\"pattern\":\"[aa]\"}]}",
               .notMetronomy)
        let other = UUID().uuidString.lowercased()
        expect("""
        {"format":"metronomy.export","formatVersion":1,"presets":[{"id":"\(id)","pattern":"[a]"}],
         "setlists":[{"id":"\(other)","items":[{"presetId":"\(UUID().uuidString.lowercased())"}]}]}
        """, .reference)
        // More presets than a file may hold.
        let presets = (0..<2001).map { _ in "{\"id\":\"\(UUID().uuidString.lowercased())\",\"pattern\":\"[a]\"}" }
        expect("{\"format\":\"metronomy.export\",\"formatVersion\":1,\"presets\":[" + presets.joined(separator: ",") + "]}",
               .limit)
        let big = Data(repeating: 0x41, count: MetronomyFile.maxFileBytes + 1)
        XCTAssertThrowsError(try MetronomyFile.stage(big)) { thrown in
            XCTAssertEqual(thrown as? MetronomyFileError, .tooBig)
        }
    }

    func testStageClampsAndCounts() throws {
        let id = UUID().uuidString.lowercased()
        let json = """
        {"format":"metronomy.export","formatVersion":3,
         "presets":[{"id":"\(id)","name":"X","mode":"Standard","tempo":9999999999,"pattern":"[a]",
                     "countIn":{"enabled":true,"unit":"Weeks","n":3}}],
         "setlists":[]}
        """
        let staged = try MetronomyFile.stage(Data(json.utf8))
        XCTAssertEqual(staged.presets[0].tempo, Metronomy.tempoAbsoluteMax)
        XCTAssertEqual(staged.presets[0].countIn.unit, .bars)
        XCTAssertEqual(staged.adjusted, 2)
        XCTAssertTrue(staged.newer, "a newer formatVersion is imported and reported")
    }

    func testChosenIncludesWhatSetlistsList() {
        let one = makePreset(name: "One")
        let two = makePreset(name: "Two")
        let three = makePreset(name: "Three")
        let setlist = Setlist(name: "Friday", presetIds: [one.id, two.id])
        let (presets, lists) = MetronomyFile.chosen(library: [one, two, three], setlists: [setlist],
                                                   presetIds: [three.id], setlistIds: [setlist.id])
        XCTAssertEqual(Set(presets.map { $0.id }), Set([one.id, two.id, three.id]))
        XCTAssertEqual(lists.count, 1)
    }

    func testPlanAddCopiesAndMerge() {
        let existing = makePreset(name: "One")
        let staged = StagedFile(presets: [makePreset(name: "One")], setlists: [], adjusted: 0, newer: false)
        var incoming = staged.presets[0]
        incoming.id = existing.id
        let stagedSame = StagedFile(presets: [incoming], setlists: [], adjusted: 0, newer: false)

        let add = MetronomyFile.plan(stagedSame, library: [existing], setlists: [], merge: false)
        XCTAssertNotEqual(add.presets[0].id, existing.id, "Add copies gives a fresh id")
        XCTAssertEqual(add.presets[0].name, "One (2)")
        XCTAssertEqual(add.result.renamed, 1)

        let merge = MetronomyFile.plan(stagedSame, library: [existing], setlists: [], merge: true)
        XCTAssertEqual(merge.presets[0].id, existing.id, "Merge overwrites by id")
        XCTAssertEqual(merge.presets[0].name, "One")
        XCTAssertEqual(merge.result.renamed, 0)
    }

    func testPlanRewritesReferences() {
        let existing = makePreset(name: "One")
        var incoming = makePreset(name: "One")
        incoming.id = existing.id
        let setlist = Setlist(name: "Friday", presetIds: [existing.id])
        let staged = StagedFile(presets: [incoming], setlists: [setlist], adjusted: 0, newer: false)
        let plan = MetronomyFile.plan(staged, library: [existing], setlists: [], merge: false)
        XCTAssertEqual(plan.setlists[0].presetIds, [plan.presets[0].id])
    }
}

final class LibraryTests: XCTestCase {

    private func makeRepository() throws -> LibraryRepository {
        let directory = makeTemporaryDirectory()
        return try LibraryRepository(path: directory.appendingPathComponent("metronomy.db").path)
    }

    func testPresetLifecycle() throws {
        let repo = try makeRepository()
        let one = makePreset(name: "One", tempo: 100 * Metronomy.micro)
        var library = repo.savePreset(one)
        XCTAssertEqual(library.presets.map { $0.id }, [one.id])
        XCTAssertEqual(library.unreadable, 0)

        var copy = one
        copy.id = Metronomy.newId()
        copy.name = "One (2)"
        library = repo.savePreset(copy, after: one.id)
        XCTAssertEqual(library.presets.map { $0.id }, [one.id, copy.id], "a copy sits right under the original")

        // An existing preset keeps its place.
        var changed = one
        changed.tempo = 110 * Metronomy.micro
        library = repo.savePreset(changed)
        XCTAssertEqual(library.presets.map { $0.id }, [one.id, copy.id])
        XCTAssertEqual(library.presets[0].tempo, 110 * Metronomy.micro)

        library = repo.deletePresets([copy.id]).0
        XCTAssertEqual(library.presets.map { $0.id }, [one.id])
    }

    func testDeleteInUseAndUndo() throws {
        let repo = try makeRepository()
        let one = makePreset(name: "One")
        let two = makePreset(name: "Two")
        _ = repo.savePreset(one)
        _ = repo.savePreset(two)
        let setlist = Setlist(name: "Friday", presetIds: [one.id, two.id])
        _ = repo.saveSetlist(setlist)

        let (afterDelete, undo) = repo.deletePresets([one.id])
        XCTAssertEqual(afterDelete.presets.map { $0.id }, [two.id])
        XCTAssertEqual(afterDelete.setlists.first?.presetIds, [two.id], "the item goes and the gap is closed")

        let restored = repo.restorePresets(undo)
        XCTAssertEqual(restored.presets.count, 2)
        XCTAssertEqual(restored.setlists.first?.presetIds, [one.id, two.id], "undo puts each item back at its place")
    }

    func testSetlistLifecycle() throws {
        let repo = try makeRepository()
        let one = makePreset(name: "One")
        _ = repo.savePreset(one)
        var setlist = Setlist(name: "Friday", presetIds: [one.id], pauseBetweenItemsSeconds: 0)
        var library = repo.saveSetlist(setlist)
        XCTAssertEqual(library.setlists.first?.presetIds, [one.id])

        library = repo.setPause(setlistId: setlist.id, seconds: 12)
        XCTAssertEqual(library.setlists.first?.pauseBetweenItemsSeconds, 12)

        let emptied = Setlist(id: setlist.id, name: "Friday", presetIds: [], pauseBetweenItemsSeconds: 12)
        library = repo.saveSetlist(emptied)
        XCTAssertEqual(library.setlists.first?.presetIds, [])

        let (afterDelete, undo) = repo.deleteSetlists([setlist.id])
        XCTAssertTrue(afterDelete.setlists.isEmpty)
        let restored = repo.restoreSetlists(undo)
        XCTAssertEqual(restored.setlists.count, 1)
        XCTAssertEqual(restored.setlists.first?.pauseBetweenItemsSeconds, 12)
    }

    func testWriteImport() throws {
        let repo = try makeRepository()
        let one = makePreset(name: "One")
        let two = makePreset(name: "Two")
        let setlist = Setlist(name: "Friday", presetIds: [one.id, two.id])
        let library = repo.writeImport(presets: [one, two], setlists: [setlist])
        XCTAssertEqual(library.presets.count, 2)
        XCTAssertEqual(library.setlists.first?.presetIds, [one.id, two.id])
    }
}
