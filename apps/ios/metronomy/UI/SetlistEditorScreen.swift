// The setlist editor and the preset chooser it opens (UI-SPEC §4.6, §5, views 4.4 and 4.4.1), laid
// out as the view mockups and the Android app (ui/library/Library.kt): the name, the pause between
// items, the rows that open the chooser and the preset editor, the items with their handle to drag
// and their × to remove, and Save. The setlist being edited lives in SetlistDraft, which the
// library starts before this screen opens, so that a rebuild cannot wipe it.

import MetronomyCore
import SwiftUI

struct SetlistEditorScreen: View {
    @ObservedObject var app: AppController
    @ObservedObject var draft = SetlistDraft.shared
    let setlistId: String?

    /// The pause between items is a field while it is being changed.
    @State private var editingPause = false
    /// The unsaved changes are asked about before leaving.
    @State private var asking = false
    /// The row being dragged, and how far it has gone.
    @State private var dragging: Int?
    @State private var dragY: CGFloat = 0

    var body: some View {
        ZStack {
            ScreenScaffold(title: app.text(draft.isNew ? "new_setlist" : "edit_setlist", []), back: close) {
                HeaderAction(text: app.text("save", []), enabled: nameError == nil) { save() }
            } content: {
                editor
            }
            if asking {
                UnsavedChangesDialog(app: app,
                                     name: draft.trimmedName,
                                     saveEnabled: nameError == nil,
                                     onSave: { asking = false; save() },
                                     onCancel: { asking = false },
                                     onDiscard: { asking = false; leave() })
            }
        }
    }

    // MARK: What is shown

    private var editor: some View {
        VStack(spacing: 0) {
            NameField(text: nameBinding, label: app.text("name", []),
                      placeholder: app.text(draft.isNew ? "name_your_setlist" : "name", []),
                      error: inlineError, autoFocus: draft.isNew)
                .padding(.horizontal, 16)
            PauseRow(app: app, seconds: draft.setlist?.pauseBetweenItemsSeconds ?? 0, editing: $editingPause) { value in
                draft.set { $0.pauseBetweenItemsSeconds = value }
            }
            MenuLinkRow(tall: true, title: app.text("select_presets", []), subtitle: app.text("select_presets_detail", []),
                        icon: Icons.selectList) {
                app.openSheet(.chooser(selected: []))
            }
            MenuLinkRow(tall: true, title: app.text("create_new_preset", []), subtitle: app.text("create_new_preset_detail", []),
                        icon: Icons.add) {
                app.editPreset(id: nil, fromSetlist: true)
            }
            GroupHeader(title: app.text("items", []))
            items
        }
    }

    /// The name, and what stops it from being saved (ADR-0034).
    private var nameBinding: Binding<String> {
        Binding(get: { draft.setlist?.name ?? "" },
                set: { value in draft.set { $0.name = String(value.prefix(120)) } })
    }

    private var nameError: String? {
        let trimmed = draft.trimmedName
        if trimmed.isEmpty { return app.text("name_empty", []) }
        if app.nameTaken(trimmed, exceptId: draft.setlist?.id, setlist: true) {
            return app.text("name_taken_setlist", [])
        }
        return nil
    }

    /// The error under the field: an empty name says nothing until something is typed.
    private var inlineError: String? {
        draft.trimmedName.isEmpty ? nil : nameError
    }

    // MARK: The items

    @ViewBuilder
    private var items: some View {
        if draft.setlist?.presetIds.isEmpty ?? true {
            VStack(spacing: 8) {
                Text(app.text("no_presets_yet", []))
                    .text(18)
                Text(app.text("setlist_editor_empty", []))
                    .text(14, color: AppPalette.dim)
                    .multilineTextAlignment(.center)
                    .fixedSize(horizontal: false, vertical: true)
            }
            .frame(maxWidth: .infinity)
            .padding(.horizontal, 32)
            .padding(.vertical, 40)
            .accessibilityElement(children: .combine)
            Spacer(minLength: 0)
        } else {
            ScrollView {
                VStack(spacing: 0) {
                    ForEach(itemRows, id: \.id) { item in
                        itemRow(item)
                    }
                }
            }
            .scrollDisabled(dragging != nil)
        }
    }

