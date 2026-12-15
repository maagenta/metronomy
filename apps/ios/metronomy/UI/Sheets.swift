// The bottom sheets (UI-SPEC §4.2), laid out as the view mockups and the Android app
// (ui/sheets/Sheets.kt): the tempo trainer, the timer, the volume and mixer, the polyrhythm
// generator and the BPM entry; Save is a dialog. Settings apply on change; the polyrhythm generator
// is the one that changes nothing until Generate.

import MetronomyCore
import SwiftUI

// MARK: - Fields the sheets share

/// 0.0.12 Number field: a number or a time as mm:ss. The value is kept when the field is confirmed,
/// with Done or by leaving it; an empty or wrong entry is refused and the old value kept (§4.2).
struct NumberBox: View {
    let value: String
    let label: String
    let read: (String) -> Int?
    let onValue: (Int) -> Void
    var width: CGFloat = 78
    var time = false
    var autoFocus = false
    var onDone: () -> Void = {}

    @State private var text = ""
    @FocusState private var focused: Bool

    var body: some View {
        TextField("", text: $text)
            .keyboardType(time ? .numbersAndPunctuation : .numberPad)
            .font(AppFonts.rubik(20))
            .foregroundStyle(AppPalette.text)
            .tint(AppPalette.primary)
            .multilineTextAlignment(.center)
            .focused($focused)
            .submitLabel(.done)
            .onSubmit { commit(); onDone() }
            .onChange(of: text) { _, new in
                let kept = String(new.filter { $0.isNumber || (time && $0 == ":") }.prefix(8))
                if kept != new { text = kept }
            }
            .onChange(of: focused) { was, now in
                if was, !now { commit(); onDone() }
            }
            .onChange(of: value) { _, new in if !focused { text = new } }
            .padding(.horizontal, 8)
            .frame(width: width, height: 48)
            .fieldFrame(focused: focused)
            .toolbar {
                if focused {
                    ToolbarItemGroup(placement: .keyboard) {
                        Spacer()
                        Button { focused = false } label: {
                            Text(NSLocalizedString("done", comment: "")).font(AppFonts.rubik(17, 500))
                        }
                        .tint(AppPalette.primary)
                    }
                }
            }
            .onAppear {
                text = value
                if autoFocus { focused = true }
            }
            .accessibilityLabel(label)
            .accessibilityValue(value)
    }

    private func commit() {
        if let v = read(text) { onValue(v) } else { text = value }
    }
}

/// 0.7.2 Length row: a number field and its unit.
struct LengthRow<Unit: Hashable>: View {
    let label: String
    let value: Int
    let low: Int
    let high: Int
    var time = false
    let units: [(value: Unit, label: String)]
    @Binding var unit: Unit
    let onValue: (Int) -> Void

    var body: some View {
        HStack(spacing: 0) {
            NumberBox(value: time ? Format.field(value) : value.description, label: label,
                      read: { time ? Format.readTime($0, max: high) : Format.readInt($0, low: low, high: high) },
                      onValue: onValue, width: time ? 96 : 78, time: time)
            Spacer(minLength: 8)
            Segmented(options: units, selection: $unit, label: NSLocalizedString("unit_of", comment: ""))
                .frame(width: 170)
        }
        .padding(.horizontal, 20)
        .padding(.vertical, 6)
    }
}

/// 0.7.3 Field row: a label and a number field at the right.
struct FieldRow: View {
    let label: String
    let value: Int
    let low: Int
    let high: Int
    let onValue: (Int) -> Void

    var body: some View {
        HStack(spacing: 0) {
            Text(label).text(16).frame(maxWidth: .infinity, alignment: .leading)
            NumberBox(value: value.description, label: label,
                      read: { Format.readInt($0, low: low, high: high) }, onValue: onValue)
        }
        .padding(.horizontal, 20)
        .padding(.vertical, 6)
    }
}

/// A line of a sheet that names what is under it.
private struct SubHeading: View {
    let text: String
    var bottom: CGFloat = 0

