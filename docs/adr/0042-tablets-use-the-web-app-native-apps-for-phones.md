# ADR-0042 — Tablets use the web app in this version; the native apps are for phones; tablet designs come later

- **Status:** Accepted; not implemented
- **Date:** 2026-11-28
- **Platform:** Common, Android, iOS, Web
- **Supersedes:** in [ADR-0040](0040-web-app-lit-typescript-tickwave-in-audioworklet.md) item 9,
  "computers only": tablets open the web app too. In
  [ADR-0036](0036-portrait-only-centred-column-on-large-screens.md), the Android app offered to
  tablets: it is not, in this version; the centred column stays for the large windows a phone can
  still have.
- **Settles:** ADR-0040 open point 5 (tablets) and
  [ADR-0041](0041-ios-app-swiftui-all-native.md) open point 2 (iPad).
- **Builds on:** ADR-0036 (one portrait layout), ADR-0039 (three platforms), ADR-0040 (the web app)
  and 0.9.3 Responsive, the rules by which every web view fills its window
  ([views/responsive/](../UI/views/responsive/README.md)).

## Context

Every view of the apps is drawn for a phone held upright, 390 × 844. On a tablet ADR-0036 shows
that layout in a centred column, at most 480 dp wide, with the background on each side: an app
that looks made for another device, as phone apps on tablets often do. A layout of its own for
tablets would be a second set of screens to draw and keep in step.

The web views now fill any window from 720 px wide upright and 1280 × 640 wide (0.9.3
Responsive). The responsive table shows them at the sizes of the common tablets: the 8.3" iPad
mini, the 11" iPad, an 11" Android tablet and the 13" iPad Pro fit, upright and on their side;
only a 7" tablet, 600 px on its short side, does not.

## Decision

1. **The web app is for computers and tablets, not for phones.** The site looks at the screen,
   not at the window: if the short side of the screen is 720 px or more, it opens the web app;
   if it is shorter, it opens the page that offers the app's store page (ADR-0040 item 9). So a
   7" tablet gets that page too. Which browsers, and the page for an older one, stay as ADR-0040
   item 9 says.

2. **On a tablet the web app works by touch**, besides the mouse and the keyboard it was drawn
   for. On a touch screen (`pointer: coarse`):
   - a long press on a row of Library starts multi-select, and a long press on a row opens its
     menu, as on a phone, where a computer uses Ctrl-click, Shift-click and the right click;
   - every control can be hit with a finger: at least 44 × 44 px, the bars included;
   - the help of a control shows while it is held down, as it already does (1.13).

3. **The screen stays on while the metronome plays**, with the Screen Wake Lock API, on tablets
   and computers. A screen that goes dark can stop a page's audio.

4. **The native apps are for phones in this version.**
   - **Android:** the app is not offered to tablets in Google Play, by excluding them in the
     device catalog. A phone can still have a large window, a foldable opened or split screen,
     and there ADR-0036's centred column stays.
   - **iOS:** the app is for iPhone only. An iPad can still install it from the App Store, among
     the iPhone apps, and iPadOS shows it in a window of a phone's size; the iPad's way to
     Metronomy is the web app.

5. **Designs of their own for tablets come later, in the apps**, each in an ADR of its own. The
   web's two layouts, wide and upright, are where they start: the bar across the foot, the beat
   display filling the space, the rhythm editor's beats over several lines.

## Consequences

- A tablet user has Metronomy from the first version without a view drawn for it: the web views,
  installed as an app (ADR-0040 item 7).
- The web app is tested on real tablets before it is offered to them: Safari on an iPad and
  Chrome on an Android tablet, upright and on their side, by touch. Audio latency is higher on
  Safari; the latency offset (PREFERENCES) is there for it.
- Google Play shows the app only to phones, and the App Store lists it as an iPhone app. The
  store pages say that tablets use the web app.
- The Android app's test tablet (TESTING §6) is replaced by an opened foldable, the large window
  a phone can have.
- Documents changed with this ADR: REQUIREMENTS (`BG-9`, decisions table), UI-SPEC §2.4, TESTING
  §6, views.md (the folders, 8.2, §15), the web views' README, the responsive README, the ADR
  index, and notes in ADR-0036, ADR-0040 and ADR-0041.

## Open points

1. On an opened foldable, the centred column (ADR-0036) or the portrait layout stretched to the
   width; the column stays until this is decided.
2. Whether a 7" tablet, short of the 720 px minimum, should get the web app with smaller
   minimums, or keep getting the store page.

## Alternatives considered

| Option | Rejected because |
|---|---|
| The apps on tablets, in the centred column (ADR-0036 as written) | The app looks made for a phone, with empty bands on each side, most of all on its side |
| A tablet layout of the apps now | A second set of screens to draw and keep in step before the first version ships |
| No tablets at all, the web included | The web views already fit a tablet; leaving tablets out would leave their users with nothing |
| The web app on phones too | Its screens would have to be drawn again for a phone, and the phone has the app |
| Telling a tablet by the browser's user agent | iPadOS's Safari says it is a Mac; the screen's size is what matters to the layout |
