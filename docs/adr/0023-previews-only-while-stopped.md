# ADR-0023 — Previews sound only while stopped, and tickwave plays them

- **Status:** Accepted; implemented in tickwave (2026-11-28)
- **Date:** 2026-11-12
- **Platform:** Common
- **Supersedes:** in [UI-SPEC §4.2](../UI/UI-SPEC.md), the mixer's audition at any time; in
  [ENGINE §8](../ENGINE.md), "mode" among the changes that take effect while the main screen plays.
- **Amended by:** [ADR-0027](0027-custom-sound-recorded-sounds-and-my-sounds.md), item 7: Custom
  sound's ▶ buttons, and the previews of its sound list and of My sounds.
  [ADR-0028](0028-sound-reaches-tickwave-decoded.md): `preview()` and `previewSet()` take a
  `SoundSet`, not a `ClickConfig`; the rules below do not change.
  [ADR-0029](0029-custom-sound-length-per-role-to-uncut.md), item 7: the length's own ▶ goes.
- **Builds on:** [ADR-0004](0004-unified-bar-schedule.md) (the engine sees the pattern, not the
  mode), [ADR-0018](0018-sound-changes-at-next-start.md) (the sound changes at the next start) and
  [ADR-0021](0021-sound-only-engine.md) (tickwave makes the sound; the output pans it).

## Context

Several screens play a sound so the user can hear what they are adjusting:

