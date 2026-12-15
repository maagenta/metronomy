package uk.coko.forge.metronomy.ui.menu

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog as ComposeDialog
import uk.coko.forge.metronomy.R
import uk.coko.forge.metronomy.app.AppController
import uk.coko.forge.metronomy.app.Dialog
import uk.coko.forge.metronomy.app.LibraryTab
import uk.coko.forge.metronomy.app.S
import uk.coko.forge.metronomy.app.Tab
import uk.coko.forge.metronomy.model.Mode
import uk.coko.forge.metronomy.model.parsePattern
import uk.coko.forge.metronomy.model.polyrhythm
import uk.coko.forge.metronomy.model.standardPattern
import uk.coko.forge.metronomy.model.BeatState
import uk.coko.forge.metronomy.ui.C
import uk.coko.forge.metronomy.ui.FilledButton
import uk.coko.forge.metronomy.ui.Segmented
import uk.coko.forge.metronomy.ui.TextButton
import uk.coko.forge.metronomy.ui.lobster
import uk.coko.forge.metronomy.ui.main.BeatLights
import uk.coko.forge.metronomy.ui.main.MiniGrid
import uk.coko.forge.metronomy.ui.rubik

/** The dialogs over the app: delete in setlists (4.1.4), the import's (5.1.2 to 5.1.4), the flash
 *  warning (5.2.11), and the output that could not start (UI-SPEC §8, Errors). */
@Composable
fun Dialogs(app: AppController, s: S) {
    val close = { app.updateUi { it.copy(dialog = null) } }
    when (val d = s.ui.dialog) {
        is Dialog.DeleteInSetlists -> {
            val one = d.presetIds.size == 1
            val name = s.library.presets.firstOrNull { it.id == d.presetIds.first() }?.name.orEmpty()
            AlertDialog(
                onDismissRequest = close, containerColor = C.surface2,
                title = {
                    Text(
                        if (one) stringResource(R.string.preset_in_setlists, name, pluralStringResource(R.plurals.n_setlists, d.setlistNames.size, d.setlistNames.size))
                        else pluralStringResource(R.plurals.presets_in_setlists, d.presetIds.size, d.presetIds.size),
                        style = rubik(20, FontWeight.Medium),
                    )
                },
                text = {
                    Text(
                        (if (one) stringResource(R.string.delete_takes_out) + " " else stringResource(R.string.delete_takes_them_out) + " ") + d.setlistNames.joinToString(", ") + ".",
                        style = rubik(16, color = C.text3),
                    )
                },
                confirmButton = { TextButton(stringResource(R.string.delete), { app.deletePresets(d.presetIds, confirmed = true) }) },
                dismissButton = { TextButton(stringResource(R.string.cancel), close) },
            )
        }
        is Dialog.ImportDuplicates -> {
            var merge by remember { mutableStateOf(false) }
            AlertDialog(
                onDismissRequest = close, containerColor = C.surface2,
                title = { Text(stringResource(R.string.already_in_library), style = rubik(20, FontWeight.Medium)) },
                text = {
                    Column {
                        Text(
                            stringResource(R.string.duplicates_text, pluralStringResource(R.plurals.n_presets, d.presets, d.presets), pluralStringResource(R.plurals.n_setlists, d.setlists, d.setlists)),
                            style = rubik(16, color = C.text3),
                        )
                        Segmented(
                            listOf(false to stringResource(R.string.add_copies), true to stringResource(R.string.merge)), merge,
                            stringResource(R.string.already_in_library), { merge = it }, Modifier.padding(vertical = 12.dp).fillMaxWidth(),
                        )
                        Text(stringResource(if (merge) R.string.merge_text else R.string.add_copies_text), style = rubik(14, color = C.text2))
                    }
                },
                confirmButton = { TextButton(stringResource(R.string.import_label), { close(); app.runImport(d.bytes, merge) }) },
                dismissButton = { TextButton(stringResource(R.string.cancel), close) },
            )
        }
        Dialog.Importing -> AlertDialog(
            onDismissRequest = {}, containerColor = C.surface2,
            title = { Text(stringResource(R.string.importing), style = rubik(20, FontWeight.Medium)) },
            text = { LinearProgressIndicator(Modifier.fillMaxWidth(), color = C.blue) },
            confirmButton = {},
        )
        is Dialog.ImportResult -> AlertDialog(
            onDismissRequest = close, containerColor = C.surface2,
            title = { Text(stringResource(R.string.import_done), style = rubik(20, FontWeight.Medium)) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(
                        stringResource(R.string.imported_n, pluralStringResource(R.plurals.n_presets, d.presets, d.presets), pluralStringResource(R.plurals.n_setlists, d.setlists, d.setlists)),
                        style = rubik(16, color = C.text3),
                    )
                    if (d.adjusted > 0) Text(pluralStringResource(R.plurals.values_adjusted, d.adjusted, d.adjusted), style = rubik(15, color = C.text2))
                    if (d.renamed > 0) Text(pluralStringResource(R.plurals.names_renamed, d.renamed, d.renamed), style = rubik(15, color = C.text2))
                    if (d.newer) Text(stringResource(R.string.newer_version), style = rubik(15, color = C.text2))
                }
            },
            confirmButton = {
                TextButton(stringResource(R.string.show_in_library), {
                    close()
                    app.updateUi { it.copy(tab = Tab.Library, libraryTab = if (d.presets > 0 || d.setlists == 0) LibraryTab.Presets else LibraryTab.Setlists) }
                })
            },
            dismissButton = { TextButton(stringResource(R.string.close), close) },
        )
        Dialog.FlashWarning -> AlertDialog(
            onDismissRequest = close, containerColor = C.surface2,
            title = { Text(stringResource(R.string.flash_warning_title), style = rubik(20, FontWeight.Medium)) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Text(stringResource(R.string.flash_warning_text), style = rubik(16, color = C.text3))
                    Text(stringResource(R.string.flash_warning_text_2), style = rubik(16, color = C.text3))
                }
            },
            confirmButton = { TextButton(stringResource(R.string.turn_on), { close(); app.setPrefs { it.copy(flashScreen = true) } }) },
            dismissButton = { TextButton(stringResource(R.string.cancel), close) },
        )
        null -> Unit
    }
    if (s.audioError) {
        AlertDialog(
            onDismissRequest = { app.clearAudioError() }, containerColor = C.surface2,
            text = { Text(stringResource(R.string.audio_error), style = rubik(16, color = C.text3)) },
            confirmButton = { TextButton(stringResource(R.string.ok), { app.clearAudioError() }) },
        )
    }
}

