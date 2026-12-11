package uk.coko.forge.metronomy.audio

import android.content.Context
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.doubleOrNull
import uk.coko.forge.metronomy.model.SoundSpec
import uk.coko.forge.metronomy.model.Sounds
import uk.coko.forge.metronomy.model.json
import java.io.File
import kotlin.math.roundToInt

/**
 * The sounds, decoded once by tickwave_ogg (ADR-0026) and kept by id: the built-in ones from the
 * app's assets (tickwave/sounds/, ADR-0046 item 5), My sounds from `filesDir/sounds/<uuid>.ogg`.
 * Called on the loader thread only.
 */
internal class SoundBank(private val context: Context) {
    private val decoded = HashMap<String, Long>()

    init {
        Sounds.drumBases = readDrumBases(context)
    }

    private fun handle(id: String): Long {
        decoded[id]?.let { return it }
        val bytes: ByteArray? = Sounds.builtIn(id)?.let { b ->
            try { context.assets.open("sounds/${b.file}").use { it.readBytes() } } catch (_: Exception) { null }
        } ?: if (id.startsWith("user.")) {
            val f = File(context.filesDir, "sounds/${id.removePrefix("user.")}.ogg")
            if (f.isFile) f.readBytes() else null
        } else null
        val h = if (bytes != null) NativeEngine.sampleDecode(bytes) else 0L
        if (h == 0L) {
            // A sound that cannot be read plays as the default (DATA-FORMAT §3).
            if (id != Sounds.ROLE_DEFAULT) return handle(Sounds.ROLE_DEFAULT)
            return 0L
        }
        decoded[id] = h
        return h
    }

    /** The three roles as the C functions take them: three handles, and pitch, gain, length each. */
    fun roles(spec: SoundSpec): Pair<LongArray, DoubleArray>? {
        val handles = LongArray(3)
        val values = DoubleArray(9)
        spec.roles.forEachIndexed { i, role ->
            val h = handle(role.sound)
            if (h == 0L) return null
            // The sound's base is set on its handle before tickwave prepares it (ADR-0061); a sound
            // that fell back to the default plays it as recorded, at the default's base.
            val isOwn = decoded[role.sound] == h
            val fallbackBase = Sounds.builtIn(Sounds.ROLE_DEFAULT)?.baseHz ?: role.base
            NativeEngine.sampleSetBase(h, if (isOwn) role.base else fallbackBase)
            handles[i] = h
            values[3 * i] = if (isOwn) role.hz else fallbackBase
            values[3 * i + 1] = 1.0
            values[3 * i + 2] = role.lengthMs.toDouble()
        }
        return handles to values
    }

    fun decodeUser(id: String, bytes: ByteArray): DecodedInfo? {
        val h = NativeEngine.sampleDecode(bytes)
        if (h == 0L) return null
        val rate = NativeEngine.sampleRate(h)
        val ms = if (rate > 0) (NativeEngine.sampleLength(h) * 1000.0 / rate).roundToInt() else 0
        val pitch = DoubleArray(2)
        val detected = NativeEngine.sampleDetect(h, pitch)
        decoded["user.$id"]?.let { NativeEngine.sampleRelease(it) }
        decoded["user.$id"] = h
        return DecodedInfo(ms, if (detected) pitch[0] else 0.0, if (detected) pitch[1] else 1.0)
    }

    fun forget(id: String) {
        decoded.remove(id)?.let { NativeEngine.sampleRelease(it) }
    }

    fun lengthMs(id: String): Int {
        val h = handle(id)
        if (h == 0L) return 0
        val rate = NativeEngine.sampleRate(h)
        return if (rate > 0) (NativeEngine.sampleLength(h) * 1000.0 / rate).roundToInt() else 0
    }

    private fun readDrumBases(context: Context): Map<String, Double> = try {
        val text = context.assets.open("sounds/drums/pitches.json").use { it.readBytes().decodeToString() }
        val root = json.parseToJsonElement(text) as JsonObject
        (root["sounds"] as JsonArray).mapNotNull { e ->
            val o = e as? JsonObject ?: return@mapNotNull null
            val file = (o["file"] as? JsonPrimitive)?.content ?: return@mapNotNull null
            val hz = (o["base_hz"] as? JsonPrimitive)?.doubleOrNull ?: return@mapNotNull null
            file.removeSuffix(".ogg") to hz
        }.toMap()
    } catch (_: Exception) {
        emptyMap()
    }
}
