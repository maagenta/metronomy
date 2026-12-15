// The three screens of the Sound group (UI-SPEC §4.4; views 5.2.1, 5.2.1.1, 5.2.2, 5.2.2.1 and
// 5.2.13): the sound sets, the custom sound of the three roles, and the user's own sounds.
// Opening Preferences stopped playback, so a preview never sounds over the metronome (ADR-0023).

import MetronomyCore
import SwiftUI
import UniformTypeIdentifiers

// MARK: - Sound set (5.2.1, 5.2.1.1)

/// The sound sets: the built-in ones and My sets, with Custom last (ADR-0032).
struct SoundSetScreen: View {
    @ObservedObject var app: AppController
    /// The set being renamed, by its id.
    @State private var renaming: String?

    init(app: AppController) { self.app = app }

    var body: some View {
        ScreenScaffold(title: app.text("sound_set", []), back: { app.back() }) {
            list
        }
        .overlay {
            if let renaming {
                renameDialog(renaming)
            }
        }
    }

    // MARK: The list

    private var list: some View {
        ScrollView {
            VStack(spacing: 0) {
                Para(text: app.text("sound_set_text", []), color: AppPalette.dim, size: 14)

                GroupHeader(title: app.text("built_in", []))
                ForEach(Sounds.sets) { set in
                    setRow(name: set.name, chosen: app.s.prefs.soundSet == set.id) {
                        choose(set.id)
                    }
                }

                GroupHeader(title: app.text("my_sets", []))
                if app.s.prefs.mySets.isEmpty {
                    Para(text: app.text("my_sets_empty", []), color: AppPalette.dim, size: 14)
                }
                ForEach(app.s.prefs.mySets) { set in
                    setRow(name: set.name, chosen: app.s.prefs.soundSet == "set." + set.id, set: set) {
                        choose("set." + set.id)
                    }
                }
                customRow
                Para(text: app.text("custom_note", []), color: AppPalette.dim, size: 13)
                Color.clear.frame(height: 24)
            }
        }
    }

    /// A row of a set: its name, the mark of the chosen one, and the menu of My sets.
    private func setRow(name: String, chosen: Bool, set: MySet? = nil,
                        action: @escaping () -> Void) -> some View {
        HStack(spacing: 12) {
            HStack(spacing: 16) {
                RadioMark(on: chosen)
                Text(name)
                    .text(18)
                    .lineLimit(1)
                Spacer(minLength: 0)
            }
            .contentShape(Rectangle())
            .gesture(TapGesture().onEnded { action() })
            .accessibilityElement(children: .combine)
            .accessibilityLabel(name)
            .accessibilityAddTraits(chosen ? [.isButton, .isSelected] : .isButton)
            .accessibilityAction(.default) { action() }
            if let set {
                setMenu(set)
            }
        }
        .padding(.leading, 20)
        .padding(.trailing, 8)
        .frame(minHeight: 48)
    }

    /// Custom plays what Custom sound holds now.
    private var customRow: some View {
        setRow(name: app.text("custom", []), chosen: app.s.prefs.soundSet == "custom") {
            choose("custom")
        }
    }

    // MARK: The row menu of My sets (0.5.9)

    private func setMenu(_ set: MySet) -> some View {
        DropdownButton(items: {
            [DropdownCenter.Item(title: app.text("rename", [])) { renaming = set.id },
             DropdownCenter.Item(title: app.text("copy_to_custom", [])) { copyToCustom(set.id) },
             DropdownCenter.Item(title: app.text("delete", [])) { app.deleteSet(id: set.id) }]
        }, name: app.text("more_options_for", [set.name]), itemSize: 16, alignTrailing: true) {
            IconView(icon: Icons.more, size: 24, color: AppPalette.text)
                .frame(width: 48, height: 48)
        }
        .accessibilityLabel(app.text("more_options_for", [set.name]))
    }

    // MARK: What the rows do

    /// A tap chooses the set and plays it: its accent, beat and subdivision in a row (ADR-0023).
    private func choose(_ setId: String) {
        app.setPrefs { $0.soundSet = setId }
        app.applySound()
        app.preview(Sounds.spec(app.s.prefs, setId: setId), type: nil)
    }

    /// Copy to Custom writes the set's three roles into Custom sound, selects Custom and opens
    /// Custom sound, with Undo in a snackbar (ADR-0032 item 4).
    private func copyToCustom(_ id: String) {
        app.copyToCustom(id: id)
        app.push(.customSound)
    }

