package uk.coko.forge.metronomy.input

import android.content.Context
import android.content.pm.PackageManager
import android.media.midi.MidiDevice
import android.media.midi.MidiDeviceInfo
import android.media.midi.MidiManager
import android.media.midi.MidiOutputPort
import android.media.midi.MidiReceiver
import android.os.Handler
import android.os.Looper
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.launch
import uk.coko.forge.metronomy.app.AppController
import uk.coko.forge.metronomy.model.MidiInput
import uk.coko.forge.metronomy.model.MidiType

/**
 * MIDI control (EX-3, PREFERENCES *MIDI control*): while Use MIDI is on, every connected device is
 * listened to, in the background too while the service runs. A Note On, or a Control Change rising
 * past 64, triggers the action it is mapped to; in live mode a Program Change selects that item.
 * Neither follows nor sends MIDI clock.
 */
object Midi {
    private var manager: MidiManager? = null
    private val main = Handler(Looper.getMainLooper())
    private val open = HashMap<Int, Pair<MidiDevice, List<MidiOutputPort>>>()
    private val ccValues = HashMap<Int, Int>()
    private lateinit var app: AppController

    private val _devices = MutableStateFlow<List<String>>(emptyList())
    /** The names of the devices connected now, for the MIDI screen. */
    val devices: StateFlow<List<String>> = _devices

    /** Learn: the next Note On or Control Change goes here. */
    @Volatile var learn: ((MidiInput) -> Unit)? = null

    val available: Boolean get() = manager != null

    fun start(app: AppController) {
        this.app = app
        val ctx = app.context
        if (!ctx.packageManager.hasSystemFeature(PackageManager.FEATURE_MIDI)) return
        manager = ctx.getSystemService(Context.MIDI_SERVICE) as? MidiManager ?: return
        app.scope.launch {
            app.state.map { it.prefs.midiControl }.distinctUntilChanged().collect { on -> if (on) openAll() else closeAll() }
        }
    }

    private val callback = object : MidiManager.DeviceCallback() {
        override fun onDeviceAdded(device: MidiDeviceInfo) = openDevice(device)
        override fun onDeviceRemoved(device: MidiDeviceInfo) {
            open.remove(device.id)?.let { (d, ports) -> ports.forEach { it.close() }; d.close() }
            refresh()
        }
    }

    @Suppress("DEPRECATION")
    private fun openAll() {
        val m = manager ?: return
        m.registerDeviceCallback(callback, main)
        m.devices.forEach(::openDevice)
        refresh()
    }

    private fun closeAll() {
        manager?.unregisterDeviceCallback(callback)
        open.values.forEach { (d, ports) -> ports.forEach { it.close() }; d.close() }
        open.clear()
        refresh()
    }

    private fun openDevice(info: MidiDeviceInfo) {
        val m = manager ?: return
        if (info.outputPortCount == 0 || open.containsKey(info.id)) return
        m.openDevice(info, { device ->
            if (device == null) return@openDevice
            val ports = (0 until info.outputPortCount).mapNotNull { device.openOutputPort(it) }
            ports.forEach { it.connect(receiver) }
            open[info.id] = device to ports
            refresh()
        }, main)
    }

    private fun refresh() {
        _devices.value = open.keys.mapNotNull { id ->
            open[id]?.first?.info?.properties?.getString(MidiDeviceInfo.PROPERTY_NAME)
        }
    }

    private val receiver = object : MidiReceiver() {
        override fun onSend(msg: ByteArray, offset: Int, count: Int, timestamp: Long) {
            var i = offset
            val end = offset + count
            while (i < end) {
                val status = msg[i].toInt() and 0xFF
                if (status < 0x80) { i++; continue }
                val type = status and 0xF0
                val channel = status and 0x0F
                val size = when (type) { 0xC0, 0xD0 -> 2; 0xF0 -> 1; else -> 3 }
                if (i + size > end) break
                val d1 = if (size > 1) msg[i + 1].toInt() and 0x7F else 0
                val d2 = if (size > 2) msg[i + 2].toInt() and 0x7F else 0
                main.post { onMessage(type, channel, d1, d2) }
                i += size
            }
        }
    }

    private fun onMessage(type: Int, channel: Int, d1: Int, d2: Int) {
        val prefs = app.s.prefs
        if (!prefs.midiControl) return
        if (prefs.midiChannel != 0 && prefs.midiChannel - 1 != channel) return
        val input = when (type) {
            // A Note On with velocity 0 is a Note Off and is ignored.
            0x90 -> if (d2 > 0) MidiInput(MidiType.NOTE, d1) else null
            // A Control Change triggers when it rises from below 64 to 64 or above.
            0xB0 -> {
                val before = ccValues[d1] ?: 0
                ccValues[d1] = d2
                if (before < 64 && d2 >= 64) MidiInput(MidiType.CC, d1) else null
            }
            0xC0 -> {
                // In live mode, a Program Change selects the item at that position, from 1.
                if (app.isLive) app.live.go(d1)
                null
            }
            else -> null
        } ?: return
        learn?.let { l ->
            learn = null
            l(input)
            return
        }
        val action = prefs.midiMapping.entries.firstOrNull { (_, inputs) -> input in inputs }?.key ?: return
        Keys.run(app, action, app.isLive)
    }
}
