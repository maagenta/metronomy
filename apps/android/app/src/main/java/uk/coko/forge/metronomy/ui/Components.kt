package uk.coko.forge.metronomy.ui

import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.gestures.detectHorizontalDragGestures
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.semantics.progressBarRangeInfo
import androidx.compose.ui.semantics.setProgress
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Text
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.boundsInRoot
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/** The long-press help (SE-3): a card with a control's name and what it does, pointing at it. */
class HelpState {
    var card by mutableStateOf<Pair<String, Rect>?>(null)
    var textFieldFocused by mutableStateOf(false)
}

val LocalHelp = staticCompositionLocalOf { HelpState() }

/** The snackbar, drawn at the foot of an open sheet (set by the app's root). */
val LocalSheetSnack = staticCompositionLocalOf<@Composable () -> Unit> { {} }

/** Whether a text field has the focus: keys are never taken from it (UI-SPEC §6). */
object TextFocus {
    @Volatile var focused = false
}

/** A control that shows its help card on a long press and never does its own action then. */
@OptIn(ExperimentalFoundationApi::class)
@Composable
fun Modifier.control(help: String?, enabled: Boolean = true, role: Role = Role.Button, onClick: () -> Unit): Modifier {
    val h = LocalHelp.current
    var bounds by remember { mutableStateOf(Rect.Zero) }
    return this
        .onGloballyPositioned { bounds = it.boundsInRoot() }
        .combinedClickable(
            enabled = enabled, role = role,
            onClick = onClick,
            onLongClick = if (help != null) ({ h.card = help to bounds }) else null,
        )
}

@Composable
fun Modifier.helpOnly(help: String): Modifier {
    val h = LocalHelp.current
    var bounds by remember { mutableStateOf(Rect.Zero) }
    @OptIn(ExperimentalFoundationApi::class)
    return this.onGloballyPositioned { bounds = it.boundsInRoot() }
        .combinedClickable(interactionSource = remember { MutableInteractionSource() }, indication = null, onClick = {}, onLongClick = { h.card = help to bounds })
}

/** 0.0.6 Icon button: 48 × 48, or 64 × 56 with its name under the icon. */
@Composable
fun IconBtn(
    icon: ImageVector, label: String, onClick: () -> Unit, modifier: Modifier = Modifier, name: String? = null,
    help: String? = null, tint: Color = if (name == null) C.text2 else C.icon, iconSize: Dp = 28.dp, enabled: Boolean = true,
) {
    if (name == null) {
        Box(
            modifier.size(48.dp).clip(CircleShape).control(help, enabled, onClick = onClick).semantics { contentDescription = label },
            contentAlignment = Alignment.Center,
        ) { Icon(icon, null, Modifier.size(iconSize), tint = tint) }
    } else {
        Column(
            modifier.width(72.dp).height(56.dp).clip(RoundedCornerShape(8.dp)).control(help, enabled, onClick = onClick)
                .semantics(mergeDescendants = true) { contentDescription = label },
            horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center,
        ) {
            Box(Modifier.size(40.dp), contentAlignment = Alignment.Center) { Icon(icon, null, Modifier.size(iconSize), tint = tint) }
            Text(name, style = rubik(11, color = tint), maxLines = 1)
        }
    }
}

/** 0.0.7 Play button: the largest control, in the accent colour; Stop while playing. */
@Composable
fun PlayButton(playing: Boolean, label: String, help: String?, onClick: () -> Unit, modifier: Modifier = Modifier, size: Dp = 66.dp) {
    Box(
        modifier.size(size).clip(RoundedCornerShape(14.dp)).background(C.play).control(help, onClick = onClick)
            .semantics { contentDescription = label },
        contentAlignment = Alignment.Center,
    ) {
        Icon(if (playing) Icons.stop else Icons.play, null, Modifier.size(22.dp), tint = Color.White)
    }
}

/** 0.0.5 Step button: −1, +1, −5, +5 beside the tempo. */
@Composable
fun StepButton(sign: String, step: Int, label: String, help: String?, onClick: () -> Unit, modifier: Modifier = Modifier) {
    Row(
        modifier.width(60.dp).height(48.dp).clip(RoundedCornerShape(12.dp)).background(C.blueTint).control(help, onClick = onClick)
            .semantics { contentDescription = label },
        horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.CenterVertically,
    ) {
        Text(sign, style = rubik(14, FontWeight.Medium, C.blue))
        Text(step.toString(), style = rubik(22, FontWeight.Medium, C.blue))
    }
}

