package uk.coko.forge.metronomy.ui.main

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import uk.coko.forge.metronomy.R
import uk.coko.forge.metronomy.app.VisualRender
import uk.coko.forge.metronomy.model.A
import uk.coko.forge.metronomy.model.B
import uk.coko.forge.metronomy.model.BeatState
import uk.coko.forge.metronomy.model.Format
import uk.coko.forge.metronomy.model.Pattern
import uk.coko.forge.metronomy.model.Prefs
import uk.coko.forge.metronomy.model.beatState
import uk.coko.forge.metronomy.model.clicksPerBeat
import uk.coko.forge.metronomy.model.columns
import uk.coko.forge.metronomy.ui.C
import uk.coko.forge.metronomy.ui.Icons
import uk.coko.forge.metronomy.ui.color
import uk.coko.forge.metronomy.ui.control
import uk.coko.forge.metronomy.ui.ringColor
import uk.coko.forge.metronomy.ui.rubik

private val MUTED = Color(0xFF7D7D7D)
private val MUTED_RING = Color(0xFF4D4D4D)

/**
 * 0.2.2 Beat lights: one per beat, up to 16 (UI-SPEC §2.2). Up to 7 share one row; from 8 the row
 * is compact, 8 columns across the full width, and 9 to 16 wrap to a second row. The current beat
 * grows and gets a white ring; it is read in the draw, so a beat costs a draw pass only.
 */
@Composable
fun BeatLights(
    pattern: Pattern, prefs: Prefs, visual: VisualRender, onTap: ((Int) -> Unit)?, modifier: Modifier = Modifier,
    size: Dp = 34.dp, columns: Int = 0, rowGap: Dp = 24.dp,
) {
    val full = size
    val n = pattern.size
    val states = pattern.map(::beatState)
    val compact = n >= 8
    val accent = stringResource(R.string.beat_accented)
    val normal = stringResource(R.string.beat_normal)
    val muted = stringResource(R.string.beat_muted)
    @Composable
    fun light(i: Int, size: Dp = full, slot: Dp = maxOf(full + 14.dp, 48.dp)) {
        val st = states[i]
        val bg = when (st) { BeatState.Accent -> prefs.accentColor.color(); BeatState.Normal -> prefs.beatColor.color(); BeatState.Muted -> MUTED }
        val ring = when (st) { BeatState.Accent -> prefs.accentColor.ringColor(); BeatState.Normal -> prefs.beatColor.ringColor(); BeatState.Muted -> MUTED_RING }
        val said = stringResource(R.string.beat_light, i + 1, when (st) { BeatState.Accent -> accent; BeatState.Normal -> normal; BeatState.Muted -> muted })
        val grow = if (compact || columns > 0) 1.15f else 1.2f
        val box = Modifier.size(slot).let { m -> if (onTap != null) m.control(stringResource(R.string.help_beat_light)) { onTap(i) } else m }
        Box(box.semantics { contentDescription = said }, contentAlignment = Alignment.Center) {
            Box(
                Modifier.size(size)
                    .graphicsLayer {
                        val on = visual.beat.intValue == i
                        scaleX = if (on) grow else 1f
                        scaleY = if (on) grow else 1f
                    }
                    .drawBehind {
                        val on = visual.beat.intValue == i
                        val r = this.size.minDimension / 2
                        val ringW = 3.dp.toPx()
                        if (on) drawCircle(C.text, r + ringW + (if (compact) 2.dp else 3.dp).toPx())
                        drawCircle(ring, r + ringW)
                        drawCircle(bg, r)
                    },
                contentAlignment = Alignment.Center,
            ) {
                if (st == BeatState.Muted) Icon(Icons.mute, null, Modifier.size(size * 20 / 34), tint = Color(0xFF333333))
            }
        }
    }
    if (columns > 0) {
        val per = minOf(n, columns)
        Column(modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(rowGap)) {
            for (row in 0 until (n + per - 1) / per) {
                Row(Modifier.fillMaxWidth()) {
                    for (c in 0 until per) {
                        val i = row * per + c
                        Box(Modifier.weight(1f), contentAlignment = Alignment.Center) { if (i < n) light(i) }
                    }
                }
            }
        }
    } else if (compact) {
        Column(modifier.fillMaxWidth().padding(horizontal = 3.dp), verticalArrangement = Arrangement.spacedBy(rowGap - 12.dp)) {
            for (row in 0 until (n + 7) / 8) {
                Row(Modifier.fillMaxWidth()) {
                    for (c in 0 until 8) {
                        val i = row * 8 + c
                        Box(Modifier.weight(1f), contentAlignment = Alignment.Center) { if (i < n) light(i) }
                    }
                }
            }
        }
    } else {
        // The lights shrink to fit the width: 7 lights of 48 dp (controls hidden) do not fit a phone.
        BoxWithConstraints(modifier.fillMaxWidth().padding(horizontal = 26.dp)) {
            val room = maxWidth / n
            val fit = minOf(size, maxOf(room - 14.dp, 34.dp))
            val slot = minOf(maxOf(fit + 14.dp, 48.dp), room)
            Row(
                Modifier.fillMaxWidth(),
                horizontalArrangement = if (n == 1) Arrangement.Center else Arrangement.SpaceBetween,
            ) { for (i in 0 until n) light(i, minOf(fit, slot - 6.dp), slot) }
        }
    }
}

/**
 * 0.2.4 Mini-grid: three rows in the three sound colours, one column per slot, and a playhead on
 * the current column. A bar of more than 32 columns goes in blocks of up to 32, cut between beats
 * (ADR-0058). Drawn in one pass; the playhead is read in the draw.
 */
