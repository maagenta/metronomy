// The app's actions: what the screens call. It keeps the one state (UI-SPEC §8), tells tickwave
// through its setters (DOMAIN §6), persists the current state and the preferences, and follows the
// run: the transport state (UI-SPEC §3), the timer's end, the speed trainer (ADR-0022) and live mode
// (ADR-0020). One per process, so the run outlives the screen (BG-1). The Android AppController.kt,
// the web's app.ts. The library, the presets and the import are in ControllerLibrary.swift.

import Combine
import Foundation

/// Which output sounds: the latency offset is one value per output (PREFERENCES).
public enum OutputKind: String, Sendable {
    case speaker
    case wired
    case bluetooth
}

/// What the app does that needs the platform: the strings of the catalog (ADR-0050), the clock,
/// VoiceOver, the audio session's focus and interruptions, the Live Activity, the vibration.
@MainActor
public protocol PlatformServices: AnyObject {
    /// A string of the catalog, with its positional substitutions.
    func text(_ key: String, _ args: [CVarArg]) -> String
    /// The plural form of a key for "n".
    func plural(_ key: String, _ n: Int) -> String
    func announce(_ text: String)
    /// A monotonic clock in milliseconds: tap tempo and the pause between items.
    var nowMillis: Double { get }
    /// The clock of the display link, in nanoseconds: the frame being heard.
    var nowNanos: Int64 { get }
    var appVersionCode: Int { get }
    var outputKind: OutputKind { get }
    func watchOutputs(_ onChange: @escaping () -> Void)
    func watchScreenLock(_ onLock: @escaping () -> Void)
    func watchInterruptions(_ onInterrupted: @escaping () -> Void)
    func requestAudioFocus()
    func abandonAudioFocus()
    /// The run began: the background mode and the Live Activity.
    func beginPlayback()
    func endPlayback()
    /// Something the lock screen shows changed: the tempo, the item, the transport.
    func playbackChanged()
    func vibrate(sounds: Int, prefs: Prefs, rate: Int, microBpm: Int64)
    /// A short buzz: the reset ring full, the pitch knob caught on its notch.
    func vibrateTick()
    var vibrationAvailable: Bool { get }
    var vibrationHasStrength: Bool { get }
}

/// What the buttons of the Live Activity do (ADR-0064).
public enum PlaybackAction: String, Sendable {
    case minus
    case plus
    case pause
    case stop
    case previous
    case next
}

/// The preset editor borrows the main screen's state, so its controls are the main screen's;
/// closing it gives the state back (UI-SPEC §4.3).
public final class Draft {
    public let saved: CurrentState
    public let presetId: String?
    public var original: Preset
    /// The name being typed, kept while the rhythm editor or a sheet is over the editor.
    public var name: String

    init(saved: CurrentState, presetId: String?, original: Preset) {
        self.saved = saved
        self.presetId = presetId
        self.original = original
        self.name = original.name
    }
}

@MainActor
public final class AppController: ObservableObject {
    @Published public internal(set) var s = S()

    public let engine: EngineDriving
    public let platform: PlatformServices
    public let visual = VisualModel()
    public lazy var trainer = Trainer(app: self)
    public lazy var live = Live(app: self)

    let repo: LibraryRepository
    let stores: Stores

    /// The app called stop(): an Ended mark is then the app's, not the timer's (UI-SPEC §3.1).
    private var stopping = false
    /// A timer ended the run at this frame; the screen stops when it is heard.
    private var endFrame: Int64?
    private var starting = false
    /// Counts the runs begun and ended: a run stopped while its output was still opening is
    /// stopped again once it opens, instead of clicking under a stopped screen.
    private var runId = 0
    private var followTask: Task<Void, Never>?
    private var saveTask: Task<Void, Never>?
    private var prefsTask: Task<Void, Never>?
    var snackTask: Task<Void, Never>?
    var snackId: Int64 = 0
    private var tapTempo = TapTempo()
    private var lastNewest: Position?
    private var lastCell: Int64 = Int64.min
    private var flashCell: Int64 = Int64.min
    public private(set) var outputKind: OutputKind = .speaker
    public private(set) var draft: Draft?

