package uk.coko.forge.metronomy.ui.sheets

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import uk.coko.forge.metronomy.R
import uk.coko.forge.metronomy.app.AppController
import uk.coko.forge.metronomy.ui.C
import uk.coko.forge.metronomy.ui.FilledButton
import uk.coko.forge.metronomy.ui.Icons
import uk.coko.forge.metronomy.ui.Sheet
import uk.coko.forge.metronomy.ui.TextButton
import uk.coko.forge.metronomy.ui.rubik

/**
 * 7.5 The rationale for the notifications permission: the sheet that shows once at the first Play,
 * before the system's dialog asks (UI-SPEC §7, PREFERENCES *Notification controls*). It shows the
 * notification the permission is for, and offers Continue, which asks for it, or Not now, which
 * leaves the metronome playing as it is.
 *
 * It is recorded as shown when it opens (AppController.showNotificationRationale), so however it is
 * closed it never comes back; the permission can be given later from the Notification controls row
 * in Preferences.
 */
@Composable
fun NotificationRationaleSheet(app: AppController) {
    val close = { app.openSheet(null) }
    Sheet(stringResource(R.string.playback_controls), close) {
        Column(Modifier.padding(horizontal = 20.dp)) {
            Text(
                stringResource(R.string.notification_rationale), style = rubik(16, color = C.text3).copy(lineHeight = 23.sp),
                modifier = Modifier.padding(top = 4.dp),
            )
            NotificationPreview()
            Text(
                stringResource(R.string.notification_rationale_note), style = rubik(14, color = C.text2),
                modifier = Modifier.padding(bottom = 20.dp),
            )
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                TextButton(stringResource(R.string.not_now), close)
                Spacer(Modifier.weight(1f))
                FilledButton(stringResource(R.string.continue_action), {
                    app.openSheet(null)
                    app.askNotificationPermission?.invoke()
                })
            }
        }
    }
}

/** The notification as it will look (7.1): the tempo, the beats per bar and the tab, and the keys. */
@Composable
private fun NotificationPreview() {
    Column(
        Modifier.fillMaxWidth().padding(vertical = 16.dp).clip(RoundedCornerShape(16.dp)).background(C.surface).padding(16.dp),
    ) {
        Text(stringResource(R.string.tempo_bpm, 120), style = rubik(20, FontWeight.Medium))
        Text(
            pluralStringResource(R.plurals.beats_per_bar, 4, 4) + " · " + stringResource(R.string.tab_metronome),
            style = rubik(15, color = C.text2), modifier = Modifier.padding(top = 4.dp),
        )
        Row(
            Modifier.fillMaxWidth().padding(top = 16.dp), verticalAlignment = Alignment.CenterVertically,
        ) {
            PreviewKey(Modifier.size(40.dp)) { Text("−5", style = rubik(17, FontWeight.Medium)) }
            Spacer(Modifier.width(8.dp))
            PreviewKey(Modifier.size(40.dp)) { Icon(Icons.pause, stringResource(R.string.pause), Modifier.size(18.dp), tint = C.text) }
            Spacer(Modifier.width(8.dp))
            PreviewKey(Modifier.size(40.dp)) { Text("+5", style = rubik(17, FontWeight.Medium)) }
            Spacer(Modifier.width(12.dp))
            Box(
                Modifier.weight(1f).height(40.dp).clip(RoundedCornerShape(20.dp)).border(1.dp, C.outline, RoundedCornerShape(20.dp)),
                contentAlignment = Alignment.Center,
            ) { Text(stringResource(R.string.stop), style = rubik(15)) }
        }
    }
}

/** A round key of the notification, as Android draws it. */
@Composable
private fun PreviewKey(modifier: Modifier, key: @Composable () -> Unit) {
    Box(
        modifier.clip(CircleShape).background(C.surface2), contentAlignment = Alignment.Center,
    ) { key() }
}
