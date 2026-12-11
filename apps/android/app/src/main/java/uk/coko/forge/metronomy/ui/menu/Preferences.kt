package uk.coko.forge.metronomy.ui.menu

import android.content.Intent
import android.os.Build
import android.provider.Settings
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import uk.coko.forge.metronomy.R
import uk.coko.forge.metronomy.app.AppController
import uk.coko.forge.metronomy.app.Dialog
import uk.coko.forge.metronomy.app.S
import uk.coko.forge.metronomy.app.Screen
import uk.coko.forge.metronomy.audio.OutputKind
import uk.coko.forge.metronomy.input.Midi
import uk.coko.forge.metronomy.model.BufferProfile
import uk.coko.forge.metronomy.model.ColourName
import uk.coko.forge.metronomy.model.Format
import uk.coko.forge.metronomy.model.Pan
import uk.coko.forge.metronomy.model.Prefs
import uk.coko.forge.metronomy.model.Sounds
import uk.coko.forge.metronomy.model.VibrationMode
import uk.coko.forge.metronomy.model.VibrationStrength
import uk.coko.forge.metronomy.ui.AppSlider
import uk.coko.forge.metronomy.ui.C
import uk.coko.forge.metronomy.ui.EmptyState
import uk.coko.forge.metronomy.ui.GroupHeader
import uk.coko.forge.metronomy.ui.Icons
import uk.coko.forge.metronomy.ui.NumberField
import uk.coko.forge.metronomy.ui.PrefRow
import uk.coko.forge.metronomy.ui.SearchField
import uk.coko.forge.metronomy.ui.TextButton
import uk.coko.forge.metronomy.ui.color
import uk.coko.forge.metronomy.ui.library.matches
import uk.coko.forge.metronomy.ui.rubik
import kotlin.math.roundToInt

/** A dialog of Preferences (views 5.2.8 to 5.2.11). */
private sealed interface PrefDialog {
    data class Choice(val title: String, val options: List<Pair<String, String>>, val selected: String, val note: String? = null, val set: (String) -> Unit) : PrefDialog
    data class Slider(val title: String, val value: Int, val min: Int, val max: Int, val step: Int, val maxLabel: String? = null, val note: String? = null, val set: (Int) -> Unit) : PrefDialog
    data class Number(val title: String, val value: Int, val set: (Int) -> Unit) : PrefDialog
}

@Composable fun outputName(k: OutputKind) = stringResource(when (k) { OutputKind.SPEAKER -> R.string.output_speaker; OutputKind.WIRED -> R.string.output_wired; OutputKind.BLUETOOTH -> R.string.output_bluetooth })
@Composable fun colourName(c: ColourName) = stringResource(
    when (c) {
        ColourName.RED -> R.string.colour_red; ColourName.ORANGE -> R.string.colour_orange; ColourName.YELLOW -> R.string.colour_yellow
        ColourName.GREEN -> R.string.colour_green; ColourName.BLUE -> R.string.colour_blue; ColourName.PURPLE -> R.string.colour_purple
        ColourName.WHITE -> R.string.colour_white
    },
)

/**
 * 5.2 Preferences: one list with a header per group, Sound, Visuals, Playback and Controls, and a
 * search above it that narrows the rows as each letter is typed (SE-2, SE-6). A row that does not
 * apply to the device is hidden, not disabled.
 */
