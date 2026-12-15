// The Library tab (UI-SPEC §5, views 4.1 and 4.2): Presets and Setlists as two tabs at the top,
// the search, the rows with their menus, the multi-select with its delete, the swipe to delete and
// the empty states. A new setlist and the setlist editor open from here; the draft of the setlist
// being edited is started before the editor is pushed, so that a rebuild cannot wipe it.

import MetronomyCore
import SwiftUI

struct LibraryScreen: View {
    @ObservedObject var app: AppController
    /// The rows chosen while selecting; nil when nothing is chosen.
    @State private var selecting: Set<String>?

    var body: some View {
        ZStack(alignment: .bottomTrailing) {
            AppPalette.background.ignoresSafeArea()
            VStack(spacing: 0) {
                if selecting == nil {
                    TopTabs(titles: [app.text("presets", []), app.text("setlists", [])],
                            selection: Binding(get: { presets ? 0 : 1 },
                                               set: { index in app.updateUi {
                                                   $0.libraryTab = index == 0 ? .presets : .setlists
                                                   $0.librarySearch = ""
                                               } }))
                } else {
                    selectionBar
                }
                content
            }
            if selecting == nil {
                addButton
                    .padding(16)
            }
        }
        .onChange(of: app.s.ui.tab) { _, _ in selecting = nil }
    }

    // MARK: What is shown

    private var presets: Bool { app.s.ui.libraryTab == .presets }
    private var query: String { app.s.ui.librarySearch }
    private var visiblePresets: [Preset] {
        app.s.library.presets.filter { LibraryScreen.matches($0.name, query) }
    }
    private var visibleSetlists: [Setlist] {
        app.s.library.setlists.filter { LibraryScreen.matches($0.name, query) }
    }
    private var libraryIsEmpty: Bool {
        presets ? app.s.library.presets.isEmpty : app.s.library.setlists.isEmpty
    }

    @ViewBuilder
    private var content: some View {
        if libraryIsEmpty {
            EmptyStateView(icon: presets ? Icons.presetsEmpty : Icons.setlistsEmpty,
                           heading: app.text(presets ? "no_presets" : "no_setlists", []),
                           text: app.text(presets ? "no_presets_text_touch" : "no_setlists_text_touch", []))
                .frame(maxWidth: .infinity, maxHeight: .infinity)
        } else {
            VStack(spacing: 0) {
                if app.s.library.unreadable > 0 {
                    unreadableNotice
                }
                SearchField(text: searchBinding, placeholder: app.text("search", []), label: searchLabel,
                            clearLabel: app.text("clear_search", []))
                    .padding(.horizontal, 16)
                    .padding(.top, 16)
                    .padding(.bottom, 8)
                if presets ? visiblePresets.isEmpty : visibleSetlists.isEmpty {
                    EmptyStateView(icon: Icons.searchEmpty, heading: app.text("no_results", [query]),
                                   text: app.text("no_results_text", []), action: app.text("clear_search", [])) {
                        app.updateUi { $0.librarySearch = "" }
                    }
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                } else {
                    list
                }
            }
        }
    }

    private var searchLabel: String {
        app.text(presets ? "search_presets" : "search_setlists", [])
    }

    private var searchBinding: Binding<String> {
        Binding(get: { app.s.ui.librarySearch },
                set: { value in app.updateUi { $0.librarySearch = value } })
    }

    /// The presets that could not be read are left out of the library (DATA-FORMAT §2.4).
    private var unreadableNotice: some View {
        Text(app.plural("presets_unreadable", app.s.library.unreadable))
            .text(14, color: AppPalette.primary)
            .frame(maxWidth: .infinity, alignment: .leading)
            .fixedSize(horizontal: false, vertical: true)
            .padding(.horizontal, 20)
            .padding(.top, 8)
            .accessibilityElement(children: .combine)
    }

    // MARK: The selection bar (0.1.4)

