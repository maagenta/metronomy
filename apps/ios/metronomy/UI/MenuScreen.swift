// The Menu tab and the screens it opens (UI-SPEC §5.1 to §5.4, §9 to §11): General with the
// import and the export, Preferences with every row of PREFERENCES.md, the help, the about, the
// licences and the keyboard shortcuts. The Android Menu.kt, ControlScreens.kt and Preferences.kt
// and the web's menu.ts are the reference.

import CoreTransferable
import Foundation
import MetronomyCore
import SwiftUI
import UniformTypeIdentifiers

// MARK: - The Menu tab (5.1 General, 5.2 Preferences)

struct MenuScreen: View {
    @ObservedObject var app: AppController
    /// What is typed in Preferences' search: it belongs to the tab, not to the screen.
    @State private var query = ""

    init(app: AppController) { self.app = app }

    var body: some View {
        VStack(spacing: 0) {
            TopTabs(titles: [app.text("general", []), app.text("preferences", [])],
                    selection: Binding(get: { app.s.ui.menuTab == .preferences ? 1 : 0 },
                                       set: { app.setMenuTab($0 == 1 ? .preferences : .general) }))
            if app.s.ui.menuTab == .general {
                GeneralMenu(app: app)
            } else {
                PreferencesMenu(app: app, query: $query)
            }
        }
        .background(AppPalette.background)
    }
}

// MARK: - General (5.1)

/// The Data group (Import, Export) and the App group (Help, Keyboard shortcuts, About, Donate).
/// The licences are reached from About, as on the other apps (views 5.1, 5.4).
private struct GeneralMenu: View {
    @ObservedObject var app: AppController

    var body: some View {
        ScrollView {
            VStack(spacing: 0) {
                GroupHeader(title: app.text("data", []))
                ImportRow(app: app)
                MenuLinkRow(tall: true, title: app.text("export", []), subtitle: app.text("export_detail", []),
                            icon: Icons.exportFile) { app.push(.export) }

                GroupHeader(title: app.text("app", []))
                MenuLinkRow(tall: true, title: app.text("help", []), subtitle: app.text("help_detail", []),
                            icon: Icons.help) { app.push(.help) }
                MenuLinkRow(tall: true, title: app.text("keyboard_shortcuts", []),
                            subtitle: app.text("keyboard_shortcuts_detail_phone", []),
                            icon: Icons.keyboard) { app.push(.shortcuts) }
                MenuLinkRow(tall: true, title: app.text("about", []), subtitle: app.text("about_detail", []),
                            icon: Icons.about) { app.push(.about) }
                ExternalLinkRow(title: app.text("donate", []),
                                subtitle: app.text("donate_detail", []),
                                icon: Icons.donate, url: donateURL)
            }
            .padding(.bottom, 24)
        }
    }

    /// The only place the app asks for anything (ADR-0011): a link to the browser, with nothing
    /// gated, counted or reminded.
    private var donateURL: URL {
        URL(string: "https://forge.coko.uk/donate")!
    }
}

/// The Import row: the file picker, and the error of a file that could not be read (UI-SPEC §10).
private struct ImportRow: View {
    @ObservedObject var app: AppController
    @State private var importing = false

    var body: some View {
        VStack(spacing: 0) {
            MenuLinkRow(tall: true, title: app.text("import_label", []), subtitle: app.text("import_detail", []),
                        icon: Icons.importFile) { self.importing = true }
            if let error = app.s.ui.importError {
                ImportErrorCard(error: error) { app.updateUi { $0.importError = nil } }
            }
        }
        .fileImporter(isPresented: $importing, allowedContentTypes: [.metronomyFile]) { result in
            if case .success(let url) = result { read(url) }
        }
    }

    /// The file the picker gave: over 5 MB is refused before it is read, and the controller does
    /// the rest (UI-SPEC §10, METRONOMY-FILE.md §7).
    private func read(_ url: URL) {
        let name = url.lastPathComponent
        let scoped = url.startAccessingSecurityScopedResource()
        defer { if scoped { url.stopAccessingSecurityScopedResource() } }
        let size = (try? url.resourceValues(forKeys: [.fileSizeKey]).fileSize) ?? 0
        guard size <= MetronomyFile.maxFileBytes else {
            app.importFile(name: name, data: nil)
            return
        }
        guard let data = try? Data(contentsOf: url) else {
            // What cannot be read is not a Metronomy file: the empty file is refused as such.
            app.importFile(name: name, data: Data())
            return
        }
        app.importFile(name: name, data: data)
    }
}

/// The message under the Import row: what failed, why, and that nothing was imported (UI-SPEC §10).
private struct ImportErrorCard: View {
    let error: ImportError
    let onClose: () -> Void
    @Environment(\.appStrings) private var strings

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            Text(error.fileName)
                .text(15, 500, color: AppPalette.error)
                .fixedSize(horizontal: false, vertical: true)
            Text(error.reason)
                .text(14, color: AppPalette.error)
                .fixedSize(horizontal: false, vertical: true)
            Text(strings("nothing_imported", []))
                .text(14, color: AppPalette.dim)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(.leading, 54)
        .padding(.trailing, 20)
        .padding(.bottom, 8)
        .contentShape(Rectangle())
        .onTapGesture(perform: onClose)
        .accessibilityElement(children: .combine)
    }
}

// MARK: - Preferences (5.2, UI-SPEC §9, PREFERENCES.md)

/// Every row of PREFERENCES.md, in its order: the rows that open a screen and the ones that stay
/// on the list. A search above them narrows the rows as each letter is typed (SE-6).
private struct PreferencesMenu: View {
    @ObservedObject var app: AppController
    @Binding var query: String

    @EnvironmentObject private var modal: ModalCenter

    var body: some View {
        ScrollView {
            VStack(spacing: 0) {
                SearchField(text: $query, placeholder: app.text("search", []),
                            label: app.text("search_preferences", []), clearLabel: app.text("clear_search", []))
                    .padding(.horizontal, 16)
                    .padding(.top, 16)
                if visible.isEmpty {
                    EmptyStateView(icon: Icons.searchEmpty, heading: app.text("no_results", [query]),
                                   text: app.text("prefs_no_results_text", []),
                                   action: app.text("clear_search", [])) { query = "" }
                } else {
                    if groupHasRows(.sound) {
                        GroupHeader(title: app.text("group_sound", []))
                        soundRows
                    }
                    if groupHasRows(.visuals) {
                        GroupHeader(title: app.text("group_visuals", []))
                        visualsRows
                    }
                    if groupHasRows(.playback) {
                        GroupHeader(title: app.text("group_playback", []))
                        playbackRows
                    }
                    if groupHasRows(.controls) {
                        GroupHeader(title: app.text("group_controls", []))
                        controlsRows
                    }
                }
            }
            .padding(.bottom, 24)
        }
        .scrollDismissesKeyboard(.immediately)
    }

