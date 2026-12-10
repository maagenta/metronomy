package uk.coko.forge.metronomy.app

import android.os.SystemClock
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import uk.coko.forge.metronomy.R
import uk.coko.forge.metronomy.audio.At
import uk.coko.forge.metronomy.audio.EnginePreset
import uk.coko.forge.metronomy.audio.Position
import uk.coko.forge.metronomy.model.Pattern
import uk.coko.forge.metronomy.model.Preset
import uk.coko.forge.metronomy.model.TEMPO_ABSOLUTE_MAX
import uk.coko.forge.metronomy.model.TimerUnit
import uk.coko.forge.metronomy.model.standardPattern
import uk.coko.forge.metronomy.model.tryParse
import kotlin.math.ceil

/**
 * Live mode (UI-SPEC §3.1, §6; ADR-0020 items 9 and 10): a setlist played as one run, its items
 * changing inside it with startPreset. The item after one with a timer is armed with EndOfPreset
 * while the pause between items is 0; with a pause, the engine stops at the timer and the app counts
 * the pause on its own clock (WAITING), then starts the next item with its count-in. ⏮, ⏭ and a row
 * start their item at the end of the bar, or at once during a count-in, paused, or during the wait.
 * Stop takes the item back to its start; Stop setlist, the setlist to its first. The tempo trainer
 * does not apply here: Mute bars/beats is sent off and no step is planned. The web's live.ts.
 */
class Live(private val app: AppController) {
    /** Which item each preset number of the run plays (the mark's `preset`, ADR-0020). */
    private val items = HashMap<Int, Int>()
    /** The preset number the app armed itself (EndOfPreset), to withdraw only its own. */
    private var armed: Int? = null
    /** A jump of the user, waiting for its bar. */
    private var jump: Int? = null
    private var newestPreset = 0
    private var shownPreset = 0
    private var waitJob: Job? = null
    private var waitEnd = 0L
    private var waitPausedLeft: Long? = null

    private val st: LiveState? get() = app.s.ui.live

    private fun patch(f: (LiveState) -> LiveState) {
        app.updateUi { ui -> ui.live?.let { ui.copy(live = f(it)) } ?: ui }
    }

    fun setlist() = st?.let { live -> app.s.library.setlists.firstOrNull { it.id == live.setlistId } }

    /** The items in order: the presets the setlist lists. */
    fun presets(): List<Preset> {
        val s = setlist() ?: return emptyList()
        val byId = app.s.library.presets.associateBy { it.id }
        return s.presetIds.mapNotNull { byId[it] }
    }

    fun current(): Preset? = st?.let { presets().getOrNull(it.index) }

    fun patternPlaying(): Pattern? = current()?.let { tryParse(it.pattern) ?: standardPattern() }

    private fun engineItem(p: Preset): EnginePreset =
        // The tempo % stays as it is; live mode leaves Mute bars/beats off (ADR-0020 item 5).
        app.enginePreset(p.copy(tempo = minOf(p.tempo, TEMPO_ABSOLUTE_MAX)), withMute = false)

    // ---- Opening and leaving ----

    fun open(setlistId: String) {
        if (app.playing) app.stop()
        app.trainer.stop()
        app.updateUi { it.copy(live = LiveState(setlistId), stack = it.stack + Screen.Live(setlistId), sheet = null) }
        load(0)
    }

    fun close() {
        if (app.playing || app.s.transport == Transport.Waiting) stop()
        clearWait()
        app.setTransport(Transport.Idle)
        app.updateUi { ui -> ui.copy(live = null, stack = ui.stack.filter { it !is Screen.Live }, sheet = null) }
        app.engine.cancelPending()
        app.pushAll()
    }

    /** Stopped: the item that the next Play starts. */
    private fun load(index: Int) {
        val p = presets().getOrNull(index)
        patch { it.copy(index = index, queued = null) }
        if (p == null) return
        app.engine.setMute(null)
        app.engine.startPreset(engineItem(p), At.Now)
    }

    // ---- The transport ----

