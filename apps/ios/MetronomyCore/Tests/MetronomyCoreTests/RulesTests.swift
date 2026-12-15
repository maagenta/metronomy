import XCTest
@testable import MetronomyCore

final class RulesTests: XCTestCase {

    // MARK: Tap tempo (TP-6, TP-7)

    func testTapTempo() {
        var tap = TapTempo()
        XCTAssertNil(tap.tap(at: 0, maxBpm: 300))
        let first = tap.tap(at: 500, maxBpm: 300)
        XCTAssertEqual(first?.bpm, 120)
        XCTAssertEqual(first?.first, true)
        let second = tap.tap(at: 1000, maxBpm: 300)
        XCTAssertEqual(second?.bpm, 120)
        XCTAssertEqual(second?.first, false)
        // An interval 25 % away from the average is set aside.
        XCTAssertNil(tap.tap(at: 2000, maxBpm: 300))
        // The next agrees with the one set aside: the count starts over from those two.
        let restart = tap.tap(at: 3000, maxBpm: 300)
        XCTAssertEqual(restart?.bpm, 60)
        XCTAssertEqual(restart?.first, false)
        // A tap more than 2 s after the last one starts over.
        XCTAssertNil(tap.tap(at: 6000, maxBpm: 300))
        XCTAssertEqual(tap.tap(at: 6001, maxBpm: 300)?.first, true, "the next tap is the first of a new count")
    }

    func testTapTempoClampsToMaximum() {
        var tap = TapTempo()
        _ = tap.tap(at: 0, maxBpm: 300)
        XCTAssertEqual(tap.tap(at: 100, maxBpm: 300)?.bpm, 300)
    }

    // MARK: Formats

    func testTempoMarkings() {
        XCTAssertEqual(Format.tempoMarking(bpm: 19), "Larghissimo")
        XCTAssertEqual(Format.tempoMarking(bpm: 20), "Grave")
        XCTAssertEqual(Format.tempoMarking(bpm: 119), "Moderato")
        XCTAssertEqual(Format.tempoMarking(bpm: 120), "Allegro")
        XCTAssertEqual(Format.tempoMarking(bpm: 199), "Presto")
        XCTAssertEqual(Format.tempoMarking(bpm: 200), "Prestissimo")
    }

    func testTimes() {
        XCTAssertEqual(Format.clock(65), "01:05")
        XCTAssertEqual(Format.clock(3665), "1:01:05")
        XCTAssertEqual(Format.short(5), "0:05")
        XCTAssertEqual(Format.short(180), "3:00")
        XCTAssertEqual(Format.readTime("1:30", max: 5999), 90)
        XCTAssertEqual(Format.readTime("90", max: 5999), 90)
        XCTAssertNil(Format.readTime("1:60", max: 5999))
        XCTAssertNil(Format.readTime("6000", max: 5999))
        XCTAssertNil(Format.readTime("", max: 5999))
    }

    // MARK: Names (ADR-0034)

    func testFreeNames() {
        XCTAssertEqual(Names.free("Funk", taken: []), "Funk")
        XCTAssertEqual(Names.free("Funk", taken: ["funk"]), "Funk (2)")
        XCTAssertEqual(Names.free("Funk (2)", taken: ["Funk (2)"]), "Funk (3)")
        XCTAssertEqual(Names.free("  ", taken: []), "Preset")
        XCTAssertTrue(Names.same(" A ", "a"))
        XCTAssertTrue(Names.isTaken("a", among: ["A"]))
    }

    // MARK: Presets and the current state (DATA-FORMAT §2.4)

    func testPresetDefaults() throws {
        let preset = try PresetCodec.read(["pattern": "[a, b, b, b]"])
        XCTAssertEqual(preset.tempo, Metronomy.tempoDefault)
        XCTAssertEqual(preset.mode, .advanced, "an unknown or missing mode shows any pattern")
        XCTAssertFalse(preset.countIn.enabled)
        XCTAssertFalse(preset.mute.enabled)
    }

