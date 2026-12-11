package uk.coko.forge.metronomy.app

import uk.coko.forge.metronomy.data.Library
import uk.coko.forge.metronomy.model.CurrentState
import uk.coko.forge.metronomy.model.Prefs

// One source of truth for the app (UI-SPEC §8, State): the preferences, the current state, the
// library and what is open. Screens read it and call the controller's actions. What moves with the
// sound (lights, counters) is not here but in the visual render (Visual.kt).

enum class Tab { Metronome, Pattern, Library, Menu }
enum class Transport { Idle, Playing, Paused, Waiting }
enum class LibraryTab { Presets, Setlists }
enum class MenuTab { General, Preferences }

/** A screen that opens on top, with ← Back and no bottom bar (UI-SPEC §2.2). */
sealed interface Screen {
    data class PresetEditor(val presetId: String?, val fromSetlist: Boolean = false) : Screen
    data class SetlistEditor(val setlistId: String?) : Screen
    data class Live(val setlistId: String) : Screen
    data object RhythmEditor : Screen // over the preset editor (4.3.1.1)
    data object Export : Screen
    data object Help : Screen
    data object About : Screen
    data object Licences : Screen
    data object Shortcuts : Screen
    data object SoundSet : Screen
    data object CustomSound : Screen
    data object MySounds : Screen
    data object Latency : Screen
    data object Colours : Screen
    data object Percentages : Screen
    data object Keys : Screen
    data object Midi : Screen
}

/** A modal bottom sheet (UI-SPEC §4.2), over whatever is shown. */
sealed interface Sheet {
    data object Trainer : Sheet
    data object Timer : Sheet
    data object Volume : Sheet
    data object Polyrhythm : Sheet
    data object BpmEntry : Sheet
    data object Save : Sheet
    data object LiveSetlist : Sheet
    /** The rationale for the notifications permission, at the first Play (UI-SPEC §7). */
    data object NotificationRationale : Sheet
    data class Chooser(val selected: List<String>) : Sheet
}

data class Snack(
    val id: Long,
    val message: String,
    val name: String? = null,
    val action: String? = null,
    val onAction: (() -> Unit)? = null,
)

/** Live mode over a setlist (UI-SPEC §6, §3.1). */
data class LiveState(
    val setlistId: String,
    val index: Int = 0, // the cursor: the item highlighted
    val queued: Int? = null, // a jump made while playing, waiting for the bar
    val waitLeft: Int = 0, // seconds left of the pause between items, in WAITING
    val setlistSeconds: Long = 0, // the setlist time kept across runs and stops
)

/** A dialog over the screen. */
sealed interface Dialog {
    data class DeleteInSetlists(val presetIds: List<String>, val setlistNames: List<String>) : Dialog
    data class ImportDuplicates(val name: String, val bytes: ByteArray, val presets: Int, val setlists: Int) : Dialog
    data class ImportResult(val presets: Int, val setlists: Int, val adjusted: Int, val renamed: Int, val newer: Boolean) : Dialog
    data object Importing : Dialog
    data object FlashWarning : Dialog
}

/** An import that failed, shown under the Import row (UI-SPEC §10). */
data class ImportError(val fileName: String, val reason: String)

data class Ui(
    val tab: Tab = Tab.Metronome,
    val libraryTab: LibraryTab = LibraryTab.Presets,
    val menuTab: MenuTab = MenuTab.General,
    val stack: List<Screen> = emptyList(),
    val sheet: Sheet? = null,
    /** The rhythm editor (2.1), a state of the Pattern tab. */
    val editor: Boolean = false,
    val collapsed: Boolean = false,
    val fullScreen: Boolean = false,
    val live: LiveState? = null,
    val onboarding: Int? = null,
    val snack: Snack? = null,
    val dialog: Dialog? = null,
    val importError: ImportError? = null,
    val librarySearch: String = "",
)

data class S(
    val ready: Boolean = false,
    val prefs: Prefs = Prefs(),
    val state: CurrentState = CurrentState(),
    val library: Library = Library(),
    val ui: Ui = Ui(),
    val transport: Transport = Transport.Idle,
    val soundReady: Boolean = false,
    /** The output could not open: the screen says so (UI-SPEC §8, Errors). */
    val audioError: Boolean = false,
) {
    val screen: Screen? get() = ui.stack.lastOrNull()
}
