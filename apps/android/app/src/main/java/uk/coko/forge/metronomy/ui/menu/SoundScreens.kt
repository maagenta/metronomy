package uk.coko.forge.metronomy.ui.menu

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectHorizontalDragGestures
import androidx.compose.foundation.gestures.detectTapGestures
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
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.progressBarRangeInfo
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.setProgress
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import uk.coko.forge.metronomy.R
import uk.coko.forge.metronomy.app.AppController
import uk.coko.forge.metronomy.app.S
import uk.coko.forge.metronomy.app.Transport
import uk.coko.forge.metronomy.model.C4_HZ
import uk.coko.forge.metronomy.model.ColourName
import uk.coko.forge.metronomy.model.PlayRole
import uk.coko.forge.metronomy.model.Prefs
import uk.coko.forge.metronomy.model.RoleSound
import uk.coko.forge.metronomy.model.SoundGroup
import uk.coko.forge.metronomy.model.SoundSpec
import uk.coko.forge.metronomy.model.Sounds
import uk.coko.forge.metronomy.model.sameName
import uk.coko.forge.metronomy.ui.AppSlider
import uk.coko.forge.metronomy.ui.C
import uk.coko.forge.metronomy.ui.EmptyState
import uk.coko.forge.metronomy.ui.GroupHeader
import uk.coko.forge.metronomy.ui.HeaderAction
import uk.coko.forge.metronomy.ui.IconBtn
import uk.coko.forge.metronomy.ui.Icons
import uk.coko.forge.metronomy.ui.NameField
import uk.coko.forge.metronomy.ui.PlayButton
import uk.coko.forge.metronomy.ui.Sheet
import uk.coko.forge.metronomy.ui.TextButton
import uk.coko.forge.metronomy.ui.color
import uk.coko.forge.metronomy.ui.main.BeatLights
import uk.coko.forge.metronomy.ui.main.MiniGrid
import uk.coko.forge.metronomy.ui.rubik
import kotlin.math.abs
import kotlin.math.roundToInt

// The screens of the Sound group (UI-SPEC §4.4, §4.5; views 5.2.1 to 5.2.4, 5.2.13). Opening
// Preferences stopped playback, so the previews never sound over the metronome (ADR-0023).

/** 5.2.1 Sound set: Built in, My sets, and Custom; a tap chooses a set and plays it. */
@Composable
fun SoundSetScreen(app: AppController, s: S) {
    val pr = s.prefs
    var renaming by remember { mutableStateOf<String?>(null) }
    Para(stringResource(R.string.sound_set_text))
    GroupHeader(stringResource(R.string.built_in))
    for (set in Sounds.SETS) SetRow(set.name, pr.soundSet == set.id) {
        app.setPrefs { it.copy(soundSet = set.id) }
        app.preview(Sounds.spec(app.s.prefs, set.id), null)
    }
    GroupHeader(stringResource(R.string.my_sets))
    if (pr.mySets.isEmpty()) Para(stringResource(R.string.my_sets_empty), C.text2, 14)
    for (set in pr.mySets) {
        SetRow(set.name, pr.soundSet == "set.${set.id}", menu = {
            var open by remember { mutableStateOf(false) }
            Box {
                IconBtn(Icons.more, stringResource(R.string.more_options_for, set.name), { open = true }, tint = C.text, iconSize = 24.dp)
                DropdownMenu(open, { open = false }, containerColor = C.menu) {
                    DropdownMenuItem(text = { Text(stringResource(R.string.rename), style = rubik(16)) }, onClick = { open = false; renaming = set.id })
                    DropdownMenuItem(text = { Text(stringResource(R.string.copy_to_custom), style = rubik(16)) }, onClick = { open = false; app.sounds.copyToCustom(set.id) })
                    DropdownMenuItem(text = { Text(stringResource(R.string.delete), style = rubik(16)) }, onClick = { open = false; app.sounds.deleteSet(set.id) })
                }
            }
        }) {
            app.setPrefs { it.copy(soundSet = "set.${set.id}") }
            app.preview(Sounds.spec(app.s.prefs, "set.${set.id}"), null)
        }
    }
    Spacer(Modifier.height(8.dp))
    SetRow(stringResource(R.string.custom), pr.soundSet == "custom") {
        app.setPrefs { it.copy(soundSet = "custom") }
        app.preview(Sounds.customSpec(app.s.prefs), null)
    }
    Para(stringResource(R.string.custom_note), C.text2, 14)
    renaming?.let { id ->
        val set = pr.mySets.firstOrNull { it.id == id }
        if (set == null) renaming = null
        else NameDialog(stringResource(R.string.rename_set), set.name, { n -> pr.mySets.any { it.id != id && sameName(it.name, n) } }, onDismiss = { renaming = null }) { n ->
            app.sounds.renameSet(id, n)
        }
    }
}

