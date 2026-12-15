// tickwave and its RemoteIO output, as the app's EngineDriving (ADR-0041, ENGINE §2, §6, §7, §10).
// Everything here runs off the main thread except the setters, which the controller calls from it;
// the render callback is the output's own C++ and calls nothing of this file.

import Foundation
import MetronomyCore
import Tickwave

final class TickwaveEngine: EngineDriving {
    private let m: OpaquePointer
    private let output: OpaquePointer
    private let bank: SoundBank
    private let session: AudioSession
    /// Serialises what is said to tickwave, so a sound being prepared in the background and a
    /// setter on the main thread never run at once.
    private let lock = NSLock()
    /// Preparing a sound, opening the output and starting a run: one at a time, in order.
    private let queue = DispatchQueue(label: "uk.coko.forge.metronomy.engine")

    private var spec: SoundSpec?
    private var prepared: (spec: SoundSpec, rate: Int)?
    private var closeWork: DispatchWorkItem?
    /// An interruption closed the output in the middle of a run: Resume opens it again first.
    /// Read and written under `lock`.
    private var unitStale = false

    var bufferProfile: BufferProfile = .balanced {
        didSet { session.configure(buffer: bufferProfile) }
    }

    var latencyOffsetMs: Int = 0

    init(bank: SoundBank = SoundBank(), session: AudioSession = .shared) {
        self.bank = bank
        self.session = session
        // tickwave answers null only when its own constructor throws (out of memory). Without it
        // there is no metronome at all, and an app that silently does nothing would be worse.
        guard let metronome = tw_create() else {
            fatalError("tickwave: the metronome could not be created")
        }
        m = metronome
        output = twi_create(metronome)
        session.configure(buffer: bufferProfile)
    }

    deinit {
        twi_destroy(output)
        tw_destroy(m)
    }

    @discardableResult
    private func locked<T>(_ body: () -> T) -> T {
        lock.lock()
        defer { lock.unlock() }
        return body()
    }

    // MARK: What tickwave is told (DOMAIN §6)

    func setTempo(_ micro: Int64) { locked { tw_set_tempo(m, Double(micro)) } }

    func setTempoPercent(_ percent: Int) { locked { tw_set_tempo_percent(m, Int32(percent)) } }

    func setPattern(_ pattern: String) { locked { pattern.withCString { tw_set_pattern(m, $0) } } }

    func setCountIn(_ countIn: CountIn) {
        locked { tw_set_count_in(m, countIn.enabled ? 1 : 0, countIn.unit == .bars ? 0 : 1, Int32(countIn.n)) }
    }

    func setTimer(_ timer: TimerSpec) {
        locked {
            tw_set_timer(m, timer.enabled ? 1 : 0, timer.unit == .bars ? 0 : 1,
                         Int32(timer.bars), Int32(timer.seconds))
        }
    }

    func setMute(_ mute: MuteSpec?) {
        locked {
            guard let mute else {
                tw_set_mute(m, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0)
                return
            }
            tw_set_mute(m, mute.enabled ? 1 : 0,
                        mute.regularBars.enabled ? 1 : 0, Int32(mute.regularBars.playBars),
                        Int32(mute.regularBars.muteBars),
                        mute.randomBars.enabled ? 1 : 0, Int32(mute.randomBars.percent),
                        Int32(mute.randomBars.increaseOverSeconds),
                        mute.randomBeats.enabled ? 1 : 0, Int32(mute.randomBeats.percent),
                        Int32(mute.randomBeats.increaseOverSeconds),
                        mute.seed != nil ? 1 : 0, Double(mute.seed ?? 0))
        }
    }

    func setTempoAt(_ micro: Int64, beat: Int64) { locked { tw_set_tempo_at(m, Double(micro), Double(beat)) } }

    func cancelTempoAt() { locked { tw_cancel_tempo_at(m) } }

    func setMasterVolume(_ percent: Int) { locked { tw_set_master_volume(m, Int32(percent)) } }

