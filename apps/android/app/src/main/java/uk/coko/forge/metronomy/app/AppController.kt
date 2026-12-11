package uk.coko.forge.metronomy.app

import android.app.Notification
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.os.SystemClock
import androidx.core.content.ContextCompat
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import uk.coko.forge.metronomy.R
import uk.coko.forge.metronomy.audio.At
import uk.coko.forge.metronomy.audio.AudioSession
import uk.coko.forge.metronomy.audio.Engine
import uk.coko.forge.metronomy.audio.EnginePreset
import uk.coko.forge.metronomy.audio.OutputKind
import uk.coko.forge.metronomy.audio.PlaybackService
import uk.coko.forge.metronomy.audio.Position
import uk.coko.forge.metronomy.data.Library
import uk.coko.forge.metronomy.data.LibraryRepository
import uk.coko.forge.metronomy.data.Stores
import uk.coko.forge.metronomy.model.CountIn
import uk.coko.forge.metronomy.model.CurrentState
import uk.coko.forge.metronomy.model.MICRO
import uk.coko.forge.metronomy.model.MetronomyFile
import uk.coko.forge.metronomy.model.Mixer
import uk.coko.forge.metronomy.model.Mode
import uk.coko.forge.metronomy.model.MuteSpec
import uk.coko.forge.metronomy.model.Pattern
import uk.coko.forge.metronomy.model.Prefs
import uk.coko.forge.metronomy.model.Preset
import uk.coko.forge.metronomy.model.Setlist
import uk.coko.forge.metronomy.model.SoundSpec
import uk.coko.forge.metronomy.model.Sounds
import uk.coko.forge.metronomy.model.SpeedTrainerSpec
import uk.coko.forge.metronomy.model.TEMPO_ABSOLUTE_MAX
import uk.coko.forge.metronomy.model.TEMPO_MIN
import uk.coko.forge.metronomy.model.TapTempo
import uk.coko.forge.metronomy.model.TimerSpec
import uk.coko.forge.metronomy.model.VibrationMode
import uk.coko.forge.metronomy.model.cycleBeat
import uk.coko.forge.metronomy.model.formatPattern
import uk.coko.forge.metronomy.model.freeName
import uk.coko.forge.metronomy.model.newId
import uk.coko.forge.metronomy.model.parsePattern
import uk.coko.forge.metronomy.model.polyrhythm
import uk.coko.forge.metronomy.model.resetPattern
import uk.coko.forge.metronomy.model.sameName
import uk.coko.forge.metronomy.model.setBeats
import uk.coko.forge.metronomy.model.setClicks
import uk.coko.forge.metronomy.model.standardPattern
import uk.coko.forge.metronomy.model.toggleCell
import uk.coko.forge.metronomy.model.tryParse
import androidx.compose.runtime.getValue
import androidx.compose.runtime.setValue
import kotlin.math.roundToInt

/**
 * The app's actions: what the screens call. It keeps the one state (UI-SPEC §8), tells tickwave
 * through its setters (DOMAIN §6), persists the current state and the preferences, and follows the
 * run: the transport state (UI-SPEC §3), the timer's end, the speed trainer (ADR-0022) and live
 * mode (ADR-0020). One per process, so the run outlives the activity (BG-1). The web's app.ts.
 */