    public init(engine: EngineDriving, platform: PlatformServices, libraryPath: String, supportDirectory: URL) throws {
        self.engine = engine
        self.platform = platform
        self.repo = try LibraryRepository(path: libraryPath)
        self.stores = Stores(directory: supportDirectory)
    }

    // MARK: Small things

    public var isLive: Bool { s.ui.live != nil }
    public var playing: Bool { s.transport != .idle }
    public func maxBpm() -> Int { s.prefs.maxBpm }

    public func text(_ key: String, _ args: [CVarArg] = []) -> String { platform.text(key, args) }
    public func plural(_ key: String, _ n: Int) -> String { platform.plural(key, n) }

    public func updateUi(_ f: (inout Ui) -> Void) {
        var ui = s.ui
        f(&ui)
        s.ui = ui
    }

    public func setTransport(_ transport: Transport) {
        s.transport = transport
        notificationChanged()
    }

    // MARK: Start

    public func boot() {
        let prefs = stores.loadPrefs()
        var state = stores.loadState()
        let library = repo.load()
        if let loaded = state.loadedPresetId, !library.presets.contains(where: { $0.id == loaded }) {
            state.loadedPresetId = nil
        }
        var next = s
        next.prefs = prefs
        next.state = state
        next.library = library
        next.ui.tab = state.mode == .advanced ? .pattern : .metronome
        next.ui.onboarding = prefs.onboardingCompleted ? nil : 0
        s = next

        outputKind = platform.outputKind
        platform.watchOutputs { [weak self] in
            guard let self else { return }
            self.outputKind = self.platform.outputKind
            self.applyOutputPrefs()
            // A new route can bring a new rate: the sound is prepared again (PROPERTIES-1 §2).
            self.applySound()
        }
        platform.watchScreenLock { [weak self] in self?.onScreenLocked() }
        platform.watchInterruptions { [weak self] in self?.onInterrupted() }
        applyOutputPrefs()
        pushAll()
        applySound()
        s.ready = true
        if library.unreadable > 0 {
            snack(platform.plural("presets_unreadable", library.unreadable))
        }
    }

    private func applyOutputPrefs() {
        let p = s.prefs
        engine.bufferProfile = p.audioBufferProfile
        engine.latencyOffsetMs = latencyOffset(p)
        engine.setPan(p.pan)
    }

    public func latencyOffset(_ p: Prefs? = nil) -> Int {
        let prefs = p ?? s.prefs
        switch outputKind {
        case .speaker: return prefs.latencyOffsetSpeakerMs
        case .wired: return prefs.latencyOffsetWiredMs
        case .bluetooth: return prefs.latencyOffsetBluetoothMs
        }
    }

    // MARK: What tickwave is told (DOMAIN §6)

    /// The active mode's pattern on the main screen.
    public func pattern() -> Pattern { s.state.pattern }

    /// What is sounding: live mode's item, or the main screen's pattern.
    public func patternPlaying() -> Pattern { live.patternPlaying() ?? pattern() }

    private func playingMode() -> Mode {
        isLive ? (live.current()?.mode ?? s.state.mode) : s.state.mode
    }

    public func pushAll() {
        if isLive { return }
        let st = s.state
        engine.setTempo(st.tempo)
        engine.setTempoPercent(st.tempoPercent)
        engine.setPattern(pattern().format())
        engine.setCountIn(st.countIn)
        engine.setTimer(st.timer)
        engine.setMute(st.mute.enabled ? st.mute : nil)
        pushMix()
        engine.setPan(s.prefs.pan)
    }

    public func pushMix() {
        let st = s.state
        // Vibration only: no sound at all (SN-8); the engine keeps running, silent.
        let silent = st.muted || s.prefs.vibrationMode == .only
        engine.setMasterVolume(silent ? 0 : st.masterVolume)
        engine.setFader(type: 0, percent: st.mixer.accent)
        engine.setFader(type: 1, percent: st.mixer.beat)
        engine.setFader(type: 2, percent: st.mixer.subdivision)
    }

    public func soundSpec() -> SoundSpec { Sounds.spec(s.prefs) }

    /// The sound for the next run, prepared now (ADR-0031).
    public func applySound() {
        s.soundReady = false
        engine.setSound(soundSpec()) { [weak self] in
            Task { @MainActor in self?.s.soundReady = true }
        }
    }