@Composable
private fun SetRow(name: String, on: Boolean, menu: (@Composable () -> Unit)? = null, onClick: () -> Unit) {
    Row(
        Modifier.fillMaxWidth().heightIn(min = 56.dp).clickable(onClick = onClick).padding(start = 20.dp, end = 8.dp),
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        Radio(on)
        Text(name, style = rubik(18), modifier = Modifier.weight(1f), maxLines = 1, overflow = TextOverflow.Ellipsis)
        menu?.invoke()
    }
}

/** A dialog that asks for a name, unique where `taken` says (5.2.1.1, 5.2.2.1). */
@Composable
fun NameDialog(title: String, start: String, taken: (String) -> Boolean, helper: String? = null, onDismiss: () -> Unit, onSave: (String) -> Unit) {
    var name by remember { mutableStateOf(start) }
    val trimmed = name.trim()
    val error = when {
        trimmed.isEmpty() -> stringResource(R.string.name_empty)
        taken(trimmed) -> stringResource(R.string.name_taken_set)
        else -> null
    }
    AlertDialog(
        onDismissRequest = onDismiss, containerColor = C.surface2,
        title = { Text(title, style = rubik(22, FontWeight.Medium)) },
        text = {
            Column {
                NameField(name, { name = it }, stringResource(R.string.name), if (trimmed.isEmpty()) null else error, autoFocus = true)
                if (helper != null) Text(helper, style = rubik(13, color = C.text2), modifier = Modifier.padding(top = 8.dp))
            }
        },
        confirmButton = { TextButton(stringResource(R.string.save), { if (error == null) { onSave(trimmed); onDismiss() } }, enabled = error == null) },
        dismissButton = { TextButton(stringResource(R.string.cancel), onDismiss) },
    )
}

/** 5.2.2 Custom sound: for each role, its sound, its pitch and its length. */
@Composable
fun CustomSoundScreen(app: AppController, s: S) {
    val pr = s.prefs
    var saving by remember { mutableStateOf(false) }
    var choosing by remember { mutableStateOf<Int?>(null) }
    Frame(app, stringResource(R.string.custom_sound), action = {
        HeaderAction(stringResource(R.string.save_as_set)) { saving = true }
    }) {
        Para(stringResource(R.string.custom_sound_text))
        val colours = listOf(pr.accentColor, pr.beatColor, pr.subdivisionColor)
        val names = listOf(stringResource(R.string.sound_accent), stringResource(R.string.sound_beat), stringResource(R.string.sound_subdivision))
        for (i in 0..2) RoleBlock(app, pr, i, names[i], colours[i]) { choosing = i }
    }
    if (saving) {
        NameDialog(stringResource(R.string.save_as_set), "", { n -> pr.mySets.any { sameName(it.name, n) } }, stringResource(R.string.save_set_helper), onDismiss = { saving = false }) { n ->
            app.sounds.saveSet(n)
        }
    }
    choosing?.let { role -> SoundsSheet(app, pr, role) { choosing = null } }
}

private fun roleOf(pr: Prefs, i: Int): RoleSound = when (i) {
    0 -> RoleSound(pr.customAccentSound, pr.customAccentHz, pr.customAccentLengthMs)
    1 -> RoleSound(pr.customBeatSound, pr.customBeatHz, pr.customBeatLengthMs)
    else -> RoleSound(pr.customSubdivisionSound, pr.customSubdivisionHz, pr.customSubdivisionLengthMs)
}

private fun Prefs.withRole(i: Int, r: RoleSound): Prefs = when (i) {
    0 -> copy(customAccentSound = r.sound, customAccentHz = r.hz, customAccentLengthMs = r.lengthMs)
    1 -> copy(customBeatSound = r.sound, customBeatHz = r.hz, customBeatLengthMs = r.lengthMs)
    else -> copy(customSubdivisionSound = r.sound, customSubdivisionHz = r.hz, customSubdivisionLengthMs = r.lengthMs)
}