    fun play() {
        val live = st ?: return
        when {
            app.s.transport == Transport.Paused && waitPausedLeft == null -> {
                app.engine.resume()
                app.setTransport(Transport.Playing)
            }
            // Play after pausing the wait starts the marked item at once: what was left is dropped.
            app.s.transport == Transport.Waiting || waitPausedLeft != null -> {
                clearWait()
                startItem(live.index)
            }
            app.s.transport == Transport.Idle -> startItem(live.index)
        }
    }

    /** A new run from an item: its count-in, then bar 1. */
    private fun startItem(index: Int) {
        val p = presets().getOrNull(index) ?: return
        items.clear()
        items[1] = index
        armed = null
        jump = null
        newestPreset = 1
        shownPreset = 1
        patch { it.copy(index = index, queued = null, waitLeft = 0) }
        app.engine.setMute(null)
        app.engine.startPreset(engineItem(p), At.Now)
        app.startRun {
            armNext(1, index)
        }
    }

    /** While the pause is 0, the item after one with a timer is armed as it starts (item 10). */
    private fun armNext(presetNumber: Int, index: Int) {
        val s = setlist() ?: return
        val all = presets()
        val p = all.getOrNull(index) ?: return
        if (index + 1 >= all.size || s.pauseBetweenItemsSeconds > 0 || jump != null) return
        if (!p.timer.enabled || (p.timer.unit == TimerUnit.Time && p.timer.seconds == 0)) return
        app.engine.startPreset(engineItem(all[index + 1]), At.EndOfPreset)
        items[presetNumber + 1] = index + 1
        armed = presetNumber + 1
    }

    fun pauseResume() {
        val tr = app.s.transport
        if (tr == Transport.Waiting) {
            // Pause freezes the count.
            waitPausedLeft = maxOf(0, waitEnd - SystemClock.elapsedRealtime())
            waitJob?.cancel()
            app.setTransport(Transport.Paused)
            return
        }
        if (tr == Transport.Paused && waitPausedLeft != null) return play()
        when (tr) {
            Transport.Playing -> {
                if (app.visual.v.countIn != null) return // no pause during a count-in
                app.engine.pause()
                app.setTransport(Transport.Paused)
            }
            Transport.Paused -> {
                app.engine.resume()
                app.setTransport(Transport.Playing)
            }
            else -> play()
        }
    }

    /** Stop: the current item back to its start; the setlist time keeps what it had (TM-7). */
    fun stop() {
        val live = st ?: return
        val kept = live.setlistSeconds + if (app.playing && app.s.transport != Transport.Waiting) app.visual.v.runElapsed else 0
        clearWait()
        if (app.engine.isRunning || app.s.transport != Transport.Idle) app.endRun(byTimer = false, keepOverride = false)
        app.setTransport(Transport.Idle)
        patch { it.copy(setlistSeconds = kept) }
        load(live.index)
    }

    /** Stop setlist: back to the first item, all four at 1 and 00:00. */
    fun stopSetlist() {
        clearWait()
        if (app.engine.isRunning || app.s.transport != Transport.Idle) app.endRun(byTimer = false, keepOverride = false)
        app.setTransport(Transport.Idle)
        patch { it.copy(setlistSeconds = 0) }
        load(0)
    }

    /** ⏮, ⏭ or a row (UI-SPEC §6). */
    fun go(index: Int) {
        val all = presets()
        if (st == null || index < 0 || index >= all.size) return
        val tr = app.s.transport
        if (tr == Transport.Idle) {
            load(index)
            return
        }
        if (tr == Transport.Waiting || waitPausedLeft != null) {
            clearWait()
            startItem(index)
            return
        }
        // Playing or paused: a preset pending, at the end of the bar; at once during a count-in or
        // paused. It replaces what the app had armed (one slot).
        val now = tr == Transport.Paused || app.visual.v.countIn != null
        app.engine.startPreset(engineItem(all[index]), if (now) At.Now else At.EndOfBar)
        items[newestPreset + 1] = index
        armed = null
        jump = newestPreset + 1
        patch { it.copy(queued = index) }
    }