    /// A row whose value opens a dialog with the choices (5.2.8).
    private func choice<V: Hashable>(_ titleKey: String, subtitle: String?, note: String? = nil, enabled: Bool = true,
                                      options: [(V, String)], value: V, set: @escaping (V) -> Void) -> some View {
        let title = app.text(titleKey, [])
        let current = options.first { $0.0 == value }?.1 ?? ""
        return ValueRow(title: title, subtitle: subtitle, value: current, enabled: enabled) {
            modal.show(ChoiceDialog(title: title,
                                    options: options.enumerated().map { (String($0.offset), $0.element.1) },
                                    selected: String(options.firstIndex { $0.0 == value } ?? 0),
                                    note: note, cancel: app.text("cancel", []),
                                    onPick: { picked in if let i = Int(picked) { set(options[i].0) } },
                                    close: { modal.dismiss() }))
        }
    }

    /// A row whose value opens a dialog with a slider (5.2.9).
    private func slider(_ titleKey: String, subtitle: String?, valueText: String, value: Int, range: ClosedRange<Int>,
                        step: Int, maxLabel: String? = nil, note: String? = nil, enabled: Bool = true,
                        set: @escaping (Int) -> Void) -> some View {
        let title = app.text(titleKey, [])
        return ValueRow(title: title, subtitle: subtitle, value: valueText, enabled: enabled) {
            modal.show(SliderDialog(title: title, value: Double(value),
                                    range: Double(range.lowerBound) ... Double(range.upperBound), step: Double(step),
                                    maxLabel: maxLabel, note: note, ok: app.text("ok", []), cancel: app.text("cancel", []),
                                    onSet: set, close: { modal.dismiss() }))
        }
    }

    // MARK: The Sound group

    @ViewBuilder
    private var soundRows: some View {
        if visible.contains(.soundSet) {
            ValueRow(title: app.text("sound_set", []), subtitle: soundSetName, value: soundSetName,
                     help: app.text("help_pref_sound_set", [])) { app.push(.soundSet) }
        }
        if visible.contains(.customSound) {
            MenuLinkRow(title: app.text("custom_sound", []),
                        subtitle: app.text("custom_sound_detail", [])) { app.push(.customSound) }
        }
        if visible.contains(.mySounds) {
            MenuLinkRow(title: app.text("my_sounds", []),
                        subtitle: app.text("my_sounds_detail", [])) { app.push(.mySounds) }
        }
        if visible.contains(.panning) {
            choice("panning", subtitle: [Pan.left: app.text("pan_left", []), Pan.center: app.text("pan_center", []),
                                         Pan.right: app.text("pan_right", [])][app.s.prefs.pan],
                   options: [(Pan.left, app.text("pan_left", [])), (Pan.center, app.text("pan_center", [])),
                             (Pan.right, app.text("pan_right", []))],
                   value: app.s.prefs.pan) { value in app.setPrefs { $0.pan = value } }
        }
        if visible.contains(.latency) {
            MenuLinkRow(title: app.text("latency_offset", []),
                        subtitle: app.text("latency_detail_output", [outputName, app.latencyOffset()]))
                { app.push(.latency) }
        }
        if visible.contains(.audioBuffer) {
            choice("audio_buffer", subtitle: app.text("audio_buffer_detail", []), note: app.text("audio_buffer_note", []),
                   options: [(BufferProfile.minimum, app.text("buffer_minimum", [])),
                             (BufferProfile.lowLatency, app.text("buffer_low", [])),
                             (BufferProfile.balanced, app.text("buffer_balanced", [])),
                             (BufferProfile.stable, app.text("buffer_stable", []))],
                   value: app.s.prefs.audioBufferProfile) { value in app.setPrefs { $0.audioBufferProfile = value } }
        }
        if visible.contains(.vibration) {
            let modes: [(VibrationMode, String)] = [(.off, app.text("off", [])), (.withSound, app.text("vibration_with_sound", [])),
                                                    (.only, app.text("vibration_only", []))]
            choice("vibration", subtitle: modes.first { $0.0 == app.s.prefs.vibrationMode }?.1,
                   note: app.text("vibration_detail", []), options: modes,
                   value: app.s.prefs.vibrationMode) { value in app.setPrefs { $0.vibrationMode = value } }
        }
        if visible.contains(.vibrationStrength) {
            choice("vibration_strength", subtitle: nil, enabled: app.s.prefs.vibrationMode != .off,
                   options: [(VibrationStrength.light, app.text("strength_light", [])),
                             (VibrationStrength.medium, app.text("strength_medium", [])),
                             (VibrationStrength.strong, app.text("strength_strong", []))],
                   value: app.s.prefs.vibrationStrength) { value in app.setPrefs { $0.vibrationStrength = value } }
        }
    }

    // MARK: The Visuals group

    @ViewBuilder
    private var visualsRows: some View {
        if visible.contains(.beatAnimation) {
            ToggleRow(title: app.text("beat_animation", []),
                      subtitle: app.text("beat_animation_detail", []),
                      isOn: Binding(get: { app.s.prefs.beatAnimation },
                                    set: { value in app.setPrefs { $0.beatAnimation = value } }))
        }
        if visible.contains(.animationCutoff) {
            slider("animation_cutoff", subtitle: cutoffDetail, valueText: cutoffText, value: cutoffValue,
                   range: 30 ... max(app.s.prefs.maxBpm, 30), step: 10, maxLabel: app.text("never", []),
                   note: app.text("animation_cutoff_note", []), enabled: app.s.prefs.beatAnimation) { value in
                app.setPrefs { $0.hideAnimationAboveBpm = value }
            }
        }
        if visible.contains(.soundColours) {
            MenuLinkRow(title: app.text("sound_colours", []), subtitle: coloursDetail) { app.push(.colours) }
        }
        if visible.contains(.screenFlash) {
            ToggleRow(title: app.text("screen_flash", []), subtitle: app.text("screen_flash_detail", []),
                      isOn: Binding(get: { app.s.prefs.flashScreen },
                                    set: { on in
                                        // Turning it on always shows the photosensitivity warning first.
                                        if on {
                                            app.updateUi { $0.dialog = .flashWarning }
                                        } else {
                                            app.setPrefs { $0.flashScreen = false }
                                        }
                                    }))
        }
        if visible.contains(.flashOnAccent) {
            flashSwitch("flash_on_accent", \.flashOnAccent)
        }
        if visible.contains(.flashOnBeat) {
            flashSwitch("flash_on_beat", \.flashOnBeat)
        }
        if visible.contains(.flashOnSubdivision) {
            flashSwitch("flash_on_subdivision", \.flashOnSubdivision)
        }
        if visible.contains(.beatCounter) {
            ToggleRow(title: app.text("beat_counter", []),
                      isOn: Binding(get: { app.s.prefs.showBeatCounter },
                                    set: { value in app.setPrefs { $0.showBeatCounter = value } }))
        }
        if visible.contains(.barCounter) {
            ToggleRow(title: app.text("bar_counter", []),
                      isOn: Binding(get: { app.s.prefs.showBarCounter },
                                    set: { value in app.setPrefs { $0.showBarCounter = value } }))
        }
        if visible.contains(.resetBarCounter) {
            ValueRow(title: app.text("reset_bar_counter", []), subtitle: app.text("reset_bar_counter_detail", []),
                     value: resetCounterText) {
                modal.show(NumberDialog(title: app.text("reset_bar_counter", []), initial: app.s.prefs.barCounterResetBars,
                                        low: 0, high: 999, note: app.text("zero_means_never", []),
                                        ok: app.text("ok", []), cancel: app.text("cancel", []),
                                        onSet: { value in app.setPrefs { $0.barCounterResetBars = value } },
                                        close: { modal.dismiss() }))
            }
        }
        if visible.contains(.elapsedTime) {
            ToggleRow(title: app.text("elapsed_time", []), subtitle: app.text("elapsed_time_detail", []),
                      isOn: Binding(get: { app.s.prefs.showElapsedTime },
                                    set: { value in app.setPrefs { $0.showElapsedTime = value } }))
        }
        if visible.contains(.keepAfterStop) {
            ToggleRow(title: app.text("keep_after_stop", []), subtitle: app.text("keep_after_stop_detail", []),
                      isOn: Binding(get: { app.s.prefs.keepCountersAfterStop },
                                    set: { value in app.setPrefs { $0.keepCountersAfterStop = value } }))
        }
    }

