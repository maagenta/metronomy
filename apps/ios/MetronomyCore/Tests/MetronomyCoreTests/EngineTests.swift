import XCTest
@testable import MetronomyCore

final class VisualTests: XCTestCase {

    private let pattern = Pattern.standard(beats: 4, clicks: 1)
    private let ticks = Metronomy.ticksPerBeat

    func testPlaying() {
        let position = makePosition(tick: 5 * ticks, bar: 1, beat: 1, cell: 0, cellTick: 5 * ticks,
                                    playedFrames: 96_000, runPlayedFrames: 96_000)
        let visual = VisualRender.compute(pos: position, rate: 48_000, pattern: pattern, live: false,
                                          barCounterResetBars: 0, timer: TimerSpec())
        XCTAssertTrue(visual.active)
        XCTAssertNil(visual.countIn)
        XCTAssertEqual(visual.bar, 2)
        XCTAssertEqual(visual.beatNo, 2)
        XCTAssertEqual(visual.beat, 1)
        XCTAssertEqual(visual.column, 1)
        XCTAssertEqual(visual.elapsed, 2)
        XCTAssertEqual(visual.runElapsed, 2)
        XCTAssertEqual(visual.ball, 1, accuracy: 0.0001, "the ball is at the right end on an odd beat's start")
        XCTAssertNil(visual.timerLeftBars)
    }

    func testCountIn() {
        let position = makePosition(tick: -2 * ticks, bar: -1, beat: 2, countInBar: 4)
        let visual = VisualRender.compute(pos: position, rate: 48_000, pattern: pattern, live: false,
                                          barCounterResetBars: 0, timer: TimerSpec())
        XCTAssertEqual(visual.countIn, "1.2")
        XCTAssertEqual(visual.bar, 1)
        XCTAssertEqual(visual.beatNo, 1)
        XCTAssertEqual(visual.column, -1)
    }

    func testTimerLeft() {
        let position = makePosition(tick: 2 * ticks, bar: 2, beat: 0, playedFrames: 96_000)
        let bars = VisualRender.compute(pos: position, rate: 48_000, pattern: pattern, live: false,
                                        barCounterResetBars: 0, timer: TimerSpec(enabled: true, unit: .bars, bars: 16))
        XCTAssertEqual(bars.timerLeftBars, 14)
        let seconds = VisualRender.compute(pos: position, rate: 48_000, pattern: pattern, live: false,
                                           barCounterResetBars: 0,
                                           timer: TimerSpec(enabled: true, unit: .time, bars: 16, seconds: 10))
        XCTAssertEqual(seconds.timerLeftSeconds, 8)
        let live = VisualRender.compute(pos: position, rate: 48_000, pattern: pattern, live: true,
                                        barCounterResetBars: 0, timer: TimerSpec(enabled: true, unit: .bars, bars: 16))
        XCTAssertNil(live.timerLeftBars, "live mode has no Stop after")
    }

    func testBarCounterReset() {
        let position = makePosition(tick: 21 * ticks, bar: 5, beat: 0)
        let visual = VisualRender.compute(pos: position, rate: 48_000, pattern: pattern, live: false,
                                          barCounterResetBars: 4, timer: TimerSpec())
        XCTAssertEqual(visual.bar, 2)
        let live = VisualRender.compute(pos: position, rate: 48_000, pattern: pattern, live: true,
                                        barCounterResetBars: 4, timer: TimerSpec())
        XCTAssertEqual(live.bar, 6, "the reset never applies in live mode")
    }

    func testOneBeatPulsesAndEnded() {
        let single = Pattern.standard(beats: 1, clicks: 1)
        let firstHalf = makePosition(tick: ticks / 4, bar: 0, beat: 0, beatTick: 0)
        let secondHalf = makePosition(tick: ticks / 2 + 1, bar: 0, beat: 0, beatTick: 0)
        XCTAssertEqual(VisualRender.compute(pos: firstHalf, rate: 48_000, pattern: single, live: false,
                                            barCounterResetBars: 0, timer: TimerSpec()).beat, 0)
        XCTAssertEqual(VisualRender.compute(pos: secondHalf, rate: 48_000, pattern: single, live: false,
                                            barCounterResetBars: 0, timer: TimerSpec()).beat, -1)
        let ended = makePosition(state: Position.ended, tick: 8 * ticks, bar: 1, beat: 3)
        let visual = VisualRender.compute(pos: ended, rate: 48_000, pattern: pattern, live: false,
                                          barCounterResetBars: 0, timer: TimerSpec())
        XCTAssertEqual(visual.beat, -1)
        XCTAssertEqual(visual.column, -1)
    }

