// What the Live Activity shows (ADR-0064). Every word comes from the app's catalog, worked out in
// the app and handed over here, so the widget writes no text of its own (ADR-0050).

import ActivityKit
import Foundation

struct PlaybackAttributes: ActivityAttributes {
    /// One control of the Live Activity: what it does, and the words the app gave it.
    struct Button: Codable, Hashable, Sendable {
        var action: String
        var label: String
        var systemImage: String
    }

    struct ContentState: Codable, Hashable, Sendable {
        /// "120 BPM", or the item's name in live mode.
        var title: String
        /// "4 beats per bar · Metronome", or "With the band · 2 / 5 · 74 BPM".
        var text: String
        /// "Playing" or "Paused".
        var status: String
        /// What the compact Dynamic Island shows: the tempo's number, or the item's place.
        var compact: String = ""
        var buttons: [Button]
    }
}
