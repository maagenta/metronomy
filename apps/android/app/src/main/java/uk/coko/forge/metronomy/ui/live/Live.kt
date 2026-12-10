package uk.coko.forge.metronomy.ui.live

import androidx.compose.foundation.background
import androidx.compose.foundation.border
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
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import uk.coko.forge.metronomy.R
import uk.coko.forge.metronomy.app.AppController
import uk.coko.forge.metronomy.app.S
import uk.coko.forge.metronomy.app.Sheet
import uk.coko.forge.metronomy.app.Transport
import uk.coko.forge.metronomy.model.Format
import uk.coko.forge.metronomy.model.MICRO
import uk.coko.forge.metronomy.model.Mode
import uk.coko.forge.metronomy.model.standardPattern
import uk.coko.forge.metronomy.model.tryParse
import uk.coko.forge.metronomy.ui.C
import uk.coko.forge.metronomy.ui.EmptyState
import uk.coko.forge.metronomy.ui.IconBtn
import uk.coko.forge.metronomy.ui.Icons
import uk.coko.forge.metronomy.ui.ScreenHeader
import uk.coko.forge.metronomy.ui.Sheet as SheetFrame
import uk.coko.forge.metronomy.ui.control
import uk.coko.forge.metronomy.ui.library.ItemRow
import uk.coko.forge.metronomy.ui.library.PauseRow
import uk.coko.forge.metronomy.ui.library.editSetlist
import uk.coko.forge.metronomy.ui.main.BeatLights
import uk.coko.forge.metronomy.ui.main.MiniGrid
import uk.coko.forge.metronomy.ui.rubik
import kotlin.math.roundToInt

/**
 * Live mode (UI-SPEC §6, view 4.5): the one screen made to be read at two metres under stage
 * lights. The item, its beat display, Bar and Beat large, the song and setlist times, and five
 * keys across the foot: previous, play/pause, stop, stop setlist, next. The items are in the
 * Setlist sheet (4.5.6), with the pause between items fixed at its top.
 */
@Composable
fun LiveScreen(app: AppController, s: S) {
    val live = s.ui.live ?: return
    val setlist = app.live.setlist()
    val items = app.live.presets()
    val p = items.getOrNull(live.index)
    androidx.activity.compose.BackHandler { app.live.close() }
    Column(Modifier.fillMaxSize()) {
        ScreenHeader(setlist?.name.orEmpty(), stringResource(R.string.back), { app.live.close() }) {
            if (items.isNotEmpty()) IconBtn(Icons.setlist, stringResource(R.string.setlist), { app.openSheet(Sheet.LiveSetlist) }, tint = C.text, iconSize = 28.dp)
        }
        if (p == null) {
            EmptyState(
                Icons.setlistsEmpty, stringResource(R.string.setlist_no_presets), stringResource(R.string.setlist_no_presets_text),
                stringResource(R.string.add_presets), { app.live.close(); app.editSetlist(live.setlistId) }, Modifier.fillMaxWidth().weight(1f),
            )
            return@Column
        }
        val tr = s.transport
        val playing = tr == Transport.Playing || tr == Transport.Waiting
        val countIn = app.visual.countIn.value
        val waitLeft = app.live.waitLeft()
        val pattern = tryParse(p.pattern) ?: standardPattern()
        val bpm = (p.tempo.toDouble() / MICRO * s.state.tempoPercent / 100).roundToInt()
        val nameSize = when { p.name.length <= 18 -> 32; p.name.length <= 21 -> 28; p.name.length <= 25 -> 24; else -> 22 }
        val itemOf = stringResource(R.string.item_of, (live.index + 1).toString(), items.size.toString())
        Column(Modifier.weight(1f).fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally) {
            Text(
                "${live.index + 1} / ${items.size}", style = rubik(16, color = C.text2),
                modifier = Modifier.padding(top = 12.dp).semantics { contentDescription = itemOf },
            )
            Text(p.name, style = rubik(nameSize, FontWeight.Medium), maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.padding(horizontal = 24.dp, vertical = 4.dp))
            Text("$bpm bpm, " + pluralStringResource(R.plurals.beats_per_bar, pattern.size, pattern.size), style = rubik(18, color = C.text3))
            Spacer(Modifier.height(24.dp))
            // Live mode follows the item heard: its pattern, not the main screen's.
            if (p.mode == Mode.Advanced) MiniGrid(pattern, s.prefs, app.visual, maxHeight = 120.dp)
            else BeatLights(pattern, s.prefs, app.visual, onTap = null)
            Spacer(Modifier.weight(1f))
            // Bar and Beat, always, large; Next in or the count-in in Beat's place.
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceEvenly) {
                Counter(stringResource(R.string.bar), if (waitLeft != null) "1" else app.visual.bar.longValue.toString(), 90)
                when {
                    waitLeft != null -> Counter(stringResource(R.string.next_in), Format.field(waitLeft.toLong()), 56, C.blue)
                    countIn != null -> Counter(stringResource(R.string.count_in), countIn, 90, C.yellow)
                    else -> Counter(stringResource(R.string.beat), app.visual.beatNo.intValue.toString(), 90)
                }
            }
            Spacer(Modifier.weight(1f))
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceEvenly) {
                val song = if (waitLeft != null || tr == Transport.Idle) 0 else app.visual.elapsed.longValue
                val run = if (tr == Transport.Idle || waitLeft != null) 0 else app.visual.runElapsed.longValue
                Counter(stringResource(R.string.song), Format.clock(song), 40)
                Counter(stringResource(R.string.setlist), Format.clock(live.setlistSeconds + run), 40, C.text3)
            }
        }
        Row(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 28.dp), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            val queuedBack = live.queued != null && live.queued < live.index
            val queuedOn = live.queued != null && live.queued > live.index
            Key(Icons.previous, stringResource(R.string.previous_item), stringResource(R.string.help_live_previous), off = live.index == 0, queued = queuedBack, iconSize = 32) { app.live.previous() }
            Key(
                if (playing) Icons.pause else Icons.play,
                stringResource(if (countIn != null) R.string.pause_not_in_count_in else if (playing) R.string.pause else R.string.play),
                stringResource(if (playing) R.string.help_live_pause else R.string.help_live_play),
                fill = C.play, off = countIn != null && tr == Transport.Playing, iconSize = if (playing) 32 else 24,
            ) { app.live.pauseResume() }
            Key(Icons.stop, stringResource(R.string.stop_item), stringResource(R.string.help_live_stop), iconSize = 22) { app.live.stop() }
            Key(Icons.stopSetlist, stringResource(R.string.stop_setlist), stringResource(R.string.help_live_stop_setlist), iconSize = 30) { app.live.stopSetlist() }
            Key(Icons.next, stringResource(R.string.next_item), stringResource(R.string.help_live_next), off = live.index >= items.size - 1, queued = queuedOn, iconSize = 32) { app.live.next() }
        }
    }
}

