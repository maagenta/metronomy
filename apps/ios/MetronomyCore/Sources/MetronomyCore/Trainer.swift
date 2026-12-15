// The speed trainer, the app's half (ADR-0022): it starts from the tempo when it is switched on or
// played, keeps one step scheduled ahead with setTempoAt(tempo, beat), and when the mark of that
// step arrives schedules the next. Every N bars or every N seconds; up, down, or up then down to
// the start. It does not apply in live mode (ADR-0020). The Android Trainer.kt, the web's trainer.ts.

import Foundation

@MainActor
public final class Trainer {
    private final class Run {
        /// BPM where it started.
        let start: Int
        var direction: Int
        /// Beat of the last step, from bar 1.
        var lastBeat: Int64
        /// Played frames at the last step.
        var lastPlayed: Int64
        var next: (beat: Int64, bpm: Int)?
        var done: Bool

        init(start: Int, direction: Int, lastBeat: Int64, lastPlayed: Int64) {
            self.start = start
            self.direction = direction
            self.lastBeat = lastBeat
            self.lastPlayed = lastPlayed
            self.done = false
        }
    }

    private weak var app: AppController?
    private var run: Run?

    public init(app: AppController) {
        self.app = app
    }

    private var spec: SpeedTrainerSpec { app?.s.state.speedTrainer ?? SpeedTrainerSpec() }

    private func active() -> Bool {
        guard let app else { return false }
        return spec.enabled && !app.isLive && app.playing
    }

    private static func floorDiv(_ a: Int64, _ b: Int64) -> Int64 {
        let q = a / b
        return (a % b != 0 && (a < 0) != (b < 0)) ? q - 1 : q
    }

    public func start() {
        run = nil
        guard let app, spec.enabled, !app.isLive else { return }
        let bpm = Int(app.s.state.tempo / Metronomy.micro)
        run = Run(start: bpm, direction: spec.shape == .down ? -1 : 1, lastBeat: 0, lastPlayed: 0)
        schedule(nil)
    }

    public func stop() {
        if run != nil { app?.engine.cancelTempoAt() }
        run = nil
    }

    private func maximum() -> Int {
        guard let app else { return 300 }
        return spec.maximumTempoOn ? min(spec.maximumBpm, app.maxBpm()) : app.maxBpm()
    }

    /// The tempo after "bpm" in the shape, or nil when the trainer has nowhere left to go.
    private func nextTempo(_ bpm: Int) -> Int? {
        guard let run else { return nil }
        let step = spec.stepBpm
        let limit = maximum()
        if run.direction == 1 {
            if bpm >= limit {
                if spec.shape != .upThenDown { return nil }
                run.direction = -1 // at the maximum it turns, down to where it started
                return nextTempo(bpm)
            }
            return min(limit, bpm + step)
        }
        let floor = spec.shape == .upThenDown ? run.start : 1
        if bpm <= floor { return nil }
        return max(floor, bpm - step)
    }

    /// The beat of the next step, from the last one: N bars on, or the beat where N more played
    /// seconds are reached; never sooner than the next beat.
    private func nextBeat(_ mark: Position?) -> Int64 {
        guard let run, let app else { return 0 }
        let trigger = spec.trigger
        let now = mark.map { max(0, Trainer.floorDiv($0.tick, Metronomy.ticksPerBeat)) } ?? 0
        if trigger.unit == .bars {
            let beats = app.pattern().beatsPerBar
            var beat = run.lastBeat + Int64(trigger.bars) * Int64(beats)
            if beat <= now { beat = now + 1 }
            return beat
        }
        let rate = app.engine.runRate > 0 ? app.engine.runRate : 48000
        let target = run.lastPlayed + Int64(trigger.seconds) * Int64(rate)
        let micro = (mark?.microBpm ?? 0) > 0 ? (mark?.microBpm ?? 0) : app.s.state.tempo
        let playedAt = mark?.playedFrames ?? 0
        let tickAt = max(0, mark?.tick ?? 0)
        let beats = Double(tickAt) / Double(Metronomy.ticksPerBeat)
            + Double(target - playedAt) / Double(rate) * (Double(micro) / Double(Metronomy.micro) / 60.0)
        return max(run.lastBeat + 1, now + 1, Int64(ceil(beats - 1e-9)))
    }

    private func schedule(_ mark: Position?) {
        guard let run, let app, !run.done else { return }
        let bpm = Int(app.s.state.tempo / Metronomy.micro)
        guard let next = nextTempo(bpm) else {
            run.done = true
            run.next = nil
            return
        }
        let beat = nextBeat(mark)
        run.next = (beat: beat, bpm: next)
        app.engine.setTempoAt(Int64(next) * Metronomy.micro, beat: beat)
    }

    /// A new mark: if it is the step's, the tempo is the step's now, and the next is scheduled.
    public func onMark(_ mark: Position) {
        guard let run, let next = run.next, let app, active() else { return }
        guard mark.state == Position.playing, mark.tick >= next.beat * Metronomy.ticksPerBeat else { return }
        run.lastBeat = next.beat
        run.lastPlayed = mark.playedFrames
        run.next = nil
        let afterPercent = Double(next.bpm) * Double(app.s.state.tempoPercent) / 100.0
        if abs(Double(mark.microBpm) / Double(Metronomy.micro) - afterPercent) < 0.5 {
            app.setState { $0.tempo = Int64(Metronomy.clamp(next.bpm, 1, 900)) * Metronomy.micro }
            app.announce(app.text("announce_tempo_trainer", [app.shownBpm()]))
            app.notificationChanged()
        }
        schedule(mark)
    }

    /// A tempo set by hand: the step stays at its beat, with the new tempo as its base.
    public func tempoChanged() {
        guard let run, let app, active() else { return }
        guard let next = run.next else {
            if !run.done { schedule(app.engine.newest()) }
            return
        }
        run.done = false
        let bpm = Int(app.s.state.tempo / Metronomy.micro)
        guard let tempo = nextTempo(bpm) else {
            run.next = nil
            run.done = true
            app.engine.cancelTempoAt()
            return
        }
        let beat = spec.trigger.unit == .seconds ? nextBeat(app.engine.newest()) : next.beat
        run.next = (beat: beat, bpm: tempo)
        app.engine.setTempoAt(Int64(tempo) * Metronomy.micro, beat: beat)
    }

    /// Switched on or off, or a value changed, while playing. Off: the tempo stays where it is.
    public func specChanged(wasOn: Bool) {
        guard let app, app.playing, !app.isLive else { return }
        if !spec.enabled {
            stop()
            return
        }
        let newest = app.engine.newest()
        if !wasOn || run == nil {
            let beat = newest.map { max(0, Int64(floor(Double($0.tick) / Double(Metronomy.ticksPerBeat)))) } ?? 0
            let bpm = Int((Double(app.s.state.tempo) / Double(Metronomy.micro)).rounded())
            run = Run(start: bpm, direction: spec.shape == .down ? -1 : 1, lastBeat: beat,
                      lastPlayed: newest?.playedFrames ?? 0)
            schedule(newest)
            return
        }
        run?.done = false
        run?.next = nil
        schedule(newest)
    }
}
