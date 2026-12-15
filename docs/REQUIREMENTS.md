# Metronomy — Requirements

Requirements for a metronome app on Android, iOS and the web ([ADR-0039](adr/0039-android-ios-and-web-on-one-engine.md)).
Some are still written for Android only (sharing, compatibility, accessibility, distribution);
their iOS and web counterparts are still to be written.


**Companion documents**
[DOMAIN.md](DOMAIN.md) (vocabulary and model) ·
[ENGINE.md](ENGINE.md) (audio contract) · [DATA-FORMAT.md](DATA-FORMAT.md) · [PREFERENCES.md](PREFERENCES.md) · [UI-SPEC.md](UI/UI-SPEC.md) ·
[TESTING.md](TESTING.md) · [adr/](adr/) (decisions). Index: [README.md](README.md).

**Legend**
Priority: **P0** = MVP, must ship first · **P1** = core parity · **P2** = full parity · **P3** = nice-to-have / late. Retired requirement IDs stay as gaps and are not reused.

There is no paid tier. Every requirement below ships to every user — see [ADR-0011](adr/0011-no-paid-tier.md).

---

## 1. Core timing engine

| ID | Requirement | Details / acceptance criteria | Pri |
|---|---|---|---|
| EN-1 | Sample-accurate scheduling | Beats scheduled on the audio clock (frame counts), never on `Handler`/`postDelayed`. No cumulative drift: ≤1 ms deviation over 10 min at any tempo. | P0 |
| EN-2 | Low-latency output | Oboe, in low-latency mode with a data callback, at the device's native sample rate ([ADR-0024](adr/0024-android-output-oboe-callback.md)): AAudio from Android 8.1, OpenSL ES below it. Target 30–40 ms play-press-to-first-click at the default buffer. Latency is not accuracy — see ENGINE.md §6. | P1 |
| EN-3 | C++ audio engine | The engine is a C++20 library, `tickwave/`. Render loop allocates nothing after warm-up (enforced by test), reads an immutable config snapshot per block, never blocks: it runs in the output's callback. The library has no Android or UI dependency. It makes sound and nothing else: what is seen while it plays is worked out by the app from the frames that have sounded. See [ADR-0016](adr/0016-cpp-audio-engine.md), [ADR-0005](adr/0005-engine-module-has-no-android.md), [ADR-0021](adr/0021-sound-only-engine.md). | P0 |
| EN-4 | Live parameter changes | Changing BPM, beats/bar or subdivision while playing takes effect without stopping, stuttering or losing phase. Sound changes take effect at the next start ([ADR-0018](adr/0018-sound-changes-at-next-start.md)). | P0 |
| EN-5 | Manual latency offset | Preference to shift the visuals against the audio (± ms) so they line up on laggy outputs, remembered separately for the phone speaker, wired/USB and Bluetooth; on the web, where the browser does not say which output plays, one value for all ([ADR-0040](adr/0040-web-app-lit-typescript-tickwave-in-audioworklet.md) item 10). | P2 |
| EN-6 | First-beat integrity | First beat after play must never be clipped or muffled. | P0 |
| EN-7 | Glitch-free pause/resume | Pausing at the exact instant of a beat must not leave the timer counting or double-fire. | P1 |

## 2. Tempo control

| ID | Requirement | Details / acceptance criteria | Pri |
|---|---|---|---|
| TP-1 | BPM range | 1–300 BPM by default; preference raises ceiling to 900 BPM. Min is 1 BPM, max 300 → 900. | P0 |
| TP-3 | Slider input | Horizontal slider for coarse sweeps across the range. | P1 |
| TP-4 | Nudge buttons | −1 / +1 and −5 / +5 buttons flanking the BPM readout, readable at a glance, one-handed reach. These are the primary tempo input. | P0 |
| TP-5 | Numeric entry | Long-press the BPM readout to open a sheet and type an exact BPM. Must not crash on absurd input. | P1 |
| TP-6 | Tap tempo | A Tap tempo button in the main screen's stats row averages recent taps into a BPM: the last 5 taps, starting over after 2 s without a tap, and setting aside a tap more than 25 % out of time (UI-SPEC §2.2). | P0 |
| TP-7 | Tap-to-start | Tapping tempo while stopped starts the metronome at the second tap, at the tempo of the taps; preference to disable this. | P2 |
| TP-9 | Tempo % buttons | While playing, the stats row (Beats/bar, Clicks/beat, Tap tempo) is replaced by five percentage buttons — four editable, plus a fixed 100 % — that scale the tempo for slow practice; stopping brings the stats row back. A tap on a button changes the tempo at the next click ([ADR-0043](adr/0043-tempo-changes-at-next-click-from-last-click.md)), and the tempo slider animates to the new position. There is no swipe between the two rows. | P1 |
| TP-10 | Editable % values | The user can change the four editable percentages; 100 % is always there. | P2 |
| TP-11 | Italian tempo markings | Display Largo / Adagio / Andante / Allegro / Vivace / Presto etc. next to the BPM. | P2 |

## 3. Metre, beats and subdivisions

| ID | Requirement | Details / acceptance criteria | Pri |
|---|---|---|---|
| ME-1 | Beats per bar | 1–16 beats per bar, chosen from a dropdown in the stats row. Must work correctly at 1 beat/bar. The beat lights keep 48 dp each: from 8 beats the row spans the full width, and above 8 it wraps to a second row (UI-SPEC §2.2). | P0 |
| ME-2 | Clicks per beat | Subdivisions 1–16 clicks per beat, with a distinct subdivision sound. The main control sets every beat to the same number; the advanced grid lets each beat have its own number. Any click can play any combination of the three sounds, or none, in any position ([ADR-0019](adr/0019-flexible-beat-cells.md)). | P0 |
| ME-3 | Time-signature agnostic model | No assumption that a beat is a crotchet. The user supplies BPM + beats/bar + subdivision, which must express 4/4, 6/8 (both quaver-beat and dotted-crotchet-beat readings), 5/4, 7/8, compound and odd metres. | P0 |
| ME-4 | In-app guidance | Help text / link explaining how to map a written time signature onto BPM + beats/bar + subdivision (the single most common support question). | P2 |
| ME-5 | Per-beat accent cycle | Tapping a beat light cycles **accented → normal → muted**, with distinct colours. Any beat can be accented. A new pattern accents beat 1; changing beats/bar keeps the state of the beats that remain, and new beats come in normal. A muted beat silences all its clicks, subdivisions included. | P0 |
| ME-6 | Beats/bar is audible only via accents | Changing beats/bar changes the audible rhythm only when at least one beat is accented or muted — document this, don't "fix" it. | P1 |

