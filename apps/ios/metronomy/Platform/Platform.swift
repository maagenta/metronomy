// What the app does that needs the platform (ADR-0041, ADR-0050): the catalog's strings, the clock
// of the display link, VoiceOver, the audio session's focus and interruptions, the Live Activity
// and the vibration.

import AVFoundation
import MetronomyCore
import QuartzCore
import UIKit

@MainActor
final class Platform: PlatformServices {
    private let session = AudioSession.shared
    private let haptics = Haptics()
    private let liveActivity = LiveActivityController()
    private var onOutputs: (() -> Void)?
    private var onLock: (() -> Void)?
    private var onInterruption: (() -> Void)?
    private var announcementTask: Task<Void, Never>?

    weak var controller: AppController?
    weak var engine: TickwaveEngine?

    init() {
        AppFonts.register()
        observe()
        // The route is read away from the main thread, which never waits for the audio server; when
        // it turns out to be another kind of output, the controller is told as if the route changed.
        session.refresh { [weak self] kind in
            Task { @MainActor in
                guard let self, let controller = self.controller, controller.outputKind != kind else { return }
                self.onOutputs?()
            }
        }
    }

    // MARK: The strings of the catalog (ADR-0050)

    func text(_ key: String, _ args: [CVarArg]) -> String {
        let format = NSLocalizedString(key, comment: "")
        guard !args.isEmpty else { return format }
        return String(format: format, arguments: args)
    }

    func plural(_ key: String, _ n: Int) -> String {
        String.localizedStringWithFormat(NSLocalizedString(key, comment: ""), n)
    }

    // MARK: VoiceOver

    /// What changes is announced, never the beat; changes close together announce the last one.
    func announce(_ text: String) {
        announcementTask?.cancel()
        announcementTask = Task { @MainActor in
            try? await Task.sleep(nanoseconds: 150_000_000)
            guard !Task.isCancelled else { return }
            UIAccessibility.post(notification: .announcement, argument: text)
        }
    }

    // MARK: The clock

    /// CACurrentMediaTime, the clock of CADisplayLink's timestamps and of the output's host times.
    var nowMillis: Double { CACurrentMediaTime() * 1000.0 }
    var nowNanos: Int64 { Int64(CACurrentMediaTime() * 1_000_000_000.0) }

    var appVersionCode: Int {
        Int(Bundle.main.object(forInfoDictionaryKey: "CFBundleVersion") as? String ?? "") ?? 1
    }

    // MARK: The audio session

    var outputKind: OutputKind { session.outputKind }

    func watchOutputs(_ onChange: @escaping () -> Void) { onOutputs = onChange }
    func watchScreenLock(_ onLock: @escaping () -> Void) { self.onLock = onLock }
    func watchInterruptions(_ onInterrupted: @escaping () -> Void) { onInterruption = onInterrupted }

    func requestAudioFocus() {
        let prefs = controller?.s.prefs
        session.mixWithOthers = prefs?.ignoreAudioFocus ?? true
        session.configure(buffer: prefs?.audioBufferProfile ?? .balanced)
        // Activating waits for the audio server, which can take its time: the engine's queue does it,
        // so that the screen never waits (the run activates the session itself as well).
        engine?.requestAudioFocus()
    }

    func abandonAudioFocus() { session.deactivate() }

    private func observe() {
        let center = NotificationCenter.default
        center.addObserver(forName: AVAudioSession.routeChangeNotification, object: nil, queue: .main) { [weak self] _ in
            Task { @MainActor in
                guard let self else { return }
                // The new route is read first, so that everything told afterwards uses it.
                self.session.refresh { [weak self] _ in
                    Task { @MainActor in
                        guard let self else { return }
                        // A new route can bring a new rate: the output is opened again at it.
                        self.engine?.routeChanged()
                        self.onOutputs?()
                    }
                }
            }
        }
        center.addObserver(forName: AVAudioSession.interruptionNotification, object: nil, queue: .main) { [weak self] note in
            let raw = note.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt
            guard raw == AVAudioSession.InterruptionType.began.rawValue else { return }
            Task { @MainActor in
                self?.engine?.interrupted()
                self?.onInterruption?()
            }
        }
        center.addObserver(forName: UIApplication.protectedDataWillBecomeUnavailableNotification,
                            object: nil, queue: .main) { [weak self] _ in
            Task { @MainActor in self?.onLock?() }
        }
    }

