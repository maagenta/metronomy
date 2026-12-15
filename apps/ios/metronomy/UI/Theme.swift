// The look of the app (ADR-0035, ADR-0051, UI-SPEC §8): the dark palette, the app's own text sizes,
// and the pieces every screen shares: a control that shows what it does when it is held (SE-3),
// the header of a screen that opened on top, the snackbar and the help card.

import MetronomyCore
import SwiftUI

// MARK: - Colours

extension ColourName {
    /// As the lights, the grid rows and the flash draw it (PREFERENCES *Sound colours*).
    var color: Color {
        Color(.sRGB, red: rgb.red, green: rgb.green, blue: rgb.blue, opacity: 1)
    }

    /// The darker ring drawn around it.
    var ringColor: Color {
        Color(.sRGB, red: ring.red, green: ring.green, blue: ring.blue, opacity: 1)
    }
}

// MARK: - Sizes (UI-SPEC §2.2)

enum Size {
    static let light: CGFloat = 34
    static let lightTarget: CGFloat = 48
    static let bottomBar: CGFloat = 72
    static let miniGridWidth: CGFloat = 284
    static let miniGridRow: CGFloat = 15
    static let editorCell: CGFloat = 38
    static let bpm: CGFloat = 64
    static let play: CGFloat = 66
    /// The smallest touch target (UI-SPEC §8): 48 pt, 44 on a short screen.
    static let target: CGFloat = 48
    static let targetSmall: CGFloat = 44
    static let side: CGFloat = 16
    static let row: CGFloat = 60
}

extension View {
    /// Rubik at the app's own size: the system's text size is not followed (ADR-0051).
    func text(_ size: CGFloat, _ weight: Double = 400, color: Color = AppPalette.text) -> some View {
        font(AppFonts.rubik(size, weight)).foregroundStyle(color)
    }

    /// Lobster, the script of the headings and the tempo marking (0.0.10), in the blue by default.
    func lobster(_ size: CGFloat, color: Color = AppPalette.primary) -> some View {
        font(AppFonts.lobster(size)).foregroundStyle(color)
    }

    /// The app's text cannot be selected: it is an instrument, not a page (UI-SPEC §8).
    func noSelection() -> some View {
        textSelection(.disabled)
    }
}

// MARK: - The help card (SE-3, 0.6.1)

/// The card a held control shows: what the control does, near it. One at a time, over everything;
/// a tap anywhere closes it.
@MainActor
final class HelpCenter: ObservableObject {
    struct Card: Identifiable, Equatable {
        let id = UUID()
        let title: String
        let text: String
        /// Where the control is, in the window; the card goes below it, or above it when it is low.
        var frame: CGRect?
    }

    @Published var card: Card?
    private var task: Task<Void, Never>?

    func show(_ title: String, _ text: String, frame: CGRect? = nil) {
        guard !text.isEmpty else { return }
        card = Card(title: title, text: text, frame: frame)
        task?.cancel()
        task = Task { [weak self] in
            try? await Task.sleep(nanoseconds: 4_000_000_000)
            guard !Task.isCancelled else { return }
            self?.card = nil
        }
    }

    func dismiss() {
        task?.cancel()
        card = nil
    }
}

struct HelpCardView: View {
    let card: HelpCenter.Card

    var body: some View {
        Text(card.text)
            .text(15, color: AppPalette.inkDeep)
            .fixedSize(horizontal: false, vertical: true)
            .padding(14)
            .background(AppPalette.snack, in: RoundedRectangle(cornerRadius: 8, style: .continuous))
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(.horizontal, 16)
            .accessibilityLabel(card.title + ", " + card.text)
    }
}

/// The help card over the whole window, next to the control it explains.
struct HelpCardLayer: View {
    let card: HelpCenter.Card
    let dismiss: () -> Void

    var body: some View {
        GeometryReader { geo in
            let window = geo.frame(in: .global)
            let frame = card.frame ?? CGRect(x: 0, y: window.maxY - 200, width: window.width, height: 0)
            let above = frame.midY - window.minY > window.height / 2
            ZStack(alignment: .topLeading) {
                Color.black.opacity(0.001)
                    .onTapGesture { dismiss() }
                VStack(spacing: 0) {
                    if above {
                        Spacer(minLength: 0)
                        HelpCardView(card: card)
                            .padding(.bottom, max(0, window.maxY - frame.minY + 8))
                    } else {
                        HelpCardView(card: card)
                            .padding(.top, max(0, frame.maxY - window.minY + 8))
                        Spacer(minLength: 0)
                    }
                }
                .allowsHitTesting(false)
            }
        }
        .ignoresSafeArea()
    }
}

