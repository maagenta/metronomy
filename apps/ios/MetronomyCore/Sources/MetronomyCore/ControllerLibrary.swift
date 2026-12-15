// The other half of the app's actions: the presets and the library (PR-1, UI-SPEC §5), the
// .metronomy file (UI-SPEC §10), My sounds and My sets (DATA-FORMAT §3.2, §3.3), the snackbar, the
// VoiceOver announcements and the lock screen.

import Foundation

extension AppController {

    // MARK: Presets (PR-1)

    public func presetFromState(name: String, id: String = Metronomy.newId()) -> Preset {
        let st = s.state
        return Preset(id: id, name: name, mode: st.mode, tempo: st.tempo, pattern: pattern(),
                      countIn: st.countIn, timer: st.timer, mute: st.mute, speedTrainer: st.speedTrainer)
    }

    /// "96 bpm, 4 beats per bar", as the preset row words it (0.5.3).
    public func presetSummary(tempo: Int64, pattern: Pattern) -> String {
        let bpm = Int((Double(tempo) / Double(Metronomy.micro)).rounded())
        return bpm.description + " bpm, " + plural("beats_per_bar", pattern.beatsPerBar)
    }

    /// The name Save starts with: the loaded preset's, or one made from the tempo and the beats,
    /// with " (2)" when taken (1.11).
    public func saveName() -> (String, Preset?) {
        if let loaded = s.library.presets.first(where: { $0.id == s.state.loadedPresetId }) {
            return (loaded.name, loaded)
        }
        let made = presetSummary(tempo: s.state.tempo, pattern: pattern())
        return (Names.free(made, taken: s.library.presets.map { $0.name }), nil)
    }

    public func nameTaken(_ name: String, exceptId: String?, setlist: Bool = false) -> Bool {
        let names = setlist ? s.library.setlists.map { ($0.id, $0.name) } : s.library.presets.map { ($0.id, $0.name) }
        return names.contains { $0.0 != exceptId && Names.same($0.1, name) }
    }

    /// Save: keeping the loaded preset's name replaces it, with Undo; another name makes a new one.
    public func savePreset(name: String) {
        let (_, loaded) = saveName()
        let trimmed = name.trimmingCharacters(in: .whitespacesAndNewlines)
        if let loaded, Names.same(loaded.name, trimmed) {
            let next = presetFromState(name: loaded.name, id: loaded.id)
            setLibrary(repo.savePreset(next))
            snack(text("preset_replaced", [short(loaded.name)]), action: text("undo")) { [weak self] in
                guard let self else { return }
                self.setLibrary(self.repo.savePreset(loaded))
            }
            return
        }
        let p = presetFromState(name: trimmed)
        setLibrary(repo.savePreset(p))
        setState { $0.loadedPresetId = p.id }
        snack(text("preset_saved", [short(p.name)]))
    }

    /// A tap on a preset loads it and switches to its tab; while playing it starts at the end of the
    /// bar, with its count-in (ADR-0020).
    public func loadPreset(id: String) {
        guard let p = s.library.presets.first(where: { $0.id == id }) else { return }
        let max = maxBpm()
        let tempo = min(p.tempo, Int64(max) * Metronomy.micro)
        let wasPlaying = playing && !isLive
        setState { st in
            st.mode = p.mode
            st.tempo = tempo
            st.countIn = p.countIn
            st.timer = p.timer
            st.mute = p.mute
            st.speedTrainer = p.speedTrainer
            st.loadedPresetId = p.id
            if p.mode == .advanced { st.advanced = p.pattern } else { st.standard = p.pattern }
        }
        updateUi {
            $0.tab = p.mode == .advanced ? .pattern : .metronome
            $0.editor = false
            $0.sheet = nil
        }
        if wasPlaying {
            var copy = p
            copy.tempo = tempo
            engine.startPreset(enginePreset(copy, withMute: true), at: .endOfBar)
        } else {
            pushAll()
        }
        if p.tempo > Int64(max) * Metronomy.micro {
            snack(text("saved_at_playing_at", [(p.tempo / Metronomy.micro).description, max.description]))
        }
    }