    // MARK: The Playback group

    @ViewBuilder
    private var playbackRows: some View {
        if visible.contains(.maximumBpm) {
            slider("maximum_bpm", subtitle: nil, valueText: app.s.prefs.maxBpm.description, value: app.s.prefs.maxBpm,
                   range: 300 ... 900, step: 10, note: app.text("maximum_bpm_note", [])) { value in
                app.setPrefs { $0.maxBpm = value }
            }
        }
        if visible.contains(.startOnTapTempo) {
            ToggleRow(title: app.text("start_on_tap_tempo", []),
                      subtitle: app.text("start_on_tap_tempo_detail", []),
                      isOn: Binding(get: { app.s.prefs.startOnTapTempo },
                                    set: { value in app.setPrefs { $0.startOnTapTempo = value } }))
        }
        if visible.contains(.tempoPercentages) {
            MenuLinkRow(title: app.text("tempo_percentages", []), subtitle: percentagesDetail) { app.push(.percentages) }
        }
        if visible.contains(.stopOnScreenLock) {
            ToggleRow(title: app.text("stop_on_screen_lock", []),
                      subtitle: app.text("stop_on_screen_lock_detail", []),
                      isOn: Binding(get: { app.s.prefs.stopOnScreenLock },
                                    set: { value in app.setPrefs { $0.stopOnScreenLock = value } }))
        }
        if visible.contains(.keepScreenAwake) {
            ToggleRow(title: app.text("keep_screen_awake", []),
                      subtitle: app.text("keep_screen_awake_detail", []),
                      isOn: Binding(get: { app.s.prefs.keepScreenAwake },
                                    set: { value in app.setPrefs { $0.keepScreenAwake = value } }))
        }
        if visible.contains(.ignoreAudioFocus) {
            ToggleRow(title: app.text("ignore_audio_focus", []),
                      subtitle: app.text("ignore_audio_focus_detail", []),
                      isOn: Binding(get: { app.s.prefs.ignoreAudioFocus },
                                    set: { value in app.setPrefs { $0.ignoreAudioFocus = value } }))
        }
        if visible.contains(.bpmInNotification) {
            ToggleRow(title: app.text("bpm_in_notification_phone", []),
                      subtitle: app.text("bpm_in_notification_phone_detail", []),
                      isOn: Binding(get: { app.s.prefs.showBpmInNotification },
                                    set: { value in app.setPrefs { $0.showBpmInNotification = value } }))
        }
    }

    // MARK: The Controls group

    @ViewBuilder
    private var controlsRows: some View {
        if visible.contains(.keyboardAndPedals) {
            SplitRow(title: app.text("keyboard_and_pedals", []),
                     subtitle: app.text("keyboard_and_pedals_detail", []),
                     isOn: Binding(get: { app.s.prefs.bluetoothPedalControls },
                                   set: { value in app.setPrefs { $0.bluetoothPedalControls = value } }),
                     open: { app.push(.keys) })
        }
        if visible.contains(.midi) {
            SplitRow(title: app.text("midi", []),
                     subtitle: app.text(app.s.prefs.midiControl ? "midi_detail_on" : "midi_detail", []),
                     isOn: Binding(get: { app.s.prefs.midiControl },
                                   set: { value in app.setPrefs { $0.midiControl = value } }),
                     open: { app.push(.midi) })
        }
    }

    /// The three switches of the flash, greyed out while the flash is off.
    private func flashSwitch(_ key: String, _ path: WritableKeyPath<Prefs, Bool>) -> some View {
        ToggleRow(title: app.text(key, []), enabled: app.s.prefs.flashScreen,
                  isOn: Binding(get: { app.s.prefs[keyPath: path] },
                                set: { value in app.setPrefs { $0[keyPath: path] = value } }))
    }

    // MARK: The search

    /// The rows the search keeps: a row stays when its title or its subtitle holds the words.
    private var visible: Set<PrefRow> {
        Set(PrefRow.allCases.filter { row in
            guard shown(row) else { return false }
            let words = folded(query).split(separator: " ").map(String.init)
            guard !words.isEmpty else { return true }
            let (title, subtitle) = searchText(row)
            let hay = folded(title + " " + subtitle)
            return words.allSatisfy { hay.contains($0) }
        })
    }

    /// A row that does not apply to the device is hidden, not disabled (UI-SPEC §9).
    private func shown(_ row: PrefRow) -> Bool {
        let prefs = app.s.prefs
        switch row {
        case .soundSet, .customSound, .mySounds, .panning, .latency, .audioBuffer, .ignoreAudioFocus:
            // Vibration only hides the sound rows (SN-8).
            return prefs.vibrationMode != .only
        case .vibration:
            return app.platform.vibrationAvailable
        case .vibrationStrength:
            return app.platform.vibrationAvailable && app.platform.vibrationHasStrength
        default:
            return true
        }
    }

