# Metronomy — Requirements

Requirements for an Android metronome app.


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
| EN-2 | Low-latency output | `AudioTrack` with `PERFORMANCE_MODE_LOW_LATENCY` at the device's native sample rate. Target 30–40 ms play-press-to-first-click at the default buffer. Latency is not accuracy — see ENGINE.md §6. | P1 |
| EN-3 | Pure Kotlin engine | No NDK, no C++. Render loop allocates nothing after warm-up (enforced by test), reads an immutable config snapshot per block, blocks only on the sink write. `:core:engine` has no `android.*` dependency. See [ADR-0001](adr/0001-pure-kotlin-audio-engine.md), [ADR-0005](adr/0005-engine-module-has-no-android.md). | P0 |
| EN-4 | Live parameter changes | Changing BPM, beats/bar, subdivision or sound while playing takes effect without stopping, stuttering or losing phase. | P0 |
| EN-5 | Manual latency offset | Preference to shift the visuals against the audio (± ms) so they line up on laggy outputs, remembered separately for the phone speaker, wired/USB and Bluetooth. | P2 |
| EN-6 | First-beat integrity | First beat after play must never be clipped or muffled. | P0 |
| EN-7 | Glitch-free pause/resume | Pausing at the exact instant of a beat must not leave the timer counting or double-fire. | P1 |

## 2. Tempo control

| ID | Requirement | Details / acceptance criteria | Pri |
|---|---|---|---|
| TP-1 | BPM range | 1–300 BPM by default; preference raises ceiling to 900 BPM. Min is 1 BPM, max 300 → 900. | P0 |
| TP-3 | Slider input | Horizontal slider for coarse sweeps across the range. | P1 |
| TP-4 | Nudge buttons | −1 / +1 and −5 / +5 buttons flanking the BPM readout, readable at a glance, one-handed reach. These are the primary tempo input. | P0 |
| TP-5 | Numeric entry | Long-press the BPM readout to type an exact BPM. Must not crash on absurd input. | P1 |
| TP-6 | Tap tempo | A Tap tempo button in the main screen's stats row averages recent taps into a BPM. | P0 |
| TP-7 | Tap-to-start | Tapping tempo while stopped starts the metronome; preference to disable this. | P2 |
| TP-8 | Tap-to-realign | Tapping while playing re-aligns beat phase to the taps. | P2 |
| TP-9 | Tempo % buttons | While playing, the stats row (Beats/bar, Clicks/beat, Tap tempo) is replaced by five percentage buttons — four editable, plus a fixed 100 % — that scale the tempo for slow practice; stopping brings the stats row back. A tap on a button changes the tempo at once, and the tempo slider animates to the new position. There is no swipe between the two rows. | P1 |
| TP-10 | Editable % values | The user can change the four editable percentages; 100 % is always there. | P2 |
| TP-11 | Italian tempo markings | Display Largo / Adagio / Andante / Allegro / Vivace / Presto etc. next to the BPM. | P2 |

## 3. Metre, beats and subdivisions

| ID | Requirement | Details / acceptance criteria | Pri |
|---|---|---|---|
| ME-1 | Beats per bar | 1–16 beats per bar, set by −/+ steppers. Must work correctly at 1 beat/bar. The beat lights keep 48 dp each: from 8 beats the row spans the full width, and above 8 it wraps to a second row (UI-SPEC §2.2). | P0 |
| ME-2 | Clicks per beat | Subdivisions 1–16 clicks per beat, with a distinct subdivision sound. | P0 |
| ME-3 | Time-signature agnostic model | No assumption that a beat is a crotchet. The user supplies BPM + beats/bar + subdivision, which must express 4/4, 6/8 (both quaver-beat and dotted-crotchet-beat readings), 5/4, 7/8, compound and odd metres. | P0 |
| ME-4 | In-app guidance | Help text / link explaining how to map a written time signature onto BPM + beats/bar + subdivision (the single most common support question). | P2 |
| ME-5 | Per-beat accent cycle | Tapping a beat light cycles **accented → normal → muted**, with distinct colours. Any beat can be accented. A new pattern accents beat 1; changing beats/bar keeps the state of the beats that remain, and new beats come in normal. | P0 |
| ME-6 | Beats/bar is audible only via accents | Changing beats/bar changes the audible rhythm only when at least one beat is accented or muted — document this, don't "fix" it. | P1 |

## 4. Modes

Two: standard and advanced rhythms. Polyrhythms are not a mode: a generator writes them into the
advanced grid (`MO-4`). **The drum machine is out of scope.**