private fun soundName(pr: Prefs, id: String): String =
    Sounds.builtIn(id)?.name ?: pr.mySounds.firstOrNull { "user.${it.id}" == id }?.name ?: "Woodblock"

@Composable
private fun RoleBlock(app: AppController, pr: Prefs, i: Int, name: String, colour: ColourName, onChoose: () -> Unit) {
    val role = roleOf(pr, i)
    val sound = Sounds.resolve(pr, role.sound)
    val base = Sounds.baseOf(pr, sound)
    val (lo, hi) = Sounds.playableRange(base)
    var pitch by remember(sound, role.hz) { mutableFloatStateOf(role.hz.coerceIn(lo, hi).toFloat()) }
    var length by remember(sound, role.lengthMs) { mutableIntStateOf(role.lengthMs) }
    var full by remember(sound) { mutableIntStateOf(0) }
    LaunchedEffect(sound) { full = app.engine.soundLengthMs(sound) }
    fun commit(r: RoleSound) = app.setPrefs { it.withRole(i, r) }
    fun play() {
        val r = PlayRole(sound, pitch.toDouble(), length, base)
        app.preview(SoundSpec(r, r, r), 1)
    }
    val roleLabel = stringResource(R.string.role_sound, name)
    Column(Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 12.dp)) {
        Text(name, style = rubik(18, FontWeight.Medium))
        Row(Modifier.fillMaxWidth().padding(top = 8.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            Row(
                Modifier.weight(1f).height(52.dp).clip(RoundedCornerShape(4.dp)).border(1.dp, C.outline, RoundedCornerShape(4.dp)).clickable(onClick = onChoose)
                    .semantics { contentDescription = roleLabel + ", " + soundName(pr, sound) },
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Box(Modifier.width(6.dp).height(52.dp).background(colour.color()))
                Text(soundName(pr, sound), style = rubik(17), modifier = Modifier.padding(start = 14.dp).weight(1f), maxLines = 1)
                Icon(Icons.chevronDown, null, Modifier.padding(end = 8.dp).size(20.dp), tint = C.text2)
            }
            PlayButton(false, stringResource(R.string.play_role, name.lowercase()), null, ::play, size = 52.dp)
        }
        // The pitch: C1 to C9, a notch at the sound's base that catches the knob (ADR-0066).
        val atBase = abs(pitch - base) < 0.01
        Text(
            Sounds.pitchText(pitch.toDouble()) + if (atBase) " · " + stringResource(R.string.as_recorded) else "",
            style = rubik(15, color = C.blue), modifier = Modifier.padding(top = 14.dp),
        )
        PitchSlider(pitch.toDouble(), base, colour.color(), stringResource(R.string.pitch_of, name), { pitch = it.toFloat() }, { app.vibration.tick() }) {
            val v = pitch.toDouble().coerceIn(lo, hi)
            pitch = v.toFloat()
            commit(role.copy(sound = sound, hz = v))
        }
        Row(Modifier.fillMaxWidth()) {
            Text(Sounds.pitchText(Sounds.SCALE_MIN_HZ), style = rubik(12, color = C.text2), modifier = Modifier.weight(1f))
            Text(Sounds.pitchText(Sounds.SCALE_MAX_HZ), style = rubik(12, color = C.text2))
        }
        Text(stringResource(R.string.pitch_recorded, Sounds.pitchText(base)), style = rubik(13, color = C.text2))
        Text(stringResource(R.string.playable_range, Sounds.pitchText(lo), Sounds.pitchText(hi)), style = rubik(13, color = C.text2))
        // The length: 5 ms to uncut, at the right end (ADR-0029).
        val top = maxOf(full, 6)
        val pos = if (length == 0) top else length.coerceIn(5, top)
        Text(
            if (length == 0) stringResource(R.string.length_uncut, full) else "$length ms",
            style = rubik(15, color = C.blue), modifier = Modifier.padding(top = 12.dp),
        )
        AppSlider(
            pos.toFloat(), { v -> val n = v.roundToInt(); length = if (n >= top) 0 else n.coerceAtLeast(5) }, 5f..top.toFloat(),
            stringResource(R.string.length_of, name), color = colour.color(),
            onDone = { commit(role.copy(sound = sound, hz = pitch.toDouble(), lengthMs = length)) },
        )
    }
}

/** The pitch slider: every octave the same width, C1 to C9, and a notch at the base that holds the
 *  knob within 6 dp while it is dragged, with a short buzz. Nothing sounds while it moves. */