    var body: some View {
        Text(text)
            .text(18)
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(.leading, 20)
            .padding(.top, 12)
            .padding(.bottom, bottom)
    }
}

/// Count-in, in the trainer sheet, the timer sheet and the preset editor: the same setting (TM-5).
struct CountInRows: View {
    @ObservedObject var app: AppController

    var body: some View {
        ToggleRow(title: app.text("count_in", []), help: app.text("help_count_in", []),
                  isOn: Binding(get: { countIn.enabled }, set: { on in update { $0.enabled = on } }))
        if countIn.enabled {
            LengthRow(label: app.text("count_in_length", []), value: countIn.n, low: 1, high: 99,
                      units: [(CountInUnit.bars, app.text("bars", [])), (CountInUnit.beats, app.text("beats", []))],
                      unit: Binding(get: { countIn.unit }, set: { u in update { $0.unit = u } })) { v in
                update { $0.n = v }
            }
        }
    }

    private var countIn: CountIn { app.s.state.countIn }

    private func update(_ f: (inout CountIn) -> Void) {
        var copy = countIn
        f(&copy)
        app.setCountIn(copy)
    }
}

/// Stop after, in the timer sheet (TM-1 to TM-3).
struct TimerRows: View {
    @ObservedObject var app: AppController

    var body: some View {
        ToggleRow(title: app.text("stop_after", []), help: app.text("help_stop_after", []),
                  isOn: Binding(get: { timer.enabled }, set: { on in update { $0.enabled = on } }))
        if timer.enabled {
            let time = timer.unit == .time
            LengthRow(label: app.text("stop_after", []), value: time ? timer.seconds : timer.bars,
                      low: time ? 0 : 1, high: time ? 5999 : 9999, time: time,
                      units: [(TimerUnit.bars, app.text("bars", [])), (TimerUnit.time, app.text("time", []))],
                      unit: Binding(get: { timer.unit }, set: { u in update { $0.unit = u } })) { v in
                update { if time { $0.seconds = v } else { $0.bars = v } }
            }
        }
    }

    private var timer: TimerSpec { app.s.state.timer }

    private func update(_ f: (inout TimerSpec) -> Void) {
        var copy = timer
        f(&copy)
        app.setTimer(copy)
    }
}

// MARK: - Tempo trainer (ST-1 to ST-9)

/// 0.7.5 Check row: a checkbox, its label, and the percentage at the right.
private struct SheetCheckRow: View {
    @ObservedObject var app: AppController
    let label: String
    let on: Bool
    var percent: Int?
    let onToggle: (Bool) -> Void

    var body: some View {
        Button { onToggle(!on) } label: {
            HStack(spacing: 12) {
                CheckMark(on: on)
                Text(label).text(17).frame(maxWidth: .infinity, alignment: .leading)
                if let percent {
                    HStack(spacing: 0) {
                        Text(app.text("up_to", []) + " ").text(14, color: AppPalette.dim)
                        Text("\(percent)%").text(18, 500, color: AppPalette.primary)
                        Text(" " + app.text("of_time", [])).text(14, color: AppPalette.dim)
                    }
                }
            }
            .padding(.horizontal, 20)
            .frame(minHeight: 52)
            .contentShape(Rectangle())
        }
        .buttonStyle(PressStyle())
        .accessibilityElement(children: .combine)
        .accessibilityLabel(label)
        .accessibilityAddTraits(on ? [.isButton, .isSelected] : .isButton)
    }
}

/// The tempo trainer's rows (3.1), also for the preset editor.
struct TrainerRows: View {
    @ObservedObject var app: AppController

    private let over = [0, 30, 60, 120, 300]