| ID | Requirement | Details / acceptance criteria | Pri |
|---|---|---|---|
| MO-1 | Mode switcher | Bottom tabs switch between standard (Metronome tab) and advanced (Pattern tab). The main screen has no top bar and no mode row. The polyrhythm generator (`MO-4`) is opened by a button in the Pattern tab's action row (UI-SPEC §2.2). | P0 |
| MO-2 | Standard metronome | Beat lights + animation, accents, subdivisions. The default mode. | P0 |
| MO-3 | Advanced rhythms | Grid editor for user-programmed patterns within the bar (e.g. swing). Opened by tapping the advanced grid on the Pattern view, which takes the place of the beat lights. Three rows — the accent, beat and subdivision sounds — and one cell per subdivision slot; a cell plays any of the three sounds, several at once, or none. | P1 |
| MO-4 | Polyrhythm generator | The user picks two or three voices — 3 over 4, or 3 and 5 over 4 — and the app writes them into the advanced grid, each voice on its own sound, where they play and can be edited like any grid pattern. | P1 |

| MO-5 | Reset | The Reset button in the main screen's action row returns the active mode's pattern to its default (UI-SPEC §2.2). Tempo, volume, trainer and timer are not touched. No confirmation: a snackbar offers Undo. | P1 |

## 5. Visual feedback

| ID | Requirement | Details / acceptance criteria | Pri |
|---|---|---|---|
| VI-1 | Beat lights | One light per beat in the bar, lit in sequence; doubles as the accent/mute control (see ME-5). In advanced mode the grid takes their place (MO-3). | P0 |
| VI-2 | Beat animation | Smooth pendulum/pulse animation synced to audio, including the 1-beat-per-bar case. Placement on the main screen is open (UI-SPEC §12). | P0 |
| VI-3 | Animation cutoff | Preference to hide the animation above a user-set BPM threshold (slider; default 300). | P2 |
| VI-4 | Full-screen flash | Preference to flash the whole screen with the clicks. The user picks which of the three sounds flash — accent, beat, subdivision — and a colour for each, the same colours as the beat lights and the grid rows. It must work in live mode too. | P2 |
| VI-5 | Silent operation | Sound can be muted entirely and the app used on visual cues alone. | P0 |
| VI-6 | Light & dark themes | Material 3 theming, dynamic colour, follows system setting. | P1 |
| VI-7 | Large-font support | Layout survives "large"/"huge" system font sizes. | P2 |

## 6. Speed trainer

| ID | Requirement | Details / acceptance criteria | Pri |
|---|---|---|---|
| ST-1 | Progressive tempo change | Increase **or** decrease BPM by a step every N bars. | P1 |
| ST-2 | Time-based stepping | Alternative trigger: step every N seconds; must keep working when a bar is shorter than 1 s. | P2 |
| ST-3 | Min/max bounds | Typed min and max BPM fields (not slider-only). | P1 |
| ST-4 | Ramp up then down | Option to climb to the max tempo and then come back down. | P2 |
| ST-5 | Discoverability | Trainer icon sits beside Play and shows an obvious active state — "my BPM keeps changing by itself" is a top FAQ. | P1 |
| ST-7 | Randomised muting | Mute randomly chosen bars or beats to test internal time; allow multi-select of what to mute. | P2 |

## 7. Timer and count-in

| ID | Requirement | Details / acceptance criteria | Pri |
|---|---|---|---|
| TM-1 | Stop after N bars | Hourglass icon opens timer settings; metronome stops after the set bar count. | P1 |
| TM-2 | Stop after duration | Minutes/seconds variant. | P1 |
| TM-3 | Countdown display | Remaining bars/time shown on the main screen while the timer is armed. | P1 |
| TM-4 | Elapsed time | Preference-enabled display of the time played since Play, in the main screen's counters row and in live mode. Not on the timer button, which keeps the countdown (`TM-3`). The count-in and pauses are not counted; Stop returns it to 00:00 unless `TM-9` keeps it. | P2 |
| TM-5 | Count-in | Count-in configurable from the timer or speed-trainer screen; the timer button flashes during the count-in. Count-in measured in bars or beats. | P1 |
| TM-6 | Pause | Pause button available on the timer whenever playing, even with no timer set. | P1 |
| TM-7 | Timer in live mode | Timer status (remaining bars or time) shown in live mode. With the elapsed time on (`TM-4`), two times: the current song's, which restarts when the item changes, and the setlist's, which adds up every song played since live mode opened and survives stops. | P2 |
| TM-8 | Bar & beat counters | Preference-enabled counters showing current beat in bar and total bars played, with optional reset after N bars; 0, the default, means never. | P2 |
| TM-9 | Keep after stop | One preference for the counters (`TM-8`) and the elapsed time (`TM-4`): off, the default, a stop returns them to 1 and 00:00; on, they keep their final values until the next Play. Pausing keeps them either way. | P2 |