    /// A preview, only while stopped (ADR-0023): one role (0, 1, 2) or the set (nil).
    public func preview(_ spec: SoundSpec, type: Int?) {
        if s.transport != .idle { return }
        if s.prefs.vibrationMode == .only { return }
        engine.setMasterVolume(s.state.muted ? 0 : s.state.masterVolume)
        engine.preview(spec, type: type)
    }

    /// The current state changed: kept continuously (DP-6).
    public func setState(persist: Bool = true, _ f: (inout CurrentState) -> Void) {
        var state = s.state
        f(&state)
        s.state = state
        if persist && draft == nil {
            saveTask?.cancel()
            let value = state
            saveTask = Task { [weak self] in
                try? await Task.sleep(nanoseconds: 300_000_000)
                guard !Task.isCancelled else { return }
                self?.stores.saveState(value)
            }
        }
        notificationChanged()
    }

    public func setPrefs(_ f: (inout Prefs) -> Void) {
        let before = s.prefs
        var prefs = before
        f(&prefs)
        if prefs == before { return }
        s.prefs = prefs
        prefsTask?.cancel()
        let value = prefs
        prefsTask = Task { [weak self] in
            try? await Task.sleep(nanoseconds: 100_000_000)
            guard !Task.isCancelled else { return }
            self?.stores.savePrefs(value)
        }
        applyOutputPrefs()
        if prefs.maxBpm != before.maxBpm && s.state.tempo > Int64(prefs.maxBpm) * Metronomy.micro {
            setTempo(prefs.maxBpm)
        }
        if prefs.vibrationMode != before.vibrationMode { pushMix() }
        if Sounds.spec(before) != Sounds.spec(prefs) { applySound() }
        notificationChanged()
    }

    // MARK: Transport (UI-SPEC §3)

    public func play() {
        if isLive { live.play(); return }
        if starting || playing { return }
        pushAll()
        startRun { [weak self] in self?.trainer.start() }
    }

    /// Starts a run that is already set up in the engine: opens the output, the Live Activity, the focus.
    public func startRun(after: @escaping () -> Void = {}) {
        starting = true
        stopping = false
        endFrame = nil
        setTransport(.playing)
        visual.publish(Visual(active: true))
        beforeRun()
        runId &+= 1
        let id = runId
        Task { [weak self] in
            guard let self else { return }
            let ok = await self.engine.play()
            guard id == self.runId else {
                // Stopped (or started again) while the output opened: what began here must not sound.
                if ok && !self.starting && self.s.transport == .idle { self.engine.stop() }
                return
            }
            self.starting = false
            if !ok {
                self.s.audioError = true
                self.setTransport(.idle)
                self.visual.rest = Visual()
                self.visual.publish(self.visual.rest)
                self.afterRun()
                return
            }
            if self.s.audioError { self.s.audioError = false }
            self.startFollowing()
            after()
        }
    }

    private func beforeRun() {
        let p = s.prefs
        if !p.ignoreAudioFocus && p.vibrationMode != .only { platform.requestAudioFocus() }
        platform.beginPlayback()
    }

    private func afterRun() {
        platform.abandonAudioFocus()
        platform.endPlayback()
    }

    public func stop() {
        if isLive { live.stop(); return }
        endRun(byTimer: false)
    }

    /// Back to IDLE: the counters and the elapsed time to 1 and 00:00, or kept (TM-9).
    public func endRun(byTimer: Bool, keepOverride: Bool? = nil, waiting: Bool = false) {
        let keep = keepOverride ?? (!isLive && s.prefs.keepCountersAfterStop)
        var kept: Visual?
        if byTimer && keep { kept = engine.lastEnded().map { computeAt($0) } }
        if !byTimer { stopping = true }
        runId &+= 1
        starting = false
        engine.stop()
        trainer.stop()
        if !byTimer && keep { kept = engine.lastEnded().map { computeAt($0) } ?? visual.v }
        stopFollowing()
        if let kept {
            visual.rest = Visual(active: false, pos: kept.pos, countIn: nil, beat: -1, column: -1,
                                 bar: kept.bar, beatNo: kept.beatNo, elapsed: kept.elapsed,
                                 runElapsed: kept.runElapsed, timerLeftSeconds: nil, timerLeftBars: nil,
                                 ball: 0, preset: kept.preset, microBpm: kept.microBpm)
        } else {
            visual.rest = Visual()
        }
        visual.publish(visual.rest)
        setTransport(.idle)
        endFrame = nil
        // The wait between two items is still the run's: the Live Activity stays.
        if !waiting { afterRun() }
    }