    func testPresetClampingIsCounted() throws {
        let adjustments = Adjustments()
        let json: JSONObject = [
            "pattern": "[a]",
            "tempo": 9_000_000_000,
            "countIn": ["enabled": true, "unit": "Weeks", "n": 3],
        ]
        let preset = try PresetCodec.read(json, adjustments: adjustments)
        XCTAssertEqual(preset.tempo, Metronomy.tempoAbsoluteMax)
        XCTAssertEqual(preset.countIn.unit, .bars)
        XCTAssertEqual(adjustments.count, 2)
    }

    func testPresetRejectsABrokenPattern() {
        XCTAssertThrowsError(try PresetCodec.read(["pattern": "[aa]"]))
        XCTAssertThrowsError(try PresetCodec.read(["tempo": 120]))
    }

    func testPresetRoundTrip() throws {
        let preset = Preset(id: Metronomy.newId(), name: "Gigue", mode: .advanced,
                            tempo: 72_000_000, pattern: try Pattern.parse("[[a,c,c], [b,c,c]]"),
                            countIn: CountIn(enabled: true, unit: .beats, n: 2),
                            timer: TimerSpec(enabled: true, unit: .time, bars: 8, seconds: 90),
                            mute: MuteSpec(enabled: true, regularBars: RegularMute(enabled: true, playBars: 3, muteBars: 1),
                                           randomBars: RandomMute(enabled: true, percent: 25, increaseOverSeconds: 60)),
                            speedTrainer: SpeedTrainerSpec(enabled: true, maximumTempoOn: true, maximumBpm: 140,
                                                           stepBpm: 5, trigger: StepTrigger(unit: .seconds, bars: 4, seconds: 30),
                                                           shape: .upThenDown))
        let back = try PresetCodec.read(PresetCodec.write(preset))
        XCTAssertEqual(back, preset)
    }

    func testStateRoundTrip() {
        var state = CurrentState()
        state.mode = .advanced
        state.standard = Pattern.standard(beats: 3, clicks: 2)
        state.advanced = Pattern.tryParse("[[a,c],[b,c],[b,c]]")
        state.tempo = 96_000_000
        state.tempoPercent = 85
        state.muted = true
        state.mixer = MixerSettings(accent: 80, beat: 100, subdivision: 120)
        state.loadedPresetId = Metronomy.newId()
        let back = StateCodec.read(StateCodec.write(state))
        XCTAssertEqual(back, state)
        XCTAssertEqual(back.shownBpm, 82)
    }

    // MARK: Preferences (DATA-FORMAT §3)

    func testPrefsRoundTrip() {
        var prefs = Prefs()
        prefs.soundSet = "custom"
        prefs.customAccentSound = "drums.808_kick_2"
        prefs.customAccentHz = 300
        prefs.pan = .left
        prefs.audioBufferProfile = .minimum
        prefs.accentColor = .blue
        prefs.tempoPercentValues = [60, 70, 90, 110]
        prefs.mySounds = [MySound(id: Metronomy.newId(), name: "Kick", lengthMs: 320, baseHz: 51.78)]
        let set = MySet(name: "Mine", accent: RoleSound(sound: "metronome.knock", hz: 880, lengthMs: 0),
                        beat: RoleSound(sound: "metronome.knock", hz: 660, lengthMs: 40),
                        subdivision: RoleSound(sound: "metronome.knock", hz: 440, lengthMs: 0))
        prefs.mySets = [set]
        prefs.soundSet = "set." + set.id
        let back = PrefsCodec.read(PrefsCodec.write(prefs))
        XCTAssertEqual(back, prefs)
    }

    func testPrefsClampAndFallBack() {
        let prefs = PrefsCodec.read([
            "max_bpm": 305,
            "pan": "SIDEWAYS",
            "sound_set": "set.nothing",
            "custom_accent_sound": "nope",
            "custom_accent_length_ms": 3,
            "tempo_percent_values": [50, 75, 85, 100],
            "hide_animation_above_bpm": 5,
        ])
        XCTAssertEqual(prefs.maxBpm, 300)
        XCTAssertEqual(prefs.pan, .center)
        XCTAssertEqual(prefs.soundSet, "woodblock")
        XCTAssertEqual(prefs.customAccentSound, "metronome.woodblock")
        XCTAssertEqual(prefs.customAccentLengthMs, 5, "1 to 4 ms are raised to 5")
        XCTAssertEqual(prefs.tempoPercentValues, [50, 75, 85, 95])
        XCTAssertEqual(prefs.hideAnimationAboveBpm, 30)
    }

