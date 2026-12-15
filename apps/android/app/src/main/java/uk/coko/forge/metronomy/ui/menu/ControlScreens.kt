package uk.coko.forge.metronomy.ui.menu

import android.content.Intent
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import androidx.core.content.FileProvider
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import uk.coko.forge.metronomy.R
import uk.coko.forge.metronomy.app.AppController
import uk.coko.forge.metronomy.app.S
import uk.coko.forge.metronomy.input.Keys
import uk.coko.forge.metronomy.input.Midi
import uk.coko.forge.metronomy.model.Action
import uk.coko.forge.metronomy.model.Format
import uk.coko.forge.metronomy.model.KeyInput
import uk.coko.forge.metronomy.model.MetronomyFile
import uk.coko.forge.metronomy.model.MidiInput
import uk.coko.forge.metronomy.model.MidiType
import uk.coko.forge.metronomy.model.defaultKeyMapping
import uk.coko.forge.metronomy.ui.C
import uk.coko.forge.metronomy.ui.CheckMark
import uk.coko.forge.metronomy.ui.FilledButton
import uk.coko.forge.metronomy.ui.GroupHeader
import uk.coko.forge.metronomy.ui.HeaderAction
import uk.coko.forge.metronomy.ui.IconBtn
import uk.coko.forge.metronomy.ui.Icons
import uk.coko.forge.metronomy.ui.NumberField
import uk.coko.forge.metronomy.ui.PrefRow
import uk.coko.forge.metronomy.ui.ScreenHeader
import uk.coko.forge.metronomy.ui.TextButton
import uk.coko.forge.metronomy.ui.library.TopTabs
import uk.coko.forge.metronomy.ui.rubik
import java.io.File

/** 5.2.5 Tempo percentages: the four buttons that show while the metronome plays, and 100 %. */
@Composable
fun PercentagesScreen(app: AppController, s: S) {
    val values = s.prefs.tempoPercentValues
    var error by remember { mutableStateOf<String?>(null) }
    Para(stringResource(R.string.percentages_text))
    val notHundred = stringResource(R.string.percent_not_100)
    val repeated = stringResource(R.string.percent_repeated)
    val range = stringResource(R.string.percent_range)
    values.forEachIndexed { i, v ->
        Row(Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 6.dp), verticalAlignment = Alignment.CenterVertically) {
            Text(stringResource(R.string.button_n, i + 1), style = rubik(17), modifier = Modifier.weight(1f))
            NumberField(v.toString(), stringResource(R.string.button_n, i + 1), { t ->
                val n = t.trim().toIntOrNull()
                when {
                    n == null || n !in 10..200 -> { error = range; null }
                    n == 100 -> { error = notHundred; null }
                    values.filterIndexed { j, _ -> j != i }.contains(n) -> { error = repeated; null }
                    else -> { error = null; n }
                }
            }, { n -> app.setPrefs { p -> p.copy(tempoPercentValues = p.tempoPercentValues.toMutableList().also { it[i] = n }) } })
            Text(" %", style = rubik(17, color = C.text2))
        }
    }
    error?.let { Text(it, style = rubik(14, color = C.error), modifier = Modifier.padding(horizontal = 20.dp)) }
    PrefRow(stringResource(R.string.full_tempo), stringResource(R.string.always_there), value = "100 %")
}

