# tickwave-c

The C functions over tickwave: how Swift and JavaScript reach the engine
([ADR-0046](../../../docs/adr/0046-apps-folder-one-per-platform-shared-c-bridge-esbuild.md)).

tickwave is C++20, and neither Swift nor JavaScript can call C++: its classes, its standard types,
its exceptions and its methods' names do not cross into another language. Both can call C. So each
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

They are compiled with tickwave: into iOS's XCFramework, and into the web's `.wasm` by Emscripten.
The first draft is `web-test/bridge.cpp`, which moves here when the web's code starts.