## 8. Sound design

| ID | Requirement | Details / acceptance criteria | Pri |
|---|---|---|---|
| SN-1 | Preset sound sets | A library of sound sets (wood block, beep, cowbell, hi-hats, kick+snare, djembe…). Each has exactly the three sounds the app uses — accent, beat, subdivision — told apart by pitch or timbre, not only by volume. | P0 |
| SN-2 | Custom sounds | User-built setups: per-role pitch (accent / beat / subdivision) and sound length. | P1 |
| SN-3 | Mixer | Per-click-type volume faders (accent / beat / subdivision); tap a name to audition. | P2 |
| SN-4 | Master volume | In-app volume independent of system volume, allowing **>100%** boost. One volume is shared by standard and advanced mode. | P1 |
| SN-5 | Mute toggle | Sound off/on from the Volume & mixer sheet, which the Volume button opens in both modes. The main screen has no separate mute button (UI-SPEC §2.2). | P0 |
| SN-6 | Stereo panning | Preference to pan output left / centre / right (practising with one ear free). Must not break sound previews in editors. | P2 |
| SN-7 | Audio export | Export a beat pattern as an audio file. | P3 |
| SN-8 | Haptic / wearable pulse | Support a vibration-only mode and wearable pulse hardware (hide sound screens in that mode). | P3 |

## 9. Presets and setlists

| ID | Requirement | Details / acceptance criteria | Pri |
|---|---|---|---|
| PR-1 | Save preset | Save button in the main screen's action row stores the current music and practice settings (tempo, metre, subdivision, accents, mode, count-in, trainer/timer settings) under a name. Sound, volume, mixer and pan are global and not saved in a preset. | P1 |
| PR-3 | Setlists | Ordered collections of presets, played one after another. | P1 |
| PR-4 | Live mode | Tap a setlist name to open gig view: large controls, back/forward stepping through items, current row highlighted, items tappable, long-press to edit in place. | P1 |
| PR-5 | Navigation | A Library tab in the bottom bar. On phones, Presets and Setlists are two tabs at the top of Library; on large screens, a permanent setlist panel. | P1 |
| PR-6 | List management | Swipe to delete items from setlists (incl. the last item); copy presets and setlists; bulk delete; edit/delete/copy actions in an overflow context menu; search when adding items; create a preset inline while editing a setlist. | P2 |
| PR-8 | Scroll position | List scroll position survives app switching. | P3 |
## 10. Background playback and system integration

| ID | Requirement | Details / acceptance criteria | Pri |
|---|---|---|---|
| BG-1 | Keeps playing on exit | Metronome continues when the app is backgrounded, so the user can read sheet music in another app. Foreground service + notification. | P0 |
| BG-2 | Rich notification | Notification shows current BPM with stop and next/previous (or ±5) controls, so tempo can change from the lock screen. Styled to match the system. | P1 |
| BG-3 | Stop on screen lock | Preference, **on** by default; unticking keeps playback through a lock. | P1 |
| BG-4 | Keep screen awake | Preference to hold the screen unlocked while playing. | P1 |
| BG-5 | Ignore audio focus | Preference to keep clicking while other apps make sound; release focus when stopped. Document the OEM "protected apps" caveat. | P1 |
| BG-6 | Survives being killed | Sound must stop if the app is killed by OEM battery optimisation; service stays foregrounded when stopped via notification or pedal so it isn't reaped. | P1 |
| BG-7 | Media button control | Respond to headphone/Bluetooth play-stop buttons; preference to disable. | P2 |
| BG-8 | Split-screen | Works in multi-window. | P3 |
| BG-9 | Orientation | Free rotation on all devices; dedicated phone landscape layout; tablet preference for forced portrait/landscape. State (incl. BPM multiplier) must survive rotation and lock/unlock. | P1 |

## 11. External control

| ID | Requirement | Details / acceptance criteria | Pri |
|---|---|---|---|
| EX-1 | Bluetooth pedals | Accept arrow-key, space/enter, d-pad and page-up/down events to start/stop and step through setlist items in live mode. Toggle in Preferences. | P2 |
| EX-2 | Custom key mapping | User-definable mapping from key events to actions. | P3 |
| EX-3 | MIDI control | Control the metronome from a MIDI device. | P3 |

## 12. Data portability and sync

