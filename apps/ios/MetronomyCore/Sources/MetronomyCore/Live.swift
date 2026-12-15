// Live mode (UI-SPEC §3.1, §6; ADR-0020 items 9 and 10): a setlist played as one run, its items
// changing inside it with startPreset. The item after one with a timer is armed with EndOfPreset
// while the pause between items is 0; with a pause, the engine stops at the timer and the app counts
// the pause on its own clock (WAITING), then starts the next item with its count-in. Previous, Next
// and a row start their item at the end of the bar, or at once during a count-in, paused, or during
// the wait. Stop takes the item back to its start; Stop setlist, the setlist to its first. The tempo
// trainer does not apply here: Mute bars/beats is sent off and no step is planned.
// The Android Live.kt, the web's live.ts.

import Foundation

@MainActor
public final class Live {
    /// Which item each preset number of the run plays (the mark's "preset", ADR-0020).
    private var items: [Int: Int] = [:]
    /// The preset number the app armed itself (EndOfPreset), to withdraw only its own.
    private var armed: Int?
    /// A jump of the user, waiting for its bar.
    private var jump: Int?
    private var newestPreset = 0
    private var shownPreset = 0
    private var waitTask: Task<Void, Never>?
    private var waitEnd: Double = 0
    private var waitPausedLeft: Double?

    private weak var app: AppController?

    public init(app: AppController) {
        self.app = app
    }

    private var st: LiveState? { app?.s.ui.live }

    private func patch(_ f: (inout LiveState) -> Void) {
        app?.updateUi { ui in
            guard var live = ui.live else { return }
            f(&live)
            ui.live = live
        }
    }

    public func setlist() -> Setlist? {
        guard let app, let live = st else { return nil }
        return app.s.library.setlists.first { $0.id == live.setlistId }
    }

    /// The items in order: the presets the setlist lists.
    public func presets() -> [Preset] {
        guard let app, let setlist = setlist() else { return [] }
        var byId: [String: Preset] = [:]
        for preset in app.s.library.presets { byId[preset.id] = preset }
        return setlist.presetIds.compactMap { byId[$0] }
    }

    public func current() -> Preset? {
        guard let live = st else { return nil }
        return presets().indices.contains(live.index) ? presets()[live.index] : nil
    }

    public func patternPlaying() -> Pattern? {
        current()?.pattern
    }

    /// The tempo % stays as it is; live mode leaves Mute bars/beats off (ADR-0020 item 5).
    private func engineItem(_ preset: Preset) -> EnginePreset {
        guard let app else {
            return EnginePreset(pattern: preset.pattern.format(), tempo: preset.tempo,
                                countIn: preset.countIn, timer: preset.timer, mute: nil)
        }
        var copy = preset
        copy.tempo = min(preset.tempo, Metronomy.tempoAbsoluteMax)
        return app.enginePreset(copy, withMute: false)
    }

    // MARK: Opening and leaving

    public func open(setlistId: String) {
        guard let app else { return }
        if app.playing { app.stop() }
        app.trainer.stop()
        app.updateUi { ui in
            ui.live = LiveState(setlistId: setlistId)
            ui.stack = ui.stack + [Screen.live(setlistId: setlistId)]
            ui.sheet = nil
        }
        load(0)
    }

    public func close() {
        guard let app else { return }
        if app.playing || app.s.transport == .waiting { stop() }
        clearWait()
        app.setTransport(.idle)
        let setlistId = st?.setlistId ?? ""
        app.updateUi { ui in
            ui.live = nil
            ui.stack = ui.stack.filter { $0 != Screen.live(setlistId: setlistId) }
            ui.sheet = nil
        }
        app.engine.cancelPending()
        app.pushAll()
    }

    /// Stopped: the item that the next Play starts.
    private func load(_ index: Int) {
        guard let app else { return }
        let preset = presets().indices.contains(index) ? presets()[index] : nil
        patch {
            $0.index = index
            $0.queued = nil
        }
        guard let preset else { return }
        app.engine.setMute(nil)
        app.engine.startPreset(engineItem(preset), at: .now)
    }

    // MARK: The transport