    // MARK: The rename dialog (5.2.1.1)

    private func renameDialog(_ id: String) -> some View {
        SoundNameDialog(app: app,
                        title: app.text("rename_set", []),
                        confirm: app.text("rename", []),
                        start: app.s.prefs.mySets.first { $0.id == id }?.name ?? "",
                        taken: { name in
                            app.s.prefs.mySets.contains { $0.id != id && Names.same($0.name, name) }
                        },
                        onSave: { name in
                            app.renameSet(id: id, name: name)
                            renaming = nil
                        },
                        onCancel: { renaming = nil })
    }
}

// MARK: - Custom sound (5.2.2, 5.2.2.1)

/// The custom sound of the three roles: for each of them its sound, its pitch and its length
/// (ADR-0027, ADR-0029, ADR-0030). Any change selects Custom.
struct CustomSoundScreen: View {
    @ObservedObject var app: AppController
    /// The role whose sound is being chosen.
    @State private var choosing: Sound?
    /// The Save as set dialog is open.
    @State private var saving = false

    init(app: AppController) { self.app = app }

    var body: some View {
        ScreenScaffold(title: app.text("custom_sound", []), back: { app.back() },
                       trailing: { saveAsSet }) {
            scroll
        }
        .overlay {
            if saving {
                saveDialog
            } else if let choosing {
                soundSheet(choosing)
            }
        }
    }

    // MARK: The header

    private var saveAsSet: some View {
        HeaderAction(text: app.text("save_as_set", [])) { saving = true }
    }

    // MARK: The roles

    private var scroll: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 0) {
                Para(text: app.text("custom_sound_text", []), color: AppPalette.dim, size: 14)
                ForEach(Sound.allCases, id: \.self) { role in
                    CustomRoleBlock(app: app, role: role) {
                        choosing = role
                    }
                }
                Color.clear.frame(height: 24)
            }
        }
    }

    // MARK: The sheet of sounds (5.2.2)

    private func soundSheet(_ role: Sound) -> some View {
        ZStack(alignment: .bottom) {
            Color.black.opacity(0.55)
                .ignoresSafeArea()
                .onTapGesture { choosing = nil }
            SheetScaffold(title: app.text("role_sound", [CustomSoundScreen.roleName(app: app, role)])) {
                sounds(for: role)
            }
            .frame(maxHeight: 560)
        }
    }

    private func sounds(for role: Sound) -> some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 0) {
                Para(text: app.text("sounds_sheet_text_touch", []), color: AppPalette.dim, size: 14)
                if !app.s.prefs.mySounds.isEmpty {
                    GroupHeader(title: app.text("my_sounds", []))
                    ForEach(app.s.prefs.mySounds) { mine in
                        soundRow(id: "user." + mine.id, name: mine.name) {
                            choose("user." + mine.id, for: role)
                        }
                    }
                    manageRow
                }
                GroupHeader(title: app.text("group_metronome", []))
                ForEach(Sounds.sounds(in: .metronome)) { built in
                    soundRow(id: built.id, name: built.name) {
                        choose(built.id, for: role)
                    }
                }
                GroupHeader(title: app.text("group_drum_kit", []))
                ForEach(Sounds.sounds(in: .drums)) { built in
                    soundRow(id: built.id, name: built.name) {
                        choose(built.id, for: role)
                    }
                }
                Color.clear.frame(height: 12)
            }
        }
    }

    /// My sounds ends with a row that opens the My sounds screen.
    private var manageRow: some View {
        Button {
            choosing = nil
            app.push(.mySounds)
        } label: {
            HStack(spacing: 12) {
                Text(app.text("my_sounds_detail", []))
                    .text(16, color: AppPalette.primary)
                Spacer(minLength: 8)
                IconView(icon: Icons.chevronRight, size: 18, color: AppPalette.primary)
            }
            .padding(.horizontal, 20)
            .frame(minHeight: Size.target)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityLabel(app.text("my_sounds_detail", []))
    }

    private func soundRow(id: String, name: String, action: @escaping () -> Void) -> some View {
        let chosen = choosing.map { isChosen(id: id, for: $0) } ?? false
        return HStack(spacing: 12) {
            Text(name)
                .text(17, color: chosen ? AppPalette.primary : AppPalette.text)
                .lineLimit(1)
            Spacer(minLength: 8)
            if chosen {
                IconView(icon: Icons.check, size: 16, color: AppPalette.primary)
            }
        }
        .padding(.horizontal, 20)
        .frame(minHeight: Size.target)
        .contentShape(Rectangle())
        .gesture(TapGesture().onEnded { action() })
        .accessibilityElement(children: .combine)
        .accessibilityLabel(name)
        .accessibilityAddTraits(chosen ? [.isButton, .isSelected] : .isButton)
        .accessibilityAction(.default) { action() }
    }

    /// The sound a role plays now.
    private func isChosen(id: String, for role: Sound) -> Bool {
        Sounds.resolve(app.s.prefs, id: app.s.prefs.customRole(role).sound) == id
    }

    /// Choosing a sound sets the role's pitch to the sound's base and keeps its length
    /// (PREFERENCES *Custom sound*).
    private func choose(_ id: String, for role: Sound) {
        let base = Sounds.baseOf(app.s.prefs, id: id)
        let kept = app.s.prefs.customRole(role).lengthMs
        app.setPrefs { prefs in
            prefs.setCustomRole(RoleSound(sound: id, hz: base, lengthMs: kept), for: role)
            prefs.soundSet = "custom"
        }
        play(role)
    }

    /// The role's sound with what is on screen.
    private func play(_ role: Sound) {
        var spec = Sounds.customSpec(app.s.prefs)
        let current = app.s.prefs.customRole(role)
        let one = Sounds.playRole(app.s.prefs, current)
        switch role {
        case .accent: spec.accent = one
        case .beat: spec.beat = one
        case .subdivision: spec.subdivision = one
        }
        app.preview(spec, type: role.rawValue)
    }

    // MARK: Save as set (5.2.2.1)

    private var saveDialog: some View {
        SoundNameDialog(app: app,
                        title: app.text("save_as_set", []),
                        confirm: app.text("save", []),
                        start: "",
                        helper: app.text("save_set_helper", []),
                        taken: { name in
                            app.s.prefs.mySets.contains { Names.same($0.name, name) }
                        },
                        onSave: { name in
                            app.saveSet(name: name)
                            saving = false
                        },
                        onCancel: { saving = false })
    }

    /// The name of a role, as the catalog has it.
    fileprivate static func roleName(app: AppController, _ role: Sound) -> String {
        switch role {
        case .accent: return app.text("sound_accent", [])
        case .beat: return app.text("sound_beat", [])
        case .subdivision: return app.text("sound_subdivision", [])
        }
    }
}

