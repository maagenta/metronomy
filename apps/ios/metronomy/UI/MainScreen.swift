// The Metronome and Pattern tabs (UI-SPEC §2), laid out as the view mockups and the Android app
// (docs/UI/views 1, 2; ui/main/MainTab.kt): the beat display, the tempo, the stats row or the
// tempo % buttons, the transport and the action row. The controls hidden (1.5) is a state of it.

import MetronomyCore
import SwiftUI

struct MainScreen: View {
    @ObservedObject var app: AppController
    @ObservedObject var visual: VisualModel
    /// The height of the display area and of its counters row, as last measured.
    @State private var areaHeight: CGFloat = 0
    @State private var countersHeight: CGFloat = 0

    var body: some View {
        GeometryReader { geo in
            // Short screens shrink in steps, and past the last one the whole column scrolls (ADR-0061).
            let tight = geo.size.height < 700
            let scroll = geo.size.height < 600
            if scroll {
                ScrollView {
                    column(tight: true, displayHeight: 260)
                }
            } else {
                column(tight: tight, displayHeight: nil)
                    .frame(maxHeight: .infinity)
            }
        }
    }

    private var advanced: Bool { app.s.state.mode == .advanced }
    private var collapsed: Bool { app.s.ui.collapsed }

    @ViewBuilder
    private func column(tight: Bool, displayHeight: CGFloat?) -> some View {
        // What is below the display goes up by the air under it beyond a 20-point threshold, at most
        // 24, and that air goes above the bottom bar (ADR-0070). The air is counted for two rows of
        // lights in the room the counters and the animation leave, so the tempo and the controls
        // are at the same place in both tabs.
        let room = areaHeight - (countersOn ? countersHeight : 0) - (app.s.prefs.beatAnimation ? 50 : 0) - 16
        let spare = (room - 108) / 2 + 4 + (tight ? 4 : 12)
        let lift: CGFloat = displayHeight != nil || areaHeight == 0 ? 0 : min(max(spare - 20, 0), 24)
        VStack(spacing: 0) {
            displayArea(lift: lift)
                .frame(height: displayHeight)
                .frame(maxHeight: displayHeight == nil ? .infinity : nil)
                .onGeometryChange(for: CGFloat.self, of: { $0.size.height }, action: { areaHeight = $0 })
            if collapsed {
                CollapsedControls(app: app, onUp: { app.updateUi { $0.collapsed = false; $0.editor = false } })
            } else {
                VStack(spacing: 0) {
                BpmReadout(app: app, tight: tight)
                TempoSlider(app: app)
                Text(Format.tempoMarking(bpm: app.shownBpm()))
                    .lobster(18, color: AppPalette.text)
                    .frame(maxWidth: .infinity, alignment: .trailing)
                    .padding(.horizontal, 16)
                chevron
                // The tempo % buttons replace the stats while playing; the slot is as high as the
                // taller of the two, so Play and Stop move nothing (ADR-0061, ADR-0070).
                ZStack {
                    if app.playing { TempoPercentButtons(app: app) } else { StatsRow(app: app) }
                }
                .frame(height: 62)
                TransportRow(app: app, visual: visual, tight: tight)
                actionRow(tight: tight)
                }
                .offset(y: -lift)
                .opacity(areaHeight == 0 && displayHeight == nil ? 0 : 1)
                Spacer().frame(height: tight ? 6 : 12)
            }
        }
    }

    // MARK: The display area

    private var countersOn: Bool {
        let p = app.s.prefs
        return p.showElapsedTime || p.showBarCounter || p.showBeatCounter
    }

    private var animationOn: Bool {
        !advanced && app.s.prefs.beatAnimation && app.shownBpm() <= app.s.prefs.hideAnimationAboveBpm
    }

