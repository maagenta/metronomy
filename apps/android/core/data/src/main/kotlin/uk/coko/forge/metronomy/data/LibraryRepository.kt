package uk.coko.forge.metronomy.data

import android.content.Context
import androidx.room.Room
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.withContext
import uk.coko.forge.metronomy.model.Adjustments
import uk.coko.forge.metronomy.model.Mode
import uk.coko.forge.metronomy.model.Preset
import uk.coko.forge.metronomy.model.Setlist
import uk.coko.forge.metronomy.model.json
import uk.coko.forge.metronomy.model.newId
import uk.coko.forge.metronomy.model.parsePattern
import uk.coko.forge.metronomy.model.readCountIn
import uk.coko.forge.metronomy.model.readMute
import uk.coko.forge.metronomy.model.readSpeedTrainer
import uk.coko.forge.metronomy.model.readTimer
import uk.coko.forge.metronomy.model.toJson

/** The library as the screens list it; `unreadable` counts presets that could not be read
 *  (DATA-FORMAT §2.4). */
data class Library(val presets: List<Preset> = emptyList(), val setlists: List<Setlist> = emptyList(), val unreadable: Int = 0)

/** What Undo of a delete puts back (ADR-0033). */
data class PresetUndo(val presets: List<Pair<Preset, Int>>, val items: List<SetlistItemEntity>)
data class SetlistUndo(val setlists: List<Pair<Setlist, Int>>)

/**
 * Presets and setlists in Room (DATA-FORMAT §2): the queries and the transactions of the web's
 * db.ts, with the same schema. Every write runs on the IO thread in one transaction and gives the
 * library back, which [library] then holds.
 */
class LibraryRepository(context: Context) {
    private val db = Room.databaseBuilder(context, MetronomyDatabase::class.java, "metronomy.db").build()
    private val dao = db.library()

    @OptIn(ExperimentalCoroutinesApi::class)
    private val io = Dispatchers.IO.limitedParallelism(1)

    private val _library = MutableStateFlow(Library())
    val library: StateFlow<Library> = _library

    suspend fun load(): Library = withContext(io) { read() }

    private fun read(): Library {
        val presets = mutableListOf<Preset>()
        var unreadable = 0
        for (r in dao.presets()) {
            val p = toPreset(r)
            if (p != null) presets.add(p) else unreadable++
        }
        val bySetlist = dao.items().groupBy({ it.setlistId }, { it.presetId })
        val setlists = dao.setlists().map { Setlist(it.id, it.name, bySetlist[it.id].orEmpty(), it.pauseBetweenItemsSeconds) }
        return Library(presets, setlists, unreadable).also { _library.value = it }
    }

    private fun toPreset(r: PresetEntity): Preset? = try {
        parsePattern(r.pattern)
        val adj = Adjustments()
        Preset(
            id = r.id, name = r.name,
            mode = if (r.mode == "Standard") Mode.Standard else Mode.Advanced,
            tempo = r.tempo, pattern = r.pattern,
            countIn = readCountIn(json.parseToJsonElement(r.countIn), adj),
            timer = readTimer(json.parseToJsonElement(r.timer), adj),
            mute = readMute(json.parseToJsonElement(r.mute), adj),
            speedTrainer = readSpeedTrainer(json.parseToJsonElement(r.speedTrainer), adj),
        )
    } catch (_: Exception) {
        null // marked unreadable and reported; the rest of the library loads
    }

    private fun entity(p: Preset, createdAt: Long, updatedAt: Long, sortIndex: Int) = PresetEntity(
        id = p.id, name = p.name, createdAt = createdAt, updatedAt = updatedAt, sortIndex = sortIndex,
        beatsPerBar = parsePattern(p.pattern).size, mode = p.mode.name, tempo = p.tempo, pattern = p.pattern,
        countIn = p.countIn.toJson().toString(), timer = p.timer.toJson().toString(),
        mute = p.mute.toJson().toString(), speedTrainer = p.speedTrainer.toJson().toString(),
    )

    /** A new preset at the end, or right under `after` (a copy); an existing one in its place,
     *  keeping its id, so it stays in its setlists. */
    suspend fun savePreset(p: Preset, after: String? = null): Library = withContext(io) {
        db.runInTransaction { savePresetIn(p, after) }
        read()
    }

    private fun savePresetIn(p: Preset, after: String?) {
        val now = System.currentTimeMillis()
        val existing = dao.preset(p.id)
        if (existing != null) {
            dao.updatePreset(entity(p, existing.createdAt, now, existing.sortIndex))
            return
        }
        val index = if (after != null) {
            val i = (dao.preset(after)?.sortIndex ?: -1) + 1
            dao.shiftPresets(i)
            i
        } else dao.lastPresetIndex() + 1
        dao.insertPreset(entity(p, now, now, index))
    }

