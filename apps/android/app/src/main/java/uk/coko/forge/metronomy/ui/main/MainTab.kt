package uk.coko.forge.metronomy.ui.main

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.gestures.detectHorizontalDragGestures
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.gestures.waitForUpOrCancellation
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.boundsInRoot
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.progressBarRangeInfo
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.setProgress
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import uk.coko.forge.metronomy.R
import uk.coko.forge.metronomy.app.AppController
import uk.coko.forge.metronomy.app.S
import uk.coko.forge.metronomy.app.Sheet
import uk.coko.forge.metronomy.app.Transport
import uk.coko.forge.metronomy.model.Format
import uk.coko.forge.metronomy.model.Mode
import uk.coko.forge.metronomy.model.VibrationMode
import uk.coko.forge.metronomy.model.clicksPerBeat
import uk.coko.forge.metronomy.ui.C
import uk.coko.forge.metronomy.ui.IconBtn
import uk.coko.forge.metronomy.ui.Icons
import uk.coko.forge.metronomy.ui.LocalHelp
import uk.coko.forge.metronomy.ui.PlayButton
import uk.coko.forge.metronomy.ui.StepButton
import uk.coko.forge.metronomy.ui.control
import uk.coko.forge.metronomy.ui.lobster
import uk.coko.forge.metronomy.ui.rubik
import kotlin.math.roundToInt

/**
 * The Metronome and Pattern tabs (UI-SPEC §2), and the preset editor's controls (4.3), which are
 * the same: the beat display, the tempo, the stats row or the tempo % buttons, the transport and,
 * on the tabs, the action row. The controls hidden (1.5) and the rhythm editor (2.1) are states of
 * it.
 */
@Composable
fun MainControls(app: AppController, s: S, inEditor: Boolean, modifier: Modifier = Modifier) {
    val pattern = app.pattern()
    val advanced = s.state.mode == Mode.Advanced
    val collapsed = s.ui.collapsed && !inEditor
    val playing = s.transport != Transport.Idle
    BoxWithConstraints(modifier.fillMaxSize()) {
        // Short screens shrink in steps, and past the last one what is above the bar scrolls
        // (ADR-0061): here the gaps first, then the whole column scrolls.
        val tight = maxHeight < 700.dp
        val scroll = maxHeight < 600.dp
        Column(
            Modifier.fillMaxSize().then(if (scroll) Modifier.verticalScroll(rememberScrollState()) else Modifier),
        ) {
            // The display area: the counters, the lights or the mini-grid and the animation, centred
            // above the tempo, which stays where it is whatever the area holds (ADR-0059).
            // The height the lights (or the mini-grid) get, measured, to know how much air is spare.
            var displayH by remember { mutableStateOf(0.dp) }
            DisplayArea(
                app, s, inEditor, collapsed, Modifier.then(if (scroll) Modifier.height(260.dp) else Modifier.weight(1f)),
                onContentHeight = { displayH = it },
            )
            if (collapsed) {
                CollapsedControls(app, s)
                return@Column
            }
            // What is below the display goes up by the air under it beyond a 20 dp threshold, at most
            // 24 dp, and that air goes above the navbar. The air is counted for the tallest the area
            // can hold (two rows of lights, or the mini-grid at its biggest), never for what it holds
            // now, so the controls do not move when the beats change (ADR-0059).
            val tallest = if (advanced) MINI_GRID_MAX else LIGHTS_TWO_ROWS
            val inset = if (advanced) 0.dp else LIGHTS_INK_INSET
            val spare = (displayH - tallest) / 2 + inset + if (tight) 4.dp else 12.dp
            val lift = if (scroll || displayH == 0.dp) 0.dp else (spare - LIFT_THRESHOLD).coerceIn(0.dp, LIFT_MAX)
            Column(Modifier.fillMaxWidth().offset(y = -lift)) {
                BpmReadout(app, s, tight)
                TempoSlider(app, s)
                Text(
                    Format.tempoMarking(app.shownBpm(s.state)), style = lobster(18, C.text), textAlign = TextAlign.End,
                    modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp),
                )
                if (!inEditor) {
                    Box(Modifier.fillMaxWidth(), contentAlignment = Alignment.Center) {
                        IconBtn(
                            Icons.chevronDown, stringResource(if (advanced) R.string.open_rhythm_editor else R.string.hide_controls),
                            { app.updateUi { if (advanced) it.copy(editor = true) else it.copy(collapsed = true) } },
                            help = stringResource(R.string.help_chevron), tint = C.text2,
                        )
                    }
                } else Spacer(Modifier.height(if (tight) 4.dp else 10.dp))
                if (playing) TempoPercentButtons(app, s) else StatsRow(app, s, pattern.size, pattern.clicksPerBeat)
                TransportRow(app, s, tight)
                if (!inEditor) ActionRow(app, s, advanced, tight)
            }
            Spacer(Modifier.height(if (tight) 6.dp else 12.dp))
        }
    }
}