/** 5.2.6 Keyboard and pedals: the switch, and every action with its keys (EX-2). */
@Composable
fun KeysScreen(app: AppController, s: S) {
    val pr = s.prefs
    var listening by remember { mutableStateOf<Action?>(null) }
    PrefRow(stringResource(R.string.keyboard_and_pedals), stringResource(R.string.keyboard_and_pedals_detail), switch = pr.bluetoothPedalControls, onSwitch = { on ->
        app.setPrefs { it.copy(bluetoothPedalControls = on) }
    })
    val moved = stringResource(R.string.key_moved)
    val names = Action.entries.associateWith { actionName(it) }
    for (action in Action.entries) {
        val keys = pr.keyMapping[action].orEmpty()
        Column(Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 8.dp).alpha(if (pr.bluetoothPedalControls) 1f else 0.6f)) {
            Text(actionName(action), style = rubik(17))
            Row(Modifier.padding(top = 6.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                for (k in keys) {
                    Row(
                        Modifier.clip(RoundedCornerShape(16.dp)).background(C.surface).padding(start = 12.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text(Keys.name(k), style = rubik(14, color = C.blue))
                        IconBtn(Icons.close, stringResource(R.string.remove_name, Keys.name(k)), {
                            app.setPrefs { p -> p.copy(keyMapping = p.keyMapping + (action to keys - k)) }
                        }, iconSize = 16.dp)
                    }
                }
                TextButton(stringResource(R.string.add_key), { listening = action })
            }
        }
    }
    TextButton(stringResource(R.string.reset), { app.setPrefs { it.copy(keyMapping = defaultKeyMapping()) } }, Modifier.padding(horizontal = 8.dp))
    listening?.let { action ->
        DisposableEffect(action) {
            Keys.listener = { k ->
                // A key belongs to one action at most: assigning it moves it, and says so.
                val p = app.s.prefs
                val from = p.keyMapping.entries.firstOrNull { (a, ks) -> a != action && k in ks }?.key
                val mapping = p.keyMapping.mapValues { (_, ks) -> ks - k } + (action to (p.keyMapping[action].orEmpty() - k) + k)
                app.setPrefs { it.copy(keyMapping = mapping) }
                if (from != null) app.snack(moved.format(Keys.name(k), names[from]))
                listening = null
            }
            onDispose { Keys.listener = null }
        }
        AlertDialog(
            onDismissRequest = { listening = null }, containerColor = C.surface2,
            title = { Text(stringResource(R.string.press_a_key), style = rubik(22, FontWeight.Medium)) },
            text = {
                // The action in white, as the mock (5.2.6.1): "Press the key or pedal button for Next item."
                val parts = stringResource(R.string.press_a_key_text_phone, "\u0001").split("\u0001")
                val name = actionName(action)
                Text(buildAnnotatedString {
                    append(parts.first())
                    withStyle(SpanStyle(color = C.text)) { append(name) }
                    append(parts.drop(1).joinToString(""))
                }, style = rubik(16, color = C.text3))
            },
            confirmButton = { TextButton(stringResource(R.string.cancel), { listening = null }) },
        )
    }
}

/** 5.2.7 MIDI: Use MIDI, the channel, the devices, and every action with its inputs and Learn. */
@Composable
fun MidiScreen(app: AppController, s: S) {
    val pr = s.prefs
    val on = pr.midiControl
    val devices by Midi.devices.collectAsStateWithLifecycle()
    var learning by remember { mutableStateOf<Action?>(null) }
    var channel by remember { mutableStateOf(false) }
    PrefRow(stringResource(R.string.use_midi), stringResource(R.string.midi_off_text), switch = on, onSwitch = { v -> app.setPrefs { it.copy(midiControl = v) } })
    PrefRow(stringResource(R.string.midi_channel), value = if (pr.midiChannel == 0) stringResource(R.string.midi_all) else pr.midiChannel.toString(), enabled = on) { channel = true }
    GroupHeader(stringResource(R.string.midi_devices))
    if (devices.isEmpty()) Para(stringResource(R.string.midi_no_devices), C.text2, 14)
    for (d in devices) PrefRow(d, enabled = on)
    GroupHeader(stringResource(R.string.midi_actions))
    for (action in Action.entries) {
        val inputs = pr.midiMapping[action].orEmpty()
        Row(Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 8.dp).alpha(if (on) 1f else 0.5f), verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Text(actionName(action), style = rubik(17))
                val note = stringResource(R.string.midi_note)
                if (inputs.isNotEmpty()) Text(inputs.joinToString(", ") { if (it.type == MidiType.NOTE) "$note ${it.number}" else "CC ${it.number}" }, style = rubik(14, color = C.blue))
            }
            if (inputs.isNotEmpty()) IconBtn(Icons.close, stringResource(R.string.remove_name, actionName(action)), {
                app.setPrefs { p -> p.copy(midiMapping = p.midiMapping - action) }
            }, iconSize = 18.dp, enabled = on)
            TextButton(stringResource(R.string.learn), { learning = action }, enabled = on)
        }
    }
    learning?.let { action ->
        DisposableEffect(action) {
            Midi.learn = { input: MidiInput ->
                app.setPrefs { p ->
                    val cleared = p.midiMapping.mapValues { (_, ins) -> ins - input }
                    p.copy(midiMapping = cleared + (action to (cleared[action].orEmpty() + input)))
                }
                learning = null
            }
            onDispose { Midi.learn = null }
        }
        AlertDialog(
            onDismissRequest = { learning = null }, containerColor = C.surface2,
            title = { Text(stringResource(R.string.listening), style = rubik(22, FontWeight.Medium)) },
            text = { Text(actionName(action), style = rubik(16, color = C.text3)) },
            confirmButton = { TextButton(stringResource(R.string.cancel), { learning = null }) },
        )
    }
    if (channel) {
        AlertDialog(
            onDismissRequest = { channel = false }, containerColor = C.surface2,
            title = { Text(stringResource(R.string.midi_channel), style = rubik(22, FontWeight.Medium)) },
            text = {
                LazyColumn(Modifier.heightIn(max = 420.dp)) {
                    items((0..16).toList()) { c ->
                        Row(
                            Modifier.fillMaxWidth().heightIn(min = 48.dp).clickable { app.setPrefs { it.copy(midiChannel = c) }; channel = false },
                            verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(16.dp),
                        ) {
                            Radio(c == pr.midiChannel)
                            Text(if (c == 0) stringResource(R.string.midi_all) else c.toString(), style = rubik(17))
                        }
                    }
                }
            },
            confirmButton = { TextButton(stringResource(R.string.cancel), { channel = false }) },
        )
    }
}


