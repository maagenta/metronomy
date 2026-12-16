// What shows the music (UI-SPEC §2.2, §6): the beat lights, the mini-grid of the Pattern tab, the
// counters, the beat animation, the full-screen display and the screen flash, drawn as the view
// mockups and the Android app draw them (docs/UI/views 0.2.x, ui/main/Display.kt). All of it is
// drawn from the playback position, so it stays animated when the system reduces motion.

import MetronomyCore
import SwiftUI

private let mutedFill = Color(0x7d, 0x7d, 0x7d)
private let mutedRing = Color(0x4d, 0x4d, 0x4d)

// MARK: - The beat lights (0.2.2, VI-1, ME-5)

/// One light per beat, up to 16. Up to 7 share one row; from 8 the row is compact, 8 columns across
/// the full width, and 9 to 16 wrap to a second row. The current beat keeps its size and gets a
/// white ring (ADR-0069).
struct BeatLightsView: View {
    @ObservedObject var app: AppController
    @ObservedObject var visual: VisualModel
    /// The pattern the lights show: the main screen's, or the item playing in live mode.
    var pattern: Pattern
    /// Live mode's lights are read, not tapped.
    var interactive = true
    /// Full screen: as large as the screen allows, at most four a row.
    var fullScreen = false
    /// The size of a light: 34, 48 with the controls hidden.
    var size: CGFloat = Size.light

    var body: some View {
        let n = pattern.beatsPerBar
        if fullScreen {
            GeometryReader { geo in
                let per = min(n, 4)
                let rows = (n + per - 1) / per
                let s = max(8, min(geo.size.width / CGFloat(per) - 28,
                                   (geo.size.height - 18 * CGFloat(rows - 1)) / CGFloat(rows) - 28, 140))
                grid(columns: per, size: s, slot: s + 14, rowGap: 18)
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
            }
        } else if n >= 8 {
            grid(columns: 8, size: size, slot: max(size + 14, 48), rowGap: 12)
                .padding(.horizontal, 3)
        } else {
            // The lights shrink to fit the width: 7 lights of 48 (controls hidden) do not fit a phone.
            GeometryReader { geo in
                let room = (geo.size.width - 52) / CGFloat(n)
                let fit = min(size, max(room - 14, 34))
                let slot = min(max(fit + 14, 48), room)
                HStack(spacing: 0) {
                    if n == 1 { Spacer(minLength: 0) }
                    ForEach(0 ..< n, id: \.self) { i in
                        if i > 0 { Spacer(minLength: 0) }
                        light(i, size: min(fit, slot - 6), slot: slot, compact: false)
                    }
                    if n == 1 { Spacer(minLength: 0) }
                }
                .padding(.horizontal, 26)
                .frame(maxWidth: .infinity, maxHeight: .infinity)
            }
            .frame(height: max(size + 14, 48))
        }
    }

    private func grid(columns: Int, size: CGFloat, slot: CGFloat, rowGap: CGFloat) -> some View {
        let n = pattern.beatsPerBar
        let rows = (n + columns - 1) / columns
        return VStack(spacing: rowGap) {
            ForEach(0 ..< rows, id: \.self) { row in
                HStack(spacing: 0) {
                    ForEach(0 ..< columns, id: \.self) { c in
                        let i = row * columns + c
                        ZStack {
                            if i < n { light(i, size: size, slot: slot, compact: n >= 8 && !fullScreen) }
                        }
                        .frame(maxWidth: .infinity)
                    }
                }
            }
        }
        .frame(maxWidth: .infinity)
    }

    @ViewBuilder
    private func light(_ index: Int, size: CGFloat, slot: CGFloat, compact: Bool) -> some View {
        let state = pattern.beatState(at: index)
        let current = visual.beat == index
        let fill: Color = {
            switch state {
            case .accent: return app.s.prefs.accentColor.color
            case .normal: return app.s.prefs.beatColor.color
            case .muted: return mutedFill
            }
        }()
        let ring: Color = {
            switch state {
            case .accent: return app.s.prefs.accentColor.ringColor
            case .normal: return app.s.prefs.beatColor.ringColor
            case .muted: return mutedRing
            }
        }()
        let name = app.text("beat_light", [index + 1, app.text(stateWord(state), [])])
        let ringW: CGFloat = 3
        let content = ZStack {
            if current {
                Circle().fill(AppPalette.text)
                    .frame(width: size + 2 * (ringW + (compact ? 2 : 3)), height: size + 2 * (ringW + (compact ? 2 : 3)))
            }
            Circle().fill(ring).frame(width: size + 2 * ringW, height: size + 2 * ringW)
            Circle().fill(fill).frame(width: size, height: size)
            if state == .muted {
                IconView(icon: Icons.mute, size: size * 20 / 34, color: Color(0x33, 0x33, 0x33))
            }
        }
        .frame(width: slot, height: slot)
        .contentShape(Rectangle())

        if interactive {
            ControlButton(action: { app.cycleBeat(index) }, name: name, help: app.text("help_beat_light", [])) {
                content
            }
            .accessibilityLabel(name)
        } else {
            content.accessibilityElement().accessibilityLabel(name)
        }
    }

