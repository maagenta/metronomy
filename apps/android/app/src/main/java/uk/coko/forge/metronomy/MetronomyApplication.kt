package uk.coko.forge.metronomy

import android.app.Application
import uk.coko.forge.metronomy.app.AppController
import uk.coko.forge.metronomy.app.Notifications
import uk.coko.forge.metronomy.input.Midi

/** The process: one controller, so a run outlives the activity while the service holds it (BG-1). */
class MetronomyApplication : Application() {
    lateinit var app: AppController
        private set

    override fun onCreate() {
        super.onCreate()
        Notifications.createChannel(this)
        app = AppController(this)
        app.boot()
        Midi.start(app)
    }
}
