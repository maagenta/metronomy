package uk.coko.forge.metronomy.data

import android.content.Context
import androidx.datastore.core.CorruptionException
import androidx.datastore.core.DataStore
import androidx.datastore.core.DataStoreFactory
import androidx.datastore.core.Serializer
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.first
import kotlinx.serialization.json.JsonElement
import uk.coko.forge.metronomy.model.CurrentState
import uk.coko.forge.metronomy.model.Prefs
import uk.coko.forge.metronomy.model.Sounds
import uk.coko.forge.metronomy.model.json
import uk.coko.forge.metronomy.model.readPrefs
import uk.coko.forge.metronomy.model.readState
import uk.coko.forge.metronomy.model.toJson
import java.io.File
import java.io.InputStream
import java.io.OutputStream

// The preferences and the current state in DataStore (DATA-FORMAT §1, §3): one typed value each,
// with a single writer. They are stored as the JSON of DATA-FORMAT §3, with its key names, and read
// back with the model's readers, which clamp what is out of range and replace what is unknown, so a
// value written by another version never breaks the app.

private class JsonSerializer<T>(
    override val defaultValue: T,
    private val read: (JsonElement?) -> T,
    private val write: (T) -> JsonElement,
) : Serializer<T> {
    override suspend fun readFrom(input: InputStream): T {
        val text = input.readBytes().decodeToString()
        if (text.isBlank()) return defaultValue
        return try {
            read(json.parseToJsonElement(text))
        } catch (e: Exception) {
            throw CorruptionException("unreadable", e)
        }
    }

    override suspend fun writeTo(t: T, output: OutputStream) {
        output.write(write(t).toString().encodeToByteArray())
    }
}

class Stores(context: Context) {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    val prefs: DataStore<Prefs> = DataStoreFactory.create(
        serializer = JsonSerializer(Prefs(), { readPrefs(it, Sounds.SET_IDS) }, { it.toJson() }),
        corruptionHandler = androidx.datastore.core.handlers.ReplaceFileCorruptionHandler { Prefs() },
        scope = scope,
        produceFile = { File(context.filesDir, "datastore/prefs.json") },
    )

    val state: DataStore<CurrentState> = DataStoreFactory.create(
        serializer = JsonSerializer(CurrentState(), ::readState, { it.toJson() }),
        corruptionHandler = androidx.datastore.core.handlers.ReplaceFileCorruptionHandler { CurrentState() },
        scope = scope,
        produceFile = { File(context.filesDir, "datastore/state.json") },
    )

    suspend fun loadPrefs(): Prefs = prefs.data.first()
    suspend fun loadState(): CurrentState = state.data.first()

    suspend fun savePrefs(p: Prefs) { prefs.updateData { p } }
    suspend fun saveState(s: CurrentState) { state.updateData { s } }
}