    private func displayArea(lift: CGFloat) -> some View {
        ZStack(alignment: .topTrailing) {
            VStack(spacing: 0) {
                if countersOn {
                    CountersRow(app: app, visual: visual)
                        .onGeometryChange(for: CGFloat.self, of: { $0.size.height }, action: { countersHeight = $0 })
                }
                ZStack {
                    if advanced {
                        MiniGridView(pattern: app.pattern(), column: visual.column, prefs: app.s.prefs,
                                     maxHeight: countersOn ? 136 : 150,
                                     action: { app.updateUi { $0.editor = true } },
                                     helpText: app.text("help_mini_grid", []))
                    } else {
                        BeatLightsView(app: app, visual: visual, pattern: app.pattern(), size: collapsed ? 48 : Size.light)
                    }
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                if animationOn {
                    // The track goes up with the tempo, its line still just above the numbers.
                    BeatAnimationView(app: app, visual: visual)
                        .padding(.bottom, 16 + lift)
                }
            }
            .padding(.top, 16)
            IconButton(icon: Icons.fullScreen, label: app.text("full_screen", []), help: app.text("help_full_screen", []),
                       iconSize: 24, tint: AppPalette.dim) {
                app.updateUi { $0.fullScreen = true }
            }
            .padding(.top, 8)
            .padding(.trailing, 4)
        }
    }

    private var chevron: some View {
        let name = advanced ? app.text("open_rhythm_editor", []) : app.text("hide_controls", [])
        return IconButton(icon: Icons.chevronDown, label: name, help: app.text("help_chevron", []), tint: AppPalette.dim) {
            if advanced {
                app.updateUi { $0.editor = true }
            } else {
                app.updateUi { $0.collapsed = true }
            }
        }
        .frame(maxWidth: .infinity)
    }

    // MARK: The action row (0.4.4)

    private func actionRow(tight: Bool) -> some View {
        let vibrationOnly = app.s.prefs.vibrationMode == .only
        return HStack(spacing: 0) {
            ActionButton(icon: Icons.save, name: app.text("save", []), help: app.text("help_save", []),
                         label: app.text("save_preset", [])) {
                app.openSheet(.save)
            }
            .frame(maxWidth: .infinity)
            ResetButton(app: app)
                .frame(maxWidth: .infinity)
            if advanced {
                ActionButton(icon: Icons.polyrhythm, name: app.text("polyrhythm", []), help: app.text("help_polyrhythm", [])) {
                    app.openSheet(.polyrhythm)
                }
                .frame(maxWidth: .infinity)
            }
            Group {
                if vibrationOnly {
                    ActionButton(icon: Icons.vibration, name: app.text("volume", []),
                                 label: app.text("volume_unavailable", []), disabled: true) {}
                } else {
                    ActionButton(icon: app.s.state.muted ? Icons.volumeOff : Icons.volume, name: app.text("volume", []),
                                 help: app.text("help_volume", []),
                                 label: app.text(app.s.state.muted ? "volume_muted" : "volume", [])) {
                        app.openSheet(.volume)
                    }
                }
            }
            .frame(maxWidth: .infinity)
        }
        .padding(.top, tight ? 4 : 12)
    }
}

// MARK: - The tempo (0.3.1, 0.3.2)

/// The tempo, large, with ±1 / ±5 on either side. A long press opens the BPM entry sheet (TP-5); a
/// tap does nothing.
struct BpmReadout: View {
    @ObservedObject var app: AppController
    var tight = false

    var body: some View {
        let bpm = app.shownBpm()
        HStack(spacing: 0) {
            VStack(spacing: 40) {
                step(-1)
                step(-5)
            }
            Text(bpm.description)
                .text(64, 300)
                .lineLimit(1)
                .minimumScaleFactor(0.6)
                .frame(width: 112)
                .padding(.horizontal, 4)
                .frame(maxHeight: .infinity)
                .contentShape(Rectangle())
                .onLongPressGesture(minimumDuration: 0.45) { app.openSheet(.bpmEntry) }
                .accessibilityLabel(app.text("tempo", []) + ", " + app.text("tempo_bpm", [bpm]) + ", "
                    + Format.tempoMarking(bpm: bpm))
                .accessibilityAction(.default) { app.openSheet(.bpmEntry) }
                .accessibilityAdjustableAction { direction in
                    switch direction {
                    case .increment: app.nudge(1, announceIt: true)
                    case .decrement: app.nudge(-1, announceIt: true)
                    @unknown default: break
                    }
                }
            VStack(spacing: 40) {
                step(1)
                step(5)
            }
        }
        .fixedSize(horizontal: false, vertical: true)
        .frame(maxWidth: .infinity)
        .padding(.top, tight ? 4 : 12)
    }

