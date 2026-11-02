# Metronomy — Requirements

Reverse-engineered requirements for an Android metronome app modelled on
**Metronome Beats / Metronome Beats Pro** by Stonekick.

**Sources**
- User guide — https://stonekick.com/metronome_guide.html
- Product page — https://stonekick.com/metronome.html
- Export guide — https://stonekick.com/metronome/exportingsetlists.html
- Time signature article — https://stonekick.com/blog/metronome-beats-different-time-signaturebeat-combinations
- Free changelog — https://stonekick.com/metronome_changelog.html (v1.1.5 → v7.0.0)
- Pro changelog — https://stonekick.com/metronomepro_changelog.html
- FAQ — https://stonekick.com/faq.html
- Play listing — `com.andymstone.metronome`

**Companion documents**
[FEATURES.md](FEATURES.md) (what the original does) · [DOMAIN.md](DOMAIN.md) (vocabulary and model) ·
[ENGINE.md](ENGINE.md) (audio contract) · [DATA-FORMAT.md](DATA-FORMAT.md) · [UI-SPEC.md](UI-SPEC.md) ·
[TESTING.md](TESTING.md) · [adr/](adr/) (decisions). Index: [README.md](README.md).

**Legend**
Priority: **P0** = MVP, must ship first · **P1** = core parity · **P2** = full parity · **P3** = nice-to-have / late

There is no paid tier. Every requirement below ships to every user — see [ADR-0011](adr/0011-no-paid-tier.md).
Where the original gated a feature behind Pro, that is recorded in [FEATURES.md](FEATURES.md), not here.

---

## 1. Core timing engine

| ID | Requirement | Details / acceptance criteria | Pri |
|---|---|---|---|
| EN-1 | Sample-accurate scheduling | Beats scheduled on the audio clock (frame counts), never on `Handler`/`postDelayed`. No cumulative drift: ≤1 ms deviation over 10 min at any tempo. | P0 |
| EN-2 | Low-latency output | `AudioTrack` with `PERFORMANCE_MODE_LOW_LATENCY` at the device's native sample rate. Target 30–40 ms play-press-to-first-click at the default buffer. Latency is not accuracy — see ENGINE.md §6. Source: changelog 6.14.0 "Added low latency audio". | P1 |
| EN-3 | Pure Kotlin engine | No NDK, no C++. Render loop allocates nothing after warm-up (enforced by test), reads an immutable config snapshot per block, blocks only on the sink write. `:core:engine` has no `android.*` dependency. See [ADR-0001](adr/0001-pure-kotlin-audio-engine.md), [ADR-0005](adr/0005-engine-module-has-no-android.md). | P0 |
| EN-4 | Live parameter changes | Changing BPM, beats/bar, subdivision or sound while playing takes effect without stopping, stuttering or losing phase. Source: changelog 2.0.3. | P0 |
| EN-5 | Manual latency offset | Preference to nudge audio output latency (± ms) so visuals and sound line up on laggy devices. Source: changelog 4.7.0. | P2 |
| EN-6 | First-beat integrity | First beat after play must never be clipped or muffled. Source: bugs fixed in 4.6.0 and 6.8.1. | P0 |
| EN-7 | Glitch-free pause/resume | Pausing at the exact instant of a beat must not leave the timer counting or double-fire. Source: bug 6.10.1. | P1 |

## 2. Tempo control

