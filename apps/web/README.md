# Web app

The web app: Lit and TypeScript for the screens, tickwave in WebAssembly in an AudioWorklet
([ADR-0040](../../docs/adr/0040-web-app-lit-typescript-tickwave-in-audioworklet.md)). For computers
and tablets, not phones ([ADR-0042](../../docs/adr/0042-tablets-use-the-web-app-native-apps-for-phones.md)).
Its screens are drawn in [`docs/UI/views/web-tablet/`](../../docs/UI/views/web-tablet/).

| Folder | What goes in it |
|---|---|
| `src/` | The TypeScript of the three pieces: the page (the screens, in Lit), the Web Worker (prepares the sound, the database, the files) and the AudioWorklet (plays). `strings.ts` gives the screens their texts, from `../shared/strings/en.json` ([ADR-0050](../../docs/adr/0050-one-source-of-strings-for-the-three-apps.md)) |
| `public/` | What is served as it is: `index.html`, the icons, the manifest of the installable app |
| `vendor/lit/` | Lit, copied and pinned, with its licence, its version and its SHA-256 |

## Build

With esbuild, one entry point for each of the three pieces, and `tsc --noEmit` to check the
types; tickwave and the C functions of [`../shared/tickwave-c/`](../shared/tickwave-c/) are
compiled to WebAssembly by Emscripten, as in `web-test/`
([ADR-0046](../../docs/adr/0046-apps-folder-one-per-platform-shared-c-bridge-esbuild.md)). The
output goes to `dist/`, which git ignores. The build script also copies the built-in sounds,
`metronome/` and `drums/` from `tickwave/sounds/`, to `dist/sounds/`; they are not copied into
this folder (ADR-0046 item 5).
