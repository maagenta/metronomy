# tickwave-c

The C functions over tickwave: how Swift, JavaScript and Kotlin reach the engine
([ADR-0046](../../../docs/adr/0046-apps-folder-one-per-platform-shared-c-bridge-esbuild.md)).

tickwave is C++20, and neither Swift, JavaScript nor Kotlin can call C++: its classes, its standard
types, its exceptions and its methods' names do not cross into another language. All three can call
C, Kotlin through JNI. So each
thing the apps ask of tickwave is a C function of a line or two that calls it:

```cpp
extern "C" void tw_set_tempo(tw_metronome* m, double bpm) { m->setTempo(Tempo{bpm}); }
```

The rules:

- Named `tw_` and what they do: `tw_create`, `tw_set_tempo`, `tw_play`, `tw_render`.
- They take and give numbers and pointers only: a sound is a pointer to floats and a length.
- They never let an exception out: they catch it and return a code, `0` when all went well.
- They say who frees what: whatever `tw_create` makes, `tw_destroy` frees.
- `tickwave_sync`'s functions are here too
  ([ADR-0045](../../../docs/adr/0045-tickwave-sync-says-where-the-music-is.md)).

Android calls them too: its JNI functions, in `:core:audio`, only pass Kotlin's values to a `tw_`
function and back, so every rule above is written once for the three apps:

```cpp
extern "C" JNIEXPORT void JNICALL
Java_app_metronomy_audio_Engine_setTempo(JNIEnv*, jobject, jlong m, jdouble bpm) {
    tw_set_tempo(reinterpret_cast<tw_metronome*>(m), bpm);
}
```

They are compiled with tickwave: into iOS's XCFramework, into the web's `.wasm` by Emscripten, and
into Android's native library with the JNI functions.

| File | What it holds |
|---|---|
| `tickwave_c.h` | Every function, its rules and its result codes |
| `tickwave_c.cpp` | The engine and `tickwave_ogg`: the setters, `startPreset`, the transport, `render`, the marks as bytes, the sounds (`load`, `setSound`, `savePrepared`, the previews) |
| `tickwave_sync_c.cpp` | `tickwave_sync`: where the music is at a frame, from the marks' bytes; built alone for the web's page |

The web builds them with `apps/web/build.mjs`. They took the place of `web-test/bridge.cpp`, the
first draft.