    var body: some View {
        ToggleRow(title: app.text("speed_trainer", []), help: app.text("help_speed_trainer", []),
                  isOn: Binding(get: { spec.enabled }, set: { on in update { $0.enabled = on } }))
        if spec.enabled {
            FieldRow(label: app.text("step_bpm", []), value: spec.stepBpm, low: 1, high: app.maxBpm()) { v in
                update { $0.stepBpm = v }
            }
            SubHeading(text: app.text("step_every", []))
            let bars = spec.trigger.unit == .bars
            LengthRow(label: app.text("step_every", []), value: bars ? spec.trigger.bars : spec.trigger.seconds,
                      low: 1, high: bars ? 99 : 600,
                      units: [(TriggerUnit.bars, app.text("bars", [])), (TriggerUnit.seconds, app.text("seconds", []))],
                      unit: Binding(get: { spec.trigger.unit }, set: { u in update { $0.trigger.unit = u } })) { v in
                update { if bars { $0.trigger.bars = v } else { $0.trigger.seconds = v } }
            }
            ToggleRow(title: app.text("maximum_tempo", []), subtitle: app.text("maximum_tempo_detail", []),
                      isOn: Binding(get: { spec.maximumTempoOn }, set: { on in update { $0.maximumTempoOn = on } }))
            if spec.maximumTempoOn {
                FieldRow(label: app.text("maximum_bpm", []), value: spec.maximumBpm, low: 1, high: app.maxBpm()) { v in
                    update { $0.maximumBpm = v }
                }
            }
            SubHeading(text: app.text("shape", []), bottom: 6)
            Segmented(options: [(TrainerShape.up, app.text("shape_up", [])), (TrainerShape.down, app.text("shape_down", [])),
                                (TrainerShape.upThenDown, app.text("shape_up_then_down", []))],
                      selection: Binding(get: { spec.shape }, set: { v in update { $0.shape = v } }),
                      label: app.text("shape", []))
                .padding(.horizontal, 20)
        }
        ToggleRow(title: app.text("mute_bars_beats", []), help: app.text("help_mute_bars_beats", []),
                  isOn: Binding(get: { mute.enabled }, set: { on in updateMute { $0.enabled = on } }))
        if mute.enabled {
            SheetCheckRow(app: app, label: app.text("regular_bars", []), on: mute.regularBars.enabled) { on in
                updateMute { $0.regularBars.enabled = on }
            }
            if mute.regularBars.enabled {
                HStack(spacing: 12) {
                    barsField("play_bars", mute.regularBars.playBars) { v in updateMute { $0.regularBars.playBars = v } }
                    barsField("mute_bars", mute.regularBars.muteBars) { v in updateMute { $0.regularBars.muteBars = v } }
                }
                .padding(.horizontal, 20)
                .padding(.vertical, 6)
            }
            randomRows(app.text("random_bars", []), mute.randomBars) { r in updateMute { $0.randomBars = r } }
            randomRows(app.text("random_beats", []), mute.randomBeats) { r in updateMute { $0.randomBeats = r } }
        }
        CountInRows(app: app)
        Spacer().frame(height: 12)
    }

    private func barsField(_ key: String, _ value: Int, _ set: @escaping (Int) -> Void) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            Text(app.text(key, [])).text(14, color: AppPalette.text3)
            NumberBox(value: value.description, label: app.text(key, []),
                      read: { Format.readInt($0, low: 1, high: 99) }, onValue: set, width: 160)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    @ViewBuilder
    private func randomRows(_ label: String, _ r: RandomMute, _ set: @escaping (RandomMute) -> Void) -> some View {
        SheetCheckRow(app: app, label: label, on: r.enabled, percent: r.enabled ? r.percent : nil) { on in
            var copy = r
            copy.enabled = on
            set(copy)
        }
        if r.enabled {
            AppSlider(value: Binding(get: { Double(r.percent) },
                                     set: { v in var copy = r; copy.percent = Int((v / 5).rounded()) * 5; set(copy) }),
                      range: 5 ... 95, step: 5, label: app.text("percentage_of", [label]),
                      valueText: "\(r.percent)%")
                .padding(.horizontal, 20)
            HStack(spacing: 0) {
                Text(app.text("increase_over", [])).text(15, color: AppPalette.text3).padding(.trailing, 12)
                Segmented(options: over.map { ($0, $0 == 0 ? app.text("off", []) : ($0 < 60 ? "\($0)s" : "\($0 / 60)m")) },
                          selection: Binding(get: { r.increaseOverSeconds },
                                             set: { v in var copy = r; copy.increaseOverSeconds = v; set(copy) }),
                          label: app.text("increase_over_of", [label]))
            }
            .padding(.horizontal, 20)
            .padding(.vertical, 4)
        }
    }