    func testNoPosition() {
        let visual = VisualRender.compute(pos: nil, rate: 48_000, pattern: pattern, live: false,
                                          barCounterResetBars: 0, timer: TimerSpec())
        XCTAssertTrue(visual.active)
        XCTAssertEqual(visual.beat, -1)
    }
}

@MainActor
final class ControllerTests: XCTestCase {

    private func makeApp() throws -> (AppController, FakeEngine, FakePlatform, URL) {
        let directory = makeTemporaryDirectory()
        let engine = FakeEngine()
        let platform = FakePlatform()
        let app = try AppController(engine: engine, platform: platform,
                                    libraryPath: directory.appendingPathComponent("metronomy.db").path,
                                    supportDirectory: directory.appendingPathComponent("support"))
        return (app, engine, platform, directory)
    }

    func testBoot() async throws {
        let (app, engine, _, _) = try makeApp()
        app.boot()
        XCTAssertTrue(app.s.ready)
        XCTAssertEqual(app.s.ui.tab, .metronome)
        XCTAssertEqual(app.s.ui.onboarding, 0)
        XCTAssertEqual(engine.tempo, 120 * Metronomy.micro)
        XCTAssertEqual(engine.pattern, "[a, b, b, b]")
        XCTAssertEqual(engine.sound?.beat.sound, "metronome.woodblock")
        try await Task.sleep(nanoseconds: 30_000_000)
        XCTAssertTrue(app.s.soundReady)
    }

    func testTempoAndTap() async throws {
        let (app, engine, platform, _) = try makeApp()
        app.boot()
        app.setTempo(90)
        XCTAssertEqual(app.s.state.tempo, 90 * Metronomy.micro)
        XCTAssertEqual(engine.tempo, 90 * Metronomy.micro)
        app.nudge(5)
        XCTAssertEqual(app.shownBpm(), 95)
        XCTAssertEqual(engine.tempo, 95 * Metronomy.micro, "a nudge moves the shown tempo, not the base")

        // Tap tempo: two taps half a second apart make 120, and the first tempo starts the run.
        platform.nowMillis = 10_000
        app.tap()
        XCTAssertEqual(app.s.transport, .idle)
        platform.nowMillis = 10_500
        app.tap()
        XCTAssertEqual(app.shownBpm(), 120)
        XCTAssertEqual(app.s.transport, .playing)
        try await Task.sleep(nanoseconds: 30_000_000)
        app.stop()
        XCTAssertEqual(app.s.transport, .idle)
    }

    func testTransport() async throws {
        let (app, engine, platform, _) = try makeApp()
        app.boot()
        app.play()
        XCTAssertEqual(app.s.transport, .playing)
        XCTAssertEqual(platform.playbackBegins, 1)
        try await Task.sleep(nanoseconds: 40_000_000)
        XCTAssertTrue(engine.isRunning)

        app.pauseResume()
        XCTAssertEqual(app.s.transport, .paused)
        XCTAssertEqual(engine.pauseCount, 1)
        app.pauseResume()
        XCTAssertEqual(app.s.transport, .playing)
        XCTAssertEqual(engine.resumeCount, 1)

        // An interruption pauses; Stop ends.
        platform.onInterrupted?()
        XCTAssertEqual(app.s.transport, .paused)
        app.stop()
        XCTAssertEqual(app.s.transport, .idle)
        XCTAssertEqual(engine.stopCount, 1)
        XCTAssertEqual(platform.playbackEnds, 1)
    }