    /// The words the search reads: the row's title and its subtitle.
    private func searchText(_ row: PrefRow) -> (String, String) {
        switch row {
        case .soundSet: return (app.text("sound_set", []), soundSetName)
        case .customSound: return (app.text("custom_sound", []), app.text("custom_sound_detail", []))
        case .mySounds: return (app.text("my_sounds", []), app.text("my_sounds_detail", []))
        case .panning: return (app.text("panning", []), app.text("panning_detail", []))
        case .latency: return (app.text("latency_offset", []), app.text("latency_detail_output", [outputName, app.latencyOffset()]))
        case .audioBuffer: return (app.text("audio_buffer", []), app.text("audio_buffer_detail", []))
        case .vibration: return (app.text("vibration", []), app.text("vibration_detail", []))
        case .vibrationStrength: return (app.text("vibration_strength", []), "")
        case .beatAnimation: return (app.text("beat_animation", []), app.text("beat_animation_detail", []))
        case .animationCutoff: return (app.text("animation_cutoff", []), cutoffDetail)
        case .soundColours: return (app.text("sound_colours", []), coloursDetail)
        case .screenFlash: return (app.text("screen_flash", []), app.text("screen_flash_detail", []))
        case .flashOnAccent: return (app.text("flash_on_accent", []), "")
        case .flashOnBeat: return (app.text("flash_on_beat", []), "")
        case .flashOnSubdivision: return (app.text("flash_on_subdivision", []), "")
        case .beatCounter: return (app.text("beat_counter", []), "")
        case .barCounter: return (app.text("bar_counter", []), "")
        case .resetBarCounter: return (app.text("reset_bar_counter", []), app.text("reset_bar_counter_detail", []))
        case .elapsedTime: return (app.text("elapsed_time", []), app.text("elapsed_time_detail", []))
        case .keepAfterStop: return (app.text("keep_after_stop", []), app.text("keep_after_stop_detail", []))
        case .maximumBpm: return (app.text("maximum_bpm", []), "")
        case .startOnTapTempo: return (app.text("start_on_tap_tempo", []), app.text("start_on_tap_tempo_detail", []))
        case .tempoPercentages: return (app.text("tempo_percentages", []), percentagesDetail)
        case .stopOnScreenLock: return (app.text("stop_on_screen_lock", []), app.text("stop_on_screen_lock_detail", []))
        case .keepScreenAwake: return (app.text("keep_screen_awake", []), app.text("keep_screen_awake_detail", []))
        case .ignoreAudioFocus: return (app.text("ignore_audio_focus", []), app.text("ignore_audio_focus_detail", []))
        case .bpmInNotification: return (app.text("bpm_in_notification_phone", []), app.text("bpm_in_notification_phone_detail", []))
        case .keyboardAndPedals: return (app.text("keyboard_and_pedals", []), app.text("keyboard_and_pedals_detail", []))
        case .midi: return (app.text("midi", []), app.text(app.s.prefs.midiControl ? "midi_detail_on" : "midi_detail", []))
        }
    }

    private func groupHasRows(_ which: PrefGroup) -> Bool {
        visible.contains { groupOf($0) == which }
    }

    private func groupOf(_ row: PrefRow) -> PrefGroup {
        switch row {
        case .soundSet, .customSound, .mySounds, .panning, .latency, .audioBuffer, .vibration, .vibrationStrength:
            return .sound
        case .beatAnimation, .animationCutoff, .soundColours, .screenFlash, .flashOnAccent, .flashOnBeat,
             .flashOnSubdivision, .beatCounter, .barCounter, .resetBarCounter, .elapsedTime, .keepAfterStop:
            return .visuals
        case .maximumBpm, .startOnTapTempo, .tempoPercentages, .stopOnScreenLock, .keepScreenAwake,
             .ignoreAudioFocus, .bpmInNotification:
            return .playback
        case .keyboardAndPedals, .midi:
            return .controls
        }
    }

    /// The words of the search, without case and accents (SE-6).
    private func folded(_ text: String) -> String {
        text.folding(options: [.diacriticInsensitive, .caseInsensitive], locale: .current)
    }

    // MARK: What the rows show

    private var soundSetName: String {
        Sounds.setName(app.s.prefs, custom: app.text("custom", []))
    }

    private var outputName: String {
        switch app.outputKind {
        case .speaker: return app.text("output_speaker", [])
        case .wired: return app.text("output_wired", [])
        case .bluetooth: return app.text("output_bluetooth", [])
        }
    }

    private var coloursDetail: String {
        app.text("sound_colours_detail", [app.text(colourKey(app.s.prefs.accentColor), []),
                                          app.text(colourKey(app.s.prefs.beatColor), []),
                                          app.text(colourKey(app.s.prefs.subdivisionColor), [])])
    }

    private func colourKey(_ colour: ColourName) -> String {
        switch colour {
        case .red: return "colour_red"
        case .orange: return "colour_orange"
        case .yellow: return "colour_yellow"
        case .green: return "colour_green"
        case .blue: return "colour_blue"
        case .purple: return "colour_purple"
        case .white: return "colour_white"
        }
    }

    private var percentagesDetail: String {
        app.s.prefs.tempoPercentValues.map { $0.description }.joined(separator: " · ") + " %"
    }

    /// The cutoff, in the range the slider runs over; at the top it never hides anything.
    private var cutoffValue: Int {
        let value = app.s.prefs.hideAnimationAboveBpm
        return min(max(value, 30), max(app.s.prefs.maxBpm, 30))
    }

    private var cutoffText: String {
        app.s.prefs.hideAnimationAboveBpm >= app.s.prefs.maxBpm
            ? app.text("never", []) : app.s.prefs.hideAnimationAboveBpm.description
    }

    private var cutoffDetail: String {
        app.s.prefs.hideAnimationAboveBpm >= app.s.prefs.maxBpm
            ? app.text("animation_cutoff_never", [])
            : app.text("animation_cutoff_detail", [app.s.prefs.hideAnimationAboveBpm])
    }

    private var resetCounterText: String {
        let bars = app.s.prefs.barCounterResetBars
        return bars > 0 ? app.plural("every_n_bars", bars) : app.text("never", [])
    }
}

/// The rows of Preferences, in their order.
private enum PrefRow: String, CaseIterable {
    case soundSet, customSound, mySounds, panning, latency, audioBuffer, vibration, vibrationStrength
    case beatAnimation, animationCutoff, soundColours, screenFlash, flashOnAccent, flashOnBeat, flashOnSubdivision
    case beatCounter, barCounter, resetBarCounter, elapsedTime, keepAfterStop
    case maximumBpm, startOnTapTempo, tempoPercentages, stopOnScreenLock, keepScreenAwake, ignoreAudioFocus, bpmInNotification
    case keyboardAndPedals, midi
}

/// The groups of Preferences (SE-2).
private enum PrefGroup {
    case sound, visuals, playback, controls
}

// MARK: - Export (5.1.1, DP-1)

