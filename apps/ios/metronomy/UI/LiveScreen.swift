// Live mode (UI-SPEC §6, views 4.5 to 4.5.8; ADR-0020): the one screen made to be read at two
// metres under stage lighting. The item and its beat display, Bar and Beat, the song and the
// setlist time, and five keys across the foot. The items themselves are in the Setlist sheet, with
// the pause between items fixed at its top. The Android Live.kt, the web's live.ts.

import Foundation
import MetronomyCore
import SwiftUI

// MARK: - Live mode

/// Live mode over a setlist: the item on screen, its beat display, the counters and the
/// transport (UI-SPEC §6, view 4.5).
struct LiveScreen: View {
    @ObservedObject var app: AppController
    @ObservedObject var visual: VisualModel
    /// The setlist being played.
    let setlistId: String

    init(app: AppController, visual: VisualModel, setlistId: String) {
        self.app = app
        self.visual = visual
        self.setlistId = setlistId
    }

    var body: some View {
        ScreenScaffold(title: setlist?.name ?? "", back: { app.live.close() }, trailing: { headerAction }) {
            if current == nil {
                emptyState
            } else {
                playing
            }
        }
    }

    // MARK: What the setlist holds

    private var setlist: Setlist? {
        app.s.library.setlists.first { $0.id == setlistId }
    }

    /// The items, in the order the setlist lists them.
    private var items: [Preset] { app.live.presets() }

    /// The cursor: the item the screen shows.
    private var index: Int { app.s.ui.live?.index ?? 0 }

    /// The item the cursor is on.
    private var current: Preset? { items.indices.contains(index) ? items[index] : nil }

    /// A jump that waits for the end of the bar.
    private var queued: Int? { app.s.ui.live?.queued }

    /// The pattern of the item on screen.
    private var pattern: Pattern { current?.pattern ?? Pattern.standard() }

    /// The tempo the item plays at: its own, at the tempo percentage.
    private var itemTempo: Int64 {
        Int64((Double(current?.tempo ?? 0) * Double(app.s.state.tempoPercent) / 100.0).rounded())
    }

    // MARK: The header

    /// Setlist, opening the sheet of the items. It goes when the setlist is empty: the sheet would
    /// be empty too (4.5.5).
    @ViewBuilder
    private var headerAction: some View {
        if current != nil {
            IconButton(icon: Icons.setlist, label: app.text("setlist", []), tint: AppPalette.text) {
                app.openSheet(.liveSetlist)
            }
        }
    }

    // MARK: The screen with an item on it

    private var playing: some View {
        VStack(spacing: 0) {
            VStack(spacing: 0) {
                Text("\(index + 1) / \(items.count)")
                    .text(16, color: AppPalette.dim)
                    .padding(.top, 12)
                    .accessibilityLabel(app.text("item_of", [String(index + 1), String(items.count)]))
                Text(current?.name ?? "")
                    .text(nameSize, 500)
                    .lineLimit(1)
                    .truncationMode(.tail)
                    .padding(.horizontal, 24)
                    .padding(.vertical, 4)
                Text(app.presetSummary(tempo: itemTempo, pattern: pattern))
                    .text(18, color: AppPalette.text3)
                    .lineLimit(1)
                Spacer().frame(height: 24)
                display
                Spacer(minLength: 0)
                HStack(spacing: 0) {
                    Spacer(minLength: 0)
                    counter(app.text("bar", []), waitLeft != nil ? "1" : visual.bar.description, 90)
                    Spacer(minLength: 0)
                    if let waitLeft {
                        counter(app.text("next_in", []), Format.field(waitLeft), 56, AppPalette.primary)
                    } else if let countIn = visual.countIn {
                        counter(app.text("count_in", []), countIn, 90, AppPalette.yellow)
                    } else {
                        counter(app.text("beat", []), visual.beatNo.description, 90)
                    }
                    Spacer(minLength: 0)
                }
                Spacer(minLength: 0)
                HStack(spacing: 0) {
                    Spacer(minLength: 0)
                    counter(app.text("song", []), Format.clock(songSeconds), 40)
                    Spacer(minLength: 0)
                    counter(app.text("setlist", []), Format.clock(setlistSeconds), 40, AppPalette.text3)
                    Spacer(minLength: 0)
                }
            }
            .frame(maxHeight: .infinity)
            transport
        }
    }

    private var waitLeft: Int? { app.live.waitLeft() }