    private func step(_ delta: Int) -> some View {
        let up = delta > 0
        let size = abs(delta)
        let help = up ? (size == 5 ? "help_tempo_up_5" : "help_tempo_up") : (size == 5 ? "help_tempo_down_5" : "help_tempo_down")
        return StepButton(sign: up ? "+" : "−", step: size, label: app.text(up ? "tempo_up" : "tempo_down", [size]),
                          help: app.text(help, [])) {
            app.nudge(delta, announceIt: true)
        }
    }
}

/// 1 BPM to Maximum BPM (TP-3), always shown: a thin track and a round knob.
struct TempoSlider: View {
    @ObservedObject var app: AppController

    var body: some View {
        let maxBpm = max(app.maxBpm(), 2)
        let bpm = min(max(app.shownBpm(), 1), maxBpm)
        GeometryReader { geo in
            let w = geo.size.width
            let pct = CGFloat(bpm - 1) / CGFloat(maxBpm - 1)
            ZStack(alignment: .leading) {
                Rectangle().fill(Color(0x5a, 0x5a, 0x58)).frame(width: w, height: 2)
                Rectangle().fill(AppPalette.primary).frame(width: w * pct, height: 2)
                Circle().fill(AppPalette.primary).frame(width: 14, height: 14).offset(x: w * pct - 7)
            }
            .frame(maxHeight: .infinity)
            .contentShape(Rectangle())
            .gesture(
                DragGesture(minimumDistance: 0).onChanged { drag in
                    let f = min(1, max(0, drag.location.x / max(w, 1)))
                    app.setTempo(Int((1 + f * CGFloat(maxBpm - 1)).rounded()), shown: true)
                }
            )
        }
        .frame(height: 36)
        .padding(.horizontal, 18)
        .padding(.top, 12)
        .accessibilityElement()
        .accessibilityLabel(app.text("tempo_slider", []))
        .accessibilityValue(app.text("tempo_bpm", [app.shownBpm()]))
        .accessibilityAdjustableAction { direction in
            switch direction {
            case .increment: app.nudge(1, announceIt: true)
            case .decrement: app.nudge(-1, announceIt: true)
            @unknown default: break
            }
        }
    }
}

// MARK: - The stats row (0.4.2) and the tempo % buttons (0.3.4)

/// The label of a stat: in capitals, light and spaced.
struct StatLabel: View {
    let text: String

    var body: some View {
        Text(text.uppercased())
            .font(AppFonts.rubik(12, 300))
            .tracking(3)
            .foregroundStyle(AppPalette.text3)
            .lineLimit(1)
            .padding(.leading, 3)
            .fixedSize()
    }
}

/// A number of the stats row, 1 to 16, chosen from a dropdown (0.0.16).
struct NumberPick: View {
    let label: String
    let value: Int
    let said: String
    let help: String
    var big = false
    let onPick: (Int) -> Void

    var body: some View {
        VStack(spacing: 0) {
            StatLabel(text: label)
            DropdownButton(items: {
                (1 ... 16).map { n in DropdownCenter.Item(title: n.description, selected: n == value) { onPick(n) } }
            }, name: label, help: help) {
                Text(value.description)
                    .text(big ? 30 : 28, 500)
                    .frame(minWidth: 64)
                    .padding(.horizontal, 12)
                    .padding(.vertical, 2)
            }
            .padding(.top, 2)
            .accessibilityLabel(said)
        }
        .frame(maxWidth: .infinity)
    }
}

struct StatsRow: View {
    @ObservedObject var app: AppController

    var body: some View {
        let pattern = app.pattern()
        HStack(alignment: .top, spacing: 0) {
            NumberPick(label: app.text("beats_per_bar_label", []), value: pattern.beatsPerBar,
                       said: app.text("beats_per_bar_label", []) + ", " + pattern.beatsPerBar.description,
                       help: app.text("help_beats_per_bar", [])) { app.setBeats($0, announceIt: true) }
            NumberPick(label: app.text("clicks_per_beat_label", []), value: pattern.clicksPerBeat,
                       said: app.text("clicks_per_beat_label", []) + ", " + pattern.clicksPerBeat.description,
                       help: app.text("help_clicks_per_beat", [])) { app.setClicks($0, announceIt: true) }
            VStack(spacing: 0) {
                StatLabel(text: app.text("tap_tempo", []))
                TapTempoPad(app: app)
                    .padding(.top, 2)
            }
            .frame(maxWidth: .infinity)
        }
        .padding(.top, 6)
    }
}

/// Tap tempo counts the touch going down, not the lift, so taps keep time (TP-6).
struct TapTempoPad: View {
    @ObservedObject var app: AppController
    @EnvironmentObject private var helpCenter: HelpCenter
    @State private var down = false
    @State private var frame: CGRect = .zero