/// The presets and the setlists to put in one .metronomy file, and the share sheet that sends it.
struct ExportScreen: View {
    @ObservedObject var app: AppController
    @State private var tab = 0
    @State private var presetIds: Set<String> = []
    @State private var setlistIds: Set<String> = []

    init(app: AppController) { self.app = app }

    var body: some View {
        ScreenScaffold(title: app.text("export", []), back: { app.back() }, trailing: { share }) {
            VStack(spacing: 0) {
                TopTabs(titles: [app.text("presets", []), app.text("setlists", [])], selection: $tab)
                list
                summary
            }
        }
    }

    private var list: some View {
        ScrollView {
            VStack(spacing: 0) {
                CheckRow(title: app.text("select_all", []), on: allSelected, bold: true,
                         valueText: app.text(allSelected ? "on" : "off", [])) { toggleAll() }
                if tab == 0 {
                    if app.s.library.presets.isEmpty {
                        emptyList(app.text("no_presets", []))
                    } else {
                        ForEach(app.s.library.presets) { preset in
                            CheckRow(title: preset.name,
                                     preset: (preset.mode == .advanced ? Icons.pattern : Icons.metronome,
                                              app.presetSummary(tempo: preset.tempo, pattern: preset.pattern)),
                                     on: presetIds.contains(preset.id),
                                     valueText: app.text(presetIds.contains(preset.id) ? "on" : "off", [])) {
                                if presetIds.contains(preset.id) {
                                    presetIds.remove(preset.id)
                                } else {
                                    presetIds.insert(preset.id)
                                }
                            }
                        }
                    }
                } else {
                    if app.s.library.setlists.isEmpty {
                        emptyList(app.text("no_setlists", []))
                    } else {
                        ForEach(app.s.library.setlists) { setlist in
                            CheckRow(title: setlist.name,
                                     on: setlistIds.contains(setlist.id),
                                     valueText: app.text(setlistIds.contains(setlist.id) ? "on" : "off", [])) {
                                if setlistIds.contains(setlist.id) {
                                    setlistIds.remove(setlist.id)
                                } else {
                                    setlistIds.insert(setlist.id)
                                }
                            }
                        }
                    }
                }
            }
            .padding(.bottom, 12)
        }
    }

    /// Nothing to choose from.
    private func emptyList(_ title: String) -> some View {
        Text(title)
            .text(17, 500)
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(.horizontal, 20)
            .padding(.top, 16)
    }

    /// What is chosen, in both tabs, and how many presets the file will hold.
    private var summary: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(app.text("export_chosen", [app.plural("n_presets", presetIds.count),
                                            app.plural("n_setlists", setlistIds.count)]))
                .text(15)
            Text(app.plural("export_holds", inFile.presets.count))
                .text(13, color: AppPalette.dim)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(.horizontal, 20)
        .padding(.vertical, 14)
        .background(AppPalette.card)
        .accessibilityElement(children: .combine)
    }

    /// The file: one .metronomy file, written when the share sheet opens (METRONOMY-FILE.md §8).
    private var share: some View {
        ShareLink(item: exportItem, preview: SharePreview(fileName)) {
            Text(app.text("export", []))
                .text(17, 500, color: nothingChosen ? AppPalette.disabled : AppPalette.primary)
                .padding(.horizontal, 12)
                .frame(minWidth: 48, minHeight: 48)
        }
        .padding(.trailing, 8)
        .disabled(nothingChosen)
        .accessibilityLabel(app.text("export", []))
    }

    private var exportItem: MetronomyExport {
        MetronomyExport(text: app.exportText(presetIds: presetIds, setlistIds: setlistIds), name: fileName)
    }

    private var fileName: String {
        "Metronomy." + MetronomyFile.fileExtension
    }

    private var nothingChosen: Bool {
        presetIds.isEmpty && setlistIds.isEmpty
    }

    /// What the file holds: the presets that are ticked, and the ones a setlist brings (METRONOMY-FILE §4).
    private var inFile: (presets: [Preset], setlists: [Setlist]) {
        MetronomyFile.chosen(library: app.s.library.presets, setlists: app.s.library.setlists,
                              presetIds: presetIds, setlistIds: setlistIds)
    }

    private var allSelected: Bool {
        switch tab {
        case 0:
            return !app.s.library.presets.isEmpty && presetIds.count == app.s.library.presets.count
        default:
            return !app.s.library.setlists.isEmpty && setlistIds.count == app.s.library.setlists.count
        }
    }

    private func toggleAll() {
        switch tab {
        case 0:
            if allSelected {
                presetIds.removeAll()
            } else {
                presetIds = Set(app.s.library.presets.map { $0.id })
            }
        default:
            if allSelected {
                setlistIds.removeAll()
            } else {
                setlistIds = Set(app.s.library.setlists.map { $0.id })
            }
        }
    }
}

/// The file to share: the text of the export, written to a temporary file when it is shared.
private struct MetronomyExport: Transferable {
    let text: String
    let name: String

    static var transferRepresentation: some TransferRepresentation {
        FileRepresentation(exportedContentType: .metronomyFile) { export in
            let url = FileManager.default.temporaryDirectory.appendingPathComponent(export.name)
            try export.text.write(to: url, atomically: true, encoding: .utf8)
            return SentTransferredFile(url)
        }
    }
}

private extension UTType {
    /// The .metronomy file, as the Info.plist declares it (METRONOMY-FILE.md §1).
    static let metronomyFile = UTType(exportedAs: "uk.coko.forge.metronomy.beats", conformingTo: .json)
}

// MARK: - Help (5.3, ME-4, ME-6)

/// The help: the time signatures first, as it is the most common question, then the tips.
struct HelpScreen: View {
    @ObservedObject var app: AppController

    init(app: AppController) { self.app = app }

    var body: some View {
        ScreenScaffold(title: app.text("help", []), back: { app.back() }) {
            ScrollView {
                VStack(alignment: .leading, spacing: 0) {
                    GroupHeader(title: app.text("time_signatures", []))
                    Para(text: app.text("help_three_numbers", []), color: AppPalette.text)
                    table
                    Para(text: app.text("help_beats_alone", []), color: AppPalette.dim, size: 14)

                    GroupHeader(title: app.text("tips", []))
                    Para(text: app.text("help_tip_touch", []), color: AppPalette.text)

                    GroupHeader(title: app.text("more", []))
                    MenuLinkRow(tall: true, title: app.text("show_introduction", []),
                                subtitle: app.text("show_introduction_detail", []),
                                icon: Icons.help) {
                        app.back()
                        app.updateUi { $0.onboarding = 0 }
                    }
                }
                .padding(.bottom, 24)
            }
        }
    }

    /// The written metres and the three numbers each of them is (DOMAIN.md §2).
    private var table: some View {
        VStack(spacing: 0) {
            tableHeader
            ForEach(HelpMeter.all) { meter in
                tableRow(meter)
            }
        }
    }