class AppController(val context: Context) : PlaybackService.Host {
    val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)
    val engine = Engine(context)
    private val repo = LibraryRepository(context)
    private val stores = Stores(context)
    val session = AudioSession(context) { onInterrupted() }
    val visual = VisualRender()
    val trainer = Trainer(this)
    val live = Live(this)
    val vibration = Vibration(context)
    val sounds = MySounds(this)

    private val _s = MutableStateFlow(S())
    val state: StateFlow<S> = _s
    val s: S get() = _s.value

    /** TalkBack announcements: set by the activity (ADR-0053 item 11). */
    var announcer: ((String) -> Unit)? = null

    /** The system's dialog for the notifications permission: set by the activity, which owns the
     *  permission request (UI-SPEC §7). */
    var askNotificationPermission: (() -> Unit)? = null

    /** The app called stop(): an Ended mark is then the app's, not the timer's (UI-SPEC §3.1). */
    private var stopping = false
    /** A timer ended the run at this frame; the screen stops when it is heard. */
    private var endFrame: Long? = null
    private var starting = false
    private var followJob: Job? = null
    private var saveJob: Job? = null
    private var prefsJob: Job? = null
    private var snackJob: Job? = null
    private var snackId = 0L
    private val tapTempo = TapTempo()
    var outputKind: OutputKind = OutputKind.SPEAKER
        private set

    fun str(id: Int, vararg args: Any): String = context.getString(id, *args)
    fun plural(id: Int, n: Int): String = context.resources.getQuantityString(id, n, n)

    val isLive: Boolean get() = s.ui.live != null
    val playing: Boolean get() = s.transport != Transport.Idle
    fun maxBpm(): Int = s.prefs.maxBpm

    fun updateUi(f: (Ui) -> Ui) = _s.update { it.copy(ui = f(it.ui)) }
    fun setTransport(t: Transport) {
        _s.update { it.copy(transport = t) }
        notificationChanged()
    }

    // ---- Start ----

    fun boot() {
        PlaybackService.host = this
        scope.launch {
            val prefs = stores.loadPrefs()
            var state = stores.loadState()
            val library = repo.load()
            if (state.loadedPresetId != null && library.presets.none { it.id == state.loadedPresetId }) {
                state = state.copy(loadedPresetId = null)
            }
            _s.update {
                it.copy(
                    prefs = prefs, state = state, library = library,
                    ui = it.ui.copy(
                        tab = if (state.mode == Mode.Advanced) Tab.Pattern else Tab.Metronome,
                        onboarding = if (prefs.onboardingCompleted) null else 0,
                    ),
                )
            }
            outputKind = session.outputKind()
            session.watchOutputs {
                outputKind = session.outputKind()
                applyOutputPrefs()
            }
            applyOutputPrefs()
            pushAll()
            applySound()
            sounds.sweep()
            _s.update { it.copy(ready = true) }
            if (library.unreadable > 0) {
                snack(context.resources.getQuantityString(R.plurals.presets_unreadable, library.unreadable, library.unreadable))
            }
            watchScreenOff()
        }
    }

    private fun applyOutputPrefs() {
        val p = s.prefs
        engine.bufferProfile = p.audioBufferProfile
        engine.latencyOffsetMs = latencyOffset(p)
        engine.setPan(p.pan)
    }

    fun latencyOffset(p: Prefs = s.prefs): Int = when (outputKind) {
        OutputKind.SPEAKER -> p.latencyOffsetSpeakerMs
        OutputKind.WIRED -> p.latencyOffsetWiredMs
        OutputKind.BLUETOOTH -> p.latencyOffsetBluetoothMs
    }

    // ---- What tickwave is told (DOMAIN §6) ----

    /** The active mode's pattern on the main screen. */
    fun pattern(): Pattern {
        val st = s.state
        return tryParse(if (st.mode == Mode.Advanced) st.advanced ?: st.standard else st.standard) ?: standardPattern()
    }

    /** What is sounding: live mode's item, or the main screen's pattern. */
    fun patternPlaying(): Pattern = live.patternPlaying() ?: pattern()

    fun pushAll() {
        if (isLive) return
        val st = s.state
        engine.setTempo(st.tempo)
        engine.setTempoPercent(st.tempoPercent)
        engine.setPattern(formatPattern(pattern()))
        engine.setCountIn(st.countIn)
        engine.setTimer(st.timer)
        engine.setMute(if (st.mute.enabled) st.mute else null)
        pushMix()
        engine.setPan(s.prefs.pan)
    }

    fun pushMix() {
        val st = s.state
        // Vibration only: no sound at all (SN-8); the engine keeps running, silent.
        val silent = st.muted || s.prefs.vibrationMode == VibrationMode.ONLY
        engine.setMasterVolume(if (silent) 0 else st.masterVolume)
        engine.setFader(0, st.mixer.accent)
        engine.setFader(1, st.mixer.beat)
        engine.setFader(2, st.mixer.subdivision)
    }

    fun soundSpec(): SoundSpec = Sounds.spec(s.prefs)

    /** The sound for the next run, prepared now (ADR-0031). */
    fun applySound() {
        _s.update { it.copy(soundReady = false) }
        engine.setSound(soundSpec()) { _s.update { it.copy(soundReady = true) } }
    }

    /** A preview, only while stopped (ADR-0023): one role (0, 1, 2) or the set (null). */
    fun preview(spec: SoundSpec, type: Int?) {
        if (s.transport != Transport.Idle) return
        if (s.prefs.vibrationMode == VibrationMode.ONLY) return
        engine.setMasterVolume(if (s.state.muted) 0 else s.state.masterVolume)
        engine.preview(spec, type)
    }

    /** The current state changed: kept continuously (DP-6). */
    fun setState(persist: Boolean = true, f: (CurrentState) -> CurrentState) {
        _s.update { it.copy(state = f(it.state)) }
        if (persist && draft == null) {
            saveJob?.cancel()
            saveJob = scope.launch {
                delay(300)
                stores.saveState(s.state)
            }
        }
        notificationChanged()
    }

    fun setPrefs(f: (Prefs) -> Prefs) {
        val before = s.prefs
        val prefs = f(before)
        if (prefs == before) return
        _s.update { it.copy(prefs = prefs) }
        prefsJob?.cancel()
        prefsJob = scope.launch {
            delay(100)
            stores.savePrefs(s.prefs)
        }
        applyOutputPrefs()
        if (prefs.maxBpm != before.maxBpm && s.state.tempo > prefs.maxBpm * MICRO) setTempo(prefs.maxBpm)
        if (prefs.vibrationMode != before.vibrationMode) pushMix()
        if (Sounds.spec(before) != Sounds.spec(prefs)) applySound()
        notificationChanged()
    }

    // ---- Transport (UI-SPEC §3) ----

    fun play() {
        if (isLive) return live.play()
        if (starting || playing) return
        pushAll()
        startRun { trainer.start() }
    }

    /** Starts a run that is already set up in the engine: opens the output, the service, the focus. */
    fun startRun(after: () -> Unit = {}) {
        starting = true
        stopping = false
        endFrame = null
        setTransport(Transport.Playing)
        visual.publish(Visual(active = true))
        beforeRun()
        scope.launch {
            val ok = engine.play()
            starting = false
            if (!ok) {
                _s.update { it.copy(audioError = true) }
                setTransport(Transport.Idle)
                visual.rest = Visual()
                visual.publish(visual.rest)
                afterRun()
                return@launch
            }
            if (s.audioError) _s.update { it.copy(audioError = false) }
            startFollowing()
            after()
        }
    }

    private fun beforeRun() {
        val p = s.prefs
        if (!p.ignoreAudioFocus && p.vibrationMode != VibrationMode.ONLY) session.requestFocus()
        session.watchCalls(true)
        PlaybackService.start(context)
    }

    private fun afterRun() {
        session.abandonFocus()
        session.watchCalls(false)
        PlaybackService.stop(context)
    }

    fun stop() {
        if (isLive) return live.stop()
        endRun(byTimer = false)
    }

    /** Back to IDLE: the counters and the elapsed time to 1 and 00:00, or kept (TM-9). */
    fun endRun(byTimer: Boolean, keepOverride: Boolean? = null, waiting: Boolean = false) {
        val keep = keepOverride ?: (!isLive && s.prefs.keepCountersAfterStop)
        var kept: Visual? = null
        if (byTimer && keep) kept = engine.lastEnded()?.let(::computeAt)
        if (!byTimer) stopping = true
        engine.stop()
        trainer.stop()
        if (!byTimer && keep) kept = engine.lastEnded()?.let(::computeAt) ?: visual.v
        stopFollowing()
        visual.rest = kept?.copy(active = false, beat = -1, column = -1, countIn = null, timerLeftSeconds = null, timerLeftBars = null, ball = 0f)
            ?: Visual()
        visual.publish(visual.rest)
        setTransport(Transport.Idle)
        endFrame = null
        // The wait between two items is still the run's: the service and its notification stay.
        if (!waiting) afterRun()
    }

    fun pauseResume() {
        if (isLive) return live.pauseResume()
        when (s.transport) {
            Transport.Playing -> {
                if (visual.v.countIn != null) return // no pause during a count-in (UI-SPEC §3)
                engine.pause()
                setTransport(Transport.Paused)
            }
            Transport.Paused -> {
                engine.resume()
                setTransport(Transport.Playing)
            }
            else -> Unit
        }
    }

    fun playStop() {
        if (playing && s.transport != Transport.Waiting) stop() else play()
    }

    /** Another app took the focus, or a call came: the metronome pauses (UI-SPEC §3). */
    private fun onInterrupted() {
        if (s.transport == Transport.Playing || s.transport == Transport.Waiting) {
            if (visual.v.countIn != null) stop() else pauseResume()
        }
    }

    private fun watchScreenOff() {
        val receiver = object : BroadcastReceiver() {
            override fun onReceive(c: Context, intent: Intent) {
                // Stop on screen lock (BG-3): stopped, not paused.
                if (s.prefs.stopOnScreenLock && (playing || s.transport == Transport.Waiting)) {
                    if (isLive) live.stop() else stop()
                }
            }
        }
        ContextCompat.registerReceiver(context, receiver, IntentFilter(Intent.ACTION_SCREEN_OFF), ContextCompat.RECEIVER_NOT_EXPORTED)
    }

    // ---- Following the run (ENGINE §7) ----

    /** What is seen at a mark's own frame: Keep after stop holds the Ended mark's (TM-9). */
    private fun computeAt(mark: Position): Visual =
        VisualRender.compute(engine.positionAt(mark.markFrame), engine.runRate, patternPlaying(), isLive, s.prefs.barCounterResetBars, s.state.timer)

    /** What is seen at a frame heard. */
    fun computeFrame(frame: Long): Visual =
        VisualRender.compute(engine.positionAt(frame), engine.runRate, patternPlaying(), isLive, s.prefs.barCounterResetBars, s.state.timer)

    /** Reacting, not showing: a loop on the main thread, with the screen off too, that reads the
     *  newest mark for live mode and the trainer, hears the timer's end, and pulses (SN-8). */
    private fun startFollowing() {
        followJob?.cancel()
        followJob = scope.launch {
            var lastNewest: Position? = null
            var lastCell = Long.MIN_VALUE
            while (isActive) {
                val newest = engine.newest()
                if (newest != null && newest != lastNewest) {
                    lastNewest = newest
                    onMark(newest)
                }
                val frame = engine.frameHeard(System.nanoTime())
                if (frame != null && playing) {
                    val v = computeFrame(frame)
                    visual.update(v)
                    val pos = v.pos
                    if (pos != null && pos.state == Position.PLAYING && pos.cellTick != lastCell) {
                        lastCell = pos.cellTick
                        if (!pos.muted) vibration.pulse(pos.sounds, s.prefs, engine.runRate, pos.microBpm)
                    }
                    onFrame(frame, v)
                }
                delay(4)
            }
        }
    }

    private fun stopFollowing() {
        followJob?.cancel()
        followJob = null
    }

    /** A new mark: what reacts to it reads the newest, without waiting to hear it (ENGINE §7). */
    private fun onMark(newest: Position) {
        if (s.transport == Transport.Idle || stopping) return
        if (newest.state == Position.ENDED && endFrame == null) endFrame = newest.markFrame
        trainer.onMark(newest)
        live.onMark(newest)
    }

    private fun onFrame(frame: Long, v: Visual) {
        live.onFrame(v)
        val end = endFrame
        if (end != null && frame >= end) {
            endFrame = null
            if (isLive) live.onEnded()
            else {
                endRun(byTimer = true)
                announce(str(R.string.announce_timer_done))
            }
        }
    }

    // ---- Tempo ----

    /** The tempo the readout shows: after the percentage (UI-SPEC §2.2). */
    fun shownBpm(st: CurrentState = s.state): Int = (st.tempo.toDouble() / MICRO * st.tempoPercent / 100).roundToInt()

    fun setTempo(bpm: Int, announce: Boolean = false, shown: Boolean = false) {
        var base = if (shown) bpm * 100.0 / s.state.tempoPercent else bpm.toDouble()
        base = base.roundToInt().coerceIn(1, maxBpm()).toDouble()
        val micro = base.toLong() * MICRO
        if (micro == s.state.tempo) return
        setState { it.copy(tempo = micro) }
        if (!isLive) engine.setTempo(micro)
        trainer.tempoChanged()
        if (announce) announce(str(R.string.announce_tempo, shownBpm()))
    }

    fun nudge(delta: Int, announceIt: Boolean = false) = setTempo(shownBpm() + delta, announce = announceIt, shown = true)

    fun setPercent(percent: Int) {
        setState { it.copy(tempoPercent = percent) }
        engine.setTempoPercent(percent)
    }

    /** Tap tempo (TP-6): while stopped, the first tempo starts the metronome (TP-7). */
    fun tap() {
        val r = tapTempo.tap(SystemClock.elapsedRealtime().toDouble(), maxBpm()) ?: return
        setTempo(r.bpm, shown = true)
        if (r.first && !playing && s.prefs.startOnTapTempo && !isLive) play()
    }

    // ---- The pattern ----

    fun setPattern(p: Pattern) {
        val text = formatPattern(p)
        if (s.state.mode == Mode.Advanced) setState { it.copy(advanced = text) } else setState { it.copy(standard = text) }
        if (!isLive) engine.setPattern(text)
    }

    fun setBeats(n: Int, announceIt: Boolean = false) {
        setPattern(setBeats(pattern(), n))
        if (announceIt) announce(str(R.string.beats_per_bar_value, n))
    }

    fun setClicks(k: Int, announceIt: Boolean = false) {
        setPattern(setClicks(pattern(), k, s.state.mode))
        if (announceIt) announce(str(R.string.clicks_per_beat_value, k))
    }

    fun cycleBeat(i: Int) = setPattern(cycleBeat(pattern(), i))

    fun toggleCell(beat: Int, cell: Int, bit: Int) = setPattern(toggleCell(pattern(), beat, cell, bit))

    /** Reset (MO-5): the pattern to its default, with Undo; held, the tempo too. */
    fun reset(withTempo: Boolean = false) {
        val before = pattern()
        val tempo = s.state.tempo
        val loaded = s.state.loadedPresetId
        setPattern(resetPattern(before))
        setState { it.copy(loadedPresetId = null) }
        if (withTempo) setTempo(120)
        snack(str(if (withTempo) R.string.pattern_and_tempo_reset else R.string.pattern_reset), str(R.string.undo)) {
            setPattern(before)
            setState { it.copy(loadedPresetId = loaded) }
            if (withTempo) {
                setState { it.copy(tempo = tempo) }
                engine.setTempo(tempo)
            }
        }
    }

    fun generatePolyrhythm(a: Int, b: Int, c: Int?) {
        val p = polyrhythm(a, b, c)
        if (s.state.mode != Mode.Advanced) setMode(Mode.Advanced)
        setState { it.copy(advanced = formatPattern(p), loadedPresetId = null) }
        engine.setPattern(formatPattern(p))
    }

    // ---- Tabs, screens and sheets ----

    /** Switching between Metronome and Pattern stops playback (ADR-0023). */
    fun setTab(tab: Tab) {
        val ui = s.ui
        if (tab == ui.tab) {
            if (tab == Tab.Pattern && ui.editor) updateUi { it.copy(editor = false) }
            return
        }
        val mode = when (tab) {
            Tab.Metronome -> Mode.Standard
            Tab.Pattern -> Mode.Advanced
            else -> null
        }
        if (mode != null && mode != s.state.mode) {
            if (playing) stop()
            setMode(mode)
        }
        // Opening Preferences stops playback (ADR-0023).
        if (tab == Tab.Menu && ui.menuTab == MenuTab.Preferences && playing) stop()
        updateUi { it.copy(tab = tab, editor = false, fullScreen = false, sheet = null) }
    }

    fun setMenuTab(t: MenuTab) {
        if (t == MenuTab.Preferences && playing) stop()
        updateUi { it.copy(menuTab = t) }
    }

    private fun setMode(mode: Mode) {
        // The first time advanced mode is opened, its grid starts as a copy of the standard pattern.
        setState { if (mode == Mode.Advanced && it.advanced == null) it.copy(mode = mode, advanced = it.standard) else it.copy(mode = mode) }
        engine.setPattern(formatPattern(pattern()))
    }

    fun openSheet(sheet: Sheet?) = updateUi { it.copy(sheet = sheet) }

    /** The rationale for the notifications permission, at the first Play (UI-SPEC §7, 7.5). It is
     *  recorded as shown the moment it opens, so however it is closed it never comes again; the
     *  permission can be given later from Preferences. It waits for the next Play rather than
     *  take the place of a sheet or a dialog that is open. Returns false if it has to wait. */
    fun showNotificationRationale(): Boolean {
        if (s.prefs.notificationRationaleShown) return true
        if (s.ui.sheet != null || s.ui.dialog != null) return false
        setPrefs { it.copy(notificationRationaleShown = true) }
        openSheet(Sheet.NotificationRationale)
        return true
    }

    fun push(screen: Screen) {
        // Opening a Preferences screen stops playback (ADR-0023); Audio latency starts it again.
        updateUi { it.copy(stack = it.stack + screen, sheet = null) }
    }

    /** ← Back, or the back gesture, on a screen that opened on top. */
    fun back() {
        val ui = s.ui
        when {
            ui.dialog != null -> updateUi { it.copy(dialog = null) }
            ui.sheet != null -> updateUi { it.copy(sheet = null) }
            ui.fullScreen -> updateUi { it.copy(fullScreen = false) }
            ui.stack.isNotEmpty() -> {
                val top = ui.stack.last()
                if (top is Screen.Live) return live.close()
                if (top is Screen.PresetEditor) endDraft()
                updateUi { it.copy(stack = it.stack.dropLast(1)) }
            }
            ui.editor -> updateUi { it.copy(editor = false) }
            ui.collapsed -> updateUi { it.copy(collapsed = false) }
        }
    }

    fun canGoBack(): Boolean {
        val ui = s.ui
        return ui.dialog != null || ui.sheet != null || ui.fullScreen || ui.stack.isNotEmpty() || ui.editor || ui.collapsed
    }

    // ---- Editing a preset (4.3): the editor borrows the main screen's state, so its controls are
    // the main screen's; closing it gives the state back. ----

    class Draft(val saved: CurrentState, val presetId: String?, var original: Preset) {
        /** The name being typed, kept while the rhythm editor or a sheet is over the editor. */
        var name by androidx.compose.runtime.mutableStateOf(original.name)
    }

    var draft: Draft? = null
        private set

    fun beginDraft(p: Preset, isNew: Boolean) {
        if (playing) stop()
        val saved = s.state
        val pattern = formatPattern(tryParse(p.pattern) ?: standardPattern())
        val st = saved.copy(
            mode = p.mode, tempo = p.tempo,
            standard = if (p.mode == Mode.Standard) pattern else formatPattern(standardPattern()),
            advanced = if (p.mode == Mode.Advanced) pattern else null,
            countIn = p.countIn, timer = p.timer, mute = p.mute, speedTrainer = p.speedTrainer,
        )
        draft = Draft(saved, if (isNew) null else p.id, p)
        _s.update { it.copy(state = st) }
        draft!!.original = presetFromState(p.name, p.id)
        pushAll()
    }

    fun draftChanged(name: String, id: String): Boolean = draft?.let { presetFromState(name, id) != it.original } ?: false

    fun setDraftMode(mode: Mode) {
        if (playing) stop()
        setMode(mode)
    }

    fun endDraft() {
        val d = draft ?: return
        if (playing) stop()
        draft = null
        _s.update { it.copy(state = d.saved) }
        pushAll()
    }

    /** Opens the preset editor on a preset, or on a new one. */
    fun editPreset(id: String?, fromSetlist: Boolean = false) {
        val p = id?.let { pid -> s.library.presets.firstOrNull { it.id == pid } } ?: newPreset()
        beginDraft(p, isNew = id == null)
        push(Screen.PresetEditor(id, fromSetlist))
    }

    /** Save in the preset editor: the preset under its name, then the editor closes. */
    fun saveDraft(name: String, onSaved: (Preset) -> Unit = {}) {
        val d = draft ?: return
        val id = d.presetId ?: d.original.id
        val p = presetFromState(name.trim(), id)
        scope.launch {
            setLibrary(repo.savePreset(p))
            onSaved(p)
            endDraft()
            updateUi { ui -> ui.copy(stack = ui.stack.dropLast(1)) }
        }
    }

    // ---- Practice settings ----

    fun setCountIn(c: CountIn) {
        setState { it.copy(countIn = c) }
        if (!isLive) engine.setCountIn(c)
    }

    fun setTimer(t: TimerSpec) {
        setState { it.copy(timer = t) }
        if (!isLive) engine.setTimer(t)
    }

    fun setMute(m: MuteSpec) {
        setState { it.copy(mute = m) }
        if (!isLive) engine.setMute(if (m.enabled) m else null)
    }

    fun setSpeedTrainer(spec: SpeedTrainerSpec) {
        val was = s.state.speedTrainer.enabled
        setState { it.copy(speedTrainer = spec) }
        trainer.specChanged(was)
    }

    fun trainerOn(): Boolean = s.state.speedTrainer.enabled || s.state.mute.enabled

    // ---- Volume & mixer (SN-3 to SN-5) ----

    fun setVolume(v: Int) { setState { it.copy(masterVolume = v) }; pushMix() }
    fun setMuted(muted: Boolean) { setState { it.copy(muted = muted) }; pushMix() }
    fun setFader(f: (Mixer) -> Mixer) { setState { it.copy(mixer = f(it.mixer)) }; pushMix() }

    fun restoreMixer() {
        val before = s.state.mixer
        setState { it.copy(mixer = Mixer()) }
        pushMix()
        snack(str(R.string.mixer_restored), str(R.string.undo)) {
            setState { it.copy(mixer = before) }
            pushMix()
        }
    }

    // ---- Presets (PR-1) ----

    fun presetFromState(name: String, id: String = newId()): Preset {
        val st = s.state
        return Preset(id, name, st.mode, st.tempo, formatPattern(pattern()), st.countIn, st.timer, st.mute, st.speedTrainer)
    }

    /** "96 bpm, 4 beats per bar", as the preset row words it (0.5.3). */
    fun presetSummary(tempo: Long, pattern: String): String {
        val beats = tryParse(pattern)?.size ?: 4
        return "${(tempo.toDouble() / MICRO).roundToInt()} bpm, ${plural(R.plurals.beats_per_bar, beats)}"
    }

    /** The name Save starts with: the loaded preset's, or one made from the tempo and the beats,
     *  with " (2)" when taken (1.11). */
    fun saveName(): Pair<String, Preset?> {
        val loaded = s.library.presets.firstOrNull { it.id == s.state.loadedPresetId }
        if (loaded != null) return loaded.name to loaded
        val made = presetSummary(s.state.tempo, formatPattern(pattern()))
        return freeName(made, s.library.presets.map { it.name }) to null
    }

    fun nameTaken(name: String, exceptId: String?, setlist: Boolean = false): Boolean {
        val names = if (setlist) s.library.setlists.map { it.id to it.name } else s.library.presets.map { it.id to it.name }
        return names.any { it.first != exceptId && sameName(it.second, name) }
    }

    /** Save: keeping the loaded preset's name replaces it, with Undo; another name makes a new one. */
    fun savePreset(name: String) {
        val (_, loaded) = saveName()
        val trimmed = name.trim()
        scope.launch {
            if (loaded != null && sameName(loaded.name, trimmed)) {
                val next = presetFromState(loaded.name, loaded.id)
                setLibrary(repo.savePreset(next))
                snack(str(R.string.preset_replaced, short(loaded.name)), str(R.string.undo)) {
                    scope.launch { setLibrary(repo.savePreset(loaded)) }
                }
                return@launch
            }
            val p = presetFromState(trimmed)
            setLibrary(repo.savePreset(p))
            setState { it.copy(loadedPresetId = p.id) }
            snack(str(R.string.preset_saved, short(p.name)))
        }
    }

    /** A tap on a preset loads it and switches to its tab; while playing it starts at the end of the
     *  bar, with its count-in (ADR-0020). */
    fun loadPreset(id: String) {
        val p = s.library.presets.firstOrNull { it.id == id } ?: return
        val pattern = formatPattern(tryParse(p.pattern) ?: standardPattern())
        val max = maxBpm()
        val tempo = minOf(p.tempo, max * MICRO)
        val wasPlaying = playing && !isLive
        setState {
            val st = it.copy(
                mode = p.mode, tempo = tempo, countIn = p.countIn, timer = p.timer, mute = p.mute,
                speedTrainer = p.speedTrainer, loadedPresetId = p.id,
            )
            if (p.mode == Mode.Advanced) st.copy(advanced = pattern) else st.copy(standard = pattern)
        }
        updateUi { it.copy(tab = if (p.mode == Mode.Advanced) Tab.Pattern else Tab.Metronome, editor = false, sheet = null) }
        if (wasPlaying) engine.startPreset(enginePreset(p.copy(tempo = tempo), true), At.EndOfBar) else pushAll()
        if (p.tempo > max * MICRO) {
            snack(str(R.string.saved_at_playing_at, (p.tempo / MICRO).toString(), max.toString()))
        }
    }

    fun enginePreset(p: Preset, withMute: Boolean): EnginePreset = EnginePreset(
        pattern = formatPattern(tryParse(p.pattern) ?: standardPattern()),
        tempo = p.tempo.coerceIn(TEMPO_MIN, TEMPO_ABSOLUTE_MAX),
        countIn = p.countIn, timer = p.timer,
        mute = if (withMute && p.mute.enabled) p.mute else null,
    )

    /** A preset at its defaults, for New preset (4.3.3). */
    fun newPreset(): Preset {
        val pattern = formatPattern(standardPattern())
        return Preset(newId(), freeName(presetSummary(120 * MICRO, pattern), s.library.presets.map { it.name }), Mode.Standard, 120 * MICRO, pattern)
    }

    // ---- The library ----

    private fun setLibrary(library: Library) {
        _s.update { it.copy(library = library) }
        if (s.state.loadedPresetId != null && library.presets.none { it.id == s.state.loadedPresetId }) {
            setState { it.copy(loadedPresetId = null) }
        }
    }

    /** Copies a preset right under the original, with " (2)" (UI-SPEC §5). */
    fun copyPreset(id: String) {
        val p = s.library.presets.firstOrNull { it.id == id } ?: return
        val copy = p.copy(id = newId(), name = freeName(p.name, s.library.presets.map { it.name }))
        scope.launch { setLibrary(repo.savePreset(copy, p.id)) }
    }

    fun copySetlist(id: String) {
        val l = s.library.setlists.firstOrNull { it.id == id } ?: return
        val copy = l.copy(id = newId(), name = freeName(l.name, s.library.setlists.map { it.name }, "Setlist"))
        scope.launch { setLibrary(repo.saveSetlist(copy, l.id)) }
    }

    /** Deletes presets at once with Undo; if setlists use them, asks first, once (ADR-0033). */
    fun deletePresets(ids: List<String>, confirmed: Boolean = false) {
        val lib = s.library
        val inUse = lib.setlists.filter { l -> l.presetIds.any { it in ids } }
        if (inUse.isNotEmpty() && !confirmed) {
            updateUi { it.copy(dialog = Dialog.DeleteInSetlists(ids, inUse.map { l -> l.name })) }
            return
        }
        updateUi { it.copy(dialog = null) }
        val one = if (ids.size == 1) lib.presets.firstOrNull { it.id == ids[0] }?.name else null
        scope.launch {
            val (library, undo) = repo.deletePresets(ids)
            setLibrary(library)
            snack(if (one != null) str(R.string.name_deleted, short(one)) else plural(R.plurals.n_deleted, ids.size), str(R.string.undo)) {
                scope.launch { setLibrary(repo.restorePresets(undo)) }
            }
        }
    }

    fun deleteSetlists(ids: List<String>) {
        val one = if (ids.size == 1) s.library.setlists.firstOrNull { it.id == ids[0] }?.name else null
        scope.launch {
            val (library, undo) = repo.deleteSetlists(ids)
            setLibrary(library)
            snack(if (one != null) str(R.string.name_deleted, short(one)) else plural(R.plurals.n_deleted, ids.size), str(R.string.undo)) {
                scope.launch { setLibrary(repo.restoreSetlists(undo)) }
            }
        }
    }

    fun saveSetlist(l: Setlist, onSaved: () -> Unit = {}) {
        scope.launch {
            setLibrary(repo.saveSetlist(l))
            onSaved()
        }
    }

    /** Saves a preset made in the setlist editor (Create new preset), without touching the draft. */
    suspend fun savePresetNow(p: Preset) = setLibrary(repo.savePreset(p))

    fun setPause(setlistId: String, seconds: Int) {
        scope.launch {
            setLibrary(repo.setPause(setlistId, seconds))
            if (s.ui.live?.setlistId == setlistId) live.pauseChanged(seconds)
        }
    }

    // ---- Import and export (UI-SPEC §10) ----

    fun exportText(presetIds: Set<String>, setlistIds: Set<String>): String {
        val (presets, setlists) = MetronomyFile.chosen(s.library.presets, s.library.setlists, presetIds, setlistIds)
        val code = try {
            context.packageManager.getPackageInfo(context.packageName, 0).longVersionCode.toInt()
        } catch (_: Exception) { 1 }
        return MetronomyFile.export(presets, setlists, code)
    }

    /** An import, from the Import row or a file opened with the app: it opens Menu > General, where
     *  every state of it shows. */
    fun importFile(name: String, bytes: ByteArray?) {
        updateUi { it.copy(tab = Tab.Menu, menuTab = MenuTab.General, stack = emptyList(), sheet = null, importError = null) }
        if (playing) stop()
        if (bytes == null) {
            updateUi { it.copy(importError = ImportError(name, str(R.string.import_too_big))) }
            return
        }
        val staged = MetronomyFile.stage(bytes)
        if (staged !is MetronomyFile.Staged) {
            updateUi { it.copy(importError = ImportError(name, importReason(staged as MetronomyFile.Error))) }
            return
        }
        val check = MetronomyFile.check(staged, s.library.presets, s.library.setlists)
        if (check.duplicatePresets + check.duplicateSetlists > 0) {
            updateUi { it.copy(dialog = Dialog.ImportDuplicates(name, bytes, check.duplicatePresets, check.duplicateSetlists)) }
        } else runImport(bytes, merge = false)
    }

    /** An import from a file chosen in the picker, or opened with the app (DP-2). */
    fun importUri(uri: android.net.Uri) {
        scope.launch {
            val name = sounds.displayName(uri)
            val bytes = kotlinx.coroutines.withContext(Dispatchers.IO) { readCapped(uri) }
            importFile(name, bytes)
        }
    }

    /** The file's bytes, capped before parsing; null when it is over the cap (DP-3). */
    private fun readCapped(uri: android.net.Uri): ByteArray? = try {
        context.contentResolver.openInputStream(uri)?.use { input ->
            val out = java.io.ByteArrayOutputStream()
            val buf = ByteArray(64 * 1024)
            var total = 0
            while (true) {
                val n = input.read(buf)
                if (n < 0) break
                total += n
                if (total > MetronomyFile.MAX_FILE_BYTES) return null
                out.write(buf, 0, n)
            }
            out.toByteArray()
        } ?: ByteArray(0)
    } catch (_: Exception) {
        ByteArray(0)
    }

    private fun importReason(e: MetronomyFile.Error) = str(
        when (e) {
            MetronomyFile.Error.NotMetronomy -> R.string.import_not_metronomy
            MetronomyFile.Error.TooBig -> R.string.import_too_big
            MetronomyFile.Error.Reference -> R.string.import_reference
            MetronomyFile.Error.Limit -> R.string.import_limit
        },
    )

    fun runImport(bytes: ByteArray, merge: Boolean) {
        val staged = MetronomyFile.stage(bytes) as? MetronomyFile.Staged ?: return
        val plan = MetronomyFile.plan(staged, s.library.presets, s.library.setlists, merge)
        val shown = scope.launch {
            delay(300)
            updateUi { it.copy(dialog = Dialog.Importing) }
        }
        scope.launch {
            setLibrary(repo.writeImport(plan.presets, plan.setlists))
            shown.cancel()
            val r = plan.result
            updateUi { it.copy(dialog = Dialog.ImportResult(r.presets, r.setlists, r.adjusted, r.renamed, r.newer)) }
        }
    }

    // ---- Feedback ----

    /** A name the user wrote, cut with … where it would not fit the snackbar (UI-SPEC §2.2). */
    fun short(name: String): String = if (name.length <= 28) name else name.take(27) + "…"

    fun snack(message: String, action: String? = null, onAction: (() -> Unit)? = null) {
        snackJob?.cancel()
        val snack = Snack(++snackId, message, action = action, onAction = onAction)
        updateUi { it.copy(snack = snack) }
        snackJob = scope.launch {
            delay(if (action != null) 6000 else 4000)
            if (s.ui.snack?.id == snack.id) updateUi { it.copy(snack = null) }
        }
    }

    fun dismissSnack() = updateUi { it.copy(snack = null) }

    fun announce(text: String) {
        announcer?.invoke(text)
    }

    // ---- The notification (UI-SPEC §7, ADR-0064) ----

    fun notificationChanged() {
        if (s.transport != Transport.Idle) PlaybackService.update(context)
    }

    override fun buildNotification(context: Context): Notification = Notifications.build(context, this)

    override fun onNotificationAction(action: String) {
        scope.launch {
            when (action) {
                Notifications.MINUS -> if (isLive) live.previous() else nudge(-5)
                Notifications.PLUS -> if (isLive) live.next() else nudge(5)
                Notifications.PAUSE -> pauseResume()
                Notifications.STOP -> stop()
            }
        }
    }

    override fun onTaskRemoved() {
        // A metronome still clicking after the app is swept away is the worst possible bug.
        scope.launch {
            if (isLive) live.stop() else if (playing) stop()
            engine.shutdown()
        }
    }

    fun completeOnboarding() {
        setPrefs { it.copy(onboardingCompleted = true) }
        updateUi { it.copy(onboarding = null) }
    }

    fun clearAudioError() = _s.update { it.copy(audioError = false) }
}
