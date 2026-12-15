// The app's one window (UI-SPEC §2.2, §8): the tabs and their bottom bar, the screens that open on
// top, the sheets, the dialogs, the snackbar, the help card and the onboarding. It also drives the
// display link that asks what is being heard (ADR-0041 item 8) and the keys of a keyboard or pedal.

import MetronomyCore
import SwiftUI
import UIKit

/// CADisplayLink, calling back on the main thread for every frame the screen draws.
final class DisplayLinkDriver {
    private var link: CADisplayLink?
    var onFrame: (() -> Void)?

    func start() {
        guard link == nil else { return }
        let made = CADisplayLink(target: self, selector: #selector(tick))
        made.add(to: .main, forMode: .common)
        link = made
    }

    @objc private func tick() { onFrame?() }

    func stop() {
        link?.invalidate()
        link = nil
    }

    deinit { link?.invalidate() }
}

extension Sheet: Identifiable {
    public var id: String {
        switch self {
        case .trainer: return "trainer"
        case .timer: return "timer"
        case .volume: return "volume"
        case .polyrhythm: return "polyrhythm"
        case .bpmEntry: return "bpmEntry"
        case .save: return "save"
        case .liveSetlist: return "liveSetlist"
        case .notificationRationale: return "notificationRationale"
        case .chooser(let selected): return "chooser:" + selected.joined(separator: ",")
        }
    }
}

struct AppRoot: View {
    @ObservedObject var app: AppController
    @ObservedObject var visual: VisualModel
    @StateObject private var help = HelpCenter()
    @StateObject private var dropdown = DropdownCenter()
    @StateObject private var modal = ModalCenter()
    @State private var link: DisplayLinkDriver?
    /// Keys only reach a view that has the focus: the window's content holds it (EX-1).
    @FocusState private var keysFocused: Bool

    var body: some View {
        ZStack {
            FlashLayer(visual: visual)
            content
            if let dialog = app.s.ui.dialog {
                DialogView(app: app, dialog: dialog)
            }
            if let snack = app.s.ui.snack {
                snackBar(snack)
            }
            if let card = help.card {
                HelpCardLayer(card: card) { help.dismiss() }
            }
            if let content = modal.content {
                content
            }
            if case .chooser(let selected) = app.s.ui.sheet {
                ChooserSheet(app: app, selected: selected)
                    .transition(.move(edge: .trailing))
            }
            if case .save = app.s.ui.sheet {
                SaveDialog(app: app)
            }
            if app.s.audioError {
                AppDialog(buttons: [(app.text("ok", []), { app.clearAudioError() })], onScrim: { app.clearAudioError() }) {
                    Text(app.text("audio_error", []))
                        .text(16, color: AppPalette.text3)
                        .fixedSize(horizontal: false, vertical: true)
                }
            }
            if let menu = dropdown.menu {
                DropdownLayer(menu: menu) { dropdown.dismiss() }
            }
        }
        .environmentObject(help)
        .environmentObject(dropdown)
        .environmentObject(modal)
        .environment(\.appStrings) { key, args in app.text(key, args) }
        .preferredColorScheme(.dark)
        .sheet(item: sheetBinding) { sheet in
            SheetRouter(app: app, sheet: sheet)
                .environmentObject(help)
                .environmentObject(dropdown)
                .environmentObject(modal)
                .overlay(alignment: .bottom) {
                    if let snack = app.s.ui.snack {
                        SnackBarView(snack: snack) { app.dismissSnack() }
                            .padding(.bottom, 8)
                    }
                }
                .overlay {
                    if let content = modal.content {
                        content
                    }
                }
                .overlay {
                    if let menu = dropdown.menu {
                        DropdownLayer(menu: menu) { dropdown.dismiss() }
                    }
                }
                .presentationDetents([.medium, .large])
                .presentationCornerRadius(28)
                .presentationDragIndicator(.hidden)
                .presentationBackground(AppPalette.surface)
        }
        .fullScreenCover(isPresented: onboardingBinding) {
            OnboardingView(app: app, page: app.s.ui.onboarding ?? 0)
        }
        .onAppear {
            let driver = DisplayLinkDriver()
            driver.onFrame = { app.drawFrame() }
            driver.start()
            link = driver
            keysFocused = true
            // MIDI listens only while Use MIDI is on, so no device is opened unasked (EX-3).
            Midi.shared.app = app
            Midi.shared.setEnabled(app.s.prefs.midiControl)
        }
        .onDisappear { link?.stop() }
        .onChange(of: app.s.prefs.midiControl) { _, on in Midi.shared.setEnabled(on) }
        .focusable()
        .focusEffectDisabled()
        .focused($keysFocused)
        .defaultFocus($keysFocused, true)
        .onKeyPress(phases: .down) { press in handle(press) ? .handled : .ignored }
    }