| ID | Requirement | Details / acceptance criteria | Pri |
|---|---|---|---|
| TP-1 | BPM range | 1–300 BPM by default; preference raises ceiling to 900 BPM. Min is 1 BPM (changelog 2.0.0), max 300 → 900 (1.2.3 / 4.0.0). | P0 |
| TP-2 | Rotary wheel input | Drag-a-wheel control as the primary tempo input, with inertia. | P0 |
| TP-3 | Slider input | Horizontal slider for coarse sweeps across the range. | P1 |
| TP-4 | Nudge buttons | −1 / +1 and −5 / +5 buttons, readable at a glance, one-handed reach. Source: 4.3.0 restyle. | P0 |
| TP-5 | Numeric entry | Long-press the wheel (or BPM readout) to type an exact BPM. Must not crash on absurd input. Source: 4.2.0 + crash fix 4.4.0. | P1 |
| TP-6 | Tap tempo | Dedicated tap area averages recent taps into a BPM. | P0 |
| TP-7 | Tap-to-start | Tapping tempo while stopped starts the metronome; preference to disable this. Source: 5.2.0, 5.2.1. | P2 |
| TP-8 | Tap-to-realign | Tapping while playing re-aligns beat phase to the taps. Source: 5.2.0. | P2 |
| TP-9 | Tempo % buttons | After play, beat/bar controls swap for percentage buttons (e.g. 50/75/90/100%) that scale the tempo for slow practice. Swipe left/right toggles between the two control sets. | P1 |
| TP-10 | Editable % values | The user can change which percentages the buttons use. Source: 4.4.0. | P2 |
| TP-11 | Italian tempo markings | Display Largo / Adagio / Andante / Allegro / Vivace / Presto etc. next to the BPM. | P2 |

## 3. Metre, beats and subdivisions

| ID | Requirement | Details / acceptance criteria | Pri |
|---|---|---|---|
| ME-1 | Beats per bar | 1–16 beats per bar, set by −/+ steppers. Must work correctly at 1 beat/bar (crash fixed in 3.0.1; animation smoothed in 6.12.0). | P0 |
| ME-2 | Clicks per beat | Subdivisions 1–16 clicks per beat, with a distinct subdivision sound. | P0 |
| ME-3 | Time-signature agnostic model | No assumption that a beat is a crotchet. The user supplies BPM + beats/bar + subdivision, which must express 4/4, 6/8 (both quaver-beat and dotted-crotchet-beat readings), 5/4, 7/8, compound and odd metres. | P0 |
| ME-4 | In-app guidance | Help text / link explaining how to map a written time signature onto BPM + beats/bar + subdivision (the single most common support question). | P2 |
| ME-5 | Per-beat accent cycle | Tapping a beat light cycles **accented → normal → muted**, with distinct colours (original: orange / yellow / off). Source: guide FAQ, changelogs 3.0.0 and 3.1.0. | P0 |
| ME-6 | Beats/bar is audible only via accents | Changing beats/bar changes the audible rhythm only when accenting is on — document this, don't "fix" it. Source: guide FAQ. | P1 |

## 4. Modes

Three: standard, advanced rhythms, polyrhythms. **The drum machine is out of scope** —
see [FEATURES.md §15](FEATURES.md).


| ID | Requirement | Details / acceptance criteria | Pri |
|---|---|---|---|
| MO-1 | Mode switcher | Icon row at the top of the main screen switches between the three modes; a dropdown replaces it on narrow screens. Source: 6.6.0. | P0 |
| MO-2 | Standard metronome | Beat lights + animation, accents, subdivisions. The default mode. | P0 |
| MO-3 | Advanced rhythms | Grid editor for user-programmed patterns within the bar (e.g. swing). Opened by tapping the pattern visual at the top of the main screen. Each cell = one subdivision slot, assignable a sound/accent or silence. Source: 5.0.0, 6.0.0. | P1 |
| MO-4 | Polyrhythm generator | User picks two (or more) beat counts; app generates and plays the composite rhythm, with each voice distinguishable. Source: 6.0.0. | P1 |

## 5. Visual feedback