## 4. Modes

Two: standard and advanced rhythms. Polyrhythms are not a mode: a generator writes them into the
advanced grid (`MO-4`). **The drum machine is out of scope.**

| ID | Requirement | Details / acceptance criteria | Pri |
|---|---|---|---|
| MO-1 | Mode switcher | Bottom tabs switch between standard (Metronome tab) and advanced (Pattern tab). Switching between the two stops playback ([ADR-0023](adr/0023-previews-only-while-stopped.md)). The main screen has no top bar and no mode row. The polyrhythm generator (`MO-4`) is opened by a button in the Pattern tab's action row (UI-SPEC §2.2). | P0 |
| MO-2 | Standard metronome | Beat lights + animation, accents, subdivisions. The default mode. | P0 |
| MO-3 | Advanced rhythms | Grid editor for user-programmed patterns within the bar (e.g. swing). Opened by tapping the advanced grid on the Pattern view, which takes the place of the beat lights. Three rows — the accent, beat and subdivision sounds — and one cell per subdivision slot; a cell plays any of the three sounds, several at once, or none. | P1 |
| MO-4 | Polyrhythm generator | The user picks two or three voices — 3 over 4, or 3 and 5 over 4 — and the app writes them into the advanced grid, each voice on its own sound, where they play and can be edited like any grid pattern. | P1 |

| MO-5 | Reset | The Reset button in the main screen's action row returns the active mode's pattern to its default (UI-SPEC §2.2). Holding it until its ring is full (1.5 s) resets the tempo too, to 120 BPM. Volume, tempo trainer and timer are not touched. No confirmation: a snackbar offers Undo. | P1 |

## 5. Visual feedback

| ID | Requirement | Details / acceptance criteria | Pri |
|---|---|---|---|
| VI-1 | Beat lights | One light per beat in the bar, lit in sequence; doubles as the accent/mute control (see ME-5). In advanced mode the grid takes their place (MO-3). | P0 |
| VI-2 | Beat animation | Smooth animation synced to audio, including the 1-beat-per-bar case: a ball that crosses a line under the beat lights once per beat. A preference, off by default; only the Metronome tab shows it (PREFERENCES *Beat animation*). | P0 |
| VI-3 | Animation cutoff | Preference to hide the animation above a user-set BPM threshold (slider; default 300). | P2 |
| VI-4 | Full-screen flash | Preference to flash the background of the whole screen with the clicks, under the controls, which stay visible. The user picks which of the three sounds flash — accent, beat, subdivision — and a colour for each, the same colours as the beat lights and the grid rows. It must work in live mode too. | P2 |
| VI-5 | Silent operation | Sound can be muted entirely and the app used on visual cues alone. | P0 |
| VI-6 | Dark theme | The app is dark only, with its own palette: no light theme, no Theme preference and no dynamic colour ([ADR-0035](adr/0035-dark-theme-only.md)). | P1 |
| VI-7 | ~~Large-font support~~ | Dropped: the text keeps the app's own sizes on every platform; the system's text size is not followed ([ADR-0051](adr/0051-text-keeps-its-own-sizes.md)). | — |
| VI-8 | Hide controls | The chevron under the tempo marking hides the tempo trainer, the timer, the action row and the tempo's readout, slider and marking, leaving the rhythm editor's controls: Beats/bar · Play or Stop · Clicks/beat and the tempo as − BPM +, with the lights and counters larger; the chevron brings them back (UI-SPEC §2.2). On the web the whole bar hides, Play and Stop with it. | P2 |
| VI-9 | Full screen | A button at the top right of the Metronome and Pattern tabs shows the beat display alone, full screen: the lights, or the mini-grid, playing, as large as the screen allows, with no controls and no bars, to be read from across a room. The lights stay in rows across, at most 4 a row on a phone and 8 in a wide browser window. The same button, in the same place, leaves full screen, as do Back on the phone and Esc in the browser (UI-SPEC §2.2). | P2 |

## 6. Tempo trainer

The tempo trainer is the speed trainer (`ST-1` to `ST-5`), which moves the tempo, plus Mute bars/beats (`ST-7` to `ST-9`), which silences clicks. Neither applies in live mode ([ADR-0020](adr/0020-live-mode-switches-presets-in-one-run.md)): each preset keeps its settings for when it is played outside live mode.

| ID | Requirement | Details / acceptance criteria | Pri |
|---|---|---|---|
| ST-1 | Progressive tempo change | Increase **or** decrease BPM by a step every N bars. | P1 |
| ST-2 | Time-based stepping | Alternative trigger: step every N seconds; must keep working when a bar is shorter than 1 s. | P2 |
| ST-3 | Maximum tempo | Switch for a typed maximum BPM field (not slider-only); off, the maximum is the Max BPM preference. The start is the current tempo. | P1 |
| ST-4 | Ramp up then down | Option to climb to the max tempo and then come back down. | P2 |
| ST-5 | Discoverability | Tempo trainer icon sits beside Play and shows an obvious active state while the speed trainer or Mute bars/beats is on — "my BPM keeps changing by itself" is a top FAQ. | P1 |
| ST-7 | Mute regular bars | Play N bars, then mute M, over and over, to test internal time. | P2 |
| ST-8 | Mute random bars | Mute bars at random, up to a chosen percentage of the time; optionally rising to it from 0 % over 30 s, 1 m, 2 m or 5 m. | P2 |
| ST-9 | Mute random beats | As `ST-8`, with single beats. `ST-7`, `ST-8` and `ST-9` can be combined. | P2 |

## 7. Timer and count-in

