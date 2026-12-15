// The doubles the controller's tests run against: an engine that records what it is told, a platform
// that records what it is asked, and a temporary directory for the database and the JSON files.

import Foundation
@testable import MetronomyCore

func makeTemporaryDirectory() -> URL {
    let url = FileManager.default.temporaryDirectory
        .appendingPathComponent("metronomy-tests-" + UUID().uuidString)
    try? FileManager.default.createDirectory(at: url, withIntermediateDirectories: true)
    return url
}

// Not actor-isolated, like the real engine: the controller calls it from the main thread and its
// sound loader answers from a background queue.
final class FakeEngine: EngineDriving {
    var tempo: Int64 = Metronomy.tempoDefault
    var isRunning = false
    var isPaused = false
    var isPreviewing = false
    var runRate = 48000
    var bufferProfile: BufferProfile = .balanced
    var latencyOffsetMs = 0

    var pattern = ""
    var tempoPercent = 100
    var countIn = CountIn()
    var timer = TimerSpec()
    var mute: MuteSpec?
    var masterVolume = 100
    var faders = [100, 100, 100]
    var pan = Pan.center
    var pendingTempoAt: (micro: Int64, beat: Int64)?
    var startedPresets: [(EnginePreset, At)] = []
    var playResult = true
    var sound: SoundSpec?
    var previews: [(SoundSpec, Int?)] = []
    var stopCount = 0
    var pauseCount = 0
    var resumeCount = 0
    var cancelPendingCount = 0
    var cancelTempoAtCount = 0
    var newestPosition: Position?
    var lastEndedPosition: Position?
    var positions: [Int64: Position] = [:]
    var frameHeardValue: Int64?

    func setTempo(_ micro: Int64) { tempo = micro }
    func setTempoPercent(_ percent: Int) { tempoPercent = percent }
    func setPattern(_ pattern: String) { self.pattern = pattern }
    func setCountIn(_ countIn: CountIn) { self.countIn = countIn }
    func setTimer(_ timer: TimerSpec) { self.timer = timer }
    func setMute(_ mute: MuteSpec?) { self.mute = mute }
    func setTempoAt(_ micro: Int64, beat: Int64) { pendingTempoAt = (micro, beat) }
    func cancelTempoAt() { pendingTempoAt = nil; cancelTempoAtCount += 1 }
    func setMasterVolume(_ percent: Int) { masterVolume = percent }
    func setFader(type: Int, percent: Int) { faders[type] = percent }
    func cancelPending() { cancelPendingCount += 1 }
    func startPreset(_ preset: EnginePreset, at: At) { startedPresets.append((preset, at)) }
    func setPan(_ pan: Pan) { self.pan = pan }

    func play() async -> Bool {
        isRunning = playResult
        return playResult
    }

    func pause() { isPaused = true; pauseCount += 1 }
    func resume() { isPaused = false; resumeCount += 1 }
    func stop() { isRunning = false; stopCount += 1 }
    func shutdown() { isRunning = false }

    func frameHeard(nowNanos: Int64) -> Int64? {
        guard isRunning else { return nil }
        return frameHeardValue ?? 0
    }

    func positionAt(frame: Int64) -> Position? { positions[frame] ?? newestPosition }
    func newest() -> Position? { newestPosition }
    func lastEnded() -> Position? { lastEndedPosition }

    func setSound(_ spec: SoundSpec, onReady: @escaping () -> Void) {
        sound = spec
        onReady()
    }

    func preview(_ spec: SoundSpec, type: Int?) { previews.append((spec, type)) }
}

@MainActor
final class FakePlatform: PlatformServices {
    var nowMillis: Double = 0
    var nowNanos: Int64 = 0
    var appVersionCode = 1
    var outputKind: OutputKind = .speaker
    var vibrationAvailable = true
    var vibrationHasStrength = true
    var announced: [String] = []
    var vibrations: [Int] = []
    var focusRequests = 0
    var focusAbandons = 0
    var playbackBegins = 0
    var playbackEnds = 0
    var playbackChanges = 0
    var onOutputs: (() -> Void)?
    var onLock: (() -> Void)?
    var onInterrupted: (() -> Void)?

    func text(_ key: String, _ args: [CVarArg]) -> String {
        args.isEmpty ? key : key + "(" + args.map { String(describing: $0) }.joined(separator: ",") + ")"
    }

    func plural(_ key: String, _ n: Int) -> String { key + "(" + n.description + ")" }
    func announce(_ text: String) { announced.append(text) }
    func watchOutputs(_ onChange: @escaping () -> Void) { onOutputs = onChange }
    func watchScreenLock(_ onLock: @escaping () -> Void) { self.onLock = onLock }
    func watchInterruptions(_ onInterrupted: @escaping () -> Void) { self.onInterrupted = onInterrupted }
    func requestAudioFocus() { focusRequests += 1 }
    func abandonAudioFocus() { focusAbandons += 1 }
    func beginPlayback() { playbackBegins += 1 }
    func endPlayback() { playbackEnds += 1 }
    func playbackChanged() { playbackChanges += 1 }
    func vibrate(sounds: Int, prefs: Prefs, rate: Int, microBpm: Int64) { vibrations.append(sounds) }
    func vibrateTick() {}
}

/// A Position as tickwave_sync writes it: the 15 values in order.
func makePosition(state: Int = Position.playing,
                  tick: Int64,
                  bar: Int64 = 0,
                  beat: Int = 0,
                  cell: Int = 0,
                  beatTick: Int64? = nil,
                  cellTick: Int64 = 0,
                  sounds: Int = 2,
                  muted: Bool = false,
                  microBpm: Int64 = 120 * Metronomy.micro,
                  playedFrames: Int64 = 0,
                  runPlayedFrames: Int64 = 0,
                  preset: Int = 0,
                  countInBar: Int = 0,
                  markFrame: Int64 = 0) -> Position {
    let values: [Double] = [
        Double(state), Double(tick), Double(bar), Double(beat), Double(cell),
        Double(beatTick ?? tick), Double(cellTick), Double(sounds), muted ? 1 : 0,
        Double(microBpm), Double(playedFrames), Double(runPlayedFrames), Double(preset),
        Double(countInBar), Double(markFrame),
    ]
    return Position(values: values)
}

func makePreset(name: String, tempo: Int64 = 120 * Metronomy.micro, pattern: String = "[a, b, b, b]") -> Preset {
    Preset(id: Metronomy.newId(), name: name, mode: .standard, tempo: tempo,
           pattern: Pattern.tryParse(pattern) ?? Pattern.standard())
}