    var body: some View {
        IconView(icon: Icons.tap, size: 40, height: 32, color: AppPalette.dim)
            .frame(width: 64, height: 40)
            .opacity(down ? 0.6 : 1)
            .contentShape(Rectangle())
            .onGeometryChange(for: CGRect.self, of: { $0.frame(in: .global) }, action: { frame = $0 })
            .gesture(
                DragGesture(minimumDistance: 0)
                    .onChanged { _ in
                        if !down {
                            down = true
                            app.tap()
                        }
                    }
                    .onEnded { _ in down = false }
            )
            .simultaneousGesture(LongPressGesture(minimumDuration: 0.8).onEnded { _ in
                helpCenter.show(app.text("tap_tempo", []), app.text("help_tap_tempo", []), frame: frame)
            })
            .accessibilityElement()
            .accessibilityLabel(app.text("tap_tempo", []))
            .accessibilityAddTraits(.isButton)
            .accessibilityAction(.default) { app.tap() }
    }
}

/// While playing, in the stats row's place (TP-9).
struct TempoPercentButtons: View {
    @ObservedObject var app: AppController

    var body: some View {
        HStack(spacing: 0) {
            ForEach(app.s.prefs.percentButtons, id: \.self) { value in
                let on = value == app.s.state.tempoPercent
                ControlButton(action: { app.setPercent(value) }, name: app.text("tempo_percentage", []),
                              help: app.text("help_tempo_percent", [])) {
                    Text("\(value)%")
                        .text(15, color: on ? AppPalette.background : Color(0xe6, 0xe6, 0xe6))
                        .frame(maxWidth: .infinity, minHeight: 52)
                        .background { if on { PercentAccent() } }
                }
                .accessibilityLabel(app.text("tempo_percentage", []) + ", " + value.description + " %")
                .accessibilityAddTraits(on ? [.isButton, .isSelected] : .isButton)
            }
        }
        .overlay(alignment: .top) { Rectangle().fill(Color(0x44, 0x44, 0x42)).frame(height: 1) }
        .overlay(alignment: .bottom) { Rectangle().fill(Color(0x44, 0x44, 0x42)).frame(height: 1) }
        .padding(.leading, 24)
        .padding(.trailing, 12)
        .padding(.top, 10)
    }
}

/// The active tempo % button: blue with 10 pt corners, a 1 pt light on its top edge (white at 40 %)
/// and a 1 pt shade on its bottom edge (black at 15 %).
private struct PercentAccent: View {
    var body: some View {
        let shape = RoundedRectangle(cornerRadius: 10, style: .circular)
        shape.fill(Color(0x78, 0xbc, 0xd6))
            .overlay(alignment: .top) { Rectangle().fill(Color.white.opacity(0.4)).frame(height: 1) }
            .overlay(alignment: .bottom) { Rectangle().fill(Color.black.opacity(0.15)).frame(height: 1) }
            .clipShape(shape)
    }
}

// MARK: - The transport row (0.4.3)

/// The tempo trainer, Play (or Stop), and the timer (or Pause / ▶, with what is left of the
/// count-in or of Stop after).
struct TransportRow: View {
    @ObservedObject var app: AppController
    @ObservedObject var visual: VisualModel
    var tight = false