    // MARK: What is shown

    @ViewBuilder
    private var content: some View {
        if app.s.ui.fullScreen {
            FullScreenDisplay(app: app, visual: visual)
        } else if let screen = app.s.ui.stack.last {
            ScreenRouter(app: app, visual: visual, screen: screen)
        } else {
            VStack(spacing: 0) {
                tabContent
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                BottomBar(app: app)
            }
            // The keyboard covers the bottom bar; it does not lift it.
            .ignoresSafeArea(.keyboard, edges: .bottom)
        }
    }

    @ViewBuilder
    private var tabContent: some View {
        switch app.s.ui.tab {
        case .metronome, .pattern:
            if app.s.ui.editor {
                RhythmEditorView(app: app, visual: visual, overScreen: false)
            } else {
                MainScreen(app: app, visual: visual)
            }
        case .library:
            LibraryScreen(app: app)
        case .menu:
            MenuScreen(app: app)
        }
    }

    private var sheetBinding: Binding<Sheet?> {
        // Save is a dialog over the screen, not a sheet (1.11, as on Android).
        Binding(get: { overScreen ? nil : app.s.ui.sheet },
                set: { value in
                    if overScreen, value == nil { return }
                    app.updateUi { $0.sheet = value }
                })
    }

    /// Save is a dialog (1.11) and the preset chooser a screen (4.4.1): they are drawn over the
    /// window, not as sheets.
    private var overScreen: Bool {
        switch app.s.ui.sheet {
        case .save, .chooser: return true
        default: return false
        }
    }

    private var onboardingBinding: Binding<Bool> {
        Binding(get: { app.s.ui.onboarding != nil },
                set: { shown in if !shown { app.updateUi { $0.onboarding = nil } } })
    }

    // MARK: The snackbar and the help card

    private func snackBar(_ snack: Snack) -> some View {
        VStack {
            Spacer()
            SnackBarView(snack: snack) { app.dismissSnack() }
                .padding(.bottom, app.s.ui.stack.isEmpty && !app.s.ui.fullScreen ? 12 : 16)
        }
        .transition(.move(edge: .bottom).combined(with: .opacity))
        .animation(.easeInOut(duration: 0.2), value: snack.id)
    }

    // MARK: Keys (EX-1, EX-2)

    private func handle(_ press: KeyPress) -> Bool {
        if press.key == .escape {
            app.back()
            return true
        }
        guard app.s.prefs.bluetoothPedalControls else { return false }
        let name: String
        switch press.key {
        case .leftArrow: name = "ArrowLeft"
        case .rightArrow: name = "ArrowRight"
        case .upArrow: name = "ArrowUp"
        case .downArrow: name = "ArrowDown"
        case .pageUp: name = "PageUp"
        case .pageDown: name = "PageDown"
        case .space: name = "Space"
        default: name = String(press.characters)
        }
        let input = KeyInput(key: name, shift: press.modifiers.contains(.shift))
        guard let action = app.s.prefs.keyMapping.first(where: { $0.value.contains(input) })?.key else {
            return false
        }
        runControlAction(action, app: app)
        return true
    }
}

// MARK: - The bottom bar (MO-1, PR-5)

struct BottomBar: View {
    @ObservedObject var app: AppController

