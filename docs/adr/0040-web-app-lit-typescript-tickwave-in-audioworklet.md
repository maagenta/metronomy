# ADR-0040 — The web app: Lit and TypeScript for the screens, tickwave in WebAssembly in an AudioWorklet

- **Status:** Accepted; not implemented (`web-test/` proves the engine part); item 9 amended by [ADR-0042](0042-tablets-use-the-web-app-native-apps-for-phones.md): tablets too; item 5 amended by [ADR-0045](0045-tickwave-sync-says-where-the-music-is.md): the page asks `tickwave_sync` where the music is; item 4 and the first consequence amended by [ADR-0057](0057-web-worklet-takes-prepared-sound-with-what-tickwave-has.md): no new method in tickwave, and the worklet may prepare while stopped; item 6 amended by [ADR-0067](0067-web-asks-to-keep-its-data-at-the-first-save.md): `persist()` is asked for at the first save, not at the first launch
- **Date:** 2026-11-27
- **Platform:** Web
- **Settles:** open point 1 of [ADR-0039](0039-android-ios-and-web-on-one-engine.md), the
  architecture of the web, and the browsers supported (open point 3).
- **Builds on:** ADR-0039 (one product, one engine), [ADR-0021](0021-sound-only-engine.md) (the
  screen follows the frames heard), [ADR-0031](0031-sound-loaded-and-prepared-ahead.md) and
  [ADR-0038](0038-prepared-sound-kept-between-launches.md) (the sound prepared ahead and kept as
  bytes), [ADR-0013](0013-open-source-and-licensing.md) (dependencies and licences).

## Context

`web-test/` runs tickwave, compiled to WebAssembly with Emscripten and used as it is, inside an
AudioWorklet: `bridge.cpp` gives JavaScript a handful of C functions, and
`metronome-processor.js` calls `render()` at each block of 128 frames and takes Play, Stop and
the tempo as messages on the same thread. The web's screens are drawn in `UI/views/web` (now `UI/views/web-tablet`, ADR-0042), 96
pages built from custom elements, `<mt-beat-lights beats-per-bar="4" playing>`, with no shadow DOM
and the CSS of each added once to the `<head>`: Web Components, which is what Lit is built on.

Preparing a sound takes up to about 0.4 s on a slow device (ADR-0038). An AudioWorklet has about
2.7 ms to fill each block at 48 kHz, so it can never prepare one.

## Decision

1. **Screens: Lit and TypeScript.** Each component is a custom element named as in the mockups,
   `mt-` and its name, and a `LitElement`: its properties are its attributes, plus objects such as
   a preset (`.preset=${preset}`), and Lit updates only the parts that changed, so a slider being
   dragged is not drawn again under the finger. As in the mockups, no shadow DOM
   (`createRenderRoot()` returns the element itself) and the component's CSS once in the page.
   TypeScript is compiled to JavaScript and bundled before publishing.

2. **Lit is copied into the repository**, at a pinned version, with its licence (BSD-3-Clause),
   its version and its SHA-256, as stb_vorbis and Signalsmith Stretch are in
   `tickwave/third_party/`, and named in the app's open-source licences (ADR-0013 §3). If Lit is
   no longer maintained, the copy keeps working, and a component can be written without it one at
   a time: the pages only see its tag.

3. **tickwave in WebAssembly, unchanged**, built with Emscripten. JavaScript reaches it through C
   functions, as `bridge.cpp` does.

4. **Three threads:**

   | Thread | What runs there |
   |---|---|
   | **The page** | The screens, and the beat display drawn with `requestAnimationFrame` |
   | **The AudioWorklet** | One `Metronome`: `render()` in `process()`, each block of 128 frames. Play, Stop, the tempo and every other control arrive as messages and run between two blocks, so `play()` and `stop()` never overlap `render()` (PROPERTIES-1 §13.4). It never prepares a sound |
   | **A Web Worker** | A second copy of tickwave, which prepares the sound (`setSound()`) and sends the worklet the bytes of `savePrepared()` (ADR-0038), transferred, not copied; the database; the files in OPFS |

   Example, a pitch let go at 800 Hz: the page tells the Worker; the Worker decodes, prepares and
   sends the bytes to the worklet; the worklet puts them in use at the next `play()`, as
   `setSound()` does (ADR-0018).

5. **Messages, not shared memory.** The threads talk with `postMessage`, so the site needs no
   cross-origin isolation headers (COOP/COEP), which `SharedArrayBuffer` requires. The worklet
   sends the page each new mark (`marks()`) as soon as it is written, as bytes, and the frames it
   has rendered every few blocks; the page knows the frame being heard from
   `AudioContext.getOutputTimestamp()` and draws from it (ADR-0021). It asks where the music is
   at that frame from `tickwave_sync`, loaded on the page as a WebAssembly module of its own,
   small and without the engine, and built in the same build as the worklet's tickwave, so both
   read a mark's bytes the same way ([ADR-0045](0045-tickwave-sync-says-where-the-music-is.md)).

6. **Storage, all in the Worker:**
   - **Presets, setlists and preferences:** SQLite, in the WebAssembly build the SQLite project
     publishes, with the `opfs-sahpool` storage, in the page's private file system (OPFS). The
     schema is Room's (DATA-FORMAT §2), so the queries, the transactions (ADR-0033) and the
     migrations are written once.
   - **My sounds:** OPFS, `sounds/<uuid>.ogg`, with the rules of DATA-FORMAT §3.2.
   - **The prepared sound:** OPFS, `tickwave/prepared.bin` (ADR-0038 item 5).
   - At the first launch the app asks the browser to keep its data
     (`navigator.storage.persist()`): presets and My sounds cannot be made again.
     *Amended by [ADR-0067](0067-web-asks-to-keep-its-data-at-the-first-save.md):* asked for
     at the first save of a preset, a setlist, a sound of My sounds or an import, never at launch.
   - **One tab at a time.** `opfs-sahpool` opens the database from one tab only; a second tab
     shows that Metronomy is open in another and offers to use it there.

