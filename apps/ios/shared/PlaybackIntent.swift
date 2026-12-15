// The buttons of the Live Activity (ADR-0064): they run in the app's process, so a tap pauses,
// changes the tempo or stops while another app is in front.

import AppIntents
import Foundation

/// Set by the app when it starts; the widget's own process has none, and does nothing.
enum PlaybackBridge {
    @MainActor static var handler: ((String) -> Void)?
}

@available(iOS 17.2, *)
struct PlaybackIntent: LiveActivityIntent {
    static var title: LocalizedStringResource = "Metronomy"
    static var openAppWhenRun: Bool = false

    @Parameter(title: "Action")
    var action: String

    init() {}

    init(action: String) {
        self.action = action
    }

    @MainActor
    func perform() async throws -> some IntentResult {
        PlaybackBridge.handler?(action)
        return .result()
    }
}
