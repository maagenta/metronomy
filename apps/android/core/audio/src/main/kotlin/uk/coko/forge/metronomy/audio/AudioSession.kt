package uk.coko.forge.metronomy.audio

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioDeviceCallback
import android.media.AudioDeviceInfo
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.telephony.PhoneStateListener
import android.telephony.TelephonyManager
import java.util.concurrent.Executor

/** The kind of output playing now: each has its own latency offset (PREFERENCES *Latency offset*). */
enum class OutputKind { SPEAKER, WIRED, BLUETOOTH }

/**
 * Everything Android around the sound but the stream (ENGINE §10): audio focus, requested at Play
 * and abandoned at Stop unless Ignore audio focus is on (BG-5); a call, which pauses the metronome
 * either way, heard from the audio mode (Android 12 and later) or the call state (before), with no
 * permission (ADR-0064); and which output plays, for the latency offset.
 */
@Suppress("DEPRECATION")
class AudioSession(private val context: Context, private val onInterrupted: () -> Unit) {
    private val am = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
    private val main = Handler(Looper.getMainLooper())
    private var focus: AudioFocusRequest? = null
    private var modeListener: Any? = null
    private var phoneListener: PhoneStateListener? = null

    private val focusListener = AudioManager.OnAudioFocusChangeListener { change ->
        // Another app took focus — a call, a video, a music player: the metronome pauses and stays
        // paused. A short sound only lowers the click for a moment (system ducking).
        if (change == AudioManager.AUDIOFOCUS_LOSS || change == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT) onInterrupted()
    }

    fun requestFocus() {
        if (focus != null) return
        val req = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN)
            .setAudioAttributes(
                AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA)
                    .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build(),
            )
            .setOnAudioFocusChangeListener(focusListener, main)
            .setWillPauseWhenDucked(false)
            .build()
        am.requestAudioFocus(req)
        focus = req
    }

    fun abandonFocus() {
        focus?.let { am.abandonAudioFocusRequest(it) }
        focus = null
    }

    /** Follows calls while the metronome plays: a call pauses it, whatever the focus. */
    fun watchCalls(on: Boolean) {
        if (on) startCalls() else stopCalls()
    }

    private fun startCalls() {
        if (modeListener != null || phoneListener != null) return
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            val l = AudioManager.OnModeChangedListener { mode -> if (inCall(mode)) onInterrupted() }
            am.addOnModeChangedListener(Executor { main.post(it) }, l)
            modeListener = l
        } else {
            val tm = context.getSystemService(Context.TELEPHONY_SERVICE) as? TelephonyManager ?: return
            val l = object : PhoneStateListener() {
                override fun onCallStateChanged(state: Int, phoneNumber: String?) {
                    if (state != TelephonyManager.CALL_STATE_IDLE) onInterrupted()
                }
            }
            try {
                tm.listen(l, PhoneStateListener.LISTEN_CALL_STATE)
                phoneListener = l
            } catch (_: SecurityException) {
            }
        }
    }

    private fun stopCalls() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            (modeListener as? AudioManager.OnModeChangedListener)?.let { am.removeOnModeChangedListener(it) }
        }
        modeListener = null
        phoneListener?.let { l ->
            (context.getSystemService(Context.TELEPHONY_SERVICE) as? TelephonyManager)?.listen(l, PhoneStateListener.LISTEN_NONE)
        }
        phoneListener = null
    }

    private fun inCall(mode: Int) = mode == AudioManager.MODE_IN_CALL || mode == AudioManager.MODE_IN_COMMUNICATION ||
        mode == AudioManager.MODE_RINGTONE

    /** The output playing now: Bluetooth before wired, wired before the speaker; any other output
     *  (HDMI, a dock) counts as wired. */
    fun outputKind(): OutputKind {
        val devices = am.getDevices(AudioManager.GET_DEVICES_OUTPUTS)
        val types = devices.map { it.type }.toSet()
        val bluetooth = setOf(AudioDeviceInfo.TYPE_BLUETOOTH_A2DP, AudioDeviceInfo.TYPE_BLUETOOTH_SCO) +
            (if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) setOf(AudioDeviceInfo.TYPE_BLE_HEADSET, AudioDeviceInfo.TYPE_BLE_SPEAKER) else emptySet())
        val wired = setOf(
            AudioDeviceInfo.TYPE_WIRED_HEADPHONES, AudioDeviceInfo.TYPE_WIRED_HEADSET, AudioDeviceInfo.TYPE_USB_HEADSET,
            AudioDeviceInfo.TYPE_USB_DEVICE, AudioDeviceInfo.TYPE_HDMI, AudioDeviceInfo.TYPE_DOCK, AudioDeviceInfo.TYPE_LINE_ANALOG,
            AudioDeviceInfo.TYPE_LINE_DIGITAL,
        )
        return when {
            types.any { it in bluetooth } -> OutputKind.BLUETOOTH
            types.any { it in wired } -> OutputKind.WIRED
            else -> OutputKind.SPEAKER
        }
    }

    /** Calls `onChange` whenever an output comes or goes. */
    fun watchOutputs(onChange: () -> Unit) {
        am.registerAudioDeviceCallback(object : AudioDeviceCallback() {
            override fun onAudioDevicesAdded(addedDevices: Array<out AudioDeviceInfo>?) = onChange()
            override fun onAudioDevicesRemoved(removedDevices: Array<out AudioDeviceInfo>?) = onChange()
        }, main)
    }
}
