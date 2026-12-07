# ADR-0046 — The apps live in `apps/`, one folder per platform; tickwave is reached through C functions in `apps/shared/`; the web is built with esbuild

- **Status:** Accepted; the folders made, no code in them yet
- **Amended:** 2026-12-07, open point 1: Android's JNI bridge calls the same C functions, so the
  three apps share one bridge
- **Date:** 2026-11-29
- **Platform:** Common, Android, iOS, Web
- **Settles:** [ADR-0040](0040-web-app-lit-typescript-tickwave-in-audioworklet.md) open point 3,
  the folder of the web app and the tool that compiles and bundles it.
- **Builds on:** [ADR-0039](0039-android-ios-and-web-on-one-engine.md) (three platforms, one
  engine), [ADR-0040](0040-web-app-lit-typescript-tickwave-in-audioworklet.md) (the web: a page, a
  Web Worker and an AudioWorklet), [ADR-0041](0041-ios-app-swiftui-all-native.md) (one C API over
  tickwave for iOS and the web; the rules' test cases as shared data),
  [ADR-0024](0024-android-output-oboe-callback.md) (Android's native output and its JNI bridge),
  [ADR-0045](0045-tickwave-sync-says-where-the-music-is.md) (`tickwave_sync` through the same C
  functions).

## Context

The repository holds the documentation (`docs/`), tickwave in its own repository (`tickwave/`),
the Emscripten SDK (`emsdk/`, not committed) and the browser test of the engine (`web-test/`, not
committed). The three apps have no folder yet.

tickwave is C++20. Swift and JavaScript cannot call C++: its classes, its standard types
(`std::span`, `std::vector`, `shared_ptr`), its exceptions and the names the compiler gives its
methods do not cross into another language. Every language can call C: functions that take and
give numbers and pointers. Compiling tickwave to WebAssembly does not change this: a WebAssembly
module shows JavaScript only functions that take numbers, and a block of memory. So each platform
reaches tickwave through a thin layer of C functions, each a line or two that calls tickwave:

```cpp
extern "C" int tw_set_tempo(tw_metronome* m, double bpm) {
    return m->setTempo(std::llround(bpm * 1e6)) ? 0 : 1;  // tickwave counts in micro-BPM; 1: out of range
}
```

```swift
tw_set_tempo(metronome, 120)            // iOS
```
```js
Module._tw_set_tempo(metronome, 120);   // the web, in the AudioWorklet
```

They are compiled with tickwave, into the same library or the same `.wasm`: no other program and
no cost in speed. They also catch tickwave's exceptions and return a code, and say who creates and
who frees each object. Android reaches native code the same way, through JNI, which is C functions
too. `web-test/bridge.cpp` is the first draft of these functions.

## Decision

1. **The apps live in `apps/`, one folder per platform**, each opened by its own tool:

   ```
   apps/
   ├── android/          the Gradle project, opened by Android Studio
   │   ├── app/          :app, Compose UI and the visual render (ENGINE §2)
   │   └── core/
   │       ├── model/    :core:model, the app's domain types
   │       ├── audio/    :core:audio, the Oboe output and the JNI bridge (ADR-0024)
   │       └── data/     :core:data, Room and DataStore
   ├── ios/              the Xcode project, in Swift and SwiftUI
   ├── web/              Lit and TypeScript
   │   ├── src/          the page, the Web Worker and the AudioWorklet
   │   ├── public/       what is served as it is: index.html, the icons, the manifest
   │   └── vendor/lit/   Lit, copied and pinned, with its licence (ADR-0040 item 2)
   └── shared/           what two or three platforms use
       ├── tickwave-c/   the C functions over tickwave, for the three apps
       ├── test-cases/   the rules' test cases as data, read by the three test suites
       └── strings/      the texts of the three apps (since ADR-0050)
   ```

   `apps`, in the plural: Android's module of the screens is `app` by convention, and three apps
   live there. tickwave stays where it is, in its own repository.

2. **The C functions over tickwave live in `apps/shared/tickwave-c/`.** One set, written once:
   iOS links them with tickwave in its XCFramework (ADR-0041 item 10), the web compiles them with
   tickwave to WebAssembly (ADR-0040 item 3). They take numbers and pointers only, return a code
   for an error, and are named `tw_` and what they do. `tickwave_sync`'s functions join them
   (ADR-0045). `web-test/bridge.cpp` moves here when the web's code starts, and `web-test/` goes.

3. **The rules' test cases live in `apps/shared/test-cases/`**, as data files the Kotlin, Swift
   and TypeScript test suites read (ADR-0041): the validation of a preset (the ranges of TICKWAVE-FILE §4, the reactions of METRONOMY-FILE §6), the unique
   names of ADR-0034, the transaction of ADR-0033.

4. **The web app is built with esbuild**, and its types checked with `tsc --noEmit`. It has three
   pieces, each its own entry point: the page, the Web Worker and the AudioWorklet (ADR-0040 item
   4). tickwave and its C functions are compiled to WebAssembly by Emscripten, as in `web-test/`;
   a small build script runs the three. esbuild is a single program with no plugins behind it,
   in keeping with an app that copies its one library (Lit) rather than depending on a registry.

5. **The built-in sounds live in `tickwave/sounds/`, one copy for the three apps** (2026-11-29).
   The Metronome group in `metronome/`, the Drum kit in `drums/`, named and numbered as
   `tickwave/sounds/README.md` says; `generate.py`, which makes the Metronome sounds, beside them.
   No app keeps a copy in its own folder: each build takes the `.ogg` files from there, and
   nothing else of that folder.

   | App | How the sounds reach it |
   |---|---|
   | Android | Gradle adds `tickwave/sounds/` to the app's assets, so the APK carries `metronome/` and `drums/`; the app reads their bytes with `AAssetManager` and passes them to `load()` (ADR-0031) |
   | iOS | The Xcode project adds `tickwave/sounds/` as a folder of resources, so the app's bundle carries `metronome/` and `drums/`; the app reads them from the bundle |
   | Web | The build script, after esbuild, copies `metronome/` and `drums/` to `dist/sounds/`; the Worker fetches them, and the service worker keeps them for offline use (ADR-0040 item 7) |

   Every app already needs tickwave to build its engine, so this adds no dependency, and
   `tickwave-cli`, which embeds every built-in sound by its id, reads them from the same place.
   Example: Knock is made again with `generate.py` and committed to tickwave; the next build of
   each app, and of the CLI, carries the new Knock, with nothing else to change.

## Consequences

- A newcomer finds each app under `apps/`, and what they share in `apps/shared/`.
- The C functions are one place to change when tickwave's API changes, for two platforms.
- The build outputs (`apps/web/dist/`, Android's and Xcode's) are ignored by git, as are
  `node_modules/`.
- The folders exist from now, each with a README saying what goes in it; git keeps an empty
  folder only with a file in it.
- Documents changed with this ADR: ENGINE §2 (where the modules live), REQUIREMENTS (decisions
  table), the ADR index, notes in ADR-0040 and ADR-0041, and `.gitignore`.
- Since item 5, tickwave's repository carries the Drum kit, whose origin is still to be recorded
  (ADR-0013, ADR-0047): it has to be settled before tickwave is published, not only before the
  apps are. *Settled on 2026-12-05 by [ADR-0060](0060-drum-kit-from-fluid-r3-mit.md).*

## Open points

1. ~~Whether Android's JNI bridge calls these same C functions, so that the three platforms share
   one bridge, or keeps its own functions written for JNI.~~ *Settled on 2026-12-07 by the owner:
   the three share them. Android's JNI functions, in `:core:audio`, only pass Kotlin's values to
   the `tw_` functions and back, so the range checks, the error codes and who frees what are
   written once.*
2. Where the built-in sounds live for the three apps: in tickwave, as now, or in `apps/shared/`.
   *Settled: item 5, in `tickwave/sounds/`.*

## Alternatives considered

| Option | Rejected because |
|---|---|
| `app/`, in the singular | Android's module of the screens would be `app/android/app/` |
| Each platform at the root (`android/`, `ios/`, `web/`) | The root would mix the apps with the docs, tickwave and the tools; `apps/` keeps them together |
| A bridge of its own for each platform | The same functions written twice, for iOS and the web, and kept in step by hand |
| Calling tickwave's C++ directly from Swift | Swift's C++ interop does not take tickwave's types cleanly (ADR-0041) |
| embind, Emscripten's bindings for C++ classes | For the web only, a heavier module, and iOS would still need C functions |
| Vite | A development server and more automation, but many more dependencies, and the AudioWorklet needs extra configuration |
| Only `tsc`, no bundler | ADR-0040 asks for the app to be bundled before it is published |