// MARK: - Controls

/// The pressed look of every control: it dims a little while held down.
struct PressStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .opacity(configuration.isPressed ? 0.6 : 1)
            .contentShape(Rectangle())
    }
}

/// A control that does its own thing when tapped, and shows what it does when held. Holding never
/// does the control's own action (SE-3).
struct ControlButton<Label: View>: View {
    let action: () -> Void
    var name: String = ""
    var help: String = ""
    @ViewBuilder var label: () -> Label

    @EnvironmentObject private var helpCenter: HelpCenter
    @State private var swallow = false
    @State private var frame: CGRect = .zero

    var body: some View {
        Button {
            // A hold that showed the card ends with a release: the action must not run then.
            if swallow {
                swallow = false
                return
            }
            action()
        } label: {
            label()
        }
        .buttonStyle(PressStyle())
        .onGeometryChange(for: CGRect.self, of: { $0.frame(in: .global) }, action: { frame = $0 })
        .simultaneousGesture(
            LongPressGesture(minimumDuration: 0.45)
                .onEnded { _ in
                    guard !help.isEmpty else { return }
                    swallow = true
                    helpCenter.show(name, help, frame: frame)
                }
        )
    }
}

/// 0.0.6 Icon button: 48 × 48 with the icon alone.
struct IconButton: View {
    let icon: AppIcon
    let label: String
    var help: String = ""
    var iconSize: CGFloat = 28
    var tint: Color = AppPalette.dim
    var enabled: Bool = true
    let action: () -> Void

    var body: some View {
        ControlButton(action: action, name: label, help: help) {
            IconView(icon: icon, size: iconSize, color: tint)
                .frame(width: Size.target, height: Size.target)
                .contentShape(Circle())
        }
        .disabled(!enabled)
        .accessibilityLabel(label)
    }
}

/// 0.0.6 Icon button with its name under the icon: 72 × 56 (UI-SPEC §2.2).
struct ActionButton: View {
    let icon: AppIcon
    let name: String
    var help: String = ""
    var label: String?
    var tint: Color = AppPalette.icon
    var iconSize: CGFloat = 32
    var disabled: Bool = false
    let action: () -> Void

    var body: some View {
        ControlButton(action: action, name: name, help: help) {
            VStack(spacing: 0) {
                IconView(icon: icon, size: iconSize, color: disabled ? AppPalette.disabled : tint)
                    .frame(width: 40, height: 40)
                Text(name)
                    .text(11, color: disabled ? AppPalette.disabled : tint)
                    .lineLimit(1)
            }
            .frame(width: 72, height: 56)
        }
        .allowsHitTesting(!disabled)
        .accessibilityLabel(label ?? name)
    }
}

/// 0.0.7 Play button: the largest control, in the accent colour; Stop while playing.
struct PlayButtonView: View {
    let playing: Bool
    let label: String
    var help: String = ""
    var size: CGFloat = Size.play
    var dimmed: Bool = false
    let action: () -> Void

    var body: some View {
        ControlButton(action: action, name: label, help: help) {
            IconView(icon: playing ? Icons.stop : Icons.play, size: 22, color: .white)
                .frame(width: size, height: size)
                .background(AppPalette.play, in: RoundedRectangle(cornerRadius: 14, style: .continuous))
                .opacity(dimmed ? 0.5 : 1)
        }
        .accessibilityLabel(label)
    }
}

/// 0.0.5 Step button: −1, +1, −5, +5 beside the tempo.
struct StepButton: View {
    let sign: String
    let step: Int
    let label: String
    var help: String = ""
    let action: () -> Void

    var body: some View {
        ControlButton(action: action, name: label, help: help) {
            HStack(spacing: 0) {
                Text(sign).text(14, 500, color: AppPalette.primary)
                Text(step.description).text(22, 500, color: AppPalette.primary)
            }
            .frame(width: 60, height: 48)
            .background(AppPalette.primaryTint, in: RoundedRectangle(cornerRadius: 12, style: .continuous))
        }
        .accessibilityLabel(label)
    }
}

/// 0.0.8 Switch; dimmed when it cannot be changed.
struct SwitchMark: View {
    let on: Bool
    var enabled: Bool = true