    // MARK: Sounds (ADR-0047, ADR-0061, ADR-0066, ADR-0068)

    func testBuiltInSounds() {
        XCTAssertEqual(Sounds.builtIn(id: "metronome.woodblock")?.name, "Woodblock")
        XCTAssertEqual(Sounds.builtIn(id: "metronome.woodblock")?.baseHz, 880)
        XCTAssertEqual(Sounds.builtIn(id: "metronome.woodblock")?.file, "metronome/001_Woodblock.ogg")
        XCTAssertEqual(Sounds.builtIn(id: "drums.808_kick_2")?.baseHz, 51.78)
        XCTAssertEqual(Sounds.builtIn(id: "drums.hi_hat_closed")?.name, "Hi-Hat Closed")
        XCTAssertEqual(Sounds.all.count, 50)
        XCTAssertNil(Sounds.builtIn(id: "metronome.nothing"))
    }

    func testSets() {
        let prefs = Prefs()
        let spec = Sounds.spec(prefs)
        XCTAssertEqual(spec.accent.hz, Sounds.e6Hz)
        XCTAssertEqual(spec.beat.hz, 880)
        XCTAssertEqual(spec.subdivision.hz, Sounds.e5Hz)
        XCTAssertEqual(spec.accent.sound, "metronome.woodblock")
        let knock = Sounds.spec(prefs, setId: "knock")
        XCTAssertEqual(knock.accent.sound, "metronome.knock")
        XCTAssertEqual(Sounds.spec(prefs, setId: "nothing"), spec, "an unknown set falls back to the default")
    }

    func testCustomAndMySets() {
        var prefs = Prefs()
        prefs.customAccentSound = "drums.808_kick_2"
        prefs.customAccentHz = 20_000
        let custom = Sounds.spec(prefs, setId: "custom")
        XCTAssertEqual(custom.accent.sound, "drums.808_kick_2")
        XCTAssertEqual(custom.accent.baseHz, 51.78)
        XCTAssertLessThanOrEqual(custom.accent.hz, 51.78 * 8, "a pitch is kept within three octaves of the base")
        let set = MySet(name: "Mine", accent: RoleSound(sound: "metronome.ping", hz: 900, lengthMs: 20),
                        beat: RoleSound(sound: "metronome.ping", hz: 800, lengthMs: 0),
                        subdivision: RoleSound(sound: "metronome.ping", hz: 700, lengthMs: 0))
        prefs.mySets = [set]
        let mine = Sounds.spec(prefs, setId: "set." + set.id)
        XCTAssertEqual(mine.accent.sound, "metronome.ping")
        XCTAssertEqual(mine.subdivision.hz, 700)
    }

    func testPitchScale() {
        let range = Sounds.playableRange(880)
        XCTAssertEqual(range.low, 110 * 1.00001, accuracy: 0.001)
        XCTAssertEqual(range.high, 7040 / 1.00001, accuracy: 0.001)
        XCTAssertEqual(Sounds.scaleCents(32.7032), 0)
        XCTAssertEqual(Sounds.scaleCents(8372.0186), 9600)
        XCTAssertEqual(Sounds.noteName(440), "A4")
        XCTAssertEqual(Sounds.noteName(880), "A5")
        XCTAssertEqual(Sounds.pitchText(880), "880 Hz (A5)")
        XCTAssertEqual(Sounds.importedBase(hz: 440, flatness: 0.2), 440)
        XCTAssertEqual(Sounds.importedBase(hz: 440, flatness: 0.7), Metronomy.c4Hz)
        XCTAssertEqual(Sounds.resolve(Prefs(), id: "nope"), Sounds.roleDefault)
    }
}