/** Air under the display beyond this is spare; at most [LIFT_MAX] of it goes above the navbar. */
private val LIFT_THRESHOLD = 20.dp
private val LIFT_MAX = 24.dp
/** Two rows of beat lights: two 48 dp slots and the 12 dp between them; the ink is 4 dp inside. */
private val LIGHTS_TWO_ROWS = 108.dp
private val LIGHTS_INK_INSET = 4.dp
private val MINI_GRID_MAX = 150.dp

@Composable
private fun DisplayArea(app: AppController, s: S, inEditor: Boolean, collapsed: Boolean, modifier: Modifier, onContentHeight: (Dp) -> Unit = {}) {
    val density = LocalDensity.current
    val pattern = app.pattern()
    val advanced = s.state.mode == Mode.Advanced
    val counters = s.prefs.showElapsedTime || s.prefs.showBarCounter || s.prefs.showBeatCounter
    val animation = !advanced && s.prefs.beatAnimation && app.shownBpm(s.state) <= s.prefs.hideAnimationAboveBpm && !inEditor
    Box(modifier.fillMaxWidth()) {
        if (!inEditor) {
            IconBtn(
                Icons.fullScreen, stringResource(R.string.full_screen), { app.updateUi { it.copy(fullScreen = true) } },
                Modifier.align(Alignment.TopEnd).padding(top = 8.dp, end = 4.dp), help = stringResource(R.string.help_full_screen),
                tint = C.text2, iconSize = 24.dp,
            )
        }
        Column(Modifier.fillMaxSize().padding(top = if (inEditor) 0.dp else 16.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            if (counters) CountersRow(s.prefs, app.visual)
            Box(
                Modifier.weight(1f).fillMaxWidth().onSizeChanged { onContentHeight(with(density) { it.height.toDp() }) },
                contentAlignment = Alignment.Center,
            ) {
                if (advanced) {
                    val help = stringResource(R.string.help_mini_grid)
                    val said = stringResource(
                        R.string.pattern_summary, pluralStringResource(R.plurals.n_beats, pattern.size, pattern.size),
                        pluralStringResource(R.plurals.n_clicks, pattern.clicksPerBeat, pattern.clicksPerBeat),
                    )
                    MiniGrid(
                        pattern, s.prefs, app.visual, maxHeight = if (counters) 136.dp else 150.dp,
                        modifier = Modifier.control(help) {
                            if (inEditor) app.push(uk.coko.forge.metronomy.app.Screen.RhythmEditor) else app.updateUi { it.copy(editor = true) }
                        }.semantics { contentDescription = said },
                    )
                } else {
                    BeatLights(pattern, s.prefs, app.visual, onTap = { app.cycleBeat(it) }, size = if (collapsed) 48.dp else 34.dp)
                }
            }
            if (animation) AnimationTrack(app.visual, Modifier.padding(bottom = 16.dp))
        }
    }
}

/** 0.3.1 BPM readout: the tempo, large, with ±1 / ±5 on either side. A long press opens the BPM
 *  entry sheet (TP-5); a tap does nothing. */
@Composable
private fun BpmReadout(app: AppController, s: S, tight: Boolean) {
    // Read from `s`, never from the controller: a parameter the body does not read does not make
    // Compose draw it again.
    val bpm = app.shownBpm(s.state)
    val help = LocalHelp.current
    var bounds by remember { mutableStateOf(Rect.Zero) }
    val helpText = stringResource(R.string.help_tempo_touch)
    val said = stringResource(R.string.tempo) + ", " + stringResource(R.string.tempo_bpm, bpm) + ", " + Format.tempoMarking(bpm)
    Row(Modifier.fillMaxWidth().padding(top = if (tight) 4.dp else 12.dp), horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.CenterVertically) {
        Column(verticalArrangement = Arrangement.spacedBy(40.dp)) {
            StepButton("−", 1, stringResource(R.string.tempo_down, 1), stringResource(R.string.help_tempo_down), { app.nudge(-1) })
            StepButton("−", 5, stringResource(R.string.tempo_down, 5), stringResource(R.string.help_tempo_down_5), { app.nudge(-5) })
        }
        Column(
            Modifier.width(120.dp).padding(horizontal = 4.dp)
                .onGloballyPositioned { bounds = it.boundsInRoot() }
                .pointerInput(Unit) {
                    // Held, it opens the BPM entry; its help card is not shown under it (SE-3).
                    detectTapGestures(onLongPress = { app.openSheet(Sheet.BpmEntry) })
                }
                .semantics(mergeDescendants = true) {
                    contentDescription = said
                    progressBarRangeInfo = ProgressBarRangeInfo(bpm.toFloat(), 1f..s.prefs.maxBpm.toFloat())
                    setProgress { v -> app.setTempo(v.roundToInt(), shown = true); true }
                },
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center,
        ) {
            Text("$bpm", style = rubik(64, FontWeight.Light).copy(lineHeight = 64.sp))
        }
        Column(verticalArrangement = Arrangement.spacedBy(40.dp)) {
            StepButton("+", 1, stringResource(R.string.tempo_up, 1), stringResource(R.string.help_tempo_up), { app.nudge(1) })
            StepButton("+", 5, stringResource(R.string.tempo_up, 5), stringResource(R.string.help_tempo_up_5), { app.nudge(5) })
        }
    }
}

/** 0.3.2 Tempo slider: 1 BPM to Maximum BPM (TP-3), always shown. */
@Composable
private fun TempoSlider(app: AppController, s: S) {
    val max = s.prefs.maxBpm
    val bpm = app.shownBpm(s.state).coerceIn(1, max)
    val label = stringResource(R.string.tempo_slider)
    Box(
        Modifier.fillMaxWidth().padding(horizontal = 18.dp).padding(top = 12.dp).height(36.dp)
            .semantics {
                contentDescription = label
                progressBarRangeInfo = ProgressBarRangeInfo(bpm.toFloat(), 1f..max.toFloat())
                setProgress { v -> app.setTempo(v.roundToInt(), shown = true); true }
            }
            .pointerInput(max) {
                fun at(x: Float) = (1 + (x / size.width).coerceIn(0f, 1f) * (max - 1)).roundToInt()
                detectTapGestures { app.setTempo(at(it.x), shown = true) }
            }
            .pointerInput(max) {
                fun at(x: Float) = (1 + (x / size.width).coerceIn(0f, 1f) * (max - 1)).roundToInt()
                detectHorizontalDragGestures { change, _ -> app.setTempo(at(change.position.x), shown = true) }
            },
    ) {
        Canvas(Modifier.fillMaxSize()) {
            val y = size.height / 2
            val pct = (bpm - 1f) / (max - 1f)
            drawLine(Color(0xFF5A5A58), Offset(0f, y), Offset(size.width, y), 2.dp.toPx())
            drawLine(C.blue, Offset(0f, y), Offset(size.width * pct, y), 2.dp.toPx())
            drawCircle(C.blue, 7.dp.toPx(), Offset(size.width * pct, y))
        }
    }
}

/** 0.4.2 Stats row: Beats/bar, Clicks/beat (1 to 16) and Tap tempo. */
@Composable
private fun StatsRow(app: AppController, s: S, beats: Int, clicks: Int) {
    Row(Modifier.fillMaxWidth().padding(top = 6.dp)) {
        NumberPick(
            stringResource(R.string.beats_per_bar_label), beats, stringResource(R.string.beats_per_bar_value, beats),
            stringResource(R.string.help_beats_per_bar), Modifier.weight(1f),
        ) { app.setBeats(it) }
        NumberPick(
            stringResource(R.string.clicks_per_beat_label), clicks, stringResource(R.string.clicks_per_beat_value, clicks),
            stringResource(R.string.help_clicks_per_beat), Modifier.weight(1f),
        ) { app.setClicks(it) }
        val tapLabel = stringResource(R.string.tap_tempo)
        Column(Modifier.weight(1f), horizontalAlignment = Alignment.CenterHorizontally) {
            StatLabel(tapLabel)
            Box(
                Modifier.padding(top = 6.dp).width(64.dp).height(40.dp).clip(RoundedCornerShape(8.dp))
                    .pointerInput(Unit) { awaitEachGesture { awaitFirstDown(); app.tap(); waitForUpOrCancellation() } }
                    .semantics { contentDescription = tapLabel },
                contentAlignment = Alignment.Center,
            ) { Icon(Icons.tap, null, Modifier.size(40.dp, 32.dp), tint = C.text2) }
        }
    }
}

@Composable
private fun StatLabel(text: String) {
    Text(text.uppercase(), style = rubik(12, FontWeight.Light, C.text3).copy(letterSpacing = 3.sp), maxLines = 1)
}

/** A number of the stats row, 1 to 16, chosen from a dropdown (0.0.16). */
@Composable
fun NumberPick(label: String, value: Int, said: String, help: String, modifier: Modifier = Modifier, big: Boolean = false, onPick: (Int) -> Unit) {
    var open by remember { mutableStateOf(false) }
    Column(modifier, horizontalAlignment = Alignment.CenterHorizontally) {
        StatLabel(label)
        Box {
            Text(
                value.toString(), style = rubik(if (big) 30 else 28, FontWeight.Medium),
                modifier = Modifier.padding(top = 2.dp).widthIn(min = 64.dp).clip(RoundedCornerShape(8.dp))
                    .control(help) { open = true }.padding(horizontal = 12.dp, vertical = 2.dp)
                    .semantics { contentDescription = said },
                textAlign = TextAlign.Center,
            )
            DropdownMenu(open, { open = false }, containerColor = C.menu) {
                for (n in 1..16) {
                    DropdownMenuItem(
                        text = { Text(n.toString(), style = rubik(18, if (n == value) FontWeight.Medium else FontWeight.Normal, if (n == value) C.blue else C.text)) },
                        onClick = { open = false; onPick(n) },
                    )
                }
            }
        }
    }
}

/** 0.3.4 Tempo % buttons: while playing, in the stats row's place (TP-9). */
@Composable
private fun TempoPercentButtons(app: AppController, s: S) {
    val values = (s.prefs.tempoPercentValues + 100).sorted()
    val help = stringResource(R.string.help_tempo_percent)
    val percentLabel = stringResource(R.string.tempo_percentage)
    Row(
        Modifier.fillMaxWidth().padding(start = 24.dp, end = 12.dp, top = 10.dp)
            .drawBehind {
                val w = 1.dp.toPx()
                drawLine(Color(0xFF444442), Offset(0f, w / 2), Offset(size.width, w / 2), w)
                drawLine(Color(0xFF444442), Offset(0f, size.height - w / 2), Offset(size.width, size.height - w / 2), w)
            },
    ) {
        for (v in values) {
            val on = v == s.state.tempoPercent
            Box(
                Modifier.weight(1f).height(52.dp).background(if (on) Color(0xFF78BCD6) else Color.Transparent)
                    .control(help) { app.setPercent(v) }
                    .semantics { contentDescription = "$percentLabel, $v %" },
                contentAlignment = Alignment.Center,
            ) { Text("$v%", style = rubik(15, color = if (on) C.ink else Color(0xFFE6E6E6))) }
        }
    }
}

/** 0.4.3 Transport row: the tempo trainer, Play (or Stop), and the timer (or Pause / ▶, with what is
 *  left of the count-in or of Stop after). */
@Composable
private fun TransportRow(app: AppController, s: S, tight: Boolean) {
    val playing = s.transport != Transport.Idle
    val paused = s.transport == Transport.Paused
    val trainerOn = s.state.speedTrainer.enabled || s.state.mute.enabled
    val countIn = app.visual.countIn.value
    Row(Modifier.fillMaxWidth().padding(top = if (tight) 8.dp else 15.dp), verticalAlignment = Alignment.CenterVertically) {
        Box(Modifier.weight(1f), contentAlignment = Alignment.Center) {
            IconBtn(
                Icons.trainer, stringResource(if (trainerOn) R.string.tempo_trainer_on else R.string.tempo_trainer_off),
                { app.openSheet(Sheet.Trainer) }, name = stringResource(R.string.trainer), help = stringResource(R.string.help_trainer),
                tint = if (trainerOn) C.blue else C.icon, iconSize = 36.dp,
            )
        }
        Box(Modifier.weight(1f), contentAlignment = Alignment.Center) {
            PlayButton(
                playing, stringResource(if (playing) R.string.stop else R.string.play),
                stringResource(if (playing) R.string.help_stop else R.string.help_play), { app.playStop() },
            )
        }
        Box(Modifier.weight(1f), contentAlignment = Alignment.Center) {
            when {
                !playing -> {
                    val armed = s.state.timer.armed || s.state.countIn.enabled
                    IconBtn(
                        Icons.timer, stringResource(if (armed) R.string.timer_on else R.string.timer_off), { app.openSheet(Sheet.Timer) },
                        name = stringResource(R.string.timer), help = stringResource(R.string.help_timer),
                        tint = if (armed) C.blue else C.icon, iconSize = 32.dp,
                    )
                }
                countIn != null -> Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Countdown(countIn)
                    Text(stringResource(R.string.count_in), style = rubik(11, color = C.icon))
                }
                else -> Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    IconBtn(
                        if (paused) Icons.play else Icons.pause, stringResource(if (paused) R.string.resume else R.string.pause),
                        { app.pauseResume() }, name = stringResource(if (paused) R.string.resume else R.string.pause),
                        help = stringResource(if (paused) R.string.help_resume else R.string.help_pause), iconSize = if (paused) 26.dp else 32.dp,
                    )
                    Box(Modifier.height(18.dp)) { TimerLeft(app.visual) }
                }
            }
        }
    }
}

