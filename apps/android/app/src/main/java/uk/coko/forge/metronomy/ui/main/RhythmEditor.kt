package uk.coko.forge.metronomy.ui.main

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.gestures.animateScrollBy
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.flow.distinctUntilChanged
import uk.coko.forge.metronomy.R
import uk.coko.forge.metronomy.app.AppController
import uk.coko.forge.metronomy.app.S
import uk.coko.forge.metronomy.app.Sheet
import uk.coko.forge.metronomy.app.Transport
import uk.coko.forge.metronomy.model.A
import uk.coko.forge.metronomy.model.B
import uk.coko.forge.metronomy.model.C as CBit
import uk.coko.forge.metronomy.ui.C
import uk.coko.forge.metronomy.ui.IconBtn
import uk.coko.forge.metronomy.ui.Icons
import uk.coko.forge.metronomy.ui.color
import uk.coko.forge.metronomy.ui.control
import uk.coko.forge.metronomy.ui.rubik

private val CELL = 38.dp
private val GAP = 4.dp
private val BEAT_GAP = 14.dp
private val LABEL = 40.dp

/**
 * 2.1 Rhythm editor (UI-SPEC §4.1): three rows, A accent, B beat, C subdivision, each in its sound
 * colour, and one column per slot, grouped by beat. Always one line: it scrolls sideways with the
 * A/B/C labels pinned, and follows the playhead a beat group at a time while playing, until the
 * user scrolls by hand.
 */
