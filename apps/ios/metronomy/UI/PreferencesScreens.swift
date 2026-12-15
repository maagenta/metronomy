// The screens Preferences opens: Audio latency, Sound colours, Tempo percentages, Keyboard and
// pedals and MIDI (UI-SPEC §4.5 and §9, views 5.2.3 to 5.2.7, PREFERENCES.md). The Android
// Preferences.kt, ControlScreens.kt and SoundScreens.kt are the reference.

import MetronomyCore
import SwiftUI

// MARK: - Audio latency (5.2.3, EN-5)

/// The offset of the output in use, a slider to move it, and a button that starts the click again
/// so the user can adjust it while listening (UI-SPEC §4.5, PREFERENCES *Latency offset*).
struct LatencyScreen: View {
    @ObservedObject var app: AppController

    init(app: AppController) { self.app = app }

    var body: some View {
        ScreenScaffold(title: app.text("audio_latency", []), back: { app.back() }) {
            ScrollView {
                VStack(alignment: .leading, spacing: 0) {
                    // The output in use, and the offset it has (0.8.4).
                    HStack(spacing: 10) {
                        IconView(icon: Icons.volume, size: 22, color: AppPalette.primary)
                        Text(app.text("output_label", [])).text(15, color: AppPalette.text3)
                        Text(outputName(app.outputKind)).text(15)
                    }
                    .accessibilityElement(children: .combine)
                    Text(offsetText)
                        .text(44, 500, color: AppPalette.primary)
                        .frame(maxWidth: .infinity)
                        .padding(.top, 20)
                    HStack(spacing: 12) {
                        PlayButtonView(playing: app.playing, label: app.text(app.playing ? "stop" : "play", []),
                                       help: app.text(app.playing ? "help_stop" : "help_play", []), size: 56) {
                            app.playStop()
                        }
                        VStack(spacing: 0) {
                            AppSlider(value: Binding(get: { Double(app.latencyOffset()) },
                                                     set: { setOffset(Int($0.rounded())) }),
                                      range: -200 ... 500, step: 5, inset: 0, label: app.text("latency_offset", []),
                                      valueText: offsetText)
                            HStack {
                                Text("−200 ms")
                                Spacer()
                                Text("0")
                                Spacer()
                                Text("+500 ms")
                            }
                            .text(13, color: AppPalette.dim)
                            .padding(.top, -4)
                            .accessibilityHidden(true)
                        }
                    }
                    .padding(.top, 12)
                    Text(app.text("latency_text_a", []))
                        .text(15, color: AppPalette.text3)
                        .lineSpacing(7)
                        .fixedSize(horizontal: false, vertical: true)
                        .padding(.top, 28)
                    Text(app.text("latency_text_phone", [outputName(app.outputKind)]))
                        .text(14, color: AppPalette.dim)
                        .lineSpacing(7)
                        .fixedSize(horizontal: false, vertical: true)
                        .padding(.top, 12)
                }
                .padding(.horizontal, 20)
                .padding(.top, 8)
                .padding(.bottom, 24)
            }
        }
    }

    /// The offset of the output in use, signed.
    private var offsetText: String {
        let value = app.latencyOffset()
        return (value < 0 ? "−" : (value > 0 ? "+" : "")) + abs(value).description + " ms"
    }

    /// The offset one output keeps.
    private func offset(of kind: OutputKind) -> Int {
        let prefs = app.s.prefs
        switch kind {
        case .speaker: return prefs.latencyOffsetSpeakerMs
        case .wired: return prefs.latencyOffsetWiredMs
        case .bluetooth: return prefs.latencyOffsetBluetoothMs
        }
    }

    /// The offset moves the visuals of the output in use; the audio is never moved.
    private func setOffset(_ value: Int) {
        let kind = app.outputKind
        app.setPrefs { prefs in
            switch kind {
            case .speaker: prefs.latencyOffsetSpeakerMs = value
            case .wired: prefs.latencyOffsetWiredMs = value
            case .bluetooth: prefs.latencyOffsetBluetoothMs = value
            }
        }
    }