    func setFader(type: Int, percent: Int) { locked { tw_set_mixer_fader(m, Int32(type), Int32(percent)) } }

    func cancelPending() { locked { tw_cancel_pending(m) } }

    func startPreset(_ preset: EnginePreset, at: At) {
        let mute = preset.mute
        locked {
            preset.pattern.withCString { text in
                tw_start_preset(m, text, Double(preset.tempo),
                                preset.countIn.enabled ? 1 : 0, preset.countIn.unit == .bars ? 0 : 1,
                                Int32(preset.countIn.n),
                                preset.timer.enabled ? 1 : 0, preset.timer.unit == .bars ? 0 : 1,
                                Int32(preset.timer.bars), Int32(preset.timer.seconds),
                                (mute?.enabled ?? false) ? 1 : 0,
                                (mute?.regularBars.enabled ?? false) ? 1 : 0,
                                Int32(mute?.regularBars.playBars ?? 0), Int32(mute?.regularBars.muteBars ?? 0),
                                (mute?.randomBars.enabled ?? false) ? 1 : 0,
                                Int32(mute?.randomBars.percent ?? 0),
                                Int32(mute?.randomBars.increaseOverSeconds ?? 0),
                                (mute?.randomBeats.enabled ?? false) ? 1 : 0,
                                Int32(mute?.randomBeats.percent ?? 0),
                                Int32(mute?.randomBeats.increaseOverSeconds ?? 0),
                                Int32(at.rawValue))
            }
        }
    }

    func setPan(_ pan: Pan) { twi_set_pan(output, pan.gains.left, pan.gains.right) }

    var tempo: Int64 { locked { Int64(tw_get_tempo(m)) } }
    var isRunning: Bool { locked { tw_is_running(m) != 0 } }
    var isPaused: Bool { locked { tw_is_paused(m) != 0 } }
    var isPreviewing: Bool { locked { tw_is_previewing(m) != 0 } }

    var runRate: Int {
        let rate = twi_run_rate(output)
        return rate > 0 ? Int(rate.rounded()) : Int(session.sampleRate.rounded())
    }

    // MARK: The transport (ENGINE §10)

    /// Opens the output at the hardware's own rate, makes sure the sound is prepared for it, and
    /// starts a run. False when the output cannot open: the screen says so.
    func play() async -> Bool {
        await withCheckedContinuation { continuation in
            queue.async { [weak self] in
                continuation.resume(returning: self?.start() ?? false)
            }
        }
    }

    private func start() -> Bool {
        guard session.activate() else { return false }
        let rate = Int(session.readSampleRate().rounded())
        guard rate > 0, open(rate: rate) else { return false }
        closeWork?.cancel()
        closeWork = nil
        guard let spec = locked({ self.spec }) else { return false }
        prepare(spec, rate: rate)
        twi_play(output)
        return true
    }

    private func open(rate: Int) -> Bool {
        locked { unitStale = false }
        if twi_is_open(output) == 1 {
            if Int(twi_rate(output).rounded()) == rate { return true }
            // A new route brought a new rate: the unit is opened again and the sound prepared for it.
            twi_close(output)
        }
        var status: Int32 = 0
        guard twi_open(output, Double(rate), &status) == 1 else { return false }
        twi_set_latency(output, session.readOutputLatency(), session.readIOBufferDuration())
        return true
    }

    /// The audio session is asked to become active on this queue, never on the caller's thread: the
    /// audio server can take its time to answer, and the screen must not wait for it.
    func requestAudioFocus() {
        queue.async { [session] in _ = session.activate() }
    }

    func pause() { locked { twi_pause(output) } }

