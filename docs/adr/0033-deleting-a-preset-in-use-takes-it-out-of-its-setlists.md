# ADR-0033 — Deleting a preset in use warns, then takes it out of its setlists

- **Status:** Accepted; not implemented
- **Date:** 2026-11-26
- **Platform:** Common
- **Resolves:** views.md N14
- **Amends:** UI-SPEC §5 (deleting a referenced preset was blocked) and DATA-FORMAT §2.2 (the
  `ON DELETE RESTRICT` rule meant the delete was refused).
- **Builds on:** DOMAIN §7 (setlists reference presets by id; deleting one in use must warn and
  name the setlists).

## Context

Setlists hold presets by id. UI-SPEC §5 blocked the delete of a preset that a setlist uses: a
dialog named the setlists and deleted nothing (view 4.1.4), so the user had to open each setlist,
take the preset out and come back. DOMAIN §7 only asked for a warning. Everything else in Library
deletes at once with Undo.

## Decision

1. **Deleting a preset that one or more setlists use asks first.** The dialog names the preset and
   the setlists: "Funk groove is in 2 setlists. Deleting it also takes it out of With the band and
   Song for Concert 1." Cancel · Delete. The same dialog comes from the row menu, a swipe and a
   selection (views 4.1.1–4.1.4).
2. **Delete removes the preset and every item that holds it, in one transaction.** The remaining
   items of each setlist close the gap: `position` stays dense (DATA-FORMAT §2.2).
3. **Undo brings all of it back**: the preset, with its id, and each item at its old position, in
   one transaction. The snackbar says "Funk groove deleted".
4. **A selection asks once.** When some of the ticked presets are in setlists, one dialog lists each
   of those with its setlists; Delete removes every ticked preset, used or not, with one Undo.
5. **A setlist left with no items stays**, empty (view 4.5.5): it is not deleted with its last preset.
6. **A preset in no setlist deletes at once**, with Undo, as before.
7. **The database keeps `ON DELETE RESTRICT`** on `setlist_item.preset_id`. The app deletes the items
   first, in the same transaction; a delete that forgets them fails instead of leaving a setlist with
   a hole.

## Consequences

- One step instead of a trip through every setlist, and nothing is lost by mistake: the user is
  told what changes and can undo it.
- Undo must remember the items it removed and their positions, not only the preset.
- Documents changed with this ADR: DOMAIN §7, UI-SPEC §5, DATA-FORMAT §2.2, TESTING §7, views.md
  (4.1.1, 4.1.2, 4.1.4, N14), the mocks 4.1.2 and 4.1.4 (renamed
  `4.1.4-Library-presets-delete.in.use.html`) and the ADR index.

## Alternatives considered

| Option | Rejected because |
|---|---|
| Block the delete and name the setlists (UI-SPEC §5, the old 4.1.4) | The user has to edit each setlist by hand to delete one preset |
| Delete at once, without asking, and rely on Undo | Setlists change without the user seeing which; a snackbar is easy to miss before a gig |
| `ON DELETE CASCADE` on the item's preset | A bug that deletes a preset would empty setlists silently; the app does it explicitly instead |
