package uk.coko.forge.metronomy.ui.sheets

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import uk.coko.forge.metronomy.R
import uk.coko.forge.metronomy.app.AppController
import uk.coko.forge.metronomy.app.S
import uk.coko.forge.metronomy.model.CountIn
import uk.coko.forge.metronomy.model.CountInUnit
import uk.coko.forge.metronomy.model.Format
import uk.coko.forge.metronomy.model.Mode
import uk.coko.forge.metronomy.model.MuteSpec
import uk.coko.forge.metronomy.model.RandomMute
import uk.coko.forge.metronomy.model.Shape
import uk.coko.forge.metronomy.model.SpeedTrainerSpec
import uk.coko.forge.metronomy.model.TimerSpec
import uk.coko.forge.metronomy.model.TimerUnit
import uk.coko.forge.metronomy.model.TriggerUnit
import uk.coko.forge.metronomy.model.polyClicks
import uk.coko.forge.metronomy.model.polyFits
import uk.coko.forge.metronomy.ui.AppSlider
import uk.coko.forge.metronomy.ui.C
import uk.coko.forge.metronomy.ui.CheckMark
import uk.coko.forge.metronomy.ui.FilledButton
import uk.coko.forge.metronomy.ui.IconBtn
import uk.coko.forge.metronomy.ui.Icons
import uk.coko.forge.metronomy.ui.NameField
import uk.coko.forge.metronomy.ui.NumberField
import uk.coko.forge.metronomy.ui.PrefRow
import uk.coko.forge.metronomy.ui.Segmented
import uk.coko.forge.metronomy.ui.Sheet
import uk.coko.forge.metronomy.ui.TextButton
import uk.coko.forge.metronomy.ui.color
import uk.coko.forge.metronomy.ui.control
import uk.coko.forge.metronomy.ui.rubik
import kotlin.math.roundToInt

// The sheets (UI-SPEC §4.2): settings apply on change, not on a confirm button, and the back gesture
// keeps them. The polyrhythm generator is the exception: nothing changes until Generate.

/** 0.7.2 Length row: a number field and its unit. */
@Composable
fun <T> LengthRow(label: String, value: Int, lo: Int, hi: Int, time: Boolean, units: List<Pair<T, String>>, unit: T, onValue: (Int) -> Unit, onUnit: (T) -> Unit) {
    Row(Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 6.dp), verticalAlignment = Alignment.CenterVertically) {
        NumberField(
            if (time) Format.field(value.toLong()) else value.toString(), label,
            read = { if (time) Format.readTime(it, hi) else Format.readInt(it, lo, hi) }, onValue = onValue, width = if (time) 96.dp else 78.dp, time = time,
        )
        Spacer(Modifier.weight(1f))
        Segmented(units, unit, stringResource(R.string.unit_of, label), onUnit, Modifier.width(170.dp))
    }
}

/** 0.7.3 Field row: a label and a number field at the right. */
@Composable
fun FieldRow(label: String, value: Int, lo: Int, hi: Int, onValue: (Int) -> Unit) {
    Row(Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 6.dp), verticalAlignment = Alignment.CenterVertically) {
        Text(label, style = rubik(16), modifier = Modifier.weight(1f))
        NumberField(value.toString(), label, read = { Format.readInt(it, lo, hi) }, onValue = onValue)
    }
}

@Composable
fun CountInRows(c: CountIn, set: (CountIn) -> Unit) {
    PrefRow(stringResource(R.string.count_in), switch = c.enabled, help = stringResource(R.string.help_count_in), onSwitch = { set(c.copy(enabled = it)) })
    if (c.enabled) {
        LengthRow(
            stringResource(R.string.count_in_length), c.n, 1, 99, false,
            listOf(CountInUnit.Bars to stringResource(R.string.bars), CountInUnit.Beats to stringResource(R.string.beats)), c.unit,
            { set(c.copy(n = it)) }, { set(c.copy(unit = it)) },
        )
    }
}