    var body: some View {
        ZStack(alignment: on ? .trailing : .leading) {
            Capsule()
                .fill(on ? AppPalette.primary : AppPalette.switchOff)
                .frame(width: 40, height: 22)
            Circle()
                .fill(on ? AppPalette.inkDeep : AppPalette.text3)
                .frame(width: 16, height: 16)
                .padding(.horizontal, 3)
        }
        .frame(width: 40, height: 22)
        .opacity(enabled ? 1 : 0.4)
        .animation(.easeOut(duration: 0.12), value: on)
        .accessibilityHidden(true)
    }
}

/// 0.0.14 Checkbox.
struct CheckMark: View {
    let on: Bool

    var body: some View {
        ZStack {
            if on {
                RoundedRectangle(cornerRadius: 3).fill(AppPalette.primary)
                IconView(icon: Icons.check, size: 16, color: AppPalette.inkDeep)
            } else {
                RoundedRectangle(cornerRadius: 3).strokeBorder(AppPalette.dim, lineWidth: 2)
            }
        }
        .frame(width: 22, height: 22)
        .accessibilityHidden(true)
    }
}

/// 0.0.13 Segmented buttons: one option always chosen.
struct Segmented<Value: Hashable>: View {
    let options: [(value: Value, label: String)]
    @Binding var selection: Value
    var label: String = ""

    var body: some View {
        HStack(spacing: 0) {
            ForEach(Array(options.enumerated()), id: \.offset) { index, option in
                let on = option.value == selection
                if index > 0 {
                    Rectangle().fill(AppPalette.outline).frame(width: 1, height: 48)
                }
                Button { selection = option.value } label: {
                    Text(option.label)
                        .text(15, color: on ? AppPalette.inkDeep : Color(0xe6, 0xe6, 0xe6))
                        .multilineTextAlignment(.center)
                        .lineLimit(1)
                        .minimumScaleFactor(0.7)
                        .frame(maxWidth: .infinity, minHeight: 48)
                        .background(on ? AppPalette.primary : Color.clear)
                }
                .buttonStyle(PressStyle())
                .accessibilityLabel(option.label)
                .accessibilityAddTraits(on ? [.isButton, .isSelected] : .isButton)
            }
        }
        .frame(height: 48)
        .clipShape(Capsule())
        .overlay(Capsule().strokeBorder(AppPalette.outline, lineWidth: 1))
        .accessibilityElement(children: .contain)
        .accessibilityLabel(label)
    }
}

/// 0.0.15 Slider: a thin track and a round knob, in the app's colours. It moves under the finger;
/// `onEditingChanged(false)` when it is let go.
struct AppSlider: View {
    @Binding var value: Double
    let range: ClosedRange<Double>
    var step: Double = 0
    var color: Color = AppPalette.primary
    var enabled: Bool = true
    var trackWidth: CGFloat = 4
    var knob: CGFloat = 9
    var height: CGFloat = 40
    var inset: CGFloat = 9
    var label: String = ""
    var valueText: String?
    var onEditingChanged: (Bool) -> Void = { _ in }

    @State private var editing = false

    var body: some View {
        GeometryReader { geo in
            let width = max(1, geo.size.width - 2 * inset)
            let span = max(range.upperBound - range.lowerBound, 0.000_1)
            let fraction = min(1, max(0, (value - range.lowerBound) / span))
            let track = enabled ? color : AppPalette.disabled
            ZStack(alignment: .leading) {
                Capsule().fill(AppPalette.outline).frame(width: width, height: trackWidth)
                Capsule().fill(track).frame(width: width * fraction, height: trackWidth)
                Circle().fill(track).frame(width: 2 * knob, height: 2 * knob)
                    .offset(x: width * fraction - knob)
            }
            .padding(.horizontal, inset)
            .frame(maxHeight: .infinity)
            .contentShape(Rectangle())
            .gesture(
                DragGesture(minimumDistance: 0)
                    .onChanged { drag in
                        guard enabled else { return }
                        if !editing {
                            editing = true
                            onEditingChanged(true)
                        }
                        value = snap(range.lowerBound + Double((drag.location.x - inset) / width) * span)
                    }
                    .onEnded { _ in
                        guard enabled else { return }
                        editing = false
                        onEditingChanged(false)
                    }
            )
        }
        .frame(height: height)
        .accessibilityElement()
        .accessibilityLabel(label)
        .accessibilityValue(valueText ?? String(Int(value.rounded())))
        .accessibilityAdjustableAction { direction in
            guard enabled else { return }
            let delta = step > 0 ? step : (range.upperBound - range.lowerBound) / 20
            value = snap(value + (direction == .increment ? delta : -delta))
            onEditingChanged(false)
        }
    }

    private func snap(_ v: Double) -> Double {
        let c = min(range.upperBound, max(range.lowerBound, v))
        guard step > 0 else { return c }
        return range.lowerBound + ((c - range.lowerBound) / step).rounded() * step
    }
}

