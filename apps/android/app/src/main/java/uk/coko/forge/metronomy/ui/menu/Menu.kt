package uk.coko.forge.metronomy.ui.menu

import android.content.Intent
import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import uk.coko.forge.metronomy.R
import uk.coko.forge.metronomy.app.AppController
import uk.coko.forge.metronomy.app.MenuTab as MTab
import uk.coko.forge.metronomy.app.S
import uk.coko.forge.metronomy.app.Screen
import uk.coko.forge.metronomy.ui.C
import uk.coko.forge.metronomy.ui.GroupHeader
import uk.coko.forge.metronomy.ui.Icons
import uk.coko.forge.metronomy.ui.PrefRow
import uk.coko.forge.metronomy.ui.ScreenHeader
import uk.coko.forge.metronomy.ui.library.TopTabs
import uk.coko.forge.metronomy.ui.rubik

const val DONATE_URL = "https://forge.coko.uk/donate"
const val SOURCE_URL = "https://github.com/maagenta/metronomy"
const val CONTACT = "contact@forge.coko.uk"

/** Opens a link in the browser: the app itself makes no network requests (NF-8). */
fun open(context: android.content.Context, uri: String) {
    try {
        context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(uri)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    } catch (_: Exception) {
    }
}

/** A paragraph of a screen. */
@Composable
fun Para(text: String, color: androidx.compose.ui.graphics.Color = C.text3, size: Int = 15, modifier: Modifier = Modifier) {
    Text(text, style = rubik(size, color = color).copy(lineHeight = (size * 1.45).sp), modifier = modifier.padding(horizontal = 20.dp, vertical = 6.dp))
}

/** Menu: General and Preferences, as two tabs at the top (UI-SPEC §2.2). */
@Composable
fun MenuTab(app: AppController, s: S) {
    Column(Modifier.fillMaxSize()) {
        TopTabs(listOf(stringResource(R.string.general), stringResource(R.string.preferences)), if (s.ui.menuTab == MTab.General) 0 else 1) {
            app.setMenuTab(if (it == 0) MTab.General else MTab.Preferences)
        }
        if (s.ui.menuTab == MTab.General) General(app, s) else Preferences(app, s)
    }
}

/** 5.1 General: Import and Export under Data; Help, Keyboard shortcuts, About and Donate under App. */
@Composable
private fun General(app: AppController, s: S) {
    val context = LocalContext.current
    val pick = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if (uri != null) app.importUri(uri)
    }
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState())) {
        GroupHeader(stringResource(R.string.data))
        PrefRow(stringResource(R.string.import_label), stringResource(R.string.import_detail), icon = Icons.import, chevron = true) {
            pick.launch(arrayOf("*/*"))
        }
        s.ui.importError?.let { e ->
            // An import that failed, inline under its row (UI-SPEC §10).
            Column(Modifier.padding(start = 54.dp, end = 20.dp, bottom = 8.dp)) {
                Text(e.fileName, style = rubik(15, FontWeight.Medium, C.error))
                Text(e.reason, style = rubik(14, color = C.error))
                Text(stringResource(R.string.nothing_imported), style = rubik(14, color = C.text2))
            }
        }
        PrefRow(stringResource(R.string.export), stringResource(R.string.export_detail), icon = Icons.export, chevron = true) { app.push(Screen.Export) }
        GroupHeader(stringResource(R.string.app))
        PrefRow(stringResource(R.string.help), stringResource(R.string.help_detail), icon = Icons.help, chevron = true) { app.push(Screen.Help) }
        PrefRow(stringResource(R.string.keyboard_shortcuts), stringResource(R.string.keyboard_shortcuts_detail_phone), icon = Icons.keyboard, chevron = true) { app.push(Screen.Shortcuts) }
        PrefRow(stringResource(R.string.about), stringResource(R.string.about_detail), icon = Icons.about, chevron = true) { app.push(Screen.About) }
        PrefRow(stringResource(R.string.donate), stringResource(R.string.donate_detail), icon = Icons.donate, external = true) { open(context, DONATE_URL) }
        Spacer(Modifier.height(24.dp))
    }
}