/** 0.4.4 Action row: Save, Reset, [Polyrhythm], Volume. */
@Composable
private fun ActionRow(app: AppController, s: S, advanced: Boolean, tight: Boolean) {
    val vibrationOnly = s.prefs.vibrationMode == VibrationMode.ONLY
    Row(Modifier.fillMaxWidth().padding(top = if (tight) 4.dp else 12.dp), verticalAlignment = Alignment.CenterVertically) {
        Box(Modifier.weight(1f), contentAlignment = Alignment.Center) {
            IconBtn(Icons.save, stringResource(R.string.save_preset), { app.openSheet(Sheet.Save) }, name = stringResource(R.string.save), help = stringResource(R.string.help_save), iconSize = 32.dp)
        }
        Box(Modifier.weight(1f), contentAlignment = Alignment.Center) { ResetButton(app) }
        if (advanced) {
            Box(Modifier.weight(1f), contentAlignment = Alignment.Center) {
                IconBtn(Icons.polyrhythm, stringResource(R.string.polyrhythm), { app.openSheet(Sheet.Polyrhythm) }, name = stringResource(R.string.polyrhythm), help = stringResource(R.string.help_polyrhythm), iconSize = 32.dp)
            }
        }
        Box(Modifier.weight(1f), contentAlignment = Alignment.Center) {
            if (vibrationOnly) {
                IconBtn(Icons.vibration, stringResource(R.string.volume_unavailable), {}, name = stringResource(R.string.volume), tint = C.disabled, iconSize = 32.dp)
            } else {
                IconBtn(
                    if (s.state.muted) Icons.volumeOff else Icons.volume, stringResource(if (s.state.muted) R.string.volume_muted else R.string.volume),
                    { app.openSheet(Sheet.Volume) }, name = stringResource(R.string.volume), help = stringResource(R.string.help_volume), iconSize = 32.dp,
                )
            }
        }
    }
}