    /// The name of an output.
    private func outputName(_ kind: OutputKind) -> String {
        switch kind {
        case .speaker: return app.text("output_speaker", [])
        case .wired: return app.text("output_wired", [])
        case .bluetooth: return app.text("output_bluetooth", [])
        }
    }
}

// MARK: - Sound colours (5.2.4, 5.2.4.1)

/// The colour of each of the three sounds, and the palette that chooses it (VI-4, ME-5).
struct ColoursScreen: View {
    @ObservedObject var app: AppController
    /// The sound whose colour is being chosen.
    @State private var picking: PrefSoundChoice?

    init(app: AppController) { self.app = app }

    var body: some View {
        ScreenScaffold(title: app.text("sound_colours", []), back: { app.back() }) {
            ScrollView {
                VStack(alignment: .leading, spacing: 0) {
                    Para(text: app.text("sound_colours_text", []), color: AppPalette.dim, size: 14)
                    ForEach(Sound.allCases, id: \.self) { sound in
                        colourRow(sound)
                    }
                }
                .padding(.bottom, 24)
            }
        }
        .overlay {
            if let choice = picking {
                PrefPaletteDialog(app: app, sound: choice.sound, choose: { colour in
                    app.setPrefs { prefs in
                        switch choice.sound {
                        case .accent: prefs.accentColor = colour
                        case .beat: prefs.beatColor = colour
                        case .subdivision: prefs.subdivisionColor = colour
                        }
                    }
                }, close: { picking = nil })
            }
        }
    }

    /// A row for one sound: its name, its colour and a swatch; a tap opens the palette.
    private func colourRow(_ sound: Sound) -> some View {
        let colour = colour(of: sound)
        return ControlButton(action: { picking = PrefSoundChoice(sound: sound) },
                             name: roleName(sound), help: "") {
            ListRow(title: roleName(sound)) {
                Text(colourName(colour))
                    .text(15, color: AppPalette.text3)
                PrefSwatch(colour: colour)
            }
        }
        .accessibilityElement(children: .combine)
        .accessibilityLabel(roleName(sound) + ", " + colourName(colour))
        .accessibilityAddTraits(.isButton)
    }

    /// The colour of one sound.
    private func colour(of sound: Sound) -> ColourName {
        switch sound {
        case .accent: return app.s.prefs.accentColor
        case .beat: return app.s.prefs.beatColor
        case .subdivision: return app.s.prefs.subdivisionColor
        }
    }

    /// The name of a sound.
    private func roleName(_ sound: Sound) -> String {
        switch sound {
        case .accent: return app.text("sound_accent", [])
        case .beat: return app.text("sound_beat", [])
        case .subdivision: return app.text("sound_subdivision", [])
        }
    }

    /// The name of a colour.
    private func colourName(_ colour: ColourName) -> String {
        switch colour {
        case .red: return app.text("colour_red", [])
        case .orange: return app.text("colour_orange", [])
        case .yellow: return app.text("colour_yellow", [])
        case .green: return app.text("colour_green", [])
        case .blue: return app.text("colour_blue", [])
        case .purple: return app.text("colour_purple", [])
        case .white: return app.text("colour_white", [])
        }
    }
}

// MARK: - Tempo percentages (5.2.5, TP-10)

/// The four buttons that show while the metronome plays, and the fixed 100 % (TP-9, TP-10).
struct PercentagesScreen: View {
    @ObservedObject var app: AppController
    /// What was refused, and why; nil when nothing is wrong.
    @State private var error: String?
    /// The field that was refused, so it can be marked.
    @State private var errorIndex: Int?

    init(app: AppController) { self.app = app }