    private var selectionBar: some View {
        let count = selecting?.count ?? 0
        return HStack(spacing: 0) {
            IconButton(icon: Icons.close, label: app.text("leave_selection", []), iconSize: 24, tint: AppPalette.text) {
                selecting = nil
            }
            Text(app.plural("n_selected", count))
                .text(20, 500)
                .frame(maxWidth: .infinity, alignment: .leading)
            IconButton(icon: Icons.selectAll, label: app.text("select_all", []), iconSize: 24, tint: AppPalette.text) {
                selectAll()
            }
            IconButton(icon: Icons.trash, label: app.text("delete_n", [count]), iconSize: 24,
                       tint: count > 0 ? AppPalette.text : AppPalette.disabled, enabled: count > 0) {
                deleteSelected()
            }
        }
        .padding(.horizontal, 4)
        .frame(height: 56)
        .background(AppPalette.card)
    }

    // MARK: The list

    private var list: some View {
        ScrollView {
            LazyVStack(spacing: 0) {
                if presets {
                    ForEach(visiblePresets) { preset in
                        row(id: preset.id, name: preset.name, index: 0, preset: preset)
                    }
                } else {
                    ForEach(Array(visibleSetlists.enumerated()), id: \.element.id) { index, setlist in
                        row(id: setlist.id, name: setlist.name, index: index, preset: nil)
                    }
                }
                Color.clear.frame(height: 104)
            }
        }
        .scrollDismissesKeyboard(.immediately)
    }

    /// 0.5.3 Preset row and 0.5.4 Setlist row: a tap opens it, a hold starts the selection, a swipe
    /// deletes it, ⋮ has Edit, Copy and Delete.
    private func row(id: String, name: String, index: Int, preset: Preset?) -> some View {
        let on = selecting?.contains(id) == true
        let ground: Color = on ? AppPalette.card : (preset == nil && index % 2 == 1 && selecting == nil ? AppPalette.surface : AppPalette.background)
        return SwipeToDelete(enabled: selecting == nil, onDelete: {
            if preset != nil { app.deletePresets([id]) } else { app.deleteSetlists([id]) }
        }) {
            HStack(spacing: 0) {
                if selecting != nil {
                    CheckMark(on: on)
                        .frame(width: 48, height: 48)
                        .padding(.leading, -12)
                        .padding(.trailing, 8)
                }
                VStack(alignment: .leading, spacing: 0) {
                    Text(name)
                        .text(20)
                        .lineLimit(1)
                    if let preset {
                        HStack(spacing: 14) {
                            IconView(icon: preset.mode == .advanced ? Icons.pattern : Icons.metronome, size: 20, color: AppPalette.text3)
                            Text(app.presetSummary(tempo: preset.tempo, pattern: preset.pattern))
                                .text(16, color: AppPalette.text3)
                                .lineLimit(1)
                        }
                        .padding(.top, 6)
                    }
                }
                .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
                .contentShape(Rectangle())
                .gesture(
                    TapGesture()
                        .exclusively(before: LongPressGesture(minimumDuration: 0.45))
                        .onEnded { value in
                            switch value {
                            case .first: rowTapped(id)
                            case .second: beginSelection(id)
                            }
                        }
                )
                .accessibilityElement(children: .combine)
                .accessibilityAddTraits(.isButton)
                .accessibilityAction(.default) { rowTapped(id) }
                if selecting == nil {
                    DropdownButton(items: {
                        [DropdownCenter.Item(title: app.text("edit", [])) {
                            if preset != nil { app.editPreset(id: id) } else { editSetlist(id) }
                         },
                         DropdownCenter.Item(title: app.text("copy", [])) {
                            if preset != nil { app.copyPreset(id: id) } else { app.copySetlist(id: id) }
                         },
                         DropdownCenter.Item(title: app.text("delete", [])) {
                            if preset != nil { app.deletePresets([id]) } else { app.deleteSetlists([id]) }
                         }]
                    }, name: app.text("more_options_for", [name]), itemSize: 16, alignTrailing: true) {
                        IconView(icon: Icons.more, size: 24, color: AppPalette.text)
                            .frame(width: 48, height: 48)
                    }
                    .accessibilityLabel(app.text("more_options_for", [name]))
                }
            }
            .padding(.leading, 20)
            .padding(.trailing, selecting != nil ? 20 : 8)
            .padding(.vertical, 10)
            .background(ground)
        }
    }