    private func stateWord(_ state: Pattern.BeatState) -> String {
        switch state {
        case .accent: return "beat_accented"
        case .normal: return "beat_normal"
        case .muted: return "beat_muted"
        }
    }
}

// MARK: - The mini-grid of the Pattern tab (0.2.4)

/// Three rows in the three sound colours, one column per slot, and a playhead on the current
/// column. A bar of more than 32 columns goes in blocks of up to 32, cut between beats (ADR-0058).
struct MiniGridView: View {
    let pattern: Pattern
    /// The column being played, -1 for none.
    var column: Int = -1
    let prefs: Prefs
    var maxWidth: CGFloat = Size.miniGridWidth
    var maxHeight: CGFloat = 150
    /// The mini-grid of the main screen opens the rhythm editor.
    var action: (() -> Void)?
    var helpText: String = ""

    /// How the grid is laid out: the columns a block holds, the blocks, and the size of a row.
    private struct Layout {
        let cols: Int
        let per: Int
        let lines: Int
        let between: CGFloat
        let rowGap: CGFloat
        let rowH: CGFloat
        var blockH: CGFloat { 3 * rowH + 2 * rowGap }
        var height: CGFloat { CGFloat(lines) * blockH + CGFloat(lines - 1) * between }
    }

    private func layout(cols: Int) -> Layout {
        let k = max(pattern.clicksPerBeat, 1)
        let per = cols <= 32 ? max(cols, 1) : max(1, 32 / k) * k
        let lines = (cols + per - 1) / per
        let tall = CGFloat(lines * 49 + (lines - 1) * 10)
        let low = tall > maxHeight
        let between: CGFloat = low ? 4 : 10
        let rowGap: CGFloat = low ? 1 : 2
        var rowH: CGFloat = 15
        if low {
            let block = (maxHeight - CGFloat(lines - 1) * between) / CGFloat(lines)
            rowH = max(2, (block - 2 * rowGap) / 3)
        }
        return Layout(cols: cols, per: per, lines: lines, between: between, rowGap: rowGap, rowH: rowH)
    }

    var body: some View {
        let cells: [Cell] = pattern.beats.flatMap { $0 }
        let l = layout(cols: cells.count)
        let colours: [Color] = [prefs.accentColor.color, prefs.beatColor.color, prefs.subdivisionColor.color]
        let head = column

        let grid = Canvas { context, size in
            Self.draw(context: context, size: size, cells: cells, l: l, colours: colours, head: head)
        }
        .frame(width: maxWidth, height: l.height)
        .padding(4)

        if let action {
            let name = summary
            ControlButton(action: action, name: name, help: helpText) { grid }
                .accessibilityLabel(name)
        } else {
            grid.accessibilityElement().accessibilityLabel(summary)
        }
    }

    private static func draw(context: GraphicsContext, size: CGSize, cells: [Cell], l: Layout, colours: [Color], head: Int) {
        let bits: [Cell] = [Pattern.accent, Pattern.beat, Pattern.subdivision]
        let gap: CGFloat = 2
        let cellW = (size.width - gap * CGFloat(l.per - 1)) / CGFloat(l.per)
        // 2 pt corners, never more than half a cell (rows go down to 2 pt on a low grid).
        let corner = min(2, l.rowH / 2, cellW / 2)
        for c in 0 ..< l.cols {
            let line = c / l.per
            let x = CGFloat(c % l.per) * (cellW + gap)
            let y0 = CGFloat(line) * (l.blockH + l.between)
            for r in 0 ..< 3 {
                let on = cells[c] & bits[r] != 0
                let rect = CGRect(x: x, y: y0 + CGFloat(r) * (l.rowH + l.rowGap), width: cellW, height: l.rowH)
                context.fill(Path(roundedRect: rect, cornerRadius: corner), with: .color(on ? colours[r] : AppPalette.current))
            }
        }
        if head >= 0, head < l.cols {
            let line = head / l.per
            let x = CGFloat(head % l.per) * (cellW + gap) - 3
            let y0 = CGFloat(line) * (l.blockH + l.between) - 3
            let rect = CGRect(x: x, y: y0, width: cellW + 6, height: l.blockH + 6)
            context.stroke(Path(roundedRect: rect, cornerRadius: 4), with: .color(AppPalette.text), lineWidth: 2)
        }
    }