    public func play() {
        guard let app, let live = st else { return }
        if app.s.transport == .paused && waitPausedLeft == nil {
            app.engine.resume()
            app.setTransport(.playing)
        } else if app.s.transport == .waiting || waitPausedLeft != nil {
            // Play after pausing the wait starts the marked item at once: what was left is dropped.
            clearWait()
            startItem(live.index)
        } else if app.s.transport == .idle {
            startItem(live.index)
        }
    }

    /// A new run from an item: its count-in, then bar 1.
    private func startItem(_ index: Int) {
        guard let app, let preset = presets().indices.contains(index) ? presets()[index] : nil else { return }
        items.removeAll()
        items[1] = index
        armed = nil
        jump = nil
        newestPreset = 1
        shownPreset = 1
        patch {
            $0.index = index
            $0.queued = nil
            $0.waitLeft = 0
        }
        app.engine.setMute(nil)
        app.engine.startPreset(engineItem(preset), at: .now)
        app.startRun { [weak self] in
            self?.armNext(1, index)
        }
    }

    /// While the pause is 0, the item after one with a timer is armed as it starts (item 10).
    private func armNext(_ presetNumber: Int, _ index: Int) {
        guard let app, let setlist = setlist() else { return }
        let all = presets()
        guard index < all.count else { return }
        if index + 1 >= all.count || setlist.pauseBetweenItemsSeconds > 0 || jump != nil { return }
        let preset = all[index]
        if !preset.timer.enabled || (preset.timer.unit == .time && preset.timer.seconds == 0) { return }
        app.engine.startPreset(engineItem(all[index + 1]), at: .endOfPreset)
        items[presetNumber + 1] = index + 1
        armed = presetNumber + 1
    }

    public func pauseResume() {
        guard let app else { return }
        let transport = app.s.transport
        if transport == .waiting {
            // Pause freezes the count.
            waitPausedLeft = max(0, waitEnd - app.platform.nowMillis)
            waitTask?.cancel()
            app.setTransport(.paused)
            return
        }
        if transport == .paused && waitPausedLeft != nil {
            play()
            return
        }
        switch transport {
        case .playing:
            if app.visual.v.countIn != nil { return } // no pause during a count-in
            app.engine.pause()
            app.setTransport(.paused)
        case .paused:
            app.engine.resume()
            app.setTransport(.playing)
        default:
            play()
        }
    }

    /// Stop: the current item back to its start; the setlist time keeps what it had (TM-7).
    public func stop() {
        guard let app, let live = st else { return }
        let kept = live.setlistSeconds + ((app.playing && app.s.transport != .waiting) ? app.visual.v.runElapsed : 0)
        clearWait()
        if app.engine.isRunning || app.s.transport != .idle {
            app.endRun(byTimer: false, keepOverride: false)
        }
        app.setTransport(.idle)
        patch { $0.setlistSeconds = kept }
        load(live.index)
    }

    /// Stop setlist: back to the first item, all four at 1 and 00:00.
    public func stopSetlist() {
        guard let app else { return }
        clearWait()
        if app.engine.isRunning || app.s.transport != .idle {
            app.endRun(byTimer: false, keepOverride: false)
        }
        app.setTransport(.idle)
        patch { $0.setlistSeconds = 0 }
        load(0)
    }

    /// Previous, Next or a row (UI-SPEC §6).
    public func go(_ index: Int) {
        guard let app, st != nil else { return }
        let all = presets()
        guard index >= 0, index < all.count else { return }
        let transport = app.s.transport
        if transport == .idle {
            load(index)
            return
        }
        if transport == .waiting || waitPausedLeft != nil {
            clearWait()
            startItem(index)
            return
        }
        // Playing or paused: a preset pending, at the end of the bar; at once during a count-in or
        // paused. It replaces what the app had armed (one slot).
        let now = transport == .paused || app.visual.v.countIn != nil
        app.engine.startPreset(engineItem(all[index]), at: now ? .now : .endOfBar)
        items[newestPreset + 1] = index
        armed = nil
        jump = newestPreset + 1
        patch { $0.queued = index }
    }

