# Android app

The Gradle project of the Android app, opened by Android Studio. Kotlin and Compose for the
screens, Room and DataStore for the data, Oboe for the sound
([ADR-0007](../../docs/adr/0007-compose-single-source-of-truth.md),
[ADR-0009](../../docs/adr/0009-room-and-datastore.md),
[ADR-0024](../../docs/adr/0024-android-output-oboe-callback.md)). Phones only in this version
([ADR-0042](../../docs/adr/0042-tablets-use-the-web-app-native-apps-for-phones.md)).

Its modules, as [ENGINE §2](../../docs/ENGINE.md) lays them out:

| Folder | Module | What it holds |
|---|---|---|
| `app/` | `:app` | The Compose screens, and in them the visual render |
| `core/model/` | `:core:model` | The app's domain types ([DOMAIN.md](../../docs/DOMAIN.md)) |
| `core/audio/` | `:core:audio` | The Oboe output, the frame being heard, audio focus, the service, and the JNI bridge to tickwave, over the C functions of `apps/shared/tickwave-c/` |
| `core/data/` | `:core:data` | Room and DataStore ([DATA-FORMAT.md](../../docs/DATA-FORMAT.md)) |

The texts are not written here: `app/src/main/res/values/strings.xml` is generated from
`../shared/strings/` and never edited by hand
([ADR-0050](../../docs/adr/0050-one-source-of-strings-for-the-three-apps.md)).

The built-in sounds are not copied here: Gradle adds `tickwave/sounds/` to the app's assets
([ADR-0046](../../docs/adr/0046-apps-folder-one-per-platform-shared-c-bridge-esbuild.md) item 5).

The Gradle files (`settings.gradle.kts`, `build.gradle.kts`, the wrapper) go in this folder when
the code starts.
