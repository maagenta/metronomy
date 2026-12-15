// Where the music is at a frame (ENGINE §7): tickwave_sync's Position (ADR-0045), with the mark's own
// fields, and what the app asks of tickwave and its output (ENGINE §2). The app's TickwaveEngine
// implements it; a fake implements it in the tests.

import Foundation

public struct Position: Equatable, Sendable {
    public static let playing = 0
    public static let paused = 1
    public static let ended = 2
    /// How many values tws_position writes.
    public static let count = 15

    public var state: Int
    public var tick: Int64
    public var bar: Int64
    public var beat: Int
    public var cell: Int
    public var beatTick: Int64
    public var cellTick: Int64
    public var sounds: Int
    public var muted: Bool
    public var microBpm: Int64
    public var playedFrames: Int64
    public var runPlayedFrames: Int64
    public var preset: Int
    public var countInBar: Int
    public var markFrame: Int64

    public init(values: [Double]) {
        func int(_ index: Int) -> Int { index < values.count ? Int(values[index]) : 0 }
        func long(_ index: Int) -> Int64 { index < values.count ? Int64(values[index]) : 0 }
        state = int(0)
        tick = long(1)
        bar = long(2)
        beat = int(3)
        cell = int(4)
        beatTick = long(5)
        cellTick = long(6)
        sounds = int(7)
        muted = int(8) != 0
        microBpm = long(9)
        playedFrames = long(10)
        runPlayedFrames = long(11)
        preset = int(12)
        countInBar = int(13)
        markFrame = long(14)
    }
}

/// A preset as tickwave plays it: no id, name, mode or speed trainer (ADR-0055).
public struct EnginePreset: Equatable, Sendable {
    public var pattern: String
    public var tempo: Int64
    public var countIn: CountIn
    public var timer: TimerSpec
    public var mute: MuteSpec?

    public init(pattern: String, tempo: Int64, countIn: CountIn, timer: TimerSpec, mute: MuteSpec?) {
        self.pattern = pattern
        self.tempo = tempo
        self.countIn = countIn
        self.timer = timer
        self.mute = mute
    }
}

/// When a preset starts (PROPERTIES §7.1).
public enum At: Int, Sendable {
    case endOfBar = 0
    case endOfPreset = 1
    case now = 2
}

/// What the app needs from tickwave and its output. Everything is called from the main thread,
/// except the audio thread's own render, which is the output's.
public protocol EngineDriving: AnyObject {
    // What tickwave is told (DOMAIN §6)
    func setTempo(_ micro: Int64)
    func setTempoPercent(_ percent: Int)
    func setPattern(_ pattern: String)
    func setCountIn(_ countIn: CountIn)
    func setTimer(_ timer: TimerSpec)
    func setMute(_ mute: MuteSpec?)
    func setTempoAt(_ micro: Int64, beat: Int64)
    func cancelTempoAt()
    func setMasterVolume(_ percent: Int)
    func setFader(type: Int, percent: Int)
    func cancelPending()
    func startPreset(_ preset: EnginePreset, at: At)
    func setPan(_ pan: Pan)

    var tempo: Int64 { get }
    var isRunning: Bool { get }
    var isPaused: Bool { get }
    var isPreviewing: Bool { get }
    /// The sample rate of the run.
    var runRate: Int { get }

    // The transport (ENGINE §10)
    /// Opens the output, makes sure the sound is prepared for its rate, and starts a run. False when
    /// the output cannot open: the screen says so.
    func play() async -> Bool
    func pause()
    func resume()
    func stop()
    /// Stops and closes the output now, as when the app is swept away.
    func shutdown()

    // The frame heard, and where the music is (ENGINE §7)
    /// The run's frame heard at "nowNanos" (the clock of the display link), the latency offset
    /// taken off; nil before a run.
    func frameHeard(nowNanos: Int64) -> Int64?
    func positionAt(frame: Int64) -> Position?
    /// The newest mark, at its own frame: for what reacts to a change, without waiting to hear it.
    func newest() -> Position?
    /// The Ended mark of the run: what Keep after stop holds (TM-9).
    func lastEnded() -> Position?

    // The sound (ADR-0028, ADR-0031, ADR-0038)
    func setSound(_ spec: SoundSpec, onReady: @escaping () -> Void)
    /// A preview, only while stopped (ADR-0023): one role (0, 1, 2) or the set (nil).
    func preview(_ spec: SoundSpec, type: Int?)

    /// The audio buffer preference: it applies the next time the output opens.
    var bufferProfile: BufferProfile { get set }
    /// The latency offset of the output in use, in milliseconds, taken off the frame heard (EN-5).
    var latencyOffsetMs: Int { get set }
}