| ID | Requirement | Details / acceptance criteria | Pri |
|---|---|---|---|
| TM-1 | Stop after N bars | Hourglass icon opens timer settings; metronome stops after the set bar count, 1 to 9999. In live mode it moves on to the next item instead (`TM-7`). Turning it off keeps the value. | P1 |
| TM-2 | Stop after duration | Minutes/seconds variant, up to 99:59. | P1 |
| TM-3 | Countdown display | Remaining bars/time shown on the main screen while the timer is armed. Not in live mode (`TM-7`). | P1 |
| TM-4 | Elapsed time | Preference-enabled display of the time played since Play, in the main screen's counters row; live mode always shows it, as two times (`TM-7`). Not on the timer button, which keeps the countdown (`TM-3`). The count-in and pauses are not counted; Stop returns it to 00:00 unless `TM-9` keeps it. | P2 |
| TM-5 | Count-in | Count-in configurable from the timer or tempo-trainer screen; during the count-in what is left of it replaces the Pause button, which comes back when it ends. In live mode it takes the place of the beat counter's value instead, in yellow, and an item that changes while playing counts in too (UI-SPEC §6). Count-in measured in bars or beats, 1 to 99 of either: in bars the first beat of each bar is accented, in beats none is. Turning it off keeps the length. | P1 |
| TM-6 | Pause | Pause button in the timer button's place whenever playing, even with no timer set; paused, it becomes Resume, in the same place, and Stop stays in the centre. | P1 |
| TM-7 | Timer in live mode | Live mode shows no stop-after countdown: when an item's timer is reached (`TM-1`, `TM-2`), the next item starts at the end of that bar, or after the pause between items if the setlist has one (`TM-10`), and on the last item playback stops: at the bar's end for a timer in bars, at the exact frame for one in seconds, as outside live mode. Bar, Beat and two times are always shown there, whatever their preferences: the current song's time, which restarts when the item changes, and the setlist's, which adds up every song played since live mode opened or since the last Stop setlist; a change of item and a pause keep it. There are two stops. Stop takes the current item back to its start: Bar, Beat and the song's time to 1 and 00:00, while the setlist's time keeps adding up. Stop setlist takes the setlist back to its first item, with all four at 1 and 00:00. Neither the bar counter reset (`TM-8`) nor Keep after stop (`TM-9`) applies in live mode, and nor does the tempo trainer ([ADR-0020](adr/0020-live-mode-switches-presets-in-one-run.md)). | P2 |
| TM-8 | Bar & beat counters | Preference-enabled counters showing current beat in bar and total bars played, with optional reset after N bars; 0, the default, means never. Live mode always shows both and never resets the bar counter (`TM-7`). | P2 |
| TM-9 | Keep after stop | One preference for the counters (`TM-8`) and the elapsed time (`TM-4`): off, the default, a stop returns them to 1 and 00:00; on, they keep their final values until the next Play. Pausing keeps them either way. Not in live mode, where a stop always returns them to 1 and 00:00 (`TM-7`). | P2 |
| TM-10 | Pause between items | A setlist has a pause between items, in whole seconds, written as mm:ss up to 59:59 (0 to 3599 s); 0, the default, means none. When an item's timer (`TM-1`, `TM-2`) is reached and an item follows, playback stops and the screen counts the pause down as mm:ss, under Next in, in place of Beat (UI-SPEC §3.1); then the next item starts with its count-in. With 0 the next item starts at the end of that bar, with no gap (`TM-7`). It applies only to that change: ⏮, ⏭ and a tap on a row start their item at once, with no pause, and so does Play after pausing the count. Pause freezes the count, Stop cancels it and leaves the cursor on the item that was next, and the setlist time does not advance meanwhile. A timer in seconds ends its item at that exact frame, even in the middle of a bar, as the last item does. The last item has no pause after it. The value is edited in two places, the same row in each: the Setlist sheet of Live mode, fixed above the items, saved when confirmed with no Save button (UI-SPEC §6), and the setlist editor, saved with the setlist (UI-SPEC §4.6); it is stored with the setlist, and exported and imported with it (DOMAIN §7, DATA-FORMAT). The app reads it when each item starts and again when it is changed, so a change holds from that item's own end; the engine knows nothing of it ([ADR-0020](adr/0020-live-mode-switches-presets-in-one-run.md) item 10). | P2 |

## 8. Sound design

| ID | Requirement | Details / acceptance criteria | Pri |
|---|---|---|---|
| SN-1 | Preset sound sets | Five built-in sound sets, one per sound of Custom sound's Metronome group: Knock, Woodblock (the default), Marimba, Beep and Ping. Each has exactly the three sounds the app uses — accent, beat, subdivision — told apart by pitch or timbre, not only by volume: its sound at its base, A5, with the accent a fifth up and the subdivision a fourth down ([ADR-0047](adr/0047-built-in-sets-are-the-metronome-sounds-at-three-pitches.md), [ADR-0068](adr/0068-metronome-sounds-at-a5-woodblock-default.md)). The list also holds the user's own sets, saved from Custom sound (`SN-2`), under **My sets**, with rename, copy to Custom and delete ([ADR-0032](adr/0032-custom-sound-saved-as-sets.md)). | P0 |
| SN-2 | Custom sounds | User-built setups: per role (accent / beat / subdivision), a recorded sound — built in, or one of the user's own (`SN-9`) — its pitch, three octaves either side of the sound's base (ADR-0066) with the nearest note shown and a notch at the base, which keeps the sound's length, and its length, from 5 ms to uncut, which plays the whole sound and shows how long it lasts. Every sound plays as recorded at its own base, the pitch it was recorded at (ADR-0066). By default every role is at its base and uncut. **Save as set** keeps the three roles under a name, as one of My sets (`SN-1`, [ADR-0032](adr/0032-custom-sound-saved-as-sets.md)) ([ADR-0027](adr/0027-custom-sound-recorded-sounds-and-my-sounds.md), [ADR-0029](adr/0029-custom-sound-length-per-role-to-uncut.md), [ADR-0030](adr/0030-pitch-keeps-length-signalsmith-stretch.md)). | P1 |
| SN-3 | Mixer | Per-click-type volume faders (accent / beat / subdivision), each 0 to 150 %; tap a name to audition it while stopped ([ADR-0023](adr/0023-previews-only-while-stopped.md)). A **Restore mixer** button in the Volume & mixer sheet returns the faders to 100 %; master volume and mute are not touched. The faders do not reach the count-in, which only the master volume and mute change, so it is always heard. | P2 |
| SN-4 | Master volume | In-app volume independent of system volume, allowing **>100%** boost. One volume is shared by standard and advanced mode. | P1 |
| SN-5 | Mute toggle | Sound off/on from the Volume & mixer sheet, which the Volume button opens in both modes. The main screen has no separate mute button (UI-SPEC §2.2). | P0 |
| SN-6 | Stereo panning | Preference to pan output left / centre / right (practising with one ear free). Must not break sound previews in editors. | P2 |
| SN-7 | Audio export | Export a beat pattern as an audio file. | P3 |
| SN-8 | Haptic / wearable pulse | Support a vibration-only mode and wearable pulse hardware (hide sound screens in that mode). | P3 |
| SN-9 | My sounds | The user adds their own Ogg Vorbis files (up to 2 s, 1 MB) from the file picker, deletes them, and chooses them in Custom sound (`SN-2`). A refused file says why and adds nothing; deleting a sound in use sends its role back to the default sound, in Custom and in My sets ([ADR-0027](adr/0027-custom-sound-recorded-sounds-and-my-sounds.md)). | P2 |