    var body: some View {
        ScreenScaffold(title: app.text("tempo_percentages", []), back: { app.back() }) {
            ScrollView {
                VStack(alignment: .leading, spacing: 0) {
                    Para(text: app.text("percentages_text", []), color: AppPalette.dim, size: 14)
                    ForEach(0..<4, id: \.self) { index in
                        percentRow(index)
                    }
                    if let error {
                        Text(error)
                            .text(14, color: AppPalette.error)
                            .fixedSize(horizontal: false, vertical: true)
                            .padding(.horizontal, 20)
                            .padding(.top, 4)
                    }
                    Hairline()
                    // 100 % is always there: it is listed, and it cannot be edited (TP-9).
                    ListRow(title: app.text("full_tempo", []), subtitle: app.text("always_there", [])) {
                        RowValue(text: "100 %")
                    }
                    .accessibilityElement(children: .combine)
                }
                .padding(.bottom, 24)
            }
        }
    }

    /// One of the four values: its name, its field and its unit.
    private func percentRow(_ index: Int) -> some View {
        HStack(spacing: 12) {
            Text(app.text("button_n", [index + 1]))
                .text(17)
            Spacer(minLength: 8)
            PrefPercentField(app: app,
                             title: app.text("button_n", [index + 1]),
                             value: Binding(get: { value(index) },
                                            set: { new in setValue(index, new) }),
                             others: others(index),
                             isError: errorIndex == index,
                             report: { message in
                                 error = message
                                 errorIndex = message == nil ? nil : index
                             })
        }
        .padding(.horizontal, 20)
        .padding(.vertical, 8)
    }

    /// The value of one button.
    private func value(_ index: Int) -> Int {
        let values = app.s.prefs.tempoPercentValues
        return index < values.count ? values[index] : 0
    }

    /// The other three values: a new one must differ from them.
    private func others(_ index: Int) -> [Int] {
        app.s.prefs.tempoPercentValues.enumerated().compactMap { $0.offset == index ? nil : $0.element }
    }

    /// A new value is kept at once; the button in use applies it at once (TP-10).
    private func setValue(_ index: Int, _ newValue: Int) {
        let wasActive = app.s.state.tempoPercent == value(index)
        app.setPrefs { prefs in
            var values = prefs.tempoPercentValues
            guard index < values.count else { return }
            values[index] = newValue
            prefs.tempoPercentValues = values
        }
        if wasActive { app.setPercent(newValue) }
    }
}

// MARK: - Keyboard and pedals (5.2.6, 5.2.6.1)

/// The keys that trigger each action, and the capture that adds one (EX-2).
struct KeysScreen: View {
    @ObservedObject var app: AppController
    /// The action waiting for a key.
    @State private var capturing: ControlAction?
    /// The key that was refused, and why.
    @State private var refused: KeyInput?
    /// The capture has the keyboard, so the key goes to it and not to the app.
    @FocusState private var captureFocused: Bool

    init(app: AppController) { self.app = app }

    var body: some View {
        ScreenScaffold(title: app.text("keyboard_and_pedals", []), back: { app.back() }, trailing: {
            HeaderAction(text: app.text("reset", [])) { app.setPrefs { $0.keyMapping = Prefs.defaultKeyMapping } }
        }) {
            ScrollView {
                VStack(alignment: .leading, spacing: 0) {
                    if !on {
                        Para(text: app.text("keys_off_note", []), color: AppPalette.dim, size: 14)
                    }
                    ForEach(ControlAction.allCases, id: \.self) { action in
                        InputRow(action: PrefActionText.name(action, app: app),
                                 detail: PrefActionText.detail(action, app: app),
                                 inputs: keys(of: action).map { (prefChipName($0), app.text("remove_name", [prefKeyName($0.key)])) },
                                 empty: app.text("no_keys", []), button: app.text("add_key", []),
                                 listening: app.text("listening", []), waiting: capturing == action,
                                 onRemove: { index in remove(keys(of: action)[index], from: action) },
                                 onAdd: {
                                     capturing = action
                                     refused = nil
                                 })
                            .opacity(on ? 1 : 0.6)
                    }
                }
                .padding(.bottom, 24)
            }
            .overlay { captureOverlay }
        }
    }