    var body: some View {
        let playing = app.playing
        let paused = app.s.transport == .paused
        let trainerOn = app.trainerOn()
        HStack(spacing: 0) {
            ActionButton(icon: Icons.trainer, name: app.text("trainer", []), help: app.text("help_trainer", []),
                         label: app.text(trainerOn ? "tempo_trainer_on" : "tempo_trainer_off", []),
                         tint: trainerOn ? AppPalette.primary : AppPalette.icon, iconSize: 36) {
                app.openSheet(.trainer)
            }
            .frame(maxWidth: .infinity)
            PlayButtonView(playing: playing, label: app.text(playing ? "stop" : "play", []),
                           help: app.text(playing ? "help_stop" : "help_play", []),
                           dimmed: !(app.s.soundReady || playing)) {
                app.playStop()
            }
            .frame(maxWidth: .infinity)
            ZStack {
                if !playing {
                    let armed = app.s.state.timer.armed || app.s.state.countIn.enabled
                    ActionButton(icon: Icons.timer, name: app.text("timer", []), help: app.text("help_timer", []),
                                 label: app.text(armed ? "timer_on" : "timer_off", []),
                                 tint: armed ? AppPalette.primary : AppPalette.icon) {
                        app.openSheet(.timer)
                    }
                } else if let countIn = visual.countIn {
                    VStack(spacing: 0) {
                        CountdownView(value: countIn)
                        Text(app.text("count_in", [])).text(11, color: AppPalette.icon)
                    }
                    .accessibilityElement(children: .ignore)
                    .accessibilityLabel(app.text("count_in", []) + ", " + countIn)
                } else {
                    VStack(spacing: 0) {
                        ActionButton(icon: paused ? Icons.play : Icons.pause, name: app.text(paused ? "resume" : "pause", []),
                                     help: app.text(paused ? "help_resume" : "help_pause", []),
                                     iconSize: paused ? 26 : 32) {
                            app.pauseResume()
                        }
                        TimerLeftView(app: app, visual: visual)
                            .frame(height: 18)
                    }
                }
            }
            .frame(maxWidth: .infinity, minHeight: 74)
        }
        .padding(.top, tight ? 8 : 15)
    }
}

/// What is left of Stop after, under Pause: "1:30" or "12 bars", after a small hourglass (TM-3).
struct TimerLeftView: View {
    @ObservedObject var app: AppController
    @ObservedObject var visual: VisualModel

    var body: some View {
        if app.s.state.timer.armed, let text = left {
            HStack(spacing: 4) {
                IconView(icon: Icons.timer, size: 13, height: 14, color: AppPalette.primary)
                Text(text).text(15, color: AppPalette.primary)
            }
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(app.text("stop_after_left", [text]))
        }
    }

    private var left: String? {
        if let seconds = visual.timerLeftSeconds { return Format.short(Int(seconds)) }
        if let bars = visual.timerLeftBars { return app.plural("n_bars", Int(bars)) }
        return nil
    }
}

// MARK: - The controls hidden (1.5) and the BPM strip (0.3.5)

/// Beats/bar · Play · Clicks/beat, and − BPM + across the screen.
struct CollapsedControls: View {
    @ObservedObject var app: AppController
    let onUp: () -> Void

    var body: some View {
        let pattern = app.pattern()
        let playing = app.playing
        VStack(spacing: 0) {
            IconButton(icon: Icons.chevronUp, label: app.text("show_controls", []), help: app.text("help_chevron", []),
                       iconSize: 18, tint: AppPalette.dim, action: onUp)
                .frame(maxWidth: .infinity)
            HStack(spacing: 0) {
                NumberPick(label: app.text("beats_per_bar_label", []), value: pattern.beatsPerBar,
                           said: app.text("beats_per_bar_label", []) + ", " + pattern.beatsPerBar.description,
                           help: app.text("help_beats_per_bar", [])) { app.setBeats($0, announceIt: true) }
                PlayButtonView(playing: playing, label: app.text(playing ? "stop" : "play", []),
                               help: app.text(playing ? "help_stop" : "help_play", [])) {
                    app.playStop()
                }
                .frame(maxWidth: .infinity)
                NumberPick(label: app.text("clicks_per_beat_label", []), value: pattern.clicksPerBeat,
                           said: app.text("clicks_per_beat_label", []) + ", " + pattern.clicksPerBeat.description,
                           help: app.text("help_clicks_per_beat", [])) { app.setClicks($0, announceIt: true) }
            }
            .padding(.bottom, 12)
            BpmStrip(app: app)
        }
    }
}

/// − BPM + across the screen. A long press on the number opens the BPM entry.
struct BpmStrip: View {
    @ObservedObject var app: AppController