    private var spec: SpeedTrainerSpec { app.s.state.speedTrainer }
    private var mute: MuteSpec { app.s.state.mute }

    private func update(_ f: (inout SpeedTrainerSpec) -> Void) {
        var copy = spec
        f(&copy)
        app.setSpeedTrainer(copy)
    }

    private func updateMute(_ f: (inout MuteSpec) -> Void) {
        var copy = mute
        f(&copy)
        app.setMute(copy)
    }
}

struct TrainerSheet: View {
    @ObservedObject var app: AppController

    var body: some View {
        SheetScaffold(title: app.text("tempo_trainer", [])) {
            ScrollView {
                VStack(spacing: 0) { TrainerRows(app: app) }
            }
            .scrollDismissesKeyboard(.immediately)
        }
    }
}

// MARK: - Timer (TM-1 to TM-7)

struct TimerSheet: View {
    @ObservedObject var app: AppController

    var body: some View {
        SheetScaffold(title: app.text("timer", [])) {
            ScrollView {
                VStack(spacing: 0) {
                    CountInRows(app: app)
                    TimerRows(app: app)
                    Spacer().frame(height: 12)
                }
            }
            .scrollDismissesKeyboard(.immediately)
        }
    }
}

// MARK: - Volume and mixer (SN-3 to SN-5)

struct VolumeSheet: View {
    @ObservedObject var app: AppController

    var body: some View {
        let pattern = app.s.state.mode == .advanced
        SheetScaffold(title: app.text("volume_and_mixer", []), trailing: {
            IconButton(icon: Icons.reset, label: app.text("restore_mixer", []), help: app.text("help_restore_mixer", []),
                       iconSize: 22, tint: app.s.state.mixer.isDefault ? AppPalette.disabled : AppPalette.text,
                       enabled: !app.s.state.mixer.isDefault) {
                app.restoreMixer()
            }
        }) {
            ScrollView {
                VStack(spacing: 0) {
                    ToggleRow(title: app.text("mute", []), help: app.text("help_mute", []),
                              isOn: Binding(get: { app.s.state.muted }, set: { app.setMuted($0) }))
                    ForEach(Array(Sound.allCases.enumerated()), id: \.offset) { index, sound in
                        FaderRow(app: app, label: pattern ? ["A", "B", "C"][index] : app.text(roleWord(sound), []),
                                 value: app.s.state.mixer.value(for: sound), colour: colour(sound),
                                 nameLabel: app.text(playKey(sound), []),
                                 onName: { app.preview(app.soundSpec(), type: sound.rawValue) }) { value in
                            app.setFader { $0.set(value, for: sound) }
                        }
                    }
                    FaderRow(app: app, label: app.text("master", []), value: app.s.state.masterVolume,
                             colour: AppPalette.text, nameLabel: nil, onName: nil) { app.setVolume($0) }
                }
            }
        }
    }

    private func roleWord(_ sound: Sound) -> String {
        switch sound {
        case .accent: return "sound_accent"
        case .beat: return "sound_beat"
        case .subdivision: return "sound_subdivision"
        }
    }

    private func playKey(_ sound: Sound) -> String {
        switch sound {
        case .accent: return "play_sound_accent"
        case .beat: return "play_sound_beat"
        case .subdivision: return "play_sound_subdivision"
        }
    }

    private func colour(_ sound: Sound) -> Color {
        switch sound {
        case .accent: return app.s.prefs.accentColor.color
        case .beat: return app.s.prefs.beatColor.color
        case .subdivision: return app.s.prefs.subdivisionColor.color
        }
    }
}

/// 0.7.7 Fader row: a name, which plays the sound, and its slider in its colour.
private struct FaderRow: View {
    @ObservedObject var app: AppController
    let label: String
    let value: Int
    let colour: Color
    let nameLabel: String?
    let onName: (() -> Void)?
    let onValue: (Int) -> Void