    /// Play / stop of a key or a pedal: starts, or stops, not pauses (PREFERENCES §5).
    public func playStop() {
        guard let app else { return }
        if app.s.transport == .idle { play() } else { stop() }
    }

    public func previous() {
        guard let live = st else { return }
        go(live.index - 1)
    }

    public func next() {
        guard let live = st else { return }
        go(live.index + 1)
    }

    /// The pause between items changed while an item plays (ADR-0020 item 10).
    public func pauseChanged(_ seconds: Int) {
        guard let app, app.playing, app.s.transport != .waiting else { return }
        if seconds > 0, let a = armed, jump == nil {
            app.engine.cancelPending()
            items.removeValue(forKey: a)
            armed = nil
        } else if seconds == 0, armed == nil, jump == nil {
            armNext(newestPreset, items[newestPreset] ?? st?.index ?? 0)
        }
    }

    // MARK: Following the run

    /// The newest mark (reacting, not showing): an item that has started arms the one after it.
    public func onMark(_ mark: Position) {
        guard st != nil, mark.state != Position.ended else { return }
        if mark.preset > newestPreset {
            newestPreset = mark.preset
            if let jump, mark.preset >= jump { self.jump = nil }
            if let armed, mark.preset >= armed { self.armed = nil }
            if let index = items[mark.preset] { armNext(mark.preset, index) }
        }
    }

    /// The frame heard: the item on screen changes when its mark is heard.
    public func onFrame(_ v: Visual) {
        guard let app, let live = st else { return }
        if !v.active || v.preset == 0 || v.preset == shownPreset { return }
        shownPreset = v.preset
        guard let index = items[v.preset] else { return }
        let preset = presets().indices.contains(index) ? presets()[index] : nil
        patch {
            $0.index = index
            if live.queued == index { $0.queued = nil }
        }
        if let preset {
            app.announce(app.text("announce_item", [(index + 1).description, preset.name]))
        }
        app.notificationChanged()
    }

    /// A timer ended the run, heard: the next item after the pause, or the end of the setlist.
    public func onEnded() {
        guard let app, let live = st, let setlist = setlist() else { return }
        let index = items[newestPreset] ?? live.index
        let all = presets()
        let run = app.visual.v.runElapsed
        if index + 1 < all.count && setlist.pauseBetweenItemsSeconds > 0 {
            app.endRun(byTimer: true, keepOverride: false, waiting: true)
            app.setTransport(.waiting)
            // The cursor moves at the start of the wait, to the item that follows.
            patch {
                $0.index = index + 1
                $0.setlistSeconds = live.setlistSeconds + run
                $0.waitLeft = setlist.pauseBetweenItemsSeconds
            }
            startWait(Double(setlist.pauseBetweenItemsSeconds) * 1000.0)
            return
        }
        // The end of the setlist: a stop, Bar, Beat and both times to 1 and 00:00.
        app.endRun(byTimer: true, keepOverride: false)
        patch { $0.setlistSeconds = 0 }
        load(index)
        app.announce(app.text("announce_setlist_done", []))
    }

    private func startWait(_ ms: Double) {
        waitTask?.cancel()
        waitPausedLeft = nil
        waitEnd = (app?.platform.nowMillis ?? 0) + ms
        waitTask = Task { [weak self] in
            while !Task.isCancelled {
                guard let self else { return }
                let left = max(0, self.waitEnd - (self.app?.platform.nowMillis ?? 0))
                self.patch { $0.waitLeft = Int(ceil(left / 1000.0)) }
                if left <= 0 {
                    if let index = self.st?.index { self.startItem(index) }
                    break
                }
                try? await Task.sleep(nanoseconds: 200_000_000)
            }
        }
    }

    private func clearWait() {
        waitTask?.cancel()
        waitTask = nil
        waitPausedLeft = nil
        if (st?.waitLeft ?? 0) != 0 { patch { $0.waitLeft = 0 } }
    }

    /// Waiting, paused or not: what is left of the pause, in seconds.
    public func waitLeft() -> Int? {
        guard let app else { return nil }
        if app.s.transport == .waiting { return st?.waitLeft ?? 0 }
        if let left = waitPausedLeft { return Int(ceil(left / 1000.0)) }
        return nil
    }
}