    var body: some View {
        HStack(spacing: 0) {
            ForEach(MetronomyCore.Tab.allCases, id: \.self) { tab in
                let selected = app.s.ui.tab == tab
                ControlButton(action: { app.setTab(tab) },
                              name: app.text(name(tab), []),
                              help: app.text(help(tab), [])) {
                    VStack(spacing: 4) {
                        IconView(icon: icon(tab), size: 24, color: selected ? AppPalette.primary : AppPalette.text)
                            .frame(width: 24, height: 24)
                        Text(app.text(name(tab), []))
                            .text(13, 500, color: selected ? AppPalette.primary : AppPalette.text)
                            .lineLimit(1)
                    }
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                }
                .accessibilityLabel(app.text(name(tab), []))
                .accessibilityAddTraits(selected ? [.isButton, .isSelected] : .isButton)
            }
        }
        .frame(height: Size.bottomBar)
        .background(AppPalette.bar.ignoresSafeArea(edges: .bottom))
        .accessibilityElement(children: .contain)
        .accessibilityLabel(app.text("tabs", []))
    }

    private func name(_ tab: MetronomyCore.Tab) -> String {
        switch tab {
        case .metronome: return "tab_metronome"
        case .pattern: return "tab_pattern"
        case .library: return "tab_library"
        case .menu: return "menu"
        }
    }

    private func help(_ tab: MetronomyCore.Tab) -> String {
        switch tab {
        case .metronome: return "help_tab_metronome"
        case .pattern: return "help_tab_pattern"
        case .library: return "help_tab_library"
        case .menu: return "help_menu"
        }
    }

    private func icon(_ tab: MetronomyCore.Tab) -> AppIcon {
        switch tab {
        case .metronome: return Icons.metronome
        case .pattern: return Icons.pattern
        case .library: return Icons.library
        case .menu: return Icons.menu
        }
    }
}

// MARK: - What a screen and a sheet are

struct ScreenRouter: View {
    @ObservedObject var app: AppController
    @ObservedObject var visual: VisualModel
    let screen: Screen

    var body: some View {
        switch screen {
        case .presetEditor(let presetId, let fromSetlist):
            PresetEditorScreen(app: app, visual: visual, presetId: presetId, fromSetlist: fromSetlist)
        case .setlistEditor(let setlistId):
            SetlistEditorScreen(app: app, setlistId: setlistId)
        case .live(let setlistId):
            LiveScreen(app: app, visual: visual, setlistId: setlistId)
        case .rhythmEditor:
            RhythmEditorView(app: app, visual: visual, overScreen: true)
        case .export:
            ExportScreen(app: app)
        case .help:
            HelpScreen(app: app)
        case .about:
            AboutScreen(app: app)
        case .licences:
            LicencesScreen(app: app)
        case .shortcuts:
            ShortcutsScreen(app: app)
        case .soundSet:
            SoundSetScreen(app: app)
        case .customSound:
            CustomSoundScreen(app: app)
        case .mySounds:
            MySoundsScreen(app: app)
        case .latency:
            LatencyScreen(app: app)
        case .colours:
            ColoursScreen(app: app)
        case .percentages:
            PercentagesScreen(app: app)
        case .keys:
            KeysScreen(app: app)
        case .midi:
            MidiScreen(app: app)
        }
    }
}

struct SheetRouter: View {
    @ObservedObject var app: AppController
    let sheet: Sheet

    var body: some View {
        switch sheet {
        case .trainer:
            TrainerSheet(app: app)
        case .timer:
            TimerSheet(app: app)
        case .volume:
            VolumeSheet(app: app)
        case .polyrhythm:
            PolyrhythmSheet(app: app)
        case .bpmEntry:
            BpmEntrySheet(app: app)
        case .save:
            EmptyView()
        case .liveSetlist:
            LiveSetlistSheet(app: app)
        case .notificationRationale:
            RationaleSheet(app: app)
        case .chooser:
            EmptyView()
        }
    }
}