@Composable
fun TimerRows(t: TimerSpec, set: (TimerSpec) -> Unit) {
    PrefRow(stringResource(R.string.stop_after), switch = t.enabled, help = stringResource(R.string.help_stop_after), onSwitch = { set(t.copy(enabled = it)) })
    if (t.enabled) {
        val time = t.unit == TimerUnit.Time
        LengthRow(
            stringResource(R.string.stop_after), if (time) t.seconds else t.bars, if (time) 0 else 1, if (time) 5999 else 9999, time,
            listOf(TimerUnit.Bars to stringResource(R.string.bars), TimerUnit.Time to stringResource(R.string.time)), t.unit,
            { v -> set(if (time) t.copy(seconds = v) else t.copy(bars = v)) }, { set(t.copy(unit = it)) },
        )
    }
}

/** 0.7.5 Check row: a checkbox, its label, and the percentage at the right. */
@Composable
private fun CheckRow(label: String, on: Boolean, percent: Int?, onToggle: (Boolean) -> Unit) {
    Row(
        Modifier.fillMaxWidth().heightIn(min = 52.dp).clickable { onToggle(!on) }.padding(horizontal = 20.dp),
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        CheckMark(on)
        Text(label, style = rubik(17), modifier = Modifier.weight(1f))
        if (percent != null) {
            Text(stringResource(R.string.up_to) + " ", style = rubik(14, color = C.text2))
            Text("$percent%", style = rubik(18, FontWeight.Medium, C.blue))
            Text(" " + stringResource(R.string.of_time), style = rubik(14, color = C.text2))
        }
    }
}

private val OVER = listOf(0, 30, 60, 120, 300)

@Composable
private fun RandomRows(label: String, r: RandomMute, set: (RandomMute) -> Unit) {
    CheckRow(label, r.enabled, if (r.enabled) r.percent else null) { set(r.copy(enabled = it)) }
    if (r.enabled) {
        AppSlider(
            r.percent.toFloat(), { set(r.copy(percent = (it / 5).roundToInt() * 5)) }, 5f..95f,
            stringResource(R.string.percentage_of, label), Modifier.padding(horizontal = 20.dp), steps = 17,
        )
        Row(Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 4.dp), verticalAlignment = Alignment.CenterVertically) {
            Text(stringResource(R.string.increase_over), style = rubik(15, color = C.text3), modifier = Modifier.padding(end = 12.dp))
            Segmented(
                OVER.map { it to if (it == 0) stringResource(R.string.off) else if (it < 60) "${it}s" else "${it / 60}m" },
                r.increaseOverSeconds, stringResource(R.string.increase_over_of, label), { set(r.copy(increaseOverSeconds = it)) },
                Modifier.weight(1f),
            )
        }
    }
}