    /** Deletes presets and takes them out of their setlists in one transaction, closing the gaps
     *  (ADR-0033). Returns what Undo puts back. */
    suspend fun deletePresets(ids: List<String>): Pair<Library, PresetUndo> = withContext(io) {
        val presets = mutableListOf<Pair<Preset, Int>>()
        val items = mutableListOf<SetlistItemEntity>()
        db.runInTransaction {
            for (id in ids) {
                val row = dao.preset(id) ?: continue
                toPreset(row)?.let { presets.add(it to row.sortIndex) }
                items.addAll(dao.itemsWith(id))
                dao.deleteItemsWith(id)
                dao.deletePreset(id)
            }
            // Close the gaps: positions stay dense and 0-based (DATA-FORMAT §2.2).
            for (setlistId in items.map { it.setlistId }.toSet()) renumber(setlistId)
        }
        read() to PresetUndo(presets, items)
    }

    private fun renumber(setlistId: String) {
        val items = dao.itemsOf(setlistId)
        // Two passes, so the UNIQUE(setlistId, position) never meets two rows at once.
        items.forEachIndexed { i, it -> dao.setPosition(it.id, -1 - i) }
        items.forEachIndexed { i, it -> dao.setPosition(it.id, i) }
    }

    /** Undo of deletePresets: each preset and each item back at its place. */
    suspend fun restorePresets(undo: PresetUndo): Library = withContext(io) {
        val now = System.currentTimeMillis()
        db.runInTransaction {
            // A delete leaves its places free, so each comes back to its own; the others move only if
            // something took that place since, or the second one back would push the rest down.
            for ((p, sortIndex) in undo.presets.sortedBy { it.second }) {
                if (dao.presetsAt(sortIndex) > 0) dao.shiftPresets(sortIndex)
                dao.insertPreset(entity(p, now, now, sortIndex))
            }
            for ((setlistId, items) in undo.items.groupBy { it.setlistId }) {
                if (dao.setlist(setlistId) == null) continue
                val current = dao.itemsOf(setlistId).map { it.id to it.presetId }.toMutableList()
                for (it in items.sortedBy { i -> i.position }) current.add(minOf(it.position, current.size), it.id to it.presetId)
                writeItems(setlistId, current)
            }
        }
        read()
    }

    private fun writeItems(setlistId: String, items: List<Pair<String, String>>) {
        dao.deleteItemsOf(setlistId)
        items.forEachIndexed { i, (id, presetId) -> dao.insertItem(SetlistItemEntity(id, setlistId, i, presetId)) }
    }

    suspend fun saveSetlist(s: Setlist, after: String? = null): Library = withContext(io) {
        db.runInTransaction { saveSetlistIn(s, after) }
        read()
    }

    private fun saveSetlistIn(s: Setlist, after: String?) {
        val now = System.currentTimeMillis()
        val existing = dao.setlist(s.id)
        if (existing != null) {
            dao.updateSetlist(existing.copy(name = s.name, pauseBetweenItemsSeconds = s.pauseBetweenItemsSeconds, updatedAt = now))
        } else {
            val index = if (after != null) {
                val i = (dao.setlist(after)?.sortIndex ?: -1) + 1
                dao.shiftSetlists(i)
                i
            } else dao.lastSetlistIndex() + 1
            dao.insertSetlist(SetlistEntity(s.id, s.name, now, now, index, s.pauseBetweenItemsSeconds))
        }
        writeItems(s.id, s.presetIds.map { newId() to it })
    }

    suspend fun setPause(setlistId: String, seconds: Int): Library = withContext(io) {
        dao.setPause(setlistId, seconds, System.currentTimeMillis())
        read()
    }

    suspend fun deleteSetlists(ids: List<String>): Pair<Library, SetlistUndo> = withContext(io) {
        val lib = read()
        val removed = mutableListOf<Pair<Setlist, Int>>()
        db.runInTransaction {
            for (id in ids) {
                val s = lib.setlists.firstOrNull { it.id == id } ?: continue
                removed.add(s to (dao.setlist(id)?.sortIndex ?: 0))
                dao.deleteSetlist(id)
            }
        }
        read() to SetlistUndo(removed)
    }

    suspend fun restoreSetlists(undo: SetlistUndo): Library = withContext(io) {
        val now = System.currentTimeMillis()
        val known = dao.presets().map { it.id }.toSet()
        db.runInTransaction {
            for ((s, sortIndex) in undo.setlists.sortedBy { it.second }) {
                if (dao.setlistsAt(sortIndex) > 0) dao.shiftSetlists(sortIndex)
                dao.insertSetlist(SetlistEntity(s.id, s.name, now, now, sortIndex, s.pauseBetweenItemsSeconds))
                writeItems(s.id, s.presetIds.filter { it in known }.map { newId() to it })
            }
        }
        read()
    }

    /** Writes an import in one transaction: the presets, then the setlists (METRONOMY-FILE §7). */
    suspend fun writeImport(presets: List<Preset>, setlists: List<Setlist>): Library = withContext(io) {
        db.runInTransaction {
            presets.forEach { savePresetIn(it, null) }
            setlists.forEach { saveSetlistIn(it, null) }
        }
        read()
    }
}