    var body: some View {
        HStack(spacing: 0) {
            Group {
                if let onName {
                    ControlButton(action: onName, name: label, help: app.text("help_row_label", [])) {
                        Text(label).text(16).frame(width: 120, alignment: .leading).padding(.vertical, 12)
                    }
                    .accessibilityLabel(nameLabel ?? label)
                } else {
                    Text(label).text(16).frame(width: 120, alignment: .leading).padding(.vertical, 12)
                }
            }
            AppSlider(value: Binding(get: { Double(value) }, set: { onValue(Int($0.rounded())) }), range: 0 ... 150,
                      color: colour, label: label, valueText: "\(value) %")
        }
        .padding(.leading, 20)
        .padding(.trailing, 12)
        .frame(minHeight: 52)
    }
}

// MARK: - Polyrhythm generator (MO-4)

struct PolyrhythmSheet: View {
    @ObservedObject var app: AppController
    @State private var a = 4
    @State private var b = 3
    @State private var c: Int?
    @State private var started = false

    var body: some View {
        let colours = [app.s.prefs.accentColor.color, app.s.prefs.beatColor.color, app.s.prefs.subdivisionColor.color]
        SheetScaffold(title: app.text("polyrhythm", [])) {
            VStack(spacing: 0) {
                HStack(spacing: 0) {
                    picker(app.text("voice_a", []), (1 ... 16).filter { fits(a: $0, b: b, c: c) }.map { $0.description },
                           a.description, colours[0]) { a = Int($0) ?? a; fix() }
                    picker(app.text("voice_b", []), (1 ... 16).filter { fits(a: a, b: $0, c: c) }.map { $0.description },
                           b.description, colours[1]) { b = Int($0) ?? b; fix() }
                    picker(app.text("voice_c", []), ["-"] + (1 ... 16).filter { fits(a: a, b: b, c: $0) }.map { $0.description },
                           c?.description ?? "-", colours[2]) { c = $0 == "-" ? nil : Int($0); fix() }
                }
                .padding(.horizontal, 20)
                .padding(.vertical, 12)
                Text(caption)
                    .text(18)
                    .multilineTextAlignment(.center)
                    .frame(maxWidth: .infinity)
                    .padding(.horizontal, 20)
                    .padding(.vertical, 4)
                Text(app.plural("n_clicks_per_beat", Pattern.polyClicks(a: a, b: b, c: c)))
                    .text(14, color: AppPalette.dim)
                    .frame(maxWidth: .infinity)
                    .padding(.horizontal, 20)
                Text(app.text("poly_replaces", []))
                    .text(14, color: AppPalette.dim)
                    .multilineTextAlignment(.center)
                    .frame(maxWidth: .infinity)
                    .padding(20)
                FilledButton(text: app.text("generate", []), enabled: fits(a: a, b: b, c: c), fullWidth: true) {
                    app.generatePolyrhythm(a: a, b: b, c: c)
                    app.openSheet(nil)
                }
                .padding(.horizontal, 20)
            }
        }
        .onAppear {
            guard !started else { return }
            started = true
            a = app.pattern().beatsPerBar
            b = fits(a: a, b: 3, c: nil) ? 3 : a
        }
    }

    private var caption: String {
        if let c { return app.text("poly_three", [b.description, c.description, a.description]) }
        return app.text("poly_two", [b.description, a.description])
    }

    private func fits(a: Int, b: Int, c: Int?) -> Bool {
        Pattern.polyFits(a: a, b: b, c: c)
    }

    private func fix() {
        if !fits(a: a, b: b, c: nil) { b = [1, 2, 3, 4, 6, 8].first { fits(a: a, b: $0, c: nil) } ?? a }
        if c != nil, !fits(a: a, b: b, c: c) { c = nil }
    }