@Composable
private fun PitchSlider(hz: Double, base: Double, colour: Color, label: String, onMove: (Double) -> Unit, onCatch: () -> Unit, onDone: () -> Unit) {
    val density = LocalDensity.current
    val catch = with(density) { 6.dp.toPx() }
    var caught by remember { mutableStateOf(false) }
    val cents = Sounds.scaleCents(hz).toFloat()
    val baseCents = Sounds.scaleCents(base).toFloat()
    Box(
        Modifier.fillMaxWidth().height(44.dp)
            .semantics {
                contentDescription = label
                progressBarRangeInfo = ProgressBarRangeInfo(cents, 0f..Sounds.SCALE_CENTS.toFloat())
                setProgress { v -> onMove(Sounds.scaleHz(v.toDouble())); onDone(); true }
            }
            .pointerInput(base) {
                fun at(x: Float): Double {
                    val w = size.width.toFloat()
                    val baseX = baseCents / Sounds.SCALE_CENTS * w
                    if (abs(x - baseX) <= catch) {
                        if (!caught) { caught = true; onCatch() }
                        return base
                    }
                    caught = false
                    return Sounds.scaleHz((x / w).coerceIn(0f, 1f) * Sounds.SCALE_CENTS.toDouble())
                }
                detectHorizontalDragGestures(onDragEnd = onDone) { change, _ -> onMove(at(change.position.x)) }
            }
            .pointerInput(base) {
                detectTapGestures { o ->
                    val w = size.width.toFloat()
                    val baseX = baseCents / Sounds.SCALE_CENTS * w
                    onMove(if (abs(o.x - baseX) <= catch) base else Sounds.scaleHz((o.x / w).coerceIn(0f, 1f) * Sounds.SCALE_CENTS.toDouble()))
                    onDone()
                }
            },
    ) {
        Canvas(Modifier.fillMaxSize()) {
            val y = size.height / 2
            val x = cents / Sounds.SCALE_CENTS * size.width
            val bx = baseCents / Sounds.SCALE_CENTS * size.width
            val onBase = abs(hz - base) < 0.01
            drawLine(Color(0xFF5A5A58), Offset(0f, y), Offset(size.width, y), 4.dp.toPx())
            drawLine(colour, Offset(0f, y), Offset(x, y), 4.dp.toPx())
            drawLine(if (onBase) colour else C.text2, Offset(bx, y - 10.dp.toPx()), Offset(bx, y + 10.dp.toPx()), 2.dp.toPx())
            if (onBase) drawCircle(colour.copy(alpha = 0.35f), 16.dp.toPx(), Offset(x, y))
            drawCircle(colour, 10.dp.toPx(), Offset(x, y))
        }
    }
}

/** The sounds, in three groups: a tap chooses one and plays it; the sheet stays open. */
@Composable
private fun SoundsSheet(app: AppController, pr: Prefs, role: Int, onClose: () -> Unit) {
    val current = Sounds.resolve(pr, roleOf(pr, role).sound)
    Sheet(stringResource(R.string.role_sound, listOf(stringResource(R.string.sound_accent), stringResource(R.string.sound_beat), stringResource(R.string.sound_subdivision))[role]), onClose) {
        Column(Modifier.heightIn(max = 560.dp).verticalScroll(rememberScrollState())) {
            Para(stringResource(R.string.sounds_sheet_text_touch), C.text2, 14)
            fun choose(id: String) {
                val base = Sounds.baseOf(app.s.prefs, id)
                app.setPrefs { it.withRole(role, RoleSound(id, base, 0)) }
                val r = PlayRole(id, base, 0, base)
                app.preview(SoundSpec(r, r, r), 1)
            }
            if (pr.mySounds.isNotEmpty()) {
                GroupHeader(stringResource(R.string.my_sounds))
                for (m in pr.mySounds) SetRow(m.name, current == "user.${m.id}") { choose("user.${m.id}") }
            }
            GroupHeader(stringResource(R.string.group_metronome))
            for (b in Sounds.all.filter { it.group == SoundGroup.Metronome }) SetRow(b.name, current == b.id) { choose(b.id) }
            GroupHeader(stringResource(R.string.group_drum_kit))
            for (b in Sounds.all.filter { it.group == SoundGroup.Drums }) SetRow(b.name, current == b.id) { choose(b.id) }
        }
    }
}