    private struct Item {
        let id: String
        /// Its place in the setlist; a preset that is gone leaves a gap in the numbers.
        let index: Int
        let preset: Preset
    }

    /// The items of the draft, with the presets they name.
    private var itemRows: [Item] {
        let ids = draft.setlist?.presetIds ?? []
        let byId = Dictionary(app.s.library.presets.map { ($0.id, $0) }, uniquingKeysWith: { first, _ in first })
        return ids.enumerated().compactMap { index, presetId in
            guard let preset = byId[presetId] else { return nil }
            return Item(id: "\(index)-\(presetId)", index: index, preset: preset)
        }
    }

    private func itemRow(_ item: Item) -> some View {
        SwipeToDelete(onDelete: { remove(item.index) }) {
            ItemRow(position: item.index + 1, name: item.preset.name, bpm: bpm(item.preset)) {
                // Drag the handle to reorder (PR-3).
                IconView(icon: Icons.dragHandle, size: 24, color: AppPalette.dim)
                    .frame(width: 48, height: 48)
                    .contentShape(Rectangle())
                    .gesture(
                        DragGesture(minimumDistance: 0, coordinateSpace: .global)
                            .onChanged { drag in
                                if dragging == nil {
                                    dragging = item.index
                                    dragY = 0
                                }
                                guard let from = dragging else { return }
                                let steps = Int((drag.translation.height - dragY) / 56)
                                if steps != 0 {
                                    let count = draft.setlist?.presetIds.count ?? 0
                                    let to = min(max(from + steps, 0), count - 1)
                                    move(from: from, to: to)
                                    dragY += CGFloat(to - from) * 56
                                    dragging = to
                                }
                            }
                            .onEnded { _ in dragging = nil }
                    )
                    .accessibilityLabel(app.text("drag_to_reorder", []))
                    .accessibilityAdjustableAction { direction in
                        let count = draft.setlist?.presetIds.count ?? 0
                        let to = direction == .increment ? min(item.index + 1, count - 1) : max(item.index - 1, 0)
                        move(from: item.index, to: to)
                    }
            }
            .background(dragging == item.index ? AppPalette.current : AppPalette.background)
            .accessibilityAction(named: Text(app.text("remove_name", [item.preset.name]))) { remove(item.index) }
        }
    }

    private func bpm(_ preset: Preset) -> Int {
        Int((Double(preset.tempo) / Double(Metronomy.micro)).rounded())
    }

    private func move(from: Int, to: Int) {
        guard from != to else { return }
        draft.set { list in
            var ids = list.presetIds
            guard from >= 0, from < ids.count, to >= 0, to < ids.count else { return }
            let id = ids.remove(at: from)
            ids.insert(id, at: to)
            list.presetIds = ids
        }
    }

    private func remove(_ index: Int) {
        draft.set { list in
            if index >= 0, index < list.presetIds.count {
                list.presetIds.remove(at: index)
            }
        }
    }

    // MARK: Saving and leaving

    private func save() {
        guard let current = draft.setlist, nameError == nil else { return }
        var saved = current
        saved.name = draft.trimmedName
        app.saveSetlist(saved) {
            if app.s.ui.live?.setlistId == saved.id {
                app.live.pauseChanged(saved.pauseBetweenItemsSeconds)
            }
            SetlistDraft.shared.end()
            app.back()
        }
    }

    /// Leaving with changes asks first (UI-SPEC §4.3.2).
    private func close() {
        if draft.changed {
            asking = true
            return
        }
        leave()
    }

    private func leave() {
        SetlistDraft.shared.end()
        app.back()
    }
}

// MARK: - The pieces the setlist screens share