/** The tempo trainer's rows (3.1), also for the preset editor. */
@Composable
fun TrainerRows(app: AppController, s: SpeedTrainerSpec, m: MuteSpec, c: CountIn) {
    PrefRow(stringResource(R.string.speed_trainer), switch = s.enabled, help = stringResource(R.string.help_speed_trainer), onSwitch = { app.setSpeedTrainer(s.copy(enabled = it)) })
    if (s.enabled) {
        FieldRow(stringResource(R.string.step_bpm), s.stepBpm, 1, app.maxBpm()) { app.setSpeedTrainer(s.copy(stepBpm = it)) }
        Text(stringResource(R.string.step_every), style = rubik(18), modifier = Modifier.padding(start = 20.dp, top = 12.dp))
        val bars = s.trigger.unit == TriggerUnit.Bars
        LengthRow(
            stringResource(R.string.step_every), if (bars) s.trigger.bars else s.trigger.seconds, 1, if (bars) 99 else 600, false,
            listOf(TriggerUnit.Bars to stringResource(R.string.bars), TriggerUnit.Seconds to stringResource(R.string.seconds)), s.trigger.unit,
            { v -> app.setSpeedTrainer(s.copy(trigger = if (bars) s.trigger.copy(bars = v) else s.trigger.copy(seconds = v))) },
            { app.setSpeedTrainer(s.copy(trigger = s.trigger.copy(unit = it))) },
        )
        PrefRow(
            stringResource(R.string.maximum_tempo), stringResource(R.string.maximum_tempo_detail), switch = s.maximumTempoOn,
            onSwitch = { app.setSpeedTrainer(s.copy(maximumTempoOn = it)) },
        )
        if (s.maximumTempoOn) FieldRow(stringResource(R.string.maximum_bpm), s.maximumBpm, 1, app.maxBpm()) { app.setSpeedTrainer(s.copy(maximumBpm = it)) }
        Text(stringResource(R.string.shape), style = rubik(18), modifier = Modifier.padding(start = 20.dp, top = 12.dp, bottom = 6.dp))
        Segmented(
            listOf(Shape.Up to stringResource(R.string.shape_up), Shape.Down to stringResource(R.string.shape_down), Shape.UpThenDown to stringResource(R.string.shape_up_then_down)),
            s.shape, stringResource(R.string.shape), { app.setSpeedTrainer(s.copy(shape = it)) }, Modifier.padding(horizontal = 20.dp).fillMaxWidth(),
        )
    }
    PrefRow(stringResource(R.string.mute_bars_beats), switch = m.enabled, help = stringResource(R.string.help_mute_bars_beats), onSwitch = { app.setMute(m.copy(enabled = it)) })
    if (m.enabled) {
        CheckRow(stringResource(R.string.regular_bars), m.regularBars.enabled, null) { app.setMute(m.copy(regularBars = m.regularBars.copy(enabled = it))) }
        if (m.regularBars.enabled) {
            Row(Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 6.dp), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                Column(Modifier.weight(1f)) {
                    Text(stringResource(R.string.play_bars), style = rubik(14, color = C.text3))
                    NumberField(m.regularBars.playBars.toString(), stringResource(R.string.play_bars), { Format.readInt(it, 1, 99) }, { app.setMute(m.copy(regularBars = m.regularBars.copy(playBars = it))) }, Modifier.fillMaxWidth(), width = 160.dp)
                }
                Column(Modifier.weight(1f)) {
                    Text(stringResource(R.string.mute_bars), style = rubik(14, color = C.text3))
                    NumberField(m.regularBars.muteBars.toString(), stringResource(R.string.mute_bars), { Format.readInt(it, 1, 99) }, { app.setMute(m.copy(regularBars = m.regularBars.copy(muteBars = it))) }, Modifier.fillMaxWidth(), width = 160.dp)
                }
            }
        }
        RandomRows(stringResource(R.string.random_bars), m.randomBars) { app.setMute(m.copy(randomBars = it)) }
        RandomRows(stringResource(R.string.random_beats), m.randomBeats) { app.setMute(m.copy(randomBeats = it)) }
    }
    CountInRows(c) { app.setCountIn(it) }
    Spacer(Modifier.height(12.dp))
}

@Composable
fun TrainerSheet(app: AppController, s: S) {
    Sheet(stringResource(R.string.tempo_trainer), { app.openSheet(null) }) {
        Column(Modifier.verticalScroll(rememberScrollState())) {
            TrainerRows(app, s.state.speedTrainer, s.state.mute, s.state.countIn)
        }
    }
}

@Composable
fun TimerSheet(app: AppController, s: S) {
    Sheet(stringResource(R.string.timer), { app.openSheet(null) }) {
        Column(Modifier.verticalScroll(rememberScrollState())) {
            CountInRows(s.state.countIn) { app.setCountIn(it) }
            TimerRows(s.state.timer) { app.setTimer(it) }
            Spacer(Modifier.height(12.dp))
        }
    }
}