/** 0.0.8 Switch; dimmed when it cannot be changed. */
@Composable
fun SwitchMark(on: Boolean, modifier: Modifier = Modifier, enabled: Boolean = true) {
    Box(modifier.width(40.dp).height(22.dp).alpha(if (enabled) 1f else 0.4f).clip(RoundedCornerShape(11.dp)).background(if (on) C.blue else C.switchOff)) {
        Box(
            Modifier.align(if (on) Alignment.CenterEnd else Alignment.CenterStart).padding(horizontal = 3.dp).size(16.dp)
                .clip(CircleShape).background(if (on) C.inkDeep else C.text3),
        )
    }
}

/** 0.0.14 Checkbox. */
@Composable
fun CheckMark(on: Boolean) {
    Box(
        Modifier.size(22.dp).clip(RoundedCornerShape(3.dp)).then(
            if (on) Modifier.background(C.blue) else Modifier.border(2.dp, C.text2, RoundedCornerShape(3.dp)),
        ),
        contentAlignment = Alignment.Center,
    ) { if (on) Icon(Icons.check, null, Modifier.size(16.dp), tint = C.inkDeep) }
}

/** 0.0.13 Segmented buttons: one option always chosen. */
@Composable
fun <T> Segmented(options: List<Pair<T, String>>, selected: T, label: String, onChange: (T) -> Unit, modifier: Modifier = Modifier) {
    Row(
        modifier.height(48.dp).clip(RoundedCornerShape(24.dp)).border(1.dp, C.outline, RoundedCornerShape(24.dp))
            .semantics { contentDescription = label },
    ) {
        options.forEachIndexed { i, (value, text) ->
            val on = value == selected
            if (i > 0) Box(Modifier.width(1.dp).height(48.dp).background(C.outline))
            Box(
                Modifier.weight(1f).height(48.dp).background(if (on) C.blue else Color.Transparent)
                    .clickable(role = Role.RadioButton) { onChange(value) }
                    .semantics { stateDescription = if (on) "selected" else "" },
                contentAlignment = Alignment.Center,
            ) { Text(text, style = rubik(15, color = if (on) C.inkDeep else Color(0xFFE6E6E6)), textAlign = TextAlign.Center) }
        }
    }
}

/**
 * 0.0.12 Number field: a number or a time as mm:ss. The value is kept when the field is confirmed,
 * with Done or by leaving it; an empty or invalid entry is rejected and the old value kept
 * (UI-SPEC §4.2).
 */
@Composable
fun NumberField(
    value: String, label: String, read: (String) -> Int?, onValue: (Int) -> Unit, modifier: Modifier = Modifier,
    width: Dp = 78.dp, time: Boolean = false, autoFocus: Boolean = false, onDone: () -> Unit = {},
) {
    val help = LocalHelp.current
    var text by remember(value) { mutableStateOf(value) }
    var focused by remember { mutableStateOf(false) }
    val focus = remember { FocusRequester() }
    fun commit() {
        val v = read(text)
        if (v != null) onValue(v) else text = value
    }
    LaunchedEffect(autoFocus) { if (autoFocus) focus.requestFocus() }
    BasicTextField(
        value = text,
        onValueChange = { t -> if (t.length <= 8 && t.all { it.isDigit() || (time && it == ':') }) text = t },
        singleLine = true,
        textStyle = rubik(20).copy(textAlign = TextAlign.Center),
        cursorBrush = SolidColor(C.blue),
        keyboardOptions = KeyboardOptions(keyboardType = if (time) KeyboardType.Text else KeyboardType.Number, imeAction = ImeAction.Done),
        keyboardActions = KeyboardActions(onDone = { commit(); onDone() }),
        modifier = modifier.width(width).height(48.dp)
            .border(if (focused) 2.dp else 1.dp, if (focused) C.blue else C.outline, RoundedCornerShape(4.dp))
            .focusRequester(focus)
            .onFocusChanged {
                if (focused && !it.isFocused) { commit(); onDone() }
                focused = it.isFocused
                help.textFieldFocused = it.isFocused; TextFocus.focused = it.isFocused
            }
            .semantics { contentDescription = label },
        decorationBox = { inner -> Box(Modifier.padding(horizontal = 8.dp), contentAlignment = Alignment.Center) { inner() } },
    )
}