    var body: some View {
        let bpm = app.shownBpm()
        // − BPM + share the width 1 : 1.4 : 1, as the Android app's weights do. Layout priorities
        // would not do it: the number, wanting all the width, left − and + with none.
        GeometryReader { geo in
            let side = geo.size.width / 3.4
            HStack(spacing: 0) {
                ControlButton(action: { app.nudge(-1, announceIt: true) }, name: app.text("tempo_down", [1]),
                              help: app.text("help_tempo_down", [])) {
                    Text("−").text(48, 300).frame(width: side, height: geo.size.height)
                }
                .accessibilityLabel(app.text("tempo_down", [1]))
                Text(bpm.description)
                    .text(64, 300)
                    .lineLimit(1)
                    .minimumScaleFactor(0.6)
                    .frame(width: geo.size.width - 2 * side, height: geo.size.height)
                    .contentShape(Rectangle())
                    .onLongPressGesture(minimumDuration: 0.45) { app.openSheet(.bpmEntry) }
                    .accessibilityLabel(app.text("tempo", []) + ", " + app.text("tempo_bpm", [bpm]))
                ControlButton(action: { app.nudge(1, announceIt: true) }, name: app.text("tempo_up", [1]),
                              help: app.text("help_tempo_up", [])) {
                    Text("+").text(48, 300).frame(width: side, height: geo.size.height)
                }
                .accessibilityLabel(app.text("tempo_up", [1]))
            }
        }
        .frame(height: 96)
        .background(AppPalette.menu)
    }
}

// MARK: - Reset (MO-5)

/// A tap resets the pattern; held, its help card shows and a ring fills, and a full ring, 1.5 s in
/// all, resets the tempo too, with a short buzz.
struct ResetButton: View {
    @ObservedObject var app: AppController
    @EnvironmentObject private var helpCenter: HelpCenter
    @State private var progress: Double = 0
    @State private var holding = false
    @State private var fired = false
    @State private var shown = false
    @State private var task: Task<Void, Never>?
    @State private var frame: CGRect = .zero

    var body: some View {
        VStack(spacing: 0) {
            ZStack {
                IconView(icon: Icons.reset, size: 32, color: AppPalette.icon)
                if progress > 0 {
                    Circle()
                        .trim(from: 0, to: progress)
                        .stroke(AppPalette.primary, lineWidth: 3)
                        .rotationEffect(.degrees(-90))
                }
            }
            .frame(width: 40, height: 40)
            Text(app.text("reset", [])).text(11, color: AppPalette.icon)
        }
        .frame(width: 72, height: 56)
        .contentShape(Rectangle())
        .onGeometryChange(for: CGRect.self, of: { $0.frame(in: .global) }, action: { frame = $0 })
        .gesture(
            DragGesture(minimumDistance: 0)
                .onChanged { _ in if !holding { start() } }
                .onEnded { _ in finish() }
        )
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(app.text("reset", []))
        .accessibilityAddTraits(.isButton)
        .accessibilityAction(.default) { app.reset() }
        .accessibilityAction(named: Text(app.text("pattern_and_tempo_reset", []))) { app.reset(withTempo: true) }
    }

    private func start() {
        holding = true
        fired = false
        shown = false
        progress = 0
        task?.cancel()
        task = Task { @MainActor in
            // 0.5 s to recognise the hold, then 1 s of ring.
            try? await Task.sleep(nanoseconds: 500_000_000)
            guard !Task.isCancelled else { return }
            shown = true
            helpCenter.show(app.text("reset", []), app.text("help_reset", []), frame: frame)
            for step in 1 ... 20 {
                try? await Task.sleep(nanoseconds: 50_000_000)
                guard !Task.isCancelled else { return }
                progress = Double(step) / 20.0
            }
            guard !Task.isCancelled else { return }
            fired = true
            progress = 0
            app.platform.vibrateTick()
            app.reset(withTempo: true)
        }
    }

    private func finish() {
        holding = false
        task?.cancel()
        task = nil
        // A tap resets the pattern; a hold that was let go early changes nothing.
        if !fired, !shown { app.reset() }
        progress = 0
    }
}
