package uk.coko.forge.metronomy.input

import android.view.KeyEvent
import uk.coko.forge.metronomy.app.AppController
import uk.coko.forge.metronomy.app.Screen
import uk.coko.forge.metronomy.app.Tab
import uk.coko.forge.metronomy.model.Action
import uk.coko.forge.metronomy.model.KeyCodes
import uk.coko.forge.metronomy.model.KeyInput
import uk.coko.forge.metronomy.ui.TextFocus

/**
 * Keys from a pedal or a keyboard (EX-1, EX-2), while Keyboard and pedals is on, on the main screen
 * and in live mode; and the media buttons of headphones and car stereos while Metronomy is on
 * screen (BG-7). Never taken from a text field; key repeat is ignored, so a held pedal does not run
 * through the setlist.
 */
object Keys {
    /** Key mapping's Add key: the next key pressed goes here (PREFERENCES *Key mapping*). */
    @Volatile var listener: ((KeyInput) -> Unit)? = null

    private val consumed = HashSet<Int>()

    fun handle(app: AppController, event: KeyEvent): Boolean {
        val code = event.keyCode
        if (event.action == KeyEvent.ACTION_UP) return consumed.remove(code)
        if (event.action != KeyEvent.ACTION_DOWN) return false
        listener?.let { l ->
            if (code in KeyCodes.REFUSED || code == KeyEvent.KEYCODE_SHIFT_LEFT || code == KeyEvent.KEYCODE_SHIFT_RIGHT) return false
            listener = null
            l(KeyInput(code, event.isShiftPressed))
            consumed.add(code)
            return true
        }
        if (event.repeatCount > 0) return code in consumed
        val s = app.s
        val live = app.isLive
        if (media(app, code, live)) {
            consumed.add(code)
            return true
        }
        if (!s.prefs.bluetoothPedalControls || TextFocus.focused) return false
        val onMain = s.screen == null && (s.ui.tab == Tab.Metronome || s.ui.tab == Tab.Pattern) && s.ui.sheet == null
        val inLive = s.screen is Screen.Live && s.ui.sheet == null
        if (!onMain && !inLive) return false
        val input = KeyInput(code, event.isShiftPressed)
        val action = s.prefs.keyMapping.entries.firstOrNull { (_, keys) -> input in keys }?.key ?: return false
        if (!run(app, action, live)) return false
        consumed.add(code)
        return true
    }

    /** An action of PREFERENCES §5, where it applies; false where it does not, so the key keeps its
     *  usual job. */
    fun run(app: AppController, action: Action, live: Boolean): Boolean {
        when (action) {
            Action.PLAY_STOP -> if (live) app.live.playStop() else app.playStop()
            Action.PREVIOUS_ITEM -> if (live) app.live.previous() else return false
            Action.NEXT_ITEM -> if (live) app.live.next() else return false
            Action.TEMPO_DOWN_5 -> if (!live) app.nudge(-5, true) else return false
            Action.TEMPO_DOWN_1 -> if (!live) app.nudge(-1, true) else return false
            Action.TEMPO_UP_1 -> if (!live) app.nudge(1, true) else return false
            Action.TEMPO_UP_5 -> if (!live) app.nudge(5, true) else return false
            Action.TAP_TEMPO -> if (!live) app.tap() else return false
            Action.MUTE -> app.setMuted(!app.s.state.muted)
        }
        return true
    }

    private fun media(app: AppController, code: Int, live: Boolean): Boolean {
        if (!app.s.prefs.hardwareMediaControls) return false
        when (code) {
            KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE, KeyEvent.KEYCODE_HEADSETHOOK, KeyEvent.KEYCODE_MEDIA_PLAY, KeyEvent.KEYCODE_MEDIA_PAUSE ->
                if (live) app.live.pauseResume() else app.playStop()
            KeyEvent.KEYCODE_MEDIA_STOP -> app.stop()
            KeyEvent.KEYCODE_MEDIA_NEXT -> if (live) app.live.next() else app.nudge(5, true)
            KeyEvent.KEYCODE_MEDIA_PREVIOUS -> if (live) app.live.previous() else app.nudge(-5, true)
            else -> return false
        }
        return true
    }

    /** A key's name, as Keyboard shortcuts and Key mapping show it. */
    fun name(k: KeyInput): String {
        val base = KeyEvent.keyCodeToString(k.code).removePrefix("KEYCODE_").split('_')
            .joinToString(" ") { it.lowercase().replaceFirstChar(Char::uppercase) }
            .replace("Dpad ", "").replace("Page Up", "Page Up")
        return if (k.shift) "Shift + $base" else base
    }
}
