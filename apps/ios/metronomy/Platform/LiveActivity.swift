// The Live Activity (ADR-0064, UI-SPEC §7): on the lock screen and in the Dynamic Island while the
// metronome plays, with the controls that pause, change the tempo or stop.

import ActivityKit
import MetronomyCore
import UIKit

@MainActor
final class LiveActivityController {
    private var activity: Activity<PlaybackAttributes>?
    /// Counts the starts and the stops, so that a Live Activity that answers late is not kept.
    private var generation = 0

    /// Starts the Live Activity with what is playing now, or updates the one that is there.
    func start(_ state: PlaybackAttributes.ContentState) {
        guard ActivityAuthorizationInfo().areActivitiesEnabled else { return }
        if activity != nil {
            update(state)
            return
        }
        generation += 1
        let wanted = generation
        let attributes = PlaybackAttributes()
        // Activity.request waits for the system's session service, which can take its time or never
        // answer: it is asked for away from the main thread, so that Play never waits for it.
        Task.detached(priority: .userInitiated) {
            let made = try? Activity.request(attributes: attributes,
                                             content: ActivityContent(state: state, staleDate: nil))
            await MainActor.run {
                guard self.generation == wanted else {
                    if let made { Task { await made.end(nil, dismissalPolicy: .immediate) } }
                    return
                }
                self.activity = made
            }
        }
    }

    func update(_ state: PlaybackAttributes.ContentState) {
        guard let activity else { return }
        Task { await activity.update(ActivityContent(state: state, staleDate: nil)) }
    }

    /// Stop ends it; a pause keeps it (UI-SPEC §7).
    func end() {
        generation += 1
        guard let activity else { return }
        self.activity = nil
        Task { await activity.end(nil, dismissalPolicy: .immediate) }
    }
}