@Composable
fun Preferences(app: AppController, s: S) {
    val pr = s.prefs
    var query by remember { mutableStateOf("") }
    var dialog by remember { mutableStateOf<PrefDialog?>(null) }
    fun set(f: (Prefs) -> Prefs) = app.setPrefs(f)

    val panNames = mapOf(Pan.LEFT to stringResource(R.string.pan_left), Pan.CENTER to stringResource(R.string.pan_center), Pan.RIGHT to stringResource(R.string.pan_right))
    val bufferNames = mapOf(
        BufferProfile.MINIMUM to stringResource(R.string.buffer_minimum), BufferProfile.LOW_LATENCY to stringResource(R.string.buffer_low),
        BufferProfile.BALANCED to stringResource(R.string.buffer_balanced), BufferProfile.STABLE to stringResource(R.string.buffer_stable),
    )
    val vibrationNames = mapOf(
        VibrationMode.OFF to stringResource(R.string.off), VibrationMode.WITH_SOUND to stringResource(R.string.vibration_with_sound),
        VibrationMode.ONLY to stringResource(R.string.vibration_only),
    )
    val strengthNames = mapOf(
        VibrationStrength.LIGHT to stringResource(R.string.strength_light), VibrationStrength.MEDIUM to stringResource(R.string.strength_medium),
        VibrationStrength.STRONG to stringResource(R.string.strength_strong),
    )
    val vibrationOnly = pr.vibrationMode == VibrationMode.ONLY
    val output = outputName(app.outputKind)
    val cutoffNever = pr.hideAnimationAboveBpm >= pr.maxBpm
    val percents = pr.tempoPercentValues.joinToString(", ")

    // Each row: its group, its title and subtitle (what the search reads), and how it is drawn.
    class Row(val group: Int, val title: String, val subtitle: String, val draw: @Composable () -> Unit)
    val rows = mutableListOf<Row>()
    fun add(group: Int, title: String, subtitle: String = "", draw: @Composable () -> Unit) { rows.add(Row(group, title, subtitle, draw)) }

    val sSet = stringResource(R.string.sound_set)
    val setName = Sounds.setName(pr, custom = stringResource(R.string.custom))
    val helpSet = stringResource(R.string.help_pref_sound_set)
    if (!vibrationOnly) {
        add(0, sSet, setName) { PrefRow(sSet, setName, chevron = true, help = helpSet) { app.push(Screen.SoundSet) } }
        val cs = stringResource(R.string.custom_sound); val csd = stringResource(R.string.custom_sound_detail)
        add(0, cs, csd) { PrefRow(cs, csd, chevron = true) { app.push(Screen.CustomSound) } }
        val ms = stringResource(R.string.my_sounds); val msd = stringResource(R.string.my_sounds_detail)
        add(0, ms, msd) { PrefRow(ms, msd, chevron = true) { app.push(Screen.MySounds) } }
        val pn = stringResource(R.string.panning); val pnd = stringResource(R.string.panning_detail)
        add(0, pn, pnd) {
            PrefRow(pn, pnd, value = panNames[pr.pan]) {
                dialog = PrefDialog.Choice(pn, listOf(Pan.LEFT, Pan.CENTER, Pan.RIGHT).map { it.name to panNames[it]!! }, pr.pan.name) { v -> set { it.copy(pan = Pan.valueOf(v)) } }
            }
        }
        val lo = stringResource(R.string.latency_offset); val lod = stringResource(R.string.latency_detail_output, output, app.latencyOffset(pr))
        add(0, lo, lod) { PrefRow(lo, lod, chevron = true) { app.push(Screen.Latency) } }
        val ab = stringResource(R.string.audio_buffer); val abd = stringResource(R.string.audio_buffer_detail); val abn = stringResource(R.string.audio_buffer_note)
        add(0, ab, abd) {
            PrefRow(ab, abd, value = bufferNames[pr.audioBufferProfile]) {
                dialog = PrefDialog.Choice(ab, BufferProfile.entries.map { it.name to bufferNames[it]!! }, pr.audioBufferProfile.name, abn) { v ->
                    set { it.copy(audioBufferProfile = BufferProfile.valueOf(v)) }
                }
            }
        }
    }
    if (app.vibration.available) {
        val vb = stringResource(R.string.vibration); val vbd = stringResource(R.string.vibration_detail)
        add(0, vb, vbd) {
            PrefRow(vb, vibrationNames[pr.vibrationMode], value = vibrationNames[pr.vibrationMode]) {
                dialog = PrefDialog.Choice(vb, VibrationMode.entries.map { it.name to vibrationNames[it]!! }, pr.vibrationMode.name, vbd) { v ->
                    set { it.copy(vibrationMode = VibrationMode.valueOf(v)) }
                }
            }
        }
        if (app.vibration.hasStrength) {
            val vs = stringResource(R.string.vibration_strength)
            add(0, vs) {
                PrefRow(vs, value = strengthNames[pr.vibrationStrength], enabled = pr.vibrationMode != VibrationMode.OFF) {
                    dialog = PrefDialog.Choice(vs, VibrationStrength.entries.map { it.name to strengthNames[it]!! }, pr.vibrationStrength.name) { v ->
                        set { it.copy(vibrationStrength = VibrationStrength.valueOf(v)) }
                    }
                }
            }
        }
    }
    val ba = stringResource(R.string.beat_animation); val bad = stringResource(R.string.beat_animation_detail)
    add(1, ba, bad) { PrefRow(ba, bad, switch = pr.beatAnimation, onSwitch = { on -> set { it.copy(beatAnimation = on) } }) }
    val ac = stringResource(R.string.animation_cutoff)
    val acd = if (cutoffNever) stringResource(R.string.animation_cutoff_never) else stringResource(R.string.animation_cutoff_detail, pr.hideAnimationAboveBpm)
    val never = stringResource(R.string.never); val acn = stringResource(R.string.animation_cutoff_note)
    add(1, ac, acd) {
        PrefRow(ac, acd, value = if (cutoffNever) never else pr.hideAnimationAboveBpm.toString(), enabled = pr.beatAnimation) {
            dialog = PrefDialog.Slider(ac, minOf(pr.hideAnimationAboveBpm, pr.maxBpm), 30, pr.maxBpm, 10, never, acn) { v -> set { it.copy(hideAnimationAboveBpm = v) } }
        }
    }
    val sc = stringResource(R.string.sound_colours)
    val scd = stringResource(R.string.sound_colours_detail, colourName(pr.accentColor), colourName(pr.beatColor), colourName(pr.subdivisionColor))
    add(1, sc, scd) { PrefRow(sc, scd, chevron = true) { app.push(Screen.Colours) } }
    val sf = stringResource(R.string.screen_flash); val sfd = stringResource(R.string.screen_flash_detail)
    add(1, sf, sfd) {
        PrefRow(sf, sfd, switch = pr.flashScreen, onSwitch = { on ->
            // Turning it on always shows the photosensitivity warning first (UI-SPEC §8, Motion).
            if (on) app.updateUi { it.copy(dialog = Dialog.FlashWarning) } else set { it.copy(flashScreen = false) }
        })
    }
    for ((key, get) in listOf<Pair<Int, (Prefs) -> Boolean>>(
        R.string.flash_on_accent to { it.flashOnAccent }, R.string.flash_on_beat to { it.flashOnBeat }, R.string.flash_on_subdivision to { it.flashOnSubdivision },
    )) {
        val t = stringResource(key)
        add(1, t) {
            PrefRow(t, switch = get(pr), enabled = pr.flashScreen, onSwitch = { on ->
                set { when (key) { R.string.flash_on_accent -> it.copy(flashOnAccent = on); R.string.flash_on_beat -> it.copy(flashOnBeat = on); else -> it.copy(flashOnSubdivision = on) } }
            })
        }
    }
    val bc = stringResource(R.string.beat_counter)
    add(1, bc) { PrefRow(bc, switch = pr.showBeatCounter, onSwitch = { on -> set { it.copy(showBeatCounter = on) } }) }
    val brc = stringResource(R.string.bar_counter)
    add(1, brc) { PrefRow(brc, switch = pr.showBarCounter, onSwitch = { on -> set { it.copy(showBarCounter = on) } }) }
    val rbc = stringResource(R.string.reset_bar_counter); val rbcd = stringResource(R.string.reset_bar_counter_detail)
    val rbcv = if (pr.barCounterResetBars > 0) pluralStringResource(R.plurals.every_n_bars, pr.barCounterResetBars, pr.barCounterResetBars) else never
    add(1, rbc, rbcd) { PrefRow(rbc, rbcd, value = rbcv) { dialog = PrefDialog.Number(rbc, pr.barCounterResetBars) { v -> set { it.copy(barCounterResetBars = v) } } } }
    val et = stringResource(R.string.elapsed_time); val etd = stringResource(R.string.elapsed_time_detail)
    add(1, et, etd) { PrefRow(et, etd, switch = pr.showElapsedTime, onSwitch = { on -> set { it.copy(showElapsedTime = on) } }) }
    val ka = stringResource(R.string.keep_after_stop); val kad = stringResource(R.string.keep_after_stop_detail)
    add(1, ka, kad) { PrefRow(ka, kad, switch = pr.keepCountersAfterStop, onSwitch = { on -> set { it.copy(keepCountersAfterStop = on) } }) }

    val mb = stringResource(R.string.maximum_bpm); val mbn = stringResource(R.string.maximum_bpm_note)
    add(2, mb) { PrefRow(mb, value = pr.maxBpm.toString()) { dialog = PrefDialog.Slider(mb, pr.maxBpm, 300, 900, 10, note = mbn) { v -> set { it.copy(maxBpm = v) } } } }
    val st = stringResource(R.string.start_on_tap_tempo); val std = stringResource(R.string.start_on_tap_tempo_detail)
    add(2, st, std) { PrefRow(st, std, switch = pr.startOnTapTempo, onSwitch = { on -> set { it.copy(startOnTapTempo = on) } }) }
    val tp = stringResource(R.string.tempo_percentages)
    add(2, tp, percents) { PrefRow(tp, "$percents %", chevron = true) { app.push(Screen.Percentages) } }
    val sl = stringResource(R.string.stop_on_screen_lock); val sld = stringResource(R.string.stop_on_screen_lock_detail)
    add(2, sl, sld) { PrefRow(sl, sld, switch = pr.stopOnScreenLock, onSwitch = { on -> set { it.copy(stopOnScreenLock = on) } }) }
    val kw = stringResource(R.string.keep_screen_awake); val kwd = stringResource(R.string.keep_screen_awake_detail)
    add(2, kw, kwd) { PrefRow(kw, kwd, switch = pr.keepScreenAwake, onSwitch = { on -> set { it.copy(keepScreenAwake = on) } }) }
    if (!vibrationOnly) {
        val ia = stringResource(R.string.ignore_audio_focus); val iad = stringResource(R.string.ignore_audio_focus_detail)
        add(2, ia, iad) { PrefRow(ia, iad, switch = pr.ignoreAudioFocus, onSwitch = { on -> set { it.copy(ignoreAudioFocus = on) } }) }
    }
    // The notification's controls: the permission is asked for at the first Play (UI-SPEC §7), and
    // it is given here, in the system's own settings.
    if (Build.VERSION.SDK_INT >= 33) {
        val nc = stringResource(R.string.notification_controls); val ncd = stringResource(R.string.notification_controls_detail)
        add(2, nc, ncd) { PrefRow(nc, ncd, chevron = true) { notificationSettings(app) } }
    }
    val bn = stringResource(R.string.bpm_in_notification_phone); val bnd = stringResource(R.string.bpm_in_notification_phone_detail)
    add(2, bn, bnd) { PrefRow(bn, bnd, switch = pr.showBpmInNotification, onSwitch = { on -> set { it.copy(showBpmInNotification = on) } }) }
    val mbt = stringResource(R.string.media_buttons); val mbtd = stringResource(R.string.media_buttons_detail)
    add(2, mbt, mbtd) { PrefRow(mbt, mbtd, switch = pr.hardwareMediaControls, onSwitch = { on -> set { it.copy(hardwareMediaControls = on) } }) }

    val kp = stringResource(R.string.keyboard_and_pedals); val kpd = stringResource(R.string.keyboard_and_pedals_detail)
    add(3, kp, kpd) {
        PrefRow(kp, kpd, switch = pr.bluetoothPedalControls, onSwitch = { on -> set { it.copy(bluetoothPedalControls = on) } }) { app.push(Screen.Keys) }
    }
    if (Midi.available) {
        val md = stringResource(R.string.midi)
        val mdd = stringResource(if (pr.midiControl) R.string.midi_detail_on else R.string.midi_detail)
        add(3, md, mdd) { PrefRow(md, mdd, switch = pr.midiControl, onSwitch = { on -> set { it.copy(midiControl = on) } }) { app.push(Screen.Midi) } }
    }

    val groups = listOf(R.string.group_sound, R.string.group_visuals, R.string.group_playback, R.string.group_controls).map { stringResource(it) }
    val shown = rows.filter { query.isBlank() || matches(it.title + " " + it.subtitle, query) }
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState())) {
        SearchField(
            query, { query = it }, stringResource(R.string.search_preferences), stringResource(R.string.search), stringResource(R.string.clear_search),
            Modifier.padding(start = 16.dp, end = 16.dp, top = 16.dp),
        )
        if (shown.isEmpty()) {
            EmptyState(Icons.searchEmpty, stringResource(R.string.no_results, query), stringResource(R.string.prefs_no_results_text), stringResource(R.string.clear_search), { query = "" })
        }
        for (g in 0..3) {
            val inGroup = shown.filter { it.group == g }
            if (inGroup.isEmpty()) continue
            GroupHeader(groups[g])
            inGroup.forEach { it.draw() }
        }
        Spacer(Modifier.height(24.dp))
    }
    dialog?.let { PrefDialogView(it) { dialog = null } }
}

