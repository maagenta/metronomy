# Lit, copied and pinned

Lit, the one library the screens depend on, copied here as it is published, so the app builds
from this repository alone and keeps working if Lit stops being maintained
([ADR-0040](../../../../docs/adr/0040-web-app-lit-typescript-tickwave-in-audioworklet.md) item 2).

Only the production files are kept: each package's `.js` and `.d.ts`, its `package.json` and its
`LICENSE`. The `development/` builds, the source maps, the Node builds and the polyfill support
are left out.

| Folder | Package | Version | SHA-256 of the npm tarball |
|---|---|---|---|
| `lit/` | `lit` | 3.3.3 | `92f8d5bcd63e2d5efc41afd0a3d58a0a0f554ef826af9c8e368887c71949fd4d` |
| `lit-html/` | `lit-html` | 3.3.3 | `ae004138a6327c362fee8e48db2a8ee9619a6ca3014c802857395e6ac447a0eb` |
| `lit-element/` | `lit-element` | 4.2.2 | `436004379d2f0ce912435c9cbcf9cabb28a3cfd9fb6823c7a7c6d686124b162e` |
| `reactive-element/` | `@lit/reactive-element` | 2.1.2 | `1fdaf29e5284fc7ffeab352c51edb3c017d73c4e98f0cd3dc53fb8dd555775e5` |

**Licence:** BSD-3-Clause, Copyright 2017 Google LLC (`LICENSE` in each folder). Named in the
app's open-source licences (ADR-0013 §3).

The build reaches them by name (`lit`, `lit-html`, `lit-element`, `@lit/reactive-element`):
esbuild's `alias` in `build.mjs` and `paths` in `tsconfig.json` point to these folders.

To update: `npm pack lit lit-html lit-element @lit/reactive-element`, copy the same files, and
write the new versions and hashes here.