@Composable
private fun Counter(label: String, value: String, size: Int, color: Color = C.text) {
    Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.semantics(mergeDescendants = true) {}) {
        Text(label, style = rubik(16, color = C.text3))
        Text(value, style = rubik(size, FontWeight.Light, color), textAlign = TextAlign.Center, maxLines = 1)
    }
}

/** 0.4.7 Live transport: one key of five, 72 high; play/pause in the accent colour. */
@Composable
private fun androidx.compose.foundation.layout.RowScope.Key(
    icon: ImageVector, label: String, help: String, fill: Color? = null, off: Boolean = false, queued: Boolean = false, iconSize: Int,
    onClick: () -> Unit,
) {
    val color = when {
        off && fill == null -> C.disabled
        queued -> C.blue
        fill != null -> Color.White
        else -> C.text
    }
    // Off, the filled key is dimmed through its colours, not a layer.
    val dim = if (off && fill != null) 0.45f else 1f
    Box(
        Modifier.weight(1f).height(72.dp).clip(RoundedCornerShape(16.dp)).background((fill ?: C.current).copy(alpha = dim))
            .then(if (queued) Modifier.border(3.dp, C.blue, RoundedCornerShape(16.dp)) else Modifier)
            .control(help, enabled = !off, onClick = onClick)
            .semantics { contentDescription = label },
        contentAlignment = Alignment.Center,
    ) { Icon(icon, null, Modifier.size(iconSize.dp), tint = color.copy(alpha = color.alpha * dim)) }
}

/** 4.5.6 Setlist: the pause between items, fixed at the top, and every item, the current one
 *  highlighted; a tap on a row jumps to it, and that is all a row does (UI-SPEC §6). */
@Composable
fun LiveSetlistSheet(app: AppController, s: S) {
    val live = s.ui.live ?: return
    val setlist = app.live.setlist() ?: return
    val items = app.live.presets()
    var editing by remember { mutableStateOf(false) }
    SheetFrame(stringResource(R.string.setlist), { app.openSheet(null) }) {
        Box(Modifier.fillMaxWidth().background(C.surface2)) {
            PauseRow(setlist.pauseBetweenItemsSeconds, editing, { editing = it }) { app.setPause(setlist.id, it) }
        }
        Box(Modifier.fillMaxWidth().height(1.dp).background(C.current))
        Column(Modifier.heightIn(max = 520.dp).verticalScroll(rememberScrollState())) {
            items.forEachIndexed { i, p ->
                ItemRow(i + 1, p.name, (p.tempo.toDouble() / MICRO).roundToInt(), current = i == live.index, queued = i == live.queued) { app.live.go(i) }
            }
        }
    }
}
