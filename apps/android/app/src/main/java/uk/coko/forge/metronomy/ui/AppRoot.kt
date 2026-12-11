package uk.coko.forge.metronomy.ui

import androidx.activity.compose.BackHandler
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import kotlinx.coroutines.delay
import uk.coko.forge.metronomy.R
import uk.coko.forge.metronomy.app.AppController
import uk.coko.forge.metronomy.app.S
import uk.coko.forge.metronomy.app.Screen
import uk.coko.forge.metronomy.app.Sheet
import uk.coko.forge.metronomy.app.Tab
import uk.coko.forge.metronomy.app.Transport
import uk.coko.forge.metronomy.model.A
import uk.coko.forge.metronomy.model.B
import uk.coko.forge.metronomy.ui.library.LibraryTab
import uk.coko.forge.metronomy.ui.library.ChooserSheet
import uk.coko.forge.metronomy.ui.library.PresetEditor
import uk.coko.forge.metronomy.ui.library.SetlistEditor
import uk.coko.forge.metronomy.ui.live.LiveScreen
import uk.coko.forge.metronomy.ui.live.LiveSetlistSheet
import uk.coko.forge.metronomy.ui.main.FullScreen
import uk.coko.forge.metronomy.ui.main.MainControls
import uk.coko.forge.metronomy.ui.main.RhythmEditor
import uk.coko.forge.metronomy.ui.menu.Dialogs
import uk.coko.forge.metronomy.ui.menu.MenuScreen
import uk.coko.forge.metronomy.ui.menu.MenuTab
import uk.coko.forge.metronomy.ui.menu.Onboarding
import uk.coko.forge.metronomy.ui.sheets.BpmEntrySheet
import uk.coko.forge.metronomy.ui.sheets.NotificationRationaleSheet
import uk.coko.forge.metronomy.ui.sheets.PolyrhythmSheet
import uk.coko.forge.metronomy.ui.sheets.SaveDialog
import uk.coko.forge.metronomy.ui.sheets.TimerSheet
import uk.coko.forge.metronomy.ui.sheets.TrainerSheet
import uk.coko.forge.metronomy.ui.sheets.VolumeSheet
import kotlin.math.roundToInt

/** The whole app: one state, one column at most 480 dp wide on a large window (ADR-0036). */
@Composable
fun AppRoot(app: AppController) {
    val s by app.state.collectAsStateWithLifecycle()
    val help = remember { HelpState() }
    CompositionLocalProvider(LocalHelp provides help) {
        MetronomyTheme {
            VisualLoop(app, s)
            BackHandler(enabled = app.canGoBack()) { app.back() }
            Box(Modifier.fillMaxSize().background(C.ink).windowInsetsPadding(WindowInsets.safeDrawing), contentAlignment = Alignment.TopCenter) {
                if (!s.ready) return@Box
                Box(Modifier.fillMaxSize().widthIn(max = 480.dp)) {
                    Content(app, s)
                    Flash(app, s)
                    HelpCard(help)
                    if (s.ui.sheet == null) Snackbar(app, s)
                }
            }
            Sheets(app, s)
            Dialogs(app, s)
            if (s.ui.onboarding != null) Onboarding(app, s.ui.onboarding!!)
        }
    }
}

/**
 * The visual render's frame loop (ENGINE §7): each time the screen draws, the frame being heard,
 * where the music is there, and what is seen of it. It runs only while a run is followed.
 */
@Composable
private fun VisualLoop(app: AppController, s: S) {
    val active = s.transport == Transport.Playing || s.transport == Transport.Paused
    LaunchedEffect(active) {
        if (!active) {
            app.visual.publish(app.visual.rest)
            return@LaunchedEffect
        }
        var lastCell = Long.MIN_VALUE
        while (true) {
            withFrameNanos { t ->
                if (app.s.transport == Transport.Idle) return@withFrameNanos
                val frame = app.engine.frameHeard(t) ?: return@withFrameNanos
                val v = app.computeFrame(frame)
                app.visual.publish(v)
                val pos = v.pos ?: return@withFrameNanos
                if (pos.state == 0 && pos.cellTick != lastCell) {
                    lastCell = pos.cellTick
                    val p = app.s.prefs
                    // Screen flash (VI-4): a new click whose sounds include a chosen one; none while muted.
                    val chosen = (if (p.flashOnAccent) A else 0) or (if (p.flashOnBeat) B else 0) or (if (p.flashOnSubdivision) 4 else 0)
                    if (p.flashScreen && !pos.muted && pos.sounds and chosen != 0) {
                        app.visual.flashSounds.intValue = pos.sounds
                        app.visual.flashAt.longValue = t
                    }
                }
            }
        }
    }
}