@Composable
fun RhythmEditor(app: AppController, s: S, overEditor: Boolean) {
    val pattern = app.pattern()
    val playing = s.transport != Transport.Idle
    val scroll = rememberScrollState()
    val density = LocalDensity.current
    val beatWidths = pattern.map { CELL * it.size + GAP * (it.size - 1) + BEAT_GAP }
    var following by remember { mutableStateOf(true) }
    var auto by remember { mutableStateOf(false) }
    val colours = listOf(s.prefs.accentColor.color(), s.prefs.beatColor.color(), s.prefs.subdivisionColor.color())
    val names = listOf(stringResource(R.string.sound_accent_lower), stringResource(R.string.sound_beat_lower), stringResource(R.string.sound_subdivision_lower))
    val on = stringResource(R.string.on)
    val plays = listOf(stringResource(R.string.play_sound_accent), stringResource(R.string.play_sound_beat), stringResource(R.string.play_sound_subdivision))
    val off = stringResource(R.string.off)

    LaunchedEffect(playing) { if (playing) following = true }
    // A scroll by hand while playing stops the following (UI-SPEC §4.1).
    LaunchedEffect(scroll) {
        snapshotFlow { scroll.isScrollInProgress }.distinctUntilChanged().collect { inProgress ->
            if (inProgress && !auto && playing) following = false
        }
    }

    Column(Modifier.fillMaxSize()) {
        Row(Modifier.fillMaxWidth().padding(start = 12.dp, end = 4.dp, top = 8.dp), verticalAlignment = Alignment.CenterVertically) {
            IconBtn(Icons.reset, stringResource(R.string.reset), { app.reset() }, help = stringResource(R.string.help_editor_reset), tint = C.text2, iconSize = 30.dp)
            IconBtn(Icons.mixer, stringResource(R.string.mixer), { app.openSheet(Sheet.Volume) }, help = stringResource(R.string.help_mixer), tint = C.text2, iconSize = 30.dp)
            Spacer(Modifier.weight(1f))
            if (!overEditor) {
                IconBtn(Icons.close, stringResource(R.string.close_rhythm_editor), { app.updateUi { it.copy(editor = false) } }, help = stringResource(R.string.help_editor_close), tint = C.text2)
            }
        }
        BoxWithConstraints(Modifier.weight(1f).fillMaxWidth(), contentAlignment = Alignment.Center) {
            val viewport = maxWidth - LABEL
            // Following the playhead: when it reaches the last beat fully in view, that beat becomes
            // the first shown; when the bar starts again, back to beat 1.
            LaunchedEffect(pattern, viewport) {
                snapshotFlow { app.visual.playheadBeat.intValue }.collect { beat ->
                    if (!following || beat < 0) return@collect
                    val starts = beatWidths.runningFold(0.dp) { acc, w -> acc + w }
                    val left = with(density) { scroll.value.toDp() }
                    val right = left + viewport
                    val beatStart = starts[beat]
                    val beatEnd = starts[beat + 1]
                    val lastVisible = (0 until pattern.size).lastOrNull { starts[it + 1] <= right + 0.5.dp } ?: 0
                    val target = when {
                        beat == 0 && left > 0.dp -> 0.dp
                        beat >= lastVisible && beatEnd > right - 1.dp || beatStart < left -> beatStart
                        else -> null
                    }
                    if (target != null) {
                        auto = true
                        scroll.animateScrollBy(with(density) { target.toPx() } - scroll.value)
                        auto = false
                    }
                    // Back in view after a scroll by hand: following again.
                }
            }
            LaunchedEffect(Unit) {
                snapshotFlow { app.visual.playheadBeat.intValue }.collect { beat ->
                    if (following || beat < 0) return@collect
                    val starts = beatWidths.runningFold(0.dp) { acc, w -> acc + w }
                    val left = with(density) { scroll.value.toDp() }
                    if (starts[beat] >= left && starts[beat + 1] <= left + viewport) following = true
                }
            }
            Row(Modifier.fillMaxWidth()) {
                // The labels, pinned at the left, in the colour of what is behind the grid.
                Column(Modifier.width(LABEL).background(C.ink).padding(top = 32.dp)) {
                    listOf("A", "B", "C").forEachIndexed { r, letter ->
                        val type = r
                        Box(
                            Modifier.size(LABEL, CELL + GAP).control(stringResource(R.string.help_row_label)) {
                                app.preview(app.soundSpec(), type)
                            }.semantics {
                                contentDescription = plays[r]
                            },
                            contentAlignment = Alignment.Center,
                        ) { Text(letter, style = rubik(20, FontWeight.Medium, C.text)) }
                    }
                }
                Row(Modifier.horizontalScroll(scroll)) {
                    pattern.forEachIndexed { b, beat ->
                        Column(
                            Modifier.drawBehind {
                                if (b < pattern.size - 1) {
                                    val x = size.width - BEAT_GAP.toPx() / 2
                                    drawLine(C.line, Offset(x, 32.dp.toPx()), Offset(x, size.height), 1.dp.toPx())
                                }
                            }.padding(end = BEAT_GAP),
                        ) {
                            Text("${b + 1}", style = rubik(18, FontWeight.Medium), modifier = Modifier.padding(start = 4.dp).height(32.dp))
                            Box {
                                Column(verticalArrangement = Arrangement.spacedBy(GAP)) {
                                    for (r in 0 until 3) {
                                        val bit = listOf(A, B, CBit)[r]
                                        Row(horizontalArrangement = Arrangement.spacedBy(GAP)) {
                                            beat.forEachIndexed { c, cell ->
                                                val active = cell and bit != 0
                                                val said = stringResource(R.string.grid_cell, b + 1, c + 1, names[r])
                                                Box(
                                                    Modifier.size(CELL).clip(RoundedCornerShape(3.dp))
                                                        .background(if (active) colours[r] else Color.Transparent)
                                                        .border(1.dp, if (active) Color.White.copy(alpha = 0.5f) else Color(0xFF9A9A9A), RoundedCornerShape(3.dp))
                                                        .control(null, role = Role.Switch) { app.toggleCell(b, c, bit) }
                                                        .semantics { contentDescription = said; stateDescription = if (active) on else off },
                                                )
                                            }
                                        }
                                    }
                                }
                                // The playhead on the column being played.
                                Box(
                                    Modifier.matchParentSize().drawBehind {
                                        val col = app.visual.column.intValue
                                        val first = pattern.take(b).sumOf { it.size }
                                        if (col in first until first + beat.size) {
                                            val i = col - first
                                            val x = i * (CELL + GAP).toPx() - 2.dp.toPx()
                                            drawRoundRect(
                                                C.text, Offset(x, -2.dp.toPx()), Size(CELL.toPx() + 4.dp.toPx(), size.height + 4.dp.toPx()),
                                                CornerRadius(5.dp.toPx()), style = Stroke(2.dp.toPx()),
                                            )
                                        }
                                    },
                                )
                            }
                        }
                    }
                    Spacer(Modifier.width(maxOf(0.dp, viewport - (beatWidths.lastOrNull() ?: 0.dp))))
                }
            }
        }
        CollapsedControls(app, s, onUp = { if (overEditor) app.back() else app.updateUi { it.copy(editor = false) } })
    }
}
