# Responsive

How the web views fill a browser window of any size, and a page that shows them at every size.

Open [`index.html`](index.html) from disk. It has one table per tab (Metronome, Pattern, Windows,
Library). Each row is a view and each column is a window size. Each cell is the view itself, from
[`../web-tablet/`](../web-tablet/), in a frame of that size, scaled down. A change to a view, a
component or a rule shows here as soon as the page is reloaded; nothing is copied. A click on a
cell opens the view at full size, and *Fit to screen* scales it down when it is larger than the screen. The address keeps
what is chosen: `index.html#pattern/tablet/20` is the Pattern table, tablet sizes only, at 20 %.

- [`sizes.js`](sizes.js): the window sizes, one line each: 8 of computers, one of them a laptop at 200 % zoom, and 10 of tablets, each
  tablet upright and on its side.
- [`views.js`](views.js): the views of each table, one line each.

## Which views are in the tables

Only the views that change the layout: where things sit, or how much room they take. A view that
only changes a state (playing, paused, a button lit, a count-in in Pause's place) looks like one
already listed. The screens under the Menu share its window, so Preferences, Custom sound and Key
mapping stand for all of them. Small dialogs and menus are left out. A view that comes to change
the layout gets its line in `views.js`.

## The rules

The CSS and the script that apply them are one rule, 0.9.3 Responsive
([`../web-tablet/rules/0.9.3-Responsive.js`](../web-tablet/rules/0.9.3-Responsive.js);
[views.md](../views.md) §16), which every web view loads with its components. The view's outer
box, `#bmiyk`, is the size of the window.

| | Wide | Upright |
|---|---|---|
| When | Landscape and at least 1280 px wide | Portrait, or narrower than 1280 px |
| Smallest size | 1280 × 640, and 380 px high on the Metronome and Pattern tabs (a short window, below); below it, the page scrolls | 600 px wide (a 7" tablet), and the same heights; below them, the page scrolls |
| The bar of the Metronome and Pattern tabs (`#mnbar`) | One row. From 1440 px, Play in the middle of the view; below 1440 px it joins the row, between the trainer and the timer, as it would cover Beats/bar there | Two rows. Above, centred: Beats/bar, Clicks/beat, the tempo, Tap tempo. Below: Save, Reset and Volume at the left, the trainer and the timer at the right, Play in the middle under the tab. Below 900 px the gaps of the top row narrow so Tap tempo stays in it. Below 720 px (a 7" tablet upright) the tempo takes a row of its own above Beats/bar, Clicks/beat and Tap tempo, and Play joins the lower row between the trainer and the timer |
| The rhythm editor's bar (`#rgctl`) | One row, as drawn | Two rows. Above: Beats/bar, Play, Clicks/beat. Below: Mixer and Reset at the left, the tempo at the right; below 720 px the tempo is smaller (78 %) |
| The snackbar (0.6.2) on the Metronome and Pattern tabs and in the rhythm editor | Just above the bar of controls, 40 px over it and clear of the chevron's tab | The same, over the taller bar: it is placed against the bar, whatever its height |
| The lights (`#stage`) | Their size at 1440 × 900, grown or shrunk with the window | Their size against a window 1280 wide, grown or shrunk with the width |
| The mini-grid (`#stage`) | Fills the stage: up to 88 % of its width or 70 % of its height, whichever comes first, with no largest size. A bar of more than 32 columns is drawn in blocks ([ADR-0058](../../../adr/0058-long-bar-editor-one-line-mini-grid-blocks.md)) | The same |
| The rhythm editor's grid (`#pgrid`, 2.1 and the preset editor) | One line, scrolling sideways when the bar does not fit, A, B and C pinned at the left; the mouse wheel moves it too. A cell is 6 % of the window's shorter side, never under 24 px, or 44 px by touch, whatever the beats and clicks ([ADR-0058](../../../adr/0058-long-bar-editor-one-line-mini-grid-blocks.md)) | The same |
| Full screen (`#fsstg`) | The lights (1.15) or the mini-grid (2.4) alone, always in the middle of the window, as large as 92 % of its width (84 % for the lights, as the white ring of the one sounding reaches past it) or 80 % of its height allow. The lights keep the rows they are drawn in: up to 8 a row | The same |
| Live mode, the setlist (`#lvpnl`, 4.5) | A panel at the right of the stage, 28 % of the width, 300 to 420 px, from 1000 px wide; narrower, the Setlist button opens the window | A panel under the stage, a third of the height at most, scrolling to keep the current item in view; the stage and the keys fit the room left |
| Library, the Setlists tab (`#lbdet`, 4.2) | From 720 px wide: the list at the left (a third of the width, 320 to 480 px) and the chosen setlist at the right, with Edit and Start live | The same from 720 px; narrower, the list alone. With no setlist, or in multi-select, the list alone at any width |
| Windows (0.9.2) and the Library column (`#lbcol`) | As drawn | Never closer than 24 px to the sides |
| Onboarding (`#obcrd`, 6) | A card 880 × 560, the picture at the left and the text at the right; under 928 px wide, 468 px wide and stacked, the picture above, keeping the top right of the card to Skip | The same |
| A short window, as the browser's zoom makes it (`#wmain`) | On the Metronome and Pattern tabs, under 640 px high, the tabs and the bar stay in place and the middle holds the rest. The stage shrinks to the middle; what still does not fit scrolls in the middle, which only then becomes scrollable. Its foot stays clear for the chevron's tab, and the mini-grid drops its margins. At any size, no light or cell of the rhythm editor gets smaller than 24 px, or 44 px by touch. Under 380 px the whole page scrolls ([ADR-0052](../../../adr/0052-web-wcag-aa-zoom-to-200-middle-scrolls.md)) | The same |

Computers and tablets open the web views; phones do not: a screen whose short side is under
600 px gets the page to get the phone app ([ADR-0042](../../../adr/0042-tablets-use-the-web-app-native-apps-for-phones.md)). So a 7" tablet,
600 px on its short side, opens them: it is the smallest screen that does. The top bar of every view
loses the logo's name below 720 px wide.

## The tablet sizes

A 6" screen is a phone, 390 to 412 px wide; tablets start at 7". One of each common size, upright
and on its side, at its whole screen, as the web app installed on it shows (in a browser tab the
bar takes about 70 px from the height):

| Size | Example | Upright | On its side | Why |
|---|---|---|---|---|
| 7" | Amazon Fire 7 | 600 × 1024 | 1024 × 600 | The smallest, the upright minimum of 600; the bars of 0.9.3 adjust below 720 |
| 8.3" | iPad mini | 744 × 1133 | 1133 × 744 | The most common small tablet |
| 11" | iPad, iPad Air, iPad Pro 11" | 834 × 1194 | 1194 × 834 | The common iPad |
| 11" | Galaxy Tab S9, Android of 10 to 11" | 800 × 1280 | 1280 × 800 | Android's longer shape |
| 13" | iPad Pro 13" | 1024 × 1366 | 1366 × 1024 | The largest; on its side it gets the wide layout of a computer |

## Checking a size by hand

A headless browser does not give a page exactly the window size it is asked for, so a screenshot
of a view alone can come out at another size than it says. A frame does: check sizes through
`index.html`, or a page that holds the view in an `<iframe>` of that size.
