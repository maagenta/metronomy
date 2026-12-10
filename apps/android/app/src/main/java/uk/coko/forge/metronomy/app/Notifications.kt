package uk.coko.forge.metronomy.app

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import androidx.core.app.NotificationCompat
import uk.coko.forge.metronomy.MainActivity
import uk.coko.forge.metronomy.R
import uk.coko.forge.metronomy.audio.PlaybackService
import uk.coko.forge.metronomy.model.MICRO
import uk.coko.forge.metronomy.model.Mode
import uk.coko.forge.metronomy.model.tryParse
import kotlin.math.roundToInt

/**
 * The notification while the metronome counts in, plays or is paused (UI-SPEC §7, ADR-0064): a
 * normal one, not a media one, so a music app keeps its own player above it.
 *
 *     120 BPM
 *     4 beats per bar · Metronome
 *     [ −5 ]  [ ⏸ ]  [ +5 ]  [ Stop ]
 *
 * In live mode the title is the item, the text the setlist, the position and the tempo, and the
 * buttons Previous · Pause · Next · Stop. Paused shows Play and says Paused.
 */
object Notifications {
    const val MINUS = "minus"
    const val PAUSE = "pause"
    const val PLUS = "plus"
    const val STOP = "stop"

    fun createChannel(context: Context) {
        val nm = context.getSystemService(NotificationManager::class.java)
        val channel = NotificationChannel(
            PlaybackService.CHANNEL_ID, context.getString(R.string.notification_channel), NotificationManager.IMPORTANCE_LOW,
        ).apply {
            setShowBadge(false)
            lockscreenVisibility = Notification.VISIBILITY_PUBLIC
        }
        nm.createNotificationChannel(channel)
    }

    fun build(context: Context, app: AppController): Notification {
        val s = app.s
        val paused = s.transport == Transport.Paused
        val live = s.ui.live
        val showBpm = s.prefs.showBpmInNotification
        val title: String
        val text: String
        if (live != null) {
            val items = app.live.presets()
            val item = items.getOrNull(live.index)
            val setlist = app.live.setlist()?.name.orEmpty()
            title = item?.name ?: setlist
            val bpm = item?.let { (it.tempo.toDouble() / MICRO * s.state.tempoPercent / 100).roundToInt() } ?: 0
            text = if (paused) context.getString(R.string.paused)
            else context.getString(R.string.notification_live, setlist, (live.index + 1).toString(), items.size.toString(), bpm.toString())
        } else {
            title = if (showBpm) context.getString(R.string.tempo_bpm, app.shownBpm()) else context.getString(R.string.notification_playing)
            val beats = tryParse(if (s.state.mode == Mode.Advanced) s.state.advanced else s.state.standard)?.size ?: 4
            val tab = context.getString(if (s.state.mode == Mode.Advanced) R.string.tab_pattern else R.string.tab_metronome)
            text = if (paused) context.getString(R.string.paused)
            else context.resources.getQuantityString(R.plurals.beats_per_bar, beats, beats) + " · " + tab
        }
        val open = PendingIntent.getActivity(
            context, 0, Intent(context, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
        )
        val minus = if (live != null) context.getString(R.string.previous_item) else "−5"
        val plus = if (live != null) context.getString(R.string.next_item) else "+5"
        val pauseText = context.getString(if (paused) R.string.play else R.string.pause)
        // What the app draws inside the frame Android draws: collapsed, the tempo and −5 · Pause · +5
        // (7.1.2); expanded, the text and the four buttons (7.1). Its text keeps the app's sizes.
        val night = context.resources.configuration.uiMode and android.content.res.Configuration.UI_MODE_NIGHT_MASK ==
            android.content.res.Configuration.UI_MODE_NIGHT_YES
        val tint = if (night) 0xFFE6E6E6.toInt() else 0xFF303030.toInt()
        fun views(layout: Int) = android.widget.RemoteViews(context.packageName, layout).apply {
            setTextViewText(R.id.title, title)
            setTextViewText(R.id.minus, if (live != null) "⏮" else "−5")
            setContentDescription(R.id.minus, minus)
            setTextViewText(R.id.plus, if (live != null) "⏭" else "+5")
            setContentDescription(R.id.plus, plus)
            setImageViewResource(R.id.pause, if (paused) R.drawable.notif_play else R.drawable.notif_pause)
            setInt(R.id.pause, "setColorFilter", tint)
            setContentDescription(R.id.pause, pauseText)
            setOnClickPendingIntent(R.id.minus, PlaybackService.action(context, MINUS, 1))
            setOnClickPendingIntent(R.id.pause, PlaybackService.action(context, PAUSE, 2))
            setOnClickPendingIntent(R.id.plus, PlaybackService.action(context, PLUS, 3))
        }
        val small = views(R.layout.notification_small)
        val big = views(R.layout.notification_big).apply {
            setTextViewText(R.id.text, text)
            setTextViewText(R.id.stop, context.getString(R.string.stop))
            setOnClickPendingIntent(R.id.stop, PlaybackService.action(context, STOP, 4))
        }
        return NotificationCompat.Builder(context, PlaybackService.CHANNEL_ID)
            .setStyle(NotificationCompat.DecoratedCustomViewStyle())
            .setCustomContentView(small)
            .setCustomBigContentView(big)
            .setSmallIcon(R.drawable.ic_notification)
            .setColor(0xFF282725.toInt())
            .setContentTitle(title)
            .setContentText(text)
            .setContentIntent(open)
            .setDeleteIntent(PlaybackService.deleteIntent(context))
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setSilent(true)
            .setShowWhen(false)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setCategory(NotificationCompat.CATEGORY_SERVICE)
            .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
            .build()
    }
}
