package uk.coko.forge.metronomy.app

import android.net.Uri
import android.provider.OpenableColumns
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import uk.coko.forge.metronomy.R
import uk.coko.forge.metronomy.model.MySet
import uk.coko.forge.metronomy.model.MySound
import uk.coko.forge.metronomy.model.Prefs
import uk.coko.forge.metronomy.model.RoleSound
import uk.coko.forge.metronomy.model.Sounds
import uk.coko.forge.metronomy.model.freeName
import uk.coko.forge.metronomy.model.newId
import java.io.File

/**
 * My sounds (DATA-FORMAT §3.2) and My sets (§3.3). A file is untrusted input: no path is made from
 * it, it is capped at 1 MB before decoding, decoded before anything is written, and added all or
 * nothing: copied under a temporary name and renamed into place, then listed in `my_sounds`.
 */
class MySounds(private val app: AppController) {
    private val dir get() = File(app.context.filesDir, "sounds")

    /** Why a file was refused, for the inline message (5.2.13). */
    fun add(uri: Uri, onResult: (String?, String?) -> Unit) {
        app.scope.launch {
            val name = displayName(uri)
            val result = withContext(Dispatchers.IO) { read(uri) }
            if (result == null) {
                onResult(name, app.str(R.string.sound_too_big))
                return@launch
            }
            val id = newId()
            val info = app.engine.decodeUserSound(id, result)
            if (info == null) {
                onResult(name, app.str(R.string.sound_not_ogg))
                return@launch
            }
            if (info.lengthMs > 2000) {
                app.engine.forgetUserSound(id)
                onResult(name, app.str(R.string.sound_too_long))
                return@launch
            }
            val ok = withContext(Dispatchers.IO) {
                try {
                    dir.mkdirs()
                    val tmp = File(dir, "$id.tmp")
                    tmp.writeBytes(result)
                    tmp.renameTo(File(dir, "$id.ogg"))
                } catch (_: Exception) {
                    false
                }
            }
            if (!ok) {
                app.engine.forgetUserSound(id)
                onResult(name, app.str(R.string.nothing_added))
                return@launch
            }
            val base = Sounds.importedBase(info.detectedHz, info.flatness)
            val shown = freeName(name.substringBeforeLast('.').ifBlank { "Sound" }, app.s.prefs.mySounds.map { it.name }, "Sound")
            app.setPrefs { it.copy(mySounds = it.mySounds + MySound(id, shown, info.lengthMs, base)) }
            onResult(name, null)
        }
    }

    private fun read(uri: Uri): ByteArray? {
        val input = app.context.contentResolver.openInputStream(uri) ?: return ByteArray(0)
        input.use { stream ->
            val buf = java.io.ByteArrayOutputStream()
            val chunk = ByteArray(16 * 1024)
            var total = 0
            while (true) {
                val n = stream.read(chunk)
                if (n < 0) break
                total += n
                if (total > MAX_BYTES) return null // capped on the stream, before decoding
                buf.write(chunk, 0, n)
            }
            return buf.toByteArray()
        }
    }

    fun displayName(uri: Uri): String {
        try {
            app.context.contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { c ->
                if (c.moveToFirst()) return c.getString(0) ?: "Sound"
            }
        } catch (_: Exception) {
        }
        return uri.lastPathSegment ?: "Sound"
    }

