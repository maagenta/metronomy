# SQLite, copied and pinned

The WebAssembly build of SQLite that the SQLite project publishes, as the npm package
`@sqlite.org/sqlite-wasm`, version **3.54.1-build1** (SQLite 3.54.1), for the presets, the
setlists and the preferences, in the Web Worker, with the `opfs-sahpool` storage
([ADR-0040](../../../../docs/adr/0040-web-app-lit-typescript-tickwave-in-audioworklet.md) item 6).

| File | From the package | SHA-256 |
|---|---|---|
| `sqlite3.mjs` | `dist/index.mjs` | `0dcdd860e6ec672623b13b8b8e41bb6c78be7a5df80ec553fc4f69160161c8af` |
| `sqlite3.wasm` | `dist/sqlite3.wasm` | `b8a92a19f441a90ff2339fe988fbe317c4adf3ed844096f12aee04aa72d58257` |
| `sqlite3.d.mts` | `dist/index.d.mts` | its types, for `tsc` |
| `package.json` | `package.json` | |

The npm tarball's SHA-256: `06aaad2dd0b58a46631000a31a4469afff4abeffbc383f37372b6590396d9bbd`.

**Licences:** SQLite is in the public domain; the Emscripten glue in `sqlite3.mjs` is under the MIT
and University of Illinois/NCSA licences, as the header of that file says; the npm wrapper is under
Apache-2.0 (`package.json`). Named in the app's open-source licences (ADR-0013 §3).

The Worker bundles `sqlite3.mjs` and is given the path of `sqlite3.wasm` with `locateFile`; the
build copies `sqlite3.wasm` to `dist/`.