    public func enginePreset(_ p: Preset, withMute: Bool) -> EnginePreset {
        EnginePreset(pattern: p.pattern.format(),
                     tempo: Metronomy.clamp(p.tempo, Metronomy.tempoMin, Metronomy.tempoAbsoluteMax),
                     countIn: p.countIn, timer: p.timer,
                     mute: (withMute && p.mute.enabled) ? p.mute : nil)
    }

    /// A preset at its defaults, for New preset (4.3.3).
    public func newPreset() -> Preset {
        let pattern = Pattern.standard()
        let name = Names.free(presetSummary(tempo: 120 * Metronomy.micro, pattern: pattern),
                              taken: s.library.presets.map { $0.name })
        return Preset(id: Metronomy.newId(), name: name, mode: .standard,
                      tempo: 120 * Metronomy.micro, pattern: pattern)
    }

    // MARK: The library

    func setLibrary(_ library: Library) {
        s.library = library
        if let loaded = s.state.loadedPresetId, !library.presets.contains(where: { $0.id == loaded }) {
            setState { $0.loadedPresetId = nil }
        }
    }

    /// Copies a preset right under the original, with " (2)" (UI-SPEC §5).
    public func copyPreset(id: String) {
        guard let p = s.library.presets.first(where: { $0.id == id }) else { return }
        var copy = p
        copy.id = Metronomy.newId()
        copy.name = Names.free(p.name, taken: s.library.presets.map { $0.name })
        setLibrary(repo.savePreset(copy, after: p.id))
    }

    public func copySetlist(id: String) {
        guard let l = s.library.setlists.first(where: { $0.id == id }) else { return }
        var copy = l
        copy.id = Metronomy.newId()
        copy.name = Names.free(l.name, taken: s.library.setlists.map { $0.name }, fallback: "Setlist")
        setLibrary(repo.saveSetlist(copy, after: l.id))
    }

    /// Deletes presets at once with Undo; if setlists use them, asks first, once (ADR-0033).
    public func deletePresets(_ ids: [String], confirmed: Bool = false) {
        let lib = s.library
        let inUse = lib.setlists.filter { list in list.presetIds.contains { ids.contains($0) } }
        if !inUse.isEmpty && !confirmed {
            updateUi { $0.dialog = .deleteInSetlists(presetIds: ids, setlistNames: inUse.map { $0.name }) }
            return
        }
        updateUi { $0.dialog = nil }
        let one = ids.count == 1 ? lib.presets.first(where: { $0.id == ids[0] })?.name : nil
        let (library, undo) = repo.deletePresets(ids)
        setLibrary(library)
        let message = one.map { text("name_deleted", [short($0)]) } ?? plural("n_deleted", ids.count)
        snack(message, action: text("undo")) { [weak self] in
            guard let self else { return }
            self.setLibrary(self.repo.restorePresets(undo))
        }
    }

    public func deleteSetlists(_ ids: [String]) {
        let one = ids.count == 1 ? s.library.setlists.first(where: { $0.id == ids[0] })?.name : nil
        let (library, undo) = repo.deleteSetlists(ids)
        setLibrary(library)
        let message = one.map { text("name_deleted", [short($0)]) } ?? plural("n_deleted", ids.count)
        snack(message, action: text("undo")) { [weak self] in
            guard let self else { return }
            self.setLibrary(self.repo.restoreSetlists(undo))
        }
    }

    public func saveSetlist(_ l: Setlist, onSaved: () -> Void = {}) {
        setLibrary(repo.saveSetlist(l))
        onSaved()
    }

    /// Saves a preset made in the setlist editor (Create new preset), without touching the draft.
    public func savePresetNow(_ p: Preset) {
        setLibrary(repo.savePreset(p))
    }

    public func setPause(setlistId: String, seconds: Int) {
        setLibrary(repo.setPause(setlistId: setlistId, seconds: seconds))
        if s.ui.live?.setlistId == setlistId { live.pauseChanged(seconds) }
    }

    // MARK: Import and export (UI-SPEC §10)

    public func exportText(presetIds: Set<String>, setlistIds: Set<String>) -> String {
        let (presets, setlists) = MetronomyFile.chosen(library: s.library.presets, setlists: s.library.setlists,
                                                       presetIds: presetIds, setlistIds: setlistIds)
        return MetronomyFile.export(presets: presets, setlists: setlists, versionCode: platform.appVersionCode)
    }

