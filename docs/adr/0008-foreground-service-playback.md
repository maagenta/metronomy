# ADR-0008 — Foreground service with a MediaSession

- **Status:** Accepted
- **Date:** 2026-10-13

## Context

"Keeps playing when you exit the app" (original 2.4.0) is the feature that makes a metronome
usable at all: the point is to read sheet music, a tab app or a score while it clicks. The
engine must outlive the Activity.

Android also requires that lock-screen controls, Bluetooth media buttons and pedals route
through a `MediaSession`, and the original's history shows what happens otherwise — a service
that times out between setlist items (5.1.0) and, worse, an app killed by OEM battery
optimisation that keeps making sound (4.5.0).

## Decision

A foreground `Service` of type `mediaPlayback` owns the engine for its whole lifetime, with
a `MediaSession` attached. The UI binds to it and is otherwise irrelevant to playback.

Lifecycle rules:

1. The service starts foreground when playback starts and shows an ongoing notification with
   BPM, ±5, play/pause and stop (`BG-2`, original 3.7.0).
2. It **stays foreground while stopped-but-loaded** so it is not reaped between items in a
   setlist (5.1.0).
3. Audio focus is requested on start and **abandoned on stop** (5.1.0), unless
   `ignore_audio_focus` is set (`BG-5`).
4. `onTaskRemoved` and `onDestroy` stop the track and release it. A metronome still clicking
   after the app has been swept away is the worst bug this app can have (4.5.0), and it is a
   test case, not a hope.
5. `MediaSession` handles media buttons, Bluetooth headset controls and pedal key events
   (`BG-7`, `EX-1`).

## Consequences

- Playback survives backgrounding, screen-off and configuration changes with no special
  cases.
- Lock-screen tempo control (3.7.0) comes from the same notification.
- Foreground service type and the `FOREGROUND_SERVICE_MEDIA_PLAYBACK` permission are declared;
  notification permission is requested at the right moment on API 33+.
- The engine must be fully constructible without an Activity, which keeps the dependency
  direction clean.
- Cost: a persistent notification whenever loaded. This matches user expectation for a
  media app and is how the original behaves.

## Alternatives considered

| Option | Rejected because |
|---|---|
| Engine in the Activity/ViewModel | Dies with the UI; defeats the point of the app |
| `WorkManager` | Not for continuous realtime work |
| Bound service without foreground | Reaped under memory pressure, mid-bar |
