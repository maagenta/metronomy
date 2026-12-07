# ADR-0051 — The text keeps the app's own sizes: the system's text size is not followed

- **Status:** Accepted; not implemented; a consequence amended by [ADR-0064](0064-play-over-music-normal-notification-live-activity.md): the app's sizes inside
  the notification and the Live Activity, which the app draws
- **Date:** 2026-11-29
- **Platform:** Common, Android, iOS, Web
- **Supersedes:** `VI-7` (the layout survives the system's large font sizes), and "the largest
  system font" in UI-SPEC §8 *Accessibility* and views.md 8.5.

## Context

Android, iOS and the browsers let a person make text larger: Android's font size, which can reach
2× since Android 14, iOS's Dynamic Type, whose accessibility sizes go further, and the browser's
default text size. `VI-7` asked the layout to survive the largest of them.

A test on 34 mobile views, rendered with WebKit at 1.3× text, found 27 fine and the main screens
broken: they fill the screen exactly and do not scroll, so the row of actions ran into the bottom
bar or off the screen, a beat light covered the full screen button, and the timer's time covered
Volume. At 2× more breaks. Making them hold would mean designing every main screen again for each
size, or letting them scroll, which a metronome on a music stand should not need.

The owner decided that the app does not follow the system's text size, on any platform.

## Decision

1. **Every text keeps the size the views give it**, whatever text size the system or the browser
   is set to, on Android, iOS and the web, in this version and the next, until an ADR says
   otherwise.

   | App | How |
   |---|---|
   | Android | The root of the Compose tree provides a `Density` with `fontScale = 1f`, so every size in `sp` is the size drawn; one place, not each text |
   | iOS | Fixed font sizes (`.system(size:)`), not Dynamic Type's text styles, and no `relativeTo` |
   | Web | Text sizes in `px`, as the views have them, so the browser's default text size does not change them |

2. **What still enlarges the screen is left as it is:** Android's display size and the browser's
   zoom enlarge the whole screen, not the text alone, so the layout keeps its proportions; the
   layout survives Android's display size at 200 %, as UI-SPEC §8 already asks. The systems'
   magnifiers work over the app as over any other.

3. **The rest of accessibility does not change** (`NF-6`): screen reader labels and their order,
   48 dp targets, no state by colour alone, reduced motion.

## Consequences

- No view has to hold larger text; the views are drawn and tested at one size.
- Someone who needs larger text cannot have it in the app's labels and lists; they keep the
  display size, the browser's zoom and the systems' magnifiers. The large numbers that matter on a
  stand (the tempo, the counters) are already large.
- Android's lint warns about text sizes that ignore the font scale; the root `Density` keeps the
  sizes in `sp`, so it does not.
- What the system draws for the app keeps the system's size: ~~the notification, the lock screen's
  Now Playing,~~ the notification's frame, the system's own pickers and dialogs. *(ADR-0064: what is
  inside Android's notification and the iOS Live Activity is drawn by the app and keeps its
  sizes, as their room is fixed.)*
- Documents changed with this ADR: REQUIREMENTS (`VI-7`, the decisions table), UI-SPEC §8,
  views.md (the tree of §8, 8.5 and a stress case), and the ADR index.

## Alternatives considered

| Option | Rejected because |
|---|---|
| Follow the system's text size without a limit (`VI-7` as written) | The main screens break from 1.3×, and more at 2× |
| Follow it up to 1.3×, with text of 20 or more kept at its size | Tested: it holds almost everywhere, but it is one more rule to design and test every view against; the owner chose not to follow the system's text size at all |
| Let the main screens scroll when the text is large | A metronome's main screen should be seen whole, on a stand, without scrolling |