/** A text field with a floating label, for names (0.8.1). */
@Composable
fun NameField(value: String, onChange: (String) -> Unit, label: String, error: String?, modifier: Modifier = Modifier, autoFocus: Boolean = false, onDone: () -> Unit = {}) {
    val help = LocalHelp.current
    val focus = remember { FocusRequester() }
    var focused by remember { mutableStateOf(false) }
    LaunchedEffect(autoFocus) { if (autoFocus) focus.requestFocus() }
    Column(modifier) {
        Box {
            BasicTextField(
                value = value, onValueChange = { if (it.length <= 120) onChange(it) }, singleLine = true,
                textStyle = rubik(18), cursorBrush = SolidColor(C.blue),
                keyboardOptions = KeyboardOptions(imeAction = ImeAction.Done),
                keyboardActions = KeyboardActions(onDone = { onDone() }),
                modifier = Modifier.fillMaxWidth().padding(top = 8.dp).height(56.dp)
                    .border(if (focused) 2.dp else 1.dp, if (error != null) C.error else if (focused) C.blue else C.outline, RoundedCornerShape(4.dp))
                    .focusRequester(focus)
                    .onFocusChanged { focused = it.isFocused; help.textFieldFocused = it.isFocused; TextFocus.focused = it.isFocused }
                    .semantics { contentDescription = label },
                decorationBox = { inner -> Box(Modifier.padding(horizontal = 16.dp), contentAlignment = Alignment.CenterStart) { inner() } },
            )
            Text(
                label, style = rubik(12, color = if (error != null) C.error else if (focused) C.blue else C.text3),
                modifier = Modifier.padding(start = 12.dp).background(C.ink).padding(horizontal = 4.dp),
            )
        }
        if (error != null) Text(error, style = rubik(13, color = C.error), modifier = Modifier.padding(start = 16.dp, top = 4.dp))
    }
}

/** 0.5.1 Search field. */
@Composable
fun SearchField(value: String, onChange: (String) -> Unit, label: String, placeholder: String, clearLabel: String, modifier: Modifier = Modifier) {
    val help = LocalHelp.current
    Row(
        modifier.fillMaxWidth().height(48.dp)
            .border(if (value.isNotEmpty()) 2.dp else 1.dp, if (value.isNotEmpty()) C.blue else C.outline, RoundedCornerShape(24.dp))
            .padding(horizontal = 16.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(Icons.search, null, Modifier.size(20.dp), tint = C.text2)
        Spacer(Modifier.width(10.dp))
        Box(Modifier.weight(1f)) {
            if (value.isEmpty()) Text(placeholder, style = rubik(16, color = C.text2))
            BasicTextField(
                value = value, onValueChange = onChange, singleLine = true, textStyle = rubik(16), cursorBrush = SolidColor(C.blue),
                keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search),
                modifier = Modifier.fillMaxWidth().onFocusChanged { help.textFieldFocused = it.isFocused; TextFocus.focused = it.isFocused }.semantics { contentDescription = label },
            )
        }
        if (value.isNotEmpty()) IconBtn(Icons.close, clearLabel, { onChange("") }, iconSize = 20.dp, tint = Color(0xFFCFCFCF))
    }
}