    public func pauseResume() {
        if isLive { live.pauseResume(); return }
        switch s.transport {
        case .playing:
            if visual.v.countIn != nil { return } // no pause during a count-in (UI-SPEC §3)
            engine.pause()
            setTransport(.paused)
        case .paused:
            engine.resume()
            setTransport(.playing)
        default:
            break
        }
    }

    public func playStop() {
        if playing && s.transport != .waiting { stop() } else { play() }
    }

    /// A call came, or another app took the audio: the metronome pauses (UI-SPEC §3).
    private func onInterrupted() {
        if s.transport == .playing || s.transport == .waiting {
            if visual.v.countIn != nil { stop() } else { pauseResume() }
        }
    }

    /// Stop on screen lock (BG-3): stopped, not paused.
    private func onScreenLocked() {
        if s.prefs.stopOnScreenLock && (playing || s.transport == .waiting) {
            if isLive { live.stop() } else { stop() }
        }
    }

    // MARK: Following the run (ENGINE §7)

    /// What is seen at a mark's own frame: Keep after stop holds the Ended mark's (TM-9).
    private func computeAt(_ mark: Position) -> Visual {
        VisualRender.compute(pos: engine.positionAt(frame: mark.markFrame), rate: engine.runRate,
                             pattern: patternPlaying(), live: isLive,
                             barCounterResetBars: s.prefs.barCounterResetBars, timer: s.state.timer)
    }

    /// What is seen at a frame heard.
    public func computeFrame(_ frame: Int64) -> Visual {
        VisualRender.compute(pos: engine.positionAt(frame: frame), rate: engine.runRate,
                             pattern: patternPlaying(), live: isLive,
                             barCounterResetBars: s.prefs.barCounterResetBars, timer: s.state.timer)
    }

    /// Reacting, not showing: a loop on the main thread, with the screen off too, that reads the
    /// newest mark for live mode and the trainer, hears the timer's end, and pulses (SN-8).
    private func startFollowing() {
        stopFollowing()
        lastNewest = nil
        lastCell = Int64.min
        followTask = Task { [weak self] in
            while !Task.isCancelled {
                self?.follow()
                try? await Task.sleep(nanoseconds: 4_000_000)
            }
        }
    }

    private func stopFollowing() {
        followTask?.cancel()
        followTask = nil
    }

    private func follow() {
        if let newest = engine.newest(), newest != lastNewest {
            lastNewest = newest
            onMark(newest)
        }
        guard let frame = engine.frameHeard(nowNanos: platform.nowNanos), playing else { return }
        let v = computeFrame(frame)
        visual.update(v)
        if let pos = v.pos, pos.state == Position.playing, pos.cellTick != lastCell {
            lastCell = pos.cellTick
            if !pos.muted {
                platform.vibrate(sounds: pos.sounds, prefs: s.prefs, rate: engine.runRate, microBpm: pos.microBpm)
            }
        }
        onFrame(frame, v)
    }

    /// Each time the screen draws (CADisplayLink, ADR-0041 item 8): what is heard now.
    public func drawFrame() {
        guard playing, let frame = engine.frameHeard(nowNanos: platform.nowNanos) else {
            visual.publish(visual.rest)
            return
        }
        let v = computeFrame(frame)
        visual.publish(v)
        if let pos = v.pos, pos.state == Position.playing, pos.cellTick != flashCell {
            flashCell = pos.cellTick
            let pattern = patternPlaying()
            if let colour = flashColour(pos, pattern: pattern) {
                visual.flash(colour, at: Int64(platform.nowMillis), durationMs: flashDuration(pos, pattern: pattern))
            }
        }
    }

