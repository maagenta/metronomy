package uk.coko.forge.metronomy.model

import kotlin.math.abs
import kotlin.math.roundToInt

/**
 * Tap tempo (TP-6, UI-SPEC §2.2): the average of the last 5 taps, 4 intervals. A tap 2 s after the
 * last starts over. From the third tap, an interval 25 % away from the average is set aside; the
 * next, if also 25 % away and within 25 % of the one set aside, starts the count over from those two.
 */
class TapTempo {
    private val intervals = ArrayDeque<Double>()
    private var lastTap: Double? = null
    private var setAside: Double? = null

    /** The result of a tap: the BPM, and whether it is the first tempo of a count (tap-to-start). */
    data class Tap(val bpm: Int, val first: Boolean)

    /** A tap at `nowMs`; null when it makes no tempo. */
    fun tap(nowMs: Double, maxBpm: Int): Tap? {
        val last = lastTap
        if (last == null || nowMs - last > 2000) {
            intervals.clear()
            setAside = null
            lastTap = nowMs
            return null
        }
        val iv = nowMs - last
        lastTap = nowMs
        if (intervals.isNotEmpty()) {
            val avg = intervals.average()
            if (abs(iv - avg) > avg * 0.25) {
                val aside = setAside
                if (aside != null && abs(iv - aside) <= aside * 0.25) {
                    intervals.clear()
                    intervals.add(aside)
                    intervals.add(iv)
                    setAside = null
                } else {
                    setAside = iv
                    return null
                }
            } else {
                setAside = null
                intervals.add(iv)
            }
        } else {
            intervals.add(iv)
        }
        while (intervals.size > 4) intervals.removeFirst()
        val bpm = (60000 / intervals.average()).roundToInt().coerceIn(1, maxBpm)
        return Tap(bpm, intervals.size == 1)
    }
}