/** Reset (MO-5): a tap resets the pattern; held, its help card shows and a ring fills, and a full
 *  ring, 1.5 s in all, resets the tempo too, with a short buzz. */
@Composable
private fun ResetButton(app: AppController) {
    val scope = rememberCoroutineScope()
    val ring = remember { Animatable(0f) }
    val help = LocalHelp.current
    var bounds by remember { mutableStateOf(Rect.Zero) }
    val helpText = stringResource(R.string.help_reset)
    val name = stringResource(R.string.reset)
    Column(
        Modifier.width(72.dp).height(56.dp).onGloballyPositioned { bounds = it.boundsInRoot() }
            .pointerInput(Unit) {
                awaitEachGesture {
                    awaitFirstDown()
                    var job: Job? = null
                    var stage = 0 // 0 tap, 1 help shown, 2 full
                    job = scope.launch {
                        delay(500)
                        stage = 1
                        help.card = helpText to bounds
                        ring.snapTo(0f)
                        ring.animateTo(1f, tween(1000, easing = LinearEasing))
                        stage = 2
                        app.vibration.tick()
                        app.reset(withTempo = true)
                    }
                    waitForUpOrCancellation()
                    job.cancel()
                    if (stage == 0) app.reset()
                    scope.launch { ring.snapTo(0f) }
                }
            }
            .semantics { contentDescription = name },
        horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center,
    ) {
        Box(Modifier.size(40.dp), contentAlignment = Alignment.Center) {
            Icon(Icons.reset, null, Modifier.size(32.dp), tint = C.icon)
            if (ring.value > 0f) {
                Canvas(Modifier.size(40.dp)) {
                    drawArc(C.blue, -90f, 360f * ring.value, false, style = Stroke(3.dp.toPx()))
                }
            }
        }
        Text(name, style = rubik(11, color = C.icon))
    }
}