/** 5.2.13 My sounds: the user's own Ogg Vorbis files. */
@Composable
fun MySoundsScreen(app: AppController, s: S) {
    val pr = s.prefs
    var error by remember { mutableStateOf<Pair<String, String>?>(null) }
    var pitchOf by remember { mutableStateOf<String?>(null) }
    val pick = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if (uri != null) {
            error = null
            app.sounds.add(uri) { name, why -> if (why != null) error = (name ?: "") to why }
        }
    }
    val addSound = stringResource(R.string.add_sound)
    Box(Modifier.fillMaxSize()) {
        Frame(app, stringResource(R.string.my_sounds)) {
            Para(stringResource(R.string.my_sounds_text))
            Para(stringResource(R.string.my_sounds_limits), C.text2, 14)
            error?.let { (name, why) ->
                Column(Modifier.padding(horizontal = 20.dp, vertical = 6.dp)) {
                    Text(name, style = rubik(15, FontWeight.Medium, C.error))
                    Text(why, style = rubik(14, color = C.error))
                    Text(stringResource(R.string.nothing_added), style = rubik(14, color = C.text2))
                }
            }
            if (pr.mySounds.isEmpty()) EmptyState(Icons.presetsEmpty, stringResource(R.string.no_sounds), stringResource(R.string.no_sounds_text_touch))
            for (m in pr.mySounds) {
                Row(Modifier.fillMaxWidth().heightIn(min = 64.dp).padding(start = 20.dp, end = 8.dp), verticalAlignment = Alignment.CenterVertically) {
                    Column(Modifier.weight(1f)) {
                        Text(m.name, style = rubik(18), maxLines = 1, overflow = TextOverflow.Ellipsis)
                        Text("${m.lengthMs} ms · " + stringResource(R.string.pitch_recorded, Sounds.pitchText(m.baseHz)), style = rubik(14, color = C.text2))
                    }
                    IconBtn(Icons.playSmall, stringResource(R.string.play_name, m.name), {
                        val r = PlayRole("user.${m.id}", m.baseHz, 0, m.baseHz)
                        app.preview(SoundSpec(r, r, r), 1)
                    }, tint = C.text, iconSize = 22.dp)
                    IconBtn(Icons.sliders, stringResource(R.string.set_pitch_name, m.name), { pitchOf = m.id }, tint = C.text, iconSize = 22.dp)
                    IconBtn(Icons.trash, stringResource(R.string.delete_name, m.name), { app.sounds.delete(m.id) }, tint = C.text, iconSize = 22.dp)
                }
            }
            Spacer(Modifier.height(96.dp))
        }
        Box(
            Modifier.align(Alignment.BottomEnd).padding(24.dp).size(56.dp).clip(RoundedCornerShape(16.dp)).background(C.blue)
                .clickable { pick.launch(arrayOf("audio/ogg", "application/ogg", "audio/*", "*/*")) }
                .semantics { contentDescription = addSound },
            contentAlignment = Alignment.Center,
        ) { Icon(Icons.add, null, Modifier.size(28.dp), tint = C.inkDeep) }
    }
    pitchOf?.let { id ->
        val m = pr.mySounds.firstOrNull { it.id == id }
        if (m == null) pitchOf = null else RecordedPitchDialog(m.baseHz, { pitchOf = null }) { app.sounds.setBase(id, it); pitchOf = null }
    }
}

/** The Recorded pitch sheet: 20 Hz to 8 kHz on a log scale, with Cancel and Save. */
@Composable
private fun RecordedPitchDialog(start: Double, onCancel: () -> Unit, onSave: (Double) -> Unit) {
    val lo = kotlin.math.ln(20.0)
    val hi = kotlin.math.ln(8000.0)
    var t by remember { mutableFloatStateOf(((kotlin.math.ln(start.coerceIn(20.0, 8000.0)) - lo) / (hi - lo)).toFloat()) }
    val hz = kotlin.math.exp(lo + t * (hi - lo))
    AlertDialog(
        onDismissRequest = onCancel, containerColor = C.surface2,
        title = { Text(stringResource(R.string.recorded_pitch), style = rubik(22, FontWeight.Medium)) },
        text = {
            Column {
                Text(Sounds.pitchText(hz), style = rubik(28, color = C.blue))
                AppSlider(t, { t = it }, 0f..1f, stringResource(R.string.recorded_pitch))
                Text(stringResource(R.string.recorded_pitch_text), style = rubik(14, color = C.text2))
            }
        },
        confirmButton = { TextButton(stringResource(R.string.save), { onSave((hz * 100).roundToInt() / 100.0) }) },
        dismissButton = { TextButton(stringResource(R.string.cancel), onCancel) },
    )
}

