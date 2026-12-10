package uk.coko.forge.metronomy.audio

/**
 * The JNI functions of `jni.cpp`: each passes its values to a `tw_` function of
 * apps/shared/tickwave-c, or to the Oboe output, and back (ADR-0046). Only [Engine] calls them.
 */
internal object NativeEngine {
    init {
        System.loadLibrary("metronomy_audio")
    }

    // The metronome
    @JvmStatic external fun create(): Long
    @JvmStatic external fun destroy(h: Long)
    @JvmStatic external fun setTempo(h: Long, microBpm: Double): Int
    @JvmStatic external fun setTempoPercent(h: Long, percent: Int): Int
    @JvmStatic external fun setPattern(h: Long, pattern: String): Int
    @JvmStatic external fun setCountIn(h: Long, on: Boolean, unit: Int, n: Int): Int
    @JvmStatic external fun setTimer(h: Long, on: Boolean, unit: Int, bars: Int, seconds: Int): Int
    @JvmStatic external fun setMute(h: Long, mute: IntArray): Int
    @JvmStatic external fun setTempoAt(h: Long, microBpm: Double, beat: Double): Int
    @JvmStatic external fun cancelTempoAt(h: Long)
    @JvmStatic external fun setMasterVolume(h: Long, percent: Int): Int
    @JvmStatic external fun setMixerFader(h: Long, type: Int, percent: Int): Int
    @JvmStatic external fun startPreset(h: Long, pattern: String, microBpm: Double, values: IntArray, at: Int): Int
    @JvmStatic external fun cancelPending(h: Long)
    @JvmStatic external fun pause(h: Long)
    @JvmStatic external fun resume(h: Long)
    @JvmStatic external fun isRunning(h: Long): Boolean
    @JvmStatic external fun isPaused(h: Long): Boolean
    @JvmStatic external fun isPreviewing(h: Long): Boolean
    @JvmStatic external fun getTempo(h: Long): Double

    // The output
    @JvmStatic external fun openOutput(h: Long, bursts: Int, rate: Int): Int
    @JvmStatic external fun closeOutput(h: Long)
    @JvmStatic external fun isOutputOpen(h: Long): Boolean
    @JvmStatic external fun outputRate(h: Long): Int
    @JvmStatic external fun play(h: Long)
    @JvmStatic external fun stop(h: Long)
    @JvmStatic external fun setPan(h: Long, left: Float, right: Float)
    @JvmStatic external fun frameHeard(h: Long, nowNanos: Long): Long
    @JvmStatic external fun runRate(h: Long): Int
    @JvmStatic external fun underruns(h: Long): Int
    @JvmStatic external fun position(h: Long, frame: Long, out: DoubleArray): Boolean
    @JvmStatic external fun newest(h: Long, out: DoubleArray): Boolean
    @JvmStatic external fun lastEnded(h: Long, out: DoubleArray): Boolean

    // Sounds
    @JvmStatic external fun sampleDecode(bytes: ByteArray): Long
    @JvmStatic external fun sampleRelease(s: Long)
    @JvmStatic external fun sampleLength(s: Long): Int
    @JvmStatic external fun sampleRate(s: Long): Int
    @JvmStatic external fun sampleSetBase(s: Long, hz: Double)
    @JvmStatic external fun sampleDetect(s: Long, out: DoubleArray): Boolean
    @JvmStatic external fun setSoundSaved(h: Long, rate: Int, samples: LongArray, values: DoubleArray, saved: ByteArray?): Int
    @JvmStatic external fun savePrepared(h: Long): ByteArray?
    @JvmStatic external fun preview(h: Long, rate: Int, samples: LongArray, values: DoubleArray, type: Int): Int
    @JvmStatic external fun previewSet(h: Long, rate: Int, samples: LongArray, values: DoubleArray): Int
}