/** The controls hidden (1.5): Beats/bar · Play · Clicks/beat, and − BPM + across the screen. */
@Composable
fun ColumnScope.CollapsedControls(app: AppController, s: S, onUp: () -> Unit = { app.updateUi { it.copy(collapsed = false, editor = false) } }) {
    val pattern = app.pattern()
    val playing = s.transport != Transport.Idle
    Box(Modifier.fillMaxWidth(), contentAlignment = Alignment.Center) {
        IconBtn(Icons.chevronUp, stringResource(R.string.show_controls), onUp, help = stringResource(R.string.help_chevron), tint = C.text2, iconSize = 18.dp)
    }
    Row(Modifier.fillMaxWidth().padding(bottom = 12.dp), verticalAlignment = Alignment.CenterVertically) {
        NumberPick(
            stringResource(R.string.beats_per_bar_label), pattern.size, stringResource(R.string.beats_per_bar_value, pattern.size),
            stringResource(R.string.help_beats_per_bar), Modifier.weight(1f),
        ) { app.setBeats(it) }
        Box(Modifier.weight(1f), contentAlignment = Alignment.Center) {
            PlayButton(playing, stringResource(if (playing) R.string.stop else R.string.play), stringResource(if (playing) R.string.help_stop else R.string.help_play), { app.playStop() })
        }
        NumberPick(
            stringResource(R.string.clicks_per_beat_label), pattern.clicksPerBeat, stringResource(R.string.clicks_per_beat_value, pattern.clicksPerBeat),
            stringResource(R.string.help_clicks_per_beat), Modifier.weight(1f),
        ) { app.setClicks(it) }
    }
    BpmStrip(app, s)
}