// MARK: - One role of Custom sound

/// The sound a role plays, its pitch and its length (ADR-0027, ADR-0029, ADR-0030).
private struct CustomRoleBlock: View {
    @ObservedObject var app: AppController
    let role: Sound
    let onChoose: () -> Void

    /// The pitch being dragged; nil when the stored one is shown.
    @State private var draggingPitch: Double?
    /// The length being dragged; nil when the stored one is shown.
    @State private var draggingLength: Int?

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(roleName).text(18, 500)
            HStack(spacing: 12) {
                field
                play
            }
            pitchBlock
            lengthBlock
        }
        .padding(.horizontal, 20)
        .padding(.top, 12)
        .padding(.bottom, 20)
    }

    // MARK: What the role holds now

    private var stored: RoleSound { app.s.prefs.customRole(role) }
    /// The sound, resolved: one that names nothing plays as the role's default.
    private var sound: String { Sounds.resolve(app.s.prefs, id: stored.sound) }
    /// The pitch the sound was recorded at.
    private var base: Double { Sounds.baseOf(app.s.prefs, id: sound) }
    /// The pitches the sound can be played at.
    private var range: (low: Double, high: Double) { Sounds.playableRange(base) }
    private var pitch: Double {
        let wanted = draggingPitch ?? stored.hz
        return min(max(wanted, range.low), range.high)
    }
    private var length: Int { draggingLength ?? stored.lengthMs }
    /// How long the whole sound lasts, in ms.
    private var full: Int {
        if let mine = app.s.prefs.mySound(id: sound) { return mine.lengthMs }
        return SoundLengths.shared.length(of: sound) ?? 0
    }
    private var roleName: String { CustomSoundScreen.roleName(app: app, role) }
    private var colour: Color {
        switch role {
        case .accent: return app.s.prefs.accentColor.color
        case .beat: return app.s.prefs.beatColor.color
        case .subdivision: return app.s.prefs.subdivisionColor.color
        }
    }
    /// The name the sound is shown under.
    private var soundName: String {
        if let mine = app.s.prefs.mySound(id: sound) { return mine.name }
        return Sounds.builtIn(id: sound)?.name ?? ""
    }
    /// The group the sound is in.
    private var groupName: String {
        if app.s.prefs.mySound(id: sound) != nil { return app.text("my_sounds", []) }
        switch Sounds.builtIn(id: sound)?.group {
        case .metronome: return app.text("group_metronome", [])
        case .drums: return app.text("group_drum_kit", [])
        case nil: return app.text("custom", [])
        }
    }

    // MARK: The field of the sound, and the preview

    private var field: some View {
        Button(action: onChoose) {
            HStack(spacing: 10) {
                Rectangle()
                    .fill(colour)
                    .frame(width: 4, height: 22)
                Text(soundName)
                    .text(17)
                    .lineLimit(1)
                Spacer(minLength: 4)
                Text(groupName)
                    .text(13, color: AppPalette.text3)
                    .lineLimit(1)
                IconView(icon: Icons.chevronDown, size: 18, color: AppPalette.dim)
            }
            .padding(.horizontal, 12)
            .frame(height: 48)
            .overlay(RoundedRectangle(cornerRadius: 4).strokeBorder(AppPalette.outline, lineWidth: 1))
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityLabel(app.text("role_sound", [roleName]) + ", " + soundName)
    }

    /// The role's ▶: it plays the sound with the pitch and the length on screen (ADR-0029 item 6).
    private var play: some View {
        ControlButton(action: { preview() },
                      name: app.text("play_role", [lowerRoleName]),
                      help: app.text("help_row_label", [])) {
            IconView(icon: Icons.playSmall, size: 22, color: colour)
                .frame(width: 48, height: 48)
                .background(AppPalette.menu, in: Circle())
                .contentShape(Circle())
        }
        .accessibilityLabel(app.text("play_role", [lowerRoleName]))
    }

    private var lowerRoleName: String {
        switch role {
        case .accent: return app.text("sound_accent_lower", [])
        case .beat: return app.text("sound_beat_lower", [])
        case .subdivision: return app.text("sound_subdivision_lower", [])
        }
    }

    private func preview() {
        var spec = Sounds.customSpec(app.s.prefs)
        let one = Sounds.playRole(app.s.prefs,
                                  RoleSound(sound: sound, hz: pitch, lengthMs: length))
        switch role {
        case .accent: spec.accent = one
        case .beat: spec.beat = one
        case .subdivision: spec.subdivision = one
        }
        app.preview(spec, type: role.rawValue)
    }

    // MARK: The pitch

    private var pitchBlock: some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack {
                Text(app.text("pitch", [])).text(15)
                Spacer(minLength: 8)
                Text(pitchText).text(15, color: AppPalette.primary)
            }
            SoundSlider(colour: colour,
                        position: pitchPosition,
                        notch: basePosition,
                        catchesNotch: true,
                        onNotch: onBase,
                        step: 1.0 / Double(Sounds.scaleCents),
                        label: app.text("pitch_of", [roleName]),
                        value: pitchText,
                        onMove: { position in
                            draggingPitch = hz(at: position)
                        },
                        onDone: { position in
                            let value = hz(at: position)
                            draggingPitch = nil
                            commit(pitch: value, length: length)
                        },
                        onCatch: { app.platform.vibrateTick() })
            HStack {
                Text(Sounds.pitchText(Sounds.scaleMinHz)).text(12, color: AppPalette.dim)
                Spacer(minLength: 8)
                Text(Sounds.pitchText(Sounds.scaleMaxHz)).text(12, color: AppPalette.dim)
            }
            Text(app.text("pitch_recorded", [Sounds.pitchText(base)])).text(13, color: AppPalette.dim)
            Text(app.text("playable_range", [Sounds.pitchText(range.low), Sounds.pitchText(range.high)]))
                .text(13, color: AppPalette.dim)
                .fixedSize(horizontal: false, vertical: true)
        }
    }

    /// The pitch on screen: the nearest note, and "as recorded" when it is the base.
    private var pitchText: String {
        let text = Sounds.pitchText(pitch)
        return onBase ? text + " · " + app.text("as_recorded", []) : text
    }

    private var onBase: Bool { abs(pitch - base) < 0.01 }
    private var basePosition: Double { Double(Sounds.scaleCents(base)) / Double(Sounds.scaleCents) }
    private var pitchPosition: Double { Double(Sounds.scaleCents(pitch)) / Double(Sounds.scaleCents) }

    /// The pitch a place on the track means, kept within the playable range.
    private func hz(at position: Double) -> Double {
        // On the notch the sound plays as recorded: the base exactly.
        if abs(position - basePosition) < 0.0005 { return base }
        let value = Sounds.scaleHz(min(max(position, 0), 1) * Double(Sounds.scaleCents))
        return min(max(value, range.low), range.high)
    }

    // MARK: The length

    private var lengthBlock: some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack {
                Text(app.text("length_of", [roleName])).text(15)
                Spacer(minLength: 8)
                Text(lengthText).text(15, color: AppPalette.primary)
            }
            SoundSlider(colour: colour,
                        position: lengthPosition,
                        notch: nil,
                        catchesNotch: false,
                        onNotch: false,
                        step: 1.0 / Double(max(full, 6)),
                        label: app.text("length_of", [roleName]),
                        value: lengthText,
                        onMove: { position in
                            draggingLength = ms(at: position)
                        },
                        onDone: { position in
                            let value = ms(at: position)
                            draggingLength = nil
                            commit(pitch: pitch, length: value)
                        })
            HStack {
                Text("5 ms").text(12, color: AppPalette.dim)
                Spacer(minLength: 8)
                Text(app.text("length_uncut", [full])).text(12, color: AppPalette.dim)
            }
        }
    }

    /// The length on screen: the whole sound at the right end (ADR-0029 item 2).
    private var lengthText: String {
        if full > 0, length <= 0 || length >= full {
            return app.text("length_uncut", [full])
        }
        return length.description + " ms"
    }

    private var lengthPosition: Double {
        guard full > 5 else { return 1 }
        if length <= 0 { return 1 }
        return Double(min(max(length, 5), full) - 5) / Double(full - 5)
    }

    /// The length a place on the track means; the right end is the whole sound.
    private func ms(at position: Double) -> Int {
        guard full > 5 else { return 0 }
        let value = 5 + min(max(position, 0), 1) * Double(full - 5)
        let rounded = Int(value.rounded())
        return rounded >= full ? 0 : max(5, rounded)
    }

    // MARK: What a change does

    /// A change is heard at the next start, and selects Custom (ADR-0027 item 5).
    private func commit(pitch newPitch: Double, length newLength: Int) {
        app.setPrefs { prefs in
            prefs.setCustomRole(RoleSound(sound: sound, hz: newPitch, lengthMs: newLength), for: role)
            prefs.soundSet = "custom"
        }
    }
}