/** A screen of Menu, opened on top with ← Back (UI-SPEC §2.2). */
@Composable
fun MenuScreen(app: AppController, s: S, screen: Screen) {
    when (screen) {
        Screen.Export -> ExportScreen(app, s)
        Screen.Help -> Frame(app, stringResource(R.string.help)) { HelpScreen(app) }
        Screen.About -> Frame(app, stringResource(R.string.about)) { AboutScreen(app) }
        Screen.Licences -> Frame(app, stringResource(R.string.open_source_licences)) { LicencesScreen() }
        Screen.Shortcuts -> Frame(app, stringResource(R.string.keyboard_shortcuts)) { ShortcutsScreen(app, s) }
        Screen.SoundSet -> Frame(app, stringResource(R.string.sound_set)) { SoundSetScreen(app, s) }
        Screen.CustomSound -> CustomSoundScreen(app, s)
        Screen.MySounds -> MySoundsScreen(app, s)
        Screen.Latency -> Frame(app, stringResource(R.string.audio_latency)) { LatencyScreen(app, s) }
        Screen.Colours -> Frame(app, stringResource(R.string.sound_colours)) { ColoursScreen(app, s) }
        Screen.Percentages -> Frame(app, stringResource(R.string.tempo_percentages)) { PercentagesScreen(app, s) }
        Screen.Keys -> Frame(app, stringResource(R.string.keyboard_and_pedals)) { KeysScreen(app, s) }
        Screen.Midi -> Frame(app, stringResource(R.string.midi)) { MidiScreen(app, s) }
        else -> Unit
    }
}

@Composable
fun Frame(app: AppController, title: String, scroll: Boolean = true, action: (@Composable androidx.compose.foundation.layout.RowScope.() -> Unit)? = null, content: @Composable () -> Unit) {
    Column(Modifier.fillMaxSize()) {
        ScreenHeader(title, stringResource(R.string.back), { app.back() }, action)
        Box(Modifier.weight(1f).fillMaxWidth()) {
            Column(Modifier.fillMaxSize().then(if (scroll) Modifier.verticalScroll(rememberScrollState()) else Modifier)) {
                content()
                Spacer(Modifier.height(24.dp))
            }
        }
    }
}

// ---- Help, About, licences, shortcuts (UI-SPEC §11) ----

@Composable
private fun HelpScreen(app: AppController) {
    GroupHeader(stringResource(R.string.time_signatures))
    Para(stringResource(R.string.help_three_numbers))
    val rows = listOf(
        listOf("4/4, ♩ = 80", "in 4", "80", "4", "1"), listOf("4/4, ♩ = 80", "in 4, quavers", "80", "4", "2"),
        listOf("3/4, ♩ = 120", "in 3", "120", "3", "1"), listOf("6/8, ♪ = 80", "in 6", "80", "6", "1"),
        listOf("6/8, ♩. = 80", "in 2", "80", "2", "3"), listOf("12/8, ♩. = 60", "in 4", "60", "4", "3"),
        listOf("2/2, ♩ = 100", "in 2", "50", "2", "2"), listOf("7/8 as 2+2+3, ♪ = 160", "accents on 1, 3, 5", "160", "7", "1"),
    )
    Row(Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 8.dp)) {
        Text(stringResource(R.string.written), style = rubik(12, FontWeight.Medium, C.text2), modifier = Modifier.weight(2.2f))
        for (h in listOf("BPM", stringResource(R.string.beats_per_bar_label), stringResource(R.string.clicks_per_beat_label))) {
            Text(h, style = rubik(12, FontWeight.Medium, C.text2), modifier = Modifier.weight(1f))
        }
    }
    for (r in rows) {
        Row(Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 6.dp), verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(2.2f)) {
                Text(r[0], style = rubik(15))
                Text(r[1], style = rubik(13, color = C.text2))
            }
            for (i in 2..4) Text(r[i], style = rubik(15, color = C.blue), modifier = Modifier.weight(1f))
        }
    }
    Para(stringResource(R.string.help_beats_alone), C.text2, 14)
    GroupHeader(stringResource(R.string.tips))
    Para(stringResource(R.string.help_tip_touch))
    GroupHeader(stringResource(R.string.more))
    PrefRow(stringResource(R.string.show_introduction), stringResource(R.string.show_introduction_detail), icon = Icons.help, chevron = true) {
        app.back()
        app.updateUi { it.copy(onboarding = 0) }
    }
}