    func resume() {
        guard locked({ unitStale }) else {
            locked { twi_resume(output) }
            return
        }
        // After an interruption the session and the unit are opened again first, on the queue, so
        // the screen never waits for the audio server nor for a unit that no longer renders.
        queue.async { [weak self] in
            guard let self else { return }
            guard self.session.activate() else { return }
            let rate = Int(self.session.readSampleRate().rounded())
            guard rate > 0, self.open(rate: rate) else { return }
            // The route may have changed during the interruption, and with it the rate.
            if let spec = self.locked({ self.spec }) { self.prepare(spec, rate: rate) }
            self.locked { twi_resume(self.output) }
        }
    }

    /// A call, Siri or an alarm took the audio: the system stopped the output and the session.
    /// The unit is closed at once (it would never render again, and a pause handed to it would wait
    /// for a callback that never comes); the run stays in tickwave, for Resume.
    func interrupted() {
        locked {
            guard twi_is_open(output) == 1 else { return }
            twi_close(output)
            unitStale = tw_is_running(m) != 0
        }
        session.interrupted()
    }

    func stop() {
        // closeWork belongs to the queue: it is cancelled there, never from the caller's thread.
        queue.async { [weak self] in
            self?.closeWork?.cancel()
            self?.closeWork = nil
        }
        locked {
            twi_stop(output)
            twi_close(output)
        }
    }

    /// The app is going away: nothing may still be clicking.
    func shutdown() {
        stop()
        session.deactivate()
    }

    // MARK: The frame heard, and where the music is (ENGINE §7)

    func frameHeard(nowNanos: Int64) -> Int64? {
        let heard = twi_frame_heard(output, Double(nowNanos) / 1_000_000_000.0)
        guard heard >= 0 else { return nil }
        // The latency offset preference moves the visuals, never the clicks (EN-5).
        let rate = Double(max(runRate, 1))
        let shifted = heard - Double(latencyOffsetMs) / 1000.0 * rate
        return Int64(max(0, shifted).rounded(.down))
    }

    func positionAt(frame: Int64) -> Position? {
        var values = [Double](repeating: 0, count: Position.count)
        let found = values.withUnsafeMutableBufferPointer { buffer in
            twi_position(output, Double(frame), buffer.baseAddress)
        }
        return found == 1 ? Position(values: values) : nil
    }

    func newest() -> Position? {
        var values = [Double](repeating: 0, count: Position.count)
        let found = values.withUnsafeMutableBufferPointer { buffer in
            twi_newest(output, buffer.baseAddress)
        }
        return found == 1 ? Position(values: values) : nil
    }

    func lastEnded() -> Position? {
        var values = [Double](repeating: 0, count: Position.count)
        let found = values.withUnsafeMutableBufferPointer { buffer in
            twi_last_ended(output, buffer.baseAddress)
        }
        return found == 1 ? Position(values: values) : nil
    }

    // MARK: The sound (ADR-0028, ADR-0031, ADR-0038)

    func setSound(_ spec: SoundSpec, onReady: @escaping () -> Void) {
        locked { self.spec = spec }
        queue.async { [weak self] in
            guard let self else {
                onReady()
                return
            }
            self.prepare(spec, rate: Int(self.session.readSampleRate().rounded()))
            onReady()
        }
    }

    /// A preview, only while stopped (ADR-0023): one role (0, 1, 2) or the set (nil). The output
    /// is opened for it and closed again once it has sounded.
    func preview(_ spec: SoundSpec, type: Int?) {
        queue.async { [weak self] in
            guard let self else { return }
            guard self.session.activate() else { return }
            let rate = Int(self.session.readSampleRate().rounded())
            guard rate > 0, self.open(rate: rate) else { return }
            let samples = self.bank.samples(for: spec)
            guard let accent = samples[0], let beat = samples[1], let sub = samples[2] else { return }
            self.locked {
                if let type {
                    tw_preview(self.m, Int32(rate),
                               accent, spec.accent.hz, 1.0, Double(spec.accent.lengthMs),
                               beat, spec.beat.hz, 1.0, Double(spec.beat.lengthMs),
                               sub, spec.subdivision.hz, 1.0, Double(spec.subdivision.lengthMs),
                               Int32(type))
                } else {
                    tw_preview_set(self.m, Int32(rate),
                                   accent, spec.accent.hz, 1.0, Double(spec.accent.lengthMs),
                                   beat, spec.beat.hz, 1.0, Double(spec.beat.lengthMs),
                                   sub, spec.subdivision.hz, 1.0, Double(spec.subdivision.lengthMs))
                }
            }
            self.scheduleClose()
        }
    }

