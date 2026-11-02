# Feature catalogue — Metronome Beats (the original)

What the app we are cloning actually does, where each feature came from, and what thirteen
years of its changelog reveals that the user guide does not.

**This document is descriptive, not normative.** It records the source app.
[REQUIREMENTS.md](REQUIREMENTS.md) decides what *we* build.

Sources: the [user guide](https://stonekick.com/metronome_guide.html), the
[free](https://stonekick.com/metronome_changelog.html) and
[Pro](https://stonekick.com/metronomepro_changelog.html) changelogs (v1.1.5, Oct 2012 →
v7.0.0, Dec 2025), the [export guide](https://stonekick.com/metronome/exportingsetlists.html),
the [time-signature article](https://stonekick.com/blog/metronome-beats-different-time-signaturebeat-combinations),
the [FAQ](https://stonekick.com/faq.html) and the Play listing for `com.andymstone.metronome`.

> Version dates are as published. The changelog's own ordering is inconsistent in places —
> 6.11.0 and 6.13.0 share a date, 6.12.0 is dated after both, and 7.0.0 is dated before
> 6.14.6. Treat version numbers as the ordering, not dates.

---

## 1. Tempo

| ID | Feature | Detail | Since |
|---|---|---|---|
| F-001 | BPM range 1–300 | Max was 300 from 1.2.3; min dropped to 1 in 2.0.0 | 1.2.3 / 2.0.0 |
| F-002 | Max BPM up to 900 | User-configurable ceiling in preferences | 4.0.0 |
| F-003 | Tempo wheel | Redesigned with the buttons in the 4.2.0 interface update | ≤1.1.5 / 4.2.0 |
| F-004 | ±1 and ±5 buttons | Restyled for legibility in 4.3.0 | ≤1.1.5 / 4.3.0 |
| F-005 | Slider | — | ≤1.1.5 |
| F-006 | Type a BPM | Long-press the wheel | 4.2.0 |
| F-007 | Tap tempo | — | ≤1.1.5 |
| F-008 | Tap to start | Tapping tempo starts playback; disableable from 5.2.1 | 5.2.0 |
| F-009 | Tap to re-align | Tapping while running aligns the beat to the taps | 5.2.0 |
| F-010 | Tempo % buttons | Practice at a fraction of tempo; swipe to reveal | ~5.0.0 |
| F-011 | Editable % values | Pro | 4.4.0 |
| F-012 | Italian tempo markings | Largo … Presto | listing |

## 2. Metre and subdivision

| ID | Feature | Detail | Since |
|---|---|---|---|
| F-020 | Beats per bar 1–16 | Raised to 16 in 1.2.3 | 1.2.3 |
| F-021 | Clicks per beat | Up to 16 | ≤1.1.5 |
| F-022 | No assumed note value | The user supplies BPM + beats/bar + subdivision, so any time signature works | by design |
| F-023 | Per-beat accent | Tap a light to accent | 3.0.0 |
| F-024 | Per-beat mute | Third state on the same control | 3.1.0 |

## 3. Modes

| ID | Feature | Detail | Since | Tier |
|---|---|---|---|---|
| F-030 | Standard metronome | — | ≤1.1.5 | Free |
| F-031 | Advanced rhythms | Own beat patterns, e.g. swing. Separate screen in 5.0.0, folded into the main screen in 6.0.0 | 5.0.0 | Free |
| F-032 | Polyrhythm generator | Choose beat counts, app generates the rhythm | 6.0.0 | Free |
| F-038 | Mode switcher at top | Replaced a dropdown on larger screens | 6.6.0 | Free |

> F-033 – F-037 were the drum machine, its pattern library, its kits and its lane ordering.
> They are **out of scope** for this project — see §15.

## 4. Visuals

| ID | Feature | Detail | Since |
|---|---|---|---|
| F-040 | Beat lights | Double as the accent/mute control | ≤1.1.5 / 3.0.0 |
| F-041 | Beat animation | Smoothed, especially at 1 beat/bar | ≤1.1.5 / 6.12.0 |
| F-042 | Hide animation above X BPM | Slider, defaults to 300 | 1.2.3 |
| F-043 | Full-screen flash | Red/yellow standard, blue drums; works in live and song mode | 3.4.0 / 6.12.0 / 6.13.0 |
| F-044 | Material 3 theme | Dialogs followed in 7.0.0 | 6.9.0 |
| F-045 | Large/huge font support | — | 1.2.3 |

## 5. Speed trainer

| ID | Feature | Detail | Since |
|---|---|---|---|
| F-050 | Speed trainer | Increase tempo over N bars | 2.3.0 |
| F-051 | Decrease as well as increase | — | 2.3.2 |
| F-052 | Typed min/max BPM | Replaced slider-only entry | 3.2.0 |
| F-053 | Increase after N seconds | — | 3.7.0 |
| F-054 | Up then back down | — | 3.3.0 |
| F-055 | Saved exercises | Bulk delete from 5.5.0 | ≤4.6.0 |
| F-056 | Randomised bar/beat muting | Multi-select from 6.5.0 | 4.5.0 (Pro) |

## 6. Timer and counters

| ID | Feature | Detail | Since |
|---|---|---|---|
| F-060 | Stop after N bars | — | 2.0.0 |
| F-061 | Stop after minutes/seconds | — | 2.5.0 |
| F-062 | Countdown on main screen | — | 4.0.0 |
| F-063 | Elapsed time display | — | 4.2.0 |
| F-064 | Count-in | Flashes the timer button from 6.7.0; count-in **beats** from 6.13.0 | 4.2.0 |
| F-065 | Pause button | Always visible while playing from 4.9.0 | 4.8.0 |
| F-066 | Timer in song mode | — | 4.9.0 |
| F-067 | Bar and beat counters | Optional reset after N bars | ≤3.2.0 (Pro) |

## 7. Sound

| ID | Feature | Detail | Since |
|---|---|---|---|
| F-070 | Preset sound sets | Selection screen redesigned 3.9.0 | ≤1.1.5 / 2.2.0 |
| F-071 | Custom sounds | Pitch of beats/subdivisions, sound length | guide |
| F-072 | Volume control | — | 2.6.0 |
| F-073 | Volume above 100 % | — | 6.8.1 |
| F-074 | Mixer per click type | Tap a name to audition | 6.5.0 |
| F-075 | Pan left/right | — | 4.7.0 |
| F-076 | Latency adjustment | — | 4.7.0 |
| F-077 | Low-latency audio | — | 6.14.0 |
| F-078 | Kick + snare sounds | — | 4.7.0 |
| F-079 | Djembe sounds | — | 6.11.0 |
| F-080 | Export pattern as audio | — | 6.9.0 |
| F-081 | Peterson BodyBeat Pulse Solo | Haptic pulse hardware; hides sound screens | 3.5.1 / 6.6.2 |

## 8. Presets, songs, setlists (Pro)

| ID | Feature | Detail | Since |
|---|---|---|---|
| F-090 | Presets | Save current settings | early |
| F-091 | Songs | Sections of preset + bar count, e.g. 4 bars @ 60 then 8 @ 120 | early |
| F-092 | Setlists | Ordered presets and songs | early |
| F-093 | Live mode | Step through with back/forward | early |
| F-094 | Bottom navigation | Presets / setlists / songs tabs | 4.2.0 |
| F-095 | Copy presets and songs | Setlists too, from 4.5.0 | 5.0.0 |
| F-096 | Create preset while editing | From inside a song or setlist editor | 4.8.0 |
| F-097 | Search when adding items | — | 4.5.0 |
| F-098 | Bulk delete | Across all four list types | 5.5.0 |
| F-099 | Context menu per row | Replaced inline icons | 6.9.0 |
| F-100 | Loop a song | — | 4.3.0 |
| F-101 | % controls in song playback | — | 5.0.0 |
| F-102 | Live mode row highlight | Matches song mode | 6.9.0 |
| F-103 | Tap / long-press live rows | Jump, or edit in place | 6.2.0 |

## 9. Background playback and control

| ID | Feature | Detail | Since |
|---|---|---|---|
| F-110 | Keeps playing on exit | The feature that makes it usable with sheet-music apps | 2.4.0 |
| F-111 | Stop on screen lock | Preference, on by default | 2.0.0 / 2.5.0 |
| F-112 | Keep screen unlocked | — | 2.0.0 |
| F-113 | Ignore audio focus | — | 2.4.1 |
| F-114 | External play/stop | Bluetooth headphones | 3.1.0 |
| F-115 | Disable media controls | — | 3.3.0 |
| F-116 | Notification with BPM + controls | Change tempo from the lock screen | 3.7.0 |
| F-117 | Hide BPM in notification | Preference, for devices that glitch | 3.8.0 |
| F-118 | Bluetooth pedals | d-pad, page up/down, arrows, space/enter | 6.1.0 / 6.8.0 |
| F-119 | Custom key mapping | — | 7.0.0 |
| F-120 | MIDI control | — | 7.0.0 |
| F-121 | Split-screen | — | 4.1.0 |
| F-122 | Tablet layouts | Portrait/landscape preference | 1.2.0 |
| F-123 | Phone landscape layout | Lights returned to the top in 4.9.0 | 4.0.0 |

## 10. Data

| ID | Feature | Detail | Since |
|---|---|---|---|
| F-130 | Export presets/setlists | Via email, Bluetooth, Drive, Dropbox | early |
| F-131 | Import from the drawer | — | 5.1.0 |
| F-132 | Import from iOS app | Same file format across platforms | ≤6.7.0 |
| F-133 | Login and data syncing | — | 7.0.0 |
| F-134 | Settings persist automatically | — | by design |

## 11. Other

| ID | Feature | Detail | Since |
|---|---|---|---|
| F-140 | Long-press any control for help | — | guide |
| F-141 | Onboarding flow | — | 6.12.0 |
| F-142 | Video tutorials on Help | — | 6.11.0 |
| F-143 | In-app purchase for Pro | Previously a separate paid APK | 4.1.0 |
| F-144 | Localisation | DE 2013 · RU 2013 · ES 2017 · PT+ES 2021 · FR 2021 · PL 2022 · ZH 2024 | various |

---

## 12. What the build order tells us

Thirteen years, roughly in this order:

```
2012  core metronome
2013  timer, screen-lock options, 1–300 BPM, 16 beats/bar, tablet layouts, TIMING FIX
2014  speed trainer
2015  background playback, volume, accent + mute on the lights, audio focus
2016  screen flash, BodyBeat hardware, trainer up-then-down
2017  notification with tempo control, trainer by seconds
2018  900 BPM, phone landscape, in-app purchase
2019  count-in, bottom navigation, new wheel, randomised muting, song loop
2020  pan, latency adjustment, more sounds
2021  advanced rhythms (Feb) · tap-to-start (Jun) · DRUMS + POLYRHYTHMS (Dec)
2022  Bluetooth pedals, live mode polish
2023  mixer, drum kits, mode switcher
2024  Material 3, audio export, >100 % volume, pedal support
2025  low latency, onboarding, count-in beats, MIDI, sync
```

Two things worth taking from this:

1. **The drum machine arrived nine years in.** The app was successful, with millions of
   downloads, for most of a decade as a metronome with a speed trainer and a timer — which is
   the evidence behind dropping drums from this project entirely (§15), and behind the MVP
   cut in REQUIREMENTS.md.
2. **The timing fix is v1.2.3, the fourth release.** "Fixed rounding errors in metronome
   timing that caused bpm to be slightly out." Getting that right first is the whole reason
   ENGINE.md specifies integer arithmetic rather than leaving it to the implementation.

---

## 13. Bug archaeology

Every bug a shipped app fixes is a requirement someone discovered the hard way. These are
the ones with design consequences; the full list is the regression checklist in
[TESTING.md §7](TESTING.md).

| Bug (version) | What it really says |
|---|---|
| Rounding errors made BPM slightly out (1.2.3) | Floating-point or accumulated timing will not survive contact with users. → ENGINE.md §4 |
| Metronome stuck when changing clicks/beat while playing (2.0.3) | Parameter changes need defined application points. → ENGINE.md §8 |
| Crash at 1 beat per bar (3.0.1); animation wrong there too (6.12.0) | The degenerate case is reached constantly and is never handled by accident |
| Trainer "every N seconds" broke when a bar was under 1 s (3.7.1) | Evaluate the trainer per beat, not per bar |
| Max BPM reset returning from a setlist (4.3.1); tempo % reset on unlock (6.0.9); volume lost leaving song mode (4.4.1); controls froze after loading a preset (4.8.1) | Four separate instances of a second copy of the truth. → one state object, DATA-FORMAT.md §1 |
| Zero-bar sections crashed (4.3.1); 100 000-bar sections ran out of memory (4.4.0) | Validate at entry; never materialise a bar count as a collection |
| Typing a huge BPM crashed (4.4.0) | Clamp at the input boundary |
| Path traversal in import (4.6.2) | Import is untrusted input. → DATA-FORMAT.md §4.6 |
| First beat muffled on Galaxy S7 (4.6.0); first beat cut off (6.8.1) | Test the attack of frame 0 explicitly, on cheap hardware |
| Still playing after being killed by battery optimisation (4.5.0) | Service teardown is a correctness requirement |
| Editors would not close on Android 12 (6.0.7) | Back-gesture handling needs a test per platform release |
| Timer kept counting when paused on a beat (6.10.1) | Derive the timer from frames, not from beat events |
| % buttons broken in advanced mode (6.0.8) | Cross-cutting features need testing in **every** mode |
| Panning broke editor previews (6.9.0) | Preview playback must share the main render path |
| Swipe-delete failed on the last item (4.4.0) | Off-by-one at list boundaries |

---

## 14. Behaviour that looks like a bug and is not

Documented so nobody "fixes" it:

1. **Changing beats per bar does not change the rhythm** unless a beat is accented or muted.
   Beats/bar only says where the accent pattern repeats. (Guide FAQ, DOMAIN.md §2.)
2. **The BPM changes on its own** — the speed trainer is on. The real defect is that its
   active state is not obvious enough (`ST-5`).
3. **It stops after four bars** — the timer is on. Same root cause.
4. **Bluetooth makes it feel late.** A2DP adds 150–250 ms. The *spacing* is still exact.
   Surface this rather than chase it (ENGINE.md §6).

---

## 15. Deliberately not cloning

| Not cloning | Why |
|---|---|
| Cross-promotion links (TomPlay, UpTempo, Instrumentive, Stonekick Tuner) | Other companies' products |
| Huawei store variant (5.0.2) | No longer worth the branch |
| Ads and the advertising-consent flow (3.10.0) | No ads, ever — [ADR-0011](adr/0011-no-paid-tier.md) |
| The free/Pro split itself (F-143) | Everything ships to everyone. The Tier column above records what the **original** gated, for reference only |
| Peterson BodyBeat hardware (F-081) | Niche hardware we cannot test against |
| Reading Stonekick's own `.mbeats` files | No sample files; see DATA-FORMAT.md §4.8 |
| **The drum machine and everything around it** — drum mode, pattern library, pattern editor, multiple kits, lane ordering, per-drum mixer channels, drum count-in (F-033 – F-037) | Dropped as out of scope: the largest single piece of work after the engine, and a different product bolted onto a metronome. The original shipped nine successful years without it. Nothing in the spec depends on it — [ADR-0004](adr/0004-unified-bar-schedule.md) means adding it later is one pattern compiler plus one editor, with no engine change |
| Cloud login and sync (F-133) | Large scope, needs a backend, not needed to be useful |