    private var tableHeader: some View {
        HStack(alignment: .firstTextBaseline, spacing: 8) {
            Text(app.text("written", []))
                .text(12, 500, color: AppPalette.dim)
                .frame(maxWidth: .infinity, alignment: .leading)
            Text("BPM").text(12, 500, color: AppPalette.dim).frame(width: 40, alignment: .trailing)
            Text(app.text("beats_per_bar_label", [])).text(12, 500, color: AppPalette.dim).fixedSize()
                .frame(minWidth: 40, alignment: .trailing)
            Text(app.text("clicks_per_beat_label", [])).text(12, 500, color: AppPalette.dim).fixedSize()
                .frame(minWidth: 40, alignment: .trailing)
        }
        .padding(.horizontal, 20)
        .padding(.vertical, 8)
    }

    private func tableRow(_ meter: HelpMeter) -> some View {
        HStack(alignment: .center, spacing: 8) {
            VStack(alignment: .leading, spacing: 0) {
                Text(meter.written).text(15)
                Text(meter.felt).text(13, color: AppPalette.dim)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            number(meter.bpm, 40)
            number(meter.beats, 66)
            number(meter.clicks, 70)
        }
        .padding(.horizontal, 20)
        .padding(.vertical, 8)
        .overlay(alignment: .top) {
            Rectangle().fill(AppPalette.line).frame(height: 1).padding(.horizontal, 20)
        }
        .accessibilityElement(children: .combine)
        .accessibilityLabel(meter.written + ", " + meter.felt + ", "
                            + app.text("tempo_bpm", [meter.bpm]) + ", "
                            + app.text("beats_per_bar_value", [meter.beats]) + ", "
                            + app.text("clicks_per_beat_value", [meter.clicks]))
    }

    private func number(_ value: Int, _ width: CGFloat) -> some View {
        Text(value.description)
            .text(15, color: AppPalette.primary)
            .frame(width: width, alignment: .trailing)
    }
}

/// A written metre and the three numbers the app asks for instead.
private struct HelpMeter: Identifiable {
    let id = UUID()
    let written: String
    let felt: String
    let bpm: Int
    let beats: Int
    let clicks: Int

    /// DOMAIN.md §2's worked examples, shortened.
    static let all: [HelpMeter] = [
        HelpMeter(written: "4/4, ♩ = 80", felt: "in 4", bpm: 80, beats: 4, clicks: 1),
        HelpMeter(written: "4/4, ♩ = 80", felt: "in 4, quavers", bpm: 80, beats: 4, clicks: 2),
        HelpMeter(written: "3/4, ♩ = 120", felt: "in 3", bpm: 120, beats: 3, clicks: 1),
        HelpMeter(written: "6/8, ♪ = 80", felt: "in 6", bpm: 80, beats: 6, clicks: 1),
        HelpMeter(written: "6/8, ♩. = 80", felt: "in 2", bpm: 80, beats: 2, clicks: 3),
        HelpMeter(written: "12/8, ♩. = 60", felt: "in 4", bpm: 60, beats: 4, clicks: 3),
        HelpMeter(written: "2/2, ♩ = 100", felt: "in 2", bpm: 50, beats: 2, clicks: 2),
        HelpMeter(written: "7/8 as 2+2+3, ♪ = 160", felt: "accents on 1, 3, 5", bpm: 160, beats: 7, clicks: 1),
    ]
}

// MARK: - About (5.4, SE-5)

/// The app's name, its version, and what it is: free, open source, with no ads and no accounts.
struct AboutScreen: View {
    @ObservedObject var app: AppController
    @State private var privacy = false

    init(app: AppController) { self.app = app }

    var body: some View {
        ScreenScaffold(title: app.text("about", []), back: { app.back() }) {
            ScrollView {
                VStack(alignment: .leading, spacing: 0) {
                    header
                    ExternalLinkRow(title: app.text("send_feedback", []),
                                    subtitle: app.text("send_feedback_detail", []),
                                    icon: Icons.feedback, url: feedbackURL)
                    MenuLinkRow(tall: true, title: app.text("privacy_policy", []),
                                subtitle: app.text("privacy_policy_detail", []),
                                icon: Icons.privacy) { self.privacy.toggle() }
                    if privacy {
                        Para(text: app.text("privacy_text_phone", []))
                    }
                    ExternalLinkRow(title: app.text("source_code", []),
                                    subtitle: app.text("source_code_detail", []),
                                    icon: Icons.code,
                                    url: sourceURL)
                    MenuLinkRow(tall: true, title: app.text("open_source_licences", []),
                                subtitle: app.text("open_source_licences_detail", []),
                                icon: Icons.licences) { app.push(.licences) }
                }
                .padding(.bottom, 24)
            }
        }
    }

    private var header: some View {
        VStack(spacing: 0) {
            Image("AppLogo")
                .resizable()
                .scaledToFit()
                .frame(height: 110)
                .accessibilityHidden(true)
            Text(app.text("app_name", []))
                .lobster(32, color: AppPalette.text)
                .padding(.top, 12)
            Text(app.text("version", [versionText]))
                .text(15, color: AppPalette.dim)
            Text(app.text("about_text_phone", []))
                .text(15)
                .lineSpacing(4)
                .multilineTextAlignment(.center)
                .fixedSize(horizontal: false, vertical: true)
                .padding(.top, 16)
        }
        .frame(maxWidth: .infinity)
        .padding(.horizontal, 32)
        .padding(.vertical, 16)
        .accessibilityElement(children: .combine)
    }

    /// The marketing version and the version code (UI-SPEC §11).
    private var versionText: String {
        let code = app.platform.appVersionCode
        let marketing = Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String
        if let marketing, !marketing.isEmpty { return marketing + " (" + code.description + ")" }
        return "(" + code.description + ")"
    }

    /// The email app, with the version in the subject (SE-5).
    private var feedbackURL: URL {
        var components = URLComponents()
        components.scheme = "mailto"
        components.path = "contact@forge.coko.uk"
        components.queryItems = [URLQueryItem(name: "subject",
                                               value: app.text("app_name", []) + " " + versionText)]
        return components.url ?? URL(string: "mailto:contact@forge.coko.uk")!
    }

    private var sourceURL: URL {
        URL(string: "https://github.com/maagenta/metronomy")!
    }
}

// MARK: - Licences (5.4, ADR-0013, ADR-0060)

/// The libraries and the sounds the app is built with, and their licences.
struct LicencesScreen: View {
    @ObservedObject var app: AppController

    init(app: AppController) { self.app = app }

