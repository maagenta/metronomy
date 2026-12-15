// The audio session (ENGINE §6): playback, mixing with other apps when the user asks for it, the
// buffer preference as the preferred I/O buffer duration, the output in use and its latency.
//
// Everything that asks the audio server waits for its answer, and on a phone that has just started
// that can take seconds. The main thread never asks: it reads what was found last, which a queue
// of this file refreshes. The engine's own queue asks for the values it needs, and waits for them.

import AVFoundation
import MetronomyCore

final class AudioSession {
    static let shared = AudioSession()

    private let session = AVAudioSession.sharedInstance()
    /// Everything said to the audio server, in order.
    private let work = DispatchQueue(label: "uk.coko.forge.metronomy.audio.session")
    /// What the audio server told us last, for whoever must not wait for it.
    private let cache = NSLock()
    private var lastKind: OutputKind = .speaker
    private var lastRate: Double = 48_000
    private var mixing = true
    /// Only ever touched on `work`.
    private var isActive = false

    /// "Ignore audio focus" (PREFERENCES): the metronome plays over other apps' sound.
    var mixWithOthers: Bool {
        get { cache.withLock { mixing } }
        set { cache.withLock { mixing = newValue } }
    }

    /// The rate of the output as it was read last; it never waits for the audio server.
    var sampleRate: Double { cache.withLock { lastRate } }

    /// Which output sounds, as it was read last: one latency offset per kind (PREFERENCES).
    var outputKind: OutputKind { cache.withLock { lastKind } }

    /// Reads the output in use and its rate from the audio server, on this file's queue, and keeps
    /// them. `done` runs on the main queue with the kind of output that was found.
    func refresh(_ done: ((OutputKind) -> Void)? = nil) {
        work.async { [weak self] in
            guard let self else { return }
            let kind = Self.kind(of: self.session.currentRoute)
            let rate = self.session.sampleRate
            self.cache.withLock {
                self.lastKind = kind
                if rate > 0 { self.lastRate = rate }
            }
            guard let done else { return }
            DispatchQueue.main.async { done(kind) }
        }
    }

    /// The rate of the output now. It waits for the audio server: only the engine's queue asks.
    func readSampleRate() -> Double {
        work.sync {
            let rate = session.sampleRate
            cache.withLock { if rate > 0 { lastRate = rate } }
            return rate > 0 ? rate : 48_000
        }
    }

    /// The latencies of the output now, for when the output opens. They wait for the audio server.
    func readOutputLatency() -> Double { work.sync { session.outputLatency } }
    func readIOBufferDuration() -> Double { work.sync { session.ioBufferDuration } }

    private static func kind(of route: AVAudioSessionRouteDescription) -> OutputKind {
        switch route.outputs.first?.portType {
        case .bluetoothA2DP, .bluetoothLE, .bluetoothHFP:
            return .bluetooth
        case .headphones, .usbAudio, .lineOut, .airPlay:
            return .wired
        default:
            return .speaker
        }
    }

    /// The buffer preference applies the next time the output opens (ENGINE §6).
    func configure(buffer: BufferProfile) {
        let seconds = buffer.seconds
        work.async { [session] in try? session.setPreferredIOBufferDuration(seconds) }
    }

    @discardableResult
    func activate() -> Bool {
        work.sync {
            if isActive { return true }
            do {
                var options: AVAudioSession.CategoryOptions = []
                if mixWithOthers { options.insert(.mixWithOthers) }
                try session.setCategory(.playback, mode: .default, options: options)
                try session.setActive(true)
                isActive = true
                return true
            } catch {
                isActive = false
                return false
            }
        }
    }

    /// An interruption began: the system has made the session inactive and stopped the output, so
    /// the next activate() must really ask again.
    func interrupted() {
        work.async { [weak self] in self?.isActive = false }
    }

    func deactivate() {
        work.async { [weak self] in
            guard let self, self.isActive else { return }
            self.isActive = false
            try? self.session.setActive(false, options: [.notifyOthersOnDeactivation])
        }
    }
}
