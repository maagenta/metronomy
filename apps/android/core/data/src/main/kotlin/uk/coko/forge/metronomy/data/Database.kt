package uk.coko.forge.metronomy.data

import androidx.room.ColumnInfo
import androidx.room.Dao
import androidx.room.Database
import androidx.room.Entity
import androidx.room.ForeignKey
import androidx.room.Index
import androidx.room.Insert
import androidx.room.PrimaryKey
import androidx.room.Query
import androidx.room.RoomDatabase
import androidx.room.Update

// The Room schema, version 1 (DATA-FORMAT §2). The columns are named by the field's own name; every
// column a preset shares with tickwave and the file is written with the name it has there
// (ADR-0055). countIn, timer, mute and speedTrainer hold the file's JSON objects.

@Entity(tableName = "preset")
data class PresetEntity(
    @PrimaryKey val id: String,
    val name: String,
    val createdAt: Long,
    val updatedAt: Long,
    val sortIndex: Int,
    val beatsPerBar: Int,
    val mode: String,
    val tempo: Long,
    val pattern: String,
    val countIn: String,
    val timer: String,
    val mute: String,
    val speedTrainer: String,
)

@Entity(tableName = "setlist")
data class SetlistEntity(
    @PrimaryKey val id: String,
    val name: String,
    val createdAt: Long?,
    val updatedAt: Long?,
    val sortIndex: Int,
    @ColumnInfo(defaultValue = "0") val pauseBetweenItemsSeconds: Int,
)

@Entity(
    tableName = "setlistItem",
    foreignKeys = [
        ForeignKey(entity = SetlistEntity::class, parentColumns = ["id"], childColumns = ["setlistId"], onDelete = ForeignKey.CASCADE),
        ForeignKey(entity = PresetEntity::class, parentColumns = ["id"], childColumns = ["presetId"], onDelete = ForeignKey.RESTRICT),
    ],
    indices = [Index(value = ["setlistId", "position"], unique = true), Index("presetId")],
)
data class SetlistItemEntity(
    @PrimaryKey val id: String,
    val setlistId: String,
    val position: Int,
    val presetId: String,
)

@Dao
interface LibraryDao {
    @Query("SELECT * FROM preset ORDER BY sortIndex, createdAt")
    fun presets(): List<PresetEntity>

    @Query("SELECT * FROM preset WHERE id = :id")
    fun preset(id: String): PresetEntity?

    @Query("SELECT * FROM setlist ORDER BY sortIndex, createdAt")
    fun setlists(): List<SetlistEntity>

    @Query("SELECT * FROM setlist WHERE id = :id")
    fun setlist(id: String): SetlistEntity?

    @Query("SELECT * FROM setlistItem ORDER BY setlistId, position")
    fun items(): List<SetlistItemEntity>

    @Query("SELECT * FROM setlistItem WHERE setlistId = :setlistId ORDER BY position")
    fun itemsOf(setlistId: String): List<SetlistItemEntity>

    @Query("SELECT * FROM setlistItem WHERE presetId = :presetId")
    fun itemsWith(presetId: String): List<SetlistItemEntity>

    @Insert fun insertPreset(p: PresetEntity)
    @Update fun updatePreset(p: PresetEntity)
    @Insert fun insertSetlist(s: SetlistEntity)
    @Update fun updateSetlist(s: SetlistEntity)
    @Insert fun insertItem(i: SetlistItemEntity)

    @Query("SELECT COALESCE(MAX(sortIndex), -1) FROM preset")
    fun lastPresetIndex(): Int

    @Query("SELECT COALESCE(MAX(sortIndex), -1) FROM setlist")
    fun lastSetlistIndex(): Int

    @Query("SELECT COUNT(*) FROM preset WHERE sortIndex = :i")
    fun presetsAt(i: Int): Int

    @Query("SELECT COUNT(*) FROM setlist WHERE sortIndex = :i")
    fun setlistsAt(i: Int): Int

    @Query("UPDATE preset SET sortIndex = sortIndex + 1 WHERE sortIndex >= :from")
    fun shiftPresets(from: Int)

    @Query("UPDATE setlist SET sortIndex = sortIndex + 1 WHERE sortIndex >= :from")
    fun shiftSetlists(from: Int)

    @Query("DELETE FROM preset WHERE id = :id")
    fun deletePreset(id: String)

    @Query("DELETE FROM setlist WHERE id = :id")
    fun deleteSetlist(id: String)

    @Query("DELETE FROM setlistItem WHERE presetId = :presetId")
    fun deleteItemsWith(presetId: String)

    @Query("DELETE FROM setlistItem WHERE setlistId = :setlistId")
    fun deleteItemsOf(setlistId: String)

    @Query("UPDATE setlistItem SET position = :position WHERE id = :id")
    fun setPosition(id: String, position: Int)

    @Query("UPDATE setlist SET pauseBetweenItemsSeconds = :seconds, updatedAt = :now WHERE id = :id")
    fun setPause(id: String, seconds: Int, now: Long)
}

@Database(entities = [PresetEntity::class, SetlistEntity::class, SetlistItemEntity::class], version = 1, exportSchema = true)
abstract class MetronomyDatabase : RoomDatabase() {
    abstract fun library(): LibraryDao
}