| ID | Requirement | Details / acceptance criteria | Pri |
|---|---|---|---|
| VI-1 | Beat lights | One light per beat in the bar, lit in sequence; doubles as the accent/mute control (see ME-5). | P0 |
| VI-2 | Beat animation | Smooth pendulum/pulse animation synced to audio, including the 1-beat-per-bar case. Source: 6.12.0. | P0 |
| VI-3 | Animation cutoff | Preference to hide the animation above a user-set BPM threshold (slider; default 300). Source: 1.2.3. | P2 |
| VI-4 | Full-screen flash | Preference to flash the whole screen on the beat — red/yellow — and it must work in live mode and song mode too. Source: 3.4.0, 6.12.0, 6.13.0. | P2 |
| VI-5 | Silent operation | Sound can be muted entirely and the app used on visual cues alone. | P0 |
| VI-6 | Light & dark themes | Material 3 theming, dynamic colour, follows system setting. Source: 6.9.0, 7.0.0. | P1 |
| VI-7 | Large-font support | Layout survives "large"/"huge" system font sizes. Source: 1.2.3. | P2 |

## 6. Speed trainer

| ID | Requirement | Details / acceptance criteria | Pri |
|---|---|---|---|
| ST-1 | Progressive tempo change | Increase **or** decrease BPM by a step every N bars. Source: 2.3.0, 2.3.2. | P1 |
| ST-2 | Time-based stepping | Alternative trigger: step every N seconds; must keep working when a bar is shorter than 1 s (bug 3.7.1). | P2 |
| ST-3 | Min/max bounds | Typed min and max BPM fields (not slider-only). Source: 3.2.0. | P1 |
| ST-4 | Ramp up then down | Option to climb to the max tempo and then come back down. Source: 3.3.0. | P2 |
| ST-5 | Discoverability | Trainer icon sits beside Play and shows an obvious active state — "my BPM keeps changing by itself" is a top FAQ. | P1 |
| ST-6 | Saved exercises | Save trainer configurations as reusable exercises, editable after the fact (incl. "increase over"), with bulk delete. Source: 5.5.0, 6.12.0 bugfix. | P2 |
| ST-7 | Randomised muting | Mute randomly chosen bars or beats to test internal time; allow multi-select of what to mute. Source: 4.5.0, 6.5.0. | P2 |

## 7. Timer and count-in

| ID | Requirement | Details / acceptance criteria | Pri |
|---|---|---|---|
| TM-1 | Stop after N bars | Hourglass icon opens timer settings; metronome stops after the set bar count. | P1 |
| TM-2 | Stop after duration | Minutes/seconds variant. Source: 2.5.0. | P1 |
| TM-3 | Countdown display | Remaining bars/time shown on the main screen while the timer is armed. Source: 4.0.0, 4.3.0 fix. | P1 |
| TM-4 | Elapsed time | Option to display total playing time instead. Source: 4.2.0. | P2 |
| TM-5 | Count-in | Count-in configurable from the timer or speed-trainer screen; the timer button flashes during the count-in. Count-in measured in bars or beats. Source: 4.2.0, 6.7.0, 6.13.0. | P1 |
| TM-6 | Pause | Pause button available on the timer whenever playing, even with no timer set. Source: 4.8.0, 4.9.0. | P1 |
| TM-7 | Timer in song mode | Timer and count-in also available in song mode and shown in live mode. Source: 4.2.0, 4.9.0. | P2 |
| TM-8 | Bar & beat counters | Preference-enabled counters showing current beat in bar and total bars played, with optional auto-reset after N bars (must reject 0). Source: guide, crash fix 3.2.0. | P2 |

## 8. Sound design

| ID | Requirement | Details / acceptance criteria | Pri |
|---|---|---|---|
| SN-1 | Preset sound sets | A library of click/sound setups (wood block, beep, cowbell, hi-hats, kick+snare, djembe…). Source: 2.2.0, 4.7.0, 6.11.0. | P0 |
| SN-2 | Custom sounds | User-built setups: per-role pitch (accent / beat / subdivision) and sound length. | P1 |
| SN-3 | Mixer | Per-click-type volume faders (accent / beat / subdivision); tap a name to audition. Source: 6.5.0. | P2 |
| SN-4 | Master volume | In-app volume independent of system volume, allowing **>100%** boost. Source: 2.6.0, 6.8.1. | P1 |
| SN-5 | Mute toggle | One-tap sound off/on from the main screen. | P0 |
| SN-6 | Stereo panning | Preference to pan output left / centre / right (practising with one ear free). Must not break sound previews in editors. Source: 4.7.0, bug 6.9.0. | P2 |
| SN-7 | Audio export | Export a beat pattern as an audio file. Source: 6.9.0. | P3 |
| SN-8 | Haptic / wearable pulse | Support a vibration-only mode and the Peterson BodyBeat Pulse Solo (hide sound screens in that mode). Source: 3.5.1, 6.6.2. | P3 |

