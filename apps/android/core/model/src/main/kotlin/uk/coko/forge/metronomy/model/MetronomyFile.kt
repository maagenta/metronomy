package uk.coko.forge.metronomy.model

import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonArray
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.doubleOrNull
import kotlinx.serialization.json.put
import java.nio.ByteBuffer
import java.nio.charset.CharacterCodingException
import java.nio.charset.CodingErrorAction
import java.time.Instant
import java.time.temporal.ChronoUnit
import kotlin.math.roundToInt

// The .metronomy file (METRONOMY-FILE.md): export and import. The import treats the file as
// untrusted input (§7): a size cap before parsing, a staging model, validation, then one
// transaction; no path is ever made from its contents, and nothing is written when it fails.
// The web's src/worker/file.ts is the same code.

object MetronomyFile {
    const val MAX_FILE_BYTES = 5 * 1024 * 1024
    private const val MAX_PRESETS = 2000
    private const val MAX_ITEMS = 500
    const val FORMAT_VERSION = 1

    enum class Error { NotMetronomy, TooBig, Reference, Limit }

    class Staged(val presets: List<Preset>, val setlists: List<Setlist>, val adjusted: Int, val newer: Boolean)

    data class Check(val presets: Int, val setlists: Int, val duplicatePresets: Int, val duplicateSetlists: Int)

    data class Result(val presets: Int, val setlists: Int, val adjusted: Int, val renamed: Int, val newer: Boolean)

    /** What the import writes, in one transaction: the presets, then the setlists. */
    class Write(val presets: List<Preset>, val setlists: List<Setlist>, val result: Result)

    fun export(presets: List<Preset>, setlists: List<Setlist>, versionCode: Int): String {
        val body = buildJsonObject {
            put("format", "metronomy.export")
            put("formatVersion", FORMAT_VERSION)
            put("exportedAt", Instant.now().truncatedTo(ChronoUnit.SECONDS).toString())
            put("app", buildJsonObject { put("name", "Metronomy"); put("versionCode", versionCode) })
            put("presets", buildJsonArray {
                for (p in presets) add(buildJsonObject {
                    put("id", p.id); put("name", p.name); put("mode", p.mode.name); put("tempo", p.tempo)
                    put("pattern", p.pattern)
                    put("countIn", p.countIn.toJson()); put("timer", p.timer.toJson())
                    put("mute", p.mute.toJson()); put("speedTrainer", p.speedTrainer.toJson())
                })
            })
            put("setlists", buildJsonArray {
                for (s in setlists) add(buildJsonObject {
                    put("id", s.id); put("name", s.name); put("pauseBetweenItemsSeconds", s.pauseBetweenItemsSeconds)
                    put("items", buildJsonArray { for (id in s.presetIds) add(buildJsonObject { put("presetId", id) }) })
                })
            })
        }
        return pretty.encodeToString(JsonElement.serializer(), body) + "\n"
    }

    private val pretty = kotlinx.serialization.json.Json { prettyPrint = true }

    /** Exporting a setlist includes every preset it lists (§4). */
    fun chosen(library: List<Preset>, setlists: List<Setlist>, presetIds: Set<String>, setlistIds: Set<String>): Pair<List<Preset>, List<Setlist>> {
        val lists = setlists.filter { it.id in setlistIds }
        val ids = presetIds.toMutableSet()
        lists.forEach { ids.addAll(it.presetIds) }
        return library.filter { it.id in ids } to lists
    }