    /// An import, from the Import row or a file opened with the app: it opens Menu > General, where
    /// every state of it shows.
    public func importFile(name: String, data: Data?) {
        updateUi {
            $0.tab = .menu
            $0.menuTab = .general
            $0.stack = []
            $0.sheet = nil
            $0.importError = nil
        }
        if playing { stop() }
        guard let data else {
            updateUi { $0.importError = ImportError(fileName: name, reason: self.text("import_too_big")) }
            return
        }
        let staged: StagedFile
        do {
            staged = try MetronomyFile.stage(data)
        } catch {
            updateUi { $0.importError = ImportError(fileName: name, reason: self.importReason(error)) }
            return
        }
        let check = MetronomyFile.check(staged, library: s.library.presets, setlists: s.library.setlists)
        if check.duplicatePresets + check.duplicateSetlists > 0 {
            updateUi {
                $0.dialog = .importDuplicates(name: name, data: data, presets: check.duplicatePresets,
                                              setlists: check.duplicateSetlists)
            }
        } else {
            runImport(data: data, merge: false)
        }
    }

    private func importReason(_ error: Error) -> String {
        switch error {
        case MetronomyFileError.notMetronomy: return text("import_not_metronomy")
        case MetronomyFileError.tooBig: return text("import_too_big")
        case MetronomyFileError.reference: return text("import_reference")
        case MetronomyFileError.limit: return text("import_limit")
        default: return text("import_not_metronomy")
        }
    }

    public func runImport(data: Data, merge: Bool) {
        guard let staged = try? MetronomyFile.stage(data) else { return }
        let plan = MetronomyFile.plan(staged, library: s.library.presets, setlists: s.library.setlists, merge: merge)
        let shown = Task { [weak self] in
            try? await Task.sleep(nanoseconds: 300_000_000)
            guard !Task.isCancelled else { return }
            self?.updateUi { $0.dialog = .importing }
        }
        setLibrary(repo.writeImport(presets: plan.presets, setlists: plan.setlists))
        shown.cancel()
        let r = plan.result
        updateUi {
            $0.dialog = .importResult(presets: r.presets, setlists: r.setlists, adjusted: r.adjusted,
                                      renamed: r.renamed, newer: r.newer)
        }
    }

    // MARK: My sounds and My sets (DATA-FORMAT §3.2, §3.3)

    public func addMySound(_ sound: MySound) {
        setPrefs { $0.mySounds = $0.mySounds + [sound] }
    }

    /// Deletes a sound, sending every role that named it to the default, in one write. The file stays
    /// while the snackbar offers Undo; the app deletes it afterwards.
    public func deleteMySound(id: String) {
        let before = s.prefs
        guard let sound = before.mySounds.first(where: { $0.id == id }) else { return }
        let soundId = "user." + id
        func role(_ r: RoleSound) -> RoleSound {
            r.sound == soundId ? RoleSound(sound: Sounds.roleDefault, hz: r.hz, lengthMs: r.lengthMs) : r
        }
        setPrefs { p in
            p.mySounds = p.mySounds.filter { $0.id != id }
            if p.customAccentSound == soundId { p.customAccentSound = Sounds.roleDefault }
            if p.customBeatSound == soundId { p.customBeatSound = Sounds.roleDefault }
            if p.customSubdivisionSound == soundId { p.customSubdivisionSound = Sounds.roleDefault }
            p.mySets = p.mySets.map { set in
                var copy = set
                copy.accent = role(set.accent)
                copy.beat = role(set.beat)
                copy.subdivision = role(set.subdivision)
                return copy
            }
        }
        snack(text("name_deleted", [short(sound.name)]), action: text("undo")) { [weak self] in
            self?.setPrefs { $0 = before }
        }
    }

    public func setMySoundBase(id: String, hz: Double) {
        setPrefs { p in
            p.mySounds = p.mySounds.map {
                $0.id == id ? MySound(id: $0.id, name: $0.name, lengthMs: $0.lengthMs, baseHz: hz) : $0
            }
        }
    }

