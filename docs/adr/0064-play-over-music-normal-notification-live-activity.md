# ADR-0064 — The metronome plays over music: a normal notification on Android, a Live Activity on iOS, the web's Media Session as it is

- **Status:** Accepted; not implemented (the views draw it). The iPhone and Android tests of item 9
  confirm what Apple's and Android's documentation say; a point of items 3 and 7 each open in
  [ADR-0065](0065-open-headphone-buttons-on-screen-and-calls-in-calling-apps.md) until the first
  version is tested
- **Date:** 2026-12-07
- **Platform:** Common, Android, iOS
- **Amends:** [ADR-0008](0008-foreground-service-playback.md): no `MediaSession`, a normal
  notification (items 1 and 5), and Stop takes the service out of the foreground (item 2);
  [ADR-0041](0041-ios-app-swiftui-all-native.md) items 4 and 5: the session mixes by default, and
  a Live Activity in place of Now Playing and the remote commands;
  [ADR-0049](0049-background-playback-on-ios-and-the-web.md) item 2: BG-2, BG-5 and BG-7 on iOS,
  and item 4's iPhone test; a consequence of
  [ADR-0020](0020-live-mode-switches-presets-in-one-run.md) (stopped but loaded) and one of
  [ADR-0051](0051-text-keeps-its-own-sizes.md) (what the system draws)
- **Builds on:** ADR-0049 item 3 (the web, unchanged); the App icon section of
  `design/logo/index.html` (the logo alone where the app draws it, on Ink `#282725` where the
  system adds a shape)

## Context

The metronome is meant to play over music: a recording in a music app or a backing track, with
the tempo changed from the lock screen while the music goes on. Two decisions stood in the way.

- **Android.** ADR-0008 gave the foreground service a `MediaSession`, so its notification is a
  media one. From Android 13 a media notification is drawn as a player in the shade's media
  controls, in the system's colours: with music playing there are two players, one behind the
  other. The headphones' play and pause go to the session that played last, which can stop the
  metronome in place of the music. Whether the music stops at all is audio focus (`BG-5`), not
  the session.
- **iOS.** ADR-0049 put the tempo and its buttons in Now Playing. iOS gives Now Playing and the
  remote commands only to an app whose audio session does not mix with others' sound. With
  *Ignore audio focus* on (`mixWithOthers`), the one way to sound over the music, Metronomy
  would show no tempo and no buttons on the lock screen.
- **The web.** A computer mixes a tab's sound with other apps' sound, and the Media Session's
  controls have the browser's buttons only: ⏮ ⏸ ⏭. Two ways to have buttons of our own were
  weighed on 2026-12-07 and turned down (Alternatives).

## Decision

1. **Android: a normal notification, not a media one.** The foreground service of type
   `mediaPlayback` stays as ADR-0008 items 1 to 4 have it, with no `MediaSession`. The
   notification is ongoing and the app draws its content in the system's frame
   (`DecoratedCustomViewStyle`), as a normal notification has room for three buttons and it needs
   four:
   - expanded: the tempo as its title, "120 BPM", "4 beats per bar · Metronome", and
     −5 · Pause · +5 and Stop; in live mode the item, "With the band · 2 / 5 · 74 BPM", and
     Previous · Pause · Next · Stop (views 7.1, 7.1.1);
   - collapsed: the tempo, the mode and −5 · Pause · +5 (7.1.2);
   - its small icon the logo's silhouette, its colour Ink `#282725`; public on the lock screen,
     so its buttons work there without unlocking (`BG-2`);
   - swiped away, which Android 14 and later allow while it plays: the metronome plays on with
     nothing there, and the app does not post it again until the next Play, so it does not come
     back with each change of tempo, as on iOS (item 4).
2. **Android 13 and later need the notifications permission for it**, which a media notification
   did not. It is asked at the first Play (7.5). Refused, the metronome plays the same, with no
   notification.
3. **Android's media buttons (`BG-7`) work only while Metronomy is on screen.** With no
   `MediaSession`, the headphones' and Bluetooth buttons belong to the music while Metronomy is in
   the background. On screen, the app takes play and pause, next and previous from the key events,
   as it takes a pedal's keys (`EX-1`), while *Media buttons* is on. *Whether Bluetooth
   headphones reach it there with no `MediaSession` is open until the first version is tested
   ([ADR-0065](0065-open-headphone-buttons-on-screen-and-calls-in-calling-apps.md)).*
4. **iOS: a Live Activity, not Now Playing.** On the lock screen and at the top of the
   notification centre, a card the app draws (ActivityKit), with the logo alone, the title, the
   text and the buttons of item 1 (7.7, 7.7.1); in the Dynamic Island, the logo and the tempo, and
   the card's buttons when touched and held (7.7.2). The buttons are App Intents of the kind
   `LiveActivityIntent`, which iOS runs in the app's process, where the sound is, and not in the
   widget extension (iOS 17, ADR-0041 item 11). It starts with Play and ends with Stop, and the
   app updates it as the tempo changes, while *BPM in notification* is on. No
   `MPNowPlayingInfoCenter` and no remote commands: the music keeps Now Playing, and the
   headphones' buttons are the music's (`BG-7` does not apply; the row stays hidden).
   - It shows by itself, small, in the Dynamic Island while another app is in front, and opens
     only when touched and held: the app updates it with no alert, so a change of tempo only
     changes the number.
   - iOS ends a Live Activity after 8 hours; the next Play starts another. Cleared from the lock
     screen, the metronome plays on with nothing there, and the next Play shows it again.
   - The person can turn off the app's Live Activities in Settings: the metronome then plays the
     same, with nothing on the lock screen, as on Android with the permission refused.
   - The app gains a widget extension, which draws the Live Activity, and
     `NSSupportsLiveActivities` in its Info.plist.