## 9. Presets, songs, setlists

| ID | Requirement | Details / acceptance criteria | Pri |
|---|---|---|---|
| PR-1 | Save preset | Save icon at the top of the main screen stores the full current state (tempo, metre, subdivision, accents, sound, mode, trainer/timer settings) under a name. | P1 |
| PR-2 | Songs | A song is an ordered list of sections, each a preset + a duration in bars — e.g. 4 bars @ 60 BPM then 8 bars @ 120 BPM. Sections must tolerate very large bar counts (>100,000) and reject/handle zero-length. Source: guide, bugs 4.3.1, 4.4.0, 6.7.0. | P1 |
| PR-3 | Setlists | Ordered collections of presets and/or songs, played one after another. | P1 |
| PR-4 | Live mode | Tap a setlist name to open gig view: large controls, back/forward stepping through items, current row highlighted, items tappable, long-press to edit in place. Source: guide, 6.2.0, 6.9.0. | P1 |
| PR-5 | Navigation | Bottom tabs for Presets / Setlists / Songs on phones; a permanent setlist panel on large screens. Source: guide, 4.2.0, 6.0.4. | P1 |
| PR-6 | List management | Swipe to delete items from songs and setlists (incl. the last item); copy presets, songs and setlists; bulk delete; edit/delete/copy actions in an overflow context menu; search when adding items; create a preset inline while editing a song/setlist. Source: 4.5.0, 4.8.0, 5.0.0, 5.5.0, 6.9.0. | P2 |
| PR-7 | Loop playback | Loop a song on playback. Source: 4.3.0. | P2 |
| PR-8 | Scroll position | List scroll position survives app switching. Source: 4.5.0. | P3 |
| PR-9 | Percentage controls in song mode | Tempo % buttons available on the song playback screen, matching the preference values. Source: 5.0.0, 5.1.2. | P2 |

## 10. Background playback and system integration

| ID | Requirement | Details / acceptance criteria | Pri |
|---|---|---|---|
| BG-1 | Keeps playing on exit | Metronome continues when the app is backgrounded, so the user can read sheet music in another app. Foreground service + notification. Source: 2.4.0. | P0 |
| BG-2 | Rich notification | Notification shows current BPM with stop and next/previous (or ±5) controls, so tempo can change from the lock screen. Styled to match the system. Source: 3.7.0. | P1 |
| BG-3 | Stop on screen lock | Preference, **on** by default; unticking keeps playback through a lock. Source: 2.0.0, 2.5.0. | P1 |
| BG-4 | Keep screen awake | Preference to hold the screen unlocked while playing. | P1 |
| BG-5 | Ignore audio focus | Preference to keep clicking while other apps make sound; release focus when stopped. Document the OEM "protected apps" caveat. Source: 2.4.1, 5.1.0, FAQ. | P1 |
| BG-6 | Survives being killed | Sound must stop if the app is killed by OEM battery optimisation; service stays foregrounded when stopped via notification or pedal so it isn't reaped. Source: 4.5.0, 5.1.0. | P1 |
| BG-7 | Media button control | Respond to headphone/Bluetooth play-stop buttons; preference to disable. Source: 3.1.0, 3.3.0. | P2 |
| BG-8 | Split-screen | Works in multi-window. Source: 4.1.0. | P3 |
| BG-9 | Orientation | Free rotation on all devices; dedicated phone landscape layout; tablet preference for forced portrait/landscape. State (incl. BPM multiplier) must survive rotation and lock/unlock. Source: 1.2.0, 4.0.0, 4.9.0, bugs 4.6.0, 6.0.9. | P1 |

