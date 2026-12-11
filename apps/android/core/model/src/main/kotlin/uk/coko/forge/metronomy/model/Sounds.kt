package uk.coko.forge.metronomy.model

import kotlin.math.log2
import kotlin.math.pow
import kotlin.math.roundToInt

// The built-in sounds (tickwave/sounds/README.md) and the built-in sound sets (ADR-0047). A file
// NNN_Name.ogg shows as Name, with spaces for "_"; its id is the group and the name in lower case,
// with spaces and dashes as "_" (DATA-FORMAT §3.2). An id never changes once shipped. The web's
// src/shared/sounds.ts is the same list.

enum class SoundGroup { Metronome, Drums }

data class BuiltInSound(val id: String, val name: String, val group: SoundGroup, val file: String, val baseHz: Double)

/** A run's sound: the three roles, each a sound id, a pitch, a length and its base. */
data class SoundSpec(val accent: PlayRole, val beat: PlayRole, val subdivision: PlayRole) {
    val roles: List<PlayRole> get() = listOf(accent, beat, subdivision)
}

data class BuiltInSet(val id: String, val name: String, val sound: String)

object Sounds {
    private val METRONOME = listOf("000_Knock", "001_Woodblock", "002_Marimba", "003_Beep", "004_Ping")
    private val DRUMS = listOf(
        "000_Sticks", "001_Clap", "002_Rim_Tap", "003_Cow_Bell", "004_Tambourine", "005_Std_Snr_1",
        "006_Crsh_1", "007_BellRide", "008_Ride1", "009_Std_Kick", "010_Hi_Studio", "011_Low_Studio",
        "012_Md_Studio", "013_Hi-Hat_Closed", "014_Hi-Hat_Half-Open", "015_Piccolo_1-1", "016_Std_Kick_3",
        "017_Snr_1-2", "018_Std_Kick_1", "019_Std_Kick_2", "020_RmPwr_2-1", "021_Power_Snare_1",
        "022_Tom_Low", "023_Tom_Med", "024_Tom_Hi", "025_Power_Bass_Drum_2", "026_Electronic_Snr_1",
        "027_Elec_Kick2", "028_ElectTom", "029_808_Kick_2", "030_808_Snare_1", "031_808_Clap",
        "032_808_Closed_Hat", "033_808_Open_Hat", "034_Hi-Hat_Foot", "035_808_Tom_3", "036_808_Tom_4",
        "037_808_Tom_6", "038_808_Ride", "039_808_Cowbell", "040_Snr_2-1", "041_Std_Kick_7",
        "042_Std_Kick_5", "043_Brush_Snr_1", "044_Brush_Snr_2",
    )

    /** The drums' bases: each sound's pitch as recorded (tickwave/sounds/drums/pitches.json),
     *  given at the start by whoever reads the assets. */
    @Volatile
    var drumBases: Map<String, Double> = emptyMap()
        set(value) {
            field = value
            all = build()
        }

    private fun entry(group: SoundGroup, stem: String): BuiltInSound {
        val name = stem.substring(4).replace('_', ' ')
        val folder = if (group == SoundGroup.Metronome) "metronome" else "drums"
        val base = if (group == SoundGroup.Drums) drumBases[stem] ?: C4_HZ else A5_HZ
        return BuiltInSound("$folder.${name.lowercase().replace(Regex("[ -]"), "_")}", name, group, "$folder/$stem.ogg", base)
    }

    private fun build(): List<BuiltInSound> =
        METRONOME.map { entry(SoundGroup.Metronome, it) } + DRUMS.map { entry(SoundGroup.Drums, it) }

    @Volatile
    var all: List<BuiltInSound> = build()
        private set

    fun builtIn(id: String): BuiltInSound? = all.firstOrNull { it.id == id }

    const val E6_HZ = 1318.5102
    const val E5_HZ = 659.2551

    /** The default sound and set: Woodblock (ADR-0068). */
    const val ROLE_DEFAULT = "metronome.woodblock"
    const val SET_DEFAULT = "woodblock"

    /** The five built-in sets: a Metronome sound at three pitches, E6, A5 and E5: a fifth up, its
     *  base, a fourth down (ADR-0047, ADR-0068). */
    val SETS = listOf(
        BuiltInSet("knock", "Knock", "metronome.knock"),
        BuiltInSet("woodblock", "Woodblock", "metronome.woodblock"),
        BuiltInSet("marimba", "Marimba", "metronome.marimba"),
        BuiltInSet("beep", "Beep", "metronome.beep"),
        BuiltInSet("ping", "Ping", "metronome.ping"),
    )
    val SET_IDS: Set<String> = SETS.map { it.id }.toSet()

