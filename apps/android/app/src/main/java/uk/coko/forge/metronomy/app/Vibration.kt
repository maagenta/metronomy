package uk.coko.forge.metronomy.app

import android.content.Context
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import uk.coko.forge.metronomy.model.A
import uk.coko.forge.metronomy.model.B
import uk.coko.forge.metronomy.model.MICRO
import uk.coko.forge.metronomy.model.Prefs
import uk.coko.forge.metronomy.model.VibrationMode
import uk.coko.forge.metronomy.model.VibrationStrength

/**
 * Vibration (SN-8, PREFERENCES *Vibration*): a pulse with each click of the accent sound, 30 ms, and
 * of the beat sound, 15 ms, never more than half a beat; the subdivision never pulses. Placed from
 * the frames heard, like the visuals, by the controller's follower, so it goes on with the screen
 * off.
 */
class Vibration(context: Context) {
    private val vibrator: Vibrator? = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        (context.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager)?.defaultVibrator
    } else {
        @Suppress("DEPRECATION")
        context.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
    }

    /** The rows show only on a device with a motor; strength only where it can vary. */
    val available: Boolean get() = vibrator?.hasVibrator() == true
    val hasStrength: Boolean get() = vibrator?.hasAmplitudeControl() == true

    fun pulse(sounds: Int, prefs: Prefs, rate: Int, microBpm: Long) {
        if (prefs.vibrationMode == VibrationMode.OFF) return
        val v = vibrator ?: return
        var ms = when {
            sounds and A != 0 -> 30L
            sounds and B != 0 -> 15L
            else -> return
        }
        if (microBpm > 0) ms = minOf(ms, (60_000.0 * MICRO / microBpm / 2).toLong())
        val amplitude = if (!v.hasAmplitudeControl()) VibrationEffect.DEFAULT_AMPLITUDE else when (prefs.vibrationStrength) {
            VibrationStrength.LIGHT -> 85
            VibrationStrength.MEDIUM -> 170
            VibrationStrength.STRONG -> 255
        }
        try {
            v.vibrate(VibrationEffect.createOneShot(maxOf(1, ms), amplitude))
        } catch (_: Exception) {
        }
    }

    /** A short buzz: the reset ring full, the pitch knob caught on its notch. */
    fun tick() {
        val v = vibrator ?: return
        try {
            v.vibrate(VibrationEffect.createOneShot(12, VibrationEffect.DEFAULT_AMPLITUDE))
        } catch (_: Exception) {
        }
    }
}
