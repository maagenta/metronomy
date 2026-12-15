// Vibration (SN-8, PREFERENCES *Vibration*): a pulse with each click of the accent sound and of the
// beat sound; the subdivision never pulses. Core Haptics has no duration to speak of, so the
// 30 ms and 15 ms of the Android app become a strong and a lighter tap of the same strength.

import CoreHaptics
import MetronomyCore
import UIKit

final class Haptics {
    private var engine: CHHapticEngine?
    private var players: [Int: CHHapticPatternPlayer] = [:]
    private let fallback = UIImpactFeedbackGenerator(style: .medium)
    private let light = UIImpactFeedbackGenerator(style: .light)

    /// A device with a motor. The rows of Preferences show only where this is true.
    let available: Bool = CHHapticEngine.capabilitiesForHardware().supportsHaptics
    /// Core Haptics varies the strength of a tap.
    let hasStrength = true

    func pulse(sounds: Int, prefs: Prefs, microBpm: Int64) {
        guard prefs.vibrationMode != .off, available else { return }
        let level: Float
        if sounds & Int(Pattern.accent) != 0 {
            level = 1.0
        } else if sounds & Int(Pattern.beat) != 0 {
            level = 0.6
        } else {
            return
        }
        let strength: Float
        switch prefs.vibrationStrength {
        case .light: strength = 0.33
        case .medium: strength = 0.67
        case .strong: strength = 1.0
        }
        play(intensity: level * strength)
    }

    /// A short buzz: the reset ring full, the pitch knob caught on its notch.
    func tick() {
        guard available else { return }
        play(intensity: 0.4)
    }

    private func play(intensity: Float) {
        prepare()
        guard let engine else {
            fallback.impactOccurred(intensity: CGFloat(intensity))
            return
        }
        let key = Int((intensity * 100).rounded())
        if players[key] == nil {
            let event = CHHapticEvent(eventType: .hapticTransient, parameters: [
                CHHapticEventParameter(parameterID: .hapticIntensity, value: intensity),
                CHHapticEventParameter(parameterID: .hapticSharpness, value: 0.5),
            ], relativeTime: 0)
            guard let pattern = try? CHHapticPattern(events: [event], parameters: []),
                  let player = try? engine.makePlayer(with: pattern) else { return }
            players[key] = player
        }
        try? engine.start()
        try? players[key]?.start(atTime: CHHapticTimeImmediate)
    }

    private func prepare() {
        guard engine == nil, available else { return }
        guard let made = try? CHHapticEngine() else { return }
        made.isAutoShutdownEnabled = true
        made.resetHandler = { [weak self] in
            self?.players.removeAll()
        }
        do {
            try made.start()
            engine = made
        } catch {
            engine = nil
        }
    }

    /// Called when the app stops: nothing buzzes afterwards.
    func stop() {
        engine?.stop(completionHandler: nil)
        engine = nil
        players.removeAll()
    }
}
