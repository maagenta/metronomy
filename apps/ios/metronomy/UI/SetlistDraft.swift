// What the setlist editor holds while a preset is made from it or the preset chooser is open
// (UI-SPEC §4.4, §4.4.1). The editor, the chooser and the preset editor all write to it, so it
// lives beside them instead of inside one of them. Main thread only. The Android SetlistDraft.

import Foundation
import MetronomyCore

final class SetlistDraft: ObservableObject {
    static let shared = SetlistDraft()

    /// The setlist being edited; nil when no editor is open.
    @Published var setlist: Setlist?
    /// True when the editor opened on a setlist that does not exist yet.
    var isNew = true
    /// What was opened, to know whether anything changed.
    var original: Setlist?

    private init() {}

    /// Starts the draft of a setlist, or of a new one. Called by whatever opens the editor.
    func begin(id: String?, library: Library) {
        let existing = id.flatMap { sid in library.setlists.first { $0.id == sid } }
        isNew = existing == nil
        original = existing
        setlist = existing ?? Setlist(name: "")
    }

    func set(_ f: (inout Setlist) -> Void) {
        guard var current = setlist else { return }
        f(&current)
        setlist = current
    }

    /// A preset joins the setlist: the chooser adds the chosen ones, the preset editor the one it
    /// has just saved.
    func add(_ presetId: String) {
        set { $0.presetIds.append(presetId) }
    }

    /// The name as Save will store it.
    var trimmedName: String {
        (setlist?.name ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
    }

    /// Whether leaving the editor has to ask first.
    var changed: Bool {
        guard let setlist else { return false }
        if isNew { return !trimmedName.isEmpty || !setlist.presetIds.isEmpty }
        return setlist != original
    }

    func end() {
        setlist = nil
        original = nil
        isNew = true
    }
}