| ID | Requirement | Details / acceptance criteria | Pri |
|---|---|---|---|
| DP-1 | Export | **Export** in the Menu tab: multi-select presets/setlists, produce a single `.metronomy` file, hand it to the Android share sheet (mail, Bluetooth, Drive, Dropbox, …). | P2 |
| DP-2 | Import | Register the file type so opening a `.metronomy` attachment launches the app and imports; **Import** item in the Menu tab as a fallback. | P2 |
| DP-3 | Safe import | No path traversal from file contents; no crash on malformed or oversized payloads. | P1 |
| DP-4 | Cross-platform import | Read files written by the iOS sibling app. | P3 |
| DP-5 | Account sync | Optional login that syncs presets/setlists across devices. | P3 |
| DP-6 | Auto-save state | Current settings persist across app restarts with no explicit save. Reloading a preset must leave the UI controls consistent. | P0 |

## 13. Preferences screen

| ID | Requirement | Details / acceptance criteria | Pri |
|---|---|---|---|
| SE-1 | Preference inventory | Every preference in [PREFERENCES.md](PREFERENCES.md), which is the inventory: what each one does, where it appears and how it behaves. Names, types and defaults are in DATA-FORMAT.md §3. | P1 |
| SE-2 | Grouping | Grouped into Sound, Visuals, Playback, Controls, Layout — not one flat list. | P2 |
| SE-3 | Long-press help | Press and hold any control or icon to get a description of what it does. | P2 |
| SE-4 | Onboarding | First-run flow introducing modes and the main controls. | P2 |
| SE-5 | Help page | Help/manual screen with a feedback contact route. No video tutorials. | P2 |

## 14. Distribution and licensing

| ID | Requirement | Details / acceptance criteria | Pri |
|---|---|---|---|
| DI-1 | No monetisation | No ads, no billing, no in-app purchases, no paywalled features, no "lite" build. Nothing in the codebase branches on entitlement. | P0 |
| DI-2 | Open source | Public repository with `LICENSE`, `README`, `CONTRIBUTING` and CI green on every push. See [ADR-0013](adr/0013-open-source-and-licensing.md). | P1 |
| DI-3 | No tracking | No analytics SDK, no ad SDK, no attribution library, no silent crash reporting. The app issues no network requests. | P0 |
| DI-4 | F-Droid compatible | No proprietary dependencies and no anti-features, so the app can ship on F-Droid as well as Play. Reproducible build where practical. | P2 |
| DI-5 | Asset provenance | Every bundled sound and image is self-made, CC0, or under a licence compatible with the project licence, with its origin recorded in `ASSETS.md`. **Release blocker.** | P0 |
| DI-6 | Distinct identity | Our own name, icon, strings and assets. No code, artwork, sound files, screenshots or marks from any other app. | P0 |

## 15. Non-functional

| ID | Requirement | Details / acceptance criteria | Pri |
|---|---|---|---|
| NF-1 | Accuracy | Click positions computed in integer sample arithmetic from a musical index: error < 1 sample, non-accumulating, at every supported tempo and metre. No audible drift over 30 min at 1, 60, 300 and 900 BPM. Rounding must not shift effective BPM. Proven by JVM unit test, not by ear — TESTING.md §2.1. | P0 |
| NF-2 | Startup | Cold start to a usable Play button < 1 s on mid-range hardware; play starts immediately on press. | P1 |
| NF-3 | Memory | Low footprint; sound banks loaded lazily. | P2 |
| NF-4 | Stability | Crash-free session rate > 99.5%. Known fragile areas: 1 beat/bar, extreme typed numbers, rotation inside editors, Android-version-specific dialog dismissal. | P0 |
| NF-5 | Compatibility | Target the current API level, **min API 26** (needed unconditionally for `PERFORMANCE_MODE_LOW_LATENCY` and `NotificationChannel` — [ADR-0012](adr/0012-minsdk-26.md)). Verified on Android 12–16. | P1 |
| NF-6 | Accessibility | TalkBack labels on every control, 48 dp touch targets, no colour-only state (accent/mute must also differ in shape or icon). | P1 |
| NF-7 | Localisation | Eight languages: English (`en`, default and fallback), Spanish (`es`), German (`de`), French (`fr`), Portuguese — Brazil (`pt-BR`), Japanese (`ja`), Italian (`it`), Russian (`ru`). All eight are declared in the app's locale config so they appear in the Android 13+ per-app language setting. The app follows the system language; there is no in-app language picker and no preference key for it. | P2 |
| NF-8 | Privacy | **No analytics, no trackers, no third-party SDKs, and no network requests at all.** No account, ever, for any feature that ships. A crash reporter, if added, is opt-in and self-hosted. Published privacy policy saying exactly this. | P0 |
| NF-9 | Offline | Full functionality with no network, except sync and store purchase. | P0 |

