// The Live Activity of the metronome (ADR-0064, UI-SPEC §7), as the view mockups draw it (7.7,
// 7.7.2): the lock screen, the notification centre and the Dynamic Island. It draws what the app
// hands it and writes no text of its own (ADR-0050); the buttons run in the app's process.

import ActivityKit
import SwiftUI
import WidgetKit

@main
struct MetronomyWidgetBundle: WidgetBundle {
    var body: some Widget {
        MetronomyLiveActivity()
    }
}

struct MetronomyLiveActivity: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: PlaybackAttributes.self) { context in
            PlaybackLockScreen(state: context.state)
                .activityBackgroundTint(AppPalette.background)
                .activitySystemActionForegroundColor(AppPalette.text)
        } dynamicIsland: { context in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    Logo(size: 30)
                        .padding(.leading, 4)
                }
                DynamicIslandExpandedRegion(.center) {
                    VStack(alignment: .leading, spacing: 2) {
                        Text(context.state.title)
                            .font(AppFonts.rubik(20, 500))
                            .foregroundStyle(AppPalette.text)
                            .lineLimit(1)
                        Text(context.state.text)
                            .font(AppFonts.rubik(13))
                            .foregroundStyle(AppPalette.dim)
                            .lineLimit(1)
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    Buttons(state: context.state, size: 44)
                        .padding(.top, 6)
                }
            } compactLeading: {
                Logo(size: 18)
            } compactTrailing: {
                Text(context.state.compact.isEmpty ? context.state.title : context.state.compact)
                    .font(AppFonts.rubik(15, 600))
                    .foregroundStyle(AppPalette.text)
                    .lineLimit(1)
            } minimal: {
                Logo(size: 18)
            }
        }
    }
}

private struct Logo: View {
    var size: CGFloat = 36

    var body: some View {
        Image("AppLogoSilhouette")
            .resizable()
            .scaledToFit()
            .frame(width: size * 0.8, height: size)
            .accessibilityHidden(true)
    }
}

private struct PlaybackLockScreen: View {
    let state: PlaybackAttributes.ContentState

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack(spacing: 14) {
                Logo()
                VStack(alignment: .leading, spacing: 2) {
                    Text(state.title)
                        .font(AppFonts.rubik(22, 500))
                        .foregroundStyle(AppPalette.text)
                        .lineLimit(1)
                    Text(state.text)
                        .font(AppFonts.rubik(15))
                        .foregroundStyle(AppPalette.dim)
                        .lineLimit(1)
                }
                Spacer(minLength: 0)
            }
            Buttons(state: state, size: 48)
        }
        .padding(16)
    }
}

private struct Buttons: View {
    let state: PlaybackAttributes.ContentState
    let size: CGFloat

    var body: some View {
        HStack(spacing: 10) {
            ForEach(state.buttons.filter { $0.action != "stop" }, id: \.action) { button in
                PlaybackButton(button: button, size: size)
            }
            Spacer(minLength: 0)
            if let stop = state.buttons.first(where: { $0.action == "stop" }) {
                PlaybackButton(button: stop, size: size)
            }
        }
    }
}

private struct PlaybackButton: View {
    let button: PlaybackAttributes.Button
    let size: CGFloat

    var body: some View {
        Group {
            if #available(iOS 17.2, *) {
                Button(intent: PlaybackIntent(action: button.action)) { label }
                    .buttonStyle(.plain)
            } else {
                Button(action: {}) { label }
                    .buttonStyle(.plain)
            }
        }
        .accessibilityLabel(button.label)
    }

    @ViewBuilder
    private var label: some View {
        switch button.action {
        case "stop":
            Text(button.label)
                .font(AppFonts.rubik(16))
                .foregroundStyle(AppPalette.text)
                .padding(.horizontal, 16)
                .frame(height: size * 0.83)
                .overlay(Capsule().strokeBorder(AppPalette.outline, lineWidth: 1))
        case "pause":
            IconView(icon: button.systemImage == "play.fill" ? Icons.play : Icons.pause,
                     size: button.systemImage == "play.fill" ? 18 : 22, color: .white)
                .frame(width: size, height: size)
                .background(AppPalette.play, in: Circle())
        case "minus", "plus":
            Text(button.action == "minus" ? "−5" : "+5")
                .font(AppFonts.rubik(18, 500))
                .foregroundStyle(AppPalette.text)
                .frame(width: size, height: size)
                .background(AppPalette.menu, in: Circle())
        default:
            IconView(icon: button.action == "previous" ? Icons.previous : Icons.next, size: 22, color: AppPalette.text)
                .frame(width: size, height: size)
                .background(AppPalette.menu, in: Circle())
        }
    }
}