@Composable
private fun Content(app: AppController, s: S) {
    val screen = s.screen
    when {
        screen != null -> Box(Modifier.fillMaxSize()) { ScreenOnTop(app, s, screen) }
        s.ui.fullScreen -> FullScreen(app, s)
        else -> Column(Modifier.fillMaxSize()) {
            Box(Modifier.weight(1f)) {
                when (s.ui.tab) {
                    Tab.Metronome -> MainControls(app, s, inEditor = false)
                    Tab.Pattern -> if (s.ui.editor) RhythmEditor(app, s, overEditor = false) else MainControls(app, s, inEditor = false)
                    Tab.Library -> LibraryTab(app, s)
                    Tab.Menu -> MenuTab(app, s)
                }
            }
            BottomBar(app, s)
        }
    }
}

@Composable
private fun ScreenOnTop(app: AppController, s: S, screen: Screen) {
    when (screen) {
        is Screen.PresetEditor -> PresetEditor(app, s, screen)
        is Screen.SetlistEditor -> SetlistEditor(app, s, screen)
        is Screen.Live -> LiveScreen(app, s)
        Screen.RhythmEditor -> Column(Modifier.fillMaxSize()) {
            ScreenHeader(stringResource(R.string.tab_pattern), stringResource(R.string.back), { app.back() })
            Box(Modifier.weight(1f)) { RhythmEditor(app, s, overEditor = true) }
        }
        else -> MenuScreen(app, s, screen)
    }
}

/** 0.1.1 Bottom bar: Metronome · Pattern · Library · Menu (UI-SPEC §2.2). */
@Composable
private fun BottomBar(app: AppController, s: S) {
    val tabs: List<Triple<Tab, ImageVector, Int>> = listOf(
        Triple(Tab.Metronome, Icons.metronome, R.string.tab_metronome),
        Triple(Tab.Pattern, Icons.pattern, R.string.tab_pattern),
        Triple(Tab.Library, Icons.library, R.string.tab_library),
        Triple(Tab.Menu, Icons.menu, R.string.menu),
    )
    val helps = listOf(R.string.help_tab_metronome, R.string.help_tab_pattern, R.string.help_tab_library, R.string.help_menu)
    Row(Modifier.fillMaxWidth().height(72.dp).background(Color(0xFF232221))) {
        tabs.forEachIndexed { i, (tab, icon, name) ->
            val on = s.ui.tab == tab
            val color = if (on) C.blue else C.text
            Column(
                Modifier.weight(1f).fillMaxSize().control(stringResource(helps[i])) { app.setTab(tab) }.semantics { selected = on },
                horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center,
            ) {
                Icon(icon, null, Modifier.size(24.dp), tint = color)
                Text(stringResource(name), style = rubik(13, FontWeight.Medium, color), modifier = Modifier.padding(top = 4.dp))
            }
        }
    }
}

@Composable
private fun Sheets(app: AppController, s: S) {
    // A snackbar made while a sheet is open shows inside it, as the web's window holds its own.
    CompositionLocalProvider(LocalSheetSnack provides { SnackRow(app, s, Modifier.padding(start = 8.dp, end = 8.dp, top = 8.dp)) }) { SheetFor(app, s) }
}

@Composable
private fun SheetFor(app: AppController, s: S) {
    when (val sheet = s.ui.sheet) {
        Sheet.Trainer -> TrainerSheet(app, s)
        Sheet.Timer -> TimerSheet(app, s)
        Sheet.Volume -> VolumeSheet(app, s)
        Sheet.Polyrhythm -> PolyrhythmSheet(app, s)
        Sheet.BpmEntry -> BpmEntrySheet(app, s)
        Sheet.Save -> SaveDialog(app)
        Sheet.LiveSetlist -> LiveSetlistSheet(app, s)
        Sheet.NotificationRationale -> NotificationRationaleSheet(app)
        is Sheet.Chooser -> ChooserSheet(app, s, sheet)
        null -> Unit
    }
}

