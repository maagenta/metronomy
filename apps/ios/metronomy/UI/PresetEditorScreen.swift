// The preset editor (UI-SPEC §4.3): the main screen's controls over the preset being made,
// with the name it is saved under and the practice settings a preset holds (PR-1). It opens over
// the tabs, so it has no bottom bar: ← Back is the way out, and with unsaved changes it asks
// first (4.3.2). Save writes the preset with everything on this screen, and adds it to the setlist
// it was made from. The Android Library.kt's PresetEditor, the web's mt-preset-editor.

import MetronomyCore
import SwiftUI

struct PresetEditorScreen: View {
    @ObservedObject var app: AppController
    @ObservedObject var visual: VisualModel
    /// The preset being edited; nil for a new one (4.3.3).
    let presetId: String?
    /// True when the editor was opened from the setlist editor: the saved preset joins it.
    let fromSetlist: Bool

    /// The name being typed. It is kept in the draft as well, so it survives the sheets and the
    /// rhythm editor that open over the editor.
    @State private var name: String
    /// The made-up name, while the name follows it (4.3.3). It is the name the draft was given,
    /// so the name stops following the tempo as soon as it is typed over.
    @State private var autoName: String = ""
    /// The unsaved changes are asked about before the editor is left (4.3.2).
    @State private var asking = false

    init(app: AppController, visual: VisualModel, presetId: String?, fromSetlist: Bool) {
        self.app = app
        self.visual = visual
        self.presetId = presetId
        self.fromSetlist = fromSetlist
        _name = State(initialValue: app.draft?.name ?? "")
    }

    var body: some View {
        ZStack {
            ScreenScaffold(title: title, back: close) {
                HeaderAction(text: app.text("save", []), enabled: problem == nil, action: save)
            } content: {
                form
            }
            if asking {
                changesDialog
            }
        }
        .onAppear {
            if isNew { autoName = madeName() }
        }
        .onChange(of: app.s.state.tempo) { _, _ in followName() }
        .onChange(of: app.pattern().beatsPerBar) { _, _ in followName() }
    }

    // MARK: The form

    private var form: some View {
        GeometryReader { geo in
            let tight = geo.size.height < 700
            VStack(spacing: 0) {
                NameField(text: nameBinding, label: app.text("name", []),
                          error: trimmedName.isEmpty ? nil : problem, autoFocus: isNew, onSubmit: save)
                    .padding(.horizontal, 16)
                Segmented(options: [(MetronomyCore.Mode.standard, app.text("tab_metronome", [])),
                                    (MetronomyCore.Mode.advanced, app.text("tab_pattern", []))],
                          selection: Binding(get: { app.s.state.mode }, set: { mode in app.setDraftMode(mode) }),
                          label: app.text("mode", []))
                    .padding(16)
                displayArea
                    .frame(maxHeight: .infinity)
                BpmReadout(app: app, tight: tight)
                TempoSlider(app: app)
                Text(Format.tempoMarking(bpm: app.shownBpm()))
                    .lobster(18, color: AppPalette.text)
                    .frame(maxWidth: .infinity, alignment: .trailing)
                    .padding(.horizontal, 16)
                Spacer().frame(height: tight ? 4 : 10)
                ZStack {
                    if app.playing { TempoPercentButtons(app: app) } else { StatsRow(app: app) }
                }
                .frame(height: 62)
                TransportRow(app: app, visual: visual, tight: tight)
                Spacer().frame(height: tight ? 6 : 12)
            }
        }
    }

    private var nameBinding: Binding<String> {
        Binding(get: { name }, set: { new in
            let kept = String(new.prefix(120))
            name = kept
            app.draft?.name = kept
        })
    }

    private var countersOn: Bool {
        let p = app.s.prefs
        return p.showElapsedTime || p.showBarCounter || p.showBeatCounter
    }

    /// The beat lights, or the mini-grid, which opens the rhythm editor over this screen (4.3.1.1).
    private var displayArea: some View {
        VStack(spacing: 0) {
            if countersOn { CountersRow(app: app, visual: visual) }
            ZStack {
                if app.s.state.mode == .standard {
                    BeatLightsView(app: app, visual: visual, pattern: app.pattern())
                } else {
                    MiniGridView(pattern: app.pattern(), column: visual.column, prefs: app.s.prefs,
                                 maxHeight: countersOn ? 136 : 150,
                                 action: { app.push(.rhythmEditor) }, helpText: app.text("help_mini_grid", []))
                }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
        }
    }

    // MARK: Save, and leaving

    private var title: String { app.text(isNew ? "new_preset" : "edit_preset", []) }
    private var isNew: Bool { presetId == nil }

    /// The preset's own id: the one being edited, or the new one's, so that its name is no clash.
    private var draftId: String { app.draft?.presetId ?? app.draft?.original.id ?? "" }
    private var trimmedName: String { name.trimmingCharacters(in: .whitespacesAndNewlines) }

    /// Why the preset cannot be saved: an empty name or one another preset has (ADR-0034).
    private var problem: String? {
        if trimmedName.isEmpty { return app.text("name_empty", []) }
        if app.nameTaken(trimmedName, exceptId: draftId) { return app.text("name_taken_preset", []) }
        return nil
    }


    /// Save: the preset under its name, and the editor closes.
    private func save() {
        guard problem == nil else { return }
        app.saveDraft(name: trimmedName) { p in
            if fromSetlist { SetlistDraft.shared.add(p.id) }
        }
    }

    /// Leaving with unsaved changes asks first (4.3.2); with nothing changed, it leaves at once.
    /// A new preset is not asked about: nothing of it was ever stored, as the Android and web
    /// editors do.
    private func close() {
        if !isNew && app.draftChanged(name: trimmedName, id: draftId) {
            asking = true
        } else {
            leave()
        }
    }

    /// Leaving without saving gives the state back to the screen under the editor.
    private func leave() {
        app.endDraft()
        app.back()
    }

    private var changesDialog: some View {
        UnsavedChangesDialog(app: app, name: trimmedName, saveEnabled: problem == nil,
                             onSave: { asking = false; save() },
                             onCancel: { asking = false },
                             onDiscard: { asking = false; leave() })
    }

    /// The name of a new preset is worked out from the tempo and the beats, and follows them
    /// until it is typed over (4.3.3).
    private func followName() {
        guard isNew, name == autoName else { return }
        let made = madeName()
        autoName = made
        name = made
        app.draft?.name = made
    }

    /// The name the app makes up for a new preset, with " (2)" when it is taken.
    private func madeName() -> String {
        Names.free(app.presetSummary(tempo: app.s.state.tempo, pattern: app.pattern()),
                   taken: app.s.library.presets.map { $0.name })
    }
}
