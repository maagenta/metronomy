package uk.coko.forge.metronomy.app

import uk.coko.forge.metronomy.R
import uk.coko.forge.metronomy.audio.Position
import uk.coko.forge.metronomy.model.MICRO
import uk.coko.forge.metronomy.model.Shape
import uk.coko.forge.metronomy.model.TICKS_PER_BEAT
import uk.coko.forge.metronomy.model.TriggerUnit
import kotlin.math.abs
import kotlin.math.ceil
import kotlin.math.floor
import kotlin.math.roundToInt

/**
 * The speed trainer, the app's half (ADR-0022): it starts from the tempo when it is switched on or
 * played, keeps one step scheduled ahead with setTempoAt(tempo, beat), and when the mark of that
 * step arrives schedules the next. Every N bars or every N seconds; up, down, or up then down to the
 * start. It does not apply in live mode (ADR-0020). The web's trainer.ts.
 */
class Trainer(private val app: AppController) {
    private class Run(
        val start: Int, // BPM where it started
        var direction: Int,
        var lastBeat: Long, // beat of the last step, from bar 1
        var lastPlayed: Long, // played frames at the last step
        var next: Pair<Long, Int>? = null, // beat, BPM
        var done: Boolean = false,
    )

    private var run: Run? = null

    private val spec get() = app.s.state.speedTrainer

    private fun active() = spec.enabled && !app.isLive && app.playing

    fun start() {
        run = null
        if (!spec.enabled || app.isLive) return
        val bpm = (app.s.state.tempo / MICRO).toInt()
        run = Run(bpm, if (spec.shape == Shape.Down) -1 else 1, 0, 0)
        schedule(null)
    }

    fun stop() {
        if (run != null) app.engine.cancelTempoAt()
        run = null
    }

    private fun maximum() = if (spec.maximumTempoOn) minOf(spec.maximumBpm, app.maxBpm()) else app.maxBpm()

    /** The tempo after `bpm` in the shape, or null when the trainer has nowhere left to go. */
    private fun nextTempo(bpm: Int): Int? {
        val run = run ?: return null
        val step = spec.stepBpm
        val max = maximum()
        if (run.direction == 1) {
            if (bpm >= max) {
                if (spec.shape != Shape.UpThenDown) return null
                run.direction = -1 // at the maximum it turns, down to where it started
                return nextTempo(bpm)
            }
            return minOf(max, bpm + step)
        }
        val floor = if (spec.shape == Shape.UpThenDown) run.start else 1
        if (bpm <= floor) return null
        return maxOf(floor, bpm - step)
    }

    /** The beat of the next step, from the last one: N bars on, or the beat where N more played
     *  seconds are reached; never sooner than the next beat. */
    private fun nextBeat(mark: Position?): Long {
        val run = run!!
        val trig = spec.trigger
        val now = if (mark != null) maxOf(0, Math.floorDiv(mark.tick, TICKS_PER_BEAT)) else 0
        if (trig.unit == TriggerUnit.Bars) {
            val beats = app.pattern().size
            var beat = run.lastBeat + trig.bars.toLong() * beats
            if (beat <= now) beat = now + 1
            return beat
        }
        val rate = app.engine.runRate.takeIf { it > 0 } ?: 48000
        val target = run.lastPlayed + trig.seconds.toLong() * rate
        val micro = mark?.microBpm?.takeIf { it > 0 } ?: app.s.state.tempo
        val playedAt = mark?.playedFrames ?: 0
        val tickAt = maxOf(0, mark?.tick ?: 0)
        val beats = tickAt.toDouble() / TICKS_PER_BEAT + (target - playedAt).toDouble() / rate * (micro.toDouble() / MICRO / 60)
        return maxOf(run.lastBeat + 1, now + 1, ceil(beats - 1e-9).toLong())
    }

    private fun schedule(mark: Position?) {
        val run = run ?: return
        if (run.done) return
        val bpm = (app.s.state.tempo / MICRO).toInt()
        val next = nextTempo(bpm)
        if (next == null) {
            run.done = true
            run.next = null
            return
        }
        val beat = nextBeat(mark)
        run.next = beat to next
        app.engine.setTempoAt(next * MICRO, beat)
    }

    /** A new mark: if it is the step's, the tempo is the step's now, and the next is scheduled. */
    fun onMark(mark: Position) {
        val run = run ?: return
        val next = run.next ?: return
        if (!active()) return
        if (mark.state != Position.PLAYING || mark.tick < next.first * TICKS_PER_BEAT) return
        val (beat, bpm) = next
        run.lastBeat = beat
        run.lastPlayed = mark.playedFrames
        run.next = null
        val afterPercent = bpm * app.s.state.tempoPercent / 100.0
        if (abs(mark.microBpm.toDouble() / MICRO - afterPercent) < 0.5) {
            app.setState { it.copy(tempo = bpm.coerceIn(1, 900) * MICRO) }
            app.announce(app.str(R.string.announce_tempo_trainer, app.shownBpm()))
            app.notificationChanged()
        }
        schedule(mark)
    }

    /** A tempo set by hand: the step stays at its beat, with the new tempo as its base. */
    fun tempoChanged() {
        val run = run ?: return
        if (!active()) return
        val next = run.next
        if (next == null) {
            if (!run.done) schedule(app.engine.newest())
            return
        }
        run.done = false
        val bpm = (app.s.state.tempo / MICRO).toInt()
        val tempo = nextTempo(bpm)
        if (tempo == null) {
            run.next = null
            run.done = true
            app.engine.cancelTempoAt()
            return
        }
        val beat = if (spec.trigger.unit == TriggerUnit.Seconds) nextBeat(app.engine.newest()) else next.first
        run.next = beat to tempo
        app.engine.setTempoAt(tempo * MICRO, beat)
    }

    /** Switched on or off, or a value changed, while playing. Off: the tempo stays where it is. */
    fun specChanged(wasOn: Boolean) {
        if (!app.playing || app.isLive) return
        if (!spec.enabled) {
            stop()
            return
        }
        val run = run
        if (!wasOn || run == null) {
            val newest = app.engine.newest()
            val beat = if (newest != null) maxOf(0, floor(newest.tick.toDouble() / TICKS_PER_BEAT).toLong()) else 0
            val bpm = (app.s.state.tempo.toDouble() / MICRO).roundToInt()
            this.run = Run(bpm, if (spec.shape == Shape.Down) -1 else 1, beat, newest?.playedFrames ?: 0)
            schedule(newest)
            return
        }
        run.done = false
        run.next = null
        schedule(app.engine.newest())
    }
}