/** 0.7.7 Fader row: a name, which plays the sound while stopped, and its slider in its colour. */
@Composable
private fun FaderRow(label: String, value: Int, color: Color, nameLabel: String?, onName: (() -> Unit)?, onValue: (Int) -> Unit) {
    Row(Modifier.fillMaxWidth().padding(start = 20.dp, end = 12.dp).heightIn(min = 52.dp), verticalAlignment = Alignment.CenterVertically) {
        Text(
            label, style = rubik(16),
            modifier = Modifier.width(120.dp).then(
                if (onName != null) Modifier.control(stringResource(R.string.help_row_label)) { onName() }.semantics { contentDescription = nameLabel ?: label }
                else Modifier,
            ).padding(vertical = 12.dp),
        )
        AppSlider(value.toFloat(), { onValue(it.roundToInt()) }, 0f..150f, label, Modifier.weight(1f), color = color)
    }
}

@Composable
fun VolumeSheet(app: AppController, s: S) {
    val st = s.state
    val pattern = st.mode == Mode.Advanced
    val names = if (pattern) listOf("A", "B", "C") else listOf(stringResource(R.string.sound_accent), stringResource(R.string.sound_beat), stringResource(R.string.sound_subdivision))
    val plays = listOf(stringResource(R.string.play_sound_accent), stringResource(R.string.play_sound_beat), stringResource(R.string.play_sound_subdivision))
    val colours = listOf(s.prefs.accentColor.color(), s.prefs.beatColor.color(), s.prefs.subdivisionColor.color())
    val values = listOf(st.mixer.accent, st.mixer.beat, st.mixer.subdivision)
    Sheet(stringResource(R.string.volume_and_mixer), { app.openSheet(null) }, action = {
        IconBtn(
            Icons.reset, stringResource(R.string.restore_mixer), { app.restoreMixer() }, help = stringResource(R.string.help_restore_mixer),
            tint = if (st.mixer.isDefault) C.disabled else C.text, iconSize = 22.dp, enabled = !st.mixer.isDefault,
        )
    }) {
        PrefRow(stringResource(R.string.mute), switch = st.muted, help = stringResource(R.string.help_mute), onSwitch = { app.setMuted(it) })
        for (i in 0 until 3) {
            FaderRow(names[i], values[i], colours[i], plays[i], { app.preview(app.soundSpec(), i) }) { v ->
                app.setFader { m -> when (i) { 0 -> m.copy(accent = v); 1 -> m.copy(beat = v); else -> m.copy(subdivision = v) } }
            }
        }
        FaderRow(stringResource(R.string.master), st.masterVolume, C.text, null, null) { app.setVolume(it) }
    }
}

@Composable
fun PolyrhythmSheet(app: AppController, s: S) {
    val start = app.pattern().size
    var a by remember { mutableStateOf(start) }
    var b by remember { mutableStateOf(if (polyFits(start, 3, null)) 3 else start) }
    var c by remember { mutableStateOf<Int?>(null) }
    fun fix() {
        if (!polyFits(a, b, null)) b = listOf(1, 2, 3, 4, 6, 8).firstOrNull { polyFits(a, it, null) } ?: a
        if (c != null && !polyFits(a, b, c)) c = null
    }
    val range = (1..16).toList()
    val colours = listOf(s.prefs.accentColor.color(), s.prefs.beatColor.color(), s.prefs.subdivisionColor.color())
    Sheet(stringResource(R.string.polyrhythm), { app.openSheet(null) }) {
        Row(Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 12.dp)) {
            Picker(stringResource(R.string.voice_a), range.filter { polyFits(it, b, c) }.map { it.toString() }, a.toString(), colours[0], Modifier.weight(1f)) { a = it.toInt(); fix() }
            Picker(stringResource(R.string.voice_b), range.filter { polyFits(a, it, c) }.map { it.toString() }, b.toString(), colours[1], Modifier.weight(1f)) { b = it.toInt(); fix() }
            Picker(stringResource(R.string.voice_c), listOf("-") + range.filter { polyFits(a, b, it) }.map { it.toString() }, c?.toString() ?: "-", colours[2], Modifier.weight(1f)) {
                c = if (it == "-") null else it.toInt(); fix()
            }
        }
        val caption = if (c == null) stringResource(R.string.poly_two, b.toString(), a.toString()) else stringResource(R.string.poly_three, b.toString(), c.toString(), a.toString())
        Text(caption, style = rubik(18), textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 4.dp))
        val k = polyClicks(a, b, c)
        Text(pluralStringResource(R.plurals.n_clicks_per_beat, k, k), style = rubik(14, color = C.text2), textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth().padding(horizontal = 20.dp))
        Text(stringResource(R.string.poly_replaces), style = rubik(14, color = C.text2), textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth().padding(20.dp))
        FilledButton(stringResource(R.string.generate), { app.generatePolyrhythm(a, b, c); app.openSheet(null) }, Modifier.padding(horizontal = 20.dp).fillMaxWidth(), enabled = polyFits(a, b, c))
    }
}