    /// The colour of a click's flash, or nil when it does not flash (PREFERENCES *Screen flash*).
    private func flashColour(_ pos: Position, pattern: Pattern) -> ColourName? {
        let prefs = s.prefs
        guard prefs.flashScreen, !pos.muted else { return nil }
        guard pattern.beats.indices.contains(pos.beat) else { return nil }
        let cells = pattern.beats[pos.beat]
        guard cells.indices.contains(pos.cell) else { return nil }
        let sounds = cells[pos.cell]
        guard sounds != 0 else { return nil }
        if playingMode() == .standard {
            switch pattern.beatState(at: pos.beat) {
            case .muted:
                return nil
            case .accent:
                return prefs.flashOnAccent ? prefs.accentColor : nil
            case .normal:
                if pos.cell == 0 { return prefs.flashOnBeat ? prefs.beatColor : nil }
                return prefs.flashOnSubdivision ? prefs.beatColor : nil
            }
        }
        // Advanced: the cell's sounds, the first chosen one in the order accent, beat, subdivision.
        if sounds & Pattern.accent != 0, prefs.flashOnAccent { return prefs.accentColor }
        if sounds & Pattern.beat != 0, prefs.flashOnBeat { return prefs.beatColor }
        if sounds & Pattern.subdivision != 0, prefs.flashOnSubdivision { return prefs.subdivisionColor }
        return nil
    }

    /// Each flash fades within half the gap to the next flash or 150 ms, whichever is shorter.
    private func flashDuration(_ pos: Position, pattern: Pattern) -> Int {
        let clicks = max(1, pattern.beats.indices.contains(pos.beat) ? pattern.beats[pos.beat].count : 1)
        let bpm = Double(pos.microBpm) / Double(Metronomy.micro)
        guard bpm > 0 else { return 150 }
        return Int(min(150.0, 60_000.0 / bpm / Double(clicks) / 2.0))
    }

    /// A new mark: what reacts to it reads the newest, without waiting to hear it (ENGINE §7).
    private func onMark(_ newest: Position) {
        if s.transport == .idle || stopping { return }
        if newest.state == Position.ended && endFrame == nil { endFrame = newest.markFrame }
        trainer.onMark(newest)
        live.onMark(newest)
    }

    private func onFrame(_ frame: Int64, _ v: Visual) {
        live.onFrame(v)
        guard let end = endFrame, frame >= end else { return }
        endFrame = nil
        if isLive {
            live.onEnded()
        } else {
            endRun(byTimer: true)
            announce(text("announce_timer_done"))
        }
    }

    // MARK: Tempo

    /// The tempo the readout shows: after the percentage (UI-SPEC §2.2).
    public func shownBpm(_ state: CurrentState? = nil) -> Int {
        let st = state ?? s.state
        return Int((Double(st.tempo) / Double(Metronomy.micro) * Double(st.tempoPercent) / 100.0).rounded())
    }

    public func setTempo(_ bpm: Int, announce: Bool = false, shown: Bool = false) {
        var base = shown ? Double(bpm) * 100.0 / Double(s.state.tempoPercent) : Double(bpm)
        base = Double(Metronomy.clamp(Int(base.rounded()), 1, maxBpm()))
        let micro = Int64(base) * Metronomy.micro
        if micro == s.state.tempo { return }
        setState { $0.tempo = micro }
        if !isLive { engine.setTempo(micro) }
        trainer.tempoChanged()
        if announce { self.announce(text("announce_tempo", [shownBpm()])) }
    }

    public func nudge(_ delta: Int, announceIt: Bool = false) {
        setTempo(shownBpm() + delta, announce: announceIt, shown: true)
    }

    public func setPercent(_ percent: Int) {
        setState { $0.tempoPercent = percent }
        engine.setTempoPercent(percent)
    }

    /// Tap tempo (TP-6): while stopped, the first tempo starts the metronome (TP-7).
    public func tap() {
        guard let result = tapTempo.tap(at: platform.nowMillis, maxBpm: maxBpm()) else { return }
        setTempo(result.bpm, shown: true)
        if result.first && !playing && s.prefs.startOnTapTempo && !isLive { play() }
    }

    // MARK: The pattern

    public func setPattern(_ p: Pattern) {
        if s.state.mode == .advanced {
            setState { $0.advanced = p }
        } else {
            setState { $0.standard = p }
        }
        if !isLive { engine.setPattern(p.format()) }
    }