7. **An installable app (PWA).** A service worker keeps the app, the WebAssembly and the built-in
   sounds, so it works offline once loaded. Installed, Safari does not clear its data after 7
   days without a visit.

8. **Playing in the background.** The Media Session API puts Play and Pause in the system's media
   controls and on the lock screen where the browser offers them. *Completed by [ADR-0049](0049-background-playback-on-ios-and-the-web.md): what
   BG-1 to BG-8 do on the web, the hint to use split screen on a tablet, and the tests on
   devices.*

9. **Computers only, in any browser that has what the app needs.** *Amended by [ADR-0042](0042-tablets-use-the-web-app-native-apps-for-phones.md):*
   computers and tablets, not phones; a screen whose short side is 600 px or more opens the web
   app, a shorter one the page to get the phone app. The web's screens are made
   for a wide window (the mockups are 1440 × 900); on a phone they would have to be made again,
   and the phone has the app. So:
   - **Supported:** the browsers of a computer that have AudioWorklet, WebAssembly and OPFS with
     synchronous access (`createSyncAccessHandle`, which `opfs-sahpool` uses): Chrome and Edge
     108, Firefox 111, Safari 16.4 and later. The app is tested in the latest version of each.
   - **An older browser** gets a page that says it cannot run Metronomy and why, checked before
     anything loads, instead of an app that fails halfway.
   - **On a phone** the site opens a page to get the phone app: the Android app on Android, the
     iOS app on an iPhone.

10. **One latency offset on the web, for every output** (2026-11-29). The browser does not tell
    the page which output is playing, so it cannot keep a value per output as Android does
    (PREFERENCES *Latency offset*). It keeps one, `latency_offset_web_ms`, and Audio latency
    names no output. The browser already counts each output's own delay in
    `getOutputTimestamp()` (item 5), so the offset only corrects what it gets wrong, mostly
    Bluetooth, and a tablet seldom changes output. Someone who switches between two outputs that
    need different corrections sets it again when they switch, as with two Bluetooth devices on
    Android. Guessing the output from `devicechange` or `outputLatency`, or asking the user to
    pick it, was set aside: the first is not reliable across browsers, the second adds a choice
    to remember for a case that is rare.

## Consequences

- tickwave needs one more method before the web is built: one that puts in use the bytes the
  Worker prepared without the `SoundSet`, since computing the fingerprint of ADR-0038 in the
  worklet would cost it the time of several blocks. The Worker checks the fingerprint; the worklet
  checks only that the bytes are whole. *Dropped by [ADR-0057](0057-web-worklet-takes-prepared-sound-with-what-tickwave-has.md): the worklet takes them with
  `setSound(set, saved)`, only while stopped.*
- The first visit downloads the app, tickwave, SQLite (about 1 MB, 400 KB compressed) and the
  built-in sounds; later visits and the installed app load them from the device.
- Lit is the one library the screens depend on; it is about 5 KB.
- The web is not made for phones (item 9), so whether Safari on the iPhone plays with the screen
  locked no longer matters: there the iOS app is the one to use.
- The parts of DATA-FORMAT and ENGINE §6 written for Android get a web counterpart when the code
  starts.
- Documents changed with this ADR: the documentation's README, REQUIREMENTS (decisions table),
  the ADR index and notes in ADR-0013, ADR-0038 and ADR-0039.

## Open points

1. The browsers supported, and their versions (ADR-0039 open point 3). *Settled: item 9.*
2. Whether Safari on the iPhone keeps playing with the screen locked, installed or not. *No
   longer asked: the web is not made for phones (item 9).*
3. The folder of the web app in the repository, and the tool that compiles and bundles it.
   *Settled by [ADR-0046](0046-apps-folder-one-per-platform-shared-c-bridge-esbuild.md): `apps/web/`, built with esbuild.*
4. How the latency offset (PREFERENCES) is kept per output on the web, where the page is not told
   which output is in use. *Settled: item 10, one value for every output.*
5. Tablets: whether the site offers them the web's screens, the page to get the phone app, or both; and how a
   phone is told from a tablet. *Settled by [ADR-0042](0042-tablets-use-the-web-app-native-apps-for-phones.md): the web app, told by the screen's short side.*

## Alternatives considered

| Option | Rejected because |
|---|---|
| React | Its components exist only inside React: leaving it means writing every screen again; JSX is not the mockups' HTML; about 45 KB |
| Svelte | A compiler of its own, and the same lock-in as React; its main gain, components close to HTML, Lit has too |
| Plain JavaScript or TypeScript, as the mockups | Each component draws itself again whole (`innerHTML`), which loses a slider being dragged, takes only text attributes, and needs its events connected again; keeping 96 screens equal to the state by hand is what ADR-0007 avoids on Android |
| Preparing the sound in the AudioWorklet | Up to about 0.4 s in a thread that has about 2.7 ms per block: the sound would break |
| `SharedArrayBuffer` between the threads | Needs COOP/COEP on every response, and messages are enough for marks every few blocks |
| IndexedDB instead of SQLite | No SQL: a second data layer, with its own migrations and transactions, unlike Android's |
| SQLite with the `opfs` storage | Several tabs at once, but needs COOP/COEP and is slower |
