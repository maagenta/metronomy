# ADR-0049 — Background playback on iOS and the web: what BG-1 to BG-8 mean for each app

- **Status:** Accepted; not implemented. How the web keeps playing hidden on tablets (BG-1) and BG-3
  on iOS wait for the device tests of item 4. iOS's BG-2, BG-5 and BG-7 and item 4's iPhone test
  amended by [ADR-0064](0064-play-over-music-normal-notification-live-activity.md): a Live Activity in place of Now Playing,
  and the session mixing by default
- **Date:** 2026-11-29
- **Platform:** Common, iOS, Web
- **Completes:** [ADR-0041](0041-ios-app-swiftui-all-native.md) items 4 and 5 (the audio session,
  the lock screen); [ADR-0040](0040-web-app-lit-typescript-tickwave-in-audioworklet.md) item 8
  (playing in the background); [ADR-0042](0042-tablets-use-the-web-app-native-apps-for-phones.md)
  item 3 (the screen kept on).
- **Builds on:** [ADR-0008](0008-foreground-service-playback.md) (Android's foreground service and
  notification), [ADR-0039](0039-android-ios-and-web-on-one-engine.md) (one product on three
  platforms).

## Context

REQUIREMENTS §10, BG-1 to BG-8, was written for Android: a foreground service, a notification,
audio focus, manufacturers that stop background apps. ADR-0041 gave iOS its audio session and its
lock screen controls for Play and Pause; ADR-0040 gave the web Play and Pause through the Media
Session API; ADR-0042 keeps a tablet's or a computer's screen on while the metronome plays. The
rest was not said for either.

BG-1 exists so that music can be read in another app while the metronome plays. Tablets use the
web app (ADR-0042), so the web has to keep playing with the page hidden, as the native apps do.
A computer's browser keeps a hidden tab's sound. A tablet's browser, Safari on the iPad above all,
may suspend the Web Audio of a page that is hidden or whose screen locks, while it keeps playing
an `<audio>` element, as it does for a music site. Nothing has been measured yet.