/// The frame of a text field (0.0.12, 0.8.1): a thin outline, blue and thicker with the focus, red
/// with an error.
struct FieldFrame: ViewModifier {
    let focused: Bool
    var error: Bool = false
    var radius: CGFloat = 4

    func body(content: Content) -> some View {
        content.overlay(
            RoundedRectangle(cornerRadius: radius)
                .strokeBorder(error ? AppPalette.error : (focused ? AppPalette.primary : AppPalette.outline),
                              lineWidth: focused || error ? 2 : 1)
        )
    }
}

extension View {
    func fieldFrame(focused: Bool, error: Bool = false, radius: CGFloat = 4) -> some View {
        modifier(FieldFrame(focused: focused, error: error, radius: radius))
    }
}

/// 0.8.1 Text field: a name, with its label floating on the outline.
struct NameField: View {
    @Binding var text: String
    let label: String
    var placeholder: String = ""
    var error: String?
    var autoFocus = false
    var onSubmit: () -> Void = {}

    @FocusState private var focused: Bool

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            ZStack(alignment: .topLeading) {
                TextField("", text: $text, prompt: Text(placeholder).foregroundStyle(AppPalette.dim))
                    .font(AppFonts.rubik(18))
                    .foregroundStyle(AppPalette.text)
                    .tint(AppPalette.primary)
                    .focused($focused)
                    .submitLabel(.done)
                    .onSubmit(onSubmit)
                    .padding(.horizontal, 16)
                    .frame(height: 56)
                    .fieldFrame(focused: focused, error: error != nil)
                    .padding(.top, 8)
                    .accessibilityLabel(label)
                Text(label)
                    .text(12, color: error != nil ? AppPalette.error : (focused ? AppPalette.primary : AppPalette.text3))
                    .padding(.horizontal, 4)
                    .background(AppPalette.background)
                    .padding(.leading, 12)
                    .accessibilityHidden(true)
            }
            if let error {
                Text(error)
                    .text(13, color: AppPalette.error)
                    .padding(.leading, 16)
            }
        }
        .onAppear {
            if autoFocus { focused = true }
        }
    }
}

/// 0.5.1 Search field.
struct SearchField: View {
    @Binding var text: String
    let placeholder: String
    var label: String = ""
    var clearLabel: String = ""

    var body: some View {
        HStack(spacing: 10) {
            IconView(icon: Icons.search, size: 20, color: AppPalette.dim)
            TextField("", text: $text, prompt: Text(placeholder).foregroundStyle(AppPalette.dim))
                .font(AppFonts.rubik(16))
                .foregroundStyle(AppPalette.text)
                .tint(AppPalette.primary)
                .submitLabel(.search)
                .autocorrectionDisabled()
                .accessibilityLabel(label.isEmpty ? placeholder : label)
            if !text.isEmpty {
                Button { text = "" } label: {
                    IconView(icon: Icons.close, size: 20, color: Color(0xcf, 0xcf, 0xcf))
                        .frame(width: 40, height: 40)
                }
                .buttonStyle(PressStyle())
                .accessibilityLabel(clearLabel)
            }
        }
        .padding(.leading, 16)
        .padding(.trailing, text.isEmpty ? 16 : 4)
        .frame(height: 48)
        .overlay(Capsule().strokeBorder(text.isEmpty ? AppPalette.outline : AppPalette.primary,
                                        lineWidth: text.isEmpty ? 1 : 2))
    }
}

/// 0.5.10 Empty state.
struct EmptyStateView: View {
    let icon: AppIcon
    let heading: String
    let text: String
    var action: String?
    var onAction: () -> Void = {}

    var body: some View {
        VStack(spacing: 12) {
            IconView(icon: icon, size: 56, color: Color(0x8a, 0x88, 0x83))
                .frame(width: 112, height: 112)
                .background(AppPalette.card, in: Circle())
            Spacer().frame(height: 8)
            Text(heading)
                .text(20, 500)
                .multilineTextAlignment(.center)
            Text(text)
                .text(15, color: AppPalette.dim)
                .lineSpacing(4)
                .multilineTextAlignment(.center)
            if let action {
                FilledButton(text: action, action: onAction)
                    .padding(.top, 12)
            }
        }
        .padding(40)
        .accessibilityElement(children: .contain)
    }
}