## 9. Presets and setlists

| ID | Requirement | Details / acceptance criteria | Pri |
|---|---|---|---|
| PR-1 | Save preset | Save button in the main screen's action row stores the current music and practice settings (tempo, metre, subdivision, accents, mode, count-in, tempo trainer/timer settings) under a name. With a preset loaded, keeping its name replaces it, with Undo; another name makes a new one. Sound, volume, mixer and pan are global and not saved in a preset. | P1 |
| PR-3 | Setlists | Ordered collections of presets, played one after another. | P1 |
| PR-4 | Live mode | Tap a setlist name to open gig view: large controls, back/forward stepping through items, current row highlighted, items tappable to jump, and nothing more: Live mode edits no preset and no item, only the pause between items (`TM-10`); the setlist is edited in Library. | P1 |
| PR-5 | Navigation | A Library tab in the bottom bar. Presets and Setlists are two tabs at the top of Library, on large screens too: no permanent setlist panel ([ADR-0036](adr/0036-portrait-only-centred-column-on-large-screens.md)). | P1 |
| PR-6 | List management | Swipe to delete items from setlists (incl. the last item); copy presets and setlists; bulk delete; edit/delete/copy actions in an overflow context menu; search when adding items; create a preset inline while editing a setlist. | P2 |
| PR-8 | Scroll position | List scroll position survives app switching. | P3 |

## 10. Background playback and system integration

| ID | Requirement | Details / acceptance criteria | Pri |
|---|---|---|---|
| BG-1 | Keeps playing on exit | Metronome continues when the app is backgrounded, so the user can read sheet music in another app. Foreground service + notification. | P0 |
| BG-2 | Rich notification | Notification shows current BPM with stop and next/previous (or ±5) controls, so tempo can change from the lock screen. Styled to match the system. A normal notification, not a media one, so it works while a music app plays and keeps its own player ([ADR-0064](adr/0064-play-over-music-normal-notification-live-activity.md)). | P1 |
| BG-3 | Stop on screen lock | Preference, **off** by default; ticking stops playback on a lock. | P1 |
| BG-4 | Keep screen awake | Preference to hold the screen unlocked while playing. | P1 |
| BG-5 | Ignore audio focus | Preference to keep clicking while other apps make sound; release focus when stopped. Document the OEM "protected apps" caveat. **On by default**, so Play does not stop the music; a call still pauses the metronome ([ADR-0064](adr/0064-play-over-music-normal-notification-live-activity.md)). | P1 |
| BG-6 | Survives being killed | Sound must stop if the app is killed by OEM battery optimisation; service stays foregrounded when paused via notification or pedal so it isn't reaped. Stop takes it out of the foreground, and its notification goes ([ADR-0064](adr/0064-play-over-music-normal-notification-live-activity.md)). | P1 |
| BG-7 | Media button control | Respond to headphone/Bluetooth play-stop buttons while Metronomy is on screen; preference to disable. In the background they are the music's ([ADR-0064](adr/0064-play-over-music-normal-notification-live-activity.md)). | P2 |
| BG-8 | Split-screen | Works in multi-window. | P3 |
| BG-9 | Orientation | Phones portrait only. Large screens (smallest width ≥ 600 dp) turn freely and show the portrait layout in a centred column; no landscape or tablet layout of its own and no orientation preference ([ADR-0036](adr/0036-portrait-only-centred-column-on-large-screens.md)). In this version the app is not offered to tablets, which use the web app; the column is for a phone's large windows, a foldable opened or split screen ([ADR-0042](adr/0042-tablets-use-the-web-app-native-apps-for-phones.md)). From 600 dp wide every screen fills the width, the Metronome and Pattern tabs with their controls in two rows ([ADR-0062](adr/0062-wide-window-main-tabs-fill-the-width-two-rows.md)), and a dialog keeps its phone size; an opened foldable on its side keeps that layout, with no tablet view ([ADR-0063](adr/0063-wide-window-every-screen-fills-the-width.md)). State (incl. BPM multiplier) must survive rotation, resizing and lock/unlock. | P1 |

**On iOS and the web** ([ADR-0049](adr/0049-background-playback-on-ios-and-the-web.md)). The table above is Android's. The other two apps:

| ID | iOS | Web (tablets and computers) |
|---|---|---|
| BG-1 | The `audio` background mode keeps it playing | Keeps playing with the page hidden or the screen locked: Web Audio where the browser keeps it, an `<audio>` element where it does not (the iPad, to be tested). Only where neither works, a one-time hint to use split screen |
| BG-2 | A Live Activity on the lock screen and in the Dynamic Island: the tempo, the pattern, −5 · Pause · +5 and Stop, or the setlist's buttons in live mode; not Now Playing, which iOS does not give an app that mixes ([ADR-0064](adr/0064-play-over-music-normal-notification-live-activity.md)) | The Media Session, the same, where the browser shows media controls |
| BG-3 | Only if a lock can be told apart from leaving the app (to be tested); otherwise hidden | Hidden: a page cannot tell a lock from being hidden, so a lock does not stop it |
| BG-4 | As on Android | No preference: the screen stays on while the metronome plays |
| BG-5 | Mixing with other apps' sound, on by default; a call always pauses | Hidden: a page has no audio focus |
| BG-6 | Does not apply | Does not apply |
| BG-7 | Does not apply: the headphones' buttons are the music's; no preference | Where the browser passes media keys to the Media Session; no preference |
| BG-8 | Does not apply: no split screen on the iPhone | Works: the page is a window |

## 11. External control

| ID | Requirement | Details / acceptance criteria | Pri |
|---|---|---|---|
| EX-1 | Keyboard and pedals | Accept arrow-key, space, d-pad and page-up/down events from a keyboard or a Bluetooth pedal to start/stop and step through setlist items in live mode, and Shift with the arrows to change the tempo. Toggle in Preferences, Keyboard and pedals ([ADR-0053](adr/0053-screen-readers-and-the-keyboard.md)). | P2 |
| EX-2 | Custom key mapping | User-definable mapping from key events to actions. | P3 |
| EX-3 | MIDI control | Control the metronome from a MIDI device: on Android and iOS, and on the web through Web MIDI where the browser has it. | P3 |

## 12. Data portability