/** 5.1.1 Export: Presets and Setlists, each with Select all; what is ticked is kept across tabs; a
 *  bar at the foot counts what is chosen and the presets the file will hold (DP-1). */
@Composable
fun ExportScreen(app: AppController, s: S) {
    val context = LocalContext.current
    var tab by remember { mutableStateOf(0) }
    var presets by remember { mutableStateOf(setOf<String>()) }
    var setlists by remember { mutableStateOf(setOf<String>()) }
    val (inFile, _) = MetronomyFile.chosen(s.library.presets, s.library.setlists, presets, setlists)
    val any = presets.isNotEmpty() || setlists.isNotEmpty()
    fun export() {
        val text = app.exportText(presets, setlists)
        val dir = File(context.cacheDir, "export").apply { mkdirs() }
        val file = File(dir, "Metronomy.metronomy")
        file.writeText(text)
        val uri = FileProvider.getUriForFile(context, context.packageName + ".files", file)
        val send = Intent(Intent.ACTION_SEND).setType("application/octet-stream").putExtra(Intent.EXTRA_STREAM, uri)
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        context.startActivity(Intent.createChooser(send, null).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }
    Column(Modifier.fillMaxSize()) {
        ScreenHeader(stringResource(R.string.export), stringResource(R.string.back), { app.back() }) {
            HeaderAction(stringResource(R.string.export), any, ::export)
        }
        TopTabs(listOf(stringResource(R.string.presets), stringResource(R.string.setlists)), tab) { tab = it }
        val ids = if (tab == 0) s.library.presets.map { it.id to it.name } else s.library.setlists.map { it.id to it.name }
        val chosen = if (tab == 0) presets else setlists
        fun set(v: Set<String>) { if (tab == 0) presets = v else setlists = v }
        LazyColumn(Modifier.weight(1f)) {
            item {
                Row(Modifier.fillMaxWidth().clickable { set(if (chosen.size == ids.size) emptySet() else ids.map { it.first }.toSet()) }.padding(horizontal = 20.dp, vertical = 14.dp), horizontalArrangement = Arrangement.spacedBy(16.dp)) {
                    CheckMark(ids.isNotEmpty() && chosen.size == ids.size)
                    Text(stringResource(R.string.select_all), style = rubik(17, FontWeight.Medium))
                }
            }
            items(ids, key = { it.first }) { (id, name) ->
                Row(Modifier.fillMaxWidth().clickable { set(if (id in chosen) chosen - id else chosen + id) }.padding(horizontal = 20.dp, vertical = 14.dp), horizontalArrangement = Arrangement.spacedBy(16.dp)) {
                    CheckMark(id in chosen)
                    Text(name, style = rubik(17))
                }
            }
        }
        Column(Modifier.fillMaxWidth().background(C.surface).padding(horizontal = 20.dp, vertical = 14.dp)) {
            Text(
                stringResource(
                    R.string.export_chosen, pluralStringResource(R.plurals.n_presets, presets.size, presets.size),
                    pluralStringResource(R.plurals.n_setlists, setlists.size, setlists.size),
                ),
                style = rubik(15),
            )
            Text(pluralStringResource(R.plurals.export_holds, inFile.size, inFile.size), style = rubik(15, color = C.text2), modifier = Modifier.padding(top = 4.dp))
        }
    }
}