/// 0.5.8 Item row: a row of a setlist; the current one marked ▶ in live mode.
struct ItemRow<Trailing: View>: View {
    let position: Int
    let name: String
    let bpm: Int
    var current = false
    var queued = false
    @ViewBuilder var trailing: () -> Trailing

    var body: some View {
        HStack(spacing: 10) {
            ZStack {
                if current { IconView(icon: Icons.playSmall, size: 14, color: AppPalette.primary) }
            }
            .frame(width: 14)
            Text(position.description)
                .text(16, color: AppPalette.dim)
                .frame(width: 26, alignment: .leading)
                .background(queued ? AppPalette.primary.opacity(0.25) : Color.clear,
                            in: RoundedRectangle(cornerRadius: 6))
            Text(name)
                .text(20)
                .lineLimit(1)
                .frame(maxWidth: .infinity, alignment: .leading)
            Text(bpm.description)
                .text(16, color: AppPalette.text3)
            trailing()
        }
        .padding(.leading, 20)
        .padding(.trailing, 12)
        .padding(.vertical, 8)
        .frame(minHeight: 56)
        .background(current ? AppPalette.current : Color.clear)
        .contentShape(Rectangle())
    }
}

extension ItemRow where Trailing == EmptyView {
    init(position: Int, name: String, bpm: Int, current: Bool = false, queued: Bool = false) {
        self.init(position: position, name: name, bpm: bpm, current: current, queued: queued, trailing: { EmptyView() })
    }
}

/// The pause between items (TM-10): the quarter rest, its name and its value as m:ss, or Off; a tap
/// opens an mm:ss field, saved when it is confirmed, with no Save button.
struct PauseRow: View {
    @ObservedObject var app: AppController
    let seconds: Int
    @Binding var editing: Bool
    let onChange: (Int) -> Void

    @State private var text = ""
    @FocusState private var focused: Bool

    var body: some View {
        if editing {
            HStack(spacing: 12) {
                IconView(icon: Icons.rest, size: 9.7, height: 24, color: AppPalette.primary)
                Text(app.text("pause_between_items", []))
                    .text(18)
                    .frame(maxWidth: .infinity, alignment: .leading)
                TextField("", text: $text)
                    .keyboardType(.numbersAndPunctuation)
                    .font(AppFonts.rubik(20))
                    .foregroundStyle(AppPalette.text)
                    .tint(AppPalette.primary)
                    .multilineTextAlignment(.center)
                    .focused($focused)
                    .submitLabel(.done)
                    .onSubmit(commit)
                    .onChange(of: text) { _, new in
                        let kept = String(new.filter { $0.isNumber || $0 == ":" }.prefix(8))
                        if kept != new { text = kept }
                    }
                    .onChange(of: focused) { _, now in if !now { commit() } }
                    .padding(.horizontal, 8)
                    .frame(width: 96, height: 48)
                    .fieldFrame(focused: focused)
                    .accessibilityLabel(app.text("pause_between_items", []))
            }
            .padding(.horizontal, 20)
            .padding(.vertical, 8)
            .frame(minHeight: 60)
            .onAppear {
                text = Format.field(seconds)
                focused = true
            }
        } else {
            ValueRow(title: app.text("pause_between_items", []), icon: Icons.rest, value: valueText,
                     help: app.text("help_pause_between_items", [])) {
                editing = true
            }
        }
    }

    private var valueText: String {
        seconds > 0 ? Format.short(seconds) : app.text("off", [])
    }

    /// An empty or wrong entry keeps the value it had (UI-SPEC §4.2).
    private func commit() {
        guard editing else { return }
        if let value = Format.readTime(text, max: 3599) { onChange(value) }
        editing = false
    }
}

// MARK: - The unsaved changes

/// The question asked before leaving an editor with changes (views 4.3.2).
struct UnsavedChangesDialog: View {
    @ObservedObject var app: AppController
    let name: String
    let saveEnabled: Bool
    let onSave: () -> Void
    let onCancel: () -> Void
    let onDiscard: () -> Void

