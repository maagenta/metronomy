package uk.coko.forge.metronomy.audio

import android.content.Context
import android.util.Log
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import uk.coko.forge.metronomy.model.BufferProfile
import uk.coko.forge.metronomy.model.CountIn
import uk.coko.forge.metronomy.model.CountInUnit
import uk.coko.forge.metronomy.model.MuteSpec
import uk.coko.forge.metronomy.model.Pan
import uk.coko.forge.metronomy.model.SoundSpec
import uk.coko.forge.metronomy.model.TimerSpec
import uk.coko.forge.metronomy.model.TimerUnit
import java.io.File

/** Where the music is at a frame: tickwave_sync's Position (ADR-0045), with the mark's own fields. */
data class Position(
    val state: Int, // 0 Playing, 1 Paused, 2 Ended
    val tick: Long,
    val bar: Long,
    val beat: Int,
    val cell: Int,
    val beatTick: Long,
    val cellTick: Long,
    val sounds: Int,
    val muted: Boolean,
    val microBpm: Long,
    val playedFrames: Long,
    val runPlayedFrames: Long,
    val preset: Int,
    val countInBar: Int,
    val markFrame: Long,
) {
    companion object {
        const val PLAYING = 0
        const val PAUSED = 1
        const val ENDED = 2

        internal fun of(v: DoubleArray) = Position(
            state = v[0].toInt(), tick = v[1].toLong(), bar = v[2].toLong(), beat = v[3].toInt(),
            cell = v[4].toInt(), beatTick = v[5].toLong(), cellTick = v[6].toLong(), sounds = v[7].toInt(),
            muted = v[8] != 0.0, microBpm = v[9].toLong(), playedFrames = v[10].toLong(),
            runPlayedFrames = v[11].toLong(), preset = v[12].toInt(), countInBar = v[13].toInt(),
            markFrame = v[14].toLong(),
        )
    }
}

/** A preset as tickwave plays it: no id, name, mode or speed trainer (ADR-0055). */
data class EnginePreset(val pattern: String, val tempo: Long, val countIn: CountIn, val timer: TimerSpec, val mute: MuteSpec?)

enum class At(val code: Int) { EndOfBar(0), EndOfPreset(1), Now(2) }

/**
 * tickwave and its output, for the app (ENGINE §2): the setters, the transport, the frame being
 * heard and where the music is there (ENGINE §7), and the sound, loaded and prepared ahead on a
 * thread of its own (ADR-0031), kept between launches in `cacheDir/tickwave/prepared.bin`
 * (ADR-0038).
 *
 * One per process: the app's controller calls it from the main thread; the sound is prepared on the
 * loader. The output is opened at Play and for a preview, and closed at Stop (ENGINE §10).
 */
class Engine(private val context: Context) {
    private val h: Long = NativeEngine.create()
    private val out = DoubleArray(POS_COUNT)
    private val outLock = Any()

