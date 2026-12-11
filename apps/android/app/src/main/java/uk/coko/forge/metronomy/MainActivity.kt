package uk.coko.forge.metronomy

import android.Manifest
import android.content.Intent
import android.content.pm.ActivityInfo
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.view.KeyEvent
import android.view.WindowManager
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.ContextCompat
import androidx.lifecycle.lifecycleScope
import kotlinx.coroutines.flow.collectLatest
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.launch
import uk.coko.forge.metronomy.app.AppController
import uk.coko.forge.metronomy.app.Transport
import uk.coko.forge.metronomy.input.Keys
import uk.coko.forge.metronomy.ui.AppRoot

class MainActivity : ComponentActivity() {
    private val app: AppController get() = (application as MetronomyApplication).app
    private val askNotifications = registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        if (granted) app.notificationChanged()
    }
    private var asked = false

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        // Phones are portrait only; from a smallest width of 600 dp the app turns freely (ADR-0036).
        requestedOrientation = if (resources.configuration.smallestScreenWidthDp < 600) {
            ActivityInfo.SCREEN_ORIENTATION_PORTRAIT
        } else ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED
        enableEdgeToEdge(SystemBarStyle.dark(0xFF282725.toInt()), SystemBarStyle.dark(0xFF232221.toInt()))
        app.announcer = { text -> window.decorView.announceForAccessibility(text) }
        app.askNotificationPermission = { askNotifications.launch(Manifest.permission.POST_NOTIFICATIONS) }
        setContent { AppRoot(app) }
        watchTransport()
        handle(intent)
    }

    /** The notifications permission may have been given in the system's settings, from the
     *  Notification controls row: the notification then shows at once, not at the next change. */
    override fun onResume() {
        super.onResume()
        app.notificationChanged()
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        handle(intent)
    }

    /** Keep screen awake (BG-4), and the notifications permission at the first Play (UI-SPEC §7). */
    private fun watchTransport() {
        lifecycleScope.launch {
            app.state.map { it.transport to it.prefs.keepScreenAwake }.distinctUntilChanged().collectLatest { (t, awake) ->
                if (awake && t != Transport.Idle) window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
                else window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
                if (t == Transport.Playing && !asked && Build.VERSION.SDK_INT >= 33 &&
                    ContextCompat.checkSelfPermission(this@MainActivity, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
                ) {
                    // The rationale comes first (7.5): the sheet shows what the permission is for,
                    // and Continue asks the system for it. Once shown, it never comes again; the
                    // permission can be given later from the Notification controls row. With a
                    // sheet or a dialog open it waits for the next Play.
                    asked = app.showNotificationRationale()
                }
            }
        }
    }

    /** A .metronomy file opened with the app: it opens Menu › General, where the import shows (DP-2). */
    private fun handle(intent: Intent?) {
        val uri = intent?.data ?: return
        if (intent.action != Intent.ACTION_VIEW) return
        intent.data = null
        app.importUri(uri)
    }

    override fun dispatchKeyEvent(event: KeyEvent): Boolean {
        if (Keys.handle(app, event)) return true
        return super.dispatchKeyEvent(event)
    }
}