/// A filled button of a dialog or a screen.
struct FilledButton: View {
    let text: String
    var enabled: Bool = true
    var fullWidth: Bool = false
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            Text(text)
                .text(16, 500, color: enabled ? AppPalette.inkDeep : AppPalette.disabled)
                .lineLimit(1)
                .padding(.horizontal, 24)
                .frame(maxWidth: fullWidth ? .infinity : nil, minHeight: 48)
                .background(enabled ? AppPalette.primary : AppPalette.switchOff, in: Capsule())
        }
        .buttonStyle(PressStyle())
        .disabled(!enabled)
        .accessibilityLabel(text)
    }
}

/// A text button: Cancel, Undo, the second choice of a dialog.
struct AppTextButton: View {
    let text: String
    var color: Color = AppPalette.primary
    var enabled: Bool = true
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            Text(text)
                .text(16, 500, color: enabled ? color : AppPalette.disabled)
                .lineLimit(1)
                .padding(.horizontal, 16)
                .frame(minHeight: 48)
        }
        .buttonStyle(PressStyle())
        .disabled(!enabled)
        .accessibilityLabel(text)
    }
}

/// A text button of a header: Save, Add.
struct HeaderAction: View {
    let text: String
    var enabled: Bool = true
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            Text(text)
                .text(17, 500, color: enabled ? AppPalette.primary : AppPalette.disabled)
                .lineLimit(1)
                .padding(.horizontal, 12)
                .frame(minWidth: 48, minHeight: 48)
        }
        .buttonStyle(PressStyle())
        .disabled(!enabled)
        .padding(.trailing, 8)
        .accessibilityLabel(text)
    }
}

// MARK: - Dropdown (0.0.16)

/// A menu that drops down from a control: its items in Rubik on the menu's grey, the chosen one in
/// blue. Drawn by the app so it looks the same as on Android and the web.
@MainActor
final class DropdownCenter: ObservableObject {
    struct Item: Identifiable {
        let id = UUID()
        let title: String
        var selected = false
        var destructive = false
        var enabled = true
        let action: () -> Void
    }

    struct Menu: Identifiable {
        let id = UUID()
        let anchor: CGRect
        let items: [Item]
        var itemSize: CGFloat = 18
        var alignTrailing = false
    }

    @Published var menu: Menu?

    func show(anchor: CGRect, items: [Item], itemSize: CGFloat = 18, alignTrailing: Bool = false) {
        menu = Menu(anchor: anchor, items: items, itemSize: itemSize, alignTrailing: alignTrailing)
    }

    func dismiss() { menu = nil }
}

/// A control that opens a dropdown under it.
struct DropdownButton<Label: View>: View {
    let items: () -> [DropdownCenter.Item]
    var name: String = ""
    var help: String = ""
    var itemSize: CGFloat = 18
    var alignTrailing = false
    @ViewBuilder var label: () -> Label

    @EnvironmentObject private var dropdown: DropdownCenter
    @State private var frame: CGRect = .zero

    var body: some View {
        ControlButton(action: {
            dropdown.show(anchor: frame, items: items(), itemSize: itemSize, alignTrailing: alignTrailing)
        }, name: name, help: help) {
            label()
        }
        .onGeometryChange(for: CGRect.self, of: { $0.frame(in: .global) }, action: { frame = $0 })
    }
}

/// The open dropdown, over the whole window.
struct DropdownLayer: View {
    let menu: DropdownCenter.Menu
    let dismiss: () -> Void

    var body: some View {
        GeometryReader { geo in
            let window = geo.frame(in: .global)
            let rowHeight: CGFloat = 48
            let listHeight = min(CGFloat(menu.items.count) * rowHeight + 16, window.height - 32)
            let below = menu.anchor.maxY - window.minY
            let room = window.height - below - 16
            let top = room >= listHeight ? below : max(16, menu.anchor.minY - window.minY - listHeight)
            let width: CGFloat = max(160, min(280, menu.anchor.width))
            let left = menu.alignTrailing
                ? min(window.width - width - 8, max(8, menu.anchor.maxX - window.minX - width))
                : min(window.width - width - 8, max(8, menu.anchor.minX - window.minX))
            ZStack(alignment: .topLeading) {
                Color.black.opacity(0.001)
                    .onTapGesture { dismiss() }
                ScrollView {
                    VStack(spacing: 0) {
                        ForEach(menu.items) { item in
                            Button {
                                dismiss()
                                item.action()
                            } label: {
                                Text(item.title)
                                    .text(menu.itemSize, item.selected ? 500 : 400,
                                          color: !item.enabled ? AppPalette.disabled
                                              : (item.selected ? AppPalette.primary
                                                 : (item.destructive ? AppPalette.error : AppPalette.text)))
                                    .lineLimit(1)
                                    .frame(maxWidth: .infinity, minHeight: rowHeight, alignment: .leading)
                                    .padding(.horizontal, 12)
                            }
                            .buttonStyle(PressStyle())
                            .disabled(!item.enabled)
                            .accessibilityLabel(item.title)
                            .accessibilityAddTraits(item.selected ? [.isButton, .isSelected] : .isButton)
                        }
                    }
                    .padding(.vertical, 8)
                }
                .scrollBounceBehavior(.basedOnSize)
                .frame(width: width, height: listHeight)
                .background(AppPalette.menu, in: RoundedRectangle(cornerRadius: 4))
                .shadow(color: .black.opacity(0.45), radius: 8, y: 3)
                .offset(x: left, y: top)
            }
        }
        .ignoresSafeArea()
        .accessibilityAddTraits(.isModal)
    }
}