    /** Play / stop of a key or a pedal: starts, or stops, not pauses (PREFERENCES §5). */
    fun playStop() {
        if (app.s.transport == Transport.Idle) play() else stop()
    }

    fun previous() { st?.let { go(it.index - 1) } }
    fun next() { st?.let { go(it.index + 1) } }

    /** The pause between items changed while an item plays (ADR-0020 item 10). */
    fun pauseChanged(seconds: Int) {
        if (!app.playing || app.s.transport == Transport.Waiting) return
        val a = armed
        if (seconds > 0 && a != null && jump == null) {
            app.engine.cancelPending()
            items.remove(a)
            armed = null
        } else if (seconds == 0 && armed == null && jump == null) {
            armNext(newestPreset, items[newestPreset] ?: st?.index ?: 0)
        }
    }

    // ---- Following the run ----

    /** The newest mark (reacting, not showing): an item that has started arms the one after it. */
    fun onMark(mark: Position) {
        if (st == null || mark.state == Position.ENDED) return
        if (mark.preset > newestPreset) {
            newestPreset = mark.preset
            jump?.let { if (mark.preset >= it) jump = null }
            armed?.let { if (mark.preset >= it) armed = null }
            items[mark.preset]?.let { armNext(mark.preset, it) }
        }
    }

    /** The frame heard: the item on screen changes when its mark is heard. */
    fun onFrame(v: Visual) {
        val live = st ?: return
        if (!v.active || v.preset == 0 || v.preset == shownPreset) return
        shownPreset = v.preset
        val index = items[v.preset] ?: return
        val p = presets().getOrNull(index)
        patch { it.copy(index = index, queued = if (live.queued == index) null else live.queued) }
        if (p != null) app.announce(app.str(R.string.announce_item, (index + 1).toString(), p.name))
        app.notificationChanged()
    }

    /** A timer ended the run, heard: the next item after the pause, or the end of the setlist. */
    fun onEnded() {
        val live = st ?: return
        val s = setlist() ?: return
        val index = items[newestPreset] ?: live.index
        val all = presets()
        val run = app.visual.v.runElapsed
        if (index + 1 < all.size && s.pauseBetweenItemsSeconds > 0) {
            app.endRun(byTimer = true, keepOverride = false, waiting = true)
            app.setTransport(Transport.Waiting)
            // The cursor moves at the start of the wait, to the item that follows.
            patch { it.copy(index = index + 1, setlistSeconds = live.setlistSeconds + run, waitLeft = s.pauseBetweenItemsSeconds) }
            startWait(s.pauseBetweenItemsSeconds * 1000L)
            return
        }
        // The end of the setlist: a stop, Bar, Beat and both times to 1 and 00:00.
        app.endRun(byTimer = true, keepOverride = false)
        patch { it.copy(setlistSeconds = 0) }
        load(index)
        app.announce(app.str(R.string.announce_setlist_done))
    }

    private fun startWait(ms: Long) {
        waitJob?.cancel()
        waitPausedLeft = null
        waitEnd = SystemClock.elapsedRealtime() + ms
        waitJob = app.scope.launch {
            while (true) {
                val left = maxOf(0, waitEnd - SystemClock.elapsedRealtime())
                patch { it.copy(waitLeft = ceil(left / 1000.0).toInt()) }
                if (left <= 0) {
                    st?.let { startItem(it.index) }
                    break
                }
                delay(200)
            }
        }
    }

    private fun clearWait() {
        waitJob?.cancel()
        waitJob = null
        waitPausedLeft = null
        if ((st?.waitLeft ?: 0) != 0) patch { it.copy(waitLeft = 0) }
    }

    /** Waiting, paused or not: what is left of the pause, in seconds. */
    fun waitLeft(): Int? {
        if (app.s.transport == Transport.Waiting) return st?.waitLeft ?: 0
        waitPausedLeft?.let { return ceil(it / 1000.0).toInt() }
        return null
    }
}