    /// The keys work only while Keyboard and pedals is on.
    private var on: Bool { app.s.prefs.bluetoothPedalControls }

    /// The keys of an action.
    private func keys(of action: ControlAction) -> [KeyInput] {
        app.s.prefs.keyMapping[action] ?? []
    }

    /// A key that is taken away.
    private func remove(_ key: KeyInput, from action: ControlAction) {
        app.setPrefs { prefs in
            let rest = (prefs.keyMapping[action] ?? []).filter { $0 != key }
            if rest.isEmpty {
                prefs.keyMapping.removeValue(forKey: action)
            } else {
                prefs.keyMapping[action] = rest
            }
        }
    }

    // MARK: The capture (5.2.6.1)

    /// What waits for a key: the action, the key that was refused, and the cancel button.
    @ViewBuilder
    private var captureOverlay: some View {
        if let action = capturing {
            AppDialog(title: app.text("press_a_key", []),
                      buttons: [(app.text("cancel", []), stopCapture)], onScrim: stopCapture) {
                VStack(alignment: .leading, spacing: 16) {
                    pressText(PrefActionText.name(action, app: app))
                    waitingBox
                }
            }
            .focusable()
            .focused($captureFocused)
            .onAppear { captureFocused = true }
            .onKeyPress(phases: .down) { press in handle(press, for: action) }
        }
    }

    /// "Press the key or pedal button for Next item.": the dialog's grey with the action in white, as the mock (5.2.6.1).
    private func pressText(_ name: String) -> some View {
        let parts = app.text("press_a_key_text_phone", ["\u{1}"]).components(separatedBy: "\u{1}")
        var text = AttributedString(parts.first ?? "")
        var action = AttributedString(name)
        action.foregroundColor = AppPalette.text
        text += action
        text += AttributedString(parts.dropFirst().joined())
        return Text(text).dialogText()
    }

    /// The box that waits for the key, and says why a key was refused.
    private var waitingBox: some View {
        VStack(spacing: 6) {
            if let refused {
                Text(prefKeyName(refused.key))
                    .text(15, 500, color: AppPalette.primary)
                Text(app.text("close_window", []))
                    .text(14, color: AppPalette.dim)
                Text(app.text("nothing_added", []))
                    .text(14, color: AppPalette.error)
            } else {
                Text(app.text("waiting_for_key", []))
                    .text(15, color: AppPalette.text3)
            }
        }
        .frame(maxWidth: .infinity, minHeight: 56)
        .padding(.vertical, 8)
        .overlay(RoundedRectangle(cornerRadius: 4)
            .strokeBorder(refused == nil ? AppPalette.primary : AppPalette.error, lineWidth: 2))
    }

    /// A key press while the capture is open: it is assigned, or it is refused.
    private func handle(_ press: KeyPress, for action: ControlAction) -> KeyPress.Result {
        let input = prefKeyInput(press)
        // A key with no name of its own is nothing to assign.
        guard !input.key.isEmpty else { return .handled }
        // Escape closes the screen: the app keeps it, so it cannot be assigned.
        if input.key == "Escape" {
            refused = input
            return .handled
        }
        assign(input, to: action)
        return .handled
    }

    /// A key belongs to one action at most: giving one that is in use moves it, and says so.
    private func assign(_ input: KeyInput, to action: ControlAction) {
        let before = app.s.prefs.keyMapping
        let from = before.first(where: { $0.key != action && $0.value.contains(input) })?.key
        var mapping = before.mapValues { $0.filter { $0 != input } }
        mapping[action] = (mapping[action] ?? []).filter { $0 != input } + [input]
        app.setPrefs { $0.keyMapping = mapping }
        capturing = nil
        refused = nil
        if let from {
            app.snack(app.text("key_moved", [prefKeyName(input.key), PrefActionText.name(from, app: app)]),
                      action: app.text("undo", [])) {
                app.setPrefs { $0.keyMapping = before }
            }
        }
    }

    /// The capture ends, with nothing changed.
    private func stopCapture() {
        capturing = nil
        refused = nil
    }
}