    // MARK: What the rows do

    private func rowTapped(_ id: String) {
        if selecting != nil {
            toggleSelection(id)
        } else if presets {
            app.loadPreset(id: id)
        } else {
            app.live.open(setlistId: id)
        }
    }

    private func beginSelection(_ id: String) {
        guard selecting == nil else {
            toggleSelection(id)
            return
        }
        selecting = [id]
    }

    private func toggleSelection(_ id: String) {
        guard var current = selecting else { return }
        if current.contains(id) {
            current.remove(id)
        } else {
            current.insert(id)
        }
        selecting = current
    }

    private func selectAll() {
        guard selecting != nil else { return }
        selecting = presets ? Set(visiblePresets.map { $0.id }) : Set(visibleSetlists.map { $0.id })
    }

    private func deleteSelected() {
        guard let ids = selecting, !ids.isEmpty else { return }
        if presets {
            app.deletePresets(Array(ids))
        } else {
            app.deleteSetlists(Array(ids))
        }
        selecting = nil
    }

    /// The editor of a setlist: the draft is started here, so that the editor never wipes it.
    private func editSetlist(_ id: String?) {
        SetlistDraft.shared.begin(id: id, library: app.s.library)
        app.push(.setlistEditor(setlistId: id))
    }

    // MARK: The + button (0.5.5)

    private var addButton: some View {
        Button {
            if presets {
                app.editPreset(id: nil)
            } else {
                editSetlist(nil)
            }
        } label: {
            IconView(icon: Icons.add, size: 28, color: AppPalette.inkDeep)
                .frame(width: 56, height: 56)
                .background(AppPalette.primary, in: RoundedRectangle(cornerRadius: 16, style: .continuous))
        }
        .buttonStyle(PressStyle())
        .accessibilityLabel(app.text(presets ? "add_preset" : "add_setlist", []))
    }
}

/// A row that a drag to the left deletes: red under it, with a bin and Delete. Let go past half the
/// width and it slides away and is deleted; before that it springs back (4.1.3).
struct SwipeToDelete<Content: View>: View {
    var enabled = true
    let onDelete: () -> Void
    @ViewBuilder var content: () -> Content

    @Environment(\.appStrings) private var strings
    @State private var offset: CGFloat = 0
    @State private var width: CGFloat = 1

    var body: some View {
        ZStack(alignment: .trailing) {
            if offset < 0 {
                Color(0xa8, 0x42, 0x3a)
                HStack(spacing: 8) {
                    IconView(icon: Icons.trash, size: 22, color: .white)
                    Text(strings("delete", [])).text(15, color: .white)
                }
                .frame(width: 140)
            }
            content()
                .offset(x: offset)
        }
        .clipped()
        .onGeometryChange(for: CGFloat.self, of: { $0.size.width }, action: { width = max($0, 1) })
        .simultaneousGesture(
            DragGesture(minimumDistance: 20)
                .onChanged { drag in
                    guard enabled, abs(drag.translation.width) > abs(drag.translation.height) else { return }
                    offset = min(0, drag.translation.width)
                }
                .onEnded { drag in
                    guard enabled else { return }
                    if -offset > width / 2 {
                        withAnimation(.easeOut(duration: 0.18)) { offset = -width }
                        DispatchQueue.main.asyncAfter(deadline: .now() + 0.2) {
                            onDelete()
                            offset = 0
                        }
                    } else {
                        withAnimation(.spring(duration: 0.25)) { offset = 0 }
                    }
                }
        )
        .accessibilityAction(named: Text(strings("delete", []))) { onDelete() }
    }
}

// MARK: - The words typed

extension LibraryScreen {
    /// Matches the words typed, ignoring case and accents (PR-6, SE-6).
    static func matches(_ text: String, _ query: String) -> Bool {
        let hay = text.folding(options: [.diacriticInsensitive, .caseInsensitive], locale: .current)
        let words = query.folding(options: [.diacriticInsensitive, .caseInsensitive], locale: .current)
            .split(whereSeparator: { $0.isWhitespace })
        return words.allSatisfy { hay.contains($0) }
    }
}