// MARK: - Screens and sheets

/// 0.1.3 Screen header: ← Back, the title, and an action at the right.
struct ScreenHeader<Trailing: View>: View {
    let title: String
    let back: () -> Void
    @ViewBuilder var trailing: () -> Trailing

    var body: some View {
        HStack(spacing: 0) {
            IconButton(icon: Icons.back, label: backTitle, iconSize: 24, tint: AppPalette.text, action: back)
            Text(title)
                .text(20, 500)
                .lineLimit(1)
                .truncationMode(.tail)
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(.leading, 4)
                .accessibilityAddTraits(.isHeader)
            trailing()
        }
        .frame(height: 56)
        .padding(.horizontal, 4)
        .padding(.top, 4)
    }

    /// The words of Back, from the catalog.
    @Environment(\.appStrings) private var strings
    private var backTitle: String { strings("back", []) }
}

/// The strings of the catalog, for the pieces that are not given the controller.
private struct AppStringsKey: EnvironmentKey {
    static let defaultValue: (String, [CVarArg]) -> String = { key, _ in
        NSLocalizedString(key, comment: "")
    }
}

extension EnvironmentValues {
    var appStrings: (String, [CVarArg]) -> String {
        get { self[AppStringsKey.self] }
        set { self[AppStringsKey.self] = newValue }
    }
}

/// The frame of a screen that opened on top: no bottom bar, its header, then its content.
struct ScreenScaffold<Trailing: View, Content: View>: View {
    let title: String
    let back: () -> Void
    @ViewBuilder var trailing: () -> Trailing
    @ViewBuilder var content: () -> Content

    var body: some View {
        VStack(spacing: 0) {
            ScreenHeader(title: title, back: back, trailing: trailing)
            content()
                .frame(maxWidth: .infinity, maxHeight: .infinity)
        }
        .background(AppPalette.background)
    }
}

extension ScreenScaffold where Trailing == EmptyView {
    init(title: String, back: @escaping () -> Void, @ViewBuilder content: @escaping () -> Content) {
        self.init(title: title, back: back, trailing: { EmptyView() }, content: content)
    }
}

/// 0.7.1 Bottom sheet: its handle, its title in the script, an optional control beside it, then
/// its content.
struct SheetScaffold<Trailing: View, Content: View>: View {
    let title: String
    @ViewBuilder var trailing: () -> Trailing
    @ViewBuilder var content: () -> Content

    var body: some View {
        VStack(spacing: 0) {
            Capsule()
                .fill(AppPalette.dim)
                .frame(width: 32, height: 4)
                .padding(.top, 16)
            HStack(spacing: 0) {
                Text(title)
                    .lobster(24)
                    .padding(.vertical, 8)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .accessibilityAddTraits(.isHeader)
                trailing()
            }
            .padding(.leading, 20)
            .padding(.trailing, 8)
            .padding(.top, 6)
            content()
        }
        .padding(.bottom, 24)
        .frame(maxWidth: .infinity, alignment: .top)
        .background(AppPalette.surface)
    }
}

extension SheetScaffold where Trailing == EmptyView {
    init(title: String, @ViewBuilder content: @escaping () -> Content) {
        self.init(title: title, trailing: { EmptyView() }, content: content)
    }
}

/// 0.6.2 Snackbar: one or two lines and an action, on the light ground.
struct SnackBarView: View {
    let snack: Snack
    let dismiss: () -> Void