// MARK: - MIDI (5.2.7)

/// Everything about MIDI: Use MIDI, the channel, the devices and the actions (EX-3).
struct MidiScreen: View {
    @ObservedObject var app: AppController
    /// The devices connected now, and the input that is being learned.
    @ObservedObject private var midi = Midi.shared
    /// The action waiting for a Note On or a Control Change.
    @State private var learning: ControlAction?

    init(app: AppController) { self.app = app }

    @EnvironmentObject private var modal: ModalCenter

    var body: some View {
        ScreenScaffold(title: app.text("midi", []), back: { app.back() }) {
            ScrollView {
                VStack(alignment: .leading, spacing: 0) {
                    MainSwitch(title: app.text("use_midi", []),
                               isOn: Binding(get: { app.s.prefs.midiControl },
                                             set: { value in app.setPrefs { $0.midiControl = value } }))
                    if !on {
                        Para(text: app.text("midi_off_text", []))
                    }
                    VStack(alignment: .leading, spacing: 0) {
                        ValueRow(title: app.text("midi_channel", []), subtitle: app.text("midi_channel_detail", []),
                                 value: channelName(app.s.prefs.midiChannel)) {
                            modal.show(ChoiceDialog(title: app.text("midi_channel", []),
                                                    options: (0 ... 16).map { (String($0), channelName($0)) },
                                                    selected: String(app.s.prefs.midiChannel),
                                                    cancel: app.text("cancel", []),
                                                    onPick: { picked in
                                                        if let c = Int(picked) { app.setPrefs { $0.midiChannel = c } }
                                                    },
                                                    close: { modal.dismiss() }))
                        }
                        GroupHeader(title: app.text("midi_devices", []))
                        devices
                        GroupHeader(title: app.text("midi_actions", []))
                        ForEach(ControlAction.allCases, id: \.self) { action in
                            InputRow(action: PrefActionText.name(action, app: app),
                                     detail: PrefActionText.detail(action, app: app),
                                     inputs: inputs(of: action).map { (midiName($0), app.text("remove_name", [midiName($0)])) },
                                     empty: app.text("no_input", []), button: app.text("learn", []),
                                     listening: app.text("listening", []), waiting: learning == action,
                                     onRemove: { index in remove(inputs(of: action)[index], from: action) },
                                     onAdd: { learn(action) })
                        }
                    }
                    // Off, the rest is greyed out and keeps its values (5.2.7.3).
                    .opacity(on ? 1 : 0.4)
                    .disabled(!on)
                }
                .padding(.bottom, 24)
            }
        }
        .onAppear { midi.refresh() }
        .onDisappear { midi.learn = nil }
    }

    /// MIDI is off by default.
    private var on: Bool { app.s.prefs.midiControl }

    private func channelName(_ channel: Int) -> String {
        channel == 0 ? app.text("midi_all", []) : channel.description
    }

    /// Learn waits for a Note On or a Control Change, in the row; Learn again or another row's
    /// cancels it.
    private func learn(_ action: ControlAction) {
        if learning == action {
            learning = nil
            midi.learn = nil
            return
        }
        learning = action
        midi.learn = { input in
            self.assign(input, to: action)
            self.learning = nil
            self.midi.learn = nil
        }
    }

    /// The devices the system has now, or the note that there is none.
    @ViewBuilder
    private var devices: some View {
        if midi.devices.isEmpty {
            Para(text: app.text("midi_no_devices", []), color: AppPalette.dim, size: 14)
        } else {
            ForEach(Array(midi.devices.enumerated()), id: \.offset) { entry in
                ListRow(title: entry.element)
            }
        }
    }

    /// An input belongs to one action at most: giving one that is in use moves it.
    private func assign(_ input: MidiInput, to action: ControlAction) {
        var mapping = app.s.prefs.midiMapping.mapValues { $0.filter { $0 != input } }
        mapping[action] = (mapping[action] ?? []) + [input]
        app.setPrefs { $0.midiMapping = mapping }
    }