    /// The route changed (PREFERENCES-1 §2): a new output can bring a new rate, and the sound is
    /// prepared again for it. A run goes on.
    func routeChanged() {
        queue.async { [weak self] in
            guard let self else { return }
            let rate = Int(self.session.readSampleRate().rounded())
            guard rate > 0, self.open(rate: rate) else { return }
            guard self.locked({ tw_is_running(self.m) != 0 }), let spec = self.locked({ self.spec }) else { return }
            self.prepare(spec, rate: rate)
        }
    }

    private func prepare(_ spec: SoundSpec, rate: Int) {
        if let prepared, prepared.spec == spec, prepared.rate == rate { return }
        let samples = bank.samples(for: spec)
        guard let accent = samples[0], let beat = samples[1], let sub = samples[2] else { return }
        let saved = try? Data(contentsOf: Paths.prepared)
        var result: Int32 = 0
        if let saved, !saved.isEmpty {
            result = saved.withUnsafeBytes { raw -> Int32 in
                let bytes = raw.bindMemory(to: UInt8.self)
                return tw_set_sound_saved(m, Int32(rate),
                                          accent, spec.accent.hz, 1.0, Double(spec.accent.lengthMs),
                                          beat, spec.beat.hz, 1.0, Double(spec.beat.lengthMs),
                                          sub, spec.subdivision.hz, 1.0, Double(spec.subdivision.lengthMs),
                                          bytes.baseAddress, Int32(saved.count))
            }
        } else {
            result = tw_set_sound(m, Int32(rate),
                                  accent, spec.accent.hz, 1.0, Double(spec.accent.lengthMs),
                                  beat, spec.beat.hz, 1.0, Double(spec.beat.lengthMs),
                                  sub, spec.subdivision.hz, 1.0, Double(spec.subdivision.lengthMs))
        }
        if result == TW_ERROR {
            // The saved bytes were refused: the sound is set as it is, and kept anew below.
            result = tw_set_sound(m, Int32(rate),
                                  accent, spec.accent.hz, 1.0, Double(spec.accent.lengthMs),
                                  beat, spec.beat.hz, 1.0, Double(spec.beat.lengthMs),
                                  sub, spec.subdivision.hz, 1.0, Double(spec.subdivision.lengthMs))
        }
        prepared = (spec, rate)
        if result != TW_OK { savePrepared() }
    }

    /// What tickwave prepared, kept for the next start (ADR-0038): a temporary name, then renamed.
    private func savePrepared() {
        var bytes: UnsafeMutablePointer<UInt8>?
        let size = tw_save_prepared(m, &bytes)
        guard size > 0, let bytes else {
            if let bytes { tw_free(bytes) }
            return
        }
        let data = Data(bytes: bytes, count: Int(size))
        tw_free(bytes)
        Paths.writeAtomically(data, to: Paths.prepared)
    }

    private func scheduleClose(after seconds: Double = 3.0) {
        closeWork?.cancel()
        let work = DispatchWorkItem { [weak self] in
            guard let self else { return }
            if self.locked({ tw_is_running(self.m) != 0 }) { return }
            if self.locked({ tw_is_previewing(self.m) != 0 }) {
                self.scheduleClose(after: 1.0)
                return
            }
            self.locked { twi_close(self.output) }
            self.session.deactivate()
        }
        closeWork = work
        queue.asyncAfter(deadline: .now() + seconds, execute: work)
    }
}
