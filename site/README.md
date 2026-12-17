# Site

The landing page and the privacy policy. Plain HTML, CSS and JavaScript: there is no build.

- **See it:** `python3 -m http.server 8080 -d public`, then http://localhost:8080. The demo's sound
  does not load from `file://`.
- **Add the links to the apps:** `LINKS`, at the top of `public/site.js`. An empty one shows
  "Coming soon".
- **Publish it:** `npm install && npx cf deploy ./public`.

`public/privacy.html` carries the text of `docs/PRIVACY.md`. The colours and type come from
`design/style-guide/`, the screenshots from `design/branding/play-store/`, and the demo's sound is
tickwave's Woodblock. The fonts are under the SIL OFL 1.1, with their licences beside them.

The three devices at the top are drawn in CSS around screenshots of each app: `img/iphone.webp` (the
iOS simulator), `img/android.webp` (the Play Store set) and `img/tablet.webp` (the web app).