    /// The inputs of an action.
    private func inputs(of action: ControlAction) -> [MidiInput] {
        app.s.prefs.midiMapping[action] ?? []
    }

    /// An input that is taken away.
    private func remove(_ input: MidiInput, from action: ControlAction) {
        app.setPrefs { prefs in
            let rest = (prefs.midiMapping[action] ?? []).filter { $0 != input }
            if rest.isEmpty {
                prefs.midiMapping.removeValue(forKey: action)
            } else {
                prefs.midiMapping[action] = rest
            }
        }
    }

    /// The name of an input: Note 60, CC 64.
    private func midiName(_ input: MidiInput) -> String {
        switch input.type {
        case .note:
            return app.text("midi_note", []) + " " + input.number.description
        case .controlChange:
            return MidiInputType.controlChange.rawValue + " " + input.number.description
        }
    }
}

// MARK: - The pieces the screens share

/// The sound whose colour is being chosen.
private struct PrefSoundChoice: Identifiable {
    let sound: Sound
    var id: Int { sound.rawValue }
}

/// The palette: the seven named colours; the one in use is ringed, and a tap chooses (5.2.4.1).
private struct PrefPaletteDialog: View {
    @ObservedObject var app: AppController
    let sound: Sound
    let choose: (ColourName) -> Void
    let close: () -> Void

    private let columns = Array(repeating: GridItem(.flexible(), spacing: 8), count: 4)

    var body: some View {
        AppDialog(title: app.text("colour_of", [roleName(sound)]), titleSize: 24, buttons: [], onScrim: close) {
            LazyVGrid(columns: columns, spacing: 12) {
                ForEach(ColourName.allCases, id: \.self) { colour in
                    Button {
                        choose(colour)
                        close()
                    } label: {
                        VStack(spacing: 6) {
                            PrefSwatch(colour: colour, size: 44, chosen: colour == current)
                            Text(colourName(colour))
                                .text(13, colour == current ? 500 : 400)
                                .lineLimit(1)
                        }
                        .frame(maxWidth: .infinity, minHeight: 48)
                        .contentShape(Rectangle())
                    }
                    .buttonStyle(PressStyle())
                    .accessibilityLabel(colourName(colour))
                    .accessibilityAddTraits(colour == current ? [.isButton, .isSelected] : .isButton)
                }
            }
        }
    }

    /// The colour the sound has now.
    private var current: ColourName {
        switch sound {
        case .accent: return app.s.prefs.accentColor
        case .beat: return app.s.prefs.beatColor
        case .subdivision: return app.s.prefs.subdivisionColor
        }
    }

    private func roleName(_ sound: Sound) -> String {
        switch sound {
        case .accent: return app.text("sound_accent", [])
        case .beat: return app.text("sound_beat", [])
        case .subdivision: return app.text("sound_subdivision", [])
        }
    }

    private func colourName(_ colour: ColourName) -> String {
        switch colour {
        case .red: return app.text("colour_red", [])
        case .orange: return app.text("colour_orange", [])
        case .yellow: return app.text("colour_yellow", [])
        case .green: return app.text("colour_green", [])
        case .blue: return app.text("colour_blue", [])
        case .purple: return app.text("colour_purple", [])
        case .white: return app.text("colour_white", [])
        }
    }
}

/// 0.5.11 Main switch: the switch a whole screen depends on, as a card at its top.
struct MainSwitch: View {
    let title: String
    @Binding var isOn: Bool

    var body: some View {
        Button { isOn.toggle() } label: {
            HStack(spacing: 0) {
                Text(title).text(18).frame(maxWidth: .infinity, alignment: .leading)
                SwitchMark(on: isOn)
            }
            .padding(.horizontal, 20)
            .padding(.vertical, 16)
            .background(isOn ? Color(0x3d, 0x4a, 0x52) : AppPalette.menu, in: RoundedRectangle(cornerRadius: 24, style: .continuous))
            .padding(.horizontal, 16)
            .padding(.top, 4)
            .padding(.bottom, 8)
        }
        .buttonStyle(PressStyle())
        .accessibilityLabel(title)
        .accessibilityValue(isOn ? NSLocalizedString("on", comment: "") : NSLocalizedString("off", comment: ""))
        .accessibilityRemoveTraits(.isButton)
        .accessibilityAddTraits(.isToggle)
    }
}