    fun stage(bytes: ByteArray): Any /* Staged | Error */ {
        if (bytes.size > MAX_FILE_BYTES) return Error.TooBig
        val text = try {
            Charsets.UTF_8.newDecoder()
                .onMalformedInput(CodingErrorAction.REPORT)
                .onUnmappableCharacter(CodingErrorAction.REPORT)
                .decode(ByteBuffer.wrap(bytes)).toString()
        } catch (_: CharacterCodingException) {
            return Error.NotMetronomy
        }
        val root = try { json.parseToJsonElement(text) } catch (_: Exception) { return Error.NotMetronomy }
        val o = root as? JsonObject ?: return Error.NotMetronomy
        if ((o["format"] as? JsonPrimitive)?.content != "metronomy.export") return Error.NotMetronomy
        val version = (o["formatVersion"] as? JsonPrimitive)?.takeIf { !it.isString }?.doubleOrNull ?: return Error.NotMetronomy
        val rawPresets = o["presets"] as? JsonArray ?: JsonArray(emptyList())
        val rawSetlists = o["setlists"] as? JsonArray ?: JsonArray(emptyList())
        if (rawPresets.size > MAX_PRESETS) return Error.Limit
        val adj = Adjustments()
        val presets = mutableListOf<Preset>()
        try {
            for (raw in rawPresets) {
                val p = raw as? JsonObject ?: return Error.NotMetronomy
                val id = (p["id"] as? JsonPrimitive)?.takeIf { it.isString }?.content
                if (!isUuid(id)) return Error.NotMetronomy
                val rawName = (p["name"] as? JsonPrimitive)?.takeIf { it.isString }?.content
                if (rawName != null && rawName.trim().length > 120) adj.note()
                presets.add(validatePreset(p, id!!.lowercase(), if (rawName != null) cleanName(rawName) else "", adj))
            }
        } catch (_: PatternException) {
            return Error.NotMetronomy // a pattern Pattern::parse refuses rejects the file
        }
        val known = presets.map { it.id }.toSet()
        val setlists = mutableListOf<Setlist>()
        for (raw in rawSetlists) {
            val s = raw as? JsonObject ?: return Error.NotMetronomy
            val id = (s["id"] as? JsonPrimitive)?.takeIf { it.isString }?.content
            if (!isUuid(id)) return Error.NotMetronomy
            val items = s["items"] as? JsonArray ?: JsonArray(emptyList())
            if (items.size > MAX_ITEMS) return Error.Limit
            val presetIds = mutableListOf<String>()
            for (it in items) {
                val item = it as? JsonObject ?: return Error.NotMetronomy
                val pid = (item["presetId"] as? JsonPrimitive)?.takeIf { p -> p.isString }?.content
                if (!isUuid(pid)) return Error.NotMetronomy
                val lower = pid!!.lowercase()
                if (lower !in known) return Error.Reference
                presetIds.add(lower)
            }
            val pauseRaw = (s["pauseBetweenItemsSeconds"] as? JsonPrimitive)?.takeIf { !it.isString }?.doubleOrNull
            var pause = pauseRaw?.roundToInt() ?: 0
            if (pause !in 0..3599) {
                pause = pause.coerceIn(0, 3599)
                adj.note()
            }
            val name = (s["name"] as? JsonPrimitive)?.takeIf { it.isString }?.content?.let(::cleanName) ?: ""
            setlists.add(Setlist(id!!.lowercase(), name, presetIds, pause))
        }
        return Staged(presets, setlists, adj.count, version > FORMAT_VERSION)
    }

    fun check(staged: Staged, library: List<Preset>, setlists: List<Setlist>): Check {
        val presetIds = library.map { it.id }.toSet()
        val setlistIds = setlists.map { it.id }.toSet()
        return Check(
            staged.presets.size, staged.setlists.size,
            staged.presets.count { it.id in presetIds }, staged.setlists.count { it.id in setlistIds },
        )
    }

    /** With Add copies, duplicates get fresh ids and the references are rewritten; with Merge, they
     *  replace what the library holds (§7 item 6). Taken names get " (2)" (ADR-0034). */
    fun plan(staged: Staged, library: List<Preset>, setlists: List<Setlist>, merge: Boolean): Write {
        val presetIds = library.map { it.id }.toSet()
        val setlistIds = setlists.map { it.id }.toSet()
        val remap = mutableMapOf<String, String>()
        var renamed = 0
        val presetNames = library.map { it.id to it.name }.toMutableList()
        val presets = staged.presets.map { p ->
            var id = p.id
            if (id in presetIds && !merge) {
                id = newId(); remap[p.id] = id
            }
            val others = presetNames.filter { !merge || it.first != id }.map { it.second }
            val name = freeName(p.name.ifEmpty { "${(p.tempo / MICRO.toDouble()).roundToInt()} bpm" }, others)
            if (name != p.name) renamed++
            presetNames.add(id to name)
            p.copy(id = id, name = name)
        }
        val setlistNames = setlists.map { it.id to it.name }.toMutableList()
        val lists = staged.setlists.map { s ->
            var id = s.id
            if (id in setlistIds && !merge) id = newId()
            val others = setlistNames.filter { !merge || it.first != id }.map { it.second }
            val name = freeName(s.name.ifEmpty { "Setlist" }, others, "Setlist")
            if (name != s.name) renamed++
            setlistNames.add(id to name)
            s.copy(id = id, name = name, presetIds = s.presetIds.map { remap[it] ?: it })
        }
        return Write(presets, lists, Result(presets.size, lists.size, staged.adjusted, renamed, staged.newer))
    }
}