    var body: some View {
        ScreenScaffold(title: app.text("open_source_licences", []), back: { app.back() }) {
            ScrollView {
                VStack(alignment: .leading, spacing: 0) {
                    Para(text: app.text("licences_text", []))
                    ForEach(items) { item in
                        VStack(alignment: .leading, spacing: 4) {
                            Text(item.name)
                                .text(17)
                            Text(item.licence + " · " + item.holder)
                                .text(14, color: AppPalette.dim)
                                .fixedSize(horizontal: false, vertical: true)
                        }
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .padding(.horizontal, 20)
                        .padding(.vertical, 12)
                        .accessibilityElement(children: .combine)
                    }
                }
                .padding(.bottom, 24)
            }
        }
    }

    /// What the app is built with: the engine, the two libraries it carries, the Drum kit's sounds
    /// (Fluid (R3), MIT) and the fonts (SIL OFL 1.1).
    private var items: [Licence] {
        [
            Licence(name: "tickwave", licence: "Apache License 2.0", holder: "Metronomy"),
            Licence(name: "Signalsmith Stretch", licence: "MIT",
                    holder: "Copyright Geraint Luff / Signalsmith Audio"),
            Licence(name: "stb_vorbis", licence: "Public domain or MIT", holder: "Sean Barrett"),
            Licence(name: app.text("drum_kit_sounds", []), licence: "MIT",
                    holder: "Fluid (R3) SoundFont, Copyright (c) 2000-2002, 2008 Frank Wen"),
            Licence(name: "Rubik, Lobster", licence: "SIL Open Font License 1.1",
                    holder: "The Rubik and Lobster Project Authors"),
        ]
    }
}

/// One library or sound, its licence and who holds it.
private struct Licence: Identifiable {
    let id = UUID()
    let name: String
    let licence: String
    let holder: String
}

// MARK: - Keyboard shortcuts (5.1.6, EX-1)

/// The keys in use now, and the preference that turns them on.
struct ShortcutsScreen: View {
    @ObservedObject var app: AppController

    init(app: AppController) { self.app = app }

    var body: some View {
        ScreenScaffold(title: app.text("keyboard_shortcuts", []), back: { app.back() }) {
            ScrollView {
                VStack(alignment: .leading, spacing: 0) {
                    ToggleRow(title: app.text("keyboard_and_pedals", []),
                              subtitle: app.text("keyboard_and_pedals_detail", []),
                              isOn: Binding(get: { app.s.prefs.bluetoothPedalControls },
                                            set: { value in app.setPrefs { $0.bluetoothPedalControls = value } }))
                    if on {
                        keys(app.text("playback", []), [.playStop, .tapTempo, .mute])
                        keys(app.text("tempo", []), [.tempoUp1, .tempoDown1, .tempoUp5, .tempoDown5])
                        keys(app.text("live_mode", []), [.previousItem, .nextItem])
                    }
                    GroupHeader(title: app.text("everywhere", []))
                    keyRow(app.text("move_between_controls", []),
                           [KeyInput(key: "Tab"), KeyInput(key: "Tab", shift: true)])
                    keyRow(app.text("press_focused", []),
                           on ? [KeyInput(key: "Enter")] : [KeyInput(key: "Enter"), KeyInput(key: "Space")])
                    keyRow(app.text("close_window", []), [KeyInput(key: "Escape")])
                    footer
                }
                .padding(.bottom, 24)
            }
        }
    }

    private var on: Bool { app.s.prefs.bluetoothPedalControls }

    /// The actions of a group, and the keys each of them has.
    @ViewBuilder
    private func keys(_ title: String, _ actions: [ControlAction]) -> some View {
        let rows = actions.compactMap { action -> ShortcutRow? in
            let inputs = app.s.prefs.keyMapping[action] ?? []
            guard !inputs.isEmpty else { return nil }
            return ShortcutRow(name: actionName(action), keys: inputs)
        }
        if !rows.isEmpty {
            GroupHeader(title: title)
            ForEach(rows) { row in
                keyRow(row.name, row.keys)
            }
        }
    }

    private func keyRow(_ name: String, _ keys: [KeyInput]) -> some View {
        HStack(alignment: .center, spacing: 12) {
            Text(name)
                .text(17)
                .fixedSize(horizontal: false, vertical: true)
            Spacer(minLength: 8)
            HStack(spacing: 5) {
                ForEach(Array(keys.enumerated()), id: \.offset) { index, key in
                    if index > 0 {
                        Text(app.text("or", []))
                            .text(13, color: AppPalette.dim)
                    }
                    if key.shift {
                        KeyCap(text: "Shift")
                        Text("+")
                            .text(13, color: AppPalette.dim)
                    }
                    KeyCap(text: keyName(key.key))
                }
            }
            .fixedSize()
        }
        .padding(.horizontal, 20)
        .frame(minHeight: 56)
        .accessibilityElement(children: .combine)
        .accessibilityLabel(name + ", " + keys.map { keyName($0.key) }.joined(separator: ", "))
    }

    /// The foot: the shortcut that is off, and the way to the keys.
    private var footer: some View {
        VStack(alignment: .leading, spacing: 8) {
            if !on {
                HStack(spacing: 6) {
                    Text(app.text("shortcuts_off", []))
                        .text(14, color: AppPalette.dim)
                    Button {
                        app.setPrefs { $0.bluetoothPedalControls = true }
                    } label: {
                        Text(app.text("turn_on", []))
                            .text(14, 600, color: AppPalette.primary)
                    }
                    .accessibilityLabel(app.text("turn_on", []))
                }
                .fixedSize(horizontal: false, vertical: true)
            }
            Button {
                app.push(.keys)
            } label: {
                Text(app.text("change_keys", []))
                    .text(14, 600, color: AppPalette.primary)
            }
            .accessibilityLabel(app.text("change_keys", []))
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(.horizontal, 20)
        .padding(.top, 14)
    }

    private func actionName(_ action: ControlAction) -> String {
        switch action {
        case .playStop: return app.text("action_play_stop", [])
        case .previousItem: return app.text("action_previous_item", [])
        case .nextItem: return app.text("action_next_item", [])
        case .tempoDown5: return app.text("action_tempo_down_5", [])
        case .tempoDown1: return app.text("action_tempo_down_1", [])
        case .tempoUp1: return app.text("action_tempo_up_1", [])
        case .tempoUp5: return app.text("action_tempo_up_5", [])
        case .tapTempo: return app.text("action_tap_tempo", [])
        case .mute: return app.text("action_mute", [])
        }
    }

    /// The name of a key, as it is printed on it.
    private func keyName(_ key: String) -> String {
        switch key {
        case "ArrowLeft": return "←"
        case "ArrowRight": return "→"
        case "ArrowUp": return "↑"
        case "ArrowDown": return "↓"
        case "PageUp": return "Page Up"
        case "PageDown": return "Page Down"
        case "Space": return "Space"
        case "Escape": return "Esc"
        case "Enter": return "Enter"
        case "Tab": return "Tab"
        case "Shift": return "Shift"
        default: return key
        }
    }
}

// MARK: - The pieces the screens share

/// The tabs at the top of a screen (0.1.2).
struct TopTabs: View {
    let titles: [String]
    @Binding var selection: Int

