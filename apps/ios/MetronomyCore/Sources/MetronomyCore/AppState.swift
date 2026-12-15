// One source of truth for the app (UI-SPEC §8, State): the preferences, the current state, the library
// and what is open. Screens read it and call the controller's actions. What moves with the sound
// (lights, counters) is not here but in the visual render (Visual.swift).

import Foundation

public enum Tab: String, CaseIterable, Sendable {
    case metronome
    case pattern
    case library
    case menu
}

public enum Transport: String, Sendable {
    case idle
    case playing
    case paused
    case waiting
}

public enum LibraryTab: String, Sendable {
    case presets
    case setlists
}

public enum MenuTab: String, Sendable {
    case general
    case preferences
}

/// A screen that opens on top, with Back and no bottom bar (UI-SPEC §2.2).
public enum Screen: Equatable, Sendable {
    case presetEditor(presetId: String?, fromSetlist: Bool)
    case setlistEditor(setlistId: String?)
    case live(setlistId: String)
    /// Over the preset editor (4.3.1.1).
    case rhythmEditor
    case export
    case help
    case about
    case licences
    case shortcuts
    case soundSet
    case customSound
    case mySounds
    case latency
    case colours
    case percentages
    case keys
    case midi
}

/// A modal bottom sheet (UI-SPEC §4.2), over whatever is shown.
public enum Sheet: Equatable, Sendable {
    case trainer
    case timer
    case volume
    case polyrhythm
    case bpmEntry
    case save
    case liveSetlist
    /// The rationale for the notifications permission, at the first Play (UI-SPEC §7).
    case notificationRationale
    case chooser(selected: [String])
}

/// The snackbar: a message, and an action with what it does.
public final class Snack: Identifiable, @unchecked Sendable {
    public let id: Int64
    public let message: String
    public let name: String?
    public let action: String?
    public let onAction: (() -> Void)?

    public init(id: Int64, message: String, name: String? = nil, action: String? = nil, onAction: (() -> Void)? = nil) {
        self.id = id
        self.message = message
        self.name = name
        self.action = action
        self.onAction = onAction
    }
}

/// Live mode over a setlist (UI-SPEC §6, §3.1).
public struct LiveState: Equatable, Sendable {
    public var setlistId: String
    /// The cursor: the item highlighted.
    public var index: Int
    /// A jump made while playing, waiting for the bar.
    public var queued: Int?
    /// Seconds left of the pause between items, in WAITING.
    public var waitLeft: Int
    /// The setlist time kept across runs and stops.
    public var setlistSeconds: Int64

    public init(setlistId: String, index: Int = 0, queued: Int? = nil, waitLeft: Int = 0, setlistSeconds: Int64 = 0) {
        self.setlistId = setlistId
        self.index = index
        self.queued = queued
        self.waitLeft = waitLeft
        self.setlistSeconds = setlistSeconds
    }
}

/// A dialog over the screen.
public enum Dialog: Sendable {
    case deleteInSetlists(presetIds: [String], setlistNames: [String])
    case importDuplicates(name: String, data: Data, presets: Int, setlists: Int)
    case importResult(presets: Int, setlists: Int, adjusted: Int, renamed: Int, newer: Bool)
    case importing
    case flashWarning
}

/// An import that failed, shown under the Import row (UI-SPEC §10).
public struct ImportError: Equatable, Sendable {
    public var fileName: String
    public var reason: String

    public init(fileName: String, reason: String) {
        self.fileName = fileName
        self.reason = reason
    }
}

public struct Ui: Sendable {
    public var tab: Tab
    public var libraryTab: LibraryTab
    public var menuTab: MenuTab
    public var stack: [Screen]
    public var sheet: Sheet?
    /// The rhythm editor (2.1), a state of the Pattern tab.
    public var editor: Bool
    public var collapsed: Bool
    public var fullScreen: Bool
    public var live: LiveState?
    public var onboarding: Int?
    public var snack: Snack?
    public var dialog: Dialog?
    public var importError: ImportError?
    public var librarySearch: String

    public init(tab: Tab = .metronome,
                libraryTab: LibraryTab = .presets,
                menuTab: MenuTab = .general,
                stack: [Screen] = [],
                sheet: Sheet? = nil,
                editor: Bool = false,
                collapsed: Bool = false,
                fullScreen: Bool = false,
                live: LiveState? = nil,
                onboarding: Int? = nil,
                snack: Snack? = nil,
                dialog: Dialog? = nil,
                importError: ImportError? = nil,
                librarySearch: String = "") {
        self.tab = tab
        self.libraryTab = libraryTab
        self.menuTab = menuTab
        self.stack = stack
        self.sheet = sheet
        self.editor = editor
        self.collapsed = collapsed
        self.fullScreen = fullScreen
        self.live = live
        self.onboarding = onboarding
        self.snack = snack
        self.dialog = dialog
        self.importError = importError
        self.librarySearch = librarySearch
    }
}

public struct S: Sendable {
    public var ready: Bool
    public var prefs: Prefs
    public var state: CurrentState
    public var library: Library
    public var ui: Ui
    public var transport: Transport
    public var soundReady: Bool
    /// The output could not open: the screen says so (UI-SPEC §8, Errors).
    public var audioError: Bool

    public init(ready: Bool = false,
                prefs: Prefs = Prefs(),
                state: CurrentState = CurrentState(),
                library: Library = Library(),
                ui: Ui = Ui(),
                transport: Transport = .idle,
                soundReady: Bool = false,
                audioError: Bool = false) {
        self.ready = ready
        self.prefs = prefs
        self.state = state
        self.library = library
        self.ui = ui
        self.transport = transport
        self.soundReady = soundReady
        self.audioError = audioError
    }

    public var screen: Screen? { ui.stack.last }
}
