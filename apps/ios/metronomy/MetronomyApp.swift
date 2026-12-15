// The app's entry: the engine, the platform and the one controller (BG-1), the Live Activity's
// buttons, and the .metronomy file opened from outside (DP-2).

import MetronomyCore
import SwiftUI
import UIKit

@main
struct MetronomyApp: App {
    private let engine: TickwaveEngine
    private let platform: Platform
    @StateObject private var controller: AppController

    init() {
        let engine = TickwaveEngine()
        let platform = Platform()
        self.engine = engine
        self.platform = platform
        let controller: AppController
        do {
            controller = try AppController(engine: engine, platform: platform,
                                           libraryPath: Paths.library, supportDirectory: Paths.support)
        } catch {
            // The library could not be opened: a temporary one keeps the metronome usable.
            controller = try! AppController(engine: engine, platform: platform,
                                            libraryPath: ":memory:", supportDirectory: Paths.support)
        }
        platform.controller = controller
        platform.engine = engine
        _controller = StateObject(wrappedValue: controller)
        controller.boot()

        // A button of the Live Activity runs here, in the app's process (ADR-0064).
        PlaybackBridge.handler = { [weak controller] action in
            guard let controller, let value = PlaybackAction(rawValue: action) else { return }
            controller.onPlaybackAction(value)
        }
        // The app is going away: a metronome still clicking is the worst possible bug.
        NotificationCenter.default.addObserver(forName: UIApplication.willTerminateNotification,
                                               object: nil, queue: .main) { _ in
            Task { @MainActor in
                controller.shutdown()
                platform.shutdown()
            }
        }
    }

    var body: some Scene {
        WindowGroup {
            AppRoot(app: controller, visual: controller.visual)
                .onOpenURL { url in open(url) }
        }
    }

    /// A .metronomy file opened with the app: it opens Menu > General, where the import shows.
    private func open(_ url: URL) {
        let scoped = url.startAccessingSecurityScopedResource()
        defer { if scoped { url.stopAccessingSecurityScopedResource() } }
        controller.importFile(name: url.lastPathComponent, data: try? Data(contentsOf: url))
    }
}
