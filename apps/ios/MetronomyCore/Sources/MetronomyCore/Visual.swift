// What is seen at a frame of the run (ENGINE §7): the visual render has no clock of its own. Each
// time the screen draws, it takes the frame being heard from the output and asks tickwave_sync
// where the music is there; the lights, the playhead, the counters, the times, what is left of a
// count-in and the flash are worked out from that position.

import Combine
import Foundation

public struct Visual: Equatable, Sendable {
    /// A run is followed: counting in, playing or paused.
    public var active: Bool
    public var pos: Position?
    /// What is left of the count-in: "4.4" in bars, "3" in beats; nil when there is none.
    public var countIn: String?
    /// The beat lit, from 0; -1 for none.
    public var beat: Int
    /// The column of the mini-grid being played, from 0; -1 for none.
    public var column: Int
    /// Bar and Beat as the counters show them, from 1.
    public var bar: Int64
    public var beatNo: Int
    /// Played seconds: the elapsed time, live mode's song time.
    public var elapsed: Int64
    /// Played seconds over the run: live mode's setlist time.
    public var runElapsed: Int64
    /// What is left of Stop after: seconds, or bars; nil when it is not armed.
    public var timerLeftSeconds: Int64?
    public var timerLeftBars: Int64?
    /// The ball of the beat animation, 0 at the left and 1 at the right.
    public var ball: Double
    /// The preset number of the run (ADR-0020): which item is being heard in live mode.
    public var preset: Int
    public var microBpm: Int64

    public init(active: Bool = false,
                pos: Position? = nil,
                countIn: String? = nil,
                beat: Int = -1,
                column: Int = -1,
                bar: Int64 = 1,
                beatNo: Int = 1,
                elapsed: Int64 = 0,
                runElapsed: Int64 = 0,
                timerLeftSeconds: Int64? = nil,
                timerLeftBars: Int64? = nil,
                ball: Double = 0,
                preset: Int = 0,
                microBpm: Int64 = 0) {
        self.active = active
        self.pos = pos
        self.countIn = countIn
        self.beat = beat
        self.column = column
        self.bar = bar
        self.beatNo = beatNo
        self.elapsed = elapsed
        self.runElapsed = runElapsed
        self.timerLeftSeconds = timerLeftSeconds
        self.timerLeftBars = timerLeftBars
        self.ball = ball
        self.preset = preset
        self.microBpm = microBpm
    }
}

/// A new click with sounds: what the flash and the vibration follow.
public struct Click: Equatable, Sendable {
    public let cellTick: Int64
    public let sounds: Int
    public let muted: Bool
    public let countIn: Bool

    public init(cellTick: Int64, sounds: Int, muted: Bool, countIn: Bool) {
        self.cellTick = cellTick
        self.sounds = sounds
        self.muted = muted
        self.countIn = countIn
    }
}

public enum VisualRender {
    private static func floorDiv(_ a: Int64, _ b: Int64) -> Int64 {
        let q = a / b
        return (a % b != 0 && (a < 0) != (b < 0)) ? q - 1 : q
    }

    private static func floorMod(_ a: Int64, _ b: Int64) -> Int64 {
        a - floorDiv(a, b) * b
    }