/** The system's notification settings for the app, where the permission is given (UI-SPEC §7). */
private fun notificationSettings(app: AppController) {
    val intent = Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, app.context.packageName)
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    app.context.startActivity(intent)
}

@Composable
private fun PrefDialogView(d: PrefDialog, close: () -> Unit) {
    when (d) {
        is PrefDialog.Choice -> AlertDialog(
            onDismissRequest = close, containerColor = C.surface2,
            title = { Text(d.title, style = rubik(22, FontWeight.Medium)) },
            text = {
                Column {
                    for ((value, text) in d.options) {
                        Row(
                            Modifier.fillMaxWidth().heightIn(min = 52.dp).clickable { d.set(value); close() },
                            verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(16.dp),
                        ) {
                            Radio(value == d.selected)
                            Text(text, style = rubik(17))
                        }
                    }
                    if (d.note != null) Text(d.note, style = rubik(14, color = C.text2), modifier = Modifier.padding(top = 8.dp))
                }
            },
            confirmButton = { TextButton(stringResource(R.string.cancel), close) },
        )
        is PrefDialog.Slider -> {
            var v by remember { mutableStateOf(d.value) }
            AlertDialog(
                onDismissRequest = close, containerColor = C.surface2,
                title = { Text(d.title, style = rubik(22, FontWeight.Medium)) },
                text = {
                    Column {
                        Text(if (v >= d.max && d.maxLabel != null) d.maxLabel else v.toString(), style = rubik(32, color = C.blue))
                        AppSlider(v.toFloat(), { v = ((it / d.step).roundToInt() * d.step).coerceIn(d.min, d.max) }, d.min.toFloat()..d.max.toFloat(), d.title)
                        if (d.note != null) Text(d.note, style = rubik(14, color = C.text2))
                    }
                },
                confirmButton = { TextButton(stringResource(R.string.ok), { d.set(v); close() }) },
                dismissButton = { TextButton(stringResource(R.string.cancel), close) },
            )
        }
        is PrefDialog.Number -> {
            var value by remember { mutableStateOf(d.value) }
            AlertDialog(
                onDismissRequest = close, containerColor = C.surface2,
                title = { Text(d.title, style = rubik(22, FontWeight.Medium)) },
                text = {
                    Column {
                        NumberField(d.value.toString(), d.title, { Format.readInt(it, 0, 999) }, { value = it }, autoFocus = true, width = 120.dp)
                        Text(stringResource(R.string.zero_means_never), style = rubik(14, color = C.text2), modifier = Modifier.padding(top = 8.dp))
                    }
                },
                confirmButton = { TextButton(stringResource(R.string.ok), { d.set(value); close() }) },
                dismissButton = { TextButton(stringResource(R.string.cancel), close) },
            )
        }
    }
}

@Composable
fun Radio(on: Boolean) {
    androidx.compose.foundation.layout.Box(
        Modifier.size(22.dp).clip(CircleShape).border(2.dp, if (on) C.blue else C.text2, CircleShape),
        contentAlignment = Alignment.Center,
    ) {
        if (on) androidx.compose.foundation.layout.Box(Modifier.size(11.dp).clip(CircleShape).background(C.blue))
    }
}

/** A swatch of a sound colour. */
@Composable
fun Swatch(c: ColourName, size: Int = 28) {
    androidx.compose.foundation.layout.Box(
        Modifier.size(size.dp).clip(CircleShape).background(c.color()).border(2.dp, androidx.compose.ui.graphics.Color.White.copy(alpha = 0.25f), CircleShape),
    )
}