    /// Stop tapped while Play's output was still opening: nothing may click under a stopped screen.
    func testStopBeforePlayOpened() async throws {
        let (app, engine, _, _) = try makeApp()
        app.boot()
        app.play()
        app.stop()
        try await Task.sleep(nanoseconds: 40_000_000)
        XCTAssertEqual(app.s.transport, .idle)
        XCTAssertFalse(engine.isRunning, "the run that opened after Stop was not stopped")

        // And Stop then Play again: the second run plays.
        app.play()
        app.stop()
        app.play()
        try await Task.sleep(nanoseconds: 40_000_000)
        XCTAssertEqual(app.s.transport, .playing)
        XCTAssertTrue(engine.isRunning)
        app.stop()
    }

    func testAudioError() async throws {
        let (app, engine, _, _) = try makeApp()
        app.boot()
        engine.playResult = false
        app.play()
        try await Task.sleep(nanoseconds: 40_000_000)
        XCTAssertTrue(app.s.audioError)
        XCTAssertEqual(app.s.transport, .idle)
    }

    func testTrainer() async throws {
        let (app, engine, _, _) = try makeApp()
        app.boot()
        app.setSpeedTrainer(SpeedTrainerSpec(enabled: true, stepBpm: 5,
                                             trigger: StepTrigger(unit: .bars, bars: 2), shape: .up))
        app.play()
        try await Task.sleep(nanoseconds: 60_000_000)
        XCTAssertEqual(engine.pendingTempoAt?.micro, 125 * Metronomy.micro)
        XCTAssertEqual(engine.pendingTempoAt?.beat, 8, "two bars of four beats on")

        engine.newestPosition = makePosition(tick: 8 * Metronomy.ticksPerBeat, bar: 1, beat: 3,
                                             microBpm: 125 * Metronomy.micro)
        try await Task.sleep(nanoseconds: 60_000_000)
        XCTAssertEqual(app.s.state.tempo, 125 * Metronomy.micro)
        XCTAssertEqual(engine.pendingTempoAt?.micro, 130 * Metronomy.micro)
        XCTAssertEqual(engine.pendingTempoAt?.beat, 16)
        app.stop()
        XCTAssertEqual(engine.cancelTempoAtCount, 1)
    }

    func testPatternAndReset() throws {
        let (app, engine, _, _) = try makeApp()
        app.boot()
        app.setBeats(3)
        XCTAssertEqual(engine.pattern, "[a, b, b]")
        app.cycleBeat(1)
        XCTAssertEqual(engine.pattern, "[a, s, b]")
        app.reset()
        XCTAssertEqual(engine.pattern, "[a, b, b]")
        app.s.ui.snack?.onAction?()
        XCTAssertEqual(engine.pattern, "[a, s, b]", "undo brings the pattern back")
        app.setTab(.pattern)
        XCTAssertEqual(app.s.state.mode, .advanced)
        XCTAssertEqual(engine.pattern, "[a, s, b]")
    }

    func testPresetsAndLibrary() throws {
        let (app, engine, _, _) = try makeApp()
        app.boot()
        app.setTempo(96)
        app.savePreset(name: "Funk")
        XCTAssertEqual(app.s.library.presets.count, 1)
        let saved = app.s.library.presets[0]
        XCTAssertEqual(saved.name, "Funk")
        XCTAssertEqual(saved.tempo, 96 * Metronomy.micro)
        XCTAssertEqual(app.s.state.loadedPresetId, saved.id)

        app.savePreset(name: "Rock")
        XCTAssertEqual(app.s.library.presets.count, 2)
        app.savePreset(name: "Rock")
        XCTAssertEqual(app.s.library.presets.count, 2, "the loaded preset's name replaces it")

        app.setTempo(60)
        app.loadPreset(id: saved.id)
        XCTAssertEqual(app.s.state.tempo, 96 * Metronomy.micro)
        XCTAssertEqual(engine.tempo, 96 * Metronomy.micro)

        app.copyPreset(id: saved.id)
        XCTAssertEqual(app.s.library.presets.map { $0.name }, ["Funk", "Funk (2)", "Rock"])

        app.deletePresets([saved.id])
        XCTAssertEqual(app.s.library.presets.count, 2)
        app.s.ui.snack?.onAction?()
        XCTAssertEqual(app.s.library.presets.count, 3, "undo brings the preset back")
        XCTAssertTrue(app.nameTaken("funk", exceptId: nil))
        XCTAssertFalse(app.nameTaken("funk", exceptId: saved.id))
    }