/// 0.8.7 Input row: an action, where it applies, its keys or MIDI inputs as chips with × (a tap
/// removes one), and the button that adds one, which says Listening… while it waits.
struct InputRow: View {
    let action: String
    var detail: String?
    let inputs: [(name: String, removeLabel: String)]
    let empty: String
    let button: String
    let listening: String
    var waiting = false
    let onRemove: (Int) -> Void
    let onAdd: () -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack(alignment: .firstTextBaseline, spacing: 10) {
                Text(action).text(18)
                if let detail { Text(detail).text(13, color: AppPalette.dim) }
            }
            FlowLayout(spacing: 8) {
                if inputs.isEmpty {
                    Text(empty).text(14, color: AppPalette.dim).frame(height: 32)
                }
                ForEach(Array(inputs.enumerated()), id: \.offset) { index, input in
                    HStack(spacing: 2) {
                        Text(input.name).text(14).lineLimit(1)
                        Button { onRemove(index) } label: {
                            IconView(icon: Icons.close, size: 14, color: AppPalette.dim)
                                .frame(width: 28, height: 28)
                        }
                        .buttonStyle(PressStyle())
                        .accessibilityLabel(input.removeLabel)
                    }
                    .padding(.leading, 12)
                    .padding(.trailing, 4)
                    .frame(height: 32)
                    .background(AppPalette.menu, in: Capsule())
                }
                Button(action: onAdd) {
                    Text(waiting ? listening : "+ " + button)
                        .text(14, color: AppPalette.primary)
                        .padding(.horizontal, 12)
                        .frame(height: 32)
                        .overlay(Capsule().strokeBorder(waiting ? AppPalette.primary : AppPalette.outline, lineWidth: 1))
                }
                .buttonStyle(PressStyle())
                .accessibilityLabel(waiting ? listening : button)
            }
        }
        .padding(.horizontal, 20)
        .padding(.vertical, 12)
        .frame(maxWidth: .infinity, minHeight: 76, alignment: .leading)
        .background(waiting ? AppPalette.card : Color.clear)
    }
}

/// Lays its children out in rows, wrapping to the next row when one is full.
struct FlowLayout: Layout {
    var spacing: CGFloat = 8

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let width = proposal.width ?? .infinity
        var x: CGFloat = 0, y: CGFloat = 0, row: CGFloat = 0, widest: CGFloat = 0
        for view in subviews {
            let size = view.sizeThatFits(.unspecified)
            if x > 0, x + size.width > width {
                x = 0
                y += row + spacing
                row = 0
            }
            x += size.width + spacing
            row = max(row, size.height)
            widest = max(widest, x - spacing)
        }
        return CGSize(width: proposal.width ?? widest, height: y + row)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        var x = bounds.minX, y = bounds.minY, row: CGFloat = 0
        for view in subviews {
            let size = view.sizeThatFits(.unspecified)
            if x > bounds.minX, x + size.width > bounds.maxX {
                x = bounds.minX
                y += row + spacing
                row = 0
            }
            view.place(at: CGPoint(x: x, y: y + (row == 0 ? 0 : 0)), proposal: ProposedViewSize(size))
            x += size.width + spacing
            row = max(row, size.height)
        }
    }
}

/// A colour, as the app draws it: the colour itself and its darker ring.
private struct PrefSwatch: View {
    let colour: ColourName
    var size: CGFloat = 28
    /// The colour in use is ringed in white, with a tick.
    var chosen = false

