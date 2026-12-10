# ADR-0067 — The web asks the browser to keep its data at the first save, not at launch

- **Status:** Accepted; implemented
- **Date:** 2026-12-10
- **Platform:** Web
- **Amends:** [ADR-0040](0040-web-app-lit-typescript-tickwave-in-audioworklet.md) item 6 and
  [ADR-0038](0038-prepared-sound-kept-between-launches.md) item 5: `persist()` is no longer asked
  for at the first launch

## Context

The web app keeps its data in the page's private file system (OPFS): the database, with the
presets, the setlists, the preferences and the current state, the files of My sounds and the
prepared sound. Writing there needs no permission, in any browser. What the app asked for at each
launch, the first one included, was something else: `navigator.storage.persist()`, so that the
browser never clears that data, even when the disk runs low.

Chrome, Edge and Safari decide that alone and say nothing. Firefox asks the person, in a prompt
at the top of the page. Seen on the first visit, before anything was done, the prompt reads as
a page that wants something from you, and it breeds distrust.

Until the person keeps something of their own there is nothing to lose: the current state and
the preferences are kept without the permission, and a cleared page only starts again as on a
first visit.

## Decision

1. **Nothing is asked at launch.** The app opens, plays and keeps its current state without
   calling `persist()`.
2. **`persist()` is asked for when something that cannot be made again is kept:**
   - a preset is saved, new or replaced;
   - a setlist is saved;
   - a sound is added to My sounds;
   - a `.metronomy` file is imported.
3. **It is asked right after the save succeeds**, a moment after the person's tap, so the
   question follows what they did.
4. **At most once a visit.** The browser keeps the answer; asking again later in the same visit
   would change nothing.
5. **Not where the data lives in memory** (no OPFS, `storage_memory`): there is nothing to keep.

## Consequences

- A first visit asks nothing. In Firefox the prompt comes with the first preset, setlist, sound
  or import, when the question makes sense.
- Before that first save the browser may clear the page's data under storage pressure. Only the
  current state and the preferences can be lost, and they are made again by using the app.
- Duplicating a preset or setlist, an Undo, and a pause changed in live mode do not ask: what they
  keep was saved before, and its save asked.
- Chrome and Edge decide again at each `persist()`; a person who saves nothing new in a visit is
  not asked again in that visit. What was kept stays kept unless the disk runs low.
- Documents changed with this ADR: ADR-0040 (status and item 6), ADR-0038 (status and item 5)
  and the ADR index.

## Alternatives considered

| Option | Rejected because |
|---|---|
| Asking at the first launch, as before | The prompt that brought this ADR: Firefox asks before the person has anything to keep |
| Asking at launch only when the library already has something | It still asks at launch, with no action of the person's to explain it |
| Explaining it in the app before asking | One more screen or message for a question most browsers never show |
| Never asking | Presets, setlists and My sounds would depend on the disk never running low |
