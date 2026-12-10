package uk.coko.forge.metronomy.app

import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import uk.coko.forge.metronomy.audio.Position
import uk.coko.forge.metronomy.model.Pattern
import uk.coko.forge.metronomy.model.TICKS_PER_BEAT
import uk.coko.forge.metronomy.model.TimerSpec
import uk.coko.forge.metronomy.model.TimerUnit
import uk.coko.forge.metronomy.model.columnOf
import kotlin.math.ceil
import kotlin.math.floor

/** What is seen at a frame of the run (ENGINE §7). */
data class Visual(
    /** A run is followed: counting in, playing or paused. */
    val active: Boolean = false,
    val pos: Position? = null,
    /** What is left of the count-in: "4.4" in bars, "3" in beats; null when there is none. */
    val countIn: String? = null,
    /** The beat lit, from 0; -1 for none. */
    val beat: Int = -1,
    /** The column of the mini-grid being played, from 0; -1 for none. */
    val column: Int = -1,
    /** Bar and Beat as the counters show them, from 1. */
    val bar: Long = 1,
    val beatNo: Int = 1,
    /** Played seconds: the elapsed time, live mode's song time. */
    val elapsed: Long = 0,
    /** Played seconds over the run: live mode's setlist time. */
    val runElapsed: Long = 0,
    /** What is left of Stop after: seconds, or bars; null when it is not armed. */
    val timerLeftSeconds: Long? = null,
    val timerLeftBars: Long? = null,
    /** The ball of the beat animation, 0 at the left and 1 at the right. */
    val ball: Float = 0f,
    /** The preset number of the run (ADR-0020): which item is being heard in live mode. */
    val preset: Int = 0,
    val microBpm: Long = 0,
)

/** A new click with sounds: what the flash and the vibration follow. */
data class Click(val cellTick: Long, val sounds: Int, val muted: Boolean, val countIn: Boolean)

/**
 * The visual render (ENGINE §7): it has no clock of its own. Each time the screen draws, it takes
 * the frame being heard from the output and asks tickwave_sync where the music is there; the
 * lights, the playhead, the counters, the times, what is left of a count-in and the flash are
 * worked out from that position. Each value is a state of its own, so a frame recomposes only what
 * changed in it.
 */
class VisualRender {
    val active = mutableStateOf(false)
    val countIn = mutableStateOf<String?>(null)
    val beat = mutableIntStateOf(-1)
    val column = mutableIntStateOf(-1)
    val bar = mutableLongStateOf(1)
    val beatNo = mutableIntStateOf(1)
    val elapsed = mutableLongStateOf(0)
    val runElapsed = mutableLongStateOf(0)
    val timerLeftSeconds = mutableStateOf<Long?>(null)
    val timerLeftBars = mutableStateOf<Long?>(null)
    val ball = mutableFloatStateOf(0f)
    val preset = mutableIntStateOf(0)
    val microBpm = mutableLongStateOf(0)
    /** The flash: the time of the last click that flashes, and its sounds. */
    val flashAt = mutableLongStateOf(0)
    val flashSounds = mutableIntStateOf(0)
    /** The rhythm editor's playhead, as a beat index, for following it (UI-SPEC §4.1). */
    val playheadBeat = mutableIntStateOf(-1)

    /** The newest Visual, from the follower (with the screen off too) or the frame loop. */
    @Volatile var v: Visual = Visual()
        private set

    /** What is shown while no run is followed: idle, or what Keep after stop holds (TM-9). */
    @Volatile var rest: Visual = Visual()

    /** The follower's: kept, not drawn. */
    fun update(v: Visual) {
        this.v = v
    }

    /** Drawn: each value a state of its own. */
    fun publish(v: Visual) {
        this.v = v
        if (active.value != v.active) active.value = v.active
        if (countIn.value != v.countIn) countIn.value = v.countIn
        if (beat.intValue != v.beat) beat.intValue = v.beat
        if (column.intValue != v.column) column.intValue = v.column
        if (bar.longValue != v.bar) bar.longValue = v.bar
        if (beatNo.intValue != v.beatNo) beatNo.intValue = v.beatNo
        if (elapsed.longValue != v.elapsed) elapsed.longValue = v.elapsed
        if (runElapsed.longValue != v.runElapsed) runElapsed.longValue = v.runElapsed
        if (timerLeftSeconds.value != v.timerLeftSeconds) timerLeftSeconds.value = v.timerLeftSeconds
        if (timerLeftBars.value != v.timerLeftBars) timerLeftBars.value = v.timerLeftBars
        if (ball.floatValue != v.ball) ball.floatValue = v.ball
        if (preset.intValue != v.preset) preset.intValue = v.preset
        if (microBpm.longValue != v.microBpm) microBpm.longValue = v.microBpm
        val pb = if (v.pos == null || v.countIn != null || v.pos.state == Position.ENDED) -1 else v.pos.beat
        if (playheadBeat.intValue != pb) playheadBeat.intValue = pb
    }

    companion object {
        /** What is seen at a frame of the run, from where the music is there. */
        fun compute(
            pos: Position?,
            rate: Int,
            pattern: Pattern,
            live: Boolean,
            barCounterResetBars: Int,
            timer: TimerSpec,
        ): Visual {
            if (pos == null) return Visual(active = true)
            val counting = pos.tick < 0
            val countIn = if (!counting) null
            else if (pos.countInBar > 1) "${-pos.bar}.${pos.countInBar - pos.beat}" else "${-pos.bar}"

            // The bar counter's reset is applied here, not in tickwave (ENGINE §7); never in live mode.
            val every = if (live) 0 else barCounterResetBars
            val bar = if (counting) 1 else if (every > 0) pos.bar % every + 1 else pos.bar + 1
            val beatNo = if (counting) 1 else pos.beat + 1

            // With one beat per bar the light is lit for the first half of each beat, so it pulses.
            var beat = pos.beat
            if (pattern.size == 1 && pos.tick - pos.beatTick >= TICKS_PER_BEAT / 2) beat = -1
            if (pos.state == Position.ENDED) beat = -1

            val column = if (counting || pos.state == Position.ENDED) -1 else columnOf(pattern, pos.beat, pos.cell)

            // The ball crosses the line once per beat, left to right and back (VI-2).
            val beatIndex = Math.floorDiv(pos.tick, TICKS_PER_BEAT)
            val within = (pos.tick - beatIndex * TICKS_PER_BEAT).toFloat() / TICKS_PER_BEAT
            val ball = if (Math.floorMod(beatIndex, 2L) == 0L) within else 1 - within

            var leftSeconds: Long? = null
            var leftBars: Long? = null
            if (!live && timer.armed) {
                if (timer.unit == TimerUnit.Bars) leftBars = maxOf(0, timer.bars - (if (counting) 0 else pos.bar))
                else leftSeconds = maxOf(0L, ceil(timer.seconds - pos.playedFrames.toDouble() / rate).toLong())
            }

            return Visual(
                active = true, pos = pos, countIn = countIn, beat = beat, column = column, bar = bar, beatNo = beatNo,
                elapsed = floor(pos.playedFrames.toDouble() / rate).toLong(),
                runElapsed = floor(pos.runPlayedFrames.toDouble() / rate).toLong(),
                timerLeftSeconds = leftSeconds, timerLeftBars = leftBars, ball = ball, preset = pos.preset,
                microBpm = pos.microBpm,
            )
        }
    }
}