    var body: some View {
        AppDialog(title: app.text("save_changes", []),
                  buttons: saveEnabled
                      ? [(app.text("cancel", []), onCancel), (app.text("discard", []), onDiscard), (app.text("save", []), onSave)]
                      : [(app.text("cancel", []), onCancel), (app.text("discard", []), onDiscard)],
                  onScrim: onCancel) {
            Text(app.text("save_changes_text_a", []) + " " + name + ". " + app.text("save_changes_text_b", []))
                .text(16, color: AppPalette.text3)
                .fixedSize(horizontal: false, vertical: true)
        }
    }
}

// MARK: - The preset chooser (4.4.1)

/// A screen over the setlist editor: the presets of the library, with a tick each; the ticked ones
/// join the setlist being edited.
struct ChooserSheet: View {
    @ObservedObject var app: AppController
    let selected: [String]
    /// The ones ticked, in the order they were ticked.
    @State private var chosen: [String]
    @State private var query = ""

    init(app: AppController, selected: [String]) {
        self.app = app
        self.selected = selected
        _chosen = State(initialValue: selected)
    }

    var body: some View {
        ScreenScaffold(title: app.text("select_presets", []), back: { app.openSheet(nil) }) {
            HeaderAction(text: chosen.isEmpty ? app.text("add", []) : app.text("add_n", [chosen.count]),
                         enabled: !chosen.isEmpty) { addChosen() }
        } content: {
            VStack(spacing: 0) {
                SearchField(text: $query, placeholder: app.text("search", []), label: app.text("search_presets", []),
                            clearLabel: app.text("clear_search", []))
                    .padding(.horizontal, 16)
                    .padding(.top, 16)
                    .padding(.bottom, 8)
                ScrollView {
                    LazyVStack(spacing: 0) {
                        ForEach(visiblePresets) { preset in
                            chooserRow(preset)
                        }
                    }
                }
                .scrollDismissesKeyboard(.immediately)
            }
        }
    }

    private var visiblePresets: [Preset] {
        app.s.library.presets.filter { LibraryScreen.matches($0.name, query) }
    }

    /// A preset as Library shows it, with its tick before it (4.4.1).
    private func chooserRow(_ preset: Preset) -> some View {
        let on = chosen.contains(preset.id)
        let summary = app.presetSummary(tempo: preset.tempo, pattern: preset.pattern)
        return Button {
            toggle(preset.id)
        } label: {
            HStack(spacing: 0) {
                CheckMark(on: on)
                    .frame(width: 48, height: 48)
                    .padding(.leading, -12)
                    .padding(.trailing, 8)
                VStack(alignment: .leading, spacing: 0) {
                    Text(preset.name).text(20).lineLimit(1)
                    HStack(spacing: 14) {
                        IconView(icon: preset.mode == .advanced ? Icons.pattern : Icons.metronome, size: 20, color: AppPalette.text3)
                        Text(summary).text(16, color: AppPalette.text3).lineLimit(1)
                    }
                    .padding(.top, 6)
                }
                .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
            }
            .padding(.horizontal, 20)
            .padding(.vertical, 10)
            .background(on ? AppPalette.card : Color.clear)
            .contentShape(Rectangle())
        }
        .buttonStyle(PressStyle())
        .accessibilityElement(children: .combine)
        .accessibilityLabel(preset.name)
        .accessibilityValue(summary)
        .accessibilityAddTraits(on ? [.isButton, .isSelected] : .isButton)
    }

    private func toggle(_ id: String) {
        if let index = chosen.firstIndex(of: id) {
            chosen.remove(at: index)
        } else {
            chosen.append(id)
        }
    }

    /// The ticked presets join the end of the setlist being edited.
    private func addChosen() {
        for id in chosen {
            SetlistDraft.shared.add(id)
        }
        app.openSheet(nil)
    }
}
