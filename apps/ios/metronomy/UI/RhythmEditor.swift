// The rhythm editor (UI-SPEC §4.1, MO-3): the advanced grid maximized. Three rows, A accent,
// B beat and C subdivision, one column per click, grouped by beat, on one line that scrolls
// sideways with the A/B/C labels pinned. Over the preset editor it is a screen of its own.

import MetronomyCore
import SwiftUI

private let cellSize: CGFloat = 38
private let cellGap: CGFloat = 4
private let beatGap: CGFloat = 14
private let labelWidth: CGFloat = 40

/// 2.1 Rhythm editor, as the view mockups and the Android app draw it (ui/main/RhythmEditor.kt).
struct RhythmEditorView: View {
    @ObservedObject var app: AppController
    @ObservedObject var visual: VisualModel
    /// Over the preset editor: a screen with ← and no bottom bar.
    var overScreen: Bool

    @State private var following = true

    var body: some View {
        VStack(spacing: 0) {
            if overScreen {
                ScreenHeader(title: app.text("tab_pattern", []), back: { app.back() }) { EmptyView() }
            }
            topRow
            grid
                .frame(maxHeight: .infinity)
            CollapsedControls(app: app, onUp: close)
        }
        .background(AppPalette.background)
        .onChange(of: app.s.transport) { _, transport in
            if transport == .playing { following = true }
        }
    }

    private func close() {
        if overScreen { app.back() } else { app.updateUi { $0.editor = false } }
    }

    // MARK: Reset, Mixer, and the way back

    private var topRow: some View {
        HStack(spacing: 0) {
            IconButton(icon: Icons.reset, label: app.text("reset", []), help: app.text("help_editor_reset", []),
                       iconSize: 30, tint: AppPalette.dim) { app.reset() }
            IconButton(icon: Icons.mixer, label: app.text("mixer", []), help: app.text("help_mixer", []),
                       iconSize: 30, tint: AppPalette.dim) { app.openSheet(.volume) }
            Spacer()
            if !overScreen {
                IconButton(icon: Icons.close, label: app.text("close_rhythm_editor", []),
                           help: app.text("help_editor_close", []), tint: AppPalette.dim) {
                    app.updateUi { $0.editor = false }
                }
            }
        }
        .padding(.leading, 12)
        .padding(.trailing, 4)
        .padding(.top, 8)
    }

    // MARK: The grid

    private var grid: some View {
        let pattern = app.pattern()
        return GeometryReader { geo in
            HStack(alignment: .top, spacing: 0) {
                // The labels, pinned at the left, in the colour of what is behind the grid.
                VStack(spacing: 0) {
                    rowLabel(.accent, "A")
                    rowLabel(.beat, "B")
                    rowLabel(.subdivision, "C")
                }
                .frame(width: labelWidth)
                .padding(.top, 32)
                .background(AppPalette.background)

                ScrollViewReader { proxy in
                    ScrollView(.horizontal, showsIndicators: false) {
                        HStack(alignment: .top, spacing: 0) {
                            ForEach(pattern.beats.indices, id: \.self) { beat in
                                beatColumn(pattern: pattern, beat: beat)
                                    .id(beat)
                            }
                            Spacer(minLength: 0)
                        }
                        .frame(minWidth: geo.size.width - labelWidth, alignment: .leading)
                    }
                    .simultaneousGesture(
                        DragGesture().onChanged { _ in
                            // Scrolling by hand stops the following until the next play.
                            following = false
                        }
                    )
                    .onChange(of: visual.playheadBeat) { _, beat in
                        guard following, beat >= 0, beat < pattern.beatsPerBar else { return }
                        withAnimation(.easeInOut(duration: 0.2)) {
                            proxy.scrollTo(beat, anchor: .leading)
                        }
                    }
                }
            }
            .frame(maxHeight: .infinity, alignment: .center)
        }
    }

    /// Tapping a row's name plays that sound, only while stopped (ADR-0023).
    private func rowLabel(_ sound: Sound, _ letter: String) -> some View {
        let name = app.text(playKey(sound), [])
        return ControlButton(action: { app.preview(app.soundSpec(), type: sound.rawValue) },
                             name: name, help: app.text("help_row_label", [])) {
            Text(letter)
                .text(20, 500)
                .frame(width: labelWidth, height: cellSize + cellGap)
        }
        .accessibilityLabel(name)
    }

    private func beatColumn(pattern: Pattern, beat: Int) -> some View {
        let cells = pattern.beats[beat]
        let first = pattern.column(beat: beat, cell: 0)
        let head = visual.column - first
        return VStack(alignment: .leading, spacing: 0) {
            Text((beat + 1).description)
                .text(22)
                .padding(.leading, 4)
                .frame(height: 32, alignment: .topLeading)
            VStack(spacing: cellGap) {
                ForEach(Sound.allCases, id: \.self) { sound in
                    HStack(spacing: cellGap) {
                        ForEach(cells.indices, id: \.self) { cell in
                            gridCell(sounds: cells[cell], beat: beat, cell: cell, sound: sound)
                        }
                    }
                }
            }
            .overlay(alignment: .topLeading) {
                if head >= 0, head < cells.count {
                    RoundedRectangle(cornerRadius: 5)
                        .stroke(AppPalette.text, lineWidth: 2)
                        .frame(width: cellSize + 4)
                        .padding(.vertical, -2)
                        .offset(x: CGFloat(head) * (cellSize + cellGap) - 2)
                        .allowsHitTesting(false)
                }
            }
        }
        .padding(.trailing, beatGap)
        .overlay(alignment: .trailing) {
            if beat < pattern.beatsPerBar - 1 {
                Rectangle()
                    .fill(AppPalette.line)
                    .frame(width: 1)
                    .padding(.top, 32)
                    .offset(x: -beatGap / 2)
            }
        }
    }

    private func gridCell(sounds: Cell, beat: Int, cell: Int, sound: Sound) -> some View {
        let on = sounds & sound.bit != 0
        let name = cellName(beat: beat, cell: cell, sound: sound, on: on)
        return Button { app.toggleCell(beat: beat, cell: cell, sound: sound) } label: {
            RoundedRectangle(cornerRadius: 3)
                .fill(on ? colour(sound) : Color.clear)
                .overlay {
                    RoundedRectangle(cornerRadius: 3)
                        .strokeBorder(on ? Color.white.opacity(0.5) : AppPalette.dim, lineWidth: 1)
                }
                .frame(width: cellSize, height: cellSize)
        }
        .buttonStyle(PressStyle())
        .accessibilityLabel(name)
        .accessibilityAddTraits(on ? [.isButton, .isSelected] : .isButton)
    }

    private func cellName(beat: Int, cell: Int, sound: Sound, on: Bool) -> String {
        app.text("grid_cell", [String(beat + 1), String(cell + 1), app.text(roleWord(sound), [])])
            + ", " + app.text(on ? "on" : "off", [])
    }

    private func roleWord(_ sound: Sound) -> String {
        switch sound {
        case .accent: return "sound_accent_lower"
        case .beat: return "sound_beat_lower"
        case .subdivision: return "sound_subdivision_lower"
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
