// The introduction shown the first time (SE-4, UI-SPEC §11), as the view mockups draw it (views 6):
// four pages, each a still picture made of the app's own parts on a card, a title in the script and
// two or three sentences. Skip at the top on every page but the last, the page dots and Next or
// Done at the foot; Skip and Done end it for good.

import MetronomyCore
import SwiftUI

struct OnboardingView: View {
    @ObservedObject var app: AppController
    let page: Int

    private var pages: Int { 4 }
    private var last: Bool { page == pages - 1 }

    var body: some View {
        ZStack(alignment: .topTrailing) {
            AppPalette.background.ignoresSafeArea()
            VStack(spacing: 0) {
                picture
                    .frame(maxWidth: .infinity)
                    .frame(minHeight: 280, maxHeight: 400)
                    .background(AppPalette.surface, in: RoundedRectangle(cornerRadius: 28, style: .continuous))
                    .clipShape(RoundedRectangle(cornerRadius: 28, style: .continuous))
                    .padding(.horizontal, 16)
                    // Below Skip, as the mock (0.1.5): Skip 8 from the top and 48 high, the card at 72.
                    .padding(.top, 72)
                    .layoutPriority(1)
                    .accessibilityHidden(true)
                VStack(alignment: .leading, spacing: 14) {
                    Text(app.text("onboarding_" + (page + 1).description + "_title", []))
                        .lobster(32)
                        .accessibilityAddTraits(.isHeader)
                    Text(app.text(textKey, []))
                        .text(17, color: Color(0xcf, 0xcf, 0xcf))
                        .lineSpacing(5)
                        .fixedSize(horizontal: false, vertical: true)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(.horizontal, 28)
                .padding(.top, 28)
                Spacer(minLength: 0)
                HStack(spacing: 0) {
                    HStack(spacing: 8) {
                        ForEach(0 ..< pages, id: \.self) { index in
                            Capsule()
                                .fill(index == page ? AppPalette.primary : AppPalette.outline)
                                .frame(width: index == page ? 22 : 8, height: 8)
                        }
                    }
                    .accessibilityElement()
                    .accessibilityLabel(app.text("page_of", [(page + 1).description, pages.description]))
                    Spacer()
                    FilledButton(text: app.text(last ? "done" : "next", [])) {
                        if last {
                            app.completeOnboarding()
                        } else {
                            app.updateUi { $0.onboarding = page + 1 }
                        }
                    }
                }
                .padding(.leading, 24)
                .padding(.trailing, 20)
                .frame(height: 96)
                .padding(.bottom, 8)
            }
            if !last {
                Button { app.completeOnboarding() } label: {
                    Text(app.text("skip", []))
                        .text(16, color: AppPalette.text3)
                        .padding(.horizontal, 16)
                        .frame(height: 48)
                }
                .buttonStyle(PressStyle())
                .padding(.trailing, 8)
                .padding(.top, 8)
                .accessibilityLabel(app.text("skip", []))
            }
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(app.text("introduction", []))
    }

    /// The text of a page: the phone's own where it has one.
    private var textKey: String {
        page < 2 ? "onboarding_" + (page + 1).description + "_text_phone" : "onboarding_" + (page + 1).description + "_text"
    }

    /// The picture of each page, drawn from the app's own parts.
    @ViewBuilder
    private var picture: some View {
        switch page {
        case 0:
            VStack(spacing: 0) {
                pictureLights
                pictureTempo
                    .padding(.top, 28)
                pictureSlider
                    .padding(.top, 12)
            }
        case 1:
            VStack(spacing: 20) {
                StillRhythmGrid(pattern: shuffle, playhead: 2, prefs: app.s.prefs)
                Text(app.text("onboarding_shuffle", []))
                    .text(22, color: Color(0xcf, 0xcf, 0xcf))
            }
        case 2:
            VStack(spacing: 20) {
                StillRhythmGrid(pattern: threeTwo, playhead: -1, prefs: app.s.prefs)
                (Text("3").foregroundStyle(app.s.prefs.accentColor.color)
                    + Text(" " + app.text("onboarding_against", []) + " ")
                    + Text("2").foregroundStyle(app.s.prefs.beatColor.color))
                    .font(AppFonts.rubik(28))
                    .foregroundStyle(AppPalette.text)
            }
        default:
            VStack(spacing: 16) {
                HStack(spacing: 0) {
                    still(Icons.trainer, app.text("trainer", []), 36)
                    PlayButtonView(playing: false, label: app.text("play", [])) {}
                        .allowsHitTesting(false)
                        .frame(maxWidth: .infinity)
                    still(Icons.timer, app.text("timer", []), 32)
                }
                HStack(spacing: 0) {
                    still(Icons.save, app.text("save", []), 32)
                    still(Icons.reset, app.text("reset", []), 32)
                    still(Icons.volume, app.text("volume", []), 32)
                }
            }
        }
    }

    /// The pattern of the shuffle: an accent, a beat on the second beat and two subdivisions.
    private var shuffle: Pattern {
        Pattern(beats: [[Pattern.accent, 0, Pattern.subdivision], [Pattern.beat, 0, Pattern.subdivision]])
    }

    /// Three against two in a bar of three beats of two clicks.
    private var threeTwo: Pattern {
        Pattern(beats: [[Pattern.accent | Pattern.beat, 0], [Pattern.accent, Pattern.beat], [Pattern.accent, 0]])
    }

    private var pictureLights: some View {
        HStack(spacing: 0) {
            ForEach(0 ..< 4, id: \.self) { i in
                let muted = i == 2
                let fill = i == 0 ? app.s.prefs.accentColor.color : (muted ? Color(0x7d, 0x7d, 0x7d) : app.s.prefs.beatColor.color)
                let ring = i == 0 ? app.s.prefs.accentColor.ringColor : (muted ? Color(0x4d, 0x4d, 0x4d) : app.s.prefs.beatColor.ringColor)
                ZStack {
                    Circle().fill(ring).frame(width: 40, height: 40)
                    Circle().fill(fill).frame(width: 34, height: 34)
                    if muted { IconView(icon: Icons.mute, size: 20, color: Color(0x33, 0x33, 0x33)) }
                }
                .frame(maxWidth: .infinity)
            }
        }
        .padding(.horizontal, 8)
    }

    private var pictureTempo: some View {
        HStack(spacing: 0) {
            VStack(spacing: 40) {
                stillStep("−", 1)
                stillStep("−", 5)
            }
            Text("74").text(64, 300).frame(width: 120)
            VStack(spacing: 40) {
                stillStep("+", 1)
                stillStep("+", 5)
            }
        }
    }

    private var pictureSlider: some View {
        GeometryReader { geo in
            let pct = 73.0 / 299.0
            ZStack(alignment: .leading) {
                Rectangle().fill(Color(0x5a, 0x5a, 0x58)).frame(height: 2)
                Rectangle().fill(AppPalette.primary).frame(width: geo.size.width * pct, height: 2)
                Circle().fill(AppPalette.primary).frame(width: 14, height: 14).offset(x: geo.size.width * pct - 7)
            }
            .frame(maxHeight: .infinity)
        }
        .frame(height: 36)
        .padding(.horizontal, 18)
    }

    private func stillStep(_ sign: String, _ step: Int) -> some View {
        HStack(spacing: 0) {
            Text(sign).text(14, 500, color: AppPalette.primary)
            Text(step.description).text(22, 500, color: AppPalette.primary)
        }
        .frame(width: 60, height: 48)
        .background(AppPalette.primaryTint, in: RoundedRectangle(cornerRadius: 12, style: .continuous))
    }

    private func still(_ icon: AppIcon, _ name: String, _ size: CGFloat) -> some View {
        VStack(spacing: 0) {
            IconView(icon: icon, size: size, color: AppPalette.icon).frame(width: 40, height: 40)
            Text(name).text(11, color: AppPalette.icon).lineLimit(1)
        }
        .frame(width: 72, height: 56)
        .frame(maxWidth: .infinity)
    }
}

/// The rhythm grid as a still picture: the beat numbers, the A/B/C labels and the cells, with the
/// playhead on a column (0.2.5).
struct StillRhythmGrid: View {
    let pattern: Pattern
    var playhead = -1
    let prefs: Prefs

    private let cell: CGFloat = 38
    private let gap: CGFloat = 4
    private let beatGap: CGFloat = 14

    var body: some View {
        HStack(alignment: .top, spacing: 0) {
            VStack(spacing: 0) {
                ForEach(["A", "B", "C"], id: \.self) { letter in
                    Text(letter).text(20, 500).frame(width: 32, height: cell + gap)
                }
            }
            .padding(.top, 32)
            ForEach(pattern.beats.indices, id: \.self) { beat in
                beatColumn(beat)
            }
        }
    }

    private func beatColumn(_ beat: Int) -> some View {
        let cells = pattern.beats[beat]
        let first = pattern.column(beat: beat, cell: 0)
        let colours = [prefs.accentColor.color, prefs.beatColor.color, prefs.subdivisionColor.color]
        let bits: [Cell] = [Pattern.accent, Pattern.beat, Pattern.subdivision]
        return VStack(alignment: .leading, spacing: 0) {
            Text((beat + 1).description)
                .text(22)
                .padding(.leading, 12)
                .frame(height: 32, alignment: .top)
            VStack(spacing: gap) {
                ForEach(0 ..< 3, id: \.self) { r in
                    HStack(spacing: gap) {
                        ForEach(cells.indices, id: \.self) { c in
                            let on = cells[c] & bits[r] != 0
                            RoundedRectangle(cornerRadius: 3)
                                .fill(on ? colours[r] : Color.clear)
                                .overlay(RoundedRectangle(cornerRadius: 3)
                                    .strokeBorder(on ? Color.white.opacity(0.5) : AppPalette.dim, lineWidth: 1))
                                .frame(width: cell, height: cell)
                        }
                    }
                }
            }
            .overlay(alignment: .topLeading) {
                let head = playhead - first
                if head >= 0, head < cells.count {
                    RoundedRectangle(cornerRadius: 5)
                        .stroke(AppPalette.text, lineWidth: 2)
                        .frame(width: cell + 4)
                        .padding(.vertical, -2)
                        .offset(x: CGFloat(head) * (cell + gap) - 2)
                }
            }
        }
        .padding(.trailing, beat < pattern.beatsPerBar - 1 ? beatGap : 0)
        .overlay(alignment: .trailing) {
            if beat < pattern.beatsPerBar - 1 {
                Rectangle().fill(AppPalette.line).frame(width: 1).padding(.top, 32).offset(x: -beatGap / 2)
            }
        }
        .padding(.leading, beat == 0 ? 0 : 0)
    }
}