/**
 * 6 Onboarding (SE-4): four pages, each a still picture made of the app's own parts, a title and
 * two or three sentences. Skip on every page but the last, Done on the last; both end it for good.
 */
@Composable
fun Onboarding(app: AppController, page: Int) {
    val titles = listOf(R.string.onboarding_1_title, R.string.onboarding_2_title, R.string.onboarding_3_title, R.string.onboarding_4_title)
    val texts = listOf(R.string.onboarding_1_text_phone, R.string.onboarding_2_text_phone, R.string.onboarding_3_text, R.string.onboarding_4_text)
    ComposeDialog(onDismissRequest = {}, properties = androidx.compose.ui.window.DialogProperties(usePlatformDefaultWidth = false, dismissOnBackPress = false)) {
        Column(Modifier.fillMaxSize().background(C.ink).windowInsetsPadding(WindowInsets.safeDrawing).padding(24.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            Box(Modifier.fillMaxWidth().weight(1f).clip(RoundedCornerShape(24.dp)).background(C.surface), contentAlignment = Alignment.Center) {
                Picture(app, page)
            }
            Text(stringResource(titles[page]), style = lobster(30), textAlign = TextAlign.Center, modifier = Modifier.padding(top = 24.dp))
            Text(
                stringResource(texts[page]), style = rubik(16, color = C.text3).copy(lineHeight = 23.sp), textAlign = TextAlign.Center,
                modifier = Modifier.padding(top = 12.dp).height(140.dp),
            )
            Row(Modifier.fillMaxWidth().padding(top = 8.dp), verticalAlignment = Alignment.CenterVertically) {
                Box(Modifier.weight(1f)) {
                    if (page < 3) TextButton(stringResource(R.string.skip), { app.completeOnboarding() })
                }
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    for (i in 0..3) Box(Modifier.size(8.dp).clip(CircleShape).background(if (i == page) C.blue else C.disabled))
                }
                Box(Modifier.weight(1f), contentAlignment = Alignment.CenterEnd) {
                    if (page < 3) FilledButton(stringResource(R.string.next), { app.updateUi { it.copy(onboarding = page + 1) } })
                    else FilledButton(stringResource(R.string.done), { app.completeOnboarding() })
                }
            }
        }
    }
}

@Composable
private fun Picture(app: AppController, page: Int) {
    val prefs = app.s.prefs
    Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.padding(16.dp)) {
        when (page) {
            0 -> {
                BeatLights(standardPattern(4, 1, listOf(BeatState.Accent, BeatState.Normal, BeatState.Muted, BeatState.Normal)), prefs, app.visual, onTap = null)
                Spacer(Modifier.height(24.dp))
                Text("120", style = rubik(64, FontWeight.Light))
                Text("Allegro", style = lobster(20, C.text))
            }
            1 -> MiniGrid(parsePattern("[a, [b,c], ac, [b,c,c]]"), prefs, app.visual, maxHeight = 120.dp)
            2 -> MiniGrid(polyrhythm(4, 3, null), prefs, app.visual, maxHeight = 120.dp)
            else -> {
                Text("Funk groove", style = rubik(20))
                Text("96 bpm, 4 beats per bar", style = rubik(15, color = C.text3))
                Spacer(Modifier.height(12.dp))
                Text("Waltz practice", style = rubik(20))
                Text("120 bpm, 3 beats per bar", style = rubik(15, color = C.text3))
            }
        }
    }
}

