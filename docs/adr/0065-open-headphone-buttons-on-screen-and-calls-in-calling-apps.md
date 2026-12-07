# ADR-0065 — Open: the headphones' buttons with Metronomy on screen, and calls in a calling app, on Android

- **Status:** Proposed; decided after the first version of the Android app, with the device tests
  below
- **Date:** 2026-12-07
- **Platform:** Android
- **Builds on:** [ADR-0064](0064-play-over-music-normal-notification-live-activity.md) items 3
  and 7 (no `MediaSession`, and no audio focus asked for by default)

## Context

ADR-0064 takes the `MediaSession` away from the service and, with *Ignore audio focus* on by
default, never asks for audio focus. Two things it says may not hold on every phone, and only
the phones can tell:

1. **The headphones' buttons with Metronomy on screen** (item 3). The app takes play and pause,
   next and previous from the key events, as it takes a pedal's. A wired headset's button and a
   Bluetooth keyboard or pedal reach the app in front as key events. Bluetooth headphones may
   not: Android may hand their buttons straight to the media session that played last, the
   music's, so Metronomy, with no session of its own, would not hear them even on screen. For
   example: Metronomy on screen, a music app playing, the person taps pause on the earbuds; the
   music pauses and the metronome goes on.
2. **A call in a calling app** (item 7). From Android 12 the app hears of a call from the audio
   mode, which changes for a phone call and for a call in WhatsApp, Meet or another calling app.
   On Android 8 to 11 it reads the call state, which knows only phone calls: during a WhatsApp
   call the metronome would go on clicking.

## Decision

None yet. The first version is built as ADR-0064 says: the key events on screen, the audio mode
from Android 12 and the call state before. The tests below then decide each point.

## Open points

1. **If Bluetooth headphones do not reach Metronomy on screen:**
   - a. accept it: on Android, *Media buttons* works with wired headsets and pedals, and its help
     text says so;
   - b. a `MediaSession` only while Metronomy is on screen, given up when it goes to the
     background, so in the background it neither shows a second player nor takes the buttons
     from the music; to be tested as well: whether that session shows a player in the shade while
     it lasts, and whether the buttons go back to the music when it is given up;
   - c. hide the *Media buttons* row on Android too, as on iOS.

   If they do reach it, nothing changes.
2. **If a call in a calling app does not pause the metronome on Android 8 to 11:**
   - a. accept it: there only phone calls pause it, and the help text of *Ignore audio focus*
     says so;
   - b. read the audio mode on those versions too: it has no listener before Android 12, so the
     app reads it again about once a second while it plays.

   If it does pause it, nothing changes.

## Tests on devices, after the first version

- Bluetooth headphones of two makers and a wired headset, with a music app playing: with
  Metronomy on screen, which of the two the play and pause, next and previous buttons reach; with
  Metronomy in the background, that they reach the music.
- A call in WhatsApp or another calling app, and a phone call, with *Ignore audio focus* on, on
  API 26 to 30 and on the current version: whether the metronome pauses.

## Consequences

- Until this is decided, ADR-0064 items 3 and 7 are built as written.
- The decision changes, if it changes anything: PREFERENCES (*Media buttons*, *Ignore audio
  focus*), REQUIREMENTS `BG-5` and `BG-7`, ENGINE §10, TESTING §6 and ADR-0064.

## Alternatives considered

| Option | Rejected because |
|---|---|
| Deciding now, before the app exists | What Android does with Bluetooth headphones' buttons and with calling apps differs by version and by phone; only the tests can tell |
