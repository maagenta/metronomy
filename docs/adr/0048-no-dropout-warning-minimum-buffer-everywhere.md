# ADR-0048 — No dropout warning; the Minimum buffer is offered everywhere, with a line that says it can cut out

- **Status:** Accepted; not implemented
- **Date:** 2026-11-29
- **Platform:** Common, Android
- **Supersedes:** in [ADR-0024](0024-android-output-oboe-callback.md), item 6 (underruns read once
  a second to suggest a larger buffer) and, in item 4, Minimum offered only where underruns are
  counted and a stored Minimum played as Low latency on Android 8.0; in [ENGINE.md](../ENGINE.md)
  §6, *Underruns*; in PREFERENCES, the one-time suggestion of a larger buffer and its key
  `buffer_hint_shown`.
- **Builds on:** [ADR-0002](0002-sample-domain-scheduling.md) (a late render is a dropout, never a
  timing error), ADR-0024 item 4 (the four buffer profiles).

## Context

A dropout, an underrun, is a moment of silence when the output needs sound and the app has not
written it yet: a click comes out bitten off or with a crackle. The clicks keep their places
(ADR-0002). A smaller buffer makes Play respond sooner and drops out more easily.

The documents said the Android output reads Oboe's underrun count once a second and, on a
sustained rise, suggests a larger buffer once, with a snackbar that links to Audio buffer. What a
sustained rise is was never defined, and the snackbar was never drawn. Minimum, the smallest
profile, was offered only where the count exists (AAudio; not OpenSL ES, on Android 8.0), so that
the app could warn.

Only Android counts dropouts. iOS has no counter: a jump in the render callback's sample time or a
render that overran its time can only estimate them, and neither is known to be reliable. The web
page is not told either. The warning would exist on one platform of three.

A warning prevents no dropout; it only tells the user how to stop them. The default profile,
Balanced, seldom drops out, so the warning concerns mostly someone who chose Minimum.

## Decision

1. **The app does not watch for dropouts, on any platform.** It never reads the underrun count
   while playing and never suggests a larger buffer. There is no snackbar for it and no
   `buffer_hint_shown`. The buffer changes only when the user changes Audio buffer.

2. **Minimum is offered on every device**, Android 8.0 included. Its dialog says, in its one line,
   that Minimum can cut out on some devices, beside what it already says: a larger buffer delays
   the start, never the spacing of the clicks.

   > Minimum can cut out on some devices. A larger buffer delays the start of the sound, never
   > the spacing of the clicks. Applies the next time you press Play.

3. **Each profile asks for its size, and the stream takes the size it can**, as for every profile
   (`setBufferSizeInFrames` returns the size it set). On Android 8.0, where Oboe uses OpenSL ES, a
   stored Minimum is no longer turned into Low latency.

4. **The tests still count dropouts.** `getUnderrunCount()` stays on the `AudioSink` for them: the
   5-minute runs at Balanced and at Minimum on the reference device, and the nightly soak
   (TESTING).

## Consequences

- No threshold to define, no snackbar to draw, no preference to store, no once-a-second read on
  Android: one open point of ENGINE §6 is gone.
- The three platforms behave alike: none warns.
- Someone whose device cannot keep up with Minimum hears crackles until they choose a larger
  buffer; the dialog said so when they chose it.
- Documents changed with this ADR: ENGINE §2 and §6, PREFERENCES (*Audio buffer*, §7), DATA-FORMAT
  §3, UI-SPEC §9, TESTING §4, ADR-0012, ADR-0024, the ADR index, views.md (0.6.2, 5.2.8) and the
  views 5.2.8; in tickwave, PROPERTIES.

## Alternatives considered

| Option | Rejected because |
|---|---|
| Warn on Android only, after a number of dropouts | One platform of three; a threshold to define and a snackbar to draw, for a case the default rarely meets |
| Estimate dropouts on iOS from the callback's sample time or its duration | Not known to be reliable; it would need measuring on iPhones first |
| Offer Minimum only where dropouts are counted, as before | With no warning there is no reason to hide it; the dialog says what it risks |
| Remove Minimum | It is the lowest latency the callback allows, which a capable device can use |
