// The dialogs over a screen (UI-SPEC §5, §10, PREFERENCES *Screen flash*), drawn as the Android
// app draws them (ui/menu/Dialogs.kt, 0.6.5): deleting a preset that setlists use, the duplicates
// of an import and its result, the importing progress, and the photosensitivity warning.

import MetronomyCore
import SwiftUI

/// 0.6.5 Dialog: a title, what it says, and text buttons at the right, the confirming one last.
/// With two buttons or more the last one does the main thing: bold and blue; the others are grey.
/// `warning` puts the yellow triangle above the title, which is then centred.
struct AppDialog<Content: View>: View {
    var title: String?
    var titleSize: CGFloat = 24
    var warning = false
    let buttons: [(text: String, action: () -> Void)]
    var primary: Int?
    var onScrim: (() -> Void)?
    @ViewBuilder var content: () -> Content

    private var primaryIndex: Int? { primary ?? (buttons.count > 1 ? buttons.count - 1 : nil) }

    var body: some View {
        ZStack {
            Color.black.opacity(0.5)
                .ignoresSafeArea()
                .onTapGesture { onScrim?() }
            VStack(alignment: .leading, spacing: 0) {
                if warning {
                    IconView(icon: Icons.warning, size: 32, color: AppPalette.yellow)
                        .frame(maxWidth: .infinity)
                        .padding(.bottom, 16)
                        .accessibilityHidden(true)
                }
                if let title {
                    Text(title)
                        .text(titleSize, 400)
                        .multilineTextAlignment(warning ? .center : .leading)
                        .frame(maxWidth: .infinity, alignment: warning ? .center : .leading)
                        .fixedSize(horizontal: false, vertical: true)
                        .padding(.bottom, 16)
                        .accessibilityAddTraits(.isHeader)
                }
                content()
                if !buttons.isEmpty {
                    HStack(spacing: 4) {
                        Spacer(minLength: 0)
                        ForEach(Array(buttons.enumerated()), id: \.offset) { index, button in
                            DialogButton(text: button.text, primary: index == primaryIndex, action: button.action)
                        }
                    }
                    .padding(.top, 20)
                    .padding(.trailing, -12)
                }
            }
            .padding(.horizontal, 24)
            .padding(.top, 24)
            .padding(.bottom, buttons.isEmpty ? 24 : 12)
            .frame(maxWidth: 312, alignment: .leading)
            .background(AppPalette.surface, in: RoundedRectangle(cornerRadius: 28, style: .continuous))
            .padding(.horizontal, 24)
        }
        .accessibilityAddTraits(.isModal)
    }
}

/// A dialog's text button (0.6.5): 48 high, the main one bold and blue, the others grey.
struct DialogButton: View {
    let text: String
    var primary = false
    var enabled = true
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            Text(text)
                .text(16, primary ? 600 : 400,
                      color: !enabled ? AppPalette.disabled : primary ? AppPalette.primary : AppPalette.text3)
                .lineLimit(1)
                .padding(.horizontal, 14)
                .frame(minWidth: 48, minHeight: 48)
        }
        .buttonStyle(PressStyle())
        .disabled(!enabled)
        .accessibilityLabel(text)
    }
}

/// The text of a dialog (0.6.5): 16, line height 1.45, a lighter grey than the rest.
extension View {
    func dialogText() -> some View {
        font(AppFonts.rubik(16, 400)).foregroundStyle(AppPalette.dialogText)
            .lineSpacing(4)
            .fixedSize(horizontal: false, vertical: true)
    }
}

struct DialogView: View {
    @ObservedObject var app: AppController
    let dialog: Dialog
    @State private var merge = false