- **Custom sound**: each slider has a preview click that plays the edited sound at once
  ([PREFERENCES *Custom sound*](../PREFERENCES.md#custom-sound), UI-SPEC §4.4).
- **Sound settings**: tapping a sound set auditions it (UI-SPEC §4.4).
- **Volume & mixer**: tapping a click type's name plays that sound (`SN-3`, UI-SPEC §4.2).
- **Rhythm editor**: a preview Play, and tapping a row name auditions its sound (UI-SPEC §4.1).

Panning has to apply to them too: "they share one render path"
([PREFERENCES *Panning*](../PREFERENCES.md#panning), `SN-6`, TESTING §3). The output pans when it
turns tickwave's mono into stereo (ENGINE §6), so a sound that reaches the speaker by another path
is not panned.

Nothing said who makes these sounds. tickwave can synthesise one click (`ClickLibrary`) but has no
way to play it on its own. Nothing said either what happens when a preview is asked for while the
metronome plays: mixed with its clicks, or not at all.

## Decision

1. **Preferences and Sound settings stop playback.** Opening the Preferences screen or Sound
   settings, from the Menu tab or from a link into them, stops the metronome as Stop does. Audio
   latency, inside Preferences, keeps its own start/stop button (UI-SPEC §4.5), which starts it
   again so the offset can be adjusted while listening.

2. **Switching between the Metronome and Pattern tabs stops playback**, both ways. The mode never
   changes while the main screen plays. Live mode is not affected: an item of the other mode is a
   preset switch ([ADR-0020](0020-live-mode-switches-presets-in-one-run.md)).

3. **The mixer auditions only while stopped.** In Volume & mixer, tapping a click type's name plays
   it only while the metronome is stopped. While playing or paused the tap does nothing, and the
   fader is heard on the running clicks at the next block (ENGINE §8). Opening the sheet does not
   stop the metronome.

4. **tickwave plays the previews**, with one method:

   ```cpp
   namespace tickwave {

   class Metronome {
   public:
       // Only while stopped (not playing, not paused). Plays sound `type` of `sound` once, now,
       // with the master volume, the fader of that sound and the limiter.
       // Returns false and does nothing if not stopped or if `sound` is not valid.
       bool preview(const ClickConfig& sound, ClickType type);

       // Same rules as preview(). Plays the accent, beat and subdivision of `sound` in that
       // order, 250 ms apart, so the three are heard with one tap.
       bool previewSet(const ClickConfig& sound);

       // True while a preview click still has samples to write, up to the end of the last of
       // the three for previewSet().
       bool isPreviewing() const noexcept;
   };

   }  // namespace tickwave
   ```

   - **It takes the whole sound**, not only the type, so it can play a sound that is not set yet:
     the custom sound being edited, or a set from the list.
   - **It does not change `getSound()`.** To keep the new sound, the app also calls `setSound()`,
     heard at the next `play()` (ADR-0018).
   - **It goes through `render()`**, like every click: the master volume, the fader of that sound
     and the limiter apply (ENGINE §5), and the output pans it (ENGINE §6).
   - **It writes no mark.** It is not a run, and there is nothing to show (ADR-0021).
   - **A new preview cuts the one sounding**, with no fade. Every preview comes from a tap
     (decision 7), so only a second tap within the length of a click, 30 ms by default, can do it.
   - **`previewSet()` is one preview.** Tapping a sound set plays its three sounds in a row;
     tickwave spaces them, not the app. A new preview or `play()` cuts what is left of the three.
   - **`play()` cuts it**, and the run starts as usual.
   - **While playing or paused it returns `false`.** With decisions 1 to 3 the app only calls it
     while stopped, so it does not have to check first.

5. **The output plays a preview while stopped.** Stopped, the output has released the track and
   nothing calls `render()` (ENGINE §10). For a preview it opens the track, calls `render()` while
   `isPreviewing()` is true, and releases it. When to open and release it is the output's choice:
   per preview, or for as long as a sound screen is open, so the first click is not delayed.

6. **The rhythm editor's Play is the normal `play()`.** The editor and the Pattern tab work on the
   same pattern, so Play plays the bar being edited, and an edit applies at the next click
   ([ADR-0017](0017-rhythm-changes-at-next-click.md)). Nothing new is needed. Tapping a row name
   there is a `preview`, so it sounds only while stopped.

7. **Custom sound has one ▶ per slider.** Each of the four sliders (accent, beat and subdivision
   pitch, and the shared length) has a Play button beside it, which plays that sound with the
   values on screen. The length's ▶ plays the beat sound. Nothing sounds while a slider is
   dragged. Mockup: [views.md](../UI/views/views.md) 5.2.2.
   *Amended by [ADR-0027](0027-custom-sound-recorded-sounds-and-my-sounds.md):* each role's ▶
   sits beside its sound, above its pitch slider, and plays that sound with the values on screen;
   the length keeps its own ▶, which plays the beat. A tap on a sound in the list plays it as
   that role would, and My sounds (views 5.2.13) has a ▶ per sound that plays it as recorded.
   All of them are previews, so they sound only while stopped.
   *Amended by [ADR-0029](0029-custom-sound-length-per-role-to-uncut.md):* each role has its own
   length slider, under its pitch, and the role's ▶ plays the sound at that length; the shared
   length and its ▶ are gone.

8. **tickwave swaps the sound inside `preview()`.** The app only calls `preview()`; it does not
   have to know when `render()` is mixing. Two atomic flags make the swap safe:
   - **swapping**, set by `preview()`. While it is set, `render()` leaves the preview sound alone.
   - **mixing**, set by `render()` at the start of every block and cleared at its end.

   `preview()` sets *swapping*, waits while *mixing* is set (one block at most, about 5 ms), puts
   the new sound in place of the old one and frees the old one, clears *swapping* and leaves the
   request. `render()` never waits, and never allocates or frees (ENGINE §1, R2): all the waiting
   and all the memory work happen on the control thread. When the output is not calling `render()`,
   *mixing* is clear and `preview()` swaps at once. Both flags use sequentially consistent atomics,
   so a `render()` that starts during the swap always sees *swapping*.

Examples:

```cpp
// Custom sound: the accent slider goes to 2 500 Hz, with the metronome stopped.
tickwave::ClickConfig edited = met.getSound();
edited.accentHz = 2500.0f;
met.setSound(edited);                                    // kept for the next play(); silent

// Then a tap on the accent's ▶.
met.preview(met.getSound(), tickwave::ClickType::Accent);   // heard now

// A tap on the length's ▶: it plays the beat sound.
met.preview(met.getSound(), tickwave::ClickType::Beat);

// Mixer: Subdivision down to 40 %, then a tap on its name.
met.preview(met.getSound(), tickwave::ClickType::Subdivision);   // heard at 40 %
```

## Consequences

- A preview never sounds over the metronome, so there is no rule for mixing the two.
- Previews are mixed, limited and panned exactly like the metronome, because they are clicks that
  tickwave renders.
- Except in Audio latency, no preference changes while the metronome plays. A change made in
  Preferences or Sound settings is heard, or seen, from the next start.
- The mixer's audition needs the master volume and the faders, which tickwave has since
  2026-11-28 ([PROPERTIES-1](../../tickwave/docs/PROPERTIES.md) C10). Auditioning a built-in set
  needs its sound files, decoded (C9; Ogg Vorbis since [ADR-0026](0026-sound-sets-ogg-vorbis.md)).
- A new sound for a preview is built and freed on the control thread, never on the audio thread,
  and `render()` never reads one that is being freed (decision 8). For previews, that settles the
  question the config snapshots still have (ENGINE §3, PROPERTIES-1 C14).
- `preview()` can wait up to one block on the control thread. Not noticeable.
- The same two flags could free `play()` and `stop()` from the rule that they must not run while
  `render()` does. Not decided here.
- Tests ([TESTING §3](../TESTING.md)): a preview sounds only while stopped and returns `false`
  while playing or paused; the master volume, the fader of its sound and the limiter apply; a new
  preview cuts the one sounding; `play()` cuts it; it writes no mark; `isPreviewing()` turns false
  when its click ends; previews sent in a burst from another thread while `render()` runs never
  read a freed sound (ThreadSanitizer).
- Implemented in tickwave on 2026-11-28: `preview()`, `previewSet()` and `isPreviewing()`, taking
  a `SoundSet` (ADR-0028), with the tests above (`tickwave/tests/PreviewTest.cpp`). When the app
  stops the metronome and opens the stream for a preview comes with the app.
- Documents changed with this ADR: REQUIREMENTS (`MO-1`, `SN-3` and the decisions table), UI-SPEC
  (§2.2, §3, §4.1, §4.2, §4.4, §4.5), PREFERENCES (§1, *Custom sound*, *Panning*), DOMAIN §6,
  ENGINE (§3, §5, §6, §8, §10), TESTING §3, views.md (5.2.2) and adr/README; in tickwave,
  PROPERTIES-1.

## Alternatives considered

| Option | Rejected because |
|---|---|
| The app plays previews with its own Android player | Not panned, not limited, not mixed by the faders; a second path to keep in step with the first |
| A preview mixed over the running metronome | Needs a rule for the mix, and the user hears two things while adjusting one |
| `preview(type)` with the current sound only | Cannot play the custom sound being edited, or a set before it is chosen, without changing the sound of the next run |
| A second `Metronome` for previews | Two engines feeding one output, each with its own handoff |
| The app and the output do the swap: stop calling `render()`, call `preview()`, go on | Every caller has to follow the rule, and a mistake is not an error but a read of freed memory, now and then |
| Previews synthesised on the fly inside `render()`, each voice with its own copy of the sound | Lets previews overlap, which buttons do not need; the preview and the run would need one shared synthesis function so they sound the same |
| A 1 ms fade when a preview cuts another | `render()` would keep reading the old sound during the fade; with buttons the cut is very rare |
| Custom sound plays while a slider is dragged | A burst of clicks while adjusting, each cutting the last |
| A sound set plays the accent only | The beat and subdivision of a set are not heard until a run |
| A sound set plays a short bar | Longer than needed, and close to pressing Play; comparing sets in the list gets slow |
| The app calls `preview()` three times on a timer | The spacing would depend on the app's timer, and a tap in between would mix two sets |
