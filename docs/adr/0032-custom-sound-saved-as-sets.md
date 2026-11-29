# ADR-0032 — Custom sound can be saved as one of My sets, listed in Sound set

- **Status:** Accepted; not implemented
- **Date:** 2026-11-25
- **Platform:** Common, Android
- **Amends:** [ADR-0027](0027-custom-sound-recorded-sounds-and-my-sounds.md) item 8 (deleting one of
  My sounds also sends the roles of My sets that used it to their default), and the single-choice
  list of [PREFERENCES *Sound set*](../PREFERENCES.md#sound-set) and UI-SPEC §4.4 (two groups).
- **Builds on:** [ADR-0018](0018-sound-changes-at-next-start.md) (the sound changes at the next
  start), [ADR-0023](0023-previews-only-while-stopped.md) (`previewSet`, only while stopped),
  [ADR-0028](0028-sound-reaches-tickwave-decoded.md) and
  [ADR-0031](0031-sound-loaded-and-prepared-ahead.md) (the app gives tickwave a `SoundSet`).

## Context

The sound is a choice between the built-in sets and one Custom. Custom holds one setup: for each
role a sound, its pitch and its length. Moving a slider or choosing a sound selects Custom, so a
user who wants two setups — one to practise at home, one with the band — has to rebuild the other
by hand each time. The owner considered dropping the sound sets and keeping only Custom, and
chose instead to keep them and let a Custom setup be saved as a set.

## Decision

1. **Custom sound has a Save as set button** in its header (views 5.2.2). It opens a dialog with
   a name (5.2.2.1). Save copies the three roles as they are on screen — sound, pitch and length —
   into a new set, and selects it. It is a copy: a later change in Custom does not touch it.
2. **The new set is one of My sets.** Sound set (5.2.1) has two groups: **Built in**, the sets
   that ship with the app, and **My sets**, the saved ones in the order they were saved, then
   **Custom** last. A tap on one of My sets selects it and plays it with `previewSet`, as for a
   built-in set (ADR-0023).
3. **Custom stays as the place to edit.** It is not a set the user names: it plays what Custom
   sound holds now, saved or not. Any change in Custom sound selects Custom, as before
   (ADR-0027 item 5).
4. **Each of My sets has a ⋮ menu:** *Rename* (5.2.1.1); *Copy to Custom*, which writes the set's
   three roles into Custom sound, selects Custom and opens Custom sound, with Undo in a snackbar;
   and *Delete*, at once, with Undo in a snackbar. A set is changed by copying it to Custom,
   editing, and saving it under its name after deleting or renaming the old one: there is no
   "save over".
5. **A name is required and unique among My sets**, trimmed, compared without case. A name that is
   empty or taken cannot be saved: the field says why and Save, or Rename, is greyed out. The
   dialog starts with "Set" and the first number no set has yet, selected so that typing replaces
   it. A built-in set's name may be reused, as the groups tell them apart.
6. **Deleting the set in use selects the default set** (`knock`, since
   [ADR-0047](0047-built-in-sets-are-the-metronome-sounds-at-three-pitches.md); `woodblock` before),
   in the same write. Undo brings both back.
7. **Deleting one of My sounds** sends to its default sound every role that used it: the roles of
   Custom, as before, and the roles of My sets. One DataStore write, and Undo writes all of them
   back.
8. **My sets are global, like the rest of the sound.** They are preferences: Android backup carries
   them, and `.metronomy` files do not (REQUIREMENTS, *Sound: per preset or global*).
9. **tickwave does not change.** A saved set is turned into a `SoundSet` exactly as Custom is
   (ADR-0028, ADR-0031): the app loads its three sounds and gives them with their pitch and
   length. Only the app's storage and screens change.

## Consequences

- The user keeps as many setups as they want, and switches between them with one tap, like the
  built-in sets.
- One more list in DataStore, `my_sets`, beside `my_sounds` (DATA-FORMAT §3.3). `sound_set` can
  now also name one of them, as `set.<uuid>`; an id that names no set falls back to the default,
  as an unknown built-in id already does.
- Deleting a sound touches more keys, still in one write.
- There is no "update the set": editing a set takes Copy to Custom, Save as set and Delete. Kept
  simple on purpose; it can be added later without changing the storage.
- Documents changed with this ADR: REQUIREMENTS (`SN-1`, `SN-2`, `SN-9`, the decisions table),
  PREFERENCES (*Sound set*, *Custom sound*, *My sounds*), DATA-FORMAT (§1, §3, §3.2, §3.3, §5),
  DOMAIN §1, UI-SPEC §4.4, TESTING §7, views.md (5.2.1, 5.2.1.1, 5.2.2, 5.2.2.1, 0.5.9, 0.6.5,
  0.8.2), the mocks 5.2.1 and 5.2.2, ADR-0027 (amended) and the ADR index.

## Alternatives considered

| Option | Rejected because |
|---|---|
| Drop the sound sets and keep only Custom | The built-in sets are the quickest way to a good sound, and a first-time user does not want to build one |
| Several Custom slots with fixed names (Custom 1, 2, 3) | A fixed number, and names that say nothing |
| Editing a saved set in place, from its row | Two places that edit sounds, and a set changed by mistake has no Custom to fall back on |
| Save over an existing set from Custom sound | Needs to know which set Custom came from, and a confirm dialog; not needed yet |
| Carry My sets in `.metronomy` files | The sound is global and not part of a preset; a set that names one of My sounds would also need the file |