| ID | Requirement | Details / acceptance criteria | Pri |
|---|---|---|---|
| DP-1 | Export | **Export** in the Menu tab: multi-select presets/setlists, produce a single `.metronomy` file, hand it to the Android share sheet (mail, Bluetooth, Drive, Dropbox, …). | P2 |
| DP-2 | Import | Register the file type so opening a `.metronomy` attachment launches the app and imports; **Import** item in the Menu tab as a fallback. | P2 |
| DP-3 | Safe import | No path traversal from file contents; no crash on malformed or oversized payloads. | P1 |
| DP-4 | Cross-platform import | Read files written by the app on another platform: Android, iOS or the web ([ADR-0039](adr/0039-android-ios-and-web-on-one-engine.md)). | P3 |
| DP-5 | ~~Account sync~~ | **Dropped:** there is no account, ever (`NF-8`). Presets and setlists move between devices in a `.metronomy` file (`DP-1`, `DP-2`) and survive a phone upgrade in the device's backup ([DATA-FORMAT §5](DATA-FORMAT.md#5-backup)). | — |
| DP-6 | Auto-save state | Current settings persist across app restarts with no explicit save. Reloading a preset must leave the UI controls consistent. | P0 |

## 13. Preferences screen

| ID | Requirement | Details / acceptance criteria | Pri |
|---|---|---|---|
| SE-1 | Preference inventory | Every preference in [PREFERENCES.md](PREFERENCES.md), which is the inventory: what each one does, where it appears and how it behaves. Names, types and defaults are in DATA-FORMAT.md §3. | P1 |
| SE-2 | Grouping | Grouped into Sound, Visuals, Playback, Controls, Layout — not one flat list. | P2 |
| SE-3 | Long-press help | Press and hold any control or icon to get a description of what it does. Holding never does the control's action, except Reset: held on until its ring fills, it resets the tempo too (`MO-5`). | P2 |
| SE-4 | Onboarding | First-run flow introducing modes and the main controls. | P2 |
| SE-5 | Help page | Help/manual screen with a feedback contact route. No video tutorials. | P2 |
| SE-6 | Preferences search | A search field above the groups of Preferences narrows the list to the rows whose title or subtitle holds the words, ignoring case and accents (UI-SPEC §9). | P2 |

## 14. Distribution and licensing

| ID | Requirement | Details / acceptance criteria | Pri |
|---|---|---|---|
| DI-1 | No monetisation | No ads, no billing, no in-app purchases, no paywalled features, no "lite" build. Nothing in the codebase branches on entitlement. | P0 |
| DI-2 | Open source | Public repository with `LICENSE`, `README`, `CONTRIBUTING` and CI green on every push. See [ADR-0013](adr/0013-open-source-and-licensing.md). | P1 |
| DI-3 | No tracking | No analytics SDK, no ad SDK, no attribution library, no silent crash reporting. The app issues no network requests. | P0 |
| DI-4 | Free-software build | No proprietary dependencies, and nothing that tracks, advertises or needs a closed service: the whole app builds from free software. Reproducible build where practical. | P2 |
| DI-5 | Asset provenance | Every bundled sound and image is self-made, CC0, or under a licence compatible with the project licence, with its origin, licence and author written beside it. **Release blocker.** | P0 |
| DI-6 | Distinct identity | Our own name, icon, strings and assets. No code, artwork, sound files, screenshots or marks from any other app. | P0 |

## 15. Non-functional

| ID | Requirement | Details / acceptance criteria | Pri |
|---|---|---|---|
| NF-1 | Accuracy | Click positions computed in integer sample arithmetic from a musical index: error < 1 sample, non-accumulating, at every supported tempo and metre. No audible drift over 30 min at 1, 60, 300 and 900 BPM. Rounding must not shift effective BPM. Proven by a host unit test (tickwave), not by ear — TESTING.md §2.1. | P0 |
| NF-2 | Startup | Cold start to a usable Play button < 1 s on mid-range hardware; play starts immediately on press. | P1 |
| NF-3 | Memory | Low footprint; sound banks loaded lazily. | P2 |
| NF-4 | Stability | Crash-free session rate > 99.5%. Known fragile areas: 1 beat/bar, extreme typed numbers, rotation inside editors, Android-version-specific dialog dismissal. | P0 |
| NF-5 | Compatibility | Target the current API level, **min API 26** (needed unconditionally for `NotificationChannel` — [ADR-0012](adr/0012-minsdk-26.md); the low-latency output is Oboe, which runs on every level, [ADR-0024](adr/0024-android-output-oboe-callback.md)). Verified on Android 12–16. | P1 |
| NF-6 | Accessibility | Screen reader labels on every control, TalkBack on Android and VoiceOver on iOS, with the same words and reading order; 48 dp touch targets, and 48 pt on iOS, where the same views are used, down to 44 on a phone screen too short for the main tabs ([ADR-0061](adr/0061-short-phone-screens-shrink-in-steps-down-to-44.md)); no colour-only state (mute must also differ in shape or icon), except accented and normal beat lights, which differ by colour alone ([ADR-0056](adr/0056-accented-and-normal-lights-differ-by-colour-alone.md)); text contrast of 4.5:1, 3:1 when large, on the three platforms, disabled controls excepted (UI-SPEC §8). Reduced motion (Android's animation scale, iOS's Reduce Motion, the web's `prefers-reduced-motion`) stops the app's own movements and leaves the beat and the pattern animations as they are (UI-SPEC §8). The web meets WCAG 2.2 AA with the browser's zoom up to 200 %, 1.4.10 Reflow and, for those lights, 1.4.1 Use of Color excepted, and on a short window keeps the tabs and the bar in place ([ADR-0052](adr/0052-web-wcag-aa-zoom-to-200-middle-scrolls.md)). While playing, the reader announces what changes (the tempo, the beats per bar, the trainer, live mode's next item, the timer ending), never the beat. What each control says, the reading order, what is announced while playing, and the keyboard on every platform: [ADR-0053](adr/0053-screen-readers-and-the-keyboard.md). | P1 |
| NF-7 | Localisation | **English only in this version**, whatever the system language. More languages come in a later version; the ones planned are Spanish (`es`), German (`de`), French (`fr`), Portuguese — Brazil (`pt-BR`), Japanese (`ja`), Italian (`it`) and Russian (`ru`). There is no in-app language picker and no preference key for it. The texts of the three apps are written once, in `apps/shared/strings/`, and no screen writes a text of its own ([ADR-0050](adr/0050-one-source-of-strings-for-the-three-apps.md)). | P2 |
| NF-8 | Privacy | **No analytics, no trackers, no third-party SDKs, and no network requests at all.** No account, ever, for any feature that ships. A crash reporter, if added, is opt-in and self-hosted. Published privacy policy saying exactly this. | P0 |
| NF-9 | Offline | Full functionality with no network. There is nothing to sync (`DP-5` was dropped) and nothing to buy ([ADR-0011](adr/0011-no-paid-tier.md)). | P0 |

