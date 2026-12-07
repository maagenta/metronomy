# ADR-0042 — Tablets use the web app in this version; the native apps are for phones; tablet designs come later

- **Status:** Accepted; not implemented. Amended 2026-12-01: the minimum is 600 px, so a 7" tablet is in (item 1, open point 2)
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

The web views fill any window from 600 px wide upright and 1280 × 640 wide (0.9.3
Responsive). The responsive table shows them at the sizes of the common tablets: the 7" Fire 7,
the 8.3" iPad mini, the 11" iPad, an 11" Android tablet and the 13" iPad Pro fit, upright and on
their side. The minimum was 720 px at first, which left out a 7" tablet, 600 px on its short side;
four small adjustments of the bars below 720 px wide (0.9.3) bring it in.

## Decision

1. **The web app is for computers and tablets, not for phones.** The site looks at the screen,
   not at the window: if the short side of the screen is 600 px or more, it opens the web app;
   if it is shorter, it opens the page to get the phone app (ADR-0040 item 9). A phone is 390 to
   412 px on its short side and a 7" tablet is 600, so the line falls between them. Which
   browsers, and the page for an older one, stay as ADR-0040 item 9 says.

2. **On a tablet the web app works by touch**, besides the mouse and the keyboard it was drawn
   for. On a touch screen (`pointer: coarse`):
   - a long press on a row of Library starts multi-select, and a long press on a row opens its
     menu, as on a phone, where a computer uses Ctrl-click, Shift-click and the right click;
   - every control can be hit with a finger: at least 44 × 44 px, the bars included;
   - the help of a control shows while it is held down, as it already does (1.13).

3. **The screen stays on while the metronome plays**, with the Screen Wake Lock API, on tablets
   and computers. A screen that goes dark can stop a page's audio.

4. **The native apps are for phones in this version.**
   - **Android:** the app is not offered to tablets. A phone can still have a large window, a foldable opened or split screen,
     and there ADR-0036's centred column stays.
   - **iOS:** the app is for iPhone only. An iPad can still install it, among the iPhone apps, and iPadOS shows it in a window of a phone's size; the iPad's way to
     Metronomy is the web app.

5. **On a tablet the apps will draw the web's views**, after each app's MVP. The views of the web
   app are the tablet's design for the three platforms: the same layouts, wide and upright (the
   bar across the foot, the beat display filling the space, the rhythm editor's beats over several
   lines), the same rules of 0.9.3 Responsive for when each is used, and the same touch rules as
   item 2. Android draws them in Compose and iOS in SwiftUI: native code, as ADR-0007 and ADR-0041
   ask, not the web inside the app. Until then tablets use the web app (item 1).

6. **The views' folder is renamed** from `UI/views/web/` to `UI/views/web-tablet/`, since its
   views are the tablets' too. The views keep their files and IDs; the platform's mark in the tree
   of views.md and the components' IDs (0.9) still say "web".

## Consequences

- A tablet user has Metronomy from the first version without a view drawn for it: the web views,
  installed as an app (ADR-0040 item 7).
- The web app is tested on real tablets before it is offered to them: Safari on an iPad and
  Chrome on an Android tablet, upright and on their side, by touch. Audio latency is higher on
  Safari; the latency offset (PREFERENCES) is there for it.
- The native apps are offered to phones only, the iOS one as an iPhone app, and their
  descriptions say that tablets use the web app.
- The Android app's test tablet (TESTING §6) is replaced by an opened foldable, the large window
  a phone can have.
- One design for large screens on three platforms: a change to a view in `web-tablet/` is the
  web's change now and the tablet apps' later. Each app will have two layouts in code, the phone's
  and the tablet's.
- When the tablet apps come, the apps are offered to tablets again, with an ADR of their own
  that says when.
- Documents changed with this ADR: REQUIREMENTS (`BG-9`, decisions table), UI-SPEC §2.4, TESTING
  §6, views.md (the folders, 8.2, §15), the web views' README, the responsive README, the ADR
  index, and notes in ADR-0036, ADR-0040 and ADR-0041. With item 6: the folder `UI/views/web/`
  renamed, views.md, the READMEs of the views, the responsive table, the index builder and notes
  in ADR-0039 and ADR-0040.

## Open points

1. ~~On an opened foldable, the centred column (ADR-0036) or the portrait layout stretched to the
   width; the column stays until this is decided.~~ *Settled on 2026-12-07 by
   [ADR-0062](0062-wide-window-main-tabs-fill-the-width-two-rows.md): on a window 600 dp wide or
   more the Metronome and Pattern tabs and the bottom bar fill the width, their controls in two
   rows; Library, Menu, the sheets and the dialogs stay in the column.*
2. ~~Whether a 7" tablet should get the web app~~ *Settled 2026-12-01: yes, from 600 px.* Below
   720 px wide the top bar loses the logo's name, the tempo of the bottom bar takes a row of its
   own with Play between the trainer and the timer, and the tempo of the rhythm editor's bar is
   smaller (0.9.3 Responsive). On its side a 7" tablet, 1024 × 600, needs nothing. Library and
   Live mode on a wide window are not part of this.

## Alternatives considered

| Option | Rejected because |
|---|---|
| The apps on tablets, in the centred column (ADR-0036 as written) | The app looks made for a phone, with empty bands on each side, most of all on its side |
| A tablet layout of the apps now | A second set of screens to draw and keep in step before the first version ships |
| No tablets at all, the web included | The web views already fit a tablet; leaving tablets out would leave their users with nothing |
| The web app on phones too | Its screens would have to be drawn again for a phone, and the phone has the app |
| The tablet apps showing the web app inside them (a web view) | Not native, as ADR-0007 and ADR-0041 ask; the sound would go through the browser, with more latency, instead of Oboe or RemoteIO; and playing in the background, the notification and the lock-screen controls would be lost |
| A tablet design of the apps drawn apart from the web's | Two designs of large screens to draw and keep in step, when the web's already fits a tablet |
| Keeping the folder's name, `web/` | It would hide that the tablet apps draw these views too |
| Telling a tablet by the browser's user agent | iPadOS's Safari says it is a Mac; the screen's size is what matters to the layout |
