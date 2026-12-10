package uk.coko.forge.metronomy.ui.library

import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.gestures.detectDragGesturesAfterLongPress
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
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.SwipeToDismissBox
import androidx.compose.material3.SwipeToDismissBoxValue
import androidx.compose.material3.Text
import androidx.compose.material3.rememberSwipeToDismissBoxState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import uk.coko.forge.metronomy.R
import uk.coko.forge.metronomy.app.AppController
import uk.coko.forge.metronomy.app.LibraryTab as Tab
import uk.coko.forge.metronomy.app.S
import uk.coko.forge.metronomy.app.Screen
import uk.coko.forge.metronomy.app.Sheet
import uk.coko.forge.metronomy.model.Format
import uk.coko.forge.metronomy.model.MICRO
import uk.coko.forge.metronomy.model.Mode
import uk.coko.forge.metronomy.model.Preset
import uk.coko.forge.metronomy.model.Setlist
import uk.coko.forge.metronomy.model.newId
import uk.coko.forge.metronomy.model.tryParse
import uk.coko.forge.metronomy.ui.C
import uk.coko.forge.metronomy.ui.CheckMark
import uk.coko.forge.metronomy.ui.EmptyState
import uk.coko.forge.metronomy.ui.GroupHeader
import uk.coko.forge.metronomy.ui.HeaderAction
import uk.coko.forge.metronomy.ui.IconBtn
import uk.coko.forge.metronomy.ui.Icons
import uk.coko.forge.metronomy.ui.NameField
import uk.coko.forge.metronomy.ui.NumberField
import uk.coko.forge.metronomy.ui.PrefRow
import uk.coko.forge.metronomy.ui.ScreenHeader
import uk.coko.forge.metronomy.ui.SearchField
import uk.coko.forge.metronomy.ui.Segmented
import uk.coko.forge.metronomy.ui.Sheet as SheetFrame
import uk.coko.forge.metronomy.ui.TextButton
import uk.coko.forge.metronomy.ui.main.MainControls
import uk.coko.forge.metronomy.ui.rubik
import java.text.Normalizer
import kotlin.math.roundToInt

/** Matches the words typed, ignoring case and accents (PR-6, SE-6). */
fun matches(text: String, query: String): Boolean {
    fun fold(s: String) = Normalizer.normalize(s, Normalizer.Form.NFD).replace(Regex("\\p{M}"), "").lowercase()
    val hay = fold(text)
    return fold(query).split(Regex("\\s+")).filter { it.isNotEmpty() }.all { it in hay }
}

private fun bpm(p: Preset) = (p.tempo.toDouble() / MICRO).roundToInt()

/** 0.1.2 Top tabs. */
@Composable
fun TopTabs(names: List<String>, selected: Int, onSelect: (Int) -> Unit) {
    Row(Modifier.fillMaxWidth().height(56.dp)) {
        names.forEachIndexed { i, name ->
            val on = i == selected
            Box(Modifier.weight(1f).fillMaxSize().clickable { onSelect(i) }.semantics { this.selected = on }, contentAlignment = Alignment.Center) {
                Text(name, style = rubik(17, FontWeight.Medium, if (on) C.text else C.text3))
                Box(Modifier.align(Alignment.BottomCenter).fillMaxWidth().height(if (on) 3.dp else 1.dp).background(if (on) C.blue else C.line))
            }
        }
    }
}

/** 0.5.8 Item row: a row of a setlist. */
@Composable
fun ItemRow(position: Int, name: String, bpm: Int, current: Boolean = false, queued: Boolean = false, modifier: Modifier = Modifier, onClick: (() -> Unit)? = null, trailing: @Composable () -> Unit = {}) {
    Row(
        modifier.fillMaxWidth().heightIn(min = 56.dp).background(if (current) C.current else Color.Transparent)
            .then(if (onClick != null) Modifier.clickable(onClick = onClick) else Modifier)
            .padding(start = 20.dp, end = 12.dp, top = 8.dp, bottom = 8.dp)
            .semantics(mergeDescendants = true) { if (current) selected = true },
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        Box(Modifier.width(14.dp)) { if (current) Icon(Icons.playSmall, null, Modifier.size(14.dp), tint = C.blue) }
        Text(
            "$position", style = rubik(16, color = C.text2),
            modifier = Modifier.width(26.dp).then(if (queued) Modifier.clip(RoundedCornerShape(6.dp)).background(C.blue.copy(alpha = 0.25f)) else Modifier),
        )
        Text(name, style = rubik(20), maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.weight(1f))
        Text("$bpm", style = rubik(16, color = C.text3))
        trailing()
    }
}