    // MARK: Playback: the screen, and the Live Activity

    func beginPlayback() {
        UIApplication.shared.isIdleTimerDisabled = controller?.s.prefs.keepScreenAwake ?? false
        liveActivity.start(content())
    }

    func endPlayback() {
        UIApplication.shared.isIdleTimerDisabled = false
        liveActivity.end()
    }

    func playbackChanged() { liveActivity.update(content()) }

    /// What the Live Activity shows: the words of the catalog, worked out here (UI-SPEC §7).
    private func content() -> PlaybackAttributes.ContentState {
        let name = text("app_name", [])
        guard let c = controller else {
            return PlaybackAttributes.ContentState(title: name, text: "", status: text("notification_playing", []),
                                                   buttons: [])
        }
        let s = c.s
        let paused = s.transport == .paused
        let status = text(paused ? "paused" : "notification_playing", [])
        let pauseLabel = text(paused ? "play" : "pause", [])
        let pauseImage = paused ? "play.fill" : "pause.fill"
        if c.isLive, let live = s.ui.live, let setlist = c.live.setlist() {
            let items = c.live.presets()
            let item = c.live.current()
            let bpm = Int((Double(item?.tempo ?? 0) / Double(Metronomy.micro)).rounded())
            let line = text("notification_live", [setlist.name, (live.index + 1).description,
                                                  items.count.description, bpm.description])
            return PlaybackAttributes.ContentState(
                title: item?.name ?? setlist.name,
                text: line,
                status: status,
                compact: "\(live.index + 1)/\(items.count)",
                buttons: [
                    .init(action: PlaybackAction.previous.rawValue, label: text("previous_item", []),
                          systemImage: "backward.end.fill"),
                    .init(action: PlaybackAction.pause.rawValue, label: pauseLabel, systemImage: pauseImage),
                    .init(action: PlaybackAction.next.rawValue, label: text("next_item", []),
                          systemImage: "forward.end.fill"),
                    .init(action: PlaybackAction.stop.rawValue, label: text("stop", []), systemImage: "stop.fill"),
                ])
        }
        let bpm = c.shownBpm()
        let title = s.prefs.showBpmInNotification ? text("tempo_bpm", [bpm]) : status
        let tab = text(s.state.mode == .advanced ? "tab_pattern" : "tab_metronome", [])
        let line = plural("beats_per_bar", c.patternPlaying().beatsPerBar) + " · " + tab
        return PlaybackAttributes.ContentState(
            title: title,
            text: line,
            status: status,
            compact: bpm.description,
            buttons: [
                .init(action: PlaybackAction.minus.rawValue, label: text("action_tempo_down_5", []),
                      systemImage: "minus"),
                .init(action: PlaybackAction.pause.rawValue, label: pauseLabel, systemImage: pauseImage),
                .init(action: PlaybackAction.plus.rawValue, label: text("action_tempo_up_5", []),
                      systemImage: "plus"),
                .init(action: PlaybackAction.stop.rawValue, label: text("stop", []), systemImage: "stop.fill"),
            ])
    }

    // MARK: Vibration

    var vibrationAvailable: Bool { haptics.available }
    var vibrationHasStrength: Bool { haptics.hasStrength }

    func vibrate(sounds: Int, prefs: Prefs, rate: Int, microBpm: Int64) {
        haptics.pulse(sounds: sounds, prefs: prefs, microBpm: microBpm)
    }

    func vibrateTick() { haptics.tick() }

    /// The app is going away: the engine stops, and nothing buzzes.
    func shutdown() {
        haptics.stop()
        session.deactivate()
        Midi.shared.setEnabled(false)
    }
}