/** 0.7.1 Bottom sheet: a title in the script, over the screen; settings apply on change. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun Sheet(title: String, onClose: () -> Unit, action: (@Composable RowScope.() -> Unit)? = null, content: @Composable () -> Unit) {
    val state = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    ModalBottomSheet(
        onDismissRequest = onClose, sheetState = state, containerColor = C.surface2,
        shape = RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp),
        dragHandle = { Box(Modifier.padding(top = 16.dp).width(32.dp).height(4.dp).clip(RoundedCornerShape(2.dp)).background(C.text2)) },
    ) {
        Column(Modifier.padding(bottom = 24.dp)) {
            Row(Modifier.fillMaxWidth().padding(start = 20.dp, end = 8.dp, top = 6.dp), verticalAlignment = Alignment.CenterVertically) {
                Text(title, style = lobster(24), modifier = Modifier.weight(1f).padding(vertical = 8.dp).semantics { heading() })
                action?.invoke(this)
            }
            content()
            LocalSheetSnack.current()
        }
    }
}

/** 0.1.3 Screen header: ← Back, the title, and an action at the right. */
@Composable
fun ScreenHeader(title: String, backLabel: String, onBack: () -> Unit, action: (@Composable RowScope.() -> Unit)? = null) {
    Row(Modifier.fillMaxWidth().height(56.dp).padding(start = 4.dp, end = 4.dp, top = 4.dp), verticalAlignment = Alignment.CenterVertically) {
        IconBtn(Icons.back, backLabel, onBack, tint = C.text, iconSize = 24.dp)
        Text(
            title, style = rubik(20, FontWeight.Medium), maxLines = 1, overflow = TextOverflow.Ellipsis,
            modifier = Modifier.weight(1f).padding(start = 4.dp).semantics { heading() },
        )
        action?.invoke(this)
    }
}

/** A text button of a header: Save, Add. */
@Composable
fun HeaderAction(text: String, enabled: Boolean = true, onClick: () -> Unit) {
    Box(
        Modifier.heightIn(min = 48.dp).widthIn(min = 48.dp).padding(end = 8.dp).clip(RoundedCornerShape(8.dp))
            .clickable(enabled = enabled, onClick = onClick).padding(horizontal = 12.dp),
        contentAlignment = Alignment.Center,
    ) { Text(text, style = rubik(17, FontWeight.Medium, if (enabled) C.blue else C.disabled)) }
}

/** 0.5.2 Group header. */
@Composable
fun GroupHeader(text: String) {
    Text(text, style = lobster(24), modifier = Modifier.padding(start = 20.dp, end = 20.dp, top = 20.dp, bottom = 6.dp).semantics { heading() })
}

/** 0.5.7 Preference row: a title, a subtitle, and a value, a switch, › or both (split, as MIDI's). */
@Composable
fun PrefRow(
    title: String, subtitle: String? = null, value: String? = null, switch: Boolean? = null, chevron: Boolean = false,
    icon: ImageVector? = null, iconTint: Color = C.blue, help: String? = null, external: Boolean = false, enabled: Boolean = true,
    onSwitch: ((Boolean) -> Unit)? = null, onClick: (() -> Unit)? = null,
) {
    val color = if (enabled) C.text else C.disabled
    Row(
        Modifier.fillMaxWidth().heightIn(min = 60.dp)
            .then(if (onClick != null || (switch != null && onSwitch != null)) Modifier.control(help, enabled) { (onClick ?: { onSwitch!!(!switch!!) })() } else Modifier)
            .padding(horizontal = 20.dp, vertical = 8.dp)
            .semantics(mergeDescendants = true) {
                if (switch != null) stateDescription = if (switch) "on" else "off"
            },
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        if (icon != null) Icon(icon, null, Modifier.size(22.dp), tint = if (enabled) iconTint else C.disabled)
        Column(Modifier.weight(1f)) {
            Text(title, style = rubik(18, color = color))
            if (subtitle != null) Text(subtitle, style = rubik(14, color = if (enabled) C.text2 else C.disabled), modifier = Modifier.padding(top = 4.dp))
        }
        if (value != null) Text(value, style = rubik(15, color = if (enabled) C.blue else C.disabled))
        if (switch != null && onClick != null && onSwitch != null) {
            Box(Modifier.width(1.dp).height(32.dp).background(C.switchOff))
            Box(Modifier.clickable(enabled = enabled) { onSwitch(!switch) }.padding(8.dp)) { SwitchMark(switch, enabled = enabled) }
        } else if (switch != null) SwitchMark(switch, enabled = enabled)
        if (chevron) Icon(Icons.chevronRight, null, Modifier.size(18.dp), tint = C.text2)
        if (external) Icon(Icons.external, null, Modifier.size(18.dp), tint = C.text2)
    }
}

/** A slider in the app's colours (0.0.15): a thin track and a round knob, as the mockups draw it.
 *  It moves under the finger; `onDone` when it is let go. */