/** Library, Presets and Setlists (UI-SPEC §5, screens 10 and 11). */
@OptIn(ExperimentalFoundationApi::class, ExperimentalMaterial3Api::class)
@Composable
fun LibraryTab(app: AppController, s: S) {
    val tab = s.ui.libraryTab
    val presets = tab == Tab.Presets
    var selecting by remember { mutableStateOf<Set<String>?>(null) }
    val query = s.ui.librarySearch
    val all: List<Any> = if (presets) s.library.presets else s.library.setlists
    val list: List<Any> = if (presets) s.library.presets.filter { matches(it.name, query) } else s.library.setlists.filter { matches(it.name, query) }
    val listState = rememberLazyListState()
    Box(Modifier.fillMaxSize()) {
        Column(Modifier.fillMaxSize()) {
            val sel = selecting
            if (sel != null) {
                Row(Modifier.fillMaxWidth().height(56.dp).background(C.surface).padding(horizontal = 4.dp), verticalAlignment = Alignment.CenterVertically) {
                    IconBtn(Icons.close, stringResource(R.string.leave_selection), { selecting = null }, tint = C.text, iconSize = 24.dp)
                    Text(pluralStringResource(R.plurals.n_selected, sel.size, sel.size), style = rubik(20, FontWeight.Medium), modifier = Modifier.weight(1f))
                    IconBtn(Icons.selectAll, stringResource(R.string.select_all), { selecting = list.map { if (it is Preset) it.id else (it as Setlist).id }.toSet() }, tint = C.text, iconSize = 24.dp)
                    IconBtn(Icons.trash, stringResource(R.string.delete_n, sel.size), {
                        if (sel.isEmpty()) return@IconBtn
                        if (presets) app.deletePresets(sel.toList()) else app.deleteSetlists(sel.toList())
                        selecting = null
                    }, tint = if (sel.isEmpty()) C.disabled else C.text, iconSize = 24.dp, enabled = sel.isNotEmpty())
                }
            } else {
                TopTabs(listOf(stringResource(R.string.presets), stringResource(R.string.setlists)), if (presets) 0 else 1) {
                    app.updateUi { ui -> ui.copy(libraryTab = if (it == 0) Tab.Presets else Tab.Setlists, librarySearch = "") }
                }
            }
            if (all.isEmpty()) {
                if (presets) EmptyState(Icons.presetsEmpty, stringResource(R.string.no_presets), stringResource(R.string.no_presets_text_touch), modifier = Modifier.fillMaxWidth().weight(1f))
                else EmptyState(Icons.setlistsEmpty, stringResource(R.string.no_setlists), stringResource(R.string.no_setlists_text_touch), modifier = Modifier.fillMaxWidth().weight(1f))
            } else {
                if (sel == null) {
                    SearchField(
                        query, { q -> app.updateUi { it.copy(librarySearch = q) } },
                        stringResource(if (presets) R.string.search_presets else R.string.search_setlists), stringResource(R.string.search),
                        stringResource(R.string.clear_search), Modifier.padding(start = 16.dp, end = 16.dp, top = 16.dp, bottom = 8.dp),
                    )
                }
                if (list.isEmpty()) {
                    EmptyState(
                        Icons.searchEmpty, stringResource(R.string.no_results, query), stringResource(R.string.no_results_text),
                        stringResource(R.string.clear_search), { app.updateUi { it.copy(librarySearch = "") } }, Modifier.fillMaxWidth().weight(1f),
                    )
                } else {
                    LazyColumn(Modifier.weight(1f), state = listState) {
                        itemsIndexed(list, key = { _, it -> if (it is Preset) it.id else (it as Setlist).id }) { i, item ->
                            val id = if (item is Preset) item.id else (item as Setlist).id
                            val name = if (item is Preset) item.name else (item as Setlist).name
                            val selected = sel?.contains(id) == true
                            val toggle = { selecting = (sel ?: emptySet()).let { if (id in it) it - id else it + id } }
                            val open = {
                                if (sel != null) toggle()
                                else if (item is Preset) app.loadPreset(item.id) else app.live.open(id)
                            }
                            val dismiss = rememberSwipeToDismissBoxState(positionalThreshold = { it * 0.5f })
                            // Swipe: past half the width the row is deleted; before that it springs back.
                            androidx.compose.runtime.LaunchedEffect(dismiss.currentValue) {
                                if (dismiss.currentValue != SwipeToDismissBoxValue.Settled) {
                                    if (item is Preset) app.deletePresets(listOf(id)) else app.deleteSetlists(listOf(id))
                                    dismiss.snapTo(SwipeToDismissBoxValue.Settled)
                                }
                            }
                            SwipeToDismissBox(
                                dismiss, enableDismissFromStartToEnd = sel == null, enableDismissFromEndToStart = sel == null,
                                backgroundContent = {
                                    Box(Modifier.fillMaxSize().background(Color(0xFF7A2427)).padding(horizontal = 24.dp), contentAlignment = Alignment.CenterEnd) {
                                        Icon(Icons.trash, null, Modifier.size(24.dp), tint = C.text)
                                    }
                                },
                            ) {
                                Row(
                                    Modifier.fillMaxWidth().background(if (selected) C.surface else if (!presets && i % 2 == 1) C.surface2 else C.ink)
                                        .combinedClickable(onClick = open, onLongClick = toggle)
                                        .padding(start = 20.dp, end = 8.dp, top = 10.dp, bottom = 10.dp)
                                        .heightIn(min = 44.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                ) {
                                    if (sel != null) Box(Modifier.size(48.dp).padding(end = 8.dp), contentAlignment = Alignment.Center) { CheckMark(selected) }
                                    Column(Modifier.weight(1f).semantics(mergeDescendants = true) {}) {
                                        Text(name, style = rubik(20), maxLines = 1, overflow = TextOverflow.Ellipsis)
                                        if (item is Preset) {
                                            Row(Modifier.padding(top = 6.dp), verticalAlignment = Alignment.CenterVertically) {
                                                Icon(if (item.mode == Mode.Advanced) Icons.pattern else Icons.metronome, null, Modifier.size(20.dp), tint = C.text3)
                                                Text(app.presetSummary(item.tempo, item.pattern), style = rubik(16, color = C.text3), modifier = Modifier.padding(start = 14.dp))
                                            }
                                        }
                                    }
                                    if (sel == null) RowMenu(app, name, item)
                                }
                            }
                        }
                        item { Spacer(Modifier.height(104.dp)) }
                    }
                }
            }
        }
        if (selecting == null) {
            val addLabel = stringResource(if (presets) R.string.add_preset else R.string.add_setlist)
            Box(
                Modifier.align(Alignment.BottomEnd).padding(16.dp).size(56.dp).clip(RoundedCornerShape(16.dp)).background(C.blue)
                    .clickable { if (presets) app.editPreset(null) else app.editSetlist(null) }
                    .semantics { contentDescription = addLabel },
                contentAlignment = Alignment.Center,
            ) { Icon(Icons.add, null, Modifier.size(28.dp), tint = C.inkDeep) }
        }
    }
}

/** 0.5.9 Row menu: Edit, Copy, Delete. */
@Composable
private fun RowMenu(app: AppController, name: String, item: Any) {
    var open by remember { mutableStateOf(false) }
    Box {
        IconBtn(Icons.more, stringResource(R.string.more_options_for, name), { open = true }, tint = C.text, iconSize = 24.dp)
        DropdownMenu(open, { open = false }, containerColor = C.menu) {
            DropdownMenuItem(text = { Text(stringResource(R.string.edit), style = rubik(16)) }, onClick = {
                open = false
                if (item is Preset) app.editPreset(item.id) else app.editSetlist((item as Setlist).id)
            })
            DropdownMenuItem(text = { Text(stringResource(R.string.copy), style = rubik(16)) }, onClick = {
                open = false
                if (item is Preset) app.copyPreset(item.id) else app.copySetlist((item as Setlist).id)
            })
            DropdownMenuItem(text = { Text(stringResource(R.string.delete), style = rubik(16)) }, onClick = {
                open = false
                if (item is Preset) app.deletePresets(listOf(item.id)) else app.deleteSetlists(listOf((item as Setlist).id))
            })
        }
    }
}

// ---- 4.3 Preset editor: the main screen's controls over the preset, borrowed for the time ----

@Composable
fun PresetEditor(app: AppController, s: S, screen: Screen.PresetEditor) {
    val draft = app.draft ?: return
    val isNew = draft.presetId == null
    val id = draft.presetId ?: draft.original.id
    val name = draft.name
    var asking by remember { mutableStateOf(false) }
    val trimmed = name.trim()
    val error = when {
        trimmed.isEmpty() -> stringResource(R.string.name_empty)
        app.nameTaken(trimmed, id) -> stringResource(R.string.name_taken_preset)
        else -> null
    }
    fun save() {
        if (error != null) return
        app.saveDraft(name) { p -> if (screen.fromSetlist) SetlistDraft.add(p.id) }
    }
    fun close() {
        if (!isNew && app.draftChanged(trimmed, id)) asking = true else app.back()
    }
    androidx.activity.compose.BackHandler { close() }
    Column(Modifier.fillMaxSize()) {
        ScreenHeader(stringResource(if (isNew) R.string.new_preset else R.string.edit_preset), stringResource(R.string.back), ::close) {
            HeaderAction(stringResource(R.string.save), error == null, ::save)
        }
        NameField(name, { draft.name = it }, stringResource(R.string.name), if (trimmed.isEmpty()) null else error, Modifier.padding(horizontal = 16.dp), autoFocus = isNew, onDone = ::save)
        Segmented(
            listOf(Mode.Standard to stringResource(R.string.tab_metronome), Mode.Advanced to stringResource(R.string.tab_pattern)),
            s.state.mode, stringResource(R.string.mode), { app.setDraftMode(it) }, Modifier.padding(16.dp).fillMaxWidth(),
        )
        MainControls(app, s, inEditor = true, modifier = Modifier.weight(1f))
    }
    if (asking) {
        AlertDialog(
            onDismissRequest = { asking = false }, containerColor = C.surface2,
            title = { Text(stringResource(R.string.save_changes), style = rubik(22, FontWeight.Medium)) },
            text = { Text(stringResource(R.string.save_changes_text_a) + " " + trimmed + ". " + stringResource(R.string.save_changes_text_b), style = rubik(16, color = C.text3)) },
            confirmButton = { TextButton(stringResource(R.string.save), { asking = false; save() }, enabled = error == null) },
            dismissButton = {
                Row {
                    TextButton(stringResource(R.string.cancel), { asking = false })
                    TextButton(stringResource(R.string.discard), { asking = false; app.back() })
                }
            },
        )
    }
}

// ---- 4.4 Setlist editor ----

/** What the setlist editor holds, kept while a preset is made from it or the chooser is open. */
object SetlistDraft {
    var setlist by mutableStateOf<Setlist?>(null)
    var isNew = true
    var original: Setlist? = null

    fun add(presetId: String) {
        setlist = setlist?.let { it.copy(presetIds = it.presetIds + presetId) }
    }
}

fun AppController.editSetlist(id: String?) {
    val existing = id?.let { sid -> s.library.setlists.firstOrNull { it.id == sid } }
    SetlistDraft.isNew = existing == null
    SetlistDraft.original = existing
    SetlistDraft.setlist = existing ?: Setlist(newId(), "", emptyList(), 0)
    push(Screen.SetlistEditor(id))
}

@Composable
fun SetlistEditor(app: AppController, s: S, screen: Screen.SetlistEditor) {
    val draft = SetlistDraft.setlist ?: return
    val isNew = SetlistDraft.isNew
    var asking by remember { mutableStateOf(false) }
    var editingPause by remember { mutableStateOf(false) }
    var dragging by remember { mutableStateOf<Int?>(null) }
    val trimmed = draft.name.trim()
    val error = when {
        trimmed.isEmpty() -> stringResource(R.string.name_empty)
        app.nameTaken(trimmed, draft.id, setlist = true) -> stringResource(R.string.name_taken_setlist)
        else -> null
    }
    fun set(f: (Setlist) -> Setlist) { SetlistDraft.setlist = f(draft) }
    fun save() {
        if (error != null) return
        val saved = draft.copy(name = trimmed)
        app.saveSetlist(saved) {
            if (s.ui.live?.setlistId == saved.id) app.live.pauseChanged(saved.pauseBetweenItemsSeconds)
            SetlistDraft.setlist = null
            app.back()
        }
    }
    fun close() {
        val changed = if (isNew) trimmed.isNotEmpty() || draft.presetIds.isNotEmpty() else draft != SetlistDraft.original
        if (changed) asking = true else { SetlistDraft.setlist = null; app.back() }
    }
    androidx.activity.compose.BackHandler { close() }
    val byId = s.library.presets.associateBy { it.id }
    Column(Modifier.fillMaxSize()) {
        ScreenHeader(stringResource(if (isNew) R.string.new_setlist else R.string.edit_setlist), stringResource(R.string.back), ::close) {
            HeaderAction(stringResource(R.string.save), error == null, ::save)
        }
        NameField(draft.name, { v -> set { it.copy(name = v) } }, stringResource(R.string.name), if (trimmed.isEmpty()) null else error, Modifier.padding(horizontal = 16.dp), autoFocus = isNew)
        PauseRow(draft.pauseBetweenItemsSeconds, editingPause, { editingPause = it }) { v -> set { it.copy(pauseBetweenItemsSeconds = v) } }
        PrefRow(stringResource(R.string.select_presets), stringResource(R.string.select_presets_detail), icon = Icons.selectAll, chevron = true) {
            app.openSheet(Sheet.Chooser(emptyList()))
        }
        PrefRow(stringResource(R.string.create_new_preset), stringResource(R.string.create_new_preset_detail), icon = Icons.add, chevron = true) {
            app.editPreset(null, fromSetlist = true)
        }
        GroupHeader(stringResource(R.string.items))
        if (draft.presetIds.isEmpty()) {
            Column(Modifier.fillMaxWidth().padding(horizontal = 32.dp, vertical = 40.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                Text(stringResource(R.string.no_presets_yet), style = rubik(18))
                Text(stringResource(R.string.setlist_editor_empty), style = rubik(14, color = C.text2), modifier = Modifier.padding(top = 8.dp))
            }
        } else {
            val rowPx = with(androidx.compose.ui.platform.LocalDensity.current) { 56.dp.toPx() }
            val dragLabel = stringResource(R.string.drag_to_reorder)
            LazyColumn(Modifier.weight(1f)) {
                itemsIndexed(draft.presetIds, key = { i, id -> "$i-$id" }) { i, id ->
                    val p = byId[id] ?: return@itemsIndexed
                    var dy by remember { mutableStateOf(0f) }
                    ItemRow(
                        i + 1, p.name, bpm(p), modifier = Modifier.background(if (dragging == i) C.current else Color.Transparent),
                    ) {
                        // Drag the handle to reorder (PR-3).
                        Box(
                            Modifier.size(48.dp).pointerInput(draft.presetIds) {
                                detectDragGesturesAfterLongPress(
                                    onDragStart = { dragging = i; dy = 0f },
                                    onDragEnd = { dragging = null },
                                    onDragCancel = { dragging = null },
                                ) { change, amount ->
                                    change.consume()
                                    dy += amount.y
                                    val steps = (dy / rowPx).toInt()
                                    val from = dragging ?: return@detectDragGesturesAfterLongPress
                                    if (steps != 0) {
                                        val to = (from + steps).coerceIn(0, draft.presetIds.size - 1)
                                        val ids = SetlistDraft.setlist!!.presetIds.toMutableList()
                                        val x = ids.removeAt(from)
                                        ids.add(to, x)
                                        SetlistDraft.setlist = SetlistDraft.setlist!!.copy(presetIds = ids)
                                        dragging = to
                                        dy -= (to - from) * rowPx
                                    }
                                }
                            }.semantics { contentDescription = dragLabel },
                            contentAlignment = Alignment.Center,
                        ) { Icon(Icons.dragHandle, null, Modifier.size(24.dp), tint = C.text2) }
                        IconBtn(Icons.close, stringResource(R.string.remove_name, p.name), {
                            set { it.copy(presetIds = it.presetIds.filterIndexed { j, _ -> j != i }) }
                        }, iconSize = 22.dp)
                    }
                }
            }
        }
    }
    if (asking) {
        AlertDialog(
            onDismissRequest = { asking = false }, containerColor = C.surface2,
            title = { Text(stringResource(R.string.save_changes), style = rubik(22, FontWeight.Medium)) },
            text = { Text(stringResource(R.string.save_changes_text_a) + " " + trimmed + ". " + stringResource(R.string.save_changes_text_b), style = rubik(16, color = C.text3)) },
            confirmButton = { TextButton(stringResource(R.string.save), { asking = false; save() }, enabled = error == null) },
            dismissButton = {
                Row {
                    TextButton(stringResource(R.string.cancel), { asking = false })
                    TextButton(stringResource(R.string.discard), { asking = false; SetlistDraft.setlist = null; app.back() })
                }
            },
        )
    }
}

/** The pause between items (TM-10): the quarter rest, its name and its value as m:ss, or Off; a tap
 *  opens an mm:ss field, saved when confirmed, with no Save button. */
@Composable
fun PauseRow(seconds: Int, editing: Boolean, setEditing: (Boolean) -> Unit, onChange: (Int) -> Unit) {
    val label = stringResource(R.string.pause_between_items)
    if (!editing) {
        PrefRow(label, value = if (seconds > 0) Format.short(seconds.toLong()) else stringResource(R.string.off), icon = Icons.rest, help = stringResource(R.string.help_pause_between_items)) {
            setEditing(true)
        }
        return
    }
    Row(Modifier.fillMaxWidth().heightIn(min = 60.dp).padding(horizontal = 20.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
        Icon(Icons.rest, null, Modifier.size(9.7.dp, 24.dp), tint = C.blue)
        Text(label, style = rubik(18), modifier = Modifier.weight(1f))
        NumberField(
            Format.field(seconds.toLong()), label, { Format.readTime(it, 3599) }, { onChange(it); setEditing(false) },
            width = 96.dp, time = true, autoFocus = true, onDone = { setEditing(false) },
        )
    }
}

// ---- 4.4.1 Preset chooser ----

@Composable
fun ChooserSheet(app: AppController, s: S, sheet: Sheet.Chooser) {
    var chosen by remember { mutableStateOf(sheet.selected) }
    var query by remember { mutableStateOf("") }
    val presets = s.library.presets.filter { matches(it.name, query) }
    val n = chosen.size
    SheetFrame(stringResource(R.string.select_presets), { app.openSheet(null) }, action = {
        HeaderAction(if (n > 0) stringResource(R.string.add_n, n) else stringResource(R.string.add), n > 0) {
            chosen.forEach { SetlistDraft.add(it) }
            app.openSheet(null)
        }
    }) {
        SearchField(query, { query = it }, stringResource(R.string.search_presets), stringResource(R.string.search), stringResource(R.string.clear_search), Modifier.padding(horizontal = 16.dp, vertical = 8.dp))
        Column(Modifier.heightIn(max = 480.dp).verticalScroll(rememberScrollState())) {
            for (p in presets) {
                val on = p.id in chosen
                Row(
                    Modifier.fillMaxWidth().clickable { chosen = if (on) chosen - p.id else chosen + p.id }.padding(horizontal = 20.dp, vertical = 10.dp),
                    verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(16.dp),
                ) {
                    CheckMark(on)
                    Column(Modifier.weight(1f)) {
                        Text(p.name, style = rubik(18), maxLines = 1, overflow = TextOverflow.Ellipsis)
                        Text(app.presetSummary(p.tempo, p.pattern), style = rubik(14, color = C.text3))
                    }
                }
            }
        }
    }
}

/** The beats of a preset, for the rows that say them. */
fun beatsOf(p: Preset) = tryParse(p.pattern)?.size ?: 4

@Composable
fun Dot(on: Boolean) = Box(Modifier.size(8.dp).clip(CircleShape).background(if (on) C.blue else C.disabled))
