# Apps

The three apps of Metronomy, one folder per platform, and what they share
([ADR-0046](../docs/adr/0046-apps-folder-one-per-platform-shared-c-bridge-esbuild.md)). The web
app has its code (see [`web/README.md`](web/README.md)), and so has Android (see
[`android/README.md`](android/README.md)); iOS has none yet
([ADR-0039](../docs/adr/0039-android-ios-and-web-on-one-engine.md) item 5 planned Android first).

| Folder | What goes in it | Opened with |
|---|---|---|
| [`android/`](android/) | The Android app: Kotlin, Compose, Room, DataStore, and the Oboe output | Android Studio |
| [`ios/`](ios/) | The iOS app: Swift and SwiftUI, all native | Xcode |
| [`web/`](web/) | The web app: Lit and TypeScript, tickwave in WebAssembly | Any editor; built with esbuild |
| [`shared/`](shared/) | What two or three apps use: the C functions over tickwave, the rules' test cases, the texts | — |

The engine, tickwave, is not here: it is its own repository, in `../tickwave/`. The docs of the
whole product are in `../docs/`.