/** 5.2.3 Audio latency: the output in use, its offset, and Play beside the slider (EN-5). */
@Composable
fun LatencyScreen(app: AppController, s: S) {
    val pr = s.prefs
    val value = app.latencyOffset(pr)
    val playing = s.transport != Transport.Idle
    val output = outputName(app.outputKind)
    Column(Modifier.padding(horizontal = 20.dp, vertical = 16.dp)) {
        Text(output, style = rubik(15, color = C.text2))
        Text((if (value > 0) "+" else "") + "$value ms", style = rubik(40, color = C.blue), modifier = Modifier.padding(vertical = 8.dp))
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(16.dp)) {
            AppSlider(value.toFloat(), { v ->
                val n = ((v / 5).roundToInt() * 5).coerceIn(-200, 500)
                app.setPrefs {
                    when (app.outputKind) {
                        uk.coko.forge.metronomy.audio.OutputKind.SPEAKER -> it.copy(latencyOffsetSpeakerMs = n)
                        uk.coko.forge.metronomy.audio.OutputKind.WIRED -> it.copy(latencyOffsetWiredMs = n)
                        uk.coko.forge.metronomy.audio.OutputKind.BLUETOOTH -> it.copy(latencyOffsetBluetoothMs = n)
                    }
                }
            }, -200f..500f, stringResource(R.string.latency_offset), Modifier.weight(1f))
            PlayButton(playing, stringResource(if (playing) R.string.stop else R.string.play), null, { app.playStop() })
        }
        Row(Modifier.fillMaxWidth().padding(end = 82.dp)) {
            Text("−200 ms", style = rubik(12, color = C.text2), modifier = Modifier.weight(1f))
            Text("+500 ms", style = rubik(12, color = C.text2))
        }
    }
    Box(Modifier.padding(16.dp).fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(C.surface).padding(vertical = 12.dp)) {
        BeatLights(app.pattern(), pr, app.visual, onTap = null)
    }
    Para(stringResource(R.string.latency_text_a))
    Para(stringResource(R.string.latency_text_phone, output), C.text2, 14)
}

/** 5.2.4 Sound colours: the colour of each sound wherever it shows. */
@Composable
fun ColoursScreen(app: AppController, s: S) {
    val pr = s.prefs
    var picking by remember { mutableStateOf<Int?>(null) }
    Para(stringResource(R.string.sound_colours_text))
    val names = listOf(stringResource(R.string.sound_accent), stringResource(R.string.sound_beat), stringResource(R.string.sound_subdivision))
    val values = listOf(pr.accentColor, pr.beatColor, pr.subdivisionColor)
    for (i in 0..2) {
        Row(
            Modifier.fillMaxWidth().heightIn(min = 60.dp).clickable { picking = i }.padding(horizontal = 20.dp),
            verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Text(names[i], style = rubik(18), modifier = Modifier.weight(1f))
            Text(colourName(values[i]), style = rubik(15, color = C.text3))
            Swatch(values[i])
        }
    }
    Column(Modifier.padding(16.dp).fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(C.surface).padding(vertical = 16.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        BeatLights(listOf(listOf(1), listOf(2), listOf(2), listOf(2)), pr, app.visual, onTap = null)
        Spacer(Modifier.height(16.dp))
        MiniGrid(listOf(listOf(1, 4), listOf(2, 4), listOf(2, 4), listOf(2, 4)), pr, app.visual, maxHeight = 60.dp)
    }
    picking?.let { i ->
        AlertDialog(
            onDismissRequest = { picking = null }, containerColor = C.surface2,
            title = { Text(names[i], style = rubik(22, FontWeight.Medium)) },
            text = {
                Column {
                    for (c in ColourName.entries) {
                        Row(
                            Modifier.fillMaxWidth().heightIn(min = 52.dp).clickable {
                                app.setPrefs { when (i) { 0 -> it.copy(accentColor = c); 1 -> it.copy(beatColor = c); else -> it.copy(subdivisionColor = c) } }
                                picking = null
                            },
                            verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(16.dp),
                        ) {
                            Radio(c == values[i])
                            Swatch(c)
                            Text(colourName(c), style = rubik(17))
                        }
                    }
                }
            },
            confirmButton = { TextButton(stringResource(R.string.cancel), { picking = null }) },
        )
    }
}