Two things work differently from Android. On iOS, an app is told that it went to the background,
which happens both at a lock and when another app comes in front; only with a passcode does it
also hear that protected data is about to become unavailable, at a lock. And on iOS and the web,
the lock screen's controls and the headphones' buttons are the same commands (the remote commands
on iOS, the Media Session's action handlers on the web): an app cannot answer one and not the
other.

## Decision

1. **Android does not change** (ADR-0008, REQUIREMENTS §10, PREFERENCES).

2. **iOS:**

   | | What it does |
   |---|---|
   | BG-1 | The `audio` background mode keeps it playing with another app in front or the screen locked (ADR-0041 item 4). |
   | BG-2 | ~~Now Playing (`MPNowPlayingInfoCenter`) shows the tempo as its title, `120 BPM`, and the pattern under it, as Android's notification does, while *BPM in notification* is on. The remote commands are Play, Pause, Stop, and next and previous track, which act as the notification's skip buttons: the next or previous item in live mode, ±5 BPM elsewhere.~~ *Amended by ADR-0064:* a Live Activity on the lock screen and in the Dynamic Island, with the title, the text and the buttons of Android's notification, as App Intents; no Now Playing and no remote commands, which iOS gives only to an app that does not mix. |
   | BG-3 | *Stop on screen lock* stays only if the lock can be told apart from another app coming in front; the test of item 4 says. If it cannot, the row is hidden and a lock does not stop the metronome: the lock screen's Pause does. |
   | BG-4 | *Keep screen awake*, as on Android, with `isIdleTimerDisabled` while Metronomy is visible and the metronome counts in, plays or is paused. |
   | BG-5 | *Ignore audio focus* is the session's `mixWithOthers`. On, Metronomy plays alongside other apps' sound and does not stop it. Off, starting the metronome stops other sound, and another app's sound pauses the metronome. *On is the default since ADR-0064.* A call always pauses it: iOS lets no app sound over a call. The row's help text says that, in place of Android's caveat about manufacturers. |
   | BG-6 | Does not apply: iOS keeps an app whose audio session plays. If iOS ends the app, the sound ends with it. |
   | BG-7 | ~~Headphone and Bluetooth buttons always work, through the remote commands of BG-2.~~ *Amended by ADR-0064:* does not apply: with no remote commands the headphones' and Bluetooth buttons are the music's. The *Media buttons* row is hidden. |
   | BG-8 | Does not apply: the iPhone has no split screen, and the iPad uses the web app (ADR-0042). |

3. **The web**, on tablets and computers:

   | | What it does |
   |---|---|
   | BG-1 | **It keeps playing with the page hidden**: in a hidden tab, in a minimised window, with another app in front and with the screen locked, as the native apps do. Computers' browsers keep a hidden page's Web Audio. Where a browser suspends it, expected on the iPad, the page sends its sound through an `<audio>` element while it is hidden, which browsers keep playing; the tests of item 4 say which browsers need it, and how its added delay and the change from one path to the other are heard. Only on a tablet where neither keeps the sound, the first Play shows once a snackbar: *To read music in another app, use split screen: the browser stops the sound when Metronomy is hidden.* It is remembered in `split_screen_hint_shown`. |
   | BG-2 | The Media Session shows `120 BPM` as its title and the pattern under it, while *BPM in notification* is on, and answers Play, Pause, Stop, and next and previous track as on iOS, where the browser shows media controls for the page. |
   | BG-3 | No row: a page cannot tell a lock from being hidden, so a lock does not stop the metronome; the lock screen's media controls (BG-2) do, where the browser shows them. |
   | BG-4 | No row: the screen stays on while the metronome counts in, plays or is paused, with the Screen Wake Lock API (ADR-0042 item 3). |
   | BG-5 | No row: a page has no audio focus. The browser mixes its sound with other sound, or the system interrupts it, as a call does on a tablet. |
   | BG-6 | Does not apply: a tab that is closed or discarded stops. |
   | BG-7 | Media keys and headphone buttons work where the browser passes them to the Media Session of BG-2. The *Media buttons* row is hidden, as on iOS. |
   | BG-8 | Works: the page is a window, and its layout follows the window's width (ADR-0042). |

4. **Tested on devices before the code of each app is called done:**
   - an iPad with Safari and an Android tablet with Chrome: does the sound go on in split screen,
     with another app in front, and with the screen locked (BG-1), first with Web Audio alone and
     then through the `<audio>` element, with the delay it adds and whether the change of path
     can be heard; the Media Session controls
     (BG-2, BG-7);
   - a computer: a hidden tab and a minimised window (BG-1);
   - an iPhone: whether a lock can be told apart from leaving the app (BG-3); ~~Now Playing and the
     remote commands (BG-2, BG-7)~~ the Live Activity, as ADR-0064 item 9 says.

## Consequences

- Each app hides the rows that do not apply to it, as UI-SPEC §9 already does for vibration:
  iOS hides *Media buttons*, and *Stop on screen lock* if the test says so; the web hides
  *Stop on screen lock*, *Keep screen awake*, *Ignore audio focus* and *Media buttons*.
- The web has one more internal key, `split_screen_hint_shown`.
- The web may need two paths for its sound, Web Audio while the page is visible and an `<audio>`
  element while it is hidden; the visuals follow only the first, and are not drawn while hidden.
- The split screen hint is a last resort: it shows only on a tablet where neither path keeps the
  sound.
- Documents changed with this ADR: REQUIREMENTS §10, PREFERENCES (*Stop on screen lock*, *Keep
  screen awake*, *Ignore audio focus*, *BPM in notification*, *Media buttons*, §7), DATA-FORMAT §3,
  UI-SPEC §9, TESTING §6 and §7, views.md (0.6.2), ADR-0040, ADR-0041 and the ADR index.

## Alternatives considered

| Option | Rejected because |
|---|---|
| Leave BG-1 to BG-8 as Android's alone | Each app would decide them by itself, and the web's main gap, BG-1 on tablets, would go unsaid |
| A *Media buttons* row on iOS and the web that also removes the lock screen's controls | Turning off the headphones' buttons would take the lock screen's Play and Pause with them, which the row does not say |
| On the web, stop when the page is hidden and tell the user to use split screen | The owner wants the web to keep playing with the page hidden, as the native apps do; the hint stays only where no path keeps the sound |
| Show the split screen hint on computers too | A computer shows windows side by side already; the hint is for tablets |