    var body: some View {
        HStack(spacing: 0) {
            ForEach(titles.indices, id: \.self) { index in
                tab(titles[index], index)
            }
        }
        .frame(height: 56)
    }

    private func tab(_ title: String, _ index: Int) -> some View {
        let selected = selection == index
        return Button {
            selection = index
        } label: {
            Text(title)
                .text(17, 500, color: selected ? AppPalette.text : AppPalette.text3)
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                .overlay(alignment: .bottom) {
                    Rectangle()
                        .fill(selected ? AppPalette.primary : AppPalette.line)
                        .frame(height: selected ? 3 : 1)
                }
                .contentShape(Rectangle())
        }
        .buttonStyle(PressStyle())
        .accessibilityLabel(title)
        .accessibilityAddTraits(selected ? [.isButton, .isSelected] : .isButton)
    }
}

/// A row that opens something: an icon, a title, a subtitle and › (0.5.6).
struct MenuLinkRow: View {
    /// A link row of a menu (0.5.6): 72 high, its icon 24; a preference row is 60.
    var tall = false
    let title: String
    var subtitle: String?
    var icon: AppIcon?
    var help: String = ""
    let action: () -> Void

    var body: some View {
        ControlButton(action: action, name: title, help: help) {
            ListRow(title: title, subtitle: subtitle, icon: icon, minHeight: tall ? 72 : Size.row,
                    spacing: tall ? 16 : 12, iconSize: tall ? 24 : 22) { RowChevron() }
        }
        .accessibilityElement(children: .combine)
        .accessibilityLabel(title)
        .accessibilityAddTraits(.isButton)
    }
}

/// A row that opens another app or the browser: ↗ at the end instead of ›.
struct ExternalLinkRow: View {
    let title: String
    var subtitle: String?
    var icon: AppIcon?
    let url: URL
    @Environment(\.openURL) private var openURL

    var body: some View {
        ControlButton(action: { openURL(url) }, name: title) {
            ListRow(title: title, subtitle: subtitle, icon: icon, minHeight: 72, spacing: 16, iconSize: 24) {
                IconView(icon: Icons.external, size: 20, color: AppPalette.dim)
            }
        }
        .accessibilityElement(children: .combine)
        .accessibilityLabel(title)
        .accessibilityAddTraits(.isButton)
    }
}

/// A row with its value at the right, in the blue; a tap opens what changes it.
struct ValueRow: View {
    let title: String
    var subtitle: String?
    var icon: AppIcon?
    let value: String
    var enabled: Bool = true
    var help: String = ""
    let action: () -> Void

    var body: some View {
        ControlButton(action: action, name: title, help: help) {
            ListRow(title: title, subtitle: subtitle, icon: icon, enabled: enabled) { RowValue(text: value, enabled: enabled) }
        }
        .disabled(!enabled)
        .accessibilityElement(children: .combine)
        .accessibilityLabel(title)
        .accessibilityValue(value)
        .accessibilityAddTraits(.isButton)
    }
}

/// A row with a switch and a link: the row opens the screen, the switch turns it on or off.
private struct SplitRow: View {
    let title: String
    var subtitle: String?
    @Binding var isOn: Bool
    let open: () -> Void

    var body: some View {
        // Two elements, as the row looks: the row opens its screen, the switch turns it on or off.
        // VoiceOver and the UI tests find a button that opens and a switch, each with the row's name.
        HStack(spacing: 0) {
            Button(action: open) {
                ListRow(title: title, subtitle: subtitle)
                    .padding(.trailing, -8)
            }
            .buttonStyle(PressStyle())
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(title)
            .accessibilityValue(subtitle ?? "")
            .accessibilityAddTraits(.isButton)
            Rectangle().fill(AppPalette.switchOff).frame(width: 1, height: 32).padding(.trailing, 4)
            Button { isOn.toggle() } label: {
                SwitchMark(on: isOn).padding(.vertical, 8)
            }
            .buttonStyle(PressStyle())
            .accessibilityLabel(title)
            .accessibilityRemoveTraits(.isButton)
            .accessibilityAddTraits(.isToggle)
            .accessibilityValue(isOn ? NSLocalizedString("on", comment: "") : NSLocalizedString("off", comment: ""))
            .padding(.trailing, 20)
        }
        .frame(minHeight: Size.row)
    }
}

/// A paragraph of a screen.
struct Para: View {
    let text: String
    var color: Color = AppPalette.text3
    var size: CGFloat = 15

    var body: some View {
        Text(text)
            .text(size, color: color)
            .lineSpacing(size * 0.3)
            .fixedSize(horizontal: false, vertical: true)
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(.horizontal, 20)
            .padding(.vertical, 6)
    }
}

/// A row with a tick box before its name (0.0.14).
private struct CheckRow: View {
    let title: String
    /// A preset's row says its kind and its tempo under its name, as in Library.
    var preset: (AppIcon, String)?
    let on: Bool
    var bold = false
    let valueText: String
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            HStack(spacing: 16) {
                CheckMark(on: on)
                if let preset {
                    VStack(alignment: .leading, spacing: 6) {
                        Text(title).text(20).lineLimit(1)
                        HStack(spacing: 14) {
                            IconView(icon: preset.0, size: 20, color: AppPalette.text3)
                            Text(preset.1).text(16, color: AppPalette.text3).lineLimit(1)
                        }
                    }
                } else {
                    Text(title)
                        .text(17, bold ? 500 : 400)
                        .lineLimit(1)
                }
                Spacer(minLength: 8)
            }
            .padding(.horizontal, 20)
            .padding(.vertical, preset == nil ? 14 : 10)
            .background(on && preset != nil ? AppPalette.card : Color.clear)
            .contentShape(Rectangle())
        }
        .buttonStyle(PressStyle())
        .accessibilityElement(children: .combine)
        .accessibilityLabel(title)
        .accessibilityValue(valueText)
        .accessibilityAddTraits(on ? [.isButton, .isSelected] : .isButton)
    }
}

/// An action of the shortcuts screen, and the keys it has.
private struct ShortcutRow: Identifiable {
    let id = UUID()
    let name: String
    let keys: [KeyInput]
}

/// A key, as it is printed on the keyboard.
private struct KeyCap: View {
    let text: String

    var body: some View {
        Text(text)
            .text(14, 500)
            .padding(.horizontal, 8)
            .frame(minWidth: 30, minHeight: 30, maxHeight: 30)
            .background(AppPalette.menu, in: RoundedRectangle(cornerRadius: 6, style: .continuous))
            .overlay {
                RoundedRectangle(cornerRadius: 6, style: .continuous)
                    .strokeBorder(AppPalette.outline)
            }
    }
}