    /// Save as set: a copy of the nine custom values, selected at once (5.2.2.1).
    public func saveSet(name: String) {
        let p = s.prefs
        let set = MySet(id: Metronomy.newId(), name: name.trimmingCharacters(in: .whitespacesAndNewlines),
                        accent: p.customRole(.accent), beat: p.customRole(.beat), subdivision: p.customRole(.subdivision))
        setPrefs {
            $0.mySets = $0.mySets + [set]
            $0.soundSet = "set." + set.id
        }
        snack(text("set_saved", [short(set.name)]))
    }

    public func renameSet(id: String, name: String) {
        let trimmed = name.trimmingCharacters(in: .whitespacesAndNewlines)
        setPrefs { p in
            p.mySets = p.mySets.map {
                $0.id == id ? MySet(id: $0.id, name: trimmed, accent: $0.accent, beat: $0.beat, subdivision: $0.subdivision) : $0
            }
        }
    }

    public func deleteSet(id: String) {
        let before = s.prefs
        guard let set = before.mySets.first(where: { $0.id == id }) else { return }
        setPrefs { p in
            p.mySets = p.mySets.filter { $0.id != id }
            if p.soundSet == "set." + id { p.soundSet = Prefs().soundSet }
        }
        snack(text("name_deleted", [short(set.name)]), action: text("undo")) { [weak self] in
            self?.setPrefs {
                $0.mySets = before.mySets
                $0.soundSet = before.soundSet
            }
        }
    }

    public func copyToCustom(id: String) {
        let before = s.prefs
        guard let set = before.mySets.first(where: { $0.id == id }) else { return }
        setPrefs { p in
            p.soundSet = "custom"
            p.customAccentSound = set.accent.sound
            p.customAccentHz = set.accent.hz
            p.customAccentLengthMs = set.accent.lengthMs
            p.customBeatSound = set.beat.sound
            p.customBeatHz = set.beat.hz
            p.customBeatLengthMs = set.beat.lengthMs
            p.customSubdivisionSound = set.subdivision.sound
            p.customSubdivisionHz = set.subdivision.hz
            p.customSubdivisionLengthMs = set.subdivision.lengthMs
        }
        snack(text("copied_to_custom", [short(set.name)]), action: text("undo")) { [weak self] in
            self?.setPrefs { $0 = before }
        }
    }

    // MARK: Feedback

    /// A name the user wrote, cut with … where it would not fit the snackbar (UI-SPEC §2.2).
    public func short(_ name: String) -> String {
        name.count <= 28 ? name : String(name.prefix(27)) + "…"
    }

    public func snack(_ message: String, action: String? = nil, onAction: (() -> Void)? = nil) {
        snackTask?.cancel()
        snackId += 1
        let snack = Snack(id: snackId, message: message, action: action, onAction: onAction)
        updateUi { $0.snack = snack }
        snackTask = Task { [weak self] in
            let nanos: UInt64 = action != nil ? 6_000_000_000 : 4_000_000_000
            try? await Task.sleep(nanoseconds: nanos)
            guard !Task.isCancelled, let self else { return }
            if self.s.ui.snack?.id == snack.id { self.updateUi { $0.snack = nil } }
        }
    }

    public func dismissSnack() {
        updateUi { $0.snack = nil }
    }

    public func announce(_ text: String) {
        platform.announce(text)
    }

    // MARK: The lock screen (UI-SPEC §7, ADR-0064)

    public func notificationChanged() {
        if s.transport != .idle { platform.playbackChanged() }
    }

    /// A button of the Live Activity, run in the app's process.
    public func onPlaybackAction(_ action: PlaybackAction) {
        switch action {
        case .minus: if isLive { live.previous() } else { nudge(-5) }
        case .plus: if isLive { live.next() } else { nudge(5) }
        case .pause: pauseResume()
        case .stop: stop()
        case .previous: live.previous()
        case .next: live.next()
        }
    }

    /// The app is going away: a metronome still clicking is the worst possible bug.
    public func shutdown() {
        if isLive { live.stop() } else if playing { stop() }
        engine.shutdown()
    }

    public func completeOnboarding() {
        setPrefs { $0.onboardingCompleted = true }
        updateUi { $0.onboarding = nil }
    }

    public func clearAudioError() {
        s.audioError = false
    }
}
