package uk.coko.forge.metronomy.audio

import android.app.Notification
import android.app.PendingIntent
import android.app.Service
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder
import android.util.Log
import androidx.core.app.NotificationManagerCompat
import androidx.core.app.ServiceCompat
import androidx.core.content.ContextCompat

/**
 * The foreground service that keeps the metronome playing with the app out of sight (BG-1,
 * ADR-0008). It holds the process while the metronome counts in, plays or is paused, with a normal
 * notification, not a media one (ADR-0064); at Stop it leaves the foreground and the notification
 * goes. What the notification says and what its buttons do are the app's: [host].
 */
class PlaybackService : Service() {
    /** The app: it draws the notification and acts on its buttons. */
    interface Host {
        fun buildNotification(context: Context): Notification
        fun onNotificationAction(action: String)
        /** The app was swept away from the recent apps: the stream must stop (ENGINE §10). */
        fun onTaskRemoved()
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val notification = host?.buildNotification(this)
        if (notification == null) {
            stopSelf()
            return START_NOT_STICKY
        }
        try {
            ServiceCompat.startForeground(
                this, NOTIFICATION_ID, notification,
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK else 0,
            )
            running = true
        } catch (e: Exception) {
            // Not allowed now (started from the background): the metronome plays the same, while
            // the app is on screen.
            Log.w("metronomy-service", "startForeground", e)
            stopSelf()
        }
        return START_NOT_STICKY
    }

    override fun onTaskRemoved(rootIntent: Intent?) {
        host?.onTaskRemoved()
        stopSelf()
    }

    override fun onDestroy() {
        running = false
        super.onDestroy()
    }

    companion object {
        const val NOTIFICATION_ID = 1
        const val CHANNEL_ID = "playback"
        private const val ACTION_PREFIX = "uk.coko.forge.metronomy.notification."

        @Volatile var host: Host? = null

        @Volatile private var running = false

        /** Swiped away while it plays: it stays away until the next Play (UI-SPEC §7). */
        @Volatile var dismissed = false

        fun start(context: Context) {
            dismissed = false
            try {
                ContextCompat.startForegroundService(context, Intent(context, PlaybackService::class.java))
            } catch (e: Exception) {
                Log.w("metronomy-service", "start", e)
            }
        }

        /** The notification again, with what the app shows now. */
        fun update(context: Context) {
            if (!running || dismissed) return
            val n = host?.buildNotification(context) ?: return
            try {
                NotificationManagerCompat.from(context).notify(NOTIFICATION_ID, n)
            } catch (_: SecurityException) {
                // No permission to post notifications (Android 13 and later): it plays the same.
            }
        }

        fun stop(context: Context) {
            context.stopService(Intent(context, PlaybackService::class.java))
            NotificationManagerCompat.from(context).cancel(NOTIFICATION_ID)
        }

        /** A button of the notification: the broadcast [ActionReceiver] gives to the host. */
        fun action(context: Context, action: String, code: Int): PendingIntent = PendingIntent.getBroadcast(
            context, code,
            Intent(context, ActionReceiver::class.java).setAction(ACTION_PREFIX + action),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
        )

        /** Sent when the notification is swiped away. */
        fun deleteIntent(context: Context): PendingIntent = action(context, DISMISSED, 99)

        const val DISMISSED = "dismissed"

        internal fun onAction(action: String) {
            val name = action.removePrefix(ACTION_PREFIX)
            if (name == DISMISSED) {
                dismissed = true
                return
            }
            host?.onNotificationAction(name)
        }
    }
}

/** The notification's buttons, handed to the app (PlaybackService.Host). */
class ActionReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        intent.action?.let(PlaybackService::onAction)
    }
}