    var body: some View {
        HStack(spacing: 0) {
            Text(snack.message)
                .text(15, color: AppPalette.inkDeep)
                .lineLimit(2)
                .padding(.vertical, 14)
                .frame(maxWidth: .infinity, alignment: .leading)
            if let action = snack.action {
                Button {
                    dismiss()
                    snack.onAction?()
                } label: {
                    Text(action)
                        .text(15, 600, color: AppPalette.snackAction)
                        .padding(.horizontal, 12)
                        .frame(minHeight: 48)
                }
                .buttonStyle(PressStyle())
                .accessibilityLabel(action)
            }
        }
        .padding(.leading, 16)
        .padding(.trailing, 4)
        .frame(minHeight: 48)
        .background(AppPalette.snack, in: RoundedRectangle(cornerRadius: 6, style: .continuous))
        .padding(.horizontal, 8)
        .accessibilityElement(children: .combine)
    }
}

// MARK: - Rows

/// 0.5.7 Preference row: an icon, a title and a subtitle, and what the row offers at the right.
struct ListRow<Trailing: View>: View {
    let title: String
    var subtitle: String?
    var icon: AppIcon?
    var iconTint: Color = AppPalette.primary
    var enabled: Bool = true
    /// 60 for a preference row (0.5.7), 72 for a link row (0.5.6).
    var minHeight: CGFloat = Size.row
    var spacing: CGFloat = 12
    var iconSize: CGFloat = 22
    @ViewBuilder var trailing: () -> Trailing