    /** The sound of a sound set id: a built-in set, `custom`, or one of My sets (`set.<uuid>`).
     *  An unknown id falls back to the default set (DATA-FORMAT §3). */
    fun spec(prefs: Prefs, setId: String = prefs.soundSet): SoundSpec {
        SETS.firstOrNull { it.id == setId }?.let { set ->
            return SoundSpec(
                playRole(prefs, RoleSound(set.sound, E6_HZ, 0)),
                playRole(prefs, RoleSound(set.sound, A5_HZ, 0)),
                playRole(prefs, RoleSound(set.sound, E5_HZ, 0)),
            )
        }
        if (setId == "custom") return customSpec(prefs)
        val mine = if (setId.startsWith("set.")) prefs.mySets.firstOrNull { "set.${it.id}" == setId } else null
        if (mine != null) return SoundSpec(playRole(prefs, mine.accent), playRole(prefs, mine.beat), playRole(prefs, mine.subdivision))
        return spec(prefs, SET_DEFAULT)
    }

    fun customSpec(prefs: Prefs): SoundSpec = SoundSpec(
        playRole(prefs, RoleSound(prefs.customAccentSound, prefs.customAccentHz, prefs.customAccentLengthMs)),
        playRole(prefs, RoleSound(prefs.customBeatSound, prefs.customBeatHz, prefs.customBeatLengthMs)),
        playRole(prefs, RoleSound(prefs.customSubdivisionSound, prefs.customSubdivisionHz, prefs.customSubdivisionLengthMs)),
    )

    /** The pitch a sound was recorded at (ADR-0061): a built-in sound's, a My sound's, else C4. */
    fun baseOf(prefs: Prefs, id: String): Double {
        builtIn(id)?.let { return it.baseHz }
        val mine = if (id.startsWith("user.")) prefs.mySounds.firstOrNull { "user.${it.id}" == id } else null
        return mine?.baseHz ?: C4_HZ
    }

    // The pitch scale of every pitch slider: C1 to C9, the same notes at the same places for every
    // sound (ADR-0066).
    const val SCALE_MIN_HZ = 32.7032 // C1
    const val SCALE_MAX_HZ = 8372.0186 // C9
    const val SCALE_CENTS = 9600 // eight octaves above C1

    fun scaleCents(hz: Double): Int = (1200 * log2(hz / SCALE_MIN_HZ)).roundToInt().coerceIn(0, SCALE_CENTS)
    fun scaleHz(cents: Double): Double = SCALE_MIN_HZ * 2.0.pow(cents / 1200)

    // A margin inside the limits: float rounding must not put a pitch just outside the engine's range.
    private const val INSIDE = 1.00001

    /** The pitches a sound can be played at: three octaves either side of its base (ADR-0061), and
     *  on the scale (ADR-0066). */
    fun playableRange(base: Double): Pair<Double, Double> =
        maxOf(base / 8, SCALE_MIN_HZ) * INSIDE to minOf(base * 8, SCALE_MAX_HZ) / INSIDE

    /** A role as it plays: its pitch kept within its playable range (ADR-0061, ADR-0066). */
    fun playRole(prefs: Prefs, r: RoleSound): PlayRole {
        val base = baseOf(prefs, r.sound)
        val (lo, hi) = playableRange(base)
        return PlayRole(r.sound, r.hz.coerceIn(lo, hi), r.lengthMs, base)
    }

    /** The base of an imported sound from its detected pitch (ADR-0061). A sound with no clear pitch
     *  is treated as C4: as recorded. */
    const val NO_CLEAR_PITCH = 0.6
    fun importedBase(hz: Double, flatness: Double): Double =
        if (hz > 0 && flatness < NO_CLEAR_PITCH) (hz * 100).roundToInt() / 100.0 else C4_HZ

    /** A sound id that names nothing plays as its role's default (DATA-FORMAT §3). */
    fun resolve(prefs: Prefs, id: String): String {
        if (builtIn(id) != null) return id
        if (id.startsWith("user.") && prefs.mySounds.any { "user.${it.id}" == id }) return id
        return ROLE_DEFAULT
    }

    fun setName(prefs: Prefs, setId: String = prefs.soundSet, custom: String = "Custom"): String {
        SETS.firstOrNull { it.id == setId }?.let { return it.name }
        if (setId == "custom") return custom
        return prefs.mySets.firstOrNull { "set.${it.id}" == setId }?.name ?: "Woodblock"
    }

    private val NOTES = listOf("C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B")
    fun noteName(hz: Double): String {
        val midi = (69 + 12 * log2(hz / 440)).roundToInt()
        return NOTES[((midi % 12) + 12) % 12] + (Math.floorDiv(midi, 12) - 1)
    }

    fun pitchText(hz: Double): String = "${hz.roundToInt()} Hz (${noteName(hz)})"
}