@Composable
private fun Picker(label: String, options: List<String>, value: String, colour: Color, modifier: Modifier, onPick: (String) -> Unit) {
    var open by remember { mutableStateOf(false) }
    Column(modifier, horizontalAlignment = Alignment.CenterHorizontally) {
        Text(label, style = rubik(16))
        Box {
            Text(
                value, style = rubik(30, FontWeight.Medium, colour),
                modifier = Modifier.padding(top = 6.dp).clickable { open = true }.padding(horizontal = 20.dp, vertical = 4.dp)
                    .semantics { contentDescription = "$label, $value" },
            )
            DropdownMenu(open, { open = false }, containerColor = C.menu) {
                for (o in options) DropdownMenuItem(text = { Text(o, style = rubik(18)) }, onClick = { open = false; onPick(o) })
            }
        }
    }
}

/** 1.9 BPM entry: an exact tempo typed in; out of range is clamped, not refused (TP-5). */
@Composable
fun BpmEntrySheet(app: AppController, s: S) {
    Sheet(stringResource(R.string.tempo), { app.openSheet(null) }) {
        Row(Modifier.fillMaxWidth().padding(20.dp), verticalAlignment = Alignment.CenterVertically) {
            NumberField(
                app.shownBpm(s.state).toString(), stringResource(R.string.tempo), read = { it.trim().toIntOrNull() },
                onValue = { app.setTempo(it.coerceIn(1, app.maxBpm()), shown = true, announce = true) }, width = 140.dp, autoFocus = true,
                onDone = { app.openSheet(null) },
            )
            Text(" BPM", style = rubik(20, color = C.text2))
            Spacer(Modifier.weight(1f))
            FilledButton(stringResource(R.string.done), { app.openSheet(null) })
        }
    }
}

/** 1.11 Save preset: a name, filled in; a taken name cannot be saved (ADR-0034). */
@Composable
fun SaveDialog(app: AppController) {
    val (start, loaded) = remember { app.saveName() }
    var name by remember { mutableStateOf(start) }
    val trimmed = name.trim()
    val error = when {
        trimmed.isEmpty() -> stringResource(R.string.name_empty)
        app.nameTaken(trimmed, loaded?.id) -> stringResource(R.string.name_taken_preset)
        else -> null
    }
    fun save() {
        if (error != null) return
        app.openSheet(null)
        app.savePreset(name)
    }
    AlertDialog(
        onDismissRequest = { app.openSheet(null) },
        containerColor = C.surface2,
        title = { Text(stringResource(R.string.save_preset), style = rubik(22, FontWeight.Medium)) },
        text = {
            Column {
                NameField(name, { name = it }, stringResource(R.string.name), if (trimmed.isEmpty()) null else error, autoFocus = true, onDone = ::save)
                Text(stringResource(R.string.save_helper), style = rubik(13, color = C.text2), modifier = Modifier.padding(top = 8.dp, start = 4.dp))
            }
        },
        confirmButton = { TextButton(stringResource(R.string.save), ::save, enabled = error == null) },
        dismissButton = { TextButton(stringResource(R.string.cancel), { app.openSheet(null) }) },
    )
}