// MARK: - My sounds (5.2.13)

/// The user's own sounds: Ogg Vorbis files they added (ADR-0027, SN-9).
struct MySoundsScreen: View {
    @ObservedObject var app: AppController
    /// The file that was refused, and why.
    @State private var refusal: MySoundError?
    /// The sound whose recorded pitch is being set.
    @State private var pitchOf: String?
    /// The file picker is open.
    @State private var importing = false

    init(app: AppController) { self.app = app }

    var body: some View {
        ScreenScaffold(title: app.text("my_sounds", []), back: { app.back() }) {
            ZStack(alignment: .bottomTrailing) {
                list
                addButton
            }
        }
        .overlay {
            if let pitchOf {
                pitchDialog(pitchOf)
            }
        }
        .fileImporter(isPresented: $importing, allowedContentTypes: MySoundsScreen.oggTypes) { result in
            switch result {
            case .success(let url): read(url)
            case .failure: break
            }
        }
    }

    // MARK: The list

    private var list: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 0) {
                Para(text: app.text("my_sounds_text", []), color: AppPalette.dim, size: 14)
                Para(text: app.text("my_sounds_limits", []), color: AppPalette.dim, size: 14)
                if let refusal {
                    errorBlock(refusal)
                }
                if app.s.prefs.mySounds.isEmpty {
                    emptyState
                } else {
                    ForEach(app.s.prefs.mySounds) { sound in
                        row(sound)
                    }
                }
                Color.clear.frame(height: 96)
            }
        }
    }

    /// A sound: its name, its length and the pitch it was recorded at, and what it offers.
    private func row(_ sound: MySound) -> some View {
        HStack(spacing: 4) {
            VStack(alignment: .leading, spacing: 2) {
                Text(sound.name)
                    .text(18)
                    .lineLimit(1)
                Text(sound.lengthMs.description + " ms · "
                     + app.text("pitch_recorded", [Sounds.pitchText(sound.baseHz)]))
                    .text(14, color: AppPalette.dim)
                    .lineLimit(1)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            playButton(sound)
            pitchButton(sound)
            deleteButton(sound)
        }
        .padding(.leading, 20)
        .padding(.trailing, 8)
        .frame(minHeight: 64)
    }

    /// The ▶: the sound as recorded (ADR-0023).
    private func playButton(_ sound: MySound) -> some View {
        ControlButton(action: {
            let role = PlayRole(sound: "user." + sound.id, hz: sound.baseHz, lengthMs: 0, baseHz: sound.baseHz)
            app.preview(SoundSpec(accent: role, beat: role, subdivision: role), type: Sound.beat.rawValue)
        },
        name: app.text("play_name", [sound.name]),
        help: app.text("help_row_label", [])) {
            IconView(icon: Icons.playSmall, size: 22, color: AppPalette.primary)
                .frame(width: 48, height: 48)
                .background(AppPalette.menu, in: Circle())
                .contentShape(Circle())
        }
        .accessibilityLabel(app.text("play_name", [sound.name]))
    }

    /// The button that opens the Recorded pitch sheet.
    private func pitchButton(_ sound: MySound) -> some View {
        Button {
            pitchOf = sound.id
        } label: {
            IconView(icon: Icons.sliders, size: 22, color: AppPalette.dim)
                .frame(width: 48, height: 48)
                .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityLabel(app.text("set_pitch_name", [sound.name]))
    }

    /// The delete button: the sound goes at once, with Undo in a snackbar (ADR-0027 item 8).
    private func deleteButton(_ sound: MySound) -> some View {
        Button {
            remove(sound)
        } label: {
            IconView(icon: Icons.trash, size: 22, color: AppPalette.dim)
                .frame(width: 48, height: 48)
                .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityLabel(app.text("delete_name", [sound.name]))
    }

    // MARK: The empty state (5.2.13 #empty)

    private var emptyState: some View {
        EmptyStateView(icon: Icons.soundsEmpty, heading: app.text("no_sounds", []),
                       text: app.text("no_sounds_text_touch", []))
            .frame(maxWidth: .infinity)
    }

    // MARK: A file that was refused (5.2.13 #error)

    private func errorBlock(_ failure: MySoundError) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(failure.name)
                .text(15, 500, color: AppPalette.error)
            Text(failure.reason)
                .text(14, color: AppPalette.error)
                .fixedSize(horizontal: false, vertical: true)
            Text(app.text("nothing_added", []))
                .text(14, color: AppPalette.dim)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(.horizontal, 20)
        .padding(.bottom, 12)
        .accessibilityElement(children: .combine)
    }

    // MARK: The + button (0.5.5)

    private var addButton: some View {
        Button {
            importing = true
        } label: {
            IconView(icon: Icons.add, size: 28, color: AppPalette.inkDeep)
                .frame(width: 56, height: 56)
                .background(AppPalette.primary, in: RoundedRectangle(cornerRadius: 16, style: .continuous))
        }
        .buttonStyle(PressStyle())
        .accessibilityLabel(app.text("add_sound", []))
        .padding(16)
    }

    // MARK: Adding a sound

    /// The files the picker offers: Ogg Vorbis, and the audio it is filed as.
    private static let oggTypes: [UTType] = {
        if let ogg = UTType(filenameExtension: "ogg") { return [ogg, .audio] }
        return [.audio]
    }()

    /// The file is read, checked and stored; nothing is added when it is refused (ADR-0027 item 7).
    private func read(_ url: URL) {
        let name = url.deletingPathExtension().lastPathComponent
        let scoped = url.startAccessingSecurityScopedResource()
        defer { if scoped { url.stopAccessingSecurityScopedResource() } }
        do {
            let handle = try FileHandle(forReadingFrom: url)
            // The file is capped before it is read, so a big one costs nothing.
            let data = try handle.read(upToCount: MySounds.maxBytes + 1) ?? Data()
            try? handle.close()
            guard data.count <= MySounds.maxBytes else {
                refusal = MySoundError(name: name, reason: app.text("sound_too_big", []))
                return
            }
            let sound = try MySounds.add(data: data, name: unique(name))
            refusal = nil
            app.addMySound(sound)
        } catch let refused as SoundError {
            refusal = MySoundError(name: name, reason: reason(refused))
        } catch {
            refusal = MySoundError(name: name, reason: app.text("sound_not_ogg", []))
        }
    }

    /// The name of a sound: the file's, with a number when it is taken (ADR-0027 item 7).
    private func unique(_ name: String) -> String {
        let taken = app.s.prefs.mySounds.map { $0.name }
        return Names.free(name, taken: taken, fallback: name)
    }

    private func reason(_ failure: SoundError) -> String {
        switch failure {
        case .tooBig: return app.text("sound_too_big", [])
        case .notOgg: return app.text("sound_not_ogg", [])
        case .tooLong: return app.text("sound_too_long", [])
        }
    }

    /// Deleting takes the sound out of the list at once; the file goes when Undo is not taken.
    private func remove(_ sound: MySound) {
        app.deleteMySound(id: sound.id)
        Task {
            try? await Task.sleep(nanoseconds: 7_000_000_000)
            guard !app.s.prefs.mySounds.contains(where: { $0.id == sound.id }) else { return }
            MySounds.remove(id: sound.id)
        }
    }

    // MARK: The Recorded pitch sheet

    private func pitchDialog(_ id: String) -> some View {
        RecordedPitchDialog(app: app,
                            start: app.s.prefs.mySounds.first { $0.id == id }?.baseHz ?? Metronomy.c4Hz,
                            onSave: { hz in
                                app.setMySoundBase(id: id, hz: hz)
                                pitchOf = nil
                            },
                            onCancel: { pitchOf = nil })
    }
}

// MARK: - The pieces the screens share

/// A dialog that asks for a name, unique where `taken` says (5.2.1.1, 5.2.2.1).
private struct SoundNameDialog: View {
    @ObservedObject var app: AppController
    let title: String
    let confirm: String
    let start: String
    var helper: String? = nil
    let taken: (String) -> Bool
    let onSave: (String) -> Void
    let onCancel: () -> Void

    @State private var name = ""
    @State private var started = false

    var body: some View {
        AppDialog(title: title,
                  buttons: [(app.text("cancel", []), onCancel)] + (problem == nil ? [(confirm, { save() })] : []),
                  onScrim: onCancel) {
            VStack(alignment: .leading, spacing: 8) {
                NameField(text: $name, label: app.text("name", []),
                          error: name.trimmingCharacters(in: .whitespaces).isEmpty ? nil : problem,
                          autoFocus: true, onSubmit: save)
                if let helper {
                    Text(helper)
                        .text(13, color: AppPalette.dim)
                        .fixedSize(horizontal: false, vertical: true)
                        .padding(.leading, 4)
                }
            }
        }
        .onAppear {
            guard !started else { return }
            started = true
            name = start
        }
    }

    /// An empty or taken name cannot be kept: the field says why (ADR-0034).
    private var problem: String? {
        let trimmed = name.trimmingCharacters(in: .whitespacesAndNewlines)
        if trimmed.isEmpty { return app.text("name_empty", []) }
        if taken(trimmed) { return app.text("name_taken_set", []) }
        return nil
    }

    private func save() {
        guard problem == nil else { return }
        onSave(name.trimmingCharacters(in: .whitespacesAndNewlines))
    }
}

/// A slider with a track, a filled part and a knob, in the sound's colour (0.0.15).
private struct SoundSlider: View {
    let colour: Color
    /// Where the knob is, 0 to 1.
    let position: Double
    /// The mark on the track, 0 to 1; nil when there is none.
    var notch: Double? = nil
    /// Whether the notch catches the knob while it is dragged (ADR-0066).
    var catchesNotch: Bool = false
    /// Whether the knob sits on the notch.
    var onNotch: Bool = false
    /// What one step of the adjustable action is.
    let step: Double
    let label: String
    let value: String
    let onMove: (Double) -> Void
    let onDone: (Double) -> Void
    var onCatch: () -> Void = {}

    @State private var caught = false

    var body: some View {
        GeometryReader { geo in
            let width = geo.size.width
            let height = geo.size.height
            let knob = CGFloat(min(max(position, 0), 1)) * width
            let mark = notch.map { CGFloat(min(max($0, 0), 1)) * width }
            ZStack {
                Capsule()
                    .fill(AppPalette.outline)
                    .frame(width: width, height: 4)
                    .position(x: width / 2, y: height / 2)
                Rectangle()
                    .fill(colour)
                    .frame(width: max(0, knob), height: 4)
                    .position(x: knob / 2, y: height / 2)
                if let mark {
                    Rectangle()
                        .fill(onNotch ? colour : AppPalette.dim)
                        .frame(width: 2, height: 16)
                        .position(x: mark, y: height / 2)
                }
                Circle()
                    .fill(colour)
                    .frame(width: 18, height: 18)
                    .overlay {
                        if onNotch {
                            Circle().fill(colour.opacity(0.35)).frame(width: 34, height: 34)
                        }
                    }
                    .position(x: knob, y: height / 2)
            }
            .contentShape(Rectangle())
            .gesture(
                DragGesture(minimumDistance: 0)
                    .onChanged { drag in onMove(place(drag.location.x, width)) }
                    .onEnded { drag in
                        let here = place(drag.location.x, width)
                        onMove(here)
                        onDone(here)
                    }
            )
        }
        .frame(height: Size.target)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(label)
        .accessibilityValue(value)
        .accessibilityAdjustableAction { direction in
            let here: Double
            switch direction {
            case .increment: here = min(1, position + step)
            case .decrement: here = max(0, position - step)
            @unknown default: here = position
            }
            onMove(here)
            onDone(here)
        }
    }

    /// The place on the track a touch is at; the notch catches the knob near it.
    private func place(_ x: CGFloat, _ width: CGFloat) -> Double {
        guard width > 0 else { return 0 }
        let raw = Double(x / width)
        guard catchesNotch, let notch else { return min(max(raw, 0), 1) }
        let mark = CGFloat(notch) * width
        // A finger is 6 pt wide: the knob sits on the base while it is near it.
        if abs(x - mark) <= 6 {
            if !caught {
                caught = true
                onCatch()
            }
            return notch
        }
        caught = false
        return min(max(raw, 0), 1)
    }
}

/// The Recorded pitch sheet: the pitch the sound really has, from 20 Hz to 8 kHz.
private struct RecordedPitchDialog: View {
    @ObservedObject var app: AppController
    let start: Double
    let onSave: (Double) -> Void
    let onCancel: () -> Void

    @State private var place = 0.5

    var body: some View {
        AppDialog(title: app.text("recorded_pitch", []),
                  buttons: [(app.text("cancel", []), onCancel), (app.text("save", []), { onSave((hz * 100).rounded() / 100) })],
                  onScrim: onCancel) {
            VStack(alignment: .leading, spacing: 0) {
                Text(Sounds.pitchText(hz))
                    .text(32, color: AppPalette.primary)
                AppSlider(value: $place, range: 0 ... 1, label: app.text("recorded_pitch", []),
                          valueText: Sounds.pitchText(hz))
                Text(app.text("recorded_pitch_text", []))
                    .text(14, color: AppPalette.dim)
                    .fixedSize(horizontal: false, vertical: true)
            }
        }
        .onAppear { place = Self.place(of: start) }
    }

    /// The pitch on a log scale, from 20 Hz to 8 kHz.
    private var hz: Double {
        let low = log(20.0)
        let high = log(8000.0)
        return exp(low + place * (high - low))
    }

    private static func place(of hz: Double) -> Double {
        let low = log(20.0)
        let high = log(8000.0)
        return min(max((log(min(max(hz, 20.0), 8000.0)) - low) / (high - low), 0), 1)
    }
}

/// How long each sound lasts, probed once and kept (ADR-0029 item 5).
private final class SoundLengths {
    static let shared = SoundLengths()

    private let bank = SoundBank()
    private var lengths: [String: Int] = [:]

    /// The length of a sound in ms, or nil when it cannot be read.
    func length(of id: String) -> Int? {
        if let known = lengths[id] { return known }
        guard let data = bank.data(for: id), let probe = try? SoundBank.probe(data) else { return nil }
        lengths[id] = probe.lengthMs
        return probe.lengthMs
    }
}

/// A file that was refused, and why.
private struct MySoundError {
    let name: String
    let reason: String
}