@Composable
fun AppSlider(
    value: Float, onChange: (Float) -> Unit, range: ClosedFloatingPointRange<Float>, label: String, modifier: Modifier = Modifier,
    color: Color = C.blue, steps: Int = 0, onDone: () -> Unit = {}, enabled: Boolean = true,
) {
    val span = (range.endInclusive - range.start).takeIf { it > 0f } ?: 1f
    fun snap(v: Float): Float {
        val c = v.coerceIn(range.start, range.endInclusive)
        if (steps <= 0) return c
        val step = span / (steps + 1)
        return range.start + kotlin.math.round((c - range.start) / step) * step
    }
    val track = if (enabled) color else C.disabled
    Box(
        modifier.fillMaxWidth().height(44.dp)
            .semantics {
                contentDescription = label
                progressBarRangeInfo = androidx.compose.ui.semantics.ProgressBarRangeInfo(value, range, steps)
                if (enabled) setProgress { v -> onChange(snap(v)); onDone(); true }
            }
            .then(
                if (!enabled) Modifier else Modifier
                    .pointerInput(range, steps) {
                        detectTapGestures { o -> onChange(snap(range.start + o.x / size.width * span)); onDone() }
                    }
                    .pointerInput(range, steps) {
                        detectHorizontalDragGestures(onDragEnd = onDone) { change, _ ->
                            change.consume()
                            onChange(snap(range.start + change.position.x / size.width * span))
                        }
                    },
            ),
    ) {
        Canvas(Modifier.fillMaxSize().padding(horizontal = 8.dp)) {
            val y = size.height / 2
            val x = ((value - range.start) / span).coerceIn(0f, 1f) * size.width
            drawLine(Color(0xFF5A5A58), Offset(0f, y), Offset(size.width, y), 3.dp.toPx())
            drawLine(track, Offset(0f, y), Offset(x, y), 3.dp.toPx())
            drawCircle(track, 8.dp.toPx(), Offset(x, y))
        }
    }
}

/** 0.5.10 Empty state. */
@Composable
fun EmptyState(icon: ImageVector, heading: String, text: String, action: String? = null, onAction: () -> Unit = {}, modifier: Modifier = Modifier) {
    Column(modifier.padding(40.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Box(Modifier.size(112.dp).clip(CircleShape).background(C.surface), contentAlignment = Alignment.Center) {
            Icon(icon, null, Modifier.size(56.dp), tint = Color(0xFF8A8883))
        }
        Spacer(Modifier.height(8.dp))
        Text(heading, style = rubik(20, FontWeight.Medium), textAlign = TextAlign.Center)
        Text(text, style = rubik(15, color = C.text2).copy(lineHeight = 22.sp), textAlign = TextAlign.Center)
        if (action != null) {
            Box(
                Modifier.padding(top = 12.dp).height(48.dp).clip(RoundedCornerShape(24.dp)).background(C.blue).clickable(onClick = onAction)
                    .padding(horizontal = 28.dp),
                contentAlignment = Alignment.Center,
            ) { Text(action, style = rubik(16, FontWeight.Medium, C.inkDeep)) }
        }
    }
}

/** A filled button of a dialog or a screen. */
@Composable
fun FilledButton(text: String, onClick: () -> Unit, modifier: Modifier = Modifier, enabled: Boolean = true) {
    Box(
        modifier.height(48.dp).clip(RoundedCornerShape(24.dp)).background(if (enabled) C.blue else C.switchOff)
            .clickable(enabled = enabled, onClick = onClick).padding(horizontal = 24.dp),
        contentAlignment = Alignment.Center,
    ) { Text(text, style = rubik(16, FontWeight.Medium, if (enabled) C.inkDeep else C.disabled)) }
}

@Composable
fun TextButton(text: String, onClick: () -> Unit, modifier: Modifier = Modifier, color: Color = C.blue, enabled: Boolean = true) {
    Box(
        modifier.heightIn(min = 48.dp).clip(RoundedCornerShape(24.dp)).clickable(enabled = enabled, onClick = onClick).padding(horizontal = 16.dp),
        contentAlignment = Alignment.Center,
    ) { Text(text, style = rubik(16, FontWeight.Medium, if (enabled) color else C.disabled)) }
}