    var body: some View {
        HStack(spacing: spacing) {
            if let icon {
                // Fitted in a square: a tall icon, as the rest, keeps its proportions.
                IconView(icon: icon, size: iconSize * min(1, icon.width / icon.height),
                         height: iconSize * min(1, icon.height / icon.width), color: enabled ? iconTint : AppPalette.disabled)
                    .frame(width: iconSize, height: iconSize)
            }
            VStack(alignment: .leading, spacing: 4) {
                Text(title)
                    .text(18, color: enabled ? AppPalette.text : AppPalette.disabled)
                if let subtitle {
                    Text(subtitle)
                        .text(14, color: enabled ? AppPalette.dim : AppPalette.disabled)
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            trailing()
        }
        .padding(.horizontal, 20)
        .padding(.vertical, 8)
        .frame(minHeight: minHeight)
        .contentShape(Rectangle())
    }
}

extension ListRow where Trailing == EmptyView {
    init(title: String, subtitle: String? = nil, icon: AppIcon? = nil, iconTint: Color = AppPalette.primary,
         enabled: Bool = true) {
        self.init(title: title, subtitle: subtitle, icon: icon, iconTint: iconTint, enabled: enabled, trailing: { EmptyView() })
    }
}

/// The value a row shows at its right, in the blue.
struct RowValue: View {
    let text: String
    var enabled: Bool = true

    var body: some View {
        Text(text)
            .text(15, color: enabled ? AppPalette.primary : AppPalette.disabled)
            .lineLimit(1)
    }
}

/// › at the right of a row that opens a screen.
struct RowChevron: View {
    var body: some View {
        IconView(icon: Icons.chevronRight, size: 18, color: AppPalette.dim)
    }
}

/// ↗ at the right of a row that leaves the app.
struct RowExternal: View {
    var body: some View {
        IconView(icon: Icons.external, size: 18, color: AppPalette.dim)
    }
}

/// A switch row of Preferences: its title, its subtitle and the switch. Holding the row shows what
/// the preference does, and never flips the switch (SE-3).
struct ToggleRow: View {
    let title: String
    var subtitle: String?
    var help: String = ""
    var enabled: Bool = true
    @Binding var isOn: Bool

    @EnvironmentObject private var helpCenter: HelpCenter
    @State private var frame: CGRect = .zero

    var body: some View {
        ListRow(title: title, subtitle: subtitle, enabled: enabled) {
            SwitchMark(on: isOn, enabled: enabled)
        }
        .onGeometryChange(for: CGRect.self, of: { $0.frame(in: .global) }, action: { frame = $0 })
        .gesture(
            TapGesture()
                .exclusively(before: LongPressGesture(minimumDuration: 0.45))
                .onEnded { value in
                    switch value {
                    case .first:
                        if enabled { isOn.toggle() }
                    case .second:
                        guard !help.isEmpty else { return }
                        helpCenter.show(title, help, frame: frame)
                    }
                }
        )
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(title)
        .accessibilityValue(isOn ? NSLocalizedString("on", comment: "") : NSLocalizedString("off", comment: ""))
        .accessibilityAddTraits(.isToggle)
        .accessibilityAction(.default) { if enabled { isOn.toggle() } }
    }
}

/// 0.5.2 Group header: in the script, in the blue.
struct GroupHeader: View {
    let title: String

    var body: some View {
        Text(title)
            .lobster(24)
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(.horizontal, 20)
            .padding(.top, 20)
            .padding(.bottom, 6)
            .accessibilityAddTraits(.isHeader)
    }
}

/// Rows are not ruled (0.5.7): the space between them is enough.
struct Hairline: View {
    var body: some View {
        EmptyView()
    }
}

// MARK: - Modals

/// A dialog a screen opens over the whole window, bottom bar included, as Android's AlertDialog.
@MainActor
final class ModalCenter: ObservableObject {
    @Published var content: AnyView?

    func show<V: View>(_ view: V) { content = AnyView(view) }
    func dismiss() { content = nil }
}

/// A radio button (0.8.2).
struct RadioMark: View {
    let on: Bool

    var body: some View {
        ZStack {
            Circle().strokeBorder(on ? AppPalette.primary : AppPalette.dim, lineWidth: 2)
            if on { Circle().fill(AppPalette.primary).frame(width: 11, height: 11) }
        }
        .frame(width: 22, height: 22)
        .accessibilityHidden(true)
    }
}

/// A dialog with one choice among a few: a radio per option; choosing closes it (5.2.8).
struct ChoiceDialog: View {
    let title: String
    let options: [(id: String, label: String)]
    let selected: String
    var note: String?
    let cancel: String
    let onPick: (String) -> Void
    let close: () -> Void

    var body: some View {
        AppDialog(title: title, buttons: [(cancel, close)], onScrim: close) {
            VStack(alignment: .leading, spacing: 0) {
                ForEach(options, id: \.id) { option in
                    Button {
                        onPick(option.id)
                        close()
                    } label: {
                        HStack(spacing: 16) {
                            RadioMark(on: option.id == selected)
                            Text(option.label).text(17)
                            Spacer(minLength: 0)
                        }
                        .frame(minHeight: 52)
                        .contentShape(Rectangle())
                    }
                    .buttonStyle(PressStyle())
                    .accessibilityLabel(option.label)
                    .accessibilityAddTraits(option.id == selected ? [.isButton, .isSelected] : .isButton)
                }
                if let note {
                    Text(note)
                        .text(14, color: AppPalette.dim)
                        .fixedSize(horizontal: false, vertical: true)
                        .padding(.top, 8)
                }
            }
        }
    }
}

/// A dialog with a slider and its value, large (5.2.9).
struct SliderDialog: View {
    let title: String
    @State var value: Double
    let range: ClosedRange<Double>
    let step: Double
    var maxLabel: String?
    var note: String?
    let ok: String
    let cancel: String
    let onSet: (Int) -> Void
    let close: () -> Void

    var body: some View {
        AppDialog(title: title,
                  buttons: [(cancel, close), (ok, { onSet(Int(value.rounded())); close() })],
                  onScrim: close) {
            VStack(alignment: .leading, spacing: 0) {
                Text(value >= range.upperBound && maxLabel != nil ? maxLabel! : Int(value.rounded()).description)
                    .text(32, color: AppPalette.primary)
                AppSlider(value: $value, range: range, step: step, label: title)
                if let note {
                    Text(note)
                        .text(14, color: AppPalette.dim)
                        .fixedSize(horizontal: false, vertical: true)
                }
            }
        }
    }
}

/// A dialog with a number field (5.2.10).
struct NumberDialog: View {
    let title: String
    let initial: Int
    let low: Int
    let high: Int
    var note: String?
    let ok: String
    let cancel: String
    let onSet: (Int) -> Void
    let close: () -> Void

    @State private var text = ""
    @FocusState private var focused: Bool

    var body: some View {
        AppDialog(title: title,
                  buttons: [(cancel, close), (ok, {
                      if let v = Int(text.trimmingCharacters(in: .whitespaces)), v >= low, v <= high { onSet(v) }
                      close()
                  })],
                  onScrim: close) {
            VStack(alignment: .leading, spacing: 0) {
                TextField("", text: $text)
                    .keyboardType(.numberPad)
                    .font(AppFonts.rubik(20))
                    .foregroundStyle(AppPalette.text)
                    .tint(AppPalette.primary)
                    .multilineTextAlignment(.center)
                    .focused($focused)
                    .padding(.horizontal, 8)
                    .frame(width: 120, height: 48)
                    .fieldFrame(focused: focused)
                    .accessibilityLabel(title)
                if let note {
                    Text(note)
                        .text(14, color: AppPalette.dim)
                        .padding(.top, 8)
                }
            }
        }
        .onAppear {
            text = initial.description
            focused = true
        }
    }
}