5. **The web does not change** (ADR-0049 item 3): the Media Session, its title and text as in
   item 1, ⏮ and ⏭ as −5 and +5, or the previous and next item in live mode, and as its artwork
   the logo on an Ink square (7.8).
6. **The same words on the three:** the title, the text and the buttons are those of item 1,
   *BPM in notification* off gives the fixed "Metronome" and "Playing" on all three, and Pause is
   shown as Play while paused.
7. **_Ignore audio focus_ is on by default** (`BG-5`), on Android and iOS: Play does not stop
   the music. A call still pauses the metronome: iOS lets no app sound over a call, and Android's
   app hears of a call from the audio mode (`AudioManager`, Android 12 and later) or the call
   state (`TelephonyManager`, before), with no permission. *Whether a call in a calling app pauses
   it on Android 8 to 11, where the call state knows only phone calls, is open until the first
   version is tested (ADR-0065).* Off, as before: Play stops the music
   and another app's sound pauses the metronome.
8. **Stop ends the notification and the Live Activity; Pause keeps them.** At Stop, Android's
   service leaves the foreground and its notification goes, as the views have it (7.1); while
   paused it stays foreground. ADR-0008 item 2 kept it foreground while stopped so it was not
   reaped between a setlist's items, but since ADR-0020 a setlist is one run that never passes
   through Stop. The next Play, on the app's screen, starts both again. The rest of ADR-0008
   stays: the sound stops when the task is removed.
9. **Tested on devices before each app's code is called done:**
   - Android, API 26 and current: with a music app playing, the notification under the music's
     player, its buttons from the lock screen, the headphones playing and pausing the music; the
     permission refused; whether Android 14 lets the notification be swiped away while it plays
     and, swiped away, that it stays away until the next Play; Stop taking it away; a phone call
     pausing the metronome with *Ignore audio focus* on; the headphones with Metronomy on screen
     and a call in a calling app, as ADR-0065 says;
   - an iPhone: that Now Playing is not given while the session mixes (the Context); the Live
     Activity's buttons from the lock screen and the Dynamic Island while the music plays, its
     updates as the tempo changes, and after the 8 hours.
10. **The text inside keeps the app's sizes**
    ([ADR-0051](0051-text-keeps-its-own-sizes.md)): the app draws what is inside the notification
    and the Live Activity, whose room is fixed, so a larger system text size would cut it.
    Android's frame (the app's name, the time) is the system's and keeps the system's size.

## Consequences

- The music keeps its player, its lock screen controls and its headphone buttons on all three.
- Two points stay open until the first Android version is tested on devices: Bluetooth
  headphones with Metronomy on screen, and calls in a calling app on Android 8 to 11 (ADR-0065).
- After Stop nothing of Metronomy stays on the lock screen: Pause is for going on from there,
  Stop for ending.
- Each native app has a case with nothing on the lock screen: the permission refused on Android,
  Live Activities turned off on iOS. The metronome plays the same, and the app's own screen
  changes the tempo.
- Android's notification is the app's layout in the system's frame, so the app draws it within
  the sizes Android gives a custom notification, collapsed and expanded.
- iOS has a second target, the widget extension, and its strings come from the same `en.json`
  ([ADR-0050](0050-one-source-of-strings-for-the-three-apps.md)).
- The views: 7.1 redrawn as a normal notification; new 7.1.1 (with music), 7.1.2 (collapsed),
  7.7 (Live Activity), 7.7.1 (with music), 7.7.2 (Dynamic Island) and the web's 7.8 (media
  controls); the mobile Preferences views show *Ignore audio focus* on, and the web's show the rows
  ADR-0049 keeps there, *BPM in notification* among them, which they had not yet followed.
- Documents changed with this ADR: REQUIREMENTS §10 (`BG-2`, `BG-5`, `BG-6`, `BG-7` and the iOS
  and web table), PREFERENCES (*Ignore audio focus*, *BPM in notification*, *Media buttons*),
  DATA-FORMAT §3, ENGINE §10, UI-SPEC §7, TESTING §6 and §7, views.md (§7, its tree and §15),
  the App icon section of `design/logo/index.html`, ADR-0008, ADR-0020, ADR-0041, ADR-0049, ADR-0051,
  `apps/ios/README.md` and the ADR index.

## Alternatives considered

| Option | Rejected because |
|---|---|
| Keep Android's media notification | A second player beside the music's; the headphones' pause can stop the metronome in place of the music; the system's colours |
| A normal Android notification with Android's own buttons | Three at most: no room for Stop, nor for Previous · Pause · Next · Stop in live mode |
| Now Playing on iOS | Not given to an app that mixes with others: nothing on the lock screen while the music plays |
| A normal iOS notification | It does not stay, cannot follow the tempo, and its buttons hide behind a long press |
| A floating window on the web (Document Picture-in-Picture) | Chrome and Edge on computers only, opened by a click; the owner kept the Media Session alone |
| A browser notification with buttons | Two buttons at most in Chrome, none in Safari, and it goes away in seconds |
| *Ignore audio focus* off by default | Play would stop the music the metronome is meant to play over |
| The notification and the Live Activity staying after Stop, with Play | Pause already keeps them; Android's service would stay foreground for nothing, and on iOS a Live Activity's Play would have to start the sound with the app in the background |
| The notification posted again with the next change after it is swiped away | It would come back with each change of tempo, after the person took it away |
| The system's text size inside the notification and the Live Activity | Their room is fixed: a larger text would be cut |