/** 0.6.4 Screen flash: the background flashes in the colour of the click (VI-4). */
@Composable
private fun Flash(app: AppController, s: S) {
    if (!s.prefs.flashScreen || s.transport == Transport.Idle) return
    val alpha = remember { Animatable(0f) }
    val at = app.visual.flashAt.longValue
    LaunchedEffect(at) {
        if (at == 0L) return@LaunchedEffect
        alpha.snapTo(0.55f)
        alpha.animateTo(0f, tween(140))
    }
    val sounds = app.visual.flashSounds.intValue
    val colour = when {
        sounds and A != 0 -> s.prefs.accentColor.color()
        sounds and B != 0 -> s.prefs.beatColor.color()
        else -> s.prefs.subdivisionColor.color()
    }
    Box(Modifier.fillMaxSize().drawBehind { drawRect(colour.copy(alpha = alpha.value)) })
}

/** 0.6.1 Help card: a control's name and what it does, near it; a tap anywhere closes it. */
@Composable
private fun HelpCard(help: HelpState) {
    val card = help.card ?: return
    val density = LocalDensity.current
    LaunchedEffect(card) {
        delay(4000)
        if (help.card == card) help.card = null
    }
    BoxWithConstraints(
        Modifier.fillMaxSize().clickable(interactionSource = remember { MutableInteractionSource() }, indication = null) { help.card = null },
    ) {
        val (text, bounds) = card
        val h = with(density) { maxHeight.toPx() }
        val above = bounds.top > h / 2
        val y = if (above) bounds.top - with(density) { 8.dp.toPx() } else bounds.bottom + with(density) { 8.dp.toPx() }
        Box(
            Modifier.fillMaxWidth().padding(horizontal = 16.dp)
                .offset { IntOffset(0, if (above) (y - with(density) { 120.dp.toPx() }).roundToInt().coerceAtLeast(0) else y.roundToInt()) },
        ) {
            Text(
                text, style = rubik(15, color = C.inkDeep),
                modifier = Modifier.clip(RoundedCornerShape(8.dp)).background(Color(0xFFE6E3DE)).padding(14.dp)
                    .semantics { liveRegion = LiveRegionMode.Polite },
            )
        }
    }
}

/** 0.6.2 Snackbar: one or two lines and an action; on a screen with the bottom bar it is centred
 *  on the bar, so it covers no control (UI-SPEC §2.2). */
@Composable
private fun Snackbar(app: AppController, s: S) {
    val onBar = s.screen == null && !s.ui.fullScreen
    Box(Modifier.fillMaxSize(), contentAlignment = Alignment.BottomCenter) {
        SnackRow(app, s, Modifier.padding(start = 8.dp, end = 8.dp, bottom = if (onBar) 12.dp else 16.dp))
    }
}

@Composable
private fun SnackRow(app: AppController, s: S, modifier: Modifier) {
    val snack = s.ui.snack ?: return
    run {
        Row(
            modifier.fillMaxWidth().heightIn(min = 48.dp)
                .clip(RoundedCornerShape(6.dp)).background(Color(0xFFE6E3DE))
                .clickable(interactionSource = remember { MutableInteractionSource() }, indication = null) {}
                .padding(start = 16.dp, end = 4.dp)
                .semantics { liveRegion = LiveRegionMode.Polite },
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(snack.message, style = rubik(15, color = C.inkDeep), maxLines = 2, overflow = TextOverflow.Ellipsis, modifier = Modifier.weight(1f).padding(vertical = 14.dp))
            if (snack.action != null) {
                Box(
                    Modifier.heightIn(min = 48.dp).clip(RoundedCornerShape(4.dp)).clickable {
                        app.dismissSnack()
                        snack.onAction?.invoke()
                    }.padding(horizontal = 12.dp).semantics { contentDescription = snack.action },
                    contentAlignment = Alignment.Center,
                ) { Text(snack.action, style = rubik(15, FontWeight.SemiBold, Color(0xFF1C6C91))) }
            }
        }
    }
}

@Composable
fun Gap(h: Int) = Spacer(Modifier.height(h.dp))