    @OptIn(ExperimentalCoroutinesApi::class)
    private val loader = Dispatchers.IO.limitedParallelism(1)
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)
    private val sounds = SoundBank(context)

    /** The rate the sound was last prepared at, and what it was prepared from. */
    @Volatile private var preparedRate = 0
    @Volatile private var preparedSpec: SoundSpec? = null
    @Volatile private var wantedSpec: SoundSpec? = null

    /** The Audio buffer preference: it applies the next time the output opens (PREFERENCES). */
    var bufferProfile: BufferProfile = BufferProfile.BALANCED

    /** The latency offset of the output in use, in frames, taken off the frame heard (EN-5). */
    @Volatile var latencyOffsetMs: Int = 0

    // ---- What tickwave is told (DOMAIN §6) ----

    fun setTempo(micro: Long) { NativeEngine.setTempo(h, micro.toDouble()) }
    fun setTempoPercent(percent: Int) { NativeEngine.setTempoPercent(h, percent) }
    fun setPattern(pattern: String) { NativeEngine.setPattern(h, pattern) }
    fun setCountIn(c: CountIn) { NativeEngine.setCountIn(h, c.enabled, if (c.unit == CountInUnit.Beats) 1 else 0, c.n) }
    fun setTimer(t: TimerSpec) { NativeEngine.setTimer(h, t.enabled, if (t.unit == TimerUnit.Time) 1 else 0, t.bars, t.seconds) }
    fun setMute(m: MuteSpec?) { NativeEngine.setMute(h, muteArgs(m)) }
    fun setTempoAt(micro: Long, beat: Long) { NativeEngine.setTempoAt(h, micro.toDouble(), beat.toDouble()) }
    fun cancelTempoAt() { NativeEngine.cancelTempoAt(h) }
    fun setMasterVolume(percent: Int) { NativeEngine.setMasterVolume(h, percent) }
    fun setFader(type: Int, percent: Int) { NativeEngine.setMixerFader(h, type, percent) }
    fun cancelPending() { NativeEngine.cancelPending(h) }

    fun startPreset(p: EnginePreset, at: At) {
        val c = p.countIn
        val t = p.timer
        val values = intArrayOf(
            if (c.enabled) 1 else 0, if (c.unit == CountInUnit.Beats) 1 else 0, c.n,
            if (t.enabled) 1 else 0, if (t.unit == TimerUnit.Time) 1 else 0, t.bars, t.seconds,
        ) + muteArgs(p.mute)
        NativeEngine.startPreset(h, p.pattern, p.tempo.toDouble(), values, at.code)
    }

    fun setPan(pan: Pan) {
        NativeEngine.setPan(h, if (pan == Pan.RIGHT) 0f else 1f, if (pan == Pan.LEFT) 0f else 1f)
    }

    val tempo: Long get() = NativeEngine.getTempo(h).toLong()
    val isRunning: Boolean get() = NativeEngine.isRunning(h)
    val isPaused: Boolean get() = NativeEngine.isPaused(h)
    val isPreviewing: Boolean get() = NativeEngine.isPreviewing(h)
    val runRate: Int get() = NativeEngine.runRate(h)
    val underruns: Int get() = NativeEngine.underruns(h)

    // ---- The transport (ENGINE §10) ----

    /** Opens the output, makes sure the sound is prepared for its rate, and starts a run. False if
     *  the output cannot open: the screen says so (UI-SPEC §8, Errors). */
    suspend fun play(): Boolean {
        val rate = open()
        if (rate <= 0) return false
        ensureSound(rate)
        // It waits for the audio thread to begin the run, a callback or so.
        withContext(Dispatchers.IO) { NativeEngine.play(h) }
        return true
    }

    fun pause() = NativeEngine.pause(h)
    fun resume() = NativeEngine.resume(h)

    /** Stops the run; the output closes unless a preview still sounds. */
    fun stop() {
        NativeEngine.stop(h)
        closeWhenIdle()
    }

    /** The stream stays open while a preview sounds, then closes. */
    private fun closeWhenIdle() {
        scope.launch {
            while (NativeEngine.isPreviewing(h)) kotlinx.coroutines.delay(100)
            kotlinx.coroutines.delay(1500)
            if (!NativeEngine.isRunning(h) && !NativeEngine.isPreviewing(h)) NativeEngine.closeOutput(h)
        }
    }

    private suspend fun open(): Int = withContext(Dispatchers.IO) {
        if (NativeEngine.isOutputOpen(h)) NativeEngine.outputRate(h)
        else NativeEngine.openOutput(h, bufferProfile.bursts, 0)
    }

    /** Closes the output now, as when the app is swept away (ENGINE §10). */
    fun shutdown() {
        NativeEngine.stop(h)
        NativeEngine.closeOutput(h)
    }

    // ---- The frame heard, and where the music is (ENGINE §7) ----

    /** The run's frame heard at `nowNanos` (System.nanoTime, the clock of Compose's frames), the
     *  latency offset taken off; null before a run. */
    fun frameHeard(nowNanos: Long): Long? {
        val f = NativeEngine.frameHeard(h, nowNanos)
        if (f == Long.MIN_VALUE) return null
        val rate = runRate.takeIf { it > 0 } ?: return null
        return f - latencyOffsetMs.toLong() * rate / 1000
    }

    fun positionAt(frame: Long): Position? = synchronized(outLock) {
        if (NativeEngine.position(h, frame, out)) Position.of(out) else null
    }

    /** The newest mark, at its own frame: for what reacts to a change (live mode, the trainer,
     *  the timer's end), without waiting for it to be heard (ENGINE §7). */
    fun newest(): Position? = synchronized(outLock) {
        if (NativeEngine.newest(h, out)) Position.of(out) else null
    }

    /** The Ended mark of the run: what Keep after stop holds (TM-9). */
    fun lastEnded(): Position? = synchronized(outLock) {
        if (NativeEngine.lastEnded(h, out)) Position.of(out) else null
    }

    // ---- The sound (ADR-0028, ADR-0031, ADR-0038) ----

    /** The sound of the next run: prepared now, on the loader, at the rate the output opens at. */
    fun setSound(spec: SoundSpec, onReady: () -> Unit = {}) {
        wantedSpec = spec
        scope.launch {
            withContext(loader) { prepare(spec, outputRateGuess()) }
            onReady()
        }
    }

    private fun outputRateGuess(): Int {
        if (NativeEngine.isOutputOpen(h)) return NativeEngine.outputRate(h)
        val am = context.getSystemService(Context.AUDIO_SERVICE) as android.media.AudioManager
        return am.getProperty(android.media.AudioManager.PROPERTY_OUTPUT_SAMPLE_RATE)?.toIntOrNull() ?: 48000
    }

    /** At Play: the sound prepared for this output's rate, again if it opened at another. */
    private suspend fun ensureSound(rate: Int) {
        val spec = wantedSpec ?: return
        if (preparedRate == rate && preparedSpec == spec) return
        withContext(loader) { prepare(spec, rate) }
    }

    private fun prepare(spec: SoundSpec, rate: Int) {
        if (preparedRate == rate && preparedSpec == spec) return
        val (handles, values) = sounds.roles(spec) ?: return
        val file = File(context.cacheDir, "tickwave/prepared.bin")
        val saved = try { if (file.length() in 1..MAX_PREPARED) file.readBytes() else null } catch (_: Exception) { null }
        val code = NativeEngine.setSoundSaved(h, rate, handles, values, saved)
        if (code == 2) {
            Log.w(TAG, "the sound cannot be prepared")
            return
        }
        if (code != 0 || saved == null) {
            // Written whole or not at all; a write that fails is ignored: the next start prepares again.
            NativeEngine.savePrepared(h)?.let { bytes ->
                try {
                    file.parentFile?.mkdirs()
                    val tmp = File(file.parentFile, "prepared.tmp")
                    tmp.writeBytes(bytes)
                    tmp.renameTo(file)
                } catch (_: Exception) {
                }
            }
        }
        preparedRate = rate
        preparedSpec = spec
    }

    /** A preview, only while stopped (ADR-0023): one role, or the set (type null). */
    fun preview(spec: SoundSpec, type: Int?) {
        if (NativeEngine.isRunning(h)) return
        scope.launch {
            val rate = open()
            if (rate <= 0) return@launch
            val roles = withContext(loader) { sounds.roles(spec) } ?: return@launch
            if (type == null) NativeEngine.previewSet(h, rate, roles.first, roles.second)
            else NativeEngine.preview(h, rate, roles.first, roles.second, type)
            closeWhenIdle()
        }
    }

    // ---- My sounds (DATA-FORMAT §3.2) ----

    /** Decodes a file's bytes: its length in ms and its detected pitch, or null if it is not a sound
     *  tickwave can read. The decoded sound is kept for `id`. */
    fun decodeUserSound(id: String, bytes: ByteArray): DecodedInfo? = sounds.decodeUser(id, bytes)

    fun forgetUserSound(id: String) = sounds.forget("user.$id")

    /** How long a sound lasts as decoded, in ms: the end of the length slider (5.2.2). */
    suspend fun soundLengthMs(id: String): Int = withContext(loader) { sounds.lengthMs(id) }

    companion object {
        private const val TAG = "metronomy-engine"
        private const val POS_COUNT = 15
        private const val MAX_PREPARED = 16L * 1024 * 1024

        /** The fields of setMute, and of the mute of startPreset; off when there is none. */
        private fun muteArgs(m: MuteSpec?): IntArray {
            if (m == null) return intArrayOf(0, 0, 3, 1, 0, 20, 0, 0, 20, 0)
            return intArrayOf(
                if (m.enabled) 1 else 0,
                if (m.regularBars.enabled) 1 else 0, m.regularBars.playBars, m.regularBars.muteBars,
                if (m.randomBars.enabled) 1 else 0, m.randomBars.percent, m.randomBars.increaseOverSeconds,
                if (m.randomBeats.enabled) 1 else 0, m.randomBeats.percent, m.randomBeats.increaseOverSeconds,
            )
        }
    }
}

data class DecodedInfo(val lengthMs: Int, val detectedHz: Double, val flatness: Double)