    /// What is seen at a frame of the run, from where the music is there.
    public static func compute(pos: Position?,
                               rate: Int,
                               pattern: Pattern,
                               live: Bool,
                               barCounterResetBars: Int,
                               timer: TimerSpec) -> Visual {
        guard let pos else { return Visual(active: true) }
        let counting = pos.tick < 0
        let countIn: String?
        if !counting {
            countIn = nil
        } else if pos.countInBar > 1 {
            countIn = (-pos.bar).description + "." + (pos.countInBar - pos.beat).description
        } else {
            countIn = (-pos.bar).description
        }

        // The bar counter's reset is applied here, not in tickwave (ENGINE §7); never in live mode.
        let every = live ? 0 : barCounterResetBars
        let bar: Int64 = counting ? 1 : (every > 0 ? pos.bar % Int64(every) + 1 : pos.bar + 1)
        let beatNo = counting ? 1 : pos.beat + 1

        // With one beat per bar the light is lit for the first half of each beat, so it pulses.
        var beat = pos.beat
        if pattern.beatsPerBar == 1 && pos.tick - pos.beatTick >= Metronomy.ticksPerBeat / 2 { beat = -1 }
        if pos.state == Position.ended { beat = -1 }

        let column = (counting || pos.state == Position.ended) ? -1 : pattern.column(beat: pos.beat, cell: pos.cell)

        // The ball crosses the line once per beat, left to right and back (VI-2).
        let beatIndex = floorDiv(pos.tick, Metronomy.ticksPerBeat)
        let within = Double(pos.tick - beatIndex * Metronomy.ticksPerBeat) / Double(Metronomy.ticksPerBeat)
        let ball = floorMod(beatIndex, 2) == 0 ? within : 1 - within

        var leftSeconds: Int64?
        var leftBars: Int64?
        let frames = Double(pos.playedFrames) / Double(max(rate, 1))
        if !live && timer.armed {
            if timer.unit == .bars {
                leftBars = max(0, Int64(timer.bars) - (counting ? 0 : pos.bar))
            } else {
                leftSeconds = max(0, Int64(ceil(Double(timer.seconds) - frames)))
            }
        }

        return Visual(active: true, pos: pos, countIn: countIn, beat: beat, column: column, bar: bar,
                      beatNo: beatNo, elapsed: Int64(floor(frames)), runElapsed: Int64(floor(Double(pos.runPlayedFrames) / Double(max(rate, 1)))),
                      timerLeftSeconds: leftSeconds, timerLeftBars: leftBars, ball: ball, preset: pos.preset,
                      microBpm: pos.microBpm)
    }
}

/// The values the screen draws, each one published on its own, so a frame redraws only what changed
/// in it. "v" is the newest Visual from the follower; "rest" is what is shown while no run is
/// followed: idle, or what Keep after stop holds (TM-9).
@MainActor
public final class VisualModel: ObservableObject {
    @Published public private(set) var active = false
    @Published public private(set) var countIn: String?
    @Published public private(set) var beat = -1
    @Published public private(set) var column = -1
    @Published public private(set) var bar: Int64 = 1
    @Published public private(set) var beatNo = 1
    @Published public private(set) var elapsed: Int64 = 0
    @Published public private(set) var runElapsed: Int64 = 0
    @Published public private(set) var timerLeftSeconds: Int64?
    @Published public private(set) var timerLeftBars: Int64?
    @Published public private(set) var ball: Double = 0
    @Published public private(set) var preset = 0
    @Published public private(set) var microBpm: Int64 = 0
    /// The flash: the time of the last click that flashes, its colour and how long it fades.
    @Published public private(set) var flashAt: Int64 = 0
    @Published public private(set) var flashColour: ColourName?
    @Published public private(set) var flashDurationMs = 150
    /// The rhythm editor's playhead, as a beat index, for following it (UI-SPEC §4.1).
    @Published public private(set) var playheadBeat = -1

    public private(set) var v = Visual()
    public var rest = Visual()

    public init() {}

    /// The follower's: kept, not drawn.
    public func update(_ value: Visual) {
        v = value
    }

    /// Drawn: each value published when it changed.
    public func publish(_ value: Visual) {
        v = value
        if active != value.active { active = value.active }
        if countIn != value.countIn { countIn = value.countIn }
        if beat != value.beat { beat = value.beat }
        if column != value.column { column = value.column }
        if bar != value.bar { bar = value.bar }
        if beatNo != value.beatNo { beatNo = value.beatNo }
        if elapsed != value.elapsed { elapsed = value.elapsed }
        if runElapsed != value.runElapsed { runElapsed = value.runElapsed }
        if timerLeftSeconds != value.timerLeftSeconds { timerLeftSeconds = value.timerLeftSeconds }
        if timerLeftBars != value.timerLeftBars { timerLeftBars = value.timerLeftBars }
        if ball != value.ball { ball = value.ball }
        if preset != value.preset { preset = value.preset }
        if microBpm != value.microBpm { microBpm = value.microBpm }
        let head = (value.pos == nil || value.countIn != nil || value.pos?.state == Position.ended) ? -1 : (value.pos?.beat ?? -1)
        if playheadBeat != head { playheadBeat = head }
    }

    /// A click that flashes the screen (PREFERENCES *Screen flash*).
    public func flash(_ colour: ColourName?, at millis: Int64, durationMs: Int) {
        flashAt = millis
        flashColour = colour
        flashDurationMs = durationMs
    }
}
