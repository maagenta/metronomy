# ADR-0008 — Foreground service with a MediaSession

- **Status:** Accepted; amended by [ADR-0064](0064-play-over-music-normal-notification-live-activity.md): no `MediaSession`, a normal
  notification, so that the metronome plays over music; Stop takes the service out of the
  foreground (item 2)
- **Date:** 2026-10-13
- **Platform:** Android

## Context

"Keeps playing when you exit the app" is the feature that makes a metronome
usable at all: the point is to read sheet music, a tab app or a score while it clicks. The
engine must outlive the Activity.

Android also requires that lock-screen controls, Bluetooth media buttons and pedals route
through a `MediaSession`, and what happens otherwise is well known — a service
that times out between setlist items and, worse, an app killed by OEM battery
optimisation that keeps making sound. *(ADR-0064: a normal notification has its own buttons on
the lock screen with no `MediaSession`; only the headphones' buttons need one, and they are left
to the music.)*

## Decision

A foreground `Service` of type `mediaPlayback` owns the engine for its whole lifetime, with
a `MediaSession` attached. The UI binds to it and is otherwise irrelevant to playback.
*(Amended by ADR-0064: no `MediaSession`; the service stays.)*

Lifecycle rules:

1. The service starts foreground when playback starts and shows an ongoing notification with
   BPM, ±5, play/pause and stop. *(ADR-0064: a normal notification, the app's layout in the
   system's frame, not a media one.)*
2. It **stays foreground while stopped-but-loaded** so it is not reaped between items in a
   setlist. *(ADR-0064: no longer: at Stop it leaves the foreground and the notification goes;
   while paused it stays. Since ADR-0020 a setlist is one run and does not pass through Stop.)*
3. Audio focus is requested on start and **abandoned on stop**, unless
   `ignore_audio_focus` is set (`BG-5`).
4. `onTaskRemoved` and `onDestroy` stop the track and release it. A metronome still clicking
   after the app has been swept away is the worst bug this app can have, and it is a
   test case, not a hope.
5. `MediaSession` handles media buttons, Bluetooth headset controls and pedal key events
   (`BG-7`, `EX-1`). *(ADR-0064: no `MediaSession`; in the background those buttons are the
   music's, and on screen the app takes them from the key events, as it takes a pedal's.)*

## Consequences

- Playback survives backgrounding, screen-off and configuration changes with no special
  cases.
- Lock-screen tempo control comes from the same notification.
- Foreground service type and the `FOREGROUND_SERVICE_MEDIA_PLAYBACK` permission are declared;
  notification permission is requested at the right moment on API 33+.
- The engine must be fully constructible without an Activity, which keeps the dependency
  direction clean.
- Cost: a persistent notification whenever loaded *(ADR-0064: while playing or paused)*. This
  matches user expectation for a media app and is how media apps behave.

## Alternatives considered

| Option | Rejected because |
|---|---|
| Engine in the Activity/ViewModel | Dies with the UI; defeats the point of the app |
| `WorkManager` | Not for continuous realtime work |
| Bound service without foreground | Reaped under memory pressure, mid-bar |