    var body: some View {
        switch dialog {
        case .deleteInSetlists(let presetIds, let setlistNames):
            let one = presetIds.count == 1
            AppDialog(title: one
                      ? app.text("preset_in_setlists", [name(presetIds[0]), app.plural("n_setlists", setlistNames.count)])
                      : app.plural("presets_in_setlists", presetIds.count),
                      warning: true,
                      buttons: [(app.text("cancel", []), close),
                                (app.text("delete", []), { app.deletePresets(presetIds, confirmed: true) })],
                      onScrim: close) {
                deleteText(one: one, names: setlistNames)
            }

        case .importDuplicates(_, let data, let presets, let setlists):
            AppDialog(title: app.text("already_in_library", []),
                      buttons: [(app.text("cancel", []), close),
                                (app.text("import_label", []), { close(); app.runImport(data: data, merge: merge) })],
                      onScrim: close) {
                VStack(alignment: .leading, spacing: 0) {
                    Text(app.text("duplicates_text", [app.plural("n_presets", presets), app.plural("n_setlists", setlists)]))
                        .dialogText()
                        .fixedSize(horizontal: false, vertical: true)
                    Segmented(options: [(false, app.text("add_copies", [])), (true, app.text("merge", []))],
                              selection: $merge, label: app.text("already_in_library", []))
                        .padding(.vertical, 12)
                    Text(app.text(merge ? "merge_text" : "add_copies_text", []))
                        .text(14, color: AppPalette.dim)
                        .fixedSize(horizontal: false, vertical: true)
                }
            }

        case .importResult(let presets, let setlists, let adjusted, let renamed, let newer):
            AppDialog(title: app.text("import_done", []),
                      buttons: [(app.text("close", []), close),
                                (app.text("show_in_library", []), {
                                    app.updateUi {
                                        $0.dialog = nil
                                        $0.tab = .library
                                        $0.libraryTab = presets > 0 || setlists == 0 ? .presets : .setlists
                                    }
                                })],
                      onScrim: close) {
                VStack(alignment: .leading, spacing: 8) {
                    Text(app.text("imported_n", [app.plural("n_presets", presets), app.plural("n_setlists", setlists)]))
                        .dialogText()
                    if adjusted > 0 { Text(app.plural("values_adjusted", adjusted)).text(15, color: AppPalette.dim) }
                    if renamed > 0 { Text(app.plural("names_renamed", renamed)).text(15, color: AppPalette.dim) }
                    if newer { Text(app.text("newer_version", [])).text(15, color: AppPalette.dim) }
                }
                .fixedSize(horizontal: false, vertical: true)
            }

        case .importing:
            AppDialog(title: app.text("importing", []), buttons: []) {
                ProgressView()
                    .progressViewStyle(.linear)
                    .tint(AppPalette.primary)
                    .frame(maxWidth: .infinity)
            }

        case .flashWarning:
            AppDialog(title: app.text("flash_warning_title", []),
                      warning: true,
                      buttons: [(app.text("cancel", []), close),
                                (app.text("turn_on", []), {
                                    close()
                                    app.setPrefs { $0.flashScreen = true }
                                })],
                      onScrim: close) {
                VStack(alignment: .leading, spacing: 12) {
                    Text(app.text("flash_warning_text", [])).dialogText()
                    Text(app.text("flash_warning_text_2", [])).dialogText()
                }
            }
        }
    }

    /// "Deleting it also takes it out of A and B.": the setlists' names in bold white, as the mock (4.1.4).
    private func deleteText(one: Bool, names: [String]) -> some View {
        var text = AttributedString(app.text(one ? "delete_takes_out" : "delete_takes_them_out", []) + " ")
        for (i, name) in names.enumerated() {
            if i > 0 { text += AttributedString(i == names.count - 1 ? " " + app.text("and", []) + " " : ", ") }
            var bold = AttributedString(name)
            bold.font = AppFonts.rubik(16, 500)
            bold.foregroundColor = AppPalette.text
            text += bold
        }
        text += AttributedString(".")
        return Text(text).dialogText()
    }

    private func name(_ presetId: String) -> String {
        app.s.library.presets.first { $0.id == presetId }?.name ?? app.text("presets", [])
    }

    private func close() {
        app.updateUi { $0.dialog = nil }
    }
}