    public func setBeats(_ n: Int, announceIt: Bool = false) {
        setPattern(pattern().settingBeats(n))
        if announceIt { announce(text("beats_per_bar_value", [n])) }
    }

    public func setClicks(_ k: Int, announceIt: Bool = false) {
        setPattern(pattern().settingClicks(k, mode: s.state.mode))
        if announceIt { announce(text("clicks_per_beat_value", [k])) }
    }

    public func cycleBeat(_ i: Int) {
        setPattern(pattern().cyclingBeat(at: i))
    }

    public func toggleCell(beat: Int, cell: Int, sound: Sound) {
        setPattern(pattern().togglingCell(beat: beat, cell: cell, sound: sound))
    }

    /// Reset (MO-5): the pattern to its default, with Undo; held, the tempo too.
    public func reset(withTempo: Bool = false) {
        let before = pattern()
        let tempo = s.state.tempo
        let loaded = s.state.loadedPresetId
        setPattern(before.reset())
        setState { $0.loadedPresetId = nil }
        if withTempo { setTempo(120) }
        snack(text(withTempo ? "pattern_and_tempo_reset" : "pattern_reset"), action: text("undo")) { [weak self] in
            guard let self else { return }
            self.setPattern(before)
            self.setState { $0.loadedPresetId = loaded }
            if withTempo {
                self.setState { $0.tempo = tempo }
                self.engine.setTempo(tempo)
            }
        }
    }

    public func generatePolyrhythm(a: Int, b: Int, c: Int?) {
        guard let p = try? Pattern.polyrhythm(a: a, b: b, c: c) else { return }
        if s.state.mode != .advanced { setMode(.advanced) }
        setState {
            $0.advanced = p
            $0.loadedPresetId = nil
        }
        engine.setPattern(p.format())
    }

    // MARK: Tabs, screens and sheets

    /// Switching between Metronome and Pattern stops playback (ADR-0023).
    public func setTab(_ tab: Tab) {
        let ui = s.ui
        if tab == ui.tab {
            if tab == .pattern && ui.editor { updateUi { $0.editor = false } }
            return
        }
        let mode: Mode? = tab == .metronome ? .standard : (tab == .pattern ? .advanced : nil)
        if let mode, mode != s.state.mode {
            if playing { stop() }
            setMode(mode)
        }
        // Opening Preferences stops playback (ADR-0023).
        if tab == .menu && ui.menuTab == .preferences && playing { stop() }
        updateUi {
            $0.tab = tab
            $0.editor = false
            $0.fullScreen = false
            $0.sheet = nil
        }
    }

    public func setMenuTab(_ tab: MenuTab) {
        if tab == .preferences && playing { stop() }
        updateUi { $0.menuTab = tab }
    }

    private func setMode(_ mode: Mode) {
        // The first time advanced mode is opened, its grid starts as a copy of the standard pattern.
        setState { state in
            if mode == .advanced && state.advanced == nil {
                state.mode = mode
                state.advanced = state.standard
            } else {
                state.mode = mode
            }
        }
        engine.setPattern(pattern().format())
    }

    public func openSheet(_ sheet: Sheet?) {
        updateUi { $0.sheet = sheet }
    }

    /// The rationale for the notifications permission, at the first Play (UI-SPEC §7, 7.5). On iOS
    /// it is the Live Activity's permission, asked from Preferences. It waits for the next Play
    /// rather than take the place of a sheet or a dialog that is open.
    @discardableResult
    public func showNotificationRationale() -> Bool {
        if s.prefs.notificationRationaleShown { return true }
        if s.ui.sheet != nil || s.ui.dialog != nil { return false }
        setPrefs { $0.notificationRationaleShown = true }
        openSheet(.notificationRationale)
        return true
    }

    public func push(_ screen: Screen) {
        // Opening a Preferences screen stops playback (ADR-0023); Audio latency starts it again.
        updateUi {
            $0.stack = $0.stack + [screen]
            $0.sheet = nil
        }
    }