@Composable
private fun AboutScreen(app: AppController) {
    val context = LocalContext.current
    Column(Modifier.fillMaxWidth().padding(horizontal = 32.dp, vertical = 16.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        androidx.compose.foundation.Image(
            androidx.compose.ui.res.painterResource(R.drawable.logo), null, Modifier.height(110.dp),
        )
        Text("Metronomy", style = uk.coko.forge.metronomy.ui.lobster(32, C.text), modifier = Modifier.padding(top = 12.dp))
        Text(stringResource(R.string.version, uk.coko.forge.metronomy.BuildConfig.VERSION_NAME), style = rubik(15, color = C.text2))
        Text(stringResource(R.string.about_text_phone), style = rubik(15, color = C.text3).copy(lineHeight = 22.sp), modifier = Modifier.padding(top = 16.dp))
    }
    var privacy by remember { mutableStateOf(false) }
    PrefRow(stringResource(R.string.send_feedback), stringResource(R.string.send_feedback_detail), icon = Icons.feedback, external = true) { open(context, "mailto:$CONTACT") }
    PrefRow(stringResource(R.string.privacy_policy), stringResource(R.string.privacy_policy_detail), icon = Icons.privacy, chevron = true) { privacy = !privacy }
    if (privacy) Para(stringResource(R.string.privacy_text_phone))
    PrefRow(stringResource(R.string.source_code), stringResource(R.string.source_code_detail), icon = Icons.code, external = true) { open(context, SOURCE_URL) }
    PrefRow(stringResource(R.string.open_source_licences), stringResource(R.string.open_source_licences_detail), icon = Icons.licences, chevron = true) { app.push(Screen.Licences) }
}

@Composable
private fun LicencesScreen() {
    Para(stringResource(R.string.licences_text))
    val items = listOf(
        Triple("tickwave", "Apache License 2.0", "Metronomy"),
        Triple("Oboe", "Apache License 2.0", "The Android Open Source Project"),
        Triple("AndroidX, Jetpack Compose, Room, DataStore", "Apache License 2.0", "The Android Open Source Project"),
        Triple("Kotlin, kotlinx.coroutines, kotlinx.serialization", "Apache License 2.0", "JetBrains s.r.o."),
        Triple("Signalsmith Stretch", "MIT", "Copyright Geraint Luff / Signalsmith Audio"),
        Triple("stb_vorbis", "Public domain or MIT", "Sean Barrett"),
        Triple(stringResource(R.string.drum_kit_sounds), "MIT", "Fluid (R3) SoundFont, Copyright (c) 2000-2002, 2008 Frank Wen"),
        Triple("Rubik, Lobster", "SIL Open Font License 1.1", "The Rubik and Lobster Project Authors"),
    )
    for ((name, licence, holder) in items) {
        Column(Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 12.dp)) {
            Text(name, style = rubik(17))
            Text("$licence · $holder", style = rubik(14, color = C.text2), modifier = Modifier.padding(top = 4.dp))
        }
    }
}

@Composable
private fun ShortcutsScreen(app: AppController, s: S) {
    val on = s.prefs.bluetoothPedalControls
    if (!on) Para(stringResource(R.string.keys_off_note), C.text2, 14)
    for (action in uk.coko.forge.metronomy.model.Action.entries) {
        val keys = s.prefs.keyMapping[action].orEmpty()
        if (keys.isEmpty()) continue
        Row(Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 10.dp)) {
            Text(actionName(action), style = rubik(17), modifier = Modifier.weight(1f))
            Text(keys.joinToString(" " + stringResource(R.string.or) + " ") { uk.coko.forge.metronomy.input.Keys.name(it) }, style = rubik(15, color = C.blue))
        }
    }
    Row(Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 10.dp)) {
        Text(stringResource(R.string.press_focused), style = rubik(17), modifier = Modifier.weight(1f))
        Text("Enter", style = rubik(15, color = C.blue))
    }
}

@Composable
fun actionName(a: uk.coko.forge.metronomy.model.Action): String = stringResource(
    when (a) {
        uk.coko.forge.metronomy.model.Action.PLAY_STOP -> R.string.action_play_stop
        uk.coko.forge.metronomy.model.Action.PREVIOUS_ITEM -> R.string.action_previous_item
        uk.coko.forge.metronomy.model.Action.NEXT_ITEM -> R.string.action_next_item
        uk.coko.forge.metronomy.model.Action.TEMPO_DOWN_5 -> R.string.action_tempo_down_5
        uk.coko.forge.metronomy.model.Action.TEMPO_DOWN_1 -> R.string.action_tempo_down_1
        uk.coko.forge.metronomy.model.Action.TEMPO_UP_1 -> R.string.action_tempo_up_1
        uk.coko.forge.metronomy.model.Action.TEMPO_UP_5 -> R.string.action_tempo_up_5
        uk.coko.forge.metronomy.model.Action.TAP_TEMPO -> R.string.action_tap_tempo
        uk.coko.forge.metronomy.model.Action.MUTE -> R.string.action_mute
    },
)

@Composable
fun nItems(n: Int) = pluralStringResource(R.plurals.n_items, n, n)