    private var summary: String {
        let beats = NSLocalizedString("n_beats", comment: "")
        let clicks = NSLocalizedString("n_clicks", comment: "")
        let beatsText = String.localizedStringWithFormat(beats, pattern.beatsPerBar)
        let clicksText = String.localizedStringWithFormat(clicks, pattern.clicksPerBeat)
        return String(format: NSLocalizedString("pattern_summary", comment: ""), arguments: [beatsText, clicksText])
    }
}

// MARK: - The counters (0.2.1, TM-8, TM-4)

/// Time, Bar and Beat, whichever are on: the label above, the value under it.
struct CountersRow: View {
    @ObservedObject var app: AppController
    @ObservedObject var visual: VisualModel

    var body: some View {
        let p = app.s.prefs
        HStack(spacing: 0) {
            Spacer(minLength: 0)
            if p.showElapsedTime {
                counter(NSLocalizedString("time", comment: ""), Format.clock(Int(visual.elapsed)))
                Spacer(minLength: 0)
            }
            if p.showBarCounter {
                counter(NSLocalizedString("bar", comment: ""), visual.bar.description)
                Spacer(minLength: 0)
            }
            if p.showBeatCounter {
                counter(NSLocalizedString("beat", comment: ""), visual.beatNo.description)
                Spacer(minLength: 0)
            }
        }
        .padding(.horizontal, 60)
        .frame(maxWidth: .infinity)
    }

    private func counter(_ label: String, _ value: String) -> some View {
        VStack(spacing: 2) {
            Text(label).text(16, color: AppPalette.text3)
            Text(value).text(26, 500).lineLimit(1)
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(label + ", " + value)
    }
}

/// What is left of the count-in (0.0.11), in Pause's place.
struct CountdownView: View {
    let value: String

    var body: some View {
        let size: CGFloat = {
            switch value.count {
            case 1, 2: return 34
            case 3: return 30
            case 4: return 22
            default: return 17
            }
        }()
        Text(value)
            .text(size, 500, color: AppPalette.play)
            .lineLimit(1)
            .frame(width: 48, height: 48)
    }
}

// MARK: - The beat animation (0.2.3, VI-2)

/// A line under the lights with a ball that crosses it once per beat.
struct BeatAnimationView: View {
    @ObservedObject var app: AppController
    @ObservedObject var visual: VisualModel

    var body: some View {
        GeometryReader { geo in
            ZStack(alignment: .leading) {
                Rectangle()
                    .fill(AppPalette.current)
                    .frame(height: 2)
                ZStack {
                    Circle().fill(Color(0xd8, 0x17, 0x0d))
                    Circle()
                        .stroke(Color(.sRGB, red: 0x4e / 255, green: 0x12 / 255, blue: 0x0f / 255, opacity: 0x73 / 255.0),
                                lineWidth: 3)
                        .padding(1.5)
                }
                .frame(width: 34, height: 34)
                .offset(x: (geo.size.width - 34) * visual.ball)
            }
            .frame(maxHeight: .infinity)
        }
        .frame(height: 34)
        .padding(.horizontal, 32)
        .accessibilityHidden(true)
    }
}

// MARK: - Full screen (VI-9)

/// The beat display alone, as large as the screen allows; the lights in rows of at most 4. The
/// button in the same place goes back.
struct FullScreenDisplay: View {
    @ObservedObject var app: AppController
    @ObservedObject var visual: VisualModel

    var body: some View {
        ZStack(alignment: .topTrailing) {
            AppPalette.background.ignoresSafeArea()
            GeometryReader { geo in
                Group {
                    if app.s.state.mode == .standard {
                        BeatLightsView(app: app, visual: visual, pattern: app.pattern(), interactive: false, fullScreen: true)
                    } else {
                        MiniGridView(pattern: app.pattern(), column: visual.column, prefs: app.s.prefs,
                                     maxWidth: geo.size.width - 8, maxHeight: geo.size.height)
                    }
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity)
            }
            .padding(.horizontal, 12)
            .padding(.vertical, 72)

            IconButton(icon: Icons.exitFullScreen, label: app.text("exit_full_screen", []),
                       help: app.text("help_full_screen", []), iconSize: 24, tint: AppPalette.dim) {
                app.back()
            }
            .padding(.top, 8)
            .padding(.trailing, 4)
        }
    }
}

// MARK: - The screen flash (0.6.4, VI-4)

struct FlashLayer: View {
    @ObservedObject var visual: VisualModel
    @State private var opacity: Double = 0

    var body: some View {
        AppPalette.background
            .ignoresSafeArea()
            .overlay {
                if let colour = visual.flashColour {
                    colour.color
                        .opacity(opacity)
                        .ignoresSafeArea()
                        .onChange(of: visual.flashAt) { _, _ in
                            opacity = 0.55
                            withAnimation(.linear(duration: 0.14)) {
                                opacity = 0
                            }
                        }
                }
            }
            .allowsHitTesting(false)
            .accessibilityHidden(true)
    }
}