    /// Back, or the back gesture, on a screen that opened on top.
    public func back() {
        let ui = s.ui
        if ui.dialog != nil {
            updateUi { $0.dialog = nil }
            return
        }
        if ui.sheet != nil {
            updateUi { $0.sheet = nil }
            return
        }
        if ui.fullScreen {
            updateUi { $0.fullScreen = false }
            return
        }
        if let top = ui.stack.last {
            if case .live = top {
                live.close()
                return
            }
            if case .presetEditor = top { endDraft() }
            updateUi { $0.stack = Array($0.stack.dropLast()) }
            return
        }
        if ui.editor {
            updateUi { $0.editor = false }
            return
        }
        if ui.collapsed { updateUi { $0.collapsed = false } }
    }

    public func canGoBack() -> Bool {
        let ui = s.ui
        return ui.dialog != nil || ui.sheet != nil || ui.fullScreen || !ui.stack.isEmpty || ui.editor || ui.collapsed
    }

    // MARK: Editing a preset (4.3)

    public func beginDraft(_ p: Preset, isNew: Bool) {
        if playing { stop() }
        let saved = s.state
        var st = saved
        st.mode = p.mode
        st.tempo = p.tempo
        st.standard = p.mode == .standard ? p.pattern : Pattern.standard()
        st.advanced = p.mode == .advanced ? p.pattern : nil
        st.countIn = p.countIn
        st.timer = p.timer
        st.mute = p.mute
        st.speedTrainer = p.speedTrainer
        let draft = Draft(saved: saved, presetId: isNew ? nil : p.id, original: p)
        self.draft = draft
        s.state = st
        draft.original = presetFromState(name: p.name, id: p.id)
        pushAll()
    }

    public func draftChanged(name: String, id: String) -> Bool {
        guard let draft else { return false }
        return presetFromState(name: name, id: id) != draft.original
    }

    public func setDraftMode(_ mode: Mode) {
        if playing { stop() }
        setMode(mode)
    }

    public func endDraft() {
        guard let d = draft else { return }
        if playing { stop() }
        draft = nil
        s.state = d.saved
        pushAll()
    }

    /// Opens the preset editor on a preset, or on a new one.
    public func editPreset(id: String?, fromSetlist: Bool = false) {
        let p = id.flatMap { pid in s.library.presets.first { $0.id == pid } } ?? newPreset()
        beginDraft(p, isNew: id == nil)
        push(.presetEditor(presetId: id, fromSetlist: fromSetlist))
    }

    /// Save in the preset editor: the preset under its name, then the editor closes.
    public func saveDraft(name: String, onSaved: (Preset) -> Void = { _ in }) {
        guard let d = draft else { return }
        let id = d.presetId ?? d.original.id
        let p = presetFromState(name: name.trimmingCharacters(in: .whitespacesAndNewlines), id: id)
        setLibrary(repo.savePreset(p))
        onSaved(p)
        endDraft()
        updateUi { $0.stack = Array($0.stack.dropLast()) }
    }

    // MARK: Practice settings

    public func setCountIn(_ c: CountIn) {
        setState { $0.countIn = c }
        if !isLive { engine.setCountIn(c) }
    }

    public func setTimer(_ t: TimerSpec) {
        setState { $0.timer = t }
        if !isLive { engine.setTimer(t) }
    }

    public func setMute(_ m: MuteSpec) {
        setState { $0.mute = m }
        if !isLive { engine.setMute(m.enabled ? m : nil) }
    }

    public func setSpeedTrainer(_ spec: SpeedTrainerSpec) {
        let was = s.state.speedTrainer.enabled
        setState { $0.speedTrainer = spec }
        trainer.specChanged(wasOn: was)
    }

    public func trainerOn() -> Bool { s.state.speedTrainer.enabled || s.state.mute.enabled }

    // MARK: Volume & mixer (SN-3 to SN-5)

    public func setVolume(_ v: Int) {
        setState { $0.masterVolume = v }
        pushMix()
    }

    public func setMuted(_ muted: Bool) {
        setState { $0.muted = muted }
        pushMix()
    }

    public func setFader(_ f: (inout MixerSettings) -> Void) {
        setState { f(&$0.mixer) }
        pushMix()
    }

    public func restoreMixer() {
        let before = s.state.mixer
        setState { $0.mixer = MixerSettings() }
        pushMix()
        snack(text("mixer_restored"), action: text("undo")) { [weak self] in
            guard let self else { return }
            self.setState { $0.mixer = before }
            self.pushMix()
        }
    }
}