---

## Suggested MVP cut (P0 only)

Standard mode only: the C++ engine `tickwave` ([ADR-0016](adr/0016-cpp-audio-engine.md); on Android its output is Oboe, [ADR-0024](adr/0024-android-output-oboe-callback.md)), 1–300 BPM with ±1/±5, slider and tap tempo, 1–16 beats per bar,
1–16 clicks per beat, per-beat accent/mute cycle, beat lights + animation, preset sounds, mute toggle,
foreground-service background playback, auto-saved state, the dark theme ([ADR-0035](adr/0035-dark-theme-only.md)).

Then: timer + count-in + speed trainer (P1) → advanced rhythms and polyrhythms (P1) →
presets/setlists/live mode (P1) → export/import, pedals, extras (P2/P3).

## Decisions taken since the first draft

| Was open | Resolved | Where |
|---|---|---|
| Engine language | **C++20 library `tickwave`.** Accuracy comes from sample-domain scheduling, not the language; the arithmetic is verified exact, and the engine is unit-testable on the host with no device. The app stays Kotlin. | [ADR-0016](adr/0016-cpp-audio-engine.md) (supersedes [ADR-0001](adr/0001-pure-kotlin-audio-engine.md)), [ADR-0002](adr/0002-sample-domain-scheduling.md) |
| minSdk | **26**, so the low-latency path and notification channels are unconditional. | [ADR-0012](adr/0012-minsdk-26.md) |
| Platforms | **Android, iOS and the web**, one product on one engine: tickwave is the same code on the three, and each platform adds its output, bridge, storage, screens and background, in ADRs of its own. Built Android first, then the web, then iOS. Before, iOS was left for later. | [ADR-0039](adr/0039-android-ios-and-web-on-one-engine.md), [ADR-0005](adr/0005-engine-module-has-no-android.md), [ADR-0010](adr/0010-json-metronomy-format.md) |
| The web app | **Lit and TypeScript** for the screens, custom elements as in the mockups; tickwave in WebAssembly in an AudioWorklet, a Web Worker that prepares the sound and holds SQLite and the files in OPFS; installable, offline. For computers and tablets, not phones: a screen whose short side is 600 px or more opens it, in Chrome and Edge 108, Firefox 111, Safari 16.4 and later; on a phone the site sends to the phone app ([ADR-0042](adr/0042-tablets-use-the-web-app-native-apps-for-phones.md)). | [ADR-0040](adr/0040-web-app-lit-typescript-tickwave-in-audioworklet.md) |
| The iOS app | **Swift and SwiftUI, all native**: no code shared with Android but tickwave, reached through the same C functions as the web; a RemoteIO render callback in C++; the system's SQLite with Room's schema. iOS 17 or later. | [ADR-0041](adr/0041-ios-app-swiftui-all-native.md) |
| Where the apps live | **`apps/`, one folder per platform**: `apps/android/`, `apps/ios/`, `apps/web/`, and `apps/shared/` for the C functions over tickwave (iOS and the web) and the rules' test cases (the three). The web is built with esbuild. tickwave stays in its own repository. | [ADR-0046](adr/0046-apps-folder-one-per-platform-shared-c-bridge-esbuild.md) |
| Accounts and sync | **None, ever.** No login and no cloud sync: `DP-5` is dropped, as `NF-8` asks. The library moves between devices in `.metronomy` files and in the device's backup. | `NF-8`, [ADR-0010](adr/0010-json-metronomy-format.md) |
| Songs and saved tempo-trainer exercises | **Out of scope.** Setlists hold presets only; there is no song mode, no song sections and no saved exercises. | — |
| Sound: per preset or global | **Global.** Sound set, custom sound, My sets, mixer, volume and pan apply to the whole app; a preset keeps the music and the practice settings. | [PREFERENCES.md](PREFERENCES.md) |
| Deleting a preset that a setlist uses | **Asks, names the setlists, then takes it out of them** and deletes it, with Undo. Not blocked. | [ADR-0033](adr/0033-deleting-a-preset-in-use-takes-it-out-of-its-setlists.md) |
| Pause and the stop-after countdown on the main screen | **Pause in the timer button's place, and ▶ there while paused; Stop in the centre. What is left of the timer under it**, after a small hourglass, "1:30" or "12 bars"; a tap on it does nothing. | [UI-SPEC.md §2.2](UI/UI-SPEC.md) |
| Save with a preset loaded | **Keeping its name replaces it at once, with Undo** in a snackbar, as Reset and Delete; another name makes a new preset. | [UI-SPEC.md §2.2](UI/UI-SPEC.md) |
| Bottom bar on screens that open on top | **None.** The editors, Live mode, Export, Help, About and the Preferences screens have ← Back and the back gesture. | [UI-SPEC.md §2.2](UI/UI-SPEC.md) |
| A + button in Presets | **Yes, as in Setlists.** It opens the preset editor as New preset; Save on the main screen and Create new preset in the setlist editor make presets too. | [UI-SPEC.md §5](UI/UI-SPEC.md) |
| The rhythm editor | **Opens with the chevron or a tap on the mini-grid**, and over the preset editor from its mini-grid. Reset at the top left, Mixer (Volume & mixer) at the top right; no Polyrhythm, which stays in the Pattern tab's action row. | [UI-SPEC.md §4.1](UI/UI-SPEC.md) |
| A long bar in the grids | **The rhythm editor is one line that scrolls sideways**, with cells whose size does not depend on the bar. **The mini-grid goes in blocks of up to 32 columns**, cut between beats, with lower rows when there is no room. | [ADR-0058](adr/0058-long-bar-editor-one-line-mini-grid-blocks.md) |
| The phone's beat display | **Centred between the full-screen button and the tempo**, with the counters on the button's line. The tempo and the controls are at the same place whatever the display holds. The animation's line sits just above the tempo. | [ADR-0059](adr/0059-phone-beat-display-centred-controls-do-not-move.md) |
| A short phone screen | **The main tabs shrink in steps, only as far as 16 beats need**, with the counters and the animation as set, so that nothing moves with the bar or playing: gaps, tempo numbers, icons, then the whole screen until a 48 target is **44**, and then they scroll above the bottom bar. No landscape layout. Beat lights keep 8 a row on every width, closer than 48 on a screen narrower than 390. | [ADR-0061](adr/0061-short-phone-screens-shrink-in-steps-down-to-44.md) |
| A phone's wide window | **From 600 dp wide, every screen fills the width**: the Metronome and Pattern tabs, the rhythm editor, full screen, the hidden controls, Library, Live mode, Menu and the sheets, as one column with no panes; a dialog keeps its phone size. An opened foldable on its side keeps this layout, with no tablet view. The Metronome and Pattern tabs' controls are **two rows of five**: Beats/bar, Clicks/beat, Play, Trainer, Volume; Tap tempo, Timer, Play, Save, Reset, with Polyrhythm over Play on the Pattern tab. **While playing nothing is hidden**: the tempo % buttons are a row above, and their room is kept empty while stopped, so nothing moves. | [ADR-0062](adr/0062-wide-window-main-tabs-fill-the-width-two-rows.md), [ADR-0063](adr/0063-wide-window-every-screen-fills-the-width.md) |
| The snackbar | **Two lines at most**, with the same room inside as one; a long name is cut with …. On a phone it is **over the tabs of the bottom bar**, so that it covers no control; on the web, **just above the bar of controls**, wide or upright. | [UI-SPEC.md §2.2](UI/UI-SPEC.md) |
| Beat animation | **A line under the lights, with a ball that crosses it once per beat.** A switch in Preferences > Visuals, off by default; Metronome tab only. | [PREFERENCES.md](PREFERENCES.md#beat-animation) |
| Reset | **A tap resets the pattern; holding it 1.5 s, until its ring fills, resets the tempo too**, to 120 BPM, the default tempo. Undo either way. | [UI-SPEC.md §2.2](UI/UI-SPEC.md) |
| Shape of the Menu tab | **Two top tabs**: General (Import, Export, Help, About) and Preferences, the sound rows included; no Sounds entry and no Sound settings screen. | [UI-SPEC.md §2.2](UI/UI-SPEC.md) |
| Light theme | **None, now or later.** Dark only, with the app's own colours; no Theme preference. | [ADR-0035](adr/0035-dark-theme-only.md) |
| Landscape and tablet layouts | **None in this version.** Phones are portrait only; large screens turn, as Android 16 requires, and show the portrait layout in a centred column below 600 dp wide, and across the width from 600 dp (ADR-0062, ADR-0063); no Tablet orientation preference. | [ADR-0036](adr/0036-portrait-only-centred-column-on-large-screens.md) |
| Tablets | **The web app, in this version.** The native apps are for phones: the Android app is not offered to tablets, iOS is for iPhone only. The web app opens on a screen whose short side is 600 px or more, works by touch and keeps the screen on while playing. Later, after each app's MVP, the apps on a tablet draw the web's views, natively (`UI/views/web-tablet/`). | [ADR-0042](adr/0042-tablets-use-the-web-app-native-apps-for-phones.md) |
| Licence | **Apache-2.0**, confirmed. | [ADR-0013](adr/0013-open-source-and-licensing.md) |
| Editing from Live mode | **None but the pause between items.** A tap on a row jumps to it; no long-press edit and no ⋮ menu. Presets and items are edited in Library; the pause is in both the Setlist sheet and the setlist editor. | [UI-SPEC.md §6](UI/UI-SPEC.md) |
| Two presets, or two setlists, with the same name | **Not allowed.** A taken name cannot be saved; copies and imports get " (2)". A setlist may be empty. | [ADR-0034](adr/0034-preset-and-setlist-names-are-unique.md) |
| Number of tempo % buttons | **Five**: four editable, plus a fixed 100 %. | [PREFERENCES.md](PREFERENCES.md) |
| Hiding the tempo slider (`TP-12`) | **Dropped.** The slider is always shown, so `TP-12` is a gap. | [UI-SPEC.md §2.2](UI/UI-SPEC.md) |
| Tap-to-realign (`TP-8`) | **Dropped** (2026-11-28). A tap while playing changes only the tempo, at the next click; the clicks are not moved onto the taps. Tap-to-start (`TP-7`) starts at the second tap, at once. `TP-8` is a gap. | [PREFERENCES.md](PREFERENCES.md#start-on-tap-tempo), [ADR-0043](adr/0043-tempo-changes-at-next-click-from-last-click.md) |
| Where the tempo % buttons go | **In place of the stats row while playing**, with no swipe. A tap animates the tempo slider to the new tempo. | [UI-SPEC.md §2.2](UI/UI-SPEC.md) |
| Scope of the latency offset | **One value per output type**: phone speaker, wired/USB, Bluetooth. | [PREFERENCES.md](PREFERENCES.md) |
| Sounds in the app | **Three**, app-wide: accent, beat, subdivision. Sound sets, Custom, the mixer, the flash colours and the advanced grid's rows all use those three. | [DOMAIN.md §3](DOMAIN.md) |
| Advanced grid and polyrhythms | **A cell plays any combination of the three sounds.** Polyrhythms are a generator that writes two or three voices into the grid, not a mode. | [DOMAIN.md §5](DOMAIN.md) |
| Clicks that would overlap | **One channel: a click never sounds over the next.** Each sound is prepared in lengths that halve down to the shortest gap, the attack kept and the rest squeezed with Signalsmith Stretch, and each click plays the longest that fits. | [ADR-0037](adr/0037-one-channel-sounds-prepared-in-lengths.md) |
| The prepared sound between launches | **Kept by the app in its cache**, as bytes tickwave gives it, and given back at launch; tickwave checks that they were made from the same sound and prepares again if not. Android `cacheDir`, OPFS on the web; never backed up. | [ADR-0038](adr/0038-prepared-sound-kept-between-launches.md) |
| Sound assets (`DI-5`) | **Ogg Vorbis files, mono, decoded once at load** by `tickwave_ogg` (stb_vorbis): the Metronome group, five sounds made by a script in the repository (`tickwave/sounds/generate.py`), so self-made by construction, and the Drum kit, samples of Fluid (R3) under the MIT licence, which the apps show. Their origin is written beside them, in `tickwave/sounds/README.md` and `tickwave/sounds/drums/CREDITS.txt`. The built-in sound sets have no files of their own: each is a Metronome sound at three pitches. The user's own sounds (`SN-9`) are not bundled. | [ENGINE.md §5](ENGINE.md), [ADR-0013](adr/0013-open-source-and-licensing.md), [ADR-0026](adr/0026-sound-sets-ogg-vorbis.md), [ADR-0047](adr/0047-built-in-sets-are-the-metronome-sounds-at-three-pitches.md), [ADR-0060](adr/0060-drum-kit-from-fluid-r3-mit.md) |
| Where navigation and the main controls go | **Bottom bar** with Metronome, Pattern, Library and Menu tabs. No top app bar and no mode row. Presets and setlists are the two tabs of Library. | [ADR-0014](adr/0014-bottom-bar-navigation.md), [UI-SPEC.md §2.2](UI/UI-SPEC.md) |
| Tempo input | The ±1 / ±5 buttons and the slider. The wheel (`TP-2`) is dropped, so `TP-2` is a gap. The main screen has no flash or mute shortcut. | [UI-SPEC.md §2.2](UI/UI-SPEC.md) |
| Where elapsed time goes | **A preference**, beside the counters in the Visuals group, and shown in the counters row. The timer button shows only the countdown. Played time only: no count-in, no pauses; Stop returns it to 00:00. | [PREFERENCES.md](PREFERENCES.md#elapsed-time) |
| Custom sound | **A recorded sound per role, at its own base pitch**, with its pitch in Hz and its own length, from 5 ms to uncut; built-in sounds plus the user's own (My sounds). Replaces the synthesised tone. tickwave keeps nothing: the app reads each sound with `load()` and gives it, with its pitch and its length, to `setSound()`, which prepares it as soon as it changes, on the IO thread, so Play only starts. | [ADR-0027](adr/0027-custom-sound-recorded-sounds-and-my-sounds.md), [ADR-0028](adr/0028-sound-reaches-tickwave-decoded.md), [ADR-0029](adr/0029-custom-sound-length-per-role-to-uncut.md), [ADR-0031](adr/0031-sound-loaded-and-prepared-ahead.md) |
| Changing a sound's pitch | **Keeps its length**, with Signalsmith Stretch (MIT) and 30 ms blocks, copied into tickwave; three octaves either side of the sound's base. Rubber Band was not taken: it is GPL. | [ADR-0030](adr/0030-pitch-keeps-length-signalsmith-stretch.md) |
| What the engine plays | **The `Pattern` itself**, the same for both editors, with no compiled schedule; each click is placed from the last tempo change, exact and rounded down, so nothing drifts. | [ADR-0044](adr/0044-engine-plays-the-pattern-from-the-last-tempo-change.md), [ADR-0004](adr/0004-unified-bar-schedule.md) |
| Tempo changes while playing | **Apply at the next click**, at the distance of the new tempo from the last click that sounded, as the rhythm does; the phase within the bar is not kept. | [ADR-0043](adr/0043-tempo-changes-at-next-click-from-last-click.md), [ADR-0017](adr/0017-rhythm-changes-at-next-click.md) |
| Sound changes while playing | **Apply at the next start.** EN-4 covers BPM, beats per bar and subdivision only; the rhythm changes at the next click ([ADR-0017](adr/0017-rhythm-changes-at-next-click.md)). | [ADR-0018](adr/0018-sound-changes-at-next-start.md) |
| Counters and elapsed time after a stop | **Reset by default**; a preference keeps their final values until the next Play. One switch for the three. | [PREFERENCES.md](PREFERENCES.md#keep-after-stop) |
| Who works out what is seen while playing | **The app's visual render, not the engine.** tickwave makes sound only and marks the frame from which each change holds; the output says which frame is being heard; `tickwave_sync`, a library beside tickwave, says where the music is at that frame; lights, counters, times and the count-in on screen are worked out from that position. | [ADR-0021](adr/0021-sound-only-engine.md), [ADR-0045](adr/0045-tickwave-sync-says-where-the-music-is.md), [ENGINE.md §7](ENGINE.md) |
| Sound previews | **tickwave plays them, only while stopped**, with `preview(sound, type)`, so they are mixed and panned like the metronome. Opening Preferences or Sound settings stops playback, and so does switching between the Metronome and Pattern tabs; the mixer auditions only while stopped. | [ADR-0023](adr/0023-previews-only-while-stopped.md) |
| Text size | **The app's own sizes, on every platform.** The system's and the browser's text size is not followed; the display size and the browser's zoom, which enlarge the whole screen, still work. | [ADR-0051](adr/0051-text-keeps-its-own-sizes.md) |
| Browser zoom | **Up to 200 %, WCAG 2.2 AA, on the web.** On a short window the Metronome and Pattern tabs keep the tabs and the bar in place: the stage shrinks to the middle, no light or cell below 24 px (44 px by touch), and what still does not fit scrolls in the middle. 1.4.10 Reflow (400 %, 320 px wide) is a known exception. | [ADR-0052](adr/0052-web-wcag-aa-zoom-to-200-middle-scrolls.md) |
| Beat lights without colour | **Accented and normal differ by colour alone**, every light a filled circle; muted has its icon, and the screen reader says each state. On the web, a second known exception: 1.4.1 Use of Color. | [ADR-0056](adr/0056-accented-and-normal-lights-differ-by-colour-alone.md) |
| Screen readers and the keyboard | **The same words and order on the three platforms**, the words in `en.json`; every control reached with Tab and a visible focus; the same keys on Android and the web, under one switch, Keyboard and pedals, on by default on the web; Shift and the arrows for the tempo; Menu › General lists the keys in use, and `?` on the web. While playing the reader announces what changes, by the person or by the app (the trainer, live mode, the timer), never the beat. | [ADR-0053](adr/0053-screen-readers-and-the-keyboard.md) |
| Languages | **English only in this version**, on the three platforms. The other seven planned languages come in a later version. The texts are written once for the three apps, in `apps/shared/strings/`, and `generate.py` writes Android's and iOS's files from them. | [NF-7](#15-non-functional), [ADR-0050](adr/0050-one-source-of-strings-for-the-three-apps.md) |
| Playing over music | **The metronome plays over a music app and keeps its buttons on the lock screen**: on Android a normal notification, not a media one, with −5 · Pause · +5 and Stop; on iOS a Live Activity, in place of Now Playing; the web's Media Session as it is. *Ignore audio focus* on by default; the music keeps its player and its headphone buttons. Before, a media notification and Now Playing, which gave way to the music. | [ADR-0064](adr/0064-play-over-music-normal-notification-live-activity.md) |

## Open questions

1. ~~**Tablet and landscape layouts**~~ — Resolved: none in this version; phones portrait only,
   large screens the portrait layout in a centred column, on 2026-11-26
   ([ADR-0036](adr/0036-portrait-only-centred-column-on-large-screens.md)).
2. ~~**Licence**~~ — Resolved: Apache-2.0, confirmed on 2026-11-26
   ([ADR-0013](adr/0013-open-source-and-licensing.md)).