/** − BPM + across the screen (0.3.5). A long press on the number opens the BPM entry. */
@Composable
fun BpmStrip(app: AppController, s: S) {
    val bpm = app.shownBpm(s.state)
    val down = stringResource(R.string.tempo_down, 1)
    val up = stringResource(R.string.tempo_up, 1)
    Row(Modifier.fillMaxWidth().height(96.dp).background(Color(0xFF3A3936)), verticalAlignment = Alignment.CenterVertically) {
        Box(Modifier.weight(1f).height(96.dp).control(stringResource(R.string.help_tempo_down)) { app.nudge(-1) }.semantics { contentDescription = down }, contentAlignment = Alignment.Center) {
            Text("−", style = rubik(48, FontWeight.Light))
        }
        Text(
            "$bpm", style = rubik(64, FontWeight.Light), textAlign = TextAlign.Center,
            modifier = Modifier.weight(1.4f).pointerInput(Unit) { detectTapGestures(onLongPress = { app.openSheet(Sheet.BpmEntry) }) },
        )
        Box(Modifier.weight(1f).height(96.dp).control(stringResource(R.string.help_tempo_up)) { app.nudge(1) }.semantics { contentDescription = up }, contentAlignment = Alignment.Center) {
            Text("+", style = rubik(48, FontWeight.Light))
        }
    }
}

/** Full screen (VI-9): the beat display alone, as large as the screen allows; the lights in rows of
 *  at most 4. The button in the same place goes back. */
@Composable
fun FullScreen(app: AppController, s: S) {
    val pattern = app.pattern()
    Box(Modifier.fillMaxSize().background(C.ink)) {
        BoxWithConstraints(Modifier.fillMaxSize().padding(horizontal = 12.dp, vertical = 72.dp), contentAlignment = Alignment.Center) {
            if (s.state.mode == Mode.Advanced) {
                MiniGrid(pattern, s.prefs, app.visual, maxHeight = maxHeight, width = maxWidth)
            } else {
                val per = minOf(pattern.size, 4)
                val rows = (pattern.size + per - 1) / per
                val size = minOf(maxWidth / per - 28.dp, (maxHeight - 18.dp * (rows - 1)) / rows - 28.dp, 140.dp)
                BeatLights(pattern, s.prefs, app.visual, onTap = null, size = size, columns = 4, rowGap = 18.dp)
            }
        }
        IconBtn(
            Icons.exitFullScreen, stringResource(R.string.exit_full_screen), { app.updateUi { it.copy(fullScreen = false) } },
            Modifier.align(Alignment.TopEnd).padding(top = 8.dp, end = 4.dp), tint = C.text2, iconSize = 24.dp,
        )
    }
}
