# Web app

The web app: Lit and TypeScript for the screens, tickwave in WebAssembly in an AudioWorklet
([ADR-0040](../../docs/adr/0040-web-app-lit-typescript-tickwave-in-audioworklet.md)). For computers
and tablets, not phones ([ADR-0042](../../docs/adr/0042-tablets-use-the-web-app-native-apps-for-phones.md)).
Its screens are drawn in [`docs/UI/views/web-tablet/`](../../docs/UI/views/web-tablet/): the
components keep the mockups' markup, ids and values, so the rule 0.9.3 Responsive applies as drawn.

## Build, run, test

Needs Node 20 or later; the WebAssembly needs Emscripten (the repository's `emsdk/`, or `em++` on
the PATH after `source emsdk_env.sh`).

```sh
cd apps/web
npm install              # esbuild and TypeScript, the only tools
npm run build            # WebAssembly, the four bundles, public/ and the sounds into dist/
npm run build:fast       # the same, keeping the .wasm already in dist/ (no Emscripten)
npm run check            # tsc --noEmit
npm test                 # the rules' tests (test/), with Node's test runner
npm run serve            # http://localhost:8000
```

`fetch`, the AudioWorklet and OPFS do not work from `file://`: open it through a server. Add
`?nosw` to the address to skip the service worker while working on it, and `?phone=allow` to try
it in a window narrower than a tablet's screen.

If the Emscripten cache is not writable by the user who builds (an emsdk installed by another
user), `build.mjs` uses it as it is (`EM_FROZEN_CACHE`), since every system library is prebuilt.

## The three threads (ADR-0040 item 4)

| Thread | Entry | What runs there |
|---|---|---|
| The page | `src/page/main.ts` → `dist/app.js` | The screens, in Lit; the visual render (`clock.ts`), drawn with `requestAnimationFrame` from the frame being heard (`AudioContext.getOutputTimestamp()`) and `tickwave_sync`, a WebAssembly module of its own (`dist/tickwave_sync.wasm`) |
| The AudioWorklet | `src/worklet/processor.ts` → `dist/worklet.js` | One tickwave `Metronome` (`dist/tickwave.wasm`): `render()` in `process()`; every control a message, run between two blocks. It sends the page each new mark as bytes |
| The Web Worker | `src/worker/worker.ts` → `dist/worker.js` | A second tickwave: decodes the `.ogg` sounds and prepares them (`setSound`), keeps `tickwave/prepared.bin` in OPFS and sends the worklet the decoded sounds and the bytes (ADR-0057); SQLite with `opfs-sahpool` and Room's schema (`db.ts`); My sounds in OPFS; the `.metronomy` file (`file.ts`) |

The page gives the Worker and the worklet a `MessageChannel`, so the sound goes from one to the
other directly. Messages only: no `SharedArrayBuffer`, so no cross-origin isolation is needed.
The types of every message are in `src/shared/messages.ts`.

tickwave is reached through the C functions of [`../shared/tickwave-c/`](../shared/tickwave-c/),
compiled with it by `build.mjs`.

## Folders

| Folder | What it holds |
|---|---|
| `src/shared/` | What the three threads share: the domain types and defaults (`model.ts`), the pattern and its notation (`pattern.ts`), the validation of a preset (`validate.ts`), reading the stored preferences (`prefs.ts`), the built-in sounds and sets (`sounds.ts`), loading the WebAssembly (`wasm.ts`), the messages |
| `src/page/` | The app's actions (`app.ts`), the store, the engine's output and the frame heard (`engine.ts`), the visual render (`clock.ts`), the speed trainer (`trainer.ts`), live mode (`live.ts`), the keyboard (`keys.ts`), MIDI (`midi.ts`), the Media Session and the wake lock (`media.ts`) |
| `src/page/ui/` | The screens and the components, `mt-` and their mockup's name; `styles.ts` and `responsive.ts` are the two halves of 0.9.3 Responsive |
| `src/worker/`, `src/worklet/` | The other two threads |
| `src/sw.ts` | The service worker: every file of the app kept, so it works offline once loaded |
| `src/strings.ts` | `t()`: the texts, from `../shared/strings/en.json` ([ADR-0050](../../docs/adr/0050-one-source-of-strings-for-the-three-apps.md)) |
| `public/` | What is served as it is: `index.html` (it checks the browser and the screen before anything loads), the manifest, the icons and the fonts |
| `vendor/lit/`, `vendor/sqlite/` | Lit and SQLite's WebAssembly, copied and pinned, with their licences and SHA-256 |
| `test/` | The rules' tests |

The build output, `dist/`, and `dist-test/` are ignored by git; so is `node_modules/`. The
built-in sounds are not copied here: the build takes them from `tickwave/sounds/` (ADR-0046 item 5).

## What is there

Every web view of `docs/UI/views/web-tablet/`, with what UI-SPEC says it does:

- **Metronome and Pattern tabs** (1, 2 and their states): the lights or the mini-grid following
  the sound, the counters and the elapsed time, the beat animation, the screen flash, the bar with
  the tempo typed in place, the slider and its marking, the tempo % buttons while playing, the
  count-in and Stop after under Pause, Pause and Resume, Reset (held: the tempo too) with Undo,
  Save, tap tempo (5 taps, 2 s, 25 %), the controls hidden, full screen, long-press help on hover.
- **Rhythm editor** (2.1), one line scrolling sideways, following the playhead; **Polyrhythm**
  (2.2); **Tempo trainer** (3.1: speed trainer planned by the app with `setTempoAt`, Mute
  bars/beats, count-in), **Timer** (3.2), **Volume & mixer** (3.3).
- **Library** (4.1, 4.2): presets and setlists, search, row menu, Ctrl/⌘/Shift-click and long
  press to select, delete with Undo and the dialog for presets in setlists, copy, the two panes from
  720 px; **preset editor** (4.3, with the rhythm editor and the sheets over it, Save your
  changes), **setlist editor** and **preset chooser** (4.4, 4.4.1) with the pause between items.
- **Live mode** (4.5 and its states): one run per setlist with `startPreset`, the count-in, the
  timer moving to the next item, the pause between items counted by the app (WAITING), ⏮ ⏭ and
  rows at the end of the bar, Stop and Stop setlist, the song and setlist times, the panel or the
  Setlist window by the window's shape.
- **Menu** (5.1, 5.2 and their screens): import with its dialogs and inline errors, export as a
  download, Help, Keyboard shortcuts (`?`), About and the licences; Preferences with search, Sound
  set with My sets, Custom sound (sound, pitch with a notch at the sound's base, length), My sounds, Audio
  latency, Sound colours, Tempo percentages, Keyboard and pedals, MIDI (Web MIDI), and the choice,
  slider, number and flash warning dialogs.
- **Onboarding** (6), the **Media Session** (7.8), the screen kept on while playing, the
  installable app, one tab at a time (Web Locks), the page for a phone and for an older browser.

## Not done yet

- **Tested in Chrome only**, on a computer. Firefox, Safari, an iPad and an Android tablet are
  still to be tried (ADR-0049 item 4, TESTING): in particular whether a tablet's browser keeps the
  sound with the page hidden, which may need the `<audio>` path of ADR-0049 and the split screen
  hint; neither is written yet.
- The user guide and the privacy policy have no address yet: Help has no User guide row, and the
  privacy policy opens a short text in the app.
- The fonts (Rubik, Lobster) are SIL OFL 1.1; their licence text is still to be put beside them
  (`DI-5`).
- Audio export (`SN-7`) is not designed; vibration does not apply to the web.
