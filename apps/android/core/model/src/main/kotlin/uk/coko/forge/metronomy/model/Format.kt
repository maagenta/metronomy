package uk.coko.forge.metronomy.model

// How numbers are written on the screens, where no word of a language is needed: the times and
// the Italian tempo markings, which are the same in every language (TP-11). The web's format.ts.

object Format {
    private val MARKS = listOf(
        20 to "Larghissimo", 40 to "Grave", 60 to "Largo", 66 to "Larghetto", 76 to "Adagio",
        108 to "Andante", 120 to "Moderato", 156 to "Allegro", 176 to "Vivace", 200 to "Presto",
        Int.MAX_VALUE to "Prestissimo",
    )

    /** The Italian name of a tempo (TP-11). */
    fun tempoMarking(bpm: Int): String = MARKS.first { bpm < it.first }.second

    private fun p2(v: Long): String = v.toString().padStart(2, '0')

    /** Seconds as 00:00, and h:mm:ss from one hour (PREFERENCES *Elapsed time*). */
    fun clock(seconds: Long): String {
        val s = maxOf(0, seconds)
        return if (s >= 3600) "${s / 3600}:${p2(s / 60 % 60)}:${p2(s % 60)}" else "${p2(s / 60)}:${p2(s % 60)}"
    }

    /** Seconds as m:ss: what is left of Stop after, and the pause between items (0:05, 3:00). */
    fun short(seconds: Long): String = "${seconds / 60}:${p2(seconds % 60)}"

    /** Seconds as mm:ss, for a field (00:00). */
    fun field(seconds: Long): String = "${p2(seconds / 60)}:${p2(seconds % 60)}"

    /** "12:30" or "750" read back as seconds; null when it is not a time or is above `max`. */
    fun readTime(text: String, max: Int): Int? {
        val t = text.trim()
        val m = Regex("^(\\d{1,2}):(\\d{1,2})$").matchEntire(t)
        val s = when {
            m != null -> {
                val sec = m.groupValues[2].toInt()
                if (sec > 59) return null
                m.groupValues[1].toInt() * 60 + sec
            }
            Regex("^\\d{1,4}$").matches(t) -> t.toInt()
            else -> return null
        }
        return if (s > max) null else s
    }

    /** A whole number typed in a field, within its range, or null. */
    fun readInt(text: String, lo: Int, hi: Int): Int? = text.trim().toIntOrNull()?.takeIf { it in lo..hi }
}