## 11. External control

| ID | Requirement | Details / acceptance criteria | Pri |
|---|---|---|---|
| EX-1 | Bluetooth pedals | Accept arrow-key, space/enter, d-pad and page-up/down events to start/stop and step through setlist items in live mode. Toggle in Preferences. Source: guide, 6.1.0, 6.8.0. | P2 |
| EX-2 | Custom key mapping | User-definable mapping from key events to actions. Source: 7.0.0. | P3 |
| EX-3 | MIDI control | Control the metronome from a MIDI device. Source: 7.0.0. | P3 |

## 12. Data portability and sync

| ID | Requirement | Details / acceptance criteria | Pri |
|---|---|---|---|
| DP-1 | Export | **Export** in the main menu: multi-select presets/setlists, produce a single `.mbeats` file, hand it to the Android share sheet (mail, Bluetooth, Drive, Dropbox, …). | P2 |
| DP-2 | Import | Register the file type so opening a `.mbeats` attachment launches the app and imports; **Import** item in the side menu as a fallback. Source: guide, 5.1.0. | P2 |
| DP-3 | Safe import | No path traversal from file contents; no crash on malformed or oversized payloads. Source: security fix 4.6.2, crash fix 4.6.4. | P1 |
| DP-4 | Cross-platform import | Read files written by the iOS sibling app, including songs with huge section bar counts. Source: 6.7.0. | P3 |
| DP-5 | Account sync | Optional login that syncs presets/songs/setlists across devices. Source: 7.0.0. | P3 |
| DP-6 | Auto-save state | Current settings persist across app restarts with no explicit save. Reloading a preset must leave the UI controls consistent (bug 4.8.1). | P0 |

## 13. Preferences screen

| ID | Requirement | Details / acceptance criteria | Pri |
|---|---|---|---|
| SE-1 | Preference inventory | Preset sounds · custom sounds · raise max BPM to 900 · hide beat animation above X BPM · flash screen to beat · stop on screen lock · keep screen unlocked · ignore audio focus · hardware media controls · tablet portrait/landscape · bar & beat counters · Bluetooth pedal controls · panning · latency offset · show BPM in notification · disable start-from-tap-tempo · theme. | P1 |
| SE-2 | Grouping | Grouped into Sound, Visuals, Playback, Controls, Layout — not one flat list. | P2 |
| SE-3 | Long-press help | Press and hold any control or icon to get a description of what it does. Source: guide. | P2 |
| SE-4 | Onboarding | First-run flow introducing modes and the main controls. Source: 6.12.0. | P2 |
| SE-5 | Help page | Help/manual screen with video tutorial links and a feedback contact route. Source: 6.11.0, guide. | P2 |

## 14. Distribution and licensing

| ID | Requirement | Details / acceptance criteria | Pri |
|---|---|---|---|
| DI-1 | No monetisation | No ads, no billing, no in-app purchases, no paywalled features, no "lite" build. Nothing in the codebase branches on entitlement. | P0 |
| DI-2 | Open source | Public repository with `LICENSE`, `README`, `CONTRIBUTING` and CI green on every push. See [ADR-0013](adr/0013-open-source-and-licensing.md). | P1 |
| DI-3 | No tracking | No analytics SDK, no ad SDK, no attribution library, no silent crash reporting. The app issues no network requests. | P0 |
| DI-4 | F-Droid compatible | No proprietary dependencies and no anti-features, so the app can ship on F-Droid as well as Play. Reproducible build where practical. | P2 |
| DI-5 | Asset provenance | Every bundled sound and image is self-made, CC0, or under a licence compatible with the project licence, with its origin recorded in `ASSETS.md`. **Release blocker.** | P0 |
| DI-6 | Distinct identity | Our own name, icon, strings and assets. No Stonekick code, artwork, sound files, screenshots or marks. The clone is of the documented feature set only. | P0 |

## 15. Non-functional