    var body: some View {
        ZStack {
            Circle()
                .fill(colour.color)
            if chosen {
                Circle()
                    .stroke(Color.white, lineWidth: 3)
                    .padding(-3)
                IconView(icon: Icons.check, size: size * 0.45, color: Color.black.opacity(0.75))
            }
        }
        .frame(width: size, height: size)
        .overlay(Circle().strokeBorder(Color.white.opacity(0.25), lineWidth: 2))
    }
}

/// A percentage that is only kept when it can be used: between 10 and 200, not 100, and not one
/// of the other three (TP-10). What is refused says why, and the old value is kept.
private struct PrefPercentField: View {
    @ObservedObject var app: AppController
    let title: String
    @Binding var value: Int
    /// The other three values: a new one must differ from them.
    let others: [Int]
    /// Whether this field is the one that was refused.
    let isError: Bool
    /// What is refused says why; nil when the value is good.
    let report: (String?) -> Void

    @State private var text = ""
    @FocusState private var focused: Bool

    var body: some View {
        TextField("", text: $text)
            .keyboardType(.numberPad)
            .multilineTextAlignment(.center)
            .font(AppFonts.rubik(20))
            .foregroundStyle(AppPalette.text)
            .tint(AppPalette.primary)
            .focused($focused)
            .padding(.horizontal, 8)
            .frame(width: 78, height: 48)
            .fieldFrame(focused: focused, error: isError)
            .toolbar {
                if focused {
                    ToolbarItemGroup(placement: .keyboard) {
                        Spacer()
                        Button { focused = false } label: {
                            Text(app.text("done", [])).font(AppFonts.rubik(17, 500))
                        }
                        .tint(AppPalette.primary)
                    }
                }
            }
            .onAppear { text = value.description }
            .onChange(of: value) { _, new in
                if text != new.description { text = new.description }
            }
            .onChange(of: text) { _, new in
                guard let number = Format.readInt(new, low: 10, high: 200) else {
                    // Not a number in the range: the old value is kept, and the field says why.
                    if !new.isEmpty { report(app.text("percent_range", [])) }
                    return
                }
                if number == 100 {
                    report(app.text("percent_not_100", []))
                    return
                }
                if others.contains(number) {
                    report(app.text("percent_repeated", []))
                    return
                }
                report(nil)
                if number != value { value = number }
            }
            .accessibilityLabel(title)
            .accessibilityValue(value.description)
    }
}

/// The words of the nine actions, and where each of them applies (PREFERENCES §5).
@MainActor
private enum PrefActionText {
    static func name(_ action: ControlAction, app: AppController) -> String {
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

    /// Where the action applies: in live mode, or outside it.
    static func detail(_ action: ControlAction, app: AppController) -> String? {
        switch action {
        case .previousItem, .nextItem: return app.text("live_mode", [])
        case .tempoDown5, .tempoDown1, .tempoUp1, .tempoUp5, .tapTempo: return app.text("outside_live", [])
        case .playStop, .mute: return nil
        }
    }
}

/// The name of a key, as it is printed on it.
private func prefKeyName(_ key: String) -> String {
    switch key {
    case "ArrowLeft": return "Left"
    case "ArrowRight": return "Right"
    case "ArrowUp": return "Up"
    case "ArrowDown": return "Down"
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

/// A key as the app names it, the same way AppRoot reads it.
private func prefKeyInput(_ press: KeyPress) -> KeyInput {
    let name: String
    switch press.key {
    case .leftArrow: name = "ArrowLeft"
    case .rightArrow: name = "ArrowRight"
    case .upArrow: name = "ArrowUp"
    case .downArrow: name = "ArrowDown"
    case .pageUp: name = "PageUp"
    case .pageDown: name = "PageDown"
    case .space: name = "Space"
    case .escape: name = "Escape"
    default: name = String(press.characters)
    }
    return KeyInput(key: name, shift: press.modifiers.contains(.shift))
}

/// The name of a key on its chip: Shift makes it another key.
private func prefChipName(_ key: KeyInput) -> String {
    let name = prefKeyName(key.key)
    return key.shift ? "Shift + " + name : name
}