@Composable
fun MiniGrid(pattern: Pattern, prefs: Prefs, visual: VisualRender, maxHeight: Dp, modifier: Modifier = Modifier, width: Dp = 284.dp) {
    val cols = pattern.columns
    val k = pattern.clicksPerBeat
    val cells = pattern.flatten()
    val per = if (cols <= 32) cols else maxOf(1, 32 / k) * k
    val lines = (cols + per - 1) / per
    val low = lines * 49 + (lines - 1) * 10 > maxHeight.value
    val between = if (low) 4f else 10f
    val rowGap = if (low) 1f else 2f
    val rowH = if (low) maxOf(2f, ((maxHeight.value - (lines - 1) * between) / lines - 2 * rowGap) / 3) else 15f
    val height = lines * (3 * rowH + 2 * rowGap) + (lines - 1) * between
    val colours = listOf(prefs.accentColor.color(), prefs.beatColor.color(), prefs.subdivisionColor.color())
    val bits = listOf(A, B, 4)
    Canvas(modifier.width(width).height(height.dp)) {
        val gap = 2.dp.toPx()
        val cellW = (this.size.width - gap * (per - 1)) / per
        val rh = rowH.dp.toPx()
        val rg = rowGap.dp.toPx()
        val blockH = 3 * rh + 2 * rg
        for (c in 0 until cols) {
            val line = c / per
            val x = (c % per) * (cellW + gap)
            val y0 = line * (blockH + between.dp.toPx())
            for (r in 0 until 3) {
                val on = cells[c] and bits[r] != 0
                drawRect(if (on) colours[r] else C.current, Offset(x, y0 + r * (rh + rg)), Size(cellW, rh))
            }
        }
        val head = visual.column.intValue
        if (head in 0 until cols) {
            val line = head / per
            val x = (head % per) * (cellW + gap) - 3.dp.toPx()
            val y0 = line * (blockH + between.dp.toPx()) - 3.dp.toPx()
            drawRoundRect(
                C.text, Offset(x, y0), Size(cellW + 6.dp.toPx(), blockH + 6.dp.toPx()),
                CornerRadius(3.dp.toPx()), style = Stroke(2.dp.toPx()),
            )
        }
    }
}

/** 0.2.3 Animation track: a line under the lights with a ball that crosses it once per beat. */
@Composable
fun AnimationTrack(visual: VisualRender, modifier: Modifier = Modifier) {
    BoxWithConstraints(modifier.fillMaxWidth().padding(horizontal = 32.dp).height(34.dp)) {
        val w = maxWidth
        Box(Modifier.align(Alignment.CenterStart).fillMaxWidth().height(2.dp).background(C.current))
        Box(
            Modifier.size(34.dp)
                .graphicsLayer { translationX = visual.ball.floatValue * (w - 34.dp).toPx() }
                .drawBehind {
                    drawCircle(Color(0xFFD8170D))
                    drawCircle(Color(0x734E120F), radius = this.size.minDimension / 2 - 1.5.dp.toPx(), style = Stroke(3.dp.toPx()))
                },
        )
    }
}

/** 0.2.1 Counters row: Time, Bar and Beat, whichever are on (TM-4, TM-8). */
@Composable
fun CountersRow(prefs: Prefs, visual: VisualRender, modifier: Modifier = Modifier) {
    val items = buildList {
        if (prefs.showElapsedTime) add(0)
        if (prefs.showBarCounter) add(1)
        if (prefs.showBeatCounter) add(2)
    }
    if (items.isEmpty()) return
    Row(modifier.fillMaxWidth().padding(horizontal = 60.dp), horizontalArrangement = Arrangement.SpaceEvenly) {
        for (it in items) {
            val (label, value) = when (it) {
                0 -> stringResource(R.string.time) to Format.clock(visual.elapsed.longValue)
                1 -> stringResource(R.string.bar) to visual.bar.longValue.toString()
                else -> stringResource(R.string.beat) to visual.beatNo.intValue.toString()
            }
            Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.semantics(mergeDescendants = true) {}) {
                Text(label, style = rubik(16, color = C.text3))
                Text(value, style = rubik(26, FontWeight.Medium), modifier = Modifier.padding(top = 2.dp))
            }
        }
    }
}

/** What is left of the count-in (0.0.11), in Pause's place. */
@Composable
fun Countdown(value: String, modifier: Modifier = Modifier) {
    val size = when (value.length) { 1, 2 -> 34; 3 -> 30; 4 -> 22; else -> 17 }
    val label = if ('.' in value) {
        val (bar, beat) = value.split('.')
        stringResource(R.string.count_in_bar_beat, bar, beat)
    } else stringResource(R.string.count_in_beats, value)
    Box(modifier.size(48.dp).semantics { contentDescription = label }, contentAlignment = Alignment.Center) {
        Text(value, style = rubik(size, FontWeight.Medium, C.play), textAlign = TextAlign.Center, maxLines = 1)
    }
}

/** What is left of Stop after, under Pause: "1:30" or "12 bars", after a small hourglass (TM-3). */
@Composable
fun TimerLeft(visual: VisualRender) {
    val seconds = visual.timerLeftSeconds.value
    val bars = visual.timerLeftBars.value
    val text = when {
        seconds != null -> Format.short(seconds)
        bars != null -> pluralStringResource(R.plurals.n_bars, bars.toInt(), bars.toInt())
        else -> return
    }
    val said = stringResource(R.string.stop_after_left, text)
    Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.semantics { contentDescription = said }) {
        Icon(Icons.timer, null, Modifier.size(13.dp, 14.dp), tint = C.blue)
        Text(text, style = rubik(15, color = C.blue), modifier = Modifier.padding(start = 4.dp))
    }
}

/** A dot drawn for the light shapes of onboarding's still pictures. */
@Composable
fun Dot(color: Color, size: Dp) = Box(Modifier.size(size).background(color, CircleShape))