---

## Suggested MVP cut (P0 only)

Standard mode only: native Oboe engine, 1–300 BPM with ±1/±5, slider and tap tempo, 1–16 beats per bar,
1–16 clicks per beat, per-beat accent/mute cycle, beat lights + animation, preset sounds, mute toggle,
foreground-service background playback, auto-saved state, Material 3 light/dark.

Then: timer + count-in + speed trainer (P1) → advanced rhythms and polyrhythms (P1) →
presets/setlists/live mode (P1) → export/import, pedals, extras (P2/P3).

## Decisions taken since the first draft

| Was open | Resolved | Where |
|---|---|---|
| Kotlin vs. C++ engine | **Pure Kotlin.** Accuracy comes from sample-domain scheduling, not the language; the arithmetic is verified exact, and a Kotlin engine is unit-testable with no device. | [ADR-0001](adr/0001-pure-kotlin-audio-engine.md), [ADR-0002](adr/0002-sample-domain-scheduling.md) |
| minSdk | **26**, so the low-latency path and notification channels are unconditional. | [ADR-0012](adr/0012-minsdk-26.md) |
| iOS later | Engine is pure Kotlin behind an `AudioSink` seam and the file format is platform-neutral, so the door stays open without paying for it now. | [ADR-0005](adr/0005-engine-module-has-no-android.md), [ADR-0010](adr/0010-json-metronomy-format.md) |
| Songs and saved speed-trainer exercises | **Out of scope.** Setlists hold presets only; there is no song mode, no song sections and no saved exercises. | — |
| Sound: per preset or global | **Global.** Sound set, custom sound, mixer, volume and pan apply to the whole app; a preset keeps the music and the practice settings. | [PREFERENCES.md](PREFERENCES.md) |
| Number of tempo % buttons | **Five**: four editable, plus a fixed 100 %. | [PREFERENCES.md](PREFERENCES.md) |
| Hiding the tempo slider (`TP-12`) | **Dropped.** The slider is always shown, so `TP-12` is a gap. | [UI-SPEC.md §2.2](UI/UI-SPEC.md) |
| Where the tempo % buttons go | **In place of the stats row while playing**, with no swipe. A tap animates the tempo slider to the new tempo. | [UI-SPEC.md §2.2](UI/UI-SPEC.md) |
| Scope of the latency offset | **One value per output type**: phone speaker, wired/USB, Bluetooth. | [PREFERENCES.md](PREFERENCES.md) |
| Sounds in the app | **Three**, app-wide: accent, beat, subdivision. Sound sets, Custom, the mixer, the flash colours and the advanced grid's rows all use those three. | [DOMAIN.md §3](DOMAIN.md) |
| Advanced grid and polyrhythms | **A cell plays any combination of the three sounds.** Polyrhythms are a generator that writes two or three voices into the grid, not a mode. | [DOMAIN.md §5](DOMAIN.md) |
| Sound assets (`DI-5`) | **WAV files rendered by a script in the repository**, three per set, at 44.1 and 48 kHz. Self-made, so `DI-5` is met by construction. Custom sounds are synthesised in the app. | [ENGINE.md §5](ENGINE.md), [ADR-0013](adr/0013-open-source-and-licensing.md) |
| Where navigation and the main controls go | **Bottom bar** with Metronome, Pattern, Library and Menu tabs. No top app bar and no mode row. Presets and setlists are the two tabs of Library. | [ADR-0014](adr/0014-bottom-bar-navigation.md), [UI-SPEC.md §2.2](UI/UI-SPEC.md) |
| Tempo input | The ±1 / ±5 buttons and the slider. The wheel (`TP-2`) is dropped, so `TP-2` is a gap. The main screen has no flash or mute shortcut. | [UI-SPEC.md §2.2](UI/UI-SPEC.md) |
| Where elapsed time goes | **A preference**, beside the counters in the Visuals group, and shown in the counters row. The timer button shows only the countdown. Played time only: no count-in, no pauses; Stop returns it to 00:00. | [PREFERENCES.md](PREFERENCES.md#elapsed-time) |
| Counters and elapsed time after a stop | **Reset by default**; a preference keeps their final values until the next Play. One switch for the three. | [PREFERENCES.md](PREFERENCES.md#keep-after-stop) |

## Open questions

1. **Tablet and landscape layouts** — v1 or deferred? Specified in UI-SPEC.md §2.3–2.4 either way.
2. **Licence** — Apache-2.0 is the working default ([ADR-0013](adr/0013-open-source-and-licensing.md)).
   Free to change until the first outside contribution; costly afterwards.