| ID | Requirement | Details / acceptance criteria | Pri |
|---|---|---|---|
| NF-1 | Accuracy | Click positions computed in integer sample arithmetic from a musical index: error < 1 sample, non-accumulating, at every supported tempo and metre. No audible drift over 30 min at 1, 60, 300 and 900 BPM. Rounding must not shift effective BPM (bug 1.2.3). Proven by JVM unit test, not by ear — TESTING.md §2.1. | P0 |
| NF-2 | Startup | Cold start to a usable Play button < 1 s on mid-range hardware; play starts immediately on press (2.0.3). | P1 |
| NF-3 | Memory | Low footprint; sound banks loaded lazily. Source: 6.0.3. | P2 |
| NF-4 | Stability | Crash-free session rate > 99.5%. Known fragile areas from the original's history: 1 beat/bar, extreme typed numbers, zero-bar song sections, rotation inside editors, Android-version-specific dialog dismissal. | P0 |
| NF-5 | Compatibility | Target the current API level, **min API 26** (needed unconditionally for `PERFORMANCE_MODE_LOW_LATENCY` and `NotificationChannel` — [ADR-0012](adr/0012-minsdk-26.md)). Verified on Android 12–16 (the original logged compatibility work for 4.4, 8, 12, 14 and 16). | P1 |
| NF-6 | Accessibility | TalkBack labels on every control, 48 dp touch targets, no colour-only state (accent/mute must also differ in shape or icon). | P1 |
| NF-7 | Localisation | English first; structure for German, Spanish, French, Portuguese, Russian, Polish, Chinese — the languages the original ships. | P2 |
| NF-8 | Privacy | **No analytics, no trackers, no third-party SDKs, and no network requests at all.** No account, ever, for any feature that ships. A crash reporter, if added, is opt-in and self-hosted. Published privacy policy saying exactly this. | P0 |
| NF-9 | Offline | Full functionality with no network, except sync and store purchase. | P0 |

---

## Suggested MVP cut (P0 only)

Standard mode only: native Oboe engine, 1–300 BPM with wheel/±1/±5/tap tempo, 1–16 beats per bar,
1–16 clicks per beat, per-beat accent/mute cycle, beat lights + animation, preset sounds, mute toggle,
foreground-service background playback, auto-saved state, Material 3 light/dark.

Then: timer + count-in + speed trainer (P1) → advanced rhythms and polyrhythms (P1) →
presets/songs/setlists/live mode (P1) → export/import, pedals, extras (P2/P3).

## Decisions taken since the first draft

| Was open | Resolved | Where |
|---|---|---|
| Kotlin vs. C++ engine | **Pure Kotlin.** Accuracy comes from sample-domain scheduling, not the language; the arithmetic is verified exact, and a Kotlin engine is unit-testable with no device. | [ADR-0001](adr/0001-pure-kotlin-audio-engine.md), [ADR-0002](adr/0002-sample-domain-scheduling.md) |
| minSdk | **26**, so the low-latency path and notification channels are unconditional. | [ADR-0012](adr/0012-minsdk-26.md) |
| iOS later | Engine is pure Kotlin behind an `AudioSink` seam and the file format is platform-neutral, so the door stays open without paying for it now. | [ADR-0005](adr/0005-engine-module-has-no-android.md), [ADR-0010](adr/0010-json-mbeats-format.md) |

## Open questions

1. **Sound assets** (`DI-5`). With the drum machine gone this may drop to **zero files**:
   clicks are synthesised, with pitch and length as parameters (ENGINE.md §5). The only
   question left is whether the sampled timbres in `SN-1` — wood block, cowbell, hi-hat,
   djembe — are worth bundling samples for, or whether synthesised equivalents are good
   enough. If synthesised, the licensing blocker disappears entirely.
2. **Tablet and landscape layouts** — v1 or deferred? Specified in UI-SPEC.md §2.3–2.4 either way.
3. **Licence** — Apache-2.0 is the working default ([ADR-0013](adr/0013-open-source-and-licensing.md)).
   Free to change until the first outside contribution; costly afterwards.