    func testDeleteInUseAsksFirst() throws {
        let (app, _, _, _) = try makeApp()
        app.boot()
        let one = makePreset(name: "One")
        app.savePresetNow(one)
        app.saveSetlist(Setlist(name: "Friday", presetIds: [one.id]))
        app.deletePresets([one.id])
        if case .deleteInSetlists(let ids, let names)? = app.s.ui.dialog {
            XCTAssertEqual(ids, [one.id])
            XCTAssertEqual(names, ["Friday"])
        } else {
            XCTFail("the dialog names the setlists that use the preset")
        }
        XCTAssertEqual(app.s.library.presets.count, 1, "nothing is deleted before the user confirms")
        app.deletePresets([one.id], confirmed: true)
        XCTAssertTrue(app.s.library.presets.isEmpty)
        XCTAssertTrue(app.s.library.setlists.first?.presetIds.isEmpty ?? false)
    }

    func testImport() throws {
        let (app, _, _, _) = try makeApp()
        app.boot()
        let preset = makePreset(name: "Imported", tempo: 100 * Metronomy.micro)
        let text = MetronomyFile.export(presets: [preset], setlists: [], versionCode: 1)
        let data = Data(text.utf8)
        app.importFile(name: "a.metronomy", data: data)
        XCTAssertEqual(app.s.library.presets.count, 1)
        XCTAssertEqual(app.s.library.presets[0].name, "Imported")
        if case .importResult(let presets, _, _, _, _)? = app.s.ui.dialog {
            XCTAssertEqual(presets, 1)
        } else {
            XCTFail("the result of the import is shown")
        }

        app.importFile(name: "a.metronomy", data: data)
        if case .importDuplicates(_, _, let presets, _)? = app.s.ui.dialog {
            XCTAssertEqual(presets, 1)
        } else {
            XCTFail("a second import of the same file asks what to do")
        }
        app.runImport(data: data, merge: false)
        XCTAssertEqual(app.s.library.presets.count, 2)
        XCTAssertEqual(app.s.library.presets[1].name, "Imported (2)")

        app.importFile(name: "b.metronomy", data: Data("{}".utf8))
        XCTAssertEqual(app.s.ui.importError?.fileName, "b.metronomy")
    }

    func testLive() throws {
        let (app, engine, _, _) = try makeApp()
        app.boot()
        let one = makePreset(name: "A", tempo: 100 * Metronomy.micro)
        let two = makePreset(name: "B", tempo: 140 * Metronomy.micro)
        app.savePresetNow(one)
        app.savePresetNow(two)
        let setlist = Setlist(name: "Friday", presetIds: [one.id, two.id])
        app.saveSetlist(setlist)

        app.live.open(setlistId: setlist.id)
        XCTAssertTrue(app.isLive)
        XCTAssertEqual(app.live.presets().count, 2)
        XCTAssertEqual(app.live.current()?.name, "A")
        XCTAssertEqual(engine.startedPresets.last?.1, .now)
        XCTAssertEqual(engine.startedPresets.last?.0.tempo, 100 * Metronomy.micro)

        app.live.next()
        XCTAssertEqual(app.live.current()?.name, "B")
        XCTAssertEqual(engine.startedPresets.last?.0.tempo, 140 * Metronomy.micro)

        app.live.close()
        XCTAssertFalse(app.isLive)
        XCTAssertTrue(app.s.ui.stack.isEmpty)
    }

    func testStatePersists() async throws {
        let directory = makeTemporaryDirectory()
        let path = directory.appendingPathComponent("metronomy.db").path
        let support = directory.appendingPathComponent("support")
        let first = try AppController(engine: FakeEngine(), platform: FakePlatform(),
                                      libraryPath: path, supportDirectory: support)
        first.boot()
        first.setTempo(90)
        first.setPrefs { $0.accentColor = .blue }
        try await Task.sleep(nanoseconds: 500_000_000)

        let second = try AppController(engine: FakeEngine(), platform: FakePlatform(),
                                       libraryPath: path, supportDirectory: support)
        second.boot()
        XCTAssertEqual(second.s.state.tempo, 90 * Metronomy.micro)
        XCTAssertEqual(second.s.prefs.accentColor, .blue)
    }
}