    /// The song's time; 0 while waiting between items and when stopped.
    private var songSeconds: Int {
        waitLeft != nil || app.s.transport == .idle ? 0 : Int(visual.elapsed)
    }

    /// The setlist's time: what earlier items played, and this run.
    private var setlistSeconds: Int {
        let run = waitLeft != nil || app.s.transport == .idle ? 0 : Int(visual.runElapsed)
        return Int(app.s.ui.live?.setlistSeconds ?? 0) + run
    }

    private func counter(_ label: String, _ value: String, _ size: CGFloat, _ color: Color = AppPalette.text) -> some View {
        VStack(spacing: 0) {
            Text(label).text(16, color: AppPalette.text3)
            Text(value)
                .text(size, 300, color: color)
                .lineLimit(1)
                .monospacedDigit()
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(label + ", " + value)
    }

    /// The longer the name, the smaller the type, so the lights never move from item to item.
    private var nameSize: CGFloat {
        let length = current?.name.count ?? 0
        if length <= 18 { return 32 }
        if length <= 21 { return 28 }
        if length <= 25 { return 24 }
        return 22
    }

    /// The beat display: the lights of a Metronome item, the mini-grid of a Pattern one (4.5.3).
    /// The lights are read here, not tapped: nothing on stage opens an editor by mistake.
    @ViewBuilder
    private var display: some View {
        if current?.mode == .advanced {
            MiniGridView(pattern: pattern, column: visual.column, prefs: app.s.prefs, maxHeight: 120)
        } else {
            BeatLightsView(app: app, visual: visual, pattern: pattern, interactive: false)
        }
    }

    // MARK: The transport (0.4.7)

    /// Previous · Play/Pause · Stop · Stop setlist · Next, five equal keys across the foot.
    private var transport: some View {
        HStack(spacing: 10) {
            LiveTransportKey(icon: Icons.previous, iconSize: 32, name: app.text("previous_item", []),
                             help: app.text("help_live_previous", []), disabled: index == 0, queued: queuedBack) {
                app.live.previous()
            }
            LiveTransportKey(icon: isPlaying ? Icons.pause : Icons.play, iconSize: isPlaying ? 32 : 24, name: playName,
                             help: app.text(isPlaying ? "help_live_pause" : "help_live_play", []),
                             accent: true, disabled: countingIn) {
                app.live.pauseResume()
            }
            LiveTransportKey(icon: Icons.stop, iconSize: 22, name: app.text("stop_item", []),
                             help: app.text("help_live_stop", [])) {
                app.live.stop()
            }
            LiveTransportKey(icon: Icons.stopSetlist, iconSize: 30, name: app.text("stop_setlist", []),
                             help: app.text("help_live_stop_setlist", [])) {
                app.live.stopSetlist()
            }
            LiveTransportKey(icon: Icons.next, iconSize: 32, name: app.text("next_item", []),
                             help: app.text("help_live_next", []), disabled: index >= items.count - 1, queued: queuedOn) {
                app.live.next()
            }
        }
        .padding(.horizontal, 16)
        .padding(.vertical, 28)
    }

    /// Playing or waiting: the pause key is showing.
    private var isPlaying: Bool {
        app.s.transport == .playing || app.s.transport == .waiting
    }

    /// A count-in is running: there is no pause during one (§3).
    private var countingIn: Bool {
        visual.countIn != nil && app.s.transport == .playing
    }

    /// What the play key says: Pause while playing, Play when stopped, and during a count-in that
    /// there is no pause.
    private var playName: String {
        if countingIn { return app.text("pause_not_in_count_in", []) }
        return app.text(isPlaying ? "pause" : "play", [])
    }

    /// The jump waiting for the bar is before the cursor: the previous key is ringed.
    private var queuedBack: Bool {
        guard let queued else { return false }
        return queued < index
    }

    /// The jump waiting for the bar is after the cursor: the next key is ringed.
    private var queuedOn: Bool {
        guard let queued else { return false }
        return queued > index
    }

    // MARK: A setlist with nothing in it (4.5.5)

    private var emptyState: some View {
        EmptyStateView(icon: Icons.setlistsEmpty, heading: app.text("setlist_no_presets", []),
                       text: app.text("setlist_no_presets_text", []), action: app.text("add_presets", [])) {
            addPresets()
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }

    /// The setlist's editor, to add the presets it plays.
    private func addPresets() {
        app.live.close()
        SetlistDraft.shared.begin(id: setlistId, library: app.s.library)
        app.push(.setlistEditor(setlistId: setlistId))
    }
}

// MARK: - The setlist sheet

/// The items of the setlist being played (4.5.6): the pause between items fixed under the title,
/// and every item, the current one marked. A tap on an item jumps to it, and that is all an item
/// does: no long-press edit, and the header has no menu. The sheet opens with the current item in
/// view, and the items scroll under the pause row (4.5.6.1).
struct LiveSetlistSheet: View {
    @ObservedObject var app: AppController
    /// The pause row is a field while it is being edited.
    @State private var editing = false

    init(app: AppController) {
        self.app = app
    }

    var body: some View {
        SheetScaffold(title: setlist?.name ?? app.text("setlist", [])) {
            VStack(spacing: 0) {
                PauseRow(app: app, seconds: pause, editing: $editing) { value in
                    app.setPause(setlistId: setlist?.id ?? "", seconds: value)
                }
                Rectangle().fill(AppPalette.current).frame(height: 1)
                itemList
            }
        }
    }

    // MARK: What the setlist holds

    private var setlist: Setlist? { app.live.setlist() }

    /// The items, in the order the setlist lists them.
    private var items: [Preset] { app.live.presets() }

    /// The cursor: the item the screen shows.
    private var index: Int { app.s.ui.live?.index ?? 0 }

    /// A jump that waits for the end of the bar.
    private var queued: Int? { app.s.ui.live?.queued }

    /// The pause between the items, in seconds; 0 is none.
    private var pause: Int { setlist?.pauseBetweenItemsSeconds ?? 0 }

    // MARK: The items

    /// Every item, the current one marked, a jump that waits for the bar ringed. The list is lazy:
    /// only the rows on screen are drawn, so a setlist of 500 items is no trouble.
    private var itemList: some View {
        ScrollViewReader { proxy in
            ScrollView {
                LazyVStack(spacing: 0) {
                    ForEach(Array(items.enumerated()), id: \.offset) { offset, preset in
                        Button { app.live.go(offset) } label: {
                            ItemRow(position: offset + 1, name: preset.name, bpm: bpm(of: preset),
                                    current: offset == index, queued: offset == queued)
                        }
                        .buttonStyle(PressStyle())
                        .accessibilityElement(children: .combine)
                        .accessibilityLabel(app.text("item_of", [String(offset + 1), String(items.count)]) + ", "
                                            + preset.name + ", " + app.text("tempo_bpm", [bpm(of: preset)]))
                        .accessibilityAddTraits(offset == index ? [.isButton, .isSelected] : .isButton)
                        .id(offset)
                    }
                }
            }
            .frame(maxHeight: .infinity)
            .onAppear {
                // The sheet opens with the current item in view (4.5.6.1).
                DispatchQueue.main.async {
                    proxy.scrollTo(index, anchor: .center)
                }
            }
        }
    }

    /// The tempo the item holds, as the row shows it.
    private func bpm(of preset: Preset) -> Int {
        Int((Double(preset.tempo) / Double(Metronomy.micro)).rounded())
    }
}

// MARK: - The pieces of the two screens

/// One key of Live mode's transport (0.4.7): 72 high, the play key in the accent colour, a jump
/// that waits for the bar ringed in blue.
private struct LiveTransportKey: View {
    let icon: AppIcon
    let iconSize: CGFloat
    let name: String
    let help: String
    var accent = false
    var disabled = false
    var queued = false
    let action: () -> Void

    var body: some View {
        let dim: Double = disabled && accent ? 0.45 : 1
        let color: Color = disabled && !accent ? AppPalette.disabled
            : (queued ? AppPalette.primary : (accent ? Color.white : AppPalette.text))
        ControlButton(action: action, name: name, help: help) {
            IconView(icon: icon, size: iconSize, color: color.opacity(dim))
                .frame(maxWidth: .infinity)
                .frame(height: 72)
                .background((accent ? AppPalette.play : AppPalette.current).opacity(dim),
                            in: RoundedRectangle(cornerRadius: 16, style: .continuous))
                .overlay {
                    if queued {
                        RoundedRectangle(cornerRadius: 16, style: .continuous)
                            .strokeBorder(AppPalette.primary, lineWidth: 3)
                    }
                }
        }
        .allowsHitTesting(!disabled)
        .accessibilityLabel(name)
        .accessibilityAddTraits(.isButton)
    }
}