    private func picker(_ label: String, _ options: [String], _ value: String, _ colour: Color,
                        _ onPick: @escaping (String) -> Void) -> some View {
        VStack(spacing: 0) {
            Text(label).text(16)
            DropdownButton(items: {
                options.map { o in DropdownCenter.Item(title: o, selected: o == value) { onPick(o) } }
            }, name: label) {
                Text(value)
                    .text(30, 500, color: colour)
                    .padding(.horizontal, 20)
                    .padding(.vertical, 4)
            }
            .padding(.top, 6)
            .accessibilityLabel(label + ", " + value)
        }
        .frame(maxWidth: .infinity)
    }
}

// MARK: - BPM entry (TP-5)

/// An exact tempo typed in; out of range is clamped, not refused (TP-5).
struct BpmEntrySheet: View {
    @ObservedObject var app: AppController

    var body: some View {
        SheetScaffold(title: app.text("tempo", [])) {
            HStack(spacing: 0) {
                NumberBox(value: app.shownBpm().description, label: app.text("tempo", []),
                          read: { Int($0.trimmingCharacters(in: .whitespaces)) },
                          onValue: { app.setTempo(min(max($0, 1), app.maxBpm()), announce: true, shown: true) },
                          width: 140, autoFocus: true, onDone: { app.openSheet(nil) })
                Text(" BPM").text(20, color: AppPalette.dim)
                Spacer(minLength: 8)
                FilledButton(text: app.text("done", [])) { app.openSheet(nil) }
            }
            .padding(20)
        }
    }
}

// MARK: - Save (PR-1)

/// 1.11 Save preset: a name, filled in; a taken name cannot be saved (ADR-0034).
struct SaveDialog: View {
    @ObservedObject var app: AppController
    @State private var name = ""
    @State private var loadedId: String?
    @State private var started = false

    var body: some View {
        AppDialog(title: app.text("save_preset", []),
                  buttons: [(app.text("cancel", []), { app.openSheet(nil) })]
                      + (problem == nil ? [(app.text("save", []), save)] : []),
                  onScrim: { app.openSheet(nil) }) {
            VStack(alignment: .leading, spacing: 0) {
                NameField(text: $name, label: app.text("name", []),
                          error: name.trimmingCharacters(in: .whitespaces).isEmpty ? nil : problem,
                          autoFocus: true, onSubmit: save)
                Text(app.text("save_helper", []))
                    .text(13, color: AppPalette.dim)
                    .fixedSize(horizontal: false, vertical: true)
                    .padding(.top, 8)
                    .padding(.leading, 4)
            }
        }
        .onAppear {
            guard !started else { return }
            started = true
            let (start, loaded) = app.saveName()
            name = start
            loadedId = loaded?.id
        }
    }

    /// A name that is empty or taken cannot be saved: the field says why (ADR-0034).
    private var problem: String? {
        let trimmed = name.trimmingCharacters(in: .whitespacesAndNewlines)
        if trimmed.isEmpty { return app.text("name_empty", []) }
        if app.nameTaken(trimmed, exceptId: loadedId ?? app.s.state.loadedPresetId) { return app.text("name_taken_preset", []) }
        return nil
    }

    private func save() {
        guard problem == nil else { return }
        app.openSheet(nil)
        app.savePreset(name: name)
    }
}

// MARK: - The notification controls, at the first Play (UI-SPEC §7)

struct RationaleSheet: View {
    @ObservedObject var app: AppController

    var body: some View {
        SheetScaffold(title: app.text("notification_controls", [])) {
            VStack(alignment: .leading, spacing: 0) {
                Text(app.text("notification_rationale", []))
                    .text(16, color: AppPalette.text3)
                    .lineSpacing(5)
                    .fixedSize(horizontal: false, vertical: true)
                    .padding(.top, 4)
                Text(app.text("notification_rationale_note", []))
                    .text(14, color: AppPalette.dim)
                    .fixedSize(horizontal: false, vertical: true)
                    .padding(.vertical, 20)
                HStack(spacing: 0) {
                    AppTextButton(text: app.text("not_now", [])) { go() }
                    Spacer()
                    FilledButton(text: app.text("continue_action", [])) { go() }
                }
            }
            .padding(.horizontal, 20)
        }
    }

    /// Either choice records that the rationale was shown, and the metronome starts.
    private func go() {
        app.openSheet(nil)
        app.play()
    }
}