    /** Deletes a sound, sending every role that named it to the default, in one write; the file
     *  stays while the snackbar offers Undo. */
    fun delete(id: String) {
        val before = app.s.prefs
        val soundId = "user.$id"
        val sound = before.mySounds.firstOrNull { it.id == id } ?: return
        fun role(r: RoleSound) = if (r.sound == soundId) r.copy(sound = Sounds.ROLE_DEFAULT) else r
        app.setPrefs { p ->
            p.copy(
                mySounds = p.mySounds.filter { it.id != id },
                customAccentSound = if (p.customAccentSound == soundId) Sounds.ROLE_DEFAULT else p.customAccentSound,
                customBeatSound = if (p.customBeatSound == soundId) Sounds.ROLE_DEFAULT else p.customBeatSound,
                customSubdivisionSound = if (p.customSubdivisionSound == soundId) Sounds.ROLE_DEFAULT else p.customSubdivisionSound,
                mySets = p.mySets.map { s -> s.copy(accent = role(s.accent), beat = role(s.beat), subdivision = role(s.subdivision)) },
            )
        }
        var undone = false
        app.snack(app.str(R.string.name_deleted, app.short(sound.name)), app.str(R.string.undo)) {
            undone = true
            app.setPrefs { p ->
                p.copy(
                    mySounds = before.mySounds, customAccentSound = before.customAccentSound, customBeatSound = before.customBeatSound,
                    customSubdivisionSound = before.customSubdivisionSound, mySets = before.mySets,
                )
            }
        }
        app.scope.launch {
            delay(7000)
            if (!undone && app.s.prefs.mySounds.none { it.id == id }) {
                app.engine.forgetUserSound(id)
                withContext(Dispatchers.IO) { File(dir, "$id.ogg").delete() }
            }
        }
    }

    fun setBase(id: String, hz: Double) {
        app.setPrefs { p -> p.copy(mySounds = p.mySounds.map { if (it.id == id) it.copy(baseHz = hz) else it }) }
    }

    /** Files of My sounds with no entry, left by a crash in between, are deleted at the start. */
    fun sweep() {
        val keep = app.s.prefs.mySounds.map { "${it.id}.ogg" }.toSet()
        app.scope.launch(Dispatchers.IO) {
            dir.listFiles()?.forEach { if (it.name !in keep) it.delete() }
        }
    }

    // ---- My sets (ADR-0032) ----

    /** Save as set: a copy of the nine custom values, selected at once (5.2.2.1). */
    fun saveSet(name: String) {
        val p = app.s.prefs
        val set = MySet(
            newId(), name.trim(),
            RoleSound(p.customAccentSound, p.customAccentHz, p.customAccentLengthMs),
            RoleSound(p.customBeatSound, p.customBeatHz, p.customBeatLengthMs),
            RoleSound(p.customSubdivisionSound, p.customSubdivisionHz, p.customSubdivisionLengthMs),
        )
        app.setPrefs { it.copy(mySets = it.mySets + set, soundSet = "set.${set.id}") }
        app.snack(app.str(R.string.set_saved, app.short(set.name)))
    }

    fun renameSet(id: String, name: String) {
        app.setPrefs { p -> p.copy(mySets = p.mySets.map { if (it.id == id) it.copy(name = name.trim()) else it }) }
    }

    fun deleteSet(id: String) {
        val before = app.s.prefs
        val set = before.mySets.firstOrNull { it.id == id } ?: return
        app.setPrefs { p -> p.copy(mySets = p.mySets.filter { it.id != id }, soundSet = if (p.soundSet == "set.$id") Prefs().soundSet else p.soundSet) }
        app.snack(app.str(R.string.name_deleted, app.short(set.name)), app.str(R.string.undo)) {
            app.setPrefs { it.copy(mySets = before.mySets, soundSet = before.soundSet) }
        }
    }

    fun copyToCustom(id: String) {
        val before = app.s.prefs
        val set = before.mySets.firstOrNull { it.id == id } ?: return
        app.setPrefs {
            it.copy(
                soundSet = "custom",
                customAccentSound = set.accent.sound, customAccentHz = set.accent.hz, customAccentLengthMs = set.accent.lengthMs,
                customBeatSound = set.beat.sound, customBeatHz = set.beat.hz, customBeatLengthMs = set.beat.lengthMs,
                customSubdivisionSound = set.subdivision.sound, customSubdivisionHz = set.subdivision.hz,
                customSubdivisionLengthMs = set.subdivision.lengthMs,
            )
        }
        app.snack(app.str(R.string.copied_to_custom, app.short(set.name)), app.str(R.string.undo)) { app.setPrefs { before } }
    }

    companion object {
        const val MAX_BYTES = 1024 * 1024
    }
}